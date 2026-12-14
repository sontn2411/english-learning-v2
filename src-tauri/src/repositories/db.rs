use crate::error::{AppError, AppResult};
use crate::models::dashboard::DbConfigStatusDto;
use chrono::Utc;
use libsql::{params, Builder, Connection};
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use tokio::sync::RwLock;

const DEFAULT_TOPICS: &[&str] = &[
    "Gia đình",
    "Công việc",
    "Du lịch",
    "Mua sắm",
    "Ẩm thực",
    "Hàng ngày",
];

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DbConfig {
    pub mode: String,
    pub turso_url: String,
    pub turso_auth_token: String,
}

impl Default for DbConfig {
    fn default() -> Self {
        Self {
            mode: "local".to_string(),
            turso_url: String::new(),
            turso_auth_token: String::new(),
        }
    }
}

/// Kiểm tra URL Turso: chỉ cho phép `libsql://` hoặc `https://`, không chứa userinfo (`@`) hay khoảng trắng.
pub fn validate_turso_url(raw: &str) -> AppResult<String> {
    let trimmed = raw.trim().trim_end_matches('/');
    if trimmed.chars().any(char::is_whitespace) {
        return Err(AppError::InvalidInput(
            "URL Turso không được chứa khoảng trắng.".to_string(),
        ));
    }
    let lower = trimmed.to_ascii_lowercase();
    let rest = if lower.starts_with("libsql://") {
        &trimmed["libsql://".len()..]
    } else if lower.starts_with("https://") {
        &trimmed["https://".len()..]
    } else {
        return Err(AppError::InvalidInput(
            "URL Turso phải bắt đầu bằng libsql:// hoặc https://.".to_string(),
        ));
    };

    let authority = rest.split(['/', '?', '#']).next().unwrap_or("");
    if authority.is_empty() || authority.contains('@') {
        return Err(AppError::InvalidInput(
            "URL Turso không hợp lệ (thiếu host hoặc chứa thông tin xác thực trong URL).".to_string(),
        ));
    }
    Ok(trimmed.to_string())
}

fn write_config_file_restricted(path: &Path, content: &str) -> std::io::Result<()> {
    #[cfg(unix)]
    {
        use std::io::Write;
        use std::os::unix::fs::{OpenOptionsExt, PermissionsExt};
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent)?;
            let _ = std::fs::set_permissions(parent, std::fs::Permissions::from_mode(0o700));
        }
        let mut file = std::fs::OpenOptions::new()
            .create(true)
            .write(true)
            .truncate(true)
            .mode(0o600)
            .open(path)?;
        file.write_all(content.as_bytes())?;
        let _ = std::fs::set_permissions(path, std::fs::Permissions::from_mode(0o600));
        return Ok(());
    }
    #[cfg(not(unix))]
    {
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent)?;
        }
        std::fs::write(path, content)
    }
}

/// Quản lý kết nối libSQL hỗ trợ 2 chế độ: Cục bộ (`local`) và Turso Cloud (`turso`).
pub struct Database {
    pub inner: RwLock<libsql::Database>,
    pub config: RwLock<DbConfig>,
    pub local_db_path: PathBuf,
    pub config_path: PathBuf,
}

impl Database {
    /// Nạp cấu hình DB từ `app_config_dir()/db_config.json` hoặc `.env`, rồi khởi tạo kết nối.
    pub async fn init(app_data_dir: &Path, app_config_dir: &Path) -> AppResult<Self> {
        let _ = dotenvy::dotenv();
        std::fs::create_dir_all(app_data_dir)
            .map_err(|e| AppError::DatabaseError(format!("Không tạo được thư mục DB: {}", e)))?;
        std::fs::create_dir_all(app_config_dir).map_err(|e| {
            AppError::DatabaseError(format!("Không tạo được thư mục cấu hình: {}", e))
        })?;

        let local_db_path = app_data_dir.join("english_learning_v2.db");
        let config_path = app_config_dir.join("db_config.json");

        let mut cfg = std::fs::read_to_string(&config_path)
            .ok()
            .and_then(|raw| serde_json::from_str::<DbConfig>(&raw).ok())
            .unwrap_or_default();

        if let Ok(env_url) = std::env::var("TURSO_DATABASE_URL") {
            if let Ok(valid) = validate_turso_url(&env_url) {
                cfg.turso_url = valid;
            }
        }
        if let Ok(env_token) = std::env::var("TURSO_AUTH_TOKEN") {
            let trimmed = env_token.trim().to_string();
            if !trimmed.is_empty() && trimmed != "your_turso_auth_token" {
                cfg.turso_auth_token = trimmed;
            }
        }
        if let Ok(env_mode) = std::env::var("DB_MODE") {
            let m = env_mode.trim().to_lowercase();
            if m == "turso" || m == "local" {
                cfg.mode = m;
            }
        } else if !cfg.turso_url.is_empty() && !cfg.turso_auth_token.is_empty() && cfg.mode == "local"
        {
            // Nếu người dùng đã khai báo sẵn TURSO_* trong .env mà chưa đặt DB_MODE, vẫn giữ local
            // cho đến khi người dùng bật turso hoặc đặt DB_MODE=turso để tránh lỗi khi offline.
        }

        let inner_db = Self::build_libsql_db(&cfg, &local_db_path).await?;
        let db = Self {
            inner: RwLock::new(inner_db),
            config: RwLock::new(cfg),
            local_db_path,
            config_path,
        };
        db.init_schema().await?;
        Ok(db)
    }

    #[cfg(test)]
    pub async fn open_in_memory() -> AppResult<Self> {
        use std::sync::atomic::{AtomicU64, Ordering};
        static TEST_COUNTER: AtomicU64 = AtomicU64::new(1);
        let id = TEST_COUNTER.fetch_add(1, Ordering::Relaxed);
        let test_db_path = std::env::temp_dir().join(format!(
            "english_learning_v2_test_{}_{}.db",
            std::process::id(),
            id
        ));
        let _ = std::fs::remove_file(&test_db_path);
        let inner_db = Builder::new_local(&test_db_path).build().await?;
        let db = Self {
            inner: RwLock::new(inner_db),
            config: RwLock::new(DbConfig::default()),
            local_db_path: test_db_path,
            config_path: PathBuf::from("db_config.test.json"),
        };
        db.init_schema().await?;
        Ok(db)
    }

    async fn build_libsql_db(
        cfg: &DbConfig,
        local_db_path: &Path,
    ) -> AppResult<libsql::Database> {
        if cfg.mode == "turso" {
            let url = validate_turso_url(&cfg.turso_url)?;
            if cfg.turso_auth_token.trim().is_empty() {
                return Err(AppError::InvalidInput(
                    "Vui lòng nhập TURSO_AUTH_TOKEN để kết nối Turso Cloud.".to_string(),
                ));
            }
            // Dùng kết nối remote trực tiếp (Hrana/HTTPS) để tránh khóa file SQLite trên Windows.
            let db = Builder::new_remote(url, cfg.turso_auth_token.clone())
                .build()
                .await?;
            Ok(db)
        } else {
            Ok(Builder::new_local(local_db_path).build().await?)
        }
    }

    pub async fn connect(&self) -> AppResult<Connection> {
        let mode = self.config.read().await.mode.clone();
        let guard = self.inner.read().await;
        let conn = guard.connect()?;
        if mode == "local" {
            let _ = conn.execute("PRAGMA busy_timeout = 5000;", ()).await;
        }
        let _ = conn.execute("PRAGMA foreign_keys = ON;", ()).await;
        Ok(conn)
    }

    pub async fn config_status(&self) -> DbConfigStatusDto {
        let cfg = self.config.read().await;
        DbConfigStatusDto {
            mode: cfg.mode.clone(),
            turso_url: cfg.turso_url.clone(),
            token_configured: !cfg.turso_auth_token.trim().is_empty(),
        }
    }

    /// Chuyển đổi chế độ Database (`local` hoặc `turso`) và khởi tạo schema nếu cần.
    pub async fn save_and_switch_config(
        &self,
        mode: String,
        turso_url: String,
        turso_auth_token: Option<String>,
    ) -> AppResult<DbConfigStatusDto> {
        let clean_mode = mode.trim().to_lowercase();
        if clean_mode != "local" && clean_mode != "turso" {
            return Err(AppError::InvalidInput(
                "Chế độ Database phải là 'local' hoặc 'turso'.".to_string(),
            ));
        }

        let current = self.config.read().await.clone();
        let next_url = if clean_mode == "turso" {
            validate_turso_url(&turso_url)?
        } else if turso_url.trim().is_empty() {
            current.turso_url.clone()
        } else {
            validate_turso_url(&turso_url)?
        };

        let url_changed = !current.turso_url.is_empty() && next_url != current.turso_url;
        let next_token = match turso_auth_token {
            Some(t) if !t.trim().is_empty() => t.trim().to_string(),
            _ if clean_mode == "turso" && url_changed => {
                return Err(AppError::InvalidInput(
                    "Vui lòng nhập Turso Auth Token mới khi thay đổi Turso Database URL.".to_string(),
                ));
            }
            _ => current.turso_auth_token.clone(),
        };

        if clean_mode == "turso" && next_token.trim().is_empty() {
            return Err(AppError::InvalidInput(
                "Chế độ Turso yêu cầu Turso Auth Token.".to_string(),
            ));
        }

        let next_cfg = DbConfig {
            mode: clean_mode,
            turso_url: next_url,
            turso_auth_token: next_token,
        };

        // Đóng kết nối DB cũ trước khi mở lại cùng tệp replica/local trên Windows để tránh `database is locked`.
        {
            let mut db_guard = self.inner.write().await;
            *db_guard = Builder::new_local(":memory:").build().await?;
        }

        let new_inner = match Self::build_libsql_db(&next_cfg, &self.local_db_path).await {
            Ok(db) => db,
            Err(err) => {
                if let Ok(prev_db) = Self::build_libsql_db(&current, &self.local_db_path).await {
                    let mut db_guard = self.inner.write().await;
                    *db_guard = prev_db;
                }
                return Err(err);
            }
        };

        // Kiểm chứng kết nối mới hoạt động trước khi ghi db_config.json ra đĩa.
        let test_conn = new_inner.connect()?;
        if next_cfg.mode == "turso" {
            if let Err(err) = test_conn.query("SELECT 1", ()).await {
                if let Ok(prev_db) = Self::build_libsql_db(&current, &self.local_db_path).await {
                    let mut db_guard = self.inner.write().await;
                    *db_guard = prev_db;
                }
                return Err(AppError::DatabaseError(format!(
                    "Không kết nối được tới Turso: {}",
                    err
                )));
            }
        }

        let serialized = serde_json::to_string_pretty(&next_cfg)?;
        write_config_file_restricted(&self.config_path, &serialized)
            .map_err(|e| AppError::DatabaseError(format!("Không lưu được cấu hình DB: {}", e)))?;

        {
            let mut db_guard = self.inner.write().await;
            *db_guard = new_inner;
        }
        {
            let mut cfg_guard = self.config.write().await;
            *cfg_guard = next_cfg;
        }

        self.init_schema().await?;
        Ok(self.config_status().await)
    }

    /// Kiểm tra kết nối tới Turso Cloud (ở chế độ `turso`).
    pub async fn sync(&self) -> AppResult<String> {
        let mode = self.config.read().await.mode.clone();
        if mode != "turso" {
            return Err(AppError::InvalidInput(
                "Ứng dụng đang ở chế độ Database cục bộ. Hãy chuyển sang chế độ Turso để đồng bộ."
                    .to_string(),
            ));
        }
        let conn = self.connect().await?;
        let mut rows = conn.query("SELECT 1", ()).await?;
        let _ = rows.next().await?;
        Ok("Kết nối Turso Cloud đang hoạt động bình thường.".to_string())
    }

    async fn init_schema(&self) -> AppResult<()> {
        let mode = self.config.read().await.mode.clone();
        let conn = self.connect().await?;
        if mode == "local" {
            let _ = conn.query("PRAGMA journal_mode = WAL;", ()).await;
        }
        conn.execute_batch(
            "
            PRAGMA foreign_keys = ON;

            CREATE TABLE IF NOT EXISTS topics (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE COLLATE NOCASE,
                is_default INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS vocabularies (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                word TEXT NOT NULL UNIQUE COLLATE NOCASE,
                meaning_vi TEXT NOT NULL,
                definition_en TEXT NOT NULL,
                ipa TEXT NOT NULL,
                part_of_speech TEXT NOT NULL,
                level TEXT NOT NULL CHECK(level IN ('A1','A2','B1','B2','C1','C2')),
                examples_json TEXT NOT NULL,
                synonyms_json TEXT NOT NULL DEFAULT '[]',
                antonyms_json TEXT NOT NULL DEFAULT '[]',
                collocations_json TEXT NOT NULL DEFAULT '[]',
                notes TEXT NOT NULL DEFAULT '',
                topic_id INTEGER REFERENCES topics(id) ON DELETE SET NULL,
                status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','learning','mastered')),
                mastery_level INTEGER NOT NULL DEFAULT 0,
                correct_count INTEGER NOT NULL DEFAULT 0,
                wrong_count INTEGER NOT NULL DEFAULT 0,
                consecutive_correct INTEGER NOT NULL DEFAULT 0,
                next_review_at TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_vocabularies_status ON vocabularies(status);
            CREATE INDEX IF NOT EXISTS idx_vocabularies_level ON vocabularies(level);
            CREATE INDEX IF NOT EXISTS idx_vocabularies_topic ON vocabularies(topic_id);
            CREATE INDEX IF NOT EXISTS idx_vocabularies_next_review ON vocabularies(next_review_at);

            CREATE TABLE IF NOT EXISTS practice_quizzes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                generation_mode TEXT NOT NULL CHECK(generation_mode IN ('system','ai')),
                question_type TEXT NOT NULL,
                filter_topic_id INTEGER NULL,
                filter_status TEXT NULL,
                filter_level TEXT NULL,
                question_count INTEGER NOT NULL,
                difficulty TEXT NOT NULL DEFAULT 'easy',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS practice_questions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                quiz_id INTEGER NOT NULL REFERENCES practice_quizzes(id) ON DELETE CASCADE,
                vocabulary_id INTEGER REFERENCES vocabularies(id) ON DELETE SET NULL,
                question_type TEXT NOT NULL,
                prompt TEXT NOT NULL,
                options_json TEXT NOT NULL DEFAULT '[]',
                correct_answer TEXT NOT NULL,
                explanation_vi TEXT NOT NULL,
                user_answer TEXT NULL,
                is_correct INTEGER NULL,
                order_index INTEGER NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_practice_questions_quiz ON practice_questions(quiz_id);

            CREATE TABLE IF NOT EXISTS study_sessions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_type TEXT NOT NULL CHECK(session_type IN ('practice','review')),
                quiz_id INTEGER NULL REFERENCES practice_quizzes(id) ON DELETE SET NULL,
                total_questions INTEGER NOT NULL,
                correct_count INTEGER NOT NULL DEFAULT 0,
                completed_at TEXT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS learning_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                activity_date TEXT NOT NULL UNIQUE,
                words_added INTEGER NOT NULL DEFAULT 0,
                words_practiced INTEGER NOT NULL DEFAULT 0,
                words_reviewed INTEGER NOT NULL DEFAULT 0
            );
            ",
        )
        .await?;

        let mut pq_cols = Vec::new();
        let mut pq_col_rows = conn.query("PRAGMA table_info(practice_quizzes)", ()).await?;
        while let Some(row) = pq_col_rows.next().await? {
            let col_name: String = row.get(1)?;
            pq_cols.push(col_name);
        }
        if !pq_cols.iter().any(|c| c == "difficulty") {
            let _ = conn
                .execute(
                    "ALTER TABLE practice_quizzes ADD COLUMN difficulty TEXT NOT NULL DEFAULT 'easy'",
                    (),
                )
                .await;
        }

        let now = Utc::now().to_rfc3339();
        let mut topic_cols = Vec::new();
        let mut col_rows = conn.query("PRAGMA table_info(topics)", ()).await?;
        while let Some(row) = col_rows.next().await? {
            let col_name: String = row.get(1)?;
            topic_cols.push(col_name);
        }

        if !topic_cols.iter().any(|c| c == "is_default") {
            conn.execute(
                "ALTER TABLE topics ADD COLUMN is_default INTEGER NOT NULL DEFAULT 0",
                (),
            )
            .await?;
        }

        let existing_topic_count: i64 = conn
            .query("SELECT COUNT(*) FROM topics", ())
            .await?
            .next()
            .await?
            .map(|r| r.get::<i64>(0))
            .transpose()?
            .unwrap_or(0);

        if existing_topic_count == 0 {
            let has_slug = topic_cols.iter().any(|c| c == "slug");
            for (idx, topic_name) in DEFAULT_TOPICS.iter().enumerate() {
                if has_slug {
                    let slug = format!("default-topic-{}", idx + 1);
                    conn.execute(
                        "INSERT OR IGNORE INTO topics (name, slug, is_default, created_at) VALUES (?1, ?2, 1, ?3)",
                        params![*topic_name, slug, now.clone()],
                    )
                    .await?;
                } else {
                    conn.execute(
                        "INSERT OR IGNORE INTO topics (name, is_default, created_at) VALUES (?1, 1, ?2)",
                        params![*topic_name, now.clone()],
                    )
                    .await?;
                }
            }
        }

        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn test_init_schema_upgrades_legacy_topics_table_without_is_default() {
        let test_db_path = std::env::temp_dir().join(format!(
            "english_learning_v2_legacy_topics_{}.db",
            std::process::id()
        ));
        let _ = std::fs::remove_file(&test_db_path);
        let inner_db = Builder::new_local(&test_db_path).build().await.unwrap();
        {
            let conn = inner_db.connect().unwrap();
            conn.execute_batch(
                "CREATE TABLE topics (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL UNIQUE,
                    slug TEXT NOT NULL UNIQUE,
                    created_at TEXT NOT NULL
                );
                INSERT INTO topics (name, slug, created_at) VALUES ('Gia đình cũ', 'gia-dinh-cu', '2026-01-01T00:00:00Z');",
            )
            .await
            .unwrap();
        }
        let db = Database {
            inner: RwLock::new(inner_db),
            config: RwLock::new(DbConfig::default()),
            local_db_path: test_db_path.clone(),
            config_path: PathBuf::from("db_config.test.json"),
        };
        db.init_schema().await.unwrap();

        let conn = db.connect().await.unwrap();
        let mut rows = conn
            .query("SELECT name, is_default FROM topics", ())
            .await
            .unwrap();
        let row = rows.next().await.unwrap().unwrap();
        assert_eq!(row.get::<String>(0).unwrap(), "Gia đình cũ");
        assert_eq!(row.get::<i64>(1).unwrap(), 0);
        let _ = std::fs::remove_file(&test_db_path);
    }

    #[tokio::test]
    async fn test_seed_vocal_sql_executes_cleanly() {
        let db = Database::open_in_memory().await.unwrap();
        let conn = db.connect().await.unwrap();
        let sql = include_str!("../../../scripts/seed_vocal.sql");
        conn.execute_batch(sql).await.unwrap();

        let count: i64 = conn
            .query("SELECT COUNT(*) FROM vocabularies", ())
            .await
            .unwrap()
            .next()
            .await
            .unwrap()
            .unwrap()
            .get(0)
            .unwrap();
        assert_eq!(count, 112);
    }

    #[test]
    fn test_validate_turso_url() {
        assert!(validate_turso_url("libsql://my-db.turso.io").is_ok());
        assert!(validate_turso_url("https://my-db.turso.io").is_ok());
        assert!(validate_turso_url("http://my-db.turso.io").is_err());
        assert!(validate_turso_url("https://user:pass@my-db.turso.io").is_err());
        assert!(validate_turso_url("libsql://").is_err());
        assert!(validate_turso_url("").is_err());
    }

    #[tokio::test]
    async fn test_schema_creation_and_default_topics_seed() {
        let db = Database::open_in_memory().await.unwrap();
        let conn = db.connect().await.unwrap();
        let mut rows = conn
            .query("SELECT COUNT(*) FROM topics WHERE is_default = 1", ())
            .await
            .unwrap();
        let row = rows.next().await.unwrap().unwrap();
        let count: i64 = row.get(0).unwrap();
        assert_eq!(count, DEFAULT_TOPICS.len() as i64);
    }

    #[tokio::test]
    async fn test_constraints_reject_invalid_level_and_status() {
        let db = Database::open_in_memory().await.unwrap();
        let conn = db.connect().await.unwrap();
        let now = Utc::now().to_rfc3339();

        let bad_level = conn
            .execute(
                "INSERT INTO vocabularies (word, meaning_vi, definition_en, ipa, part_of_speech, level, examples_json, next_review_at, created_at, updated_at)
                 VALUES ('apple', 'táo', 'a fruit', '/ˈæp.əl/', 'noun', 'Z9', '[]', ?1, ?1, ?1)",
                params![now.clone()],
            )
            .await;
        assert!(bad_level.is_err());

        let bad_status = conn
            .execute(
                "INSERT INTO vocabularies (word, meaning_vi, definition_en, ipa, part_of_speech, level, examples_json, status, next_review_at, created_at, updated_at)
                 VALUES ('apple', 'táo', 'a fruit', '/ˈæp.əl/', 'noun', 'A1', '[]', 'invalid', ?1, ?1, ?1)",
                params![now],
            )
            .await;
        assert!(bad_status.is_err());
    }
}

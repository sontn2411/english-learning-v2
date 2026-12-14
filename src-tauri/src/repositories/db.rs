use crate::error::{AppError, AppResult};
use chrono::Utc;
use rusqlite::Connection;
use std::path::Path;
use std::sync::Mutex;

/// Quản lý kết nối SQLite cục bộ an toàn giữa các Tauri command.
pub struct Database {
    pub conn: Mutex<Connection>,
}

const DEFAULT_TOPICS: &[&str] = &[
    "Gia đình",
    "Công việc",
    "Du lịch",
    "Mua sắm",
    "Ẩm thực",
    "Hàng ngày",
];

impl Database {
    /// Mở hoặc tạo mới SQLite database tại `db_path`, chạy migration và seed chủ đề mặc định.
    pub fn open(db_path: &Path) -> AppResult<Self> {
        if let Some(parent) = db_path.parent() {
            std::fs::create_dir_all(parent).map_err(|e| {
                AppError::DatabaseError(format!("Không tạo được thư mục DB: {}", e))
            })?;
        }
        let conn = Connection::open(db_path)?;
        let db = Self {
            conn: Mutex::new(conn),
        };
        db.init_schema()?;
        Ok(db)
    }

    /// Khởi tạo database trong bộ nhớ phục vụ kiểm thử tự động (`cargo test`).
    #[cfg(test)]
    pub fn open_in_memory() -> AppResult<Self> {
        let conn = Connection::open_in_memory()?;
        let db = Self {
            conn: Mutex::new(conn),
        };
        db.init_schema()?;
        Ok(db)
    }

    fn init_schema(&self) -> AppResult<()> {
        let conn = self
            .conn
            .lock()
            .map_err(|_| AppError::DatabaseError("Không khóa được kết nối DB".to_string()))?;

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
        )?;

        let now = Utc::now().to_rfc3339();
        for topic_name in DEFAULT_TOPICS {
            conn.execute(
                "INSERT OR IGNORE INTO topics (name, is_default, created_at) VALUES (?1, 1, ?2)",
                rusqlite::params![topic_name, now],
            )?;
        }

        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_schema_creation_and_default_topics_seed() {
        let db = Database::open_in_memory().expect("Mở DB in-memory thành công");
        let conn = db.conn.lock().unwrap();
        let count: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM topics WHERE is_default = 1",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(count, DEFAULT_TOPICS.len() as i64);
    }

    #[test]
    fn test_constraints_reject_invalid_level_and_status() {
        let db = Database::open_in_memory().expect("Mở DB in-memory thành công");
        let conn = db.conn.lock().unwrap();
        let now = Utc::now().to_rfc3339();

        let bad_level = conn.execute(
            "INSERT INTO vocabularies (word, meaning_vi, definition_en, ipa, part_of_speech, level, examples_json, next_review_at, created_at, updated_at)
             VALUES ('apple', 'táo', 'a fruit', '/ˈæp.əl/', 'noun', 'Z9', '[]', ?1, ?1, ?1)",
            [&now],
        );
        assert!(bad_level.is_err());

        let bad_status = conn.execute(
            "INSERT INTO vocabularies (word, meaning_vi, definition_en, ipa, part_of_speech, level, examples_json, status, next_review_at, created_at, updated_at)
             VALUES ('apple', 'táo', 'a fruit', '/ˈæp.əl/', 'noun', 'A1', '[]', 'invalid', ?1, ?1, ?1)",
            [&now],
        );
        assert!(bad_status.is_err());
    }
}

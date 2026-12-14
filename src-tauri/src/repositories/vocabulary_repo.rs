use crate::error::{AppError, AppResult};
use crate::models::vocabulary::{
    ExamplePair, SaveVocabularyInput, TopicDto, UpdateVocabularyInput, VocabularyDto,
    VocabularyFilter,
};
use crate::repositories::db::Database;
use chrono::Utc;
use libsql::{params, params_from_iter, Row, Value};

fn parse_json_vec<T: serde::de::DeserializeOwned>(raw: &str) -> Vec<T> {
    serde_json::from_str::<Vec<T>>(raw).unwrap_or_default()
}

/// Ánh xạ một dòng truy vấn từ `vocabularies LEFT JOIN topics` sang `VocabularyDto`.
pub fn map_vocabulary_row(row: &Row) -> AppResult<VocabularyDto> {
    let examples_raw: String = row.get(7)?;
    let synonyms_raw: String = row.get(8)?;
    let antonyms_raw: String = row.get(9)?;
    let collocations_raw: String = row.get(10)?;

    Ok(VocabularyDto {
        id: row.get(0)?,
        word: row.get(1)?,
        meaning_vi: row.get(2)?,
        definition_en: row.get(3)?,
        ipa: row.get(4)?,
        part_of_speech: row.get(5)?,
        level: row.get(6)?,
        examples: parse_json_vec::<ExamplePair>(&examples_raw),
        synonyms: parse_json_vec::<String>(&synonyms_raw),
        antonyms: parse_json_vec::<String>(&antonyms_raw),
        collocations: parse_json_vec::<String>(&collocations_raw),
        notes: row.get(11)?,
        topic_id: row.get(12)?,
        topic_name: row.get(13)?,
        status: row.get(14)?,
        mastery_level: row.get(15)?,
        correct_count: row.get(16)?,
        wrong_count: row.get(17)?,
        consecutive_correct: row.get(18)?,
        next_review_at: row.get(19)?,
        created_at: row.get(20)?,
        updated_at: row.get(21)?,
    })
}

const SELECT_VOCAB_BASE: &str = "
    SELECT v.id, v.word, v.meaning_vi, v.definition_en, v.ipa, v.part_of_speech,
           v.level, v.examples_json, v.synonyms_json, v.antonyms_json, v.collocations_json,
           v.notes, v.topic_id, t.name AS topic_name, v.status, v.mastery_level,
           v.correct_count, v.wrong_count, v.consecutive_correct, v.next_review_at,
           v.created_at, v.updated_at
    FROM vocabularies v
    LEFT JOIN topics t ON t.id = v.topic_id
";

pub async fn list_topics(db: &Database) -> AppResult<Vec<TopicDto>> {
    let conn = db.connect().await?;
    let mut rows = conn
        .query(
            "SELECT t.id, t.name, t.is_default, COUNT(v.id) AS word_count
             FROM topics t
             LEFT JOIN vocabularies v ON v.topic_id = t.id
             GROUP BY t.id
             ORDER BY t.is_default DESC, t.name ASC",
            (),
        )
        .await?;

    let mut topics = Vec::new();
    while let Some(row) = rows.next().await? {
        let is_default_int: i64 = row.get(2)?;
        topics.push(TopicDto {
            id: row.get(0)?,
            name: row.get(1)?,
            is_default: is_default_int != 0,
            word_count: row.get(3)?,
        });
    }
    Ok(topics)
}

pub async fn create_topic(db: &Database, name: &str) -> AppResult<TopicDto> {
    let conn = db.connect().await?;
    let mut existing = conn
        .query("SELECT id FROM topics WHERE name = ?1", params![name])
        .await?;
    if existing.next().await?.is_some() {
        return Err(AppError::InvalidInput(format!(
            "Chủ đề \"{}\" đã tồn tại.",
            name
        )));
    }

    let now = Utc::now().to_rfc3339();
    let mut has_slug = false;
    let mut col_rows = conn.query("PRAGMA table_info(topics)", ()).await?;
    while let Some(row) = col_rows.next().await? {
        let col_name: String = row.get(1)?;
        if col_name == "slug" {
            has_slug = true;
            break;
        }
    }

    if has_slug {
        let slug = format!(
            "topic-{}",
            Utc::now().timestamp_millis()
        );
        conn.execute(
            "INSERT INTO topics (name, slug, is_default, created_at) VALUES (?1, ?2, 0, ?3)",
            params![name, slug, now],
        )
        .await?;
    } else {
        conn.execute(
            "INSERT INTO topics (name, is_default, created_at) VALUES (?1, 0, ?2)",
            params![name, now],
        )
        .await?;
    }
    let id = conn.last_insert_rowid();

    Ok(TopicDto {
        id,
        name: name.to_string(),
        is_default: false,
        word_count: 0,
    })
}

pub async fn list_vocabularies(
    db: &Database,
    filter: &VocabularyFilter,
) -> AppResult<Vec<VocabularyDto>> {
    let conn = db.connect().await?;
    let mut sql = String::from(SELECT_VOCAB_BASE);
    sql.push_str(" WHERE 1=1");
    let mut bind_values: Vec<Value> = Vec::new();
    let mut param_idx = 1usize;

    if let Some(q) = filter.query.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        let escaped = q
            .replace('\\', "\\\\")
            .replace('%', "\\%")
            .replace('_', "\\_");
        let pattern = format!("%{}%", escaped);
        sql.push_str(&format!(
            " AND (v.word LIKE ?{} ESCAPE '\\' OR v.meaning_vi LIKE ?{} ESCAPE '\\' OR v.notes LIKE ?{} ESCAPE '\\')",
            param_idx,
            param_idx + 1,
            param_idx + 2
        ));
        param_idx += 3;
        bind_values.push(Value::Text(pattern.clone()));
        bind_values.push(Value::Text(pattern.clone()));
        bind_values.push(Value::Text(pattern));
    }

    if let Some(topic_id) = filter.topic_id {
        sql.push_str(&format!(" AND v.topic_id = ?{}", param_idx));
        param_idx += 1;
        bind_values.push(Value::Integer(topic_id));
    }

    if let Some(status) = filter
        .status
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && *s != "all")
    {
        sql.push_str(&format!(" AND v.status = ?{}", param_idx));
        param_idx += 1;
        bind_values.push(Value::Text(status.to_string()));
    }

    if let Some(level) = filter
        .level
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && *s != "all")
    {
        sql.push_str(&format!(" AND v.level = ?{}", param_idx));
        param_idx += 1;
        bind_values.push(Value::Text(level.to_uppercase()));
    }

    sql.push_str(" ORDER BY v.created_at DESC, v.id DESC");

    if let Some(limit) = filter.limit {
        let safe_limit = limit.clamp(1, 200) as i64;
        let safe_offset = filter.offset.unwrap_or(0) as i64;
        sql.push_str(&format!(" LIMIT ?{} OFFSET ?{}", param_idx, param_idx + 1));
        bind_values.push(Value::Integer(safe_limit));
        bind_values.push(Value::Integer(safe_offset));
    }

    let mut rows = conn.query(&sql, params_from_iter(bind_values)).await?;
    let mut list = Vec::new();
    while let Some(row) = rows.next().await? {
        list.push(map_vocabulary_row(&row)?);
    }
    Ok(list)
}

pub async fn get_vocabulary_by_id(db: &Database, id: i64) -> AppResult<VocabularyDto> {
    let conn = db.connect().await?;
    let sql = format!("{} WHERE v.id = ?1", SELECT_VOCAB_BASE);
    let mut rows = conn.query(&sql, params![id]).await?;
    let row = rows.next().await?.ok_or_else(|| {
        AppError::NotFound("Không tìm thấy từ vựng trong kho cá nhân.".to_string())
    })?;
    map_vocabulary_row(&row)
}

pub async fn insert_vocabulary(
    db: &Database,
    input: &SaveVocabularyInput,
    normalized_word: &str,
) -> AppResult<VocabularyDto> {
    let conn = db.connect().await?;
    let mut dup = conn
        .query(
            "SELECT id FROM vocabularies WHERE word = ?1",
            params![normalized_word],
        )
        .await?;
    if dup.next().await?.is_some() {
        return Err(AppError::DuplicateWord(normalized_word.to_string()));
    }

    let now = Utc::now().to_rfc3339();
    let today = Utc::now().format("%Y-%m-%d").to_string();
    let examples_json = serde_json::to_string(&input.examples)?;
    let synonyms_json = serde_json::to_string(&input.synonyms)?;
    let antonyms_json = serde_json::to_string(&input.antonyms)?;
    let collocations_json = serde_json::to_string(&input.collocations)?;

    conn.execute(
        "INSERT INTO vocabularies (
            word, meaning_vi, definition_en, ipa, part_of_speech, level,
            examples_json, synonyms_json, antonyms_json, collocations_json,
            notes, topic_id, status, mastery_level, correct_count, wrong_count,
            consecutive_correct, next_review_at, created_at, updated_at
         ) VALUES (
            ?1, ?2, ?3, ?4, ?5, ?6,
            ?7, ?8, ?9, ?10,
            ?11, ?12, 'new', 0, 0, 0,
            0, ?13, ?13, ?13
         )",
        params![
            normalized_word,
            input.meaning_vi.trim(),
            input.definition_en.trim(),
            input.ipa.trim(),
            input.part_of_speech.trim(),
            input.level.trim().to_uppercase(),
            examples_json,
            synonyms_json,
            antonyms_json,
            collocations_json,
            input.notes.trim(),
            input.topic_id,
            now
        ],
    )
    .await?;
    let inserted_id = conn.last_insert_rowid();

    conn.execute(
        "INSERT INTO learning_history (activity_date, words_added, words_practiced, words_reviewed)
         VALUES (?1, 1, 0, 0)
         ON CONFLICT(activity_date) DO UPDATE SET words_added = words_added + 1",
        params![today],
    )
    .await?;

    drop(conn);
    get_vocabulary_by_id(db, inserted_id).await
}

pub async fn update_vocabulary(
    db: &Database,
    input: &UpdateVocabularyInput,
) -> AppResult<VocabularyDto> {
    let conn = db.connect().await?;
    let mut exists = conn
        .query("SELECT id FROM vocabularies WHERE id = ?1", params![input.id])
        .await?;
    if exists.next().await?.is_none() {
        return Err(AppError::NotFound(
            "Không tìm thấy từ vựng cần cập nhật.".to_string(),
        ));
    }

    let now = Utc::now().to_rfc3339();
    if input.clear_topic.unwrap_or(false) {
        conn.execute(
            "UPDATE vocabularies SET topic_id = NULL, updated_at = ?1 WHERE id = ?2",
            params![now.clone(), input.id],
        )
        .await?;
    } else if let Some(topic_id) = input.topic_id {
        conn.execute(
            "UPDATE vocabularies SET topic_id = ?1, updated_at = ?2 WHERE id = ?3",
            params![topic_id, now.clone(), input.id],
        )
        .await?;
    }

    if let Some(notes) = input.notes.as_deref() {
        conn.execute(
            "UPDATE vocabularies SET notes = ?1, updated_at = ?2 WHERE id = ?3",
            params![notes.trim(), now.clone(), input.id],
        )
        .await?;
    }

    if let Some(status) = input.status.as_deref() {
        let trimmed_status = status.trim();
        conn.execute(
            "UPDATE vocabularies
             SET status = ?1,
                 mastery_level = CASE
                   WHEN ?1 = 'mastered' THEN MAX(mastery_level, 3)
                   WHEN ?1 = 'new' THEN 0
                   WHEN ?1 = 'learning' THEN MIN(mastery_level, 2)
                   ELSE mastery_level
                 END,
                 updated_at = ?2
             WHERE id = ?3",
            params![trimmed_status, now, input.id],
        )
        .await?;
    }

    drop(conn);
    get_vocabulary_by_id(db, input.id).await
}

pub async fn delete_vocabulary(db: &Database, id: i64) -> AppResult<()> {
    let conn = db.connect().await?;
    let affected = conn
        .execute("DELETE FROM vocabularies WHERE id = ?1", params![id])
        .await?;
    if affected == 0 {
        return Err(AppError::NotFound(
            "Không tìm thấy từ vựng cần xóa.".to_string(),
        ));
    }
    Ok(())
}

/// Lấy hàng đợi từ vựng đến hạn ôn tập, ưu tiên từ hay trả lời sai lên trước.
pub async fn list_due_reviews(db: &Database, limit: usize) -> AppResult<Vec<VocabularyDto>> {
    let conn = db.connect().await?;
    let now = Utc::now().to_rfc3339();
    let sql = format!(
        "{} WHERE v.next_review_at <= ?1
         ORDER BY v.wrong_count DESC, v.mastery_level ASC, v.next_review_at ASC
         LIMIT ?2",
        SELECT_VOCAB_BASE
    );

    let mut rows = conn.query(&sql, params![now, limit as i64]).await?;
    let mut list = Vec::new();
    while let Some(row) = rows.next().await? {
        list.push(map_vocabulary_row(&row)?);
    }
    Ok(list)
}

/// Lưu kết quả một lượt ôn tập, cập nhật chỉ số ghi nhớ và lịch sử học tập ngày.
pub async fn apply_review_outcome(
    db: &Database,
    vocabulary_id: i64,
    new_status: &str,
    mastery_level: i64,
    correct_count: i64,
    wrong_count: i64,
    consecutive_correct: i64,
    next_review_at: &str,
) -> AppResult<VocabularyDto> {
    let conn = db.connect().await?;
    let now = Utc::now().to_rfc3339();
    let today = Utc::now().format("%Y-%m-%d").to_string();

    conn.execute(
        "UPDATE vocabularies
         SET status = ?1, mastery_level = ?2, correct_count = ?3,
             wrong_count = ?4, consecutive_correct = ?5,
             next_review_at = ?6, updated_at = ?7
         WHERE id = ?8",
        params![
            new_status,
            mastery_level,
            correct_count,
            wrong_count,
            consecutive_correct,
            next_review_at,
            now.clone(),
            vocabulary_id
        ],
    )
    .await?;

    conn.execute(
        "INSERT INTO study_sessions (session_type, quiz_id, total_questions, correct_count, completed_at, created_at)
         VALUES ('review', NULL, 1, ?1, ?2, ?2)",
        params![if consecutive_correct > 0 { 1 } else { 0 }, now],
    )
    .await?;

    conn.execute(
        "INSERT INTO learning_history (activity_date, words_added, words_practiced, words_reviewed)
         VALUES (?1, 0, 0, 1)
         ON CONFLICT(activity_date) DO UPDATE SET words_reviewed = words_reviewed + 1",
        params![today],
    )
    .await?;

    drop(conn);
    get_vocabulary_by_id(db, vocabulary_id).await
}

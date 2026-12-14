use crate::error::{AppError, AppResult};
use crate::models::vocabulary::{
    ExamplePair, SaveVocabularyInput, TopicDto, UpdateVocabularyInput, VocabularyDto,
    VocabularyFilter,
};
use crate::repositories::db::Database;
use chrono::Utc;
use rusqlite::{params, OptionalExtension, Row};

fn parse_json_vec<T: serde::de::DeserializeOwned>(raw: &str) -> Vec<T> {
    serde_json::from_str::<Vec<T>>(raw).unwrap_or_default()
}

/// Ánh xạ một dòng truy vấn từ `vocabularies LEFT JOIN topics` sang `VocabularyDto`.
pub fn map_vocabulary_row(row: &Row<'_>) -> rusqlite::Result<VocabularyDto> {
    let examples_raw: String = row.get("examples_json")?;
    let synonyms_raw: String = row.get("synonyms_json")?;
    let antonyms_raw: String = row.get("antonyms_json")?;
    let collocations_raw: String = row.get("collocations_json")?;

    Ok(VocabularyDto {
        id: row.get("id")?,
        word: row.get("word")?,
        meaning_vi: row.get("meaning_vi")?,
        definition_en: row.get("definition_en")?,
        ipa: row.get("ipa")?,
        part_of_speech: row.get("part_of_speech")?,
        level: row.get("level")?,
        examples: parse_json_vec::<ExamplePair>(&examples_raw),
        synonyms: parse_json_vec::<String>(&synonyms_raw),
        antonyms: parse_json_vec::<String>(&antonyms_raw),
        collocations: parse_json_vec::<String>(&collocations_raw),
        notes: row.get("notes")?,
        topic_id: row.get("topic_id")?,
        topic_name: row.get("topic_name")?,
        status: row.get("status")?,
        mastery_level: row.get("mastery_level")?,
        correct_count: row.get("correct_count")?,
        wrong_count: row.get("wrong_count")?,
        consecutive_correct: row.get("consecutive_correct")?,
        next_review_at: row.get("next_review_at")?,
        created_at: row.get("created_at")?,
        updated_at: row.get("updated_at")?,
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

pub fn list_topics(db: &Database) -> AppResult<Vec<TopicDto>> {
    let conn = db
        .conn
        .lock()
        .map_err(|_| AppError::DatabaseError("Không khóa được kết nối DB".to_string()))?;

    let mut stmt = conn.prepare(
        "SELECT t.id, t.name, t.is_default, COUNT(v.id) AS word_count
         FROM topics t
         LEFT JOIN vocabularies v ON v.topic_id = t.id
         GROUP BY t.id
         ORDER BY t.is_default DESC, t.name ASC",
    )?;

    let rows = stmt.query_map([], |row| {
        let is_default_int: i64 = row.get(2)?;
        Ok(TopicDto {
            id: row.get(0)?,
            name: row.get(1)?,
            is_default: is_default_int != 0,
            word_count: row.get(3)?,
        })
    })?;

    let mut topics = Vec::new();
    for item in rows {
        topics.push(item?);
    }
    Ok(topics)
}

pub fn create_topic(db: &Database, name: &str) -> AppResult<TopicDto> {
    let conn = db
        .conn
        .lock()
        .map_err(|_| AppError::DatabaseError("Không khóa được kết nối DB".to_string()))?;

    let existing: Option<i64> = conn
        .query_row("SELECT id FROM topics WHERE name = ?1", [name], |r| r.get(0))
        .optional()?;
    if existing.is_some() {
        return Err(AppError::InvalidInput(format!(
            "Chủ đề \"{}\" đã tồn tại.",
            name
        )));
    }

    let now = Utc::now().to_rfc3339();
    conn.execute(
        "INSERT INTO topics (name, is_default, created_at) VALUES (?1, 0, ?2)",
        params![name, now],
    )?;
    let id = conn.last_insert_rowid();

    Ok(TopicDto {
        id,
        name: name.to_string(),
        is_default: false,
        word_count: 0,
    })
}

pub fn list_vocabularies(db: &Database, filter: &VocabularyFilter) -> AppResult<Vec<VocabularyDto>> {
    let conn = db
        .conn
        .lock()
        .map_err(|_| AppError::DatabaseError("Không khóa được kết nối DB".to_string()))?;

    let mut sql = String::from(SELECT_VOCAB_BASE);
    sql.push_str(" WHERE 1=1");
    let mut bind_values: Vec<rusqlite::types::Value> = Vec::new();

    if let Some(q) = filter.query.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        let pattern = format!("%{}%", q);
        sql.push_str(" AND (v.word LIKE ? OR v.meaning_vi LIKE ? OR v.notes LIKE ?)");
        bind_values.push(pattern.clone().into());
        bind_values.push(pattern.clone().into());
        bind_values.push(pattern.into());
    }

    if let Some(topic_id) = filter.topic_id {
        sql.push_str(" AND v.topic_id = ?");
        bind_values.push(topic_id.into());
    }

    if let Some(status) = filter
        .status
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && *s != "all")
    {
        sql.push_str(" AND v.status = ?");
        bind_values.push(status.to_string().into());
    }

    if let Some(level) = filter
        .level
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && *s != "all")
    {
        sql.push_str(" AND v.level = ?");
        bind_values.push(level.to_uppercase().into());
    }

    sql.push_str(" ORDER BY v.created_at DESC, v.id DESC");

    let mut stmt = conn.prepare(&sql)?;
    let rows = stmt.query_map(rusqlite::params_from_iter(bind_values.iter()), map_vocabulary_row)?;

    let mut list = Vec::new();
    for item in rows {
        list.push(item?);
    }
    Ok(list)
}

pub fn get_vocabulary_by_id(db: &Database, id: i64) -> AppResult<VocabularyDto> {
    let conn = db
        .conn
        .lock()
        .map_err(|_| AppError::DatabaseError("Không khóa được kết nối DB".to_string()))?;

    let sql = format!("{} WHERE v.id = ?1", SELECT_VOCAB_BASE);
    conn.query_row(&sql, [id], map_vocabulary_row)
        .optional()?
        .ok_or_else(|| AppError::NotFound("Không tìm thấy từ vựng trong kho cá nhân.".to_string()))
}

pub fn insert_vocabulary(
    db: &Database,
    input: &SaveVocabularyInput,
    normalized_word: &str,
) -> AppResult<VocabularyDto> {
    let id = {
        let conn = db
            .conn
            .lock()
            .map_err(|_| AppError::DatabaseError("Không khóa được kết nối DB".to_string()))?;

        let dup: Option<i64> = conn
            .query_row(
                "SELECT id FROM vocabularies WHERE word = ?1",
                [normalized_word],
                |r| r.get(0),
            )
            .optional()?;
        if dup.is_some() {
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
        )?;
        let inserted_id = conn.last_insert_rowid();

        conn.execute(
            "INSERT INTO learning_history (activity_date, words_added, words_practiced, words_reviewed)
             VALUES (?1, 1, 0, 0)
             ON CONFLICT(activity_date) DO UPDATE SET words_added = words_added + 1",
            [today],
        )?;

        inserted_id
    };

    get_vocabulary_by_id(db, id)
}

pub fn update_vocabulary(db: &Database, input: &UpdateVocabularyInput) -> AppResult<VocabularyDto> {
    {
        let conn = db
            .conn
            .lock()
            .map_err(|_| AppError::DatabaseError("Không khóa được kết nối DB".to_string()))?;

        let exists: Option<i64> = conn
            .query_row("SELECT id FROM vocabularies WHERE id = ?1", [input.id], |r| {
                r.get(0)
            })
            .optional()?;
        if exists.is_none() {
            return Err(AppError::NotFound(
                "Không tìm thấy từ vựng cần cập nhật.".to_string(),
            ));
        }

        let now = Utc::now().to_rfc3339();
        if input.clear_topic.unwrap_or(false) {
            conn.execute(
                "UPDATE vocabularies SET topic_id = NULL, updated_at = ?1 WHERE id = ?2",
                params![now, input.id],
            )?;
        } else if let Some(topic_id) = input.topic_id {
            conn.execute(
                "UPDATE vocabularies SET topic_id = ?1, updated_at = ?2 WHERE id = ?3",
                params![topic_id, now, input.id],
            )?;
        }

        if let Some(notes) = input.notes.as_deref() {
            conn.execute(
                "UPDATE vocabularies SET notes = ?1, updated_at = ?2 WHERE id = ?3",
                params![notes.trim(), now, input.id],
            )?;
        }

        if let Some(status) = input.status.as_deref() {
            conn.execute(
                "UPDATE vocabularies SET status = ?1, updated_at = ?2 WHERE id = ?3",
                params![status.trim(), now, input.id],
            )?;
        }
    }

    get_vocabulary_by_id(db, input.id)
}

pub fn delete_vocabulary(db: &Database, id: i64) -> AppResult<()> {
    let conn = db
        .conn
        .lock()
        .map_err(|_| AppError::DatabaseError("Không khóa được kết nối DB".to_string()))?;
    let affected = conn.execute("DELETE FROM vocabularies WHERE id = ?1", [id])?;
    if affected == 0 {
        return Err(AppError::NotFound(
            "Không tìm thấy từ vựng cần xóa.".to_string(),
        ));
    }
    Ok(())
}

/// Lấy hàng đợi từ vựng đến hạn ôn tập, ưu tiên từ hay trả lời sai lên trước.
pub fn list_due_reviews(db: &Database, limit: usize) -> AppResult<Vec<VocabularyDto>> {
    let conn = db
        .conn
        .lock()
        .map_err(|_| AppError::DatabaseError("Không khóa được kết nối DB".to_string()))?;

    let now = Utc::now().to_rfc3339();
    let sql = format!(
        "{} WHERE v.next_review_at <= ?1
         ORDER BY v.wrong_count DESC, v.mastery_level ASC, v.next_review_at ASC
         LIMIT ?2",
        SELECT_VOCAB_BASE
    );

    let mut stmt = conn.prepare(&sql)?;
    let rows = stmt.query_map(params![now, limit as i64], map_vocabulary_row)?;

    let mut list = Vec::new();
    for item in rows {
        list.push(item?);
    }
    Ok(list)
}

/// Lưu kết quả một lượt ôn tập, cập nhật chỉ số ghi nhớ và lịch sử học tập ngày.
pub fn apply_review_outcome(
    db: &Database,
    vocabulary_id: i64,
    new_status: &str,
    mastery_level: i64,
    correct_count: i64,
    wrong_count: i64,
    consecutive_correct: i64,
    next_review_at: &str,
) -> AppResult<VocabularyDto> {
    {
        let conn = db
            .conn
            .lock()
            .map_err(|_| AppError::DatabaseError("Không khóa được kết nối DB".to_string()))?;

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
                now,
                vocabulary_id
            ],
        )?;

        conn.execute(
            "INSERT INTO study_sessions (session_type, quiz_id, total_questions, correct_count, completed_at, created_at)
             VALUES ('review', NULL, 1, ?1, ?2, ?2)",
            params![if consecutive_correct > 0 { 1 } else { 0 }, now],
        )?;

        conn.execute(
            "INSERT INTO learning_history (activity_date, words_added, words_practiced, words_reviewed)
             VALUES (?1, 0, 0, 1)
             ON CONFLICT(activity_date) DO UPDATE SET words_reviewed = words_reviewed + 1",
            [today],
        )?;
    }

    get_vocabulary_by_id(db, vocabulary_id)
}

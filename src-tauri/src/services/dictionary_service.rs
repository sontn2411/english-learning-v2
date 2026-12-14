use crate::error::AppResult;
use crate::models::vocabulary::DictionaryEntryDto;
use crate::repositories::db::Database;
use crate::services::ai_service::{
    normalize_english_word, request_ai_json, validate_dictionary_entry, AiConfig,
    RawAiDictionaryPayload,
};

const DICTIONARY_SYSTEM_PROMPT: &str = r#"Bạn là trợ lý từ điển tiếng Anh dành cho người Việt Nam mới bắt đầu (trình độ CEFR A1-A2).
Hãy trả về DUY NHẤT một đối tượng JSON hợp lệ (không thêm markdown) với đúng các trường camelCase sau:
{
  "word": "từ tiếng Anh chuẩn",
  "meaningVi": "nghĩa tiếng Việt ngắn gọn, dễ hiểu",
  "definitionEn": "định nghĩa tiếng Anh đơn giản ở mức A1-A2",
  "ipa": "/phiên âm IPA/",
  "partOfSpeech": "loại từ (ví dụ: noun, verb, adjective)",
  "level": "một trong các giá trị: A1, A2, B1, B2, C1, C2",
  "examples": [
    { "en": "câu ví dụ tiếng Anh đơn giản", "vi": "bản dịch tiếng Việt tự nhiên" }
  ],
  "synonyms": ["từ đồng nghĩa (nếu có)"],
  "antonyms": ["từ trái nghĩa (nếu có)"],
  "collocations": ["cụm từ thường đi cùng (nếu có)"]
}"#;

/// Kiểm tra xem từ tiếng Anh đã tồn tại trong kho cá nhân chưa.
pub async fn is_word_saved(db: &Database, normalized_word: &str) -> AppResult<bool> {
    let conn = db.connect().await?;
    let mut rows = conn
        .query(
            "SELECT COUNT(*) FROM vocabularies WHERE word = ?1",
            libsql::params![normalized_word],
        )
        .await?;
    let count: i64 = rows
        .next()
        .await?
        .map(|r| r.get::<i64>(0))
        .transpose()?
        .unwrap_or(0);
    Ok(count > 0)
}

/// Tra cứu từ tiếng Anh bằng AI ở Rust Backend và kiểm tra hợp lệ đủ 9 nhóm thông tin.
pub async fn lookup_word_with_ai(
    db: &Database,
    cfg: &AiConfig,
    raw_word: &str,
) -> AppResult<DictionaryEntryDto> {
    let normalized = normalize_english_word(raw_word)?;
    let already_saved = is_word_saved(db, &normalized).await?;

    let user_prompt = format!(
        "Tra cứu từ tiếng Anh: \"{}\". Trình bày dễ hiểu cho người Việt Nam trình độ A1-A2.",
        normalized
    );

    let raw_payload: RawAiDictionaryPayload =
        request_ai_json(cfg, DICTIONARY_SYSTEM_PROMPT, &user_prompt).await?;

    validate_dictionary_entry(raw_payload, already_saved)
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::Utc;

    #[tokio::test]
    async fn test_is_word_saved_case_insensitive() {
        let db = Database::open_in_memory().await.unwrap();
        assert!(!is_word_saved(&db, "breakfast").await.unwrap());

        {
            let conn = db.connect().await.unwrap();
            let now = Utc::now().to_rfc3339();
            conn.execute(
                "INSERT INTO vocabularies (word, meaning_vi, definition_en, ipa, part_of_speech, level, examples_json, next_review_at, created_at, updated_at)
                 VALUES ('Breakfast', 'bữa sáng', 'morning meal', '/ˈbrek.fəst/', 'noun', 'A1', '[]', ?1, ?1, ?1)",
                libsql::params![now],
            )
            .await
            .unwrap();
        }

        assert!(is_word_saved(&db, "breakfast").await.unwrap());
    }
}

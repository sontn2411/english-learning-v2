use std::collections::{HashMap, HashSet};

use crate::error::{AppError, AppResult};
use crate::models::vocabulary::{
    BatchLookupItemDto, BatchLookupResultDto, DictionaryEntryDto,
};
use crate::repositories::db::Database;
use crate::repositories::vocabulary_repo;
use crate::services::ai_service::{
    normalize_english_word, request_ai_batch_dictionary, request_ai_json,
    validate_dictionary_entry, AiConfig, RawAiBatchDictionaryItem, RawAiDictionaryPayload,
};

const BATCH_CHUNK_SIZE: usize = 8;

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

/// Chuẩn hóa và khử trùng danh sách từ đầu vào (không giới hạn số lượng, tự động chia lô xử lý).
pub fn prepare_batch_words(raw_words: &[String]) -> AppResult<Vec<String>> {
    let mut seen = HashSet::new();
    let mut normalized_list = Vec::new();

    for raw in raw_words {
        let trimmed = raw.trim();
        if trimmed.is_empty() {
            continue;
        }
        let normalized = normalize_english_word(trimmed)?;
        if seen.insert(normalized.clone()) {
            normalized_list.push(normalized);
        }
    }

    if normalized_list.is_empty() {
        return Err(AppError::InvalidInput(
            "Vui lòng nhập ít nhất 1 từ tiếng Anh hợp lệ.".to_string(),
        ));
    }

    Ok(normalized_list)
}

fn map_batch_ai_items(
    raw_items: Vec<RawAiBatchDictionaryItem>,
    topic_lookup: &HashMap<String, (i64, String)>,
) -> HashMap<String, BatchLookupItemDto> {
    let mut map = HashMap::new();
    for item in raw_items {
        let fallback_word = item.entry.word.clone().unwrap_or_default().trim().to_lowercase();
        let suggested_raw = item
            .suggested_topic
            .as_deref()
            .map(|s| s.split_whitespace().collect::<Vec<_>>().join(" "))
            .unwrap_or_default();
        let matched_topic = topic_lookup.get(&suggested_raw.to_lowercase()).cloned();
        let (suggested_topic_id, suggested_topic_name) = match matched_topic {
            Some((id, name)) => (Some(id), Some(name)),
            None if !suggested_raw.is_empty() => (None, Some(suggested_raw)),
            None => (None, None),
        };

        match validate_dictionary_entry(item.entry, false) {
            Ok(entry) => {
                let key = entry.word.trim().to_lowercase();
                map.insert(
                    key,
                    BatchLookupItemDto {
                        word: entry.word.clone(),
                        status: "ok".to_string(),
                        entry: Some(entry),
                        suggested_topic_id,
                        suggested_topic_name,
                        error_vi: None,
                    },
                );
            }
            Err(err) if !fallback_word.is_empty() => {
                map.insert(
                    fallback_word.clone(),
                    BatchLookupItemDto {
                        word: fallback_word,
                        status: "error".to_string(),
                        entry: None,
                        suggested_topic_id: None,
                        suggested_topic_name: None,
                        error_vi: Some(err.to_string()),
                    },
                );
            }
            Err(_) => {}
        }
    }
    map
}

/// Tra cứu danh sách nhiều từ cùng lúc: lọc trùng, bỏ qua từ đã có, chia nhóm 8 từ gọi AI.
pub async fn lookup_words_batch_with_ai(
    db: &Database,
    cfg: &AiConfig,
    raw_words: Vec<String>,
) -> AppResult<BatchLookupResultDto> {
    let words = prepare_batch_words(&raw_words)?;

    let topics = vocabulary_repo::list_topics(db).await?;
    let topic_names: Vec<String> = topics.iter().map(|t| t.name.clone()).collect();
    let topic_lookup: HashMap<String, (i64, String)> = topics
        .into_iter()
        .map(|t| (t.name.trim().to_lowercase(), (t.id, t.name)))
        .collect();

    let mut existing_words = HashSet::new();
    {
        let conn = db.connect().await?;
        let mut rows = conn.query("SELECT LOWER(word) FROM vocabularies", ()).await?;
        while let Some(row) = rows.next().await? {
            if let Ok(w) = row.get::<String>(0) {
                existing_words.insert(w);
            }
        }
    }

    let mut new_words = Vec::new();
    for w in &words {
        if !existing_words.contains(w) {
            new_words.push(w.clone());
        }
    }

    let mut resolved: HashMap<String, BatchLookupItemDto> = HashMap::new();
    for chunk in new_words.chunks(BATCH_CHUNK_SIZE) {
        match request_ai_batch_dictionary(cfg, chunk, &topic_names).await {
            Ok(raw_items) => {
                let mut chunk_map = map_batch_ai_items(raw_items, &topic_lookup);
                let missing: Vec<String> = chunk
                    .iter()
                    .filter(|w| !chunk_map.contains_key(*w))
                    .cloned()
                    .collect();

                if !missing.is_empty() && missing.len() < chunk.len() {
                    if let Ok(retry_items) =
                        request_ai_batch_dictionary(cfg, &missing, &topic_names).await
                    {
                        let retry_map = map_batch_ai_items(retry_items, &topic_lookup);
                        chunk_map.extend(retry_map);
                    }
                }

                for (k, v) in chunk_map {
                    resolved.insert(k, v);
                }
            }
            Err(AppError::AiNotConfigured) => {
                return Err(AppError::AiNotConfigured);
            }
            Err(err) => {
                let err_msg = err.to_string();
                for w in chunk {
                    resolved.insert(
                        w.clone(),
                        BatchLookupItemDto {
                            word: w.clone(),
                            status: "error".to_string(),
                            entry: None,
                            suggested_topic_id: None,
                            suggested_topic_name: None,
                            error_vi: Some(err_msg.clone()),
                        },
                    );
                }
            }
        }
    }

    let items = words
        .into_iter()
        .map(|w| {
            if existing_words.contains(&w) {
                BatchLookupItemDto {
                    word: w,
                    status: "already_saved".to_string(),
                    entry: None,
                    suggested_topic_id: None,
                    suggested_topic_name: None,
                    error_vi: None,
                }
            } else if let Some(found) = resolved.remove(&w) {
                found
            } else {
                BatchLookupItemDto {
                    word: w,
                    status: "error".to_string(),
                    entry: None,
                    suggested_topic_id: None,
                    suggested_topic_name: None,
                    error_vi: Some("AI chưa trả về dữ liệu hợp lệ cho từ này.".to_string()),
                }
            }
        })
        .collect();

    Ok(BatchLookupResultDto { items })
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

    #[test]
    fn test_prepare_batch_words_dedup_and_large_list() {
        let input = vec![
            "  Apple ".to_string(),
            "apple".to_string(),
            "".to_string(),
            "Banana".to_string(),
        ];
        let res = prepare_batch_words(&input).unwrap();
        assert_eq!(res, vec!["apple".to_string(), "banana".to_string()]);

        let unique_many: Vec<String> = (0..35)
            .map(|i| {
                let first = (b'a' + (i / 26)) as char;
                let second = (b'a' + (i % 26)) as char;
                format!("w{}{}", first, second)
            })
            .collect();
        assert_eq!(prepare_batch_words(&unique_many).unwrap().len(), 35);
    }
}

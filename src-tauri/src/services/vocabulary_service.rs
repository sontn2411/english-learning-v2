use crate::error::{AppError, AppResult};
use crate::models::vocabulary::{
    SaveVocabularyInput, TopicDto, UpdateVocabularyInput, VocabularyDto, VocabularyFilter,
};
use crate::repositories::db::Database;
use crate::repositories::vocabulary_repo;
use crate::services::ai_service::normalize_english_word;

const VALID_LEVELS: &[&str] = &["A1", "A2", "B1", "B2", "C1", "C2"];
const VALID_STATUSES: &[&str] = &["new", "learning", "mastered"];

pub async fn list_topics(db: &Database) -> AppResult<Vec<TopicDto>> {
    vocabulary_repo::list_topics(db).await
}

pub async fn create_topic(db: &Database, raw_name: &str) -> AppResult<TopicDto> {
    let name = raw_name.split_whitespace().collect::<Vec<_>>().join(" ");
    if name.is_empty() || name.len() > 50 {
        return Err(AppError::InvalidInput(
            "Tên chủ đề phải từ 1 đến 50 ký tự.".to_string(),
        ));
    }
    vocabulary_repo::create_topic(db, &name).await
}

pub async fn list_vocabularies(
    db: &Database,
    filter: &VocabularyFilter,
) -> AppResult<Vec<VocabularyDto>> {
    if let Some(status) = filter.status.as_deref().filter(|s| *s != "all" && !s.is_empty()) {
        if !VALID_STATUSES.contains(&status) {
            return Err(AppError::InvalidInput(
                "Trạng thái từ vựng không hợp lệ.".to_string(),
            ));
        }
    }
    if let Some(level) = filter.level.as_deref().filter(|l| *l != "all" && !l.is_empty()) {
        if !VALID_LEVELS.contains(&level.to_uppercase().as_str()) {
            return Err(AppError::InvalidInput(
                "Trình độ CEFR không hợp lệ.".to_string(),
            ));
        }
    }
    vocabulary_repo::list_vocabularies(db, filter).await
}

pub async fn save_vocabulary(db: &Database, input: &SaveVocabularyInput) -> AppResult<VocabularyDto> {
    let normalized_word = normalize_english_word(&input.word)?;
    if input.meaning_vi.trim().is_empty() || input.definition_en.trim().is_empty() {
        return Err(AppError::InvalidInput(
            "Nghĩa tiếng Việt và định nghĩa tiếng Anh không được để trống.".to_string(),
        ));
    }

    let level_upper = input.level.trim().to_uppercase();
    if !VALID_LEVELS.contains(&level_upper.as_str()) {
        return Err(AppError::InvalidInput(
            "Trình độ CEFR phải thuộc A1, A2, B1, B2, C1 hoặc C2.".to_string(),
        ));
    }

    vocabulary_repo::insert_vocabulary(db, input, &normalized_word).await
}

pub async fn save_vocabularies_batch(
    db: &Database,
    items: &[crate::models::vocabulary::SaveBatchVocabularyItem],
) -> AppResult<crate::models::vocabulary::BatchSaveResultDto> {
    if items.is_empty() {
        return Err(AppError::InvalidInput(
            "Không có từ vựng nào để lưu.".to_string(),
        ));
    }

    let mut topic_map: std::collections::HashMap<String, i64> = list_topics(db)
        .await?
        .into_iter()
        .map(|t| (t.name.trim().to_lowercase(), t.id))
        .collect();

    let mut saved_words = Vec::new();
    let mut skipped_count = 0usize;
    let mut errors = Vec::new();

    for batch_item in items {
        let mut input = batch_item.input.clone();

        if input.topic_id.is_none() {
            if let Some(raw_topic) = batch_item.new_topic_name.as_deref() {
                let cleaned = raw_topic.split_whitespace().collect::<Vec<_>>().join(" ");
                if !cleaned.is_empty() {
                    let key = cleaned.to_lowercase();
                    if let Some(&existing_id) = topic_map.get(&key) {
                        input.topic_id = Some(existing_id);
                    } else if let Ok(created) = create_topic(db, &cleaned).await {
                        topic_map.insert(key, created.id);
                        input.topic_id = Some(created.id);
                    }
                }
            }
        }

        match save_vocabulary(db, &input).await {
            Ok(saved) => saved_words.push(saved),
            Err(AppError::DuplicateWord(_)) => skipped_count += 1,
            Err(err) => errors.push(crate::models::vocabulary::BatchSaveErrorDto {
                word: input.word.clone(),
                message_vi: err.to_string(),
            }),
        }
    }

    Ok(crate::models::vocabulary::BatchSaveResultDto {
        saved_count: saved_words.len(),
        skipped_count,
        saved_words,
        errors,
    })
}

pub async fn update_vocabulary(
    db: &Database,
    input: &UpdateVocabularyInput,
) -> AppResult<VocabularyDto> {
    if let Some(status) = input.status.as_deref() {
        if !VALID_STATUSES.contains(&status.trim()) {
            return Err(AppError::InvalidInput(
                "Trạng thái ghi nhớ phải là Mới lưu, Đang học hoặc Đã thuộc.".to_string(),
            ));
        }
    }
    vocabulary_repo::update_vocabulary(db, input).await
}

pub async fn delete_vocabulary(db: &Database, id: i64) -> AppResult<()> {
    vocabulary_repo::delete_vocabulary(db, id).await
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::vocabulary::ExamplePair;
    use chrono::Utc;

    fn sample_input(word: &str) -> SaveVocabularyInput {
        SaveVocabularyInput {
            word: word.to_string(),
            meaning_vi: "bữa sáng".to_string(),
            definition_en: "the first meal of the day".to_string(),
            ipa: "/ˈbrek.fəst/".to_string(),
            part_of_speech: "noun".to_string(),
            level: "A1".to_string(),
            examples: vec![ExamplePair {
                en: "I eat breakfast every day.".to_string(),
                vi: "Tôi ăn sáng mỗi ngày.".to_string(),
            }],
            synonyms: vec!["morning meal".to_string()],
            antonyms: vec![],
            collocations: vec!["have breakfast".to_string()],
            notes: "Từ cơ bản".to_string(),
            topic_id: None,
        }
    }

    #[tokio::test]
    async fn test_save_prevents_duplicates_and_records_learning_history() {
        let db = Database::open_in_memory().await.unwrap();
        let saved = save_vocabulary(&db, &sample_input("Breakfast")).await.unwrap();
        assert_eq!(saved.word, "breakfast");
        assert_eq!(saved.status, "new");

        let dup = save_vocabulary(&db, &sample_input("  BREAKFAST  ")).await;
        assert!(matches!(dup, Err(AppError::DuplicateWord(_))));

        let today = Utc::now().format("%Y-%m-%d").to_string();
        let conn = db.connect().await.unwrap();
        let words_added: i64 = conn
            .query(
                "SELECT words_added FROM learning_history WHERE activity_date = ?1",
                libsql::params![today],
            )
            .await
            .unwrap()
            .next()
            .await
            .unwrap()
            .unwrap()
            .get(0)
            .unwrap();
        assert_eq!(words_added, 1);
    }

    #[tokio::test]
    async fn test_filter_and_update_vocabulary_status_and_notes() {
        let db = Database::open_in_memory().await.unwrap();
        let topic = create_topic(&db, "Bữa ăn").await.unwrap();
        let mut input = sample_input("dinner");
        input.topic_id = Some(topic.id);
        let saved = save_vocabulary(&db, &input).await.unwrap();

        let updated = update_vocabulary(
            &db,
            &UpdateVocabularyInput {
                id: saved.id,
                topic_id: None,
                clear_topic: None,
                notes: Some("Bữa tối gia đình".to_string()),
                status: Some("learning".to_string()),
            },
        )
        .await
        .unwrap();
        assert_eq!(updated.status, "learning");
        assert_eq!(updated.notes, "Bữa tối gia đình");

        let filtered = list_vocabularies(
            &db,
            &VocabularyFilter {
                query: Some("dinner".to_string()),
                topic_id: Some(topic.id),
                status: Some("learning".to_string()),
                level: Some("A1".to_string()),
                ..Default::default()
            },
        )
        .await
        .unwrap();
        assert_eq!(filtered.len(), 1);
        assert_eq!(filtered[0].id, saved.id);
    }
}

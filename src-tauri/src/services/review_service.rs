use crate::error::AppResult;
use crate::models::vocabulary::{ReviewItemDto, VocabularyDto};
use crate::repositories::db::Database;
use crate::repositories::vocabulary_repo;
use chrono::{Duration, Utc};

/// Khoảng giãn cách (ngày) theo `mastery_level` 0..=5.
const REVIEW_INTERVAL_DAYS: [i64; 6] = [1, 1, 3, 7, 14, 30];

pub async fn get_due_reviews(db: &Database, limit: usize) -> AppResult<Vec<ReviewItemDto>> {
    let items = vocabulary_repo::list_due_reviews(db, limit.clamp(1, 50)).await?;
    Ok(items
        .into_iter()
        .map(|vocabulary| ReviewItemDto { vocabulary })
        .collect())
}

/// Tính toán lịch ôn tập tiếp theo dựa trên kết quả trả lời (thuật toán lặp lại ngắt quãng xác định).
pub async fn submit_review_answer(
    db: &Database,
    vocabulary_id: i64,
    is_correct: bool,
) -> AppResult<VocabularyDto> {
    let vocab = vocabulary_repo::get_vocabulary_by_id(db, vocabulary_id).await?;
    let now = Utc::now();

    let (mastery_level, correct_count, wrong_count, consecutive_correct, new_status, next_review_at) =
        if is_correct {
            let next_mastery = (vocab.mastery_level + 1).min(5);
            let next_consecutive = vocab.consecutive_correct + 1;
            let next_status = if next_consecutive >= 3 || vocab.status == "mastered" {
                "mastered"
            } else {
                "learning"
            };
            let days = REVIEW_INTERVAL_DAYS[next_mastery as usize];
            let next_due = (now + Duration::days(days)).to_rfc3339();
            (
                next_mastery,
                vocab.correct_count + 1,
                vocab.wrong_count,
                next_consecutive,
                next_status,
                next_due,
            )
        } else {
            let next_mastery = (vocab.mastery_level - 1).max(0);
            let next_status = if vocab.status == "new" {
                "learning"
            } else if vocab.status == "mastered" {
                "learning"
            } else {
                "learning"
            };
            // Lên lịch ôn lại sớm sau 4 giờ khi trả lời sai.
            let next_due = (now + Duration::hours(4)).to_rfc3339();
            (
                next_mastery,
                vocab.correct_count,
                vocab.wrong_count + 1,
                0,
                next_status,
                next_due,
            )
        };

    vocabulary_repo::apply_review_outcome(
        db,
        vocabulary_id,
        new_status,
        mastery_level,
        correct_count,
        wrong_count,
        consecutive_correct,
        &next_review_at,
    )
    .await
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::vocabulary::{ExamplePair, SaveVocabularyInput};
    use crate::services::vocabulary_service::save_vocabulary;
    use chrono::DateTime;

    async fn add_word(db: &Database, word: &str) -> VocabularyDto {
        save_vocabulary(
            db,
            &SaveVocabularyInput {
                word: word.to_string(),
                meaning_vi: "nghĩa".to_string(),
                definition_en: "def".to_string(),
                ipa: "/w/".to_string(),
                part_of_speech: "noun".to_string(),
                level: "A1".to_string(),
                examples: vec![ExamplePair {
                    en: "Example.".to_string(),
                    vi: "Ví dụ.".to_string(),
                }],
                synonyms: vec![],
                antonyms: vec![],
                collocations: vec![],
                notes: String::new(),
                topic_id: None,
            },
        )
        .await
        .unwrap()
    }

    #[tokio::test]
    async fn test_spaced_repetition_intervals_and_status_progression() {
        let db = Database::open_in_memory().await.unwrap();
        let w = add_word(&db, "apple").await;

        let r1 = submit_review_answer(&db, w.id, true).await.unwrap();
        assert_eq!(r1.mastery_level, 1);
        assert_eq!(r1.status, "learning");

        let r2 = submit_review_answer(&db, w.id, true).await.unwrap();
        assert_eq!(r2.mastery_level, 2);
        assert_eq!(r2.status, "learning");

        let r3 = submit_review_answer(&db, w.id, true).await.unwrap();
        assert_eq!(r3.mastery_level, 3);
        assert_eq!(r3.status, "mastered");

        let wrong = submit_review_answer(&db, w.id, false).await.unwrap();
        assert_eq!(wrong.mastery_level, 2);
        assert_eq!(wrong.wrong_count, 1);
        assert_eq!(wrong.consecutive_correct, 0);
        assert_eq!(wrong.status, "learning");

        let due_wrong = DateTime::parse_from_rfc3339(&wrong.next_review_at).unwrap();
        let due_r3 = DateTime::parse_from_rfc3339(&r3.next_review_at).unwrap();
        assert!(due_wrong < due_r3);
    }

    #[tokio::test]
    async fn test_due_reviews_prioritizes_higher_wrong_count() {
        let db = Database::open_in_memory().await.unwrap();
        let w_ok = add_word(&db, "chair").await;
        let w_hard = add_word(&db, "table").await;

        // Đánh dấu w_hard có wrong_count = 2 và vẫn đến hạn.
        {
            let conn = db.connect().await.unwrap();
            let past = (Utc::now() - Duration::hours(1)).to_rfc3339();
            conn.execute(
                "UPDATE vocabularies SET wrong_count = 2, next_review_at = ?1 WHERE id = ?2",
                libsql::params![past.clone(), w_hard.id],
            )
            .await
            .unwrap();
            conn.execute(
                "UPDATE vocabularies SET wrong_count = 0, next_review_at = ?1 WHERE id = ?2",
                libsql::params![past, w_ok.id],
            )
            .await
            .unwrap();
        }

        let queue = get_due_reviews(&db, 10).await.unwrap();
        assert_eq!(queue.len(), 2);
        assert_eq!(queue[0].vocabulary.id, w_hard.id);
    }
}

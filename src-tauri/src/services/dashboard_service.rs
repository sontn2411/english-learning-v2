use crate::error::AppResult;
use crate::models::dashboard::DashboardSummaryDto;
use crate::repositories::db::Database;
use crate::repositories::history_repo;

pub async fn get_dashboard_summary(db: &Database) -> AppResult<DashboardSummaryDto> {
    history_repo::get_dashboard_summary(db).await
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::practice::CreatePracticeQuizRequest;
    use crate::models::vocabulary::{ExamplePair, SaveVocabularyInput};
    use crate::services::ai_service::AiConfig;
    use crate::services::practice_service::{create_practice_quiz, submit_practice_answer};
    use crate::services::review_service::submit_review_answer;
    use crate::services::vocabulary_service::save_vocabulary;

    async fn add_vocab(db: &Database, word: &str, meaning: &str) -> i64 {
        save_vocabulary(
            db,
            &SaveVocabularyInput {
                word: word.to_string(),
                meaning_vi: meaning.to_string(),
                definition_en: "def".to_string(),
                ipa: "/t/".to_string(),
                part_of_speech: "noun".to_string(),
                level: "A1".to_string(),
                examples: vec![ExamplePair {
                    en: format!("I see {}.", word),
                    vi: "Tôi thấy.".to_string(),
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
        .id
    }

    #[tokio::test]
    async fn test_dashboard_summary_matches_vocab_practice_and_review() {
        let db = Database::open_in_memory().await.unwrap();
        let empty = get_dashboard_summary(&db).await.unwrap();
        assert_eq!(empty.total_words, 0);
        assert_eq!(empty.due_review_count, 0);

        let id1 = add_vocab(&db, "apple", "táo").await;
        add_vocab(&db, "bread", "bánh mì").await;
        add_vocab(&db, "coffee", "cà phê").await;

        // Ôn tập id1 đúng 3 lần liên tiếp -> chuyển sang mastered & giãn lịch
        submit_review_answer(&db, id1, true).await.unwrap();
        submit_review_answer(&db, id1, true).await.unwrap();
        submit_review_answer(&db, id1, true).await.unwrap();

        // Tạo và hoàn thành 1 bài luyện tập hệ thống 3 câu
        let quiz = create_practice_quiz(
            &db,
            &AiConfig::default(),
            &CreatePracticeQuizRequest {
                mode: "system".to_string(),
                question_type: "multiple_choice".to_string(),
                topic_id: None,
                status: Some("all".to_string()),
                level: Some("all".to_string()),
                question_count: 3,
                difficulty: None,
            },
        )
        .await
        .unwrap();

        for q in &quiz.questions {
            submit_practice_answer(&db, quiz.id, q.id, "táo").await.unwrap();
        }

        let summary = get_dashboard_summary(&db).await.unwrap();
        assert_eq!(summary.total_words, 3);
        assert_eq!(summary.mastered_words, 1);
        assert_eq!(summary.new_words, 2);
        assert_eq!(summary.due_review_count, 2);
        assert_eq!(summary.recent_history.len(), 1);
        assert_eq!(summary.recent_history[0].words_added, 3);
        assert_eq!(summary.recent_history[0].words_reviewed, 3);
        assert_eq!(summary.recent_history[0].words_practiced, 3);
        assert!(!summary.recent_sessions.is_empty());
    }
}

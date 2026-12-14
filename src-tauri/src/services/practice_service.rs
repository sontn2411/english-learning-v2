use crate::error::{AppError, AppResult};
use crate::models::practice::{
    CreatePracticeQuizRequest, PracticeHistoryItemDto, PracticeQuizDetailDto,
    SubmitPracticeAnswerResponse,
};
use crate::models::vocabulary::{VocabularyDto, VocabularyFilter};
use crate::repositories::db::Database;
use crate::repositories::practice_repo::{self, NewPracticeQuestionRow};
use crate::repositories::vocabulary_repo;
use crate::services::ai_service::{
    request_ai_json, validate_practice_questions, AiConfig, RawAiQuestionItem,
};
use rand::seq::SliceRandom;
use rand::thread_rng;
use serde::Deserialize;

const MIN_WORDS_FOR_PRACTICE: usize = 3;
const VALID_MODES: &[&str] = &["system", "ai"];
const VALID_QUESTION_TYPES: &[&str] = &[
    "multiple_choice",
    "fill_blank",
    "guess_meaning",
    "en_to_vi",
    "vi_to_en",
    "mixed",
];

#[derive(Debug, Deserialize)]
struct RawAiQuizEnvelope {
    questions: Vec<RawAiQuestionItem>,
}

/// Đục lỗ từ khóa trong câu ví dụ (khớp nguyên từ, không phân biệt hoa/thường).
pub fn blank_word_in_sentence(sentence: &str, word: &str) -> Option<String> {
    let target = word.trim();
    if target.is_empty() {
        return None;
    }

    let sentence_lower = sentence.to_ascii_lowercase();
    let target_lower = target.to_ascii_lowercase();
    let mut search_from = 0usize;

    while let Some(rel_idx) = sentence_lower[search_from..].find(&target_lower) {
        let start = search_from + rel_idx;
        let end = start + target_lower.len();

        let left_ok = start == 0
            || !sentence[..start]
                .chars()
                .next_back()
                .map(|c| c.is_ascii_alphanumeric())
                .unwrap_or(false);
        let right_ok = end >= sentence.len()
            || !sentence[end..]
                .chars()
                .next()
                .map(|c| c.is_ascii_alphanumeric())
                .unwrap_or(false);

        if left_ok && right_ok {
            let mut result = String::with_capacity(sentence.len() + 6);
            result.push_str(&sentence[..start]);
            result.push_str("______");
            result.push_str(&sentence[end..]);
            return Some(result);
        }
        search_from = start + 1;
    }
    None
}

fn collect_distractors(
    source: &[VocabularyDto],
    target_id: i64,
    correct: &str,
    pick_meaning: bool,
    distractors: &mut Vec<String>,
) {
    for item in source {
        if item.id == target_id {
            continue;
        }
        let candidate = if pick_meaning {
            item.meaning_vi.trim().to_string()
        } else {
            item.word.trim().to_string()
        };
        if !candidate.is_empty()
            && !candidate.eq_ignore_ascii_case(correct)
            && !distractors
                .iter()
                .any(|d| d.eq_ignore_ascii_case(&candidate))
        {
            distractors.push(candidate);
        }
    }
}

fn build_distractor_options(
    target: &VocabularyDto,
    filtered_pool: &[VocabularyDto],
    all_pool: &[VocabularyDto],
    pick_meaning: bool,
) -> Vec<String> {
    let correct = if pick_meaning {
        target.meaning_vi.trim().to_string()
    } else {
        target.word.trim().to_string()
    };

    let mut distractors: Vec<String> = Vec::new();
    collect_distractors(filtered_pool, target.id, &correct, pick_meaning, &mut distractors);
    if distractors.len() < 3 {
        collect_distractors(all_pool, target.id, &correct, pick_meaning, &mut distractors);
    }

    let mut rng = thread_rng();
    distractors.shuffle(&mut rng);
    distractors.truncate(3);

    let mut options = Vec::with_capacity(4);
    options.push(correct);
    options.extend(distractors);
    options.shuffle(&mut rng);
    options
}

fn build_system_question(
    target: &VocabularyDto,
    requested_type: &str,
    filtered_pool: &[VocabularyDto],
    all_pool: &[VocabularyDto],
    order_index: i64,
) -> NewPracticeQuestionRow {
    let mut rng = thread_rng();
    let effective_requested = if requested_type == "mixed" {
        let choices = [
            "multiple_choice",
            "fill_blank",
            "guess_meaning",
            "en_to_vi",
            "vi_to_en",
        ];
        *choices.choose(&mut rng).unwrap_or(&"multiple_choice")
    } else {
        requested_type
    };

    let explanation_vi = format!(
        "\"{}\" ({}, {}) có nghĩa là: {}.",
        target.word, target.part_of_speech, target.ipa, target.meaning_vi
    );

    if effective_requested == "fill_blank" {
        if let Some(blanked) = target
            .examples
            .iter()
            .find_map(|ex| blank_word_in_sentence(&ex.en, &target.word))
        {
            let options = build_distractor_options(target, filtered_pool, all_pool, false);
            return NewPracticeQuestionRow {
                vocabulary_id: Some(target.id),
                question_type: "fill_blank".to_string(),
                prompt: format!("Điền từ thích hợp vào chỗ trống:\n\"{}\"", blanked),
                options,
                correct_answer: target.word.clone(),
                explanation_vi,
                order_index,
            };
        }
        // Không có câu ví dụ phù hợp -> tự động chuyển sang Trắc nghiệm chọn nghĩa.
        let options = build_distractor_options(target, filtered_pool, all_pool, true);
        return NewPracticeQuestionRow {
            vocabulary_id: Some(target.id),
            question_type: "multiple_choice".to_string(),
            prompt: format!("Từ \"{}\" ({}) có nghĩa tiếng Việt là gì?", target.word, target.ipa),
            options,
            correct_answer: target.meaning_vi.clone(),
            explanation_vi,
            order_index,
        };
    }

    match effective_requested {
        "guess_meaning" => {
            let options = build_distractor_options(target, filtered_pool, all_pool, true);
            NewPracticeQuestionRow {
                vocabulary_id: Some(target.id),
                question_type: "guess_meaning".to_string(),
                prompt: format!(
                    "Đoán nghĩa tiếng Việt qua định nghĩa: \"{}\"",
                    target.definition_en
                ),
                options,
                correct_answer: target.meaning_vi.clone(),
                explanation_vi,
                order_index,
            }
        }
        "en_to_vi" => NewPracticeQuestionRow {
            vocabulary_id: Some(target.id),
            question_type: "en_to_vi".to_string(),
            prompt: format!("Dịch từ sau sang tiếng Việt: \"{}\"", target.word),
            options: Vec::new(),
            correct_answer: target.meaning_vi.clone(),
            explanation_vi,
            order_index,
        },
        "vi_to_en" => NewPracticeQuestionRow {
            vocabulary_id: Some(target.id),
            question_type: "vi_to_en".to_string(),
            prompt: format!("Viết từ tiếng Anh tương ứng với nghĩa: \"{}\"", target.meaning_vi),
            options: Vec::new(),
            correct_answer: target.word.clone(),
            explanation_vi,
            order_index,
        },
        _ => {
            let options = build_distractor_options(target, filtered_pool, all_pool, true);
            NewPracticeQuestionRow {
                vocabulary_id: Some(target.id),
                question_type: "multiple_choice".to_string(),
                prompt: format!("Từ \"{}\" ({}) có nghĩa tiếng Việt là gì?", target.word, target.ipa),
                options,
                correct_answer: target.meaning_vi.clone(),
                explanation_vi,
                order_index,
            }
        }
    }
}

/// Tạo bài luyện tập mới theo chế độ `system` (ngẫu nhiên cục bộ) hoặc `ai`.
pub async fn create_practice_quiz(
    db: &Database,
    cfg: &AiConfig,
    req: &CreatePracticeQuizRequest,
) -> AppResult<PracticeQuizDetailDto> {
    let mode = req.mode.trim().to_lowercase();
    if !VALID_MODES.contains(&mode.as_str()) {
        return Err(AppError::InvalidInput(
            "Chế độ tạo bài luyện tập không hợp lệ (chỉ hỗ trợ Hệ thống hoặc AI).".to_string(),
        ));
    }

    if !VALID_QUESTION_TYPES.contains(&req.question_type.trim()) {
        return Err(AppError::InvalidInput(
            "Dạng bài luyện tập không hợp lệ.".to_string(),
        ));
    }

    let filter = VocabularyFilter {
        query: None,
        topic_id: req.topic_id,
        status: req.status.clone(),
        level: req.level.clone(),
        ..Default::default()
    };
    let mut filtered = vocabulary_repo::list_vocabularies(db, &filter).await?;
    if filtered.len() < MIN_WORDS_FOR_PRACTICE {
        return Err(AppError::InsufficientVocabulary {
            current: filtered.len(),
            required: MIN_WORDS_FOR_PRACTICE,
        });
    }

    let count = req.question_count.clamp(1, 20).min(filtered.len());
    filtered.shuffle(&mut thread_rng());
    let selected = &filtered[..count];

    let questions: Vec<NewPracticeQuestionRow> = if mode == "system" {
        let all_pool = vocabulary_repo::list_vocabularies(db, &VocabularyFilter::default()).await?;
        selected
            .iter()
            .enumerate()
            .map(|(idx, vocab)| {
                build_system_question(vocab, &req.question_type, &filtered, &all_pool, idx as i64)
            })
            .collect()
    } else {
        let words_summary: Vec<serde_json::Value> = selected
            .iter()
            .map(|v| {
                serde_json::json!({
                    "vocabularyId": v.id,
                    "word": v.word,
                    "meaningVi": v.meaning_vi,
                    "level": v.level
                })
            })
            .collect();

        let system_prompt = "Bạn là trợ lý tạo bài tập tiếng Anh cho người Việt Nam trình độ A1-A2. Trả về JSON { \"questions\": [{ \"vocabularyId\": number, \"questionType\": string, \"prompt\": string, \"options\": string[], \"correctAnswer\": string, \"explanationVi\": string }] }.";
        let user_prompt = format!(
            "Tạo {} câu hỏi dạng \"{}\" từ danh sách từ vựng sau: {}",
            count,
            req.question_type,
            serde_json::to_string(&words_summary)?
        );

        let raw: RawAiQuizEnvelope = request_ai_json(cfg, system_prompt, &user_prompt).await?;
        let validated = validate_practice_questions(raw.questions)?;
        validated
            .into_iter()
            .enumerate()
            .map(|(idx, item)| NewPracticeQuestionRow {
                vocabulary_id: item.vocabulary_id,
                question_type: item
                    .question_type
                    .unwrap_or_else(|| req.question_type.clone()),
                prompt: item.prompt.unwrap_or_default().trim().to_string(),
                options: item.options.unwrap_or_default(),
                correct_answer: item.correct_answer.unwrap_or_default().trim().to_string(),
                explanation_vi: item.explanation_vi.unwrap_or_default().trim().to_string(),
                order_index: idx as i64,
            })
            .collect()
    };

    let prefix = if mode == "system" { "Hệ thống" } else { "AI" };
    let title = format!("{} · Luyện tập {} câu", prefix, questions.len());

    let quiz_id = practice_repo::insert_practice_quiz(
        db,
        &title,
        &mode,
        &req.question_type,
        req.topic_id,
        req.status.as_deref(),
        req.level.as_deref(),
        &questions,
    )
    .await?;

    practice_repo::get_practice_quiz(db, quiz_id).await
}

pub async fn get_practice_quiz(db: &Database, quiz_id: i64) -> AppResult<PracticeQuizDetailDto> {
    practice_repo::get_practice_quiz(db, quiz_id).await
}

pub async fn submit_practice_answer(
    db: &Database,
    quiz_id: i64,
    question_id: i64,
    user_answer: &str,
) -> AppResult<SubmitPracticeAnswerResponse> {
    if user_answer.trim().is_empty() {
        return Err(AppError::InvalidInput(
            "Vui lòng chọn hoặc nhập câu trả lời trước khi nộp.".to_string(),
        ));
    }
    practice_repo::submit_practice_answer(db, quiz_id, question_id, user_answer).await
}

pub async fn list_practice_history(
    db: &Database,
    limit: usize,
) -> AppResult<Vec<PracticeHistoryItemDto>> {
    practice_repo::list_practice_history(db, limit.clamp(1, 50)).await
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::vocabulary::{ExamplePair, SaveVocabularyInput};
    use crate::services::vocabulary_service::save_vocabulary;
    use std::time::Instant;

    async fn seed_vocab(db: &Database, word: &str, meaning: &str, example: Option<&str>) {
        let examples = example
            .map(|en| {
                vec![ExamplePair {
                    en: en.to_string(),
                    vi: "ví dụ".to_string(),
                }]
            })
            .unwrap_or_default();
        save_vocabulary(
            db,
            &SaveVocabularyInput {
                word: word.to_string(),
                meaning_vi: meaning.to_string(),
                definition_en: format!("definition of {}", word),
                ipa: "/test/".to_string(),
                part_of_speech: "noun".to_string(),
                level: "A1".to_string(),
                examples,
                synonyms: vec![],
                antonyms: vec![],
                collocations: vec![],
                notes: String::new(),
                topic_id: None,
            },
        )
        .await
        .unwrap();
    }

    #[tokio::test]
    async fn test_insufficient_vocabulary_returns_error() {
        let db = Database::open_in_memory().await.unwrap();
        seed_vocab(&db, "apple", "táo", None).await;
        seed_vocab(&db, "banana", "chuối", None).await;

        let err = create_practice_quiz(
            &db,
            &AiConfig::default(),
            &CreatePracticeQuizRequest {
                mode: "system".to_string(),
                question_type: "multiple_choice".to_string(),
                topic_id: None,
                status: Some("all".to_string()),
                level: Some("all".to_string()),
                question_count: 5,
            },
        )
        .await;

        assert!(matches!(
            err,
            Err(AppError::InsufficientVocabulary {
                current: 2,
                required: 3
            })
        ));
    }

    #[tokio::test]
    async fn test_system_fill_blank_fallback_distractors_and_speed() {
        let db = Database::open_in_memory().await.unwrap();
        seed_vocab(&db, "breakfast", "bữa sáng", Some("I eat breakfast every morning.")).await;
        seed_vocab(&db, "coffee", "cà phê", None).await;
        seed_vocab(&db, "bread", "bánh mì", Some("She buys fresh bread.")).await;
        seed_vocab(&db, "water", "nước", None).await;

        let start = Instant::now();
        let quiz = create_practice_quiz(
            &db,
            &AiConfig::default(),
            &CreatePracticeQuizRequest {
                mode: "system".to_string(),
                question_type: "fill_blank".to_string(),
                topic_id: None,
                status: Some("all".to_string()),
                level: Some("A1".to_string()),
                question_count: 4,
            },
        )
        .await
        .unwrap();
        assert!(start.elapsed().as_millis() < 300);
        assert_eq!(quiz.generation_mode, "system");
        assert_eq!(quiz.questions.len(), 4);

        let has_fill_blank = quiz
            .questions
            .iter()
            .any(|q| q.question_type == "fill_blank" && q.prompt.contains("______"));
        let has_fallback_mc = quiz
            .questions
            .iter()
            .any(|q| q.question_type == "multiple_choice" && q.options.len() == 4);
        assert!(has_fill_blank);
        assert!(has_fallback_mc);
    }

    #[tokio::test]
    async fn test_ai_mode_without_key_errors_without_fallback() {
        let db = Database::open_in_memory().await.unwrap();
        seed_vocab(&db, "apple", "táo", None).await;
        seed_vocab(&db, "banana", "chuối", None).await;
        seed_vocab(&db, "orange", "cam", None).await;

        let err = create_practice_quiz(
            &db,
            &AiConfig::default(),
            &CreatePracticeQuizRequest {
                mode: "ai".to_string(),
                question_type: "multiple_choice".to_string(),
                topic_id: None,
                status: None,
                level: None,
                question_count: 3,
            },
        )
        .await;

        assert!(matches!(err, Err(AppError::AiNotConfigured)));
        assert!(list_practice_history(&db, 10).await.unwrap().is_empty());
    }
}

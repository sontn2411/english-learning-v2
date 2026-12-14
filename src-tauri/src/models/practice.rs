use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreatePracticeQuizRequest {
    pub mode: String,
    pub question_type: String,
    pub topic_id: Option<i64>,
    pub status: Option<String>,
    pub level: Option<String>,
    pub question_count: usize,
    #[serde(default)]
    pub difficulty: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PracticeQuestionDto {
    pub id: i64,
    pub vocabulary_id: Option<i64>,
    pub question_type: String,
    pub prompt: String,
    pub options: Vec<String>,
    pub user_answer: Option<String>,
    pub is_correct: Option<bool>,
    pub correct_answer: Option<String>,
    pub explanation_vi: Option<String>,
    pub hint_vi: Option<String>,
    pub order_index: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PracticeQuizDetailDto {
    pub id: i64,
    pub title: String,
    pub generation_mode: String,
    pub question_type: String,
    pub question_count: usize,
    pub difficulty: String,
    pub created_at: String,
    pub questions: Vec<PracticeQuestionDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SubmitPracticeAnswerResponse {
    pub is_correct: bool,
    pub correct_answer: String,
    pub explanation_vi: String,
    pub quiz_completed: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PracticeHistoryItemDto {
    pub quiz_id: i64,
    pub title: String,
    pub generation_mode: String,
    pub question_type: String,
    pub question_count: i64,
    pub correct_count: i64,
    pub created_at: String,
}


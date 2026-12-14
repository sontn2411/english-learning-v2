use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LearningHistoryDto {
    pub activity_date: String,
    pub words_added: i64,
    pub words_practiced: i64,
    pub words_reviewed: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StudySessionDto {
    pub id: i64,
    pub session_type: String,
    pub quiz_id: Option<i64>,
    pub title: String,
    pub generation_mode: Option<String>,
    pub total_questions: i64,
    pub correct_count: i64,
    pub completed_at: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DashboardSummaryDto {
    pub total_words: i64,
    pub mastered_words: i64,
    pub learning_words: i64,
    pub new_words: i64,
    pub due_review_count: i64,
    pub recent_history: Vec<LearningHistoryDto>,
    pub recent_sessions: Vec<StudySessionDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiConfigStatusDto {
    pub configured: bool,
    pub base_url: String,
    pub model: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DbConfigStatusDto {
    pub mode: String,
    pub turso_url: String,
    pub token_configured: bool,
}


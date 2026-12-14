use crate::error::AppResult;
use crate::models::vocabulary::{ReviewItemDto, VocabularyDto};
use crate::repositories::db::Database;
use crate::services::review_service;
use tauri::State;

#[tauri::command]
pub async fn get_due_reviews(
    db: State<'_, Database>,
    limit: Option<usize>,
) -> AppResult<Vec<ReviewItemDto>> {
    review_service::get_due_reviews(&db, limit.unwrap_or(20)).await
}

#[tauri::command]
pub async fn submit_review_answer(
    db: State<'_, Database>,
    vocabulary_id: i64,
    is_correct: bool,
) -> AppResult<VocabularyDto> {
    review_service::submit_review_answer(&db, vocabulary_id, is_correct).await
}

use crate::error::{AppError, AppResult};
use crate::models::practice::{
    CreatePracticeQuizRequest, PracticeHistoryItemDto, PracticeQuizDetailDto,
    SubmitPracticeAnswerResponse,
};
use crate::repositories::db::Database;
use crate::services::ai_service::AiConfigState;
use crate::services::practice_service;
use tauri::State;

#[tauri::command]
pub async fn create_practice_quiz(
    db: State<'_, Database>,
    ai_state: State<'_, AiConfigState>,
    request: CreatePracticeQuizRequest,
) -> AppResult<PracticeQuizDetailDto> {
    let cfg = ai_state
        .config
        .read()
        .map_err(|_| AppError::InternalError("Không đọc được cấu hình AI".to_string()))?
        .clone();

    practice_service::create_practice_quiz(&db, &cfg, &request).await
}

#[tauri::command]
pub async fn get_practice_quiz(
    db: State<'_, Database>,
    quiz_id: i64,
) -> AppResult<PracticeQuizDetailDto> {
    practice_service::get_practice_quiz(&db, quiz_id).await
}

#[tauri::command]
pub async fn submit_practice_answer(
    db: State<'_, Database>,
    quiz_id: i64,
    question_id: i64,
    user_answer: String,
) -> AppResult<SubmitPracticeAnswerResponse> {
    practice_service::submit_practice_answer(&db, quiz_id, question_id, &user_answer).await
}

#[tauri::command]
pub async fn list_practice_history(
    db: State<'_, Database>,
    limit: Option<usize>,
) -> AppResult<Vec<PracticeHistoryItemDto>> {
    practice_service::list_practice_history(&db, limit.unwrap_or(15)).await
}

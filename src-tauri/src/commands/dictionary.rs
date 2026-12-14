use crate::error::{AppError, AppResult};
use crate::models::vocabulary::DictionaryEntryDto;
use crate::repositories::db::Database;
use crate::services::ai_service::AiConfigState;
use crate::services::dictionary_service::lookup_word_with_ai;
use tauri::State;

/// Tra cứu từ điển tiếng Anh bằng AI ở Rust Backend (không lộ API Key).
#[tauri::command]
pub async fn lookup_word(
    db: State<'_, Database>,
    ai_state: State<'_, AiConfigState>,
    word: String,
) -> AppResult<DictionaryEntryDto> {
    let cfg = ai_state
        .config
        .read()
        .map_err(|_| AppError::InternalError("Không đọc được cấu hình AI".to_string()))?
        .clone();

    lookup_word_with_ai(&db, &cfg, &word).await
}

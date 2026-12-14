use crate::error::AppResult;
use crate::models::dashboard::AiConfigStatusDto;
use crate::services::ai_service::AiConfigState;
use tauri::State;

/// Lấy trạng thái cấu hình AI (tuyệt đối không trả API Key về UI).
#[tauri::command]
pub fn get_ai_config_status(ai_state: State<'_, AiConfigState>) -> AppResult<AiConfigStatusDto> {
    ai_state.status()
}

/// Lưu khóa truy cập và cấu hình AI cục bộ ở Rust Backend.
#[tauri::command]
pub fn save_ai_config(
    ai_state: State<'_, AiConfigState>,
    api_key: String,
    base_url: String,
    model: String,
) -> AppResult<AiConfigStatusDto> {
    ai_state.save(api_key, base_url, model)
}


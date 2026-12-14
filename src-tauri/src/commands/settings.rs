use crate::error::{AppError, AppResult};
use crate::models::dashboard::{AiConfigStatusDto, DbConfigStatusDto};
use crate::repositories::db::Database;
use crate::services::ai_service::{test_ai_connection as run_ai_ping, AiConfigState};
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

/// Lấy trạng thái cấu hình Database (tuyệt đối không trả TURSO_AUTH_TOKEN về UI).
#[tauri::command]
pub async fn get_db_config_status(db: State<'_, Database>) -> AppResult<DbConfigStatusDto> {
    Ok(db.config_status().await)
}

/// Chuyển đổi chế độ Database (`local` hoặc `turso`) và lưu token an toàn ở Rust Backend.
#[tauri::command]
pub async fn save_db_config(
    db: State<'_, Database>,
    mode: String,
    turso_url: String,
    turso_auth_token: Option<String>,
) -> AppResult<DbConfigStatusDto> {
    db.save_and_switch_config(mode, turso_url, turso_auth_token)
        .await
}

/// Đồng bộ thủ công dữ liệu cục bộ với Turso Cloud.
#[tauri::command]
pub async fn sync_database(db: State<'_, Database>) -> AppResult<String> {
    db.sync().await
}

/// Kiểm tra kết nối Database hiện tại (`local` hoặc `turso`).
#[tauri::command]
pub async fn test_db_connection(db: State<'_, Database>) -> AppResult<String> {
    let mode = db.config.read().await.mode.clone();
    let conn = db.connect().await?;
    let mut rows = conn.query("SELECT COUNT(*) FROM vocabularies", ()).await?;
    let count: i64 = rows
        .next()
        .await?
        .map(|r| r.get::<i64>(0))
        .transpose()?
        .unwrap_or(0);

    let mode_label = if mode == "turso" {
        "Turso Cloud"
    } else {
        "Database cục bộ"
    };
    Ok(format!(
        "Kết nối {} thành công (hiện có {} từ vựng).",
        mode_label, count
    ))
}

/// Kiểm tra kết nối dịch vụ AI bằng cấu hình đang lưu ở Rust Backend.
#[tauri::command]
pub async fn test_ai_connection(ai_state: State<'_, AiConfigState>) -> AppResult<String> {
    let cfg = ai_state
        .config
        .read()
        .map_err(|_| AppError::InternalError("Không đọc được cấu hình AI".to_string()))?
        .clone();
    run_ai_ping(&cfg).await
}

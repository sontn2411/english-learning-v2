use crate::error::AppResult;
use crate::models::dashboard::DashboardSummaryDto;
use crate::repositories::db::Database;
use crate::services::dashboard_service;
use tauri::State;

#[tauri::command]
pub async fn get_dashboard_summary(db: State<'_, Database>) -> AppResult<DashboardSummaryDto> {
    dashboard_service::get_dashboard_summary(&db).await
}

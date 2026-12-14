pub mod commands;
pub mod error;
pub mod models;
pub mod repositories;
pub mod services;

use repositories::db::Database;
use services::ai_service::AiConfigState;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let app_data_dir = app
                .path()
                .app_data_dir()
                .expect("Không xác định được thư mục dữ liệu ứng dụng");
            let app_config_dir = app
                .path()
                .app_config_dir()
                .expect("Không xác định được thư mục cấu hình ứng dụng");

            let db_path = app_data_dir.join("english_learning_v2.db");
            let db = Database::open(&db_path).expect("Không khởi tạo được SQLite database");
            let ai_state = AiConfigState::load(&app_config_dir);

            app.manage(db);
            app.manage(ai_state);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::dashboard::get_dashboard_summary,
            commands::dictionary::lookup_word,
            commands::vocabulary::list_topics,
            commands::vocabulary::create_topic,
            commands::vocabulary::list_vocabularies,
            commands::vocabulary::save_vocabulary,
            commands::vocabulary::update_vocabulary,
            commands::vocabulary::delete_vocabulary,
            commands::practice::create_practice_quiz,
            commands::practice::get_practice_quiz,
            commands::practice::submit_practice_answer,
            commands::practice::list_practice_history,
            commands::review::get_due_reviews,
            commands::review::submit_review_answer,
            commands::settings::get_ai_config_status,
            commands::settings::save_ai_config,
        ])
        .run(tauri::generate_context!())
        .expect("Lỗi khi khởi chạy ứng dụng Tauri");
}

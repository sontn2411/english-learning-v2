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

            let data_dir = app_data_dir.clone();
            let config_dir = app_config_dir.clone();
            let db = std::thread::Builder::new()
                .name("db-init".to_string())
                .stack_size(8 * 1024 * 1024)
                .spawn(move || {
                    tauri::async_runtime::block_on(Database::init(&data_dir, &config_dir))
                })
                .expect("Không tạo được luồng khởi tạo DB")
                .join()
                .expect("Luồng khởi tạo DB gặp sự cố")
                .expect("Không khởi tạo được libSQL database");
            let ai_state = AiConfigState::load(&app_config_dir);

            app.manage(db);
            app.manage(ai_state);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::dashboard::get_dashboard_summary,
            commands::dictionary::lookup_word,
            commands::dictionary::lookup_words_batch,
            commands::vocabulary::list_topics,
            commands::vocabulary::create_topic,
            commands::vocabulary::list_vocabularies,
            commands::vocabulary::save_vocabulary,
            commands::vocabulary::save_vocabularies_batch,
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
            commands::settings::test_ai_connection,
            commands::settings::get_db_config_status,
            commands::settings::save_db_config,
            commands::settings::sync_database,
            commands::settings::test_db_connection,
        ])
        .run(tauri::generate_context!())
        .expect("Lỗi khi khởi chạy ứng dụng Tauri");
}

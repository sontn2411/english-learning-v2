use crate::error::AppResult;
use crate::models::vocabulary::{
    SaveVocabularyInput, TopicDto, UpdateVocabularyInput, VocabularyDto, VocabularyFilter,
};
use crate::repositories::db::Database;
use crate::services::vocabulary_service;
use tauri::State;

#[tauri::command]
pub fn list_topics(db: State<'_, Database>) -> AppResult<Vec<TopicDto>> {
    vocabulary_service::list_topics(&db)
}

#[tauri::command]
pub fn create_topic(db: State<'_, Database>, name: String) -> AppResult<TopicDto> {
    vocabulary_service::create_topic(&db, &name)
}

#[tauri::command]
pub fn list_vocabularies(
    db: State<'_, Database>,
    filter: Option<VocabularyFilter>,
) -> AppResult<Vec<VocabularyDto>> {
    vocabulary_service::list_vocabularies(&db, &filter.unwrap_or_default())
}

#[tauri::command]
pub fn save_vocabulary(
    db: State<'_, Database>,
    input: SaveVocabularyInput,
) -> AppResult<VocabularyDto> {
    vocabulary_service::save_vocabulary(&db, &input)
}

#[tauri::command]
pub fn update_vocabulary(
    db: State<'_, Database>,
    input: UpdateVocabularyInput,
) -> AppResult<VocabularyDto> {
    vocabulary_service::update_vocabulary(&db, &input)
}

#[tauri::command]
pub fn delete_vocabulary(db: State<'_, Database>, id: i64) -> AppResult<()> {
    vocabulary_service::delete_vocabulary(&db, id)
}

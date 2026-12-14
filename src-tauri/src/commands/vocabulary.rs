use crate::error::AppResult;
use crate::models::vocabulary::{
    BatchSaveResultDto, SaveBatchVocabularyItem, SaveVocabularyInput, TopicDto,
    UpdateVocabularyInput, VocabularyDto, VocabularyFilter,
};
use crate::repositories::db::Database;
use crate::services::vocabulary_service;
use tauri::State;

#[tauri::command]
pub async fn list_topics(db: State<'_, Database>) -> AppResult<Vec<TopicDto>> {
    vocabulary_service::list_topics(&db).await
}

#[tauri::command]
pub async fn create_topic(db: State<'_, Database>, name: String) -> AppResult<TopicDto> {
    vocabulary_service::create_topic(&db, &name).await
}

#[tauri::command]
pub async fn list_vocabularies(
    db: State<'_, Database>,
    filter: Option<VocabularyFilter>,
) -> AppResult<Vec<VocabularyDto>> {
    vocabulary_service::list_vocabularies(&db, &filter.unwrap_or_default()).await
}

#[tauri::command]
pub async fn save_vocabulary(
    db: State<'_, Database>,
    input: SaveVocabularyInput,
) -> AppResult<VocabularyDto> {
    vocabulary_service::save_vocabulary(&db, &input).await
}

#[tauri::command]
pub async fn save_vocabularies_batch(
    db: State<'_, Database>,
    items: Vec<SaveBatchVocabularyItem>,
) -> AppResult<BatchSaveResultDto> {
    vocabulary_service::save_vocabularies_batch(&db, &items).await
}

#[tauri::command]
pub async fn update_vocabulary(
    db: State<'_, Database>,
    input: UpdateVocabularyInput,
) -> AppResult<VocabularyDto> {
    vocabulary_service::update_vocabulary(&db, &input).await
}

#[tauri::command]
pub async fn delete_vocabulary(db: State<'_, Database>, id: i64) -> AppResult<()> {
    vocabulary_service::delete_vocabulary(&db, id).await
}

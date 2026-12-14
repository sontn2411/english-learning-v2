use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExamplePair {
    pub en: String,
    pub vi: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DictionaryEntryDto {
    pub word: String,
    pub meaning_vi: String,
    pub definition_en: String,
    pub ipa: String,
    pub part_of_speech: String,
    pub level: String,
    pub examples: Vec<ExamplePair>,
    pub synonyms: Vec<String>,
    pub antonyms: Vec<String>,
    pub collocations: Vec<String>,
    pub already_saved: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TopicDto {
    pub id: i64,
    pub name: String,
    pub is_default: bool,
    pub word_count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VocabularyDto {
    pub id: i64,
    pub word: String,
    pub meaning_vi: String,
    pub definition_en: String,
    pub ipa: String,
    pub part_of_speech: String,
    pub level: String,
    pub examples: Vec<ExamplePair>,
    pub synonyms: Vec<String>,
    pub antonyms: Vec<String>,
    pub collocations: Vec<String>,
    pub notes: String,
    pub topic_id: Option<i64>,
    pub topic_name: Option<String>,
    pub status: String,
    pub mastery_level: i64,
    pub correct_count: i64,
    pub wrong_count: i64,
    pub consecutive_correct: i64,
    pub next_review_at: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct VocabularyFilter {
    pub query: Option<String>,
    pub topic_id: Option<i64>,
    pub status: Option<String>,
    pub level: Option<String>,
    #[serde(default)]
    pub limit: Option<usize>,
    #[serde(default)]
    pub offset: Option<usize>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveVocabularyInput {
    pub word: String,
    pub meaning_vi: String,
    pub definition_en: String,
    pub ipa: String,
    pub part_of_speech: String,
    pub level: String,
    pub examples: Vec<ExamplePair>,
    #[serde(default)]
    pub synonyms: Vec<String>,
    #[serde(default)]
    pub antonyms: Vec<String>,
    #[serde(default)]
    pub collocations: Vec<String>,
    #[serde(default)]
    pub notes: String,
    pub topic_id: Option<i64>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateVocabularyInput {
    pub id: i64,
    pub topic_id: Option<i64>,
    pub clear_topic: Option<bool>,
    pub notes: Option<String>,
    pub status: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReviewItemDto {
    pub vocabulary: VocabularyDto,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BatchLookupItemDto {
    pub word: String,
    pub status: String,
    pub entry: Option<DictionaryEntryDto>,
    pub suggested_topic_id: Option<i64>,
    pub suggested_topic_name: Option<String>,
    pub error_vi: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BatchLookupResultDto {
    pub items: Vec<BatchLookupItemDto>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveBatchVocabularyItem {
    #[serde(flatten)]
    pub input: SaveVocabularyInput,
    #[serde(default)]
    pub new_topic_name: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BatchSaveErrorDto {
    pub word: String,
    pub message_vi: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BatchSaveResultDto {
    pub saved_count: usize,
    pub skipped_count: usize,
    pub saved_words: Vec<VocabularyDto>,
    pub errors: Vec<BatchSaveErrorDto>,
}


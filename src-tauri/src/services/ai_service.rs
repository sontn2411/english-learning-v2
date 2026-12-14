use crate::error::{AppError, AppResult};
use crate::models::dashboard::AiConfigStatusDto;
use crate::models::vocabulary::{DictionaryEntryDto, ExamplePair};
use reqwest::Client;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::sync::RwLock;
use std::time::Duration;

const DEFAULT_BASE_URL: &str = "https://api.openai.com/v1";
const DEFAULT_MODEL: &str = "gpt-4o-mini";
const VALID_CEFR_LEVELS: &[&str] = &["A1", "A2", "B1", "B2", "C1", "C2"];

/// Cấu hình dịch vụ AI lưu giữ hoàn toàn trong tiến trình Rust Backend.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiConfig {
    pub api_key: String,
    pub base_url: String,
    pub model: String,
}

impl Default for AiConfig {
    fn default() -> Self {
        Self {
            api_key: String::new(),
            base_url: DEFAULT_BASE_URL.to_string(),
            model: DEFAULT_MODEL.to_string(),
        }
    }
}

pub struct AiConfigState {
    pub config: RwLock<AiConfig>,
    pub config_path: PathBuf,
}

impl AiConfigState {
    /// Nạp cấu hình AI từ tệp cục bộ (nếu có) và ghi đè bằng biến môi trường `.env` khi khả dụng.
    pub fn load(config_dir: &Path) -> Self {
        let _ = dotenvy::dotenv();
        let config_path = config_dir.join("ai_config.json");
        let mut cfg = std::fs::read_to_string(&config_path)
            .ok()
            .and_then(|raw| serde_json::from_str::<AiConfig>(&raw).ok())
            .unwrap_or_default();

        if let Ok(key) = std::env::var("AI_API_KEY") {
            let trimmed = key.trim().to_string();
            if !trimmed.is_empty() && trimmed != "your_api_key_here" {
                cfg.api_key = trimmed;
            }
        }
        if let Ok(url) = std::env::var("AI_BASE_URL") {
            if !url.trim().is_empty() {
                cfg.base_url = url.trim().trim_end_matches('/').to_string();
            }
        }
        if let Ok(model) = std::env::var("AI_MODEL") {
            if !model.trim().is_empty() {
                cfg.model = model.trim().to_string();
            }
        }

        Self {
            config: RwLock::new(cfg),
            config_path,
        }
    }

    pub fn status(&self) -> AppResult<AiConfigStatusDto> {
        let cfg = self
            .config
            .read()
            .map_err(|_| AppError::InternalError("Không đọc được cấu hình AI".to_string()))?;
        Ok(AiConfigStatusDto {
            configured: !cfg.api_key.trim().is_empty(),
            base_url: cfg.base_url.clone(),
            model: cfg.model.clone(),
        })
    }

    pub fn save(
        &self,
        api_key: String,
        base_url: String,
        model: String,
    ) -> AppResult<AiConfigStatusDto> {
        let clean_key = api_key.trim().to_string();
        if clean_key.is_empty() {
            return Err(AppError::InvalidInput(
                "Vui lòng nhập khóa truy cập API Key hợp lệ.".to_string(),
            ));
        }

        let clean_url = if base_url.trim().is_empty() {
            DEFAULT_BASE_URL.to_string()
        } else {
            base_url.trim().trim_end_matches('/').to_string()
        };

        let clean_model = if model.trim().is_empty() {
            DEFAULT_MODEL.to_string()
        } else {
            model.trim().to_string()
        };

        let updated = AiConfig {
            api_key: clean_key,
            base_url: clean_url,
            model: clean_model,
        };

        if let Some(parent) = self.config_path.parent() {
            std::fs::create_dir_all(parent).map_err(|e| {
                AppError::InternalError(format!("Không tạo được thư mục cấu hình: {}", e))
            })?;
        }
        let serialized = serde_json::to_string_pretty(&updated)?;
        std::fs::write(&self.config_path, serialized)
            .map_err(|e| AppError::InternalError(format!("Không lưu được cấu hình AI: {}", e)))?;

        let mut guard = self
            .config
            .write()
            .map_err(|_| AppError::InternalError("Không cập nhật được cấu hình AI".to_string()))?;
        *guard = updated;
        drop(guard);

        self.status()
    }
}

/// Chuẩn hóa và kiểm tra từ khóa tiếng Anh trước khi tra cứu hoặc lưu trữ.
pub fn normalize_english_word(raw: &str) -> AppResult<String> {
    let collapsed = raw
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .trim()
        .to_string();

    if collapsed.is_empty() || collapsed.len() > 64 {
        return Err(AppError::InvalidInput(
            "Vui lòng nhập từ tiếng Anh hợp lệ (từ 1 đến 64 ký tự).".to_string(),
        ));
    }

    let valid_chars = collapsed
        .chars()
        .all(|c| c.is_ascii_alphabetic() || c == ' ' || c == '-' || c == '\'');
    if !valid_chars {
        return Err(AppError::InvalidInput(
            "Từ tra cứu chỉ được chứa chữ cái tiếng Anh, khoảng trắng hoặc dấu gạch nối."
                .to_string(),
        ));
    }

    Ok(collapsed.to_lowercase())
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RawAiDictionaryPayload {
    pub word: Option<String>,
    pub meaning_vi: Option<String>,
    pub definition_en: Option<String>,
    pub ipa: Option<String>,
    pub part_of_speech: Option<String>,
    pub level: Option<String>,
    pub examples: Option<Vec<ExamplePair>>,
    pub synonyms: Option<Vec<String>>,
    pub antonyms: Option<Vec<String>>,
    pub collocations: Option<Vec<String>>,
}

/// Kiểm tra chặt chẽ cấu trúc dữ liệu từ điển do AI trả về (Nguyên tắc III).
pub fn validate_dictionary_entry(
    raw: RawAiDictionaryPayload,
    already_saved: bool,
) -> AppResult<DictionaryEntryDto> {
    let require_non_empty = |opt: Option<String>, field_name: &str| -> AppResult<String> {
        let val = opt.unwrap_or_default().trim().to_string();
        if val.is_empty() {
            return Err(AppError::AiRequestFailed(format!(
                "Thiếu trường bắt buộc: {}",
                field_name
            )));
        }
        Ok(val)
    };

    let word = require_non_empty(raw.word, "word")?;
    let meaning_vi = require_non_empty(raw.meaning_vi, "meaningVi")?;
    let definition_en = require_non_empty(raw.definition_en, "definitionEn")?;
    let ipa = require_non_empty(raw.ipa, "ipa")?;
    let part_of_speech = require_non_empty(raw.part_of_speech, "partOfSpeech")?;
    let level = require_non_empty(raw.level, "level")?.to_uppercase();

    if !VALID_CEFR_LEVELS.contains(&level.as_str()) {
        return Err(AppError::AiRequestFailed(format!(
            "Trình độ CEFR không hợp lệ: {}",
            level
        )));
    }

    let examples: Vec<ExamplePair> = raw
        .examples
        .unwrap_or_default()
        .into_iter()
        .filter(|ex| !ex.en.trim().is_empty() && !ex.vi.trim().is_empty())
        .collect();

    if examples.is_empty() {
        return Err(AppError::AiRequestFailed(
            "Thiếu câu ví dụ kèm bản dịch tiếng Việt".to_string(),
        ));
    }

    let clean_list = |opt: Option<Vec<String>>| -> Vec<String> {
        opt.unwrap_or_default()
            .into_iter()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .collect()
    };

    Ok(DictionaryEntryDto {
        word,
        meaning_vi,
        definition_en,
        ipa,
        part_of_speech,
        level,
        examples,
        synonyms: clean_list(raw.synonyms),
        antonyms: clean_list(raw.antonyms),
        collocations: clean_list(raw.collocations),
        already_saved,
    })
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RawAiQuestionItem {
    pub vocabulary_id: Option<i64>,
    pub question_type: Option<String>,
    pub prompt: Option<String>,
    pub options: Option<Vec<String>>,
    pub correct_answer: Option<String>,
    pub explanation_vi: Option<String>,
}

/// Kiểm tra cấu trúc danh sách câu hỏi do AI sinh ra (Nguyên tắc III).
pub fn validate_practice_questions(
    items: Vec<RawAiQuestionItem>,
) -> AppResult<Vec<RawAiQuestionItem>> {
    if items.is_empty() {
        return Err(AppError::AiRequestFailed(
            "AI không trả về câu hỏi luyện tập nào".to_string(),
        ));
    }

    for item in &items {
        let prompt = item.prompt.as_deref().unwrap_or("").trim();
        let correct = item.correct_answer.as_deref().unwrap_or("").trim();
        let explanation = item.explanation_vi.as_deref().unwrap_or("").trim();
        if prompt.is_empty() || correct.is_empty() || explanation.is_empty() {
            return Err(AppError::AiRequestFailed(
                "Câu hỏi do AI tạo thiếu nội dung, đáp án hoặc giải thích".to_string(),
            ));
        }
    }

    Ok(items)
}

/// Gọi API AI tương thích OpenAI Chat Completions (JSON mode) từ Rust Backend.
pub async fn request_ai_json<T: for<'de> Deserialize<'de>>(
    cfg: &AiConfig,
    system_prompt: &str,
    user_prompt: &str,
) -> AppResult<T> {
    if cfg.api_key.trim().is_empty() {
        return Err(AppError::AiNotConfigured);
    }

    let client = Client::builder()
        .timeout(Duration::from_secs(25))
        .build()
        .map_err(|e| AppError::AiRequestFailed(e.to_string()))?;

    let endpoint = format!("{}/chat/completions", cfg.base_url.trim_end_matches('/'));
    let body = serde_json::json!({
        "model": cfg.model,
        "temperature": 0.3,
        "response_format": { "type": "json_object" },
        "messages": [
            { "role": "system", "content": system_prompt },
            { "role": "user", "content": user_prompt }
        ]
    });

    let resp = client
        .post(&endpoint)
        .bearer_auth(&cfg.api_key)
        .json(&body)
        .send()
        .await
        .map_err(|e| AppError::AiRequestFailed(e.to_string()))?;

    if !resp.status().is_success() {
        return Err(AppError::AiRequestFailed(format!(
            "HTTP {}",
            resp.status().as_u16()
        )));
    }

    let json_resp: serde_json::Value = resp
        .json()
        .await
        .map_err(|e| AppError::AiRequestFailed(e.to_string()))?;

    let content = json_resp["choices"][0]["message"]["content"]
        .as_str()
        .ok_or_else(|| AppError::AiRequestFailed("Phản hồi AI không có nội dung".to_string()))?;

    serde_json::from_str::<T>(content)
        .map_err(|e| AppError::AiRequestFailed(format!("Dữ liệu JSON không hợp lệ: {}", e)))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_normalize_english_word() {
        assert_eq!(
            normalize_english_word("  Breakfast  ").unwrap(),
            "breakfast"
        );
        assert_eq!(normalize_english_word("ice   cream").unwrap(), "ice cream");
        assert!(normalize_english_word("   ").is_err());
        assert!(normalize_english_word("hello@123").is_err());
    }

    #[test]
    fn test_validate_dictionary_entry_rejects_missing_fields() {
        let bad = RawAiDictionaryPayload {
            word: Some("breakfast".to_string()),
            meaning_vi: None,
            definition_en: Some("morning meal".to_string()),
            ipa: Some("/ˈbrek.fəst/".to_string()),
            part_of_speech: Some("noun".to_string()),
            level: Some("A1".to_string()),
            examples: Some(vec![ExamplePair {
                en: "I eat breakfast.".to_string(),
                vi: "Tôi ăn sáng.".to_string(),
            }]),
            synonyms: None,
            antonyms: None,
            collocations: None,
        };
        assert!(validate_dictionary_entry(bad, false).is_err());
    }
}

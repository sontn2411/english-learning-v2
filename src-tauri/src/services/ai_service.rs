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
const DEFAULT_GEMINI_BASE_URL: &str = "https://generativelanguage.googleapis.com/v1beta/openai";
const DEFAULT_GEMINI_MODEL: &str = "gemini-2.0-flash";
const DEFAULT_TIMEOUT_MS: u64 = 25_000;
const VALID_CEFR_LEVELS: &[&str] = &["A1", "A2", "B1", "B2", "C1", "C2"];

/// Cấu hình dịch vụ AI lưu giữ hoàn toàn trong tiến trình Rust Backend.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiConfig {
    pub api_key: String,
    pub base_url: String,
    pub model: String,
    #[serde(default = "default_timeout_ms")]
    pub timeout_ms: u64,
}

fn default_timeout_ms() -> u64 {
    DEFAULT_TIMEOUT_MS
}

impl Default for AiConfig {
    fn default() -> Self {
        Self {
            api_key: String::new(),
            base_url: DEFAULT_BASE_URL.to_string(),
            model: DEFAULT_MODEL.to_string(),
            timeout_ms: DEFAULT_TIMEOUT_MS,
        }
    }
}

pub struct AiConfigState {
    pub config: RwLock<AiConfig>,
    pub config_path: PathBuf,
}

impl AiConfigState {
    /// Nạp cấu hình AI từ tệp cục bộ (nếu có) và ghi đè bằng biến môi trường `.env` khi khả dụng.
    /// Hỗ trợ cả `AI_API_KEY` (OpenAI-compatible) và `GEMINI_API_KEY` / `GEMINI_MODEL` từ cấu hình cũ.
    pub fn load(config_dir: &Path) -> Self {
        let _ = dotenvy::dotenv();
        let config_path = config_dir.join("ai_config.json");
        let mut cfg = std::fs::read_to_string(&config_path)
            .ok()
            .and_then(|raw| serde_json::from_str::<AiConfig>(&raw).ok())
            .unwrap_or_default();

        let ai_key = std::env::var("AI_API_KEY")
            .ok()
            .map(|v| v.trim().to_string())
            .filter(|v| !v.is_empty() && v != "your_api_key_here");
        let gemini_key = std::env::var("GEMINI_API_KEY")
            .ok()
            .map(|v| v.trim().to_string())
            .filter(|v| !v.is_empty() && v != "your_api_key_here");

        let using_gemini = ai_key.is_none() && gemini_key.is_some();
        if let Some(key) = ai_key.or(gemini_key) {
            cfg.api_key = key;
        }

        if let Ok(url) = std::env::var("AI_BASE_URL") {
            if let Ok(valid) = validate_ai_base_url(&url) {
                if !url.trim().is_empty() {
                    cfg.base_url = valid;
                }
            }
        } else if using_gemini {
            cfg.base_url = DEFAULT_GEMINI_BASE_URL.to_string();
        }

        if let Ok(model) = std::env::var("AI_MODEL") {
            if !model.trim().is_empty() {
                cfg.model = model.trim().to_string();
            }
        } else if let Ok(model) = std::env::var("GEMINI_MODEL") {
            if !model.trim().is_empty() {
                cfg.model = model.trim().to_string();
            }
        } else if using_gemini {
            cfg.model = DEFAULT_GEMINI_MODEL.to_string();
        }

        if let Ok(ms) = std::env::var("AI_TIMEOUT_MS") {
            if let Ok(parsed) = ms.trim().parse::<u64>() {
                if (3_000..=120_000).contains(&parsed) {
                    cfg.timeout_ms = parsed;
                }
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

    pub fn save(&self, api_key: String, base_url: String, model: String) -> AppResult<AiConfigStatusDto> {
        let clean_key = api_key.trim().to_string();
        if clean_key.is_empty() {
            return Err(AppError::InvalidInput(
                "Vui lòng nhập khóa truy cập API Key hợp lệ.".to_string(),
            ));
        }

        let clean_url = validate_ai_base_url(&base_url)?;

        let clean_model = if model.trim().is_empty() {
            DEFAULT_MODEL.to_string()
        } else {
            model.trim().to_string()
        };

        let current_timeout = self
            .config
            .read()
            .map(|c| c.timeout_ms)
            .unwrap_or(DEFAULT_TIMEOUT_MS);

        let updated = AiConfig {
            api_key: clean_key,
            base_url: clean_url,
            model: clean_model,
            timeout_ms: current_timeout,
        };

        let serialized = serde_json::to_string_pretty(&updated)?;
        write_ai_config_restricted(&self.config_path, &serialized).map_err(|e| {
            AppError::InternalError(format!("Không lưu được cấu hình AI: {}", e))
        })?;

        let mut guard = self
            .config
            .write()
            .map_err(|_| AppError::InternalError("Không cập nhật được cấu hình AI".to_string()))?;
        *guard = updated;
        drop(guard);

        self.status()
    }
}

fn write_ai_config_restricted(path: &std::path::Path, content: &str) -> std::io::Result<()> {
    #[cfg(unix)]
    {
        use std::io::Write;
        use std::os::unix::fs::{OpenOptionsExt, PermissionsExt};
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent)?;
            let _ = std::fs::set_permissions(parent, std::fs::Permissions::from_mode(0o700));
        }
        let mut file = std::fs::OpenOptions::new()
            .create(true)
            .write(true)
            .truncate(true)
            .mode(0o600)
            .open(path)?;
        file.write_all(content.as_bytes())?;
        let _ = std::fs::set_permissions(path, std::fs::Permissions::from_mode(0o600));
        return Ok(());
    }
    #[cfg(not(unix))]
    {
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent)?;
        }
        std::fs::write(path, content)
    }
}

/// Kiểm tra URL dịch vụ AI: chỉ cho phép HTTPS hoặc HTTP trên localhost/127.0.0.1, không chứa userinfo.
pub fn validate_ai_base_url(raw: &str) -> AppResult<String> {
    let trimmed = raw.trim().trim_end_matches('/');
    if trimmed.is_empty() {
        return Ok(DEFAULT_BASE_URL.to_string());
    }
    if trimmed.chars().any(char::is_whitespace) {
        return Err(AppError::InvalidInput(
            "URL dịch vụ AI không được chứa khoảng trắng.".to_string(),
        ));
    }

    let parsed = reqwest::Url::parse(trimmed).map_err(|_| {
        AppError::InvalidInput("URL dịch vụ AI không hợp lệ.".to_string())
    })?;

    if !parsed.username().is_empty() || parsed.password().is_some() {
        return Err(AppError::InvalidInput(
            "URL dịch vụ AI không được chứa thông tin xác thực (userinfo).".to_string(),
        ));
    }

    let is_https = parsed.scheme() == "https" && parsed.host_str().is_some();
    let is_local_http = parsed.scheme() == "http"
        && matches!(parsed.host_str(), Some("localhost") | Some("127.0.0.1"));

    if !is_https && !is_local_http {
        return Err(AppError::InvalidInput(
            "URL dịch vụ AI phải sử dụng HTTPS (hoặc HTTP với localhost/127.0.0.1).".to_string(),
        ));
    }

    Ok(trimmed.to_string())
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

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RawAiBatchDictionaryItem {
    #[serde(flatten)]
    pub entry: RawAiDictionaryPayload,
    #[serde(default)]
    pub suggested_topic: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct RawAiBatchDictionaryPayload {
    #[serde(default)]
    pub items: Vec<RawAiBatchDictionaryItem>,
}

pub async fn request_ai_batch_dictionary(
    cfg: &AiConfig,
    words: &[String],
    topic_names: &[String],
) -> AppResult<Vec<RawAiBatchDictionaryItem>> {
    let topics_line = if topic_names.is_empty() {
        "Không có chủ đề sẵn".to_string()
    } else {
        topic_names.join(", ")
    };

    let system_prompt = format!(
        r#"Bạn là trợ lý từ điển tiếng Anh dành cho người Việt Nam mới bắt đầu (trình độ CEFR A1-A2).
Hãy tra cứu TẤT CẢ các từ được yêu cầu và trả về DUY NHẤT một đối tượng JSON hợp lệ (không thêm markdown) theo mẫu:
{{
  "items": [
    {{
      "word": "từ tiếng Anh đúng như danh sách",
      "meaningVi": "nghĩa tiếng Việt ngắn gọn, dễ hiểu",
      "definitionEn": "định nghĩa tiếng Anh đơn giản ở mức A1-A2",
      "ipa": "/phiên âm IPA/",
      "partOfSpeech": "loại từ (noun, verb, adjective, ...)",
      "level": "A1 | A2 | B1 | B2 | C1 | C2",
      "examples": [
        {{ "en": "câu ví dụ tiếng Anh đơn giản", "vi": "bản dịch tiếng Việt tự nhiên" }}
      ],
      "synonyms": ["từ đồng nghĩa (nếu có)"],
      "antonyms": ["từ trái nghĩa (nếu có)"],
      "collocations": ["cụm từ thường đi cùng (nếu có)"],
      "suggestedTopic": "ưu tiên chọn đúng 1 tên trong danh sách chủ đề sau: [{}]; nếu không có chủ đề nào phù hợp, hãy đề xuất 1 tên chủ đề mới bằng tiếng Việt ngắn gọn (1-3 từ)"
    }}
  ]
}}"#,
        topics_line
    );

    let user_prompt = format!(
        "Tra cứu đầy đủ từng từ trong danh sách sau (giữ đúng từng từ): {}",
        words.join(", ")
    );

    let payload: RawAiBatchDictionaryPayload =
        request_ai_json(cfg, &system_prompt, &user_prompt).await?;
    Ok(payload.items)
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

    const MAX_AI_RESPONSE_BYTES: usize = 5 * 1024 * 1024;
    let timeout_ms = cfg.timeout_ms.clamp(3_000, 120_000);
    let client = Client::builder()
        .timeout(Duration::from_millis(timeout_ms))
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .map_err(|e| AppError::AiRequestFailed(e.to_string()))?;

    let safe_base_url = validate_ai_base_url(&cfg.base_url)?;
    let endpoint = format!("{}/chat/completions", safe_base_url);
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

    if let Some(len) = resp.content_length() {
        if len as usize > MAX_AI_RESPONSE_BYTES {
            return Err(AppError::AiRequestFailed(
                "Phản hồi AI vượt quá kích thước cho phép".to_string(),
            ));
        }
    }

    let raw_bytes = resp
        .bytes()
        .await
        .map_err(|e| AppError::AiRequestFailed(e.to_string()))?;
    if raw_bytes.len() > MAX_AI_RESPONSE_BYTES {
        return Err(AppError::AiRequestFailed(
            "Phản hồi AI vượt quá kích thước cho phép".to_string(),
        ));
    }

    let json_resp: serde_json::Value = serde_json::from_slice(&raw_bytes)
        .map_err(|e| AppError::AiRequestFailed(format!("Phản hồi JSON không hợp lệ: {}", e)))?;

    let content = json_resp["choices"][0]["message"]["content"]
        .as_str()
        .ok_or_else(|| AppError::AiRequestFailed("Phản hồi AI không có nội dung".to_string()))?;

    serde_json::from_str::<T>(content)
        .map_err(|e| AppError::AiRequestFailed(format!("Dữ liệu JSON không hợp lệ: {}", e)))
}

/// Kiểm tra kết nối tới dịch vụ AI với cấu hình hiện tại (model, base_url, api_key).
pub async fn test_ai_connection(cfg: &AiConfig) -> AppResult<String> {
    let _: serde_json::Value = request_ai_json(
        cfg,
        "Trả về duy nhất JSON {\"ok\": true}.",
        "Ping kiểm tra kết nối. Chỉ trả về {\"ok\": true}.",
    )
    .await?;

    Ok(format!(
        "Kết nối dịch vụ AI thành công (Model: {}).",
        cfg.model
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_validate_ai_base_url() {
        assert_eq!(
            validate_ai_base_url("").unwrap(),
            "https://api.openai.com/v1"
        );
        assert_eq!(
            validate_ai_base_url("https://api.openai.com/v1/").unwrap(),
            "https://api.openai.com/v1"
        );
        assert!(validate_ai_base_url("http://localhost:11434/v1").is_ok());
        assert!(validate_ai_base_url("http://127.0.0.1:1234/v1").is_ok());
        assert!(validate_ai_base_url("http://example.com/v1").is_err());
        assert!(validate_ai_base_url("http://localhost:x@example.com/v1").is_err());
        assert!(validate_ai_base_url("http://127.0.0.1:x@example.com/v1").is_err());
        assert!(validate_ai_base_url("ftp://example.com").is_err());
    }

    #[test]
    fn test_validate_gemini_default_base_url() {
        assert!(validate_ai_base_url(DEFAULT_GEMINI_BASE_URL).is_ok());
    }

    #[test]
    fn test_normalize_english_word() {
        assert_eq!(normalize_english_word("  Breakfast  ").unwrap(), "breakfast");
        assert_eq!(normalize_english_word("ice   cream").unwrap(), "ice cream");
        assert!(normalize_english_word("   ").is_err());
        assert!(normalize_english_word("hello@123").is_err());
    }

    #[test]
    fn test_validate_dictionary_entry_valid_and_invalid_level() {
        let valid = RawAiDictionaryPayload {
            word: Some("breakfast".to_string()),
            meaning_vi: Some("bữa sáng".to_string()),
            definition_en: Some("the first meal of the day".to_string()),
            ipa: Some("/ˈbrek.fəst/".to_string()),
            part_of_speech: Some("noun".to_string()),
            level: Some("a1".to_string()),
            examples: Some(vec![ExamplePair {
                en: "I eat breakfast at 7 a.m.".to_string(),
                vi: "Tôi ăn sáng lúc 7 giờ.".to_string(),
            }]),
            synonyms: Some(vec!["morning meal".to_string()]),
            antonyms: Some(vec![]),
            collocations: Some(vec!["have breakfast".to_string()]),
        };
        let dto = validate_dictionary_entry(valid, true).expect("Dữ liệu hợp lệ");
        assert_eq!(dto.level, "A1");
        assert!(dto.already_saved);

        let bad_level = RawAiDictionaryPayload {
            word: Some("breakfast".to_string()),
            meaning_vi: Some("bữa sáng".to_string()),
            definition_en: Some("the first meal of the day".to_string()),
            ipa: Some("/ˈbrek.fəst/".to_string()),
            part_of_speech: Some("noun".to_string()),
            level: Some("BEGINNER".to_string()),
            examples: Some(vec![ExamplePair {
                en: "I eat breakfast at 7 a.m.".to_string(),
                vi: "Tôi ăn sáng lúc 7 giờ.".to_string(),
            }]),
            synonyms: None,
            antonyms: None,
            collocations: None,
        };
        assert!(validate_dictionary_entry(bad_level, false).is_err());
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


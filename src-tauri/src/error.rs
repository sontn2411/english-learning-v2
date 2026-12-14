use serde::Serialize;
use std::fmt;

/// Chuẩn hóa toàn bộ lỗi nghiệp vụ và kỹ thuật trả về Web UI qua Tauri IPC.
#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppErrorPayload {
    pub code: &'static str,
    pub message_vi: String,
}

#[derive(Debug)]
pub enum AppError {
    InsufficientVocabulary { current: usize, required: usize },
    AiNotConfigured,
    AiRequestFailed(String),
    InvalidInput(String),
    DuplicateWord(String),
    NotFound(String),
    DatabaseError(String),
    InternalError(String),
}

impl AppError {
    pub fn code(&self) -> &'static str {
        match self {
            Self::InsufficientVocabulary { .. } => "INSUFFICIENT_VOCABULARY",
            Self::AiNotConfigured => "AI_NOT_CONFIGURED",
            Self::AiRequestFailed(_) => "AI_REQUEST_FAILED",
            Self::InvalidInput(_) => "INVALID_INPUT",
            Self::DuplicateWord(_) => "DUPLICATE_WORD",
            Self::NotFound(_) => "NOT_FOUND",
            Self::DatabaseError(_) => "DATABASE_ERROR",
            Self::InternalError(_) => "INTERNAL_ERROR",
        }
    }

    pub fn message_vi(&self) -> String {
        match self {
            Self::InsufficientVocabulary { current, required } => format!(
                "Kho từ phù hợp hiện chỉ có {} từ. Cần tối thiểu {} từ để tạo bài luyện tập.",
                current, required
            ),
            Self::AiNotConfigured => {
                "Chưa cấu hình khóa truy cập AI. Vui lòng vào mục Cài đặt để nhập API Key hoặc chuyển sang tab Hệ thống tạo ngẫu nhiên.".to_string()
            }
            Self::AiRequestFailed(detail) => format!(
                "Không thể kết nối hoặc nhận dữ liệu hợp lệ từ dịch vụ AI ({}). Vui lòng thử lại hoặc chuyển sang tab Hệ thống tạo ngẫu nhiên.",
                detail
            ),
            Self::InvalidInput(msg) => msg.clone(),
            Self::DuplicateWord(word) => {
                format!("Từ \"{}\" đã tồn tại trong kho từ vựng cá nhân.", word)
            }
            Self::NotFound(msg) => msg.clone(),
            Self::DatabaseError(msg) => format!("Lỗi lưu trữ dữ liệu cục bộ: {}", msg),
            Self::InternalError(msg) => format!("Đã xảy ra lỗi hệ thống: {}", msg),
        }
    }
}

impl fmt::Display for AppError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "[{}] {}", self.code(), self.message_vi())
    }
}

impl serde::Serialize for AppError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        AppErrorPayload {
            code: self.code(),
            message_vi: self.message_vi(),
        }
        .serialize(serializer)
    }
}

impl From<libsql::Error> for AppError {
    fn from(err: libsql::Error) -> Self {
        eprintln!("[libsql] database error: {}", err);
        Self::DatabaseError("Thao tác cơ sở dữ liệu thất bại.".to_string())
    }
}

impl From<serde_json::Error> for AppError {
    fn from(err: serde_json::Error) -> Self {
        eprintln!("[serde_json] parse/serialize error: {}", err);
        Self::InternalError("Dữ liệu JSON không hợp lệ.".to_string())
    }
}

pub type AppResult<T> = Result<T, AppError>;


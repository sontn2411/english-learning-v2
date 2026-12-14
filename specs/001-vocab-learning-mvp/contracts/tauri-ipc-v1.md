# Hợp Đồng Giao Tiếp Tauri IPC (v1): Rust Backend ↔ WebView UI

**Nhánh tính năng**: `001-vocab-learning-mvp` | **Ngày**: 2026-12-14

Tất cả các command bên dưới được khai báo bằng `#[tauri::command]` ở Rust Backend và được Web UI gọi qua `invoke(...)`. Mọi lỗi nghiệp vụ hoặc kỹ thuật đều trả về cấu trúc thống nhất:

```json
{
  "code": "INSUFFICIENT_VOCABULARY | AI_NOT_CONFIGURED | AI_REQUEST_FAILED | INVALID_INPUT | DUPLICATE_WORD | NOT_FOUND",
  "messageVi": "Thông báo lỗi tiếng Việt thân thiện cho người học"
}
```

---

## 1. Từ Điển AI (`commands::dictionary`)

### `lookup_word`
- **Input**: `{ word: string }`
- **Hành vi**: Chuẩn hóa từ khóa, kiểm tra hợp lệ ký tự; gọi `ai_service` ở Rust Backend, validate đủ 9 nhóm thông tin.
- **Output (`DictionaryEntryDto`)**:
  - `word`, `meaningVi`, `definitionEn`, `ipa`, `partOfSpeech`, `level` (`A1`–`C2`), `examples` (`{ en, vi }[]`), `synonyms` (`string[]`), `antonyms` (`string[]`), `collocations` (`string[]`), `alreadySaved` (`boolean`).

### `lookup_words_batch`
- **Input**: `{ words: string[] }` *(tối đa 30 từ sau khi chuẩn hóa và khử trùng)*.
- **Hành vi**:
  - Kiểm tra giới hạn tối đa `30` từ (vượt ngưỡng trả `INVALID_INPUT`).
  - Đối chiếu bảng `vocabularies`: các từ đã có đánh dấu `status = "already_saved"` và **không** gọi AI.
  - Chia các từ mới thành từng nhóm `8–10` từ, truyền kèm danh sách `topics` hiện có vào `ai_service` để lấy `DictionaryEntryDto` + `suggestedTopicName` / `suggestedTopicId`.
  - Kiểm tra hợp lệ từng từ; từ nào lỗi gắn `status = "error"` + `errorVi` mà không làm hỏng các từ khác.
- **Output (`BatchLookupResultDto`)**:
  - `items`: mảng `{ word, status: "ok" | "already_saved" | "error", entry?: DictionaryEntryDto, suggestedTopicId?: number | null, suggestedTopicName?: string | null, errorVi?: string | null }`.

---

## 2. Quản Lý Từ Vựng & Chủ Đề (`commands::vocabulary`)

### `list_topics`
- **Output**: `TopicDto[]` (`{ id, name, isDefault, wordCount }`).

### `create_topic`
- **Input**: `{ name: string }`
- **Output**: `TopicDto`.

### `list_vocabularies`
- **Input**: `{ query?: string, topicId?: number, status?: 'all' | 'new' | 'learning' | 'mastered', level?: 'all' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' }`
- **Output**: `VocabularyDto[]`.

### `save_vocabulary`
- **Input**: Dữ liệu từ vựng đã validate + `topicId?: number`, `notes?: string`.
- **Hành vi**: Chặn trùng lặp theo `word` (không phân biệt hoa/thường, trả lỗi `DUPLICATE_WORD`), lưu với `status = 'new'`, cập nhật `learning_history.words_added`.
- **Output**: `VocabularyDto`.

### `save_vocabularies_batch`
- **Input**: `{ items: SaveVocabularyInput[] }` *(mỗi phần tử gồm dữ liệu từ đã validate và `topicId?: number | null` do AI gợi ý hoặc người dùng chỉnh lại)*.
- **Hành vi**: Lưu đồng loạt các từ mới hợp lệ với `status = 'new'`, tự bỏ qua nếu phát hiện trùng `word` trong DB, và cộng dồn số từ lưu thành công vào `learning_history.words_added`.
- **Output (`BatchSaveResultDto`)**: `{ savedCount: number, skippedCount: number, savedWords: VocabularyDto[], errors: { word: string, messageVi: string }[] }`.

### `update_vocabulary`
- **Input**: `{ id: number, topicId?: number | null, notes?: string, status?: 'new' | 'learning' | 'mastered' }`
- **Output**: `VocabularyDto`.

### `delete_vocabulary`
- **Input**: `{ id: number }`
- **Output**: `void`.

---

## 3. Luyện Tập Từ Vựng 2 Chế Độ (`commands::practice`)

### `create_practice_quiz`
- **Input**:
  ```json
  {
    "mode": "system | ai",
    "questionType": "multiple_choice | fill_blank | guess_meaning | en_to_vi | vi_to_en | listening | synonym_antonym | mixed",
    "topicId": 1,
    "status": "all | new | learning | mastered",
    "level": "all | A1 | A2 | B1 | B2 | C1 | C2",
    "questionCount": 5,
    "difficulty": "easy | medium | hard"
  }
  ```
- **Hành vi**:
  - Kiểm tra `mode` hợp lệ (`system` hoặc `ai`).
  - Lọc từ vựng phù hợp; nếu `< 3` từ trả lỗi `INSUFFICIENT_VOCABULARY` kèm số từ hiện có.
  - Nếu `mode === "system"`: sinh đề cục bộ `< 300ms`; tự đục lỗ ví dụ cho `fill_blank` (tự chuyển `multiple_choice` nếu thiếu ví dụ); lấy thêm đáp án nhiễu từ toàn kho nếu bộ lọc chỉ có 3 từ.
  - Nếu `mode === "ai"`: gọi `ai_service`; nếu thiếu API key hoặc lỗi trả ngay `AI_NOT_CONFIGURED` / `AI_REQUEST_FAILED` (không fallback sang `system`).
- **Output**: `PracticeQuizDetailDto` (gồm `id`, `title`, `generationMode`, `difficulty`, `questions[]`).

### `get_practice_quiz`
- **Input**: `{ quizId: number }`
- **Output**: `PracticeQuizDetailDto`.

### `submit_practice_answer`
- **Input**: `{ quizId: number, questionId: number, userAnswer: string }`
- **Hành vi**: Chấm điểm, lưu đáp án, cập nhật `study_sessions` & `learning_history.words_practiced` khi hoàn thành.
- **Output**: `{ isCorrect: boolean, correctAnswer: string, explanationVi: string, quizCompleted: boolean }`.

### `list_practice_history`
- **Input**: `{ limit?: number }`
- **Output**: `PracticeHistoryItemDto[]` (gồm `quizId`, `title`, `generationMode` (`system` | `ai`), `questionCount`, `correctCount`, `createdAt`).

---

## 4. Ôn Tập Theo Lịch Thông Minh (`commands::review`)

### `get_due_reviews`
- **Input**: `{ limit?: number }`
- **Hành vi**: Lấy các từ có `next_review_at <= now`, sắp xếp ưu tiên từ có `wrong_count` cao / tỷ lệ sai lớn lên trước.
- **Output**: `ReviewItemDto[]`.

### `submit_review_answer`
- **Input**: `{ vocabularyId: number, isCorrect: boolean }`
- **Hành vi**: Cập nhật `correct_count`/`wrong_count`, `mastery_level`, `status`, tính `next_review_at` mới, ghi `learning_history.words_reviewed`.
- **Output**: `VocabularyDto`.

---

## 5. Dashboard & Cấu Hình AI Cục Bộ (`commands::dashboard`, `commands::settings`)

### `get_dashboard_summary`
- **Output**:
  - `totalWords`, `masteredWords`, `learningWords`, `newWords`, `dueReviewCount`, `recentHistory` (`LearningHistoryDto[]`), `recentSessions` (`StudySessionDto[]`).

### `get_ai_config_status`
- **Output**: `{ configured: boolean, baseUrl: string, model: string }` *(Tuyệt đối không trả `apiKey` ra UI)*.

### `save_ai_config`
- **Input**: `{ apiKey: string, baseUrl: string, model: string }`
- **Hành vi**: Lưu cấu hình vào tệp cấu hình cục bộ thuộc `app_config_dir()` (chỉ Rust đọc/ghi).
- **Output**: `{ configured: boolean, baseUrl: string, model: string }`.

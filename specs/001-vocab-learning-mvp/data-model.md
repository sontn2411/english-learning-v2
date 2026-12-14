# Mô Hình Dữ Liệu Cục Bộ (SQLite): English Learning V2

**Nhánh tính năng**: `001-vocab-learning-mvp` | **Ngày**: 2026-12-14

## 1. Sơ Đồ Thực Thể & Bảng SQLite

### 1.1. `topics` (Chủ đề từ vựng)
| Cột | Kiểu SQLite | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Khóa chính |
| `name` | `TEXT` | `NOT NULL UNIQUE COLLATE NOCASE` | Tên chủ đề (ví dụ: Gia đình, Công việc, Du lịch) |
| `is_default` | `INTEGER` | `NOT NULL DEFAULT 0` | `1` nếu là chủ đề gợi ý mặc định |
| `created_at` | `TEXT` | `NOT NULL` | Thời điểm tạo (ISO-8601 UTC) |

### 1.2. `vocabularies` (Kho từ vựng cá nhân)
| Cột | Kiểu SQLite | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Khóa chính |
| `word` | `TEXT` | `NOT NULL UNIQUE COLLATE NOCASE` | Từ tiếng Anh gốc (chống trùng không phân biệt hoa/thường) |
| `meaning_vi` | `TEXT` | `NOT NULL` | Nghĩa tiếng Việt ngắn gọn |
| `definition_en` | `TEXT` | `NOT NULL` | Định nghĩa tiếng Anh đơn giản (A1–A2) |
| `ipa` | `TEXT` | `NOT NULL` | Phiên âm IPA |
| `part_of_speech` | `TEXT` | `NOT NULL` | Loại từ (noun, verb, adjective, ...) |
| `level` | `TEXT` | `NOT NULL CHECK(level IN ('A1','A2','B1','B2','C1','C2'))` | Trình độ CEFR |
| `examples_json` | `TEXT` | `NOT NULL` | Mảng JSON `[{ "en": "...", "vi": "..." }]` |
| `synonyms_json` | `TEXT` | `NOT NULL DEFAULT '[]'` | Mảng JSON từ đồng nghĩa |
| `antonyms_json` | `TEXT` | `NOT NULL DEFAULT '[]'` | Mảng JSON từ trái nghĩa |
| `collocations_json` | `TEXT` | `NOT NULL DEFAULT '[]'` | Mảng JSON cụm từ thường đi cùng |
| `notes` | `TEXT` | `NOT NULL DEFAULT ''` | Ghi chú cá nhân của người học |
| `topic_id` | `INTEGER` | `REFERENCES topics(id) ON DELETE SET NULL` | Chủ đề phân loại |
| `status` | `TEXT` | `NOT NULL DEFAULT 'new' CHECK(status IN ('new','learning','mastered'))` | Trạng thái (`Mới lưu`, `Đang học`, `Đã thuộc`) |
| `mastery_level` | `INTEGER` | `NOT NULL DEFAULT 0` | Mức độ ghi nhớ (`0..5`) |
| `correct_count` | `INTEGER` | `NOT NULL DEFAULT 0` | Tổng số lần trả lời đúng |
| `wrong_count` | `INTEGER` | `NOT NULL DEFAULT 0` | Tổng số lần trả lời sai |
| `consecutive_correct` | `INTEGER` | `NOT NULL DEFAULT 0` | Số lần đúng liên tiếp |
| `next_review_at` | `TEXT` | `NOT NULL` | Thời điểm ôn tập tiếp theo (ISO-8601 UTC) |
| `created_at` | `TEXT` | `NOT NULL` | Thời điểm lưu |
| `updated_at` | `TEXT` | `NOT NULL` | Thời điểm cập nhật gần nhất |

### 1.3. `practice_quizzes` (Bài luyện tập)
| Cột | Kiểu SQLite | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Khóa chính |
| `title` | `TEXT` | `NOT NULL` | Tiêu đề bài luyện tập |
| `generation_mode` | `TEXT` | `NOT NULL CHECK(generation_mode IN ('system','ai'))` | Nguồn tạo (`Hệ thống` hoặc `AI`) |
| `question_type` | `TEXT` | `NOT NULL` | `multiple_choice`, `fill_blank`, `guess_meaning`, `en_to_vi`, `vi_to_en`, `mixed` |
| `filter_topic_id` | `INTEGER` | `NULL` | Bộ lọc chủ đề nguồn (nếu có) |
| `filter_status` | `TEXT` | `NULL` | Bộ lọc trạng thái nguồn (`all`/`new`/`learning`/`mastered`) |
| `filter_level` | `TEXT` | `NULL` | Bộ lọc trình độ nguồn (`all`/`A1`–`C2`) |
| `question_count` | `INTEGER` | `NOT NULL` | Số lượng câu hỏi thực tế trong bài |
| `difficulty` | `TEXT` | `NOT NULL DEFAULT 'easy' CHECK(difficulty IN ('easy','medium','hard'))` | Độ khó bài luyện tập (`Dễ`, `Trung bình`, `Khó`) |
| `created_at` | `TEXT` | `NOT NULL` | Thời điểm tạo |

### 1.4. `practice_questions` (Câu hỏi trong bài luyện tập)
| Cột | Kiểu SQLite | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Khóa chính |
| `quiz_id` | `INTEGER` | `NOT NULL REFERENCES practice_quizzes(id) ON DELETE CASCADE` | Thuộc bài luyện tập nào |
| `vocabulary_id` | `INTEGER` | `REFERENCES vocabularies(id) ON DELETE SET NULL` | Từ vựng liên quan |
| `question_type` | `TEXT` | `NOT NULL` | Dạng câu hỏi thực tế (có thể tự chuyển `fill_blank` → `multiple_choice`) |
| `prompt` | `TEXT` | `NOT NULL` | Nội dung câu hỏi |
| `options_json` | `TEXT` | `NOT NULL DEFAULT '[]'` | Danh sách lựa chọn (với câu trắc nghiệm) |
| `correct_answer` | `TEXT` | `NOT NULL` | Đáp án chuẩn |
| `explanation_vi` | `TEXT` | `NOT NULL` | Giải thích ngắn gọn bằng tiếng Việt |
| `user_answer` | `TEXT` | `NULL` | Đáp án người học đã nộp |
| `is_correct` | `INTEGER` | `NULL` | `1` đúng, `0` sai, `NULL` chưa làm |
| `order_index` | `INTEGER` | `NOT NULL` | Thứ tự câu trong bài |

### 1.5. `study_sessions` (Phiên luyện tập / ôn tập)
| Cột | Kiểu SQLite | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Khóa chính |
| `session_type` | `TEXT` | `NOT NULL CHECK(session_type IN ('practice','review'))` | Loại phiên |
| `quiz_id` | `INTEGER` | `NULL REFERENCES practice_quizzes(id) ON DELETE SET NULL` | Liên kết bài luyện tập (nếu `session_type = 'practice'`) |
| `total_questions` | `INTEGER` | `NOT NULL` | Tổng số câu |
| `correct_count` | `INTEGER` | `NOT NULL DEFAULT 0` | Số câu trả lời đúng |
| `completed_at` | `TEXT` | `NULL` | Thời điểm hoàn thành |
| `created_at` | `TEXT` | `NOT NULL` | Thời điểm bắt đầu |

### 1.6. `learning_history` (Nhật ký hoạt động theo ngày)
| Cột | Kiểu SQLite | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Khóa chính |
| `activity_date` | `TEXT` | `NOT NULL UNIQUE` | Ngày (`YYYY-MM-DD`) |
| `words_added` | `INTEGER` | `NOT NULL DEFAULT 0` | Số từ mới đã lưu trong ngày |
| `words_practiced` | `INTEGER` | `NOT NULL DEFAULT 0` | Số lượt luyện tập trong ngày |
| `words_reviewed` | `INTEGER` | `NOT NULL DEFAULT 0` | Số lượt ôn tập trong ngày |

---

## 2. Quy Tắc Kiểm Tra Hợp Lệ (Validation) & Chuyển Trạng Thái

- **Từ vựng đầu vào**: `word` chỉ chứa chữ cái tiếng Anh, dấu gạch nối hoặc khoảng trắng hợp lệ (độ dài `1..64` ký tự sau khi `trim`).
- **Dữ liệu AI tra cứu (`DictionaryEntry`)**: Bắt buộc có đủ `word`, `meaning_vi`, `definition_en`, `ipa`, `part_of_speech`, `level` (`A1`–`C2`) và ít nhất 1 cặp ví dụ `{ en, vi }` khác rỗng; thiếu bất kỳ trường nào sẽ bị từ chối trước khi hiển thị/lưu.
- **Chuyển trạng thái ghi nhớ**:
  - Khi lưu mới: mặc định `status = 'new'` (*Mới lưu*), `next_review_at = now`.
  - Khi ôn tập: `new` → `learning` (*Đang học*) sau lượt ôn đầu tiên; `learning` → `mastered` (*Đã thuộc*) khi `consecutive_correct >= 3`; trả lời sai làm reset `consecutive_correct = 0` và rút ngắn `next_review_at`.
  - Người học có thể cập nhật thủ công `status` giữa `new`, `learning`, `mastered` bất kỳ lúc nào.

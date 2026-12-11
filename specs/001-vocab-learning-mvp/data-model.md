# Thiết Kế Mô Hình Dữ Liệu (Turso / libSQL + Drizzle ORM)

**Tính năng**: `001-vocab-learning-mvp`
**Ngày**: 2026-12-11
**Công nghệ**: Turso (`libSQL`) + `drizzle-orm/libsql` + `drizzle-kit`

## 1. Sơ Đồ Quan Hệ Thực Thể (ERD)

```mermaid
erDiagram
    dictionary_entries ||--o{ dictionary_examples : has
    dictionary_entries ||--o{ dictionary_collocations : has
    dictionary_entries ||--o{ user_vocabularies : referenced_by
    topics ||--o{ user_vocabularies : categorizes
    user_vocabularies ||--o{ review_logs : tracks
    user_vocabularies ||--o{ quiz_questions : tests
    quizzes ||--o{ quiz_questions : contains
    quiz_questions ||--o{ quiz_options : offers
    quizzes ||--o{ quiz_attempts : attempted_in
    quiz_attempts ||--o{ quiz_attempt_answers : records
    quiz_questions ||--o{ quiz_attempt_answers : answered_by

    dictionary_entries {
        integer id PK
        text word
        text normalizedWord UK
        text ipa
        text partOfSpeech
        text cefrLevel
        text vietnameseMeaning
        text simpleDefinitionEn
        text synonymsJson
        text antonymsJson
        text aiModel
        integer createdAt
        integer updatedAt
    }

    topics {
        integer id PK
        text name UK
        text slug UK
        text description
        integer createdAt
    }

    user_vocabularies {
        integer id PK
        integer dictionaryEntryId FK
        integer topicId FK
        text word
        text personalNote
        text memorizationStatus
        integer masteryLevel
        integer correctCount
        integer wrongCount
        integer nextReviewAt
        integer lastReviewedAt
        integer createdAt
        integer updatedAt
    }

    review_logs {
        integer id PK
        integer userVocabularyId FK
        integer isCorrect
        integer previousMasteryLevel
        integer newMasteryLevel
        integer scheduledNextReviewAt
        integer reviewedAt
    }

    quizzes {
        integer id PK
        text title
        text questionType
        integer topicId FK
        integer totalQuestions
        integer createdAt
    }

    quiz_questions {
        integer id PK
        integer quizId FK
        integer userVocabularyId FK
        text questionType
        text promptText
        text blankSentence
        text correctAnswer
        text explanationVi
        integer orderIndex
    }

    quiz_options {
        integer id PK
        integer questionId FK
        text optionText
        integer isCorrect
        integer orderIndex
    }

    quiz_attempts {
        integer id PK
        integer quizId FK
        integer score
        integer totalQuestions
        integer startedAt
        integer completedAt
    }

    quiz_attempt_answers {
        integer id PK
        integer attemptId FK
        integer questionId FK
        text userAnswer
        integer isCorrect
        integer answeredAt
    }

    daily_learning_stats {
        integer id PK
        text statDate UK
        integer wordsSavedCount
        integer wordsReviewedCount
        integer quizzesCompletedCount
        integer correctAnswersCount
        integer wrongAnswersCount
        integer updatedAt
    }
```

## 2. Chi Tiết Các Bảng, Ràng Buộc & Chỉ Mục

### 2.1. Từ điển và Nghĩa của từ (`dictionary_entries`)
Lưu trữ dữ liệu từ điển chuẩn hóa từ Gemini (đóng vai trò cache bền vững).

| Cột | Kiểu (SQLite/libSQL) | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Khóa chính |
| `word` | `TEXT` | `NOT NULL` | Từ tiếng Anh hiển thị |
| `normalized_word` | `TEXT` | `NOT NULL UNIQUE` | Từ viết thường, cắt khoảng trắng (`trim().toLowerCase()`) |
| `ipa` | `TEXT` | `NOT NULL` | Phiên âm IPA |
| `part_of_speech` | `TEXT` | `NOT NULL` | Loại từ (`noun`, `verb`, `adjective`, ...) |
| `cefr_level` | `TEXT` | `NOT NULL` | Trình độ (`A1`, `A2`, `B1`, ...) |
| `vietnamese_meaning` | `TEXT` | `NOT NULL` | Nghĩa tiếng Việt ngắn gọn |
| `simple_definition_en` | `TEXT` | `NOT NULL` | Định nghĩa tiếng Anh đơn giản A1–A2 |
| `synonyms_json` | `TEXT` | `NOT NULL DEFAULT '[]'` | Mảng JSON các từ đồng nghĩa |
| `antonyms_json` | `TEXT` | `NOT NULL DEFAULT '[]'` | Mảng JSON các từ trái nghĩa |
| `ai_model` | `TEXT` | `NOT NULL` | Tên model AI đã sinh dữ liệu |
| `created_at` | `INTEGER` | `NOT NULL` | Unix timestamp (ms) |
| `updated_at` | `INTEGER` | `NOT NULL` | Unix timestamp (ms) |

- **Unique Constraints**: `UNIQUE(normalized_word)`
- **Indexes**: `idx_dictionary_cefr` trên `(cefr_level)`

### 2.2. Ví dụ (`dictionary_examples`) và Collocations (`dictionary_collocations`)
- **`dictionary_examples`**:
  - `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
  - `dictionary_entry_id` (`INTEGER NOT NULL`, `FK -> dictionary_entries.id ON DELETE CASCADE`)
  - `sentence_en` (`TEXT NOT NULL`), `translation_vi` (`TEXT NOT NULL`), `order_index` (`INTEGER NOT NULL DEFAULT 0`)
  - **Index**: `idx_examples_entry_id` trên `(dictionary_entry_id)`
- **`dictionary_collocations`**:
  - `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
  - `dictionary_entry_id` (`INTEGER NOT NULL`, `FK -> dictionary_entries.id ON DELETE CASCADE`)
  - `phrase_en` (`TEXT NOT NULL`), `meaning_vi` (`TEXT NOT NULL`), `order_index` (`INTEGER NOT NULL DEFAULT 0`)
  - **Index**: `idx_collocations_entry_id` trên `(dictionary_entry_id)`

### 2.3. Chủ đề (`topics`) & Từ vựng cá nhân (`user_vocabularies`)
- **`topics`**:
  - `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
  - `name` (`TEXT NOT NULL UNIQUE`), `slug` (`TEXT NOT NULL UNIQUE`), `description` (`TEXT`), `created_at` (`INTEGER NOT NULL`)
- **`user_vocabularies`**:
  - `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
  - `dictionary_entry_id` (`INTEGER NOT NULL`, `FK -> dictionary_entries.id ON DELETE RESTRICT`)
  - `topic_id` (`INTEGER`, `FK -> topics.id ON DELETE SET NULL`)
  - `word` (`TEXT NOT NULL`) — lưu bản sao chuẩn hóa để tìm kiếm nhanh
  - `personal_note` (`TEXT DEFAULT ''`)
  - `memorization_status` (`TEXT NOT NULL DEFAULT 'new'`) — giá trị hợp lệ: `'new' | 'learning' | 'mastered'`
  - `mastery_level` (`INTEGER NOT NULL DEFAULT 0`) — từ `0` đến `5`
  - `correct_count` (`INTEGER NOT NULL DEFAULT 0`)
  - `wrong_count` (`INTEGER NOT NULL DEFAULT 0`)
  - `next_review_at` (`INTEGER NOT NULL`) — Unix timestamp (ms)
  - `last_reviewed_at` (`INTEGER`)
  - `created_at` (`INTEGER NOT NULL`), `updated_at` (`INTEGER NOT NULL`)
  - **Unique Constraints**: `UNIQUE(dictionary_entry_id)` (ngăn lưu trùng cùng một từ trong kho cá nhân MVP)
  - **Indexes**:
    - `idx_user_vocab_review_queue` trên `(next_review_at, wrong_count, mastery_level)` — tối ưu truy vấn hàng đợi ôn tập
    - `idx_user_vocab_status` trên `(memorization_status)`
    - `idx_user_vocab_topic` trên `(topic_id)`
    - `idx_user_vocab_word` trên `(word)`

### 2.4. Lịch sử ôn tập (`review_logs`)
- `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
- `user_vocabulary_id` (`INTEGER NOT NULL`, `FK -> user_vocabularies.id ON DELETE CASCADE`)
- `is_correct` (`INTEGER NOT NULL`) — `0` hoặc `1`
- `previous_mastery_level` (`INTEGER NOT NULL`)
- `new_mastery_level` (`INTEGER NOT NULL`)
- `scheduled_next_review_at` (`INTEGER NOT NULL`)
- `reviewed_at` (`INTEGER NOT NULL`)
- **Indexes**: `idx_review_logs_vocab_id` trên `(user_vocabulary_id)`, `idx_review_logs_reviewed_at` trên `(reviewed_at)`

### 2.5. Bộ Quiz (`quizzes`), Ngân hàng câu hỏi (`quiz_questions`), Đáp án (`quiz_options`)
- **`quizzes`**:
  - `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
  - `title` (`TEXT NOT NULL`)
  - `question_type` (`TEXT NOT NULL`) — `'multiple_choice' | 'fill_blank' | 'guess_meaning' | 'en_to_vi' | 'vi_to_en' | 'mixed'`
  - `topic_id` (`INTEGER`, `FK -> topics.id ON DELETE SET NULL`)
  - `total_questions` (`INTEGER NOT NULL`)
  - `created_at` (`INTEGER NOT NULL`)
- **`quiz_questions`**:
  - `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
  - `quiz_id` (`INTEGER NOT NULL`, `FK -> quizzes.id ON DELETE CASCADE`)
  - `user_vocabulary_id` (`INTEGER NOT NULL`, `FK -> user_vocabularies.id ON DELETE CASCADE`)
  - `question_type` (`TEXT NOT NULL`)
  - `prompt_text` (`TEXT NOT NULL`)
  - `blank_sentence` (`TEXT`)
  - `correct_answer` (`TEXT NOT NULL`)
  - `explanation_vi` (`TEXT NOT NULL`)
  - `order_index` (`INTEGER NOT NULL DEFAULT 0`)
  - **Indexes**: `idx_quiz_questions_quiz_id` trên `(quiz_id)`, `idx_quiz_questions_vocab_id` trên `(user_vocabulary_id)`
- **`quiz_options`** (cho các câu trắc nghiệm / đoán nghĩa):
  - `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
  - `question_id` (`INTEGER NOT NULL`, `FK -> quiz_questions.id ON DELETE CASCADE`)
  - `option_text` (`TEXT NOT NULL`)
  - `is_correct` (`INTEGER NOT NULL DEFAULT 0`)
  - `order_index` (`INTEGER NOT NULL DEFAULT 0`)
  - **Index**: `idx_quiz_options_question_id` trên `(question_id)`

### 2.6. Lịch sử làm Quiz (`quiz_attempts`, `quiz_attempt_answers`)
- **`quiz_attempts`**:
  - `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
  - `quiz_id` (`INTEGER NOT NULL`, `FK -> quizzes.id ON DELETE CASCADE`)
  - `score` (`INTEGER NOT NULL DEFAULT 0`)
  - `total_questions` (`INTEGER NOT NULL`)
  - `started_at` (`INTEGER NOT NULL`)
  - `completed_at` (`INTEGER`)
  - **Index**: `idx_quiz_attempts_quiz_id` trên `(quiz_id)`
- **`quiz_attempt_answers`**:
  - `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
  - `attempt_id` (`INTEGER NOT NULL`, `FK -> quiz_attempts.id ON DELETE CASCADE`)
  - `question_id` (`INTEGER NOT NULL`, `FK -> quiz_questions.id ON DELETE CASCADE`)
  - `user_answer` (`TEXT NOT NULL`)
  - `is_correct` (`INTEGER NOT NULL`)
  - `answered_at` (`INTEGER NOT NULL`)
  - **Unique Constraint**: `UNIQUE(attempt_id, question_id)`
  - **Index**: `idx_attempt_answers_attempt_id` trên `(attempt_id)`

### 2.7. Thống kê tiến độ học tập (`daily_learning_stats`)
- `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
- `stat_date` (`TEXT NOT NULL UNIQUE`) — định dạng `YYYY-MM-DD`
- `words_saved_count` (`INTEGER NOT NULL DEFAULT 0`)
- `words_reviewed_count` (`INTEGER NOT NULL DEFAULT 0`)
- `quizzes_completed_count` (`INTEGER NOT NULL DEFAULT 0`)
- `correct_answers_count` (`INTEGER NOT NULL DEFAULT 0`)
- `wrong_answers_count` (`INTEGER NOT NULL DEFAULT 0`)
- `updated_at` (`INTEGER NOT NULL`)

## 3. Chiến Lược Migration, Kiểm Soát Dung Lượng & Backup

### 3.1. Migration Strategy (Drizzle Kit)
1. Định nghĩa toàn bộ schema bằng Drizzle tại `src/db/schema/*.js` (ES Modules).
2. Sinh file SQL migration bằng lệnh `npx drizzle-kit generate` lưu tại `drizzle/migrations/`.
3. Áp dụng migration bằng `npx drizzle-kit migrate` (hoặc script `src/db/migrate.js` chạy khi khởi động/deploy) — hỗ trợ cả local `file:./data/local.db` lẫn Turso `libsql://`.
4. Seed dữ liệu chủ đề mặc định (Gia đình, Công việc, Du lịch, Ăn uống, Mua sắm, Hàng ngày) qua script idempotent `src/db/seed.js`.

### 3.2. Kiểm Soát Dung Lượng & Hạn Mức
- Giới hạn số câu ví dụ (tối đa 3) và collocations (tối đa 4) mỗi từ điển để kiểm soát kích thước bản ghi.
- Áp dụng phân trang (`limit`/`offset`, mặc định `limit=20`, tối đa `100`) trên mọi API danh sách (`user_vocabularies`, `review_logs`, `quiz_attempts`).
- Cache từ điển theo `normalized_word` giúp giảm tối đa số lần gọi Gemini API.

### 3.3. Chiến Lược Backup & Phục Hồi Dữ Liệu
- **Turso Cloud**: Bật cơ chế Point-in-Time Recovery / automated snapshots của Turso.
- **Export định kỳ**: Cung cấp script `npm run db:backup` sử dụng Turso CLI (`turso db shell <db-name> .dump > backups/backup-YYYYMMDD.sql`) hoặc sao chép snapshot SQLite cục bộ.
- **Phục hồi**: Chạy lại file dump SQL lên database mới hoặc rollback về timestamp trên Turso khi có sự cố dữ liệu.

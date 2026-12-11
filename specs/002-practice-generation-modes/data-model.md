# Data Model: Feature 002 - Practice Generation Modes

## 1. Cập nhật bảng `quizzes` (`src/db/schema/quiz.schema.js`)

| Cột | Kiểu | Ràng buộc | Mô tả |
| --- | --- | --- | --- |
| `generation_mode` | `TEXT` | `NOT NULL DEFAULT 'system'` | Nguồn tạo đề: `'system'` (Hệ thống ngẫu nhiên) hoặc `'ai'` (AI tạo) |

*Các cột hiện có (`id`, `title`, `question_type`, `topic_id`, `total_questions`, `created_at`) giữ nguyên.*

## 2. Tham số đầu vào tạo bài (`POST /practice/generate`)

```text
GenerateQuizInput:
- mode: 'system' | 'ai' (mặc định: 'system')
- questionType: 'multiple_choice' | 'fill_blank' | 'guess_meaning' | 'en_to_vi' | 'vi_to_en' | 'mixed' (mặc định: 'mixed')
- topicId: number | null (mặc định: null = tất cả chủ đề)
- status: 'all' | 'new' | 'learning' | 'mastered' (mặc định: 'all', dùng cho mode='system')
- level: 'all' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' (mặc định: 'all', dùng cho mode='system')
- questionCount: integer 3..10 (mặc định: 5)
```

## 3. Cấu trúc dữ liệu từ vựng phục vụ sinh đề Hệ thống

```text
SystemVocabItem:
- id: number (user_vocabularies.id)
- word: string
- vietnameseMeaning: string
- simpleDefinitionEn: string
- partOfSpeech: string
- cefrLevel: string
- memorizationStatus: string
- examples: Array<{ sentenceEn: string, translationVi: string }>
```

## 4. Quy tắc sinh từng dạng câu hỏi ở chế độ Hệ thống

| Dạng (`questionType`) | `promptText` | `blankSentence` | `options` | `correctAnswer` |
| --- | --- | --- | --- | --- |
| `multiple_choice` | `Chọn nghĩa tiếng Việt đúng của từ "<word>":` | `null` | 4 lựa chọn (`vietnameseMeaning`) | `vietnameseMeaning` |
| `guess_meaning` | `Đoán từ tiếng Anh có nghĩa là "<vietnameseMeaning>":` | `null` | 4 lựa chọn (`word`) | `word` |
| `fill_blank` | `Điền từ thích hợp vào chỗ trống để hoàn thành câu:` | Câu ví dụ đã thay từ khóa bằng `____` *(fallback sang `multiple_choice` nếu không có ví dụ)* | 4 lựa chọn (`word`) | `word` |
| `en_to_vi` | `Dịch từ tiếng Anh sau sang tiếng Việt: "<word>"` | `null` | `[]` (tự luận) | `vietnameseMeaning` |
| `vi_to_en` | `Dịch nghĩa tiếng Việt sau sang tiếng Anh: "<vietnameseMeaning>"` | `null` | `[]` (tự luận) | `word` |

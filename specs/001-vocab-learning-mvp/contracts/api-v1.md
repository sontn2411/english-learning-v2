# Hợp Đồng Giao Tiếp API & SSR Routes (`/api/v1`)

**Tính năng**: `001-vocab-learning-mvp`
**Ngày**: 2026-12-11
**Phiên bản API**: `/api/v1`

## 1. Quy Ước Chung Cho REST API

- **Base Path**: `/api/v1`
- **Định dạng**: `application/json; charset=utf-8`
- **Cấu trúc phản hồi thành công**:
  ```json
  {
    "success": true,
    "data": {},
    "meta": {}
  }
  ```
- **Cấu trúc phản hồi lỗi**:
  ```json
  {
    "success": false,
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Thông báo lỗi tiếng Việt thân thiện cho người học",
      "details": []
    }
  }
  ```
- **Rate Limiting**:
  - Chung cho `/api/v1/*`: tối đa `100 requests / 15 phút / IP`.
  - Riêng cho endpoint gọi AI (`/api/v1/dictionary/lookup`, `/api/v1/quizzes/generate`): tối đa `20 requests / 15 phút / IP`.

## 2. Danh Sách Endpoint REST `/api/v1`

### 2.1. Từ điển (`dictionary`)
- **`POST /api/v1/dictionary/lookup`** *(Rate-limited AI endpoint)*
  - **Request Body** (Zod): `{ "word": "breakfast" }` (chuỗi 1–60 ký tự chữ cái tiếng Anh, dấu gạch ngang hoặc khoảng trắng).
  - **Hành vi**: Kiểm tra cache trong `dictionary_entries` theo `normalizedWord`. Nếu chưa có, gọi `AiProvider.lookupWord()`, validate kết quả bằng Zod, lưu vào `dictionary_entries`, `dictionary_examples`, `dictionary_collocations`, rồi trả về.
  - **Response `200`**: Trả về `entry` gồm `id`, `word`, `ipa`, `partOfSpeech`, `cefrLevel`, `vietnameseMeaning`, `simpleDefinitionEn`, `synonyms`, `antonyms`, `examples[]`, `collocations[]`, `isSaved`, `source` (`"cache" | "ai"`).
  - **Lỗi**: `400` (từ không hợp lệ), `429` (vượt giới hạn), `502` (AI trả về dữ liệu không đạt chuẩn hoặc timeout).

### 2.2. Quản lý từ vựng cá nhân & Chủ đề (`vocabulary`)
- **`GET /api/v1/topics`**: Lấy danh sách chủ đề kèm số lượng từ.
- **`POST /api/v1/topics`**: Tạo chủ đề mới `{ "name": "...", "description": "..." }`.
- **`GET /api/v1/vocabularies`**
  - **Query Params** (Zod): `q` (từ khóa), `topicId` (number), `status` (`new | learning | mastered`), `cefrLevel` (`A1 | A2 | B1...`), `page` (default `1`), `limit` (default `20`, max `100`).
  - **Response `200`**: `{ items: [...], pagination: { page, limit, total, totalPages } }`.
- **`POST /api/v1/vocabularies`**
  - **Request Body** (Zod): `{ "dictionaryEntryId": 1, "topicId": 2, "personalNote": "..." }` (hoặc cho phép truyền dữ liệu từ vựng tự nhập nếu chưa qua tra cứu).
  - **Hành vi**: Kiểm tra trùng lặp theo `dictionaryEntryId` (`409 Conflict` nếu đã lưu). Cập nhật `daily_learning_stats.wordsSavedCount`.
- **`PATCH /api/v1/vocabularies/:id`**
  - **Request Body** (Zod): `{ "topicId"?: number | null, "personalNote"?: string, "memorizationStatus"?: "new" | "learning" | "mastered" }`.
- **`DELETE /api/v1/vocabularies/:id`**: Xóa từ khỏi kho cá nhân (`200`).

### 2.3. Luyện tập từ vựng (`quiz`)
- **`POST /api/v1/quizzes/generate`** *(Rate-limited AI endpoint)*
  - **Request Body** (Zod): `{ "questionType": "multiple_choice | fill_blank | guess_meaning | en_to_vi | vi_to_en | mixed", "topicId"?: number, "questionCount"?: number (3..10, default 5) }`.
  - **Hành vi**: Lấy các từ phù hợp từ `user_vocabularies` (kiểm tra đủ số lượng tối thiểu; nếu thiếu trả `400` kèm thông báo tiếng Việt). Gọi `AiProvider.generateQuizQuestions()`, validate Zod, lưu `quizzes`, `quiz_questions`, `quiz_options`, tạo `quiz_attempts` ban đầu và trả về bộ câu hỏi (ẩn `correctAnswer` và `isCorrect` khi gửi xuống client).
- **`POST /api/v1/quizzes/attempts/:attemptId/answer`**
  - **Request Body** (Zod): `{ "questionId": number, "userAnswer": string }`.
  - **Hành vi**: Chấm điểm đối chiếu với `correctAnswer` (nếu là câu dịch tự luận có thể chuẩn hóa hoặc gọi `AiProvider.evaluateAndExplain()` khi cần giải thích chi tiết), lưu `quiz_attempt_answers`, trả về `{ isCorrect, correctAnswer, explanationVi }`.
- **`POST /api/v1/quizzes/attempts/:attemptId/complete`**: Tổng kết điểm, cập nhật `completedAt` và `daily_learning_stats`.

### 2.4. Ôn tập từ vựng (`review`)
- **`GET /api/v1/review/queue`**
  - **Query Params**: `limit` (default `10`, max `50`).
  - **Response `200`**: Danh sách từ đến hạn (`nextReviewAt <= now`), sắp xếp ưu tiên `wrongCount DESC, masteryLevel ASC, nextReviewAt ASC`.
- **`POST /api/v1/review/submit`**
  - **Request Body** (Zod): `{ "userVocabularyId": number, "isCorrect": boolean }`.
  - **Hành vi**: Chạy thuật toán xác định trong `review.service.js` để tính `newMasteryLevel`, `memorizationStatus`, `nextReviewAt`; ghi `review_logs` và cập nhật `daily_learning_stats`.

### 2.5. Dashboard (`dashboard`)
- **`GET /api/v1/dashboard/summary`**
  - **Response `200`**: `{ totalSavedWords, totalMasteredWords, dueReviewCount, recentHistory: [...], dailyProgress: [...] }`.

## 3. Các Tuyến Trang SSR Nunjucks (Web Pages)

| Route | View Nunjucks | Mục đích |
| :--- | :--- | :--- |
| `GET /` | `views/pages/dashboard.njk` | Trang tổng quan (Dashboard) hiển thị thống kê và lối tắt ôn tập |
| `GET /dictionary` | `views/pages/dictionary.njk` | Trang tra cứu từ điển AI và lưu từ vào kho cá nhân |
| `GET /vocabulary` | `views/pages/vocabulary.njk` | Trang danh sách từ vựng cá nhân, tìm kiếm, lọc, ghi chú |
| `GET /practice` | `views/pages/practice.njk` | Trang tạo và làm bài luyện tập 5 dạng câu hỏi |
| `GET /review` | `views/pages/review.njk` | Trang ôn tập theo lịch thông minh |

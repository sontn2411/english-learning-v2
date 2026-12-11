# Research & Technical Decisions: Feature 002

## 1. Cách phân tách logic sinh đề Hệ thống vs AI

- **Quyết định**: Đặt hàm thuần (`buildSystemQuizQuestions`) ngay trong `src/modules/quiz/quiz.service.js` (hoặc helper cùng module), tách biệt hoàn toàn với `this.aiProvider.generateQuizQuestions(...)`.
- **Lý do**:
  - Đảm bảo chế độ `system` không bao giờ gọi mạng hay phụ thuộc AI key.
  - Dễ viết Unit Test kiểm chứng từng dạng bài tập (`multiple_choice`, `fill_blank`, `guess_meaning`, `en_to_vi`, `vi_to_en`, `mixed`) và trường hợp fallback.

## 2. Nguồn đáp án nhiễu (Distractors) khi bộ lọc hẹp

- **Vấn đề**: Khi người học lọc theo `topicId + status + level`, có thể chỉ có đúng 3 từ khớp điều kiện (đạt `MIN_VOCAB_FOR_QUIZ = 3`), trong khi câu trắc nghiệm cần 4 lựa chọn (`1 đúng + 3 nhiễu`).
- **Quyết định**: `QuizRepository.getVocabulariesForQuiz` truy vấn danh sách từ khớp bộ lọc; nếu tổng số từ khớp `< 4`, repository lấy bổ sung thêm các từ khác trong `userVocabularies` làm `distractorPool` riêng cho việc ghép đáp án nhiễu (không đưa vào danh sách từ cần hỏi).
- **Lý do**: Vừa tôn trọng đúng bộ lọc người dùng chọn cho câu hỏi, vừa đảm bảo câu trắc nghiệm luôn đủ lựa chọn hợp lệ.

## 3. Xử lý `fill_blank` ở chế độ Hệ thống

- **Quyết định**:
  - Truy vấn kèm `dictionaryExamples` (`sentenceEn`, `translationVi`) cho mỗi từ được chọn.
  - Tìm câu ví dụ chứa từ vựng (khớp word boundary không phân biệt hoa thường, hỗ trợ biến thể đơn giản hoặc khớp chính xác từ). Thay thế từ khóa bằng `____`.
  - Nếu không tìm thấy câu ví dụ phù hợp, tự động chuyển câu hỏi của từ đó sang `multiple_choice` kèm giải thích tiếng Việt chuẩn (`"<word> (<partOfSpeech>): <vietnameseMeaning>"`).
- **Lý do**: Khớp 100% với quyết định tại `/speckit-clarify` (không bỏ từ, không sinh câu bị lỗi).

## 4. Xử lý lỗi AI ở tab AI tạo

- **Quyết định**: Trong `GeminiProvider` / `QuizService`, khi `mode === 'ai'`, nếu thiếu API key hoặc gọi AI thất bại, ném `AiServiceError` / `QuizError` để `QuizController.generate` redirect về `/practice?tab=ai&error=...` và hiển thị qua hệ thống **Toast** ở `base.njk`.
- **Lưu ý**: Cần kiểm tra xem `GeminiProvider.generateQuizQuestions` hiện tại có đang tự fallback sang mock/local hay ném `AiServiceError` khi chưa cấu hình key để đảm bảo đúng hành vi "không âm thầm fallback sang tạo ngẫu nhiên" ở tab AI.

## 5. Lưu trữ & tương thích ngược DB (`generation_mode`)

- **Quyết định**: Thêm cột `generationMode: text('generation_mode').notNull().default('system')` vào `quizzes` trong `src/db/schema/quiz.schema.js` (và đảm bảo migration/SQLite startup tự thêm cột nếu DB cũ chưa có).
- **Lý do**: Dễ dàng hiển thị nhãn `Hệ thống` / `AI` trong Lịch sử luyện tập và card thông tin bài làm mà không làm hỏng dữ liệu quiz đã tạo trước đó.

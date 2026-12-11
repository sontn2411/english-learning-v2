# Nghiên Cứu Kỹ Thuật & Quyết Định Kiến Trúc

**Tính năng**: `001-vocab-learning-mvp`
**Ngày**: 2026-12-11
**Ngôn ngữ tài liệu**: Tiếng Việt (tên file, identifier và endpoint dùng tiếng Anh)

## 1. Hệ Thống Module & Kiến Trúc Modular Monolith

- **Quyết định**: Sử dụng **ES Modules (`"type": "module"`)** trên Node.js v24.x kết hợp **Modular Monolith** phân chia theo 5 domain nghiệp vụ (`dictionary`, `vocabulary`, `quiz`, `review`, `dashboard`) và lớp hạ tầng dùng chung (`ai`, `db`, `config`, `middleware`, `views`). Mỗi module tuân thủ luồng một chiều `Router -> Controller -> Service -> Repository -> Drizzle/Turso`.
- **Lý do**: Phù hợp với Nguyên tắc I (đơn giản, dễ bảo trì) và Nguyên tắc II (tách biệt nghiệp vụ, dữ liệu, AI) trong Hiến pháp dự án, đồng thời đáp ứng yêu cầu chuyển sang ES Modules và REST API `/api/v1`.
- **Phương án thay thế đã cân nhắc**: Microservices (loại bỏ vì quá phức tạp cho MVP cá nhân, vi phạm YAGNI); Layered Monolith phẳng không chia module (loại bỏ vì khó mở rộng khi số lượng bảng và route tăng).

## 2. Tích Hợp Google Gemini API (`@google/genai`) & AI Provider Layer

- **Quyết định**: Đóng gói `@google/genai` sau một lớp trừu tượng `AiProvider` (`src/modules/ai/ai.provider.js` và `gemini.provider.js`). Business Service (`dictionary.service.js`, `quiz.service.js`) chỉ gọi interface của `AiProvider`, không import trực tiếp `@google/genai`.
- **Structured Output & Validation**:
  - Sử dụng `responseMimeType: "application/json"` và `responseSchema` của `@google/genai` để ép Gemini trả về JSON đúng cấu trúc cho 3 tác vụ: sinh dữ liệu từ vựng, sinh bộ câu hỏi Quiz, và sinh giải thích đáp án.
  - Mọi payload từ Gemini đều được parse và kiểm tra lại bằng **Zod** (`dictionaryEntryAiSchema`, `quizQuestionsAiSchema`, `answerExplanationAiSchema`) trước khi trả về Service hoặc lưu xuống DB (Nguyên tắc III).
- **Timeout, Retry & Error Handling**:
  - Áp dụng `AbortController` / timeout (mặc định 15.000 ms, cấu hình qua `AI_TIMEOUT_MS`).
  - Retry tối đa 2 lần với exponential backoff (1s -> 2s) chỉ cho lỗi tạm thời (timeout, HTTP 429, 5xx); không retry với lỗi validation hoặc 4xx do prompt/key.
  - Chuẩn hóa lỗi thành `AiServiceError` để Controller trả thông báo tiếng Việt thân thiện cho người học.
- **Chiến lược Cache**:
  - Cache bền vững mức Database: Bảng `dictionary_entries` lưu kết quả tra cứu chuẩn hóa theo `normalized_word` (`UNIQUE`). Khi người học tra cứu từ đã có trong `dictionary_entries`, hệ thống trả về ngay từ Turso mà không gọi Gemini.
  - Bổ sung bảng/cơ chế cache hoặc tái sử dụng ngân hàng câu hỏi (`quiz_questions`) cho các từ đã tạo câu hỏi trước đó để giảm số lần gọi Gemini lặp lại.
- **Lý do**: Tách biệt hoàn toàn Business Logic khỏi SDK bên thứ ba, kiểm soát chi phí/quota Gemini và đảm bảo 100% dữ liệu AI đạt chuẩn trước khi lưu.

## 3. Cơ Sở Dữ Liệu Turso (libSQL) & Drizzle ORM

- **Quyết định**: Sử dụng `@libsql/client` kết nối **Turso** (remote `libsql://...` + `TURSO_AUTH_TOKEN` ở production/staging, và `file:./data/local.db` ở local development/test) thông qua **Drizzle ORM** (`drizzle-orm/libsql`) và `drizzle-kit` để quản lý migration.
- **Lý do**: Turso tương thích hoàn toàn với SQLite cục bộ giúp chạy test và phát triển local nhanh chóng không cần internet cho DB, trong khi Drizzle ORM cung cấp schema type-safe, query tối ưu và migration SQL rõ ràng.
- **Phương án thay thế đã cân nhắc**: SQLite thuần bằng `better-sqlite3` (loại bỏ vì không đáp ứng yêu cầu Turso cloud sync); Prisma (loại bỏ vì nặng hơn Drizzle và cấu hình phức tạp hơn với libSQL).

## 4. Thuật Toán Lên Lịch Ôn Tập Xác Định (Deterministic Spaced Repetition)

- **Quyết định**: Lịch ôn tập được tính hoàn toàn bằng thuật toán xác định trong `review.service.js` (dựa trên mô hình Leitner / SM-2 rút gọn), **không dùng AI để quyết định lịch ôn**.
  - Các mức độ ghi nhớ (`masteryLevel` từ `0` đến `5`) tương ứng với khoảng giãn cách: `0` (ngay lập tức / 0 ngày), `1` (1 ngày), `2` (3 ngày), `3` (7 ngày), `4` (14 ngày), `5` (30 ngày).
  - Trả lời đúng: tăng `masteryLevel` (tối đa 5), tăng `correctCount`, cập nhật `nextReviewAt`.
  - Trả lời sai: giảm `masteryLevel` (tối thiểu 0), tăng `wrongCount`, đặt `nextReviewAt = now` (hoặc +12 giờ) để ưu tiên xuất hiện lại sớm.
  - Truy vấn hàng đợi ôn tập sắp xếp theo: `wrongCount DESC, masteryLevel ASC, nextReviewAt ASC` để đảm bảo từ hay sai luôn được ưu tiên.
- **Lý do**: Đảm bảo tính nhất quán, có thể kiểm thử đơn vị (Unit Test) chính xác 100% và không tốn chi phí AI.

## 5. Frontend: Nunjucks + Tailwind CSS + Vanilla JavaScript

- **Quyết định**: Server-Side Rendering (SSR) bằng **Nunjucks** (`.njk`) kết hợp **Tailwind CSS** (biên dịch qua Tailwind CLI thành `public/css/output.css`) và **Vanilla JavaScript** (`public/js/*.js`) gọi các endpoint REST `/api/v1/*` khi cần tương tác không tải lại trang (tra cứu từ điển, nộp câu trả lời quiz/ôn tập, lọc nhanh).
- **Lý do**: Giữ giao diện nhẹ, tốc độ tải nhanh, không cần build tool phức tạp như React/Vite, đồng thời bảo mật tuyệt đối `GEMINI_API_KEY` ở backend.

## 6. Kiểm Thử (Vitest + Supertest) & Bảo Mật / Hiệu Năng

- **Testing**: Dùng **Vitest** cho Unit Test (`review.service`, `ai` Zod validation, `dictionary.service` với mock `AiProvider`) và **Supertest** cho Integration Test các endpoint `/api/v1/*` trên file SQLite/libSQL tạm (`:memory:` hoặc file test riêng).
- **Bảo mật & Giới hạn**:
  - `zod` validate toàn bộ `req.body`, `req.query`, `req.params`.
  - `express-rate-limit` áp dụng cho `/api/v1` (mức chung 100 req/15 phút; mức riêng 20 req/15 phút cho endpoint gọi AI).
  - Backup & phục hồi: Dùng Turso CLI (`turso db shell <db> .dump`) hoặc script export SQL/JSON định kỳ kết hợp Point-in-Time Recovery của Turso.

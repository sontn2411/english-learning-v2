---
description: "Danh sách tác vụ triển khai chi tiết cho ứng dụng học từ vựng tiếng Anh cá nhân (SSR Nunjucks, không REST API)"
---

# Tasks: Ứng Dụng Học Từ Vựng Tiếng Anh Cá Nhân (MVP)

**Đầu vào**: Tài liệu thiết kế tại `specs/001-vocab-learning-mvp/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `quickstart.md`).
**Lưu ý kiến trúc**: Theo yêu cầu cập nhật, dự án **loại bỏ hoàn toàn REST API (`/api/v1`)**; toàn bộ tương tác người dùng thực hiện qua các tuyến **Express SSR Nunjucks** (`GET`/`POST` form submission + render `.njk` / redirect).
**Kiểm thử**: Bắt buộc viết và chạy kiểm thử (`Vitest` + `Supertest`) cho các nghiệp vụ quan trọng theo Nguyên tắc V của Hiến pháp.

## Định dạng Task: `- [ ] [TaskID] [P?] [Story?] Mô tả kèm đường dẫn file`

- **[P]**: Có thể chạy song song (khác file, không phụ thuộc task chưa hoàn thành).
- **[Story]**: Nhãn User Story tương ứng (`[US1]`..`[US5]`).

---

## Phase 1: Setup (Khởi Tạo Hạ Tầng Dự Án)

**Mục đích**: Chuyển đổi dự án sang ES Modules, cài đặt đầy đủ thư viện bắt buộc và cấu hình công cụ.

- [x] T001 Cập nhật `"type": "module"`, scripts (`dev`, `start`, `test`, `db:generate`, `db:migrate`, `db:seed`, `db:backup`, `css:build`) và dependencies (`express`, `nunjucks`, `@libsql/client`, `drizzle-orm`, `@google/genai`, `zod`, `express-rate-limit`, `dotenv`) cùng devDependencies (`drizzle-kit`, `vitest`, `supertest`, `tailwindcss`) trong `package.json`
- [x] T002 [P] Cập nhật biến môi trường mẫu (`PORT`, `NODE_ENV`, `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `AI_TIMEOUT_MS`) trong `.env.example` và `.env`
- [x] T003 [P] Cấu hình Drizzle Kit (`schema: "./src/db/schema/index.js"`, `out: "./drizzle/migrations"`, `dialect: "turso"`) trong `drizzle.config.js`
- [x] T004 [P] Cấu hình Vitest trong `vitest.config.js` và cấu hình Tailwind CSS trong `tailwind.config.js` cùng `public/css/input.css`

---

## Phase 2: Foundational (Hạ Tầng Cốt Lõi — Bắt Buộc Trước Mọi User Story)

**Mục đích**: Xây dựng lớp cấu hình, kết nối Turso/Drizzle, toàn bộ schema DB, AI Provider Layer, middlewares và layout Nunjucks dùng chung.

⚠️ **QUAN TRỌNG**: Không bắt đầu bất kỳ User Story nào trước khi Phase 2 hoàn tất.

- [x] T005 Tạo module nạp và kiểm tra biến môi trường bằng Zod trong `src/config/env.js`
- [x] T006 Tạo kết nối Turso (`@libsql/client`) và Drizzle ORM instance trong `src/db/client.js`
- [x] T007 [P] Định nghĩa schema bảng từ điển (`dictionary_entries.normalized_word`, `dictionary_entries.cefr_level`, `dictionary_entries.synonyms_json`, `dictionary_entries.antonyms_json`, `dictionary_examples.dictionary_entry_id`, `dictionary_collocations.dictionary_entry_id` theo `data-model.md`) trong `src/db/schema/dictionary.schema.js`
- [x] T008 [P] Định nghĩa schema bảng chủ đề và từ vựng cá nhân (`topics.name`, `topics.slug`, `user_vocabularies.dictionary_entry_id`, `user_vocabularies.topic_id`, `user_vocabularies.memorization_status`, `user_vocabularies.mastery_level` theo `data-model.md`) trong `src/db/schema/vocabulary.schema.js`
- [x] T009 [P] Định nghĩa schema bảng ôn tập (`review_logs.user_vocabulary_id`, `review_logs.is_correct` theo `data-model.md`) trong `src/db/schema/review.schema.js`
- [x] T010 [P] Định nghĩa schema bảng luyện tập (`quizzes.question_type`, `quiz_questions.quiz_id`, `quiz_questions.user_vocabulary_id`, `quiz_options.question_id`, `quiz_options.is_correct`, `quiz_attempts.quiz_id`, `quiz_attempt_answers.attempt_id`, `quiz_attempt_answers.question_id`, `quiz_attempt_answers.is_correct` theo `data-model.md`) trong `src/db/schema/quiz.schema.js`
- [x] T011 [P] Định nghĩa schema bảng thống kê (`daily_learning_stats.stat_date` theo `data-model.md`) trong `src/db/schema/stats.schema.js`
- [x] T012 Gom xuất toàn bộ schema trong `src/db/schema/index.js`, tạo script migration trong `src/db/migrate.js` và seed chủ đề mặc định trong `src/db/seed.js`
- [x] T013 [P] Tạo AI Provider interface (`AiProvider`) trong `src/modules/ai/ai.provider.js` và Zod schemas kiểm tra kết quả AI (`dictionaryEntryAiSchema`, `quizQuestionsAiSchema`, `answerExplanationAiSchema`) trong `src/modules/ai/ai.schemas.js`
- [x] T014 Tạo `GeminiProvider` sử dụng `@google/genai` với Structured Output, timeout (`AI_TIMEOUT_MS`), retry (exponential backoff) và `AiServiceError` trong `src/modules/ai/gemini.provider.js`
- [x] T015 [P] Tạo middleware validate form/query bằng Zod trong `src/middleware/validate.middleware.js`, rate limiter cho web routes AI trong `src/middleware/rateLimit.middleware.js` và error handler SSR (404/500) trong `src/middleware/error.middleware.js`
- [x] T016 [P] Cập nhật layout Nunjucks tiếng Việt với Tailwind CSS trong `src/views/layouts/base.njk`, `src/views/partials/header.njk`, `src/views/partials/footer.njk` và `src/views/pages/error.njk`
- [x] T017 Cấu hình Express SSR (ES Modules, Nunjucks, static `public/`, middlewares, gắn `web.routes.js` — không có `/api/v1`) trong `src/app.js` và `src/server.js`

**Checkpoint**: Hạ tầng DB, AI Provider Layer, bảo mật và giao diện khung SSR đã sẵn sàng.

---

## Phase 3: User Story 1 - Tra Cứu Từ Điển Tiếng Anh Bằng AI (Priority: P1) 🎯 MVP

**Mục tiêu**: Người học nhập từ tiếng Anh trên trang `/dictionary`, hệ thống kiểm tra cache DB trước, nếu chưa có thì gọi Gemini qua `AiProvider`, validate bằng Zod, lưu vào bảng từ điển và hiển thị đủ 9 thông tin bằng tiếng Việt mức A1–A2.

**Kiểm thử độc lập**: Truy cập `/dictionary`, tra cứu từ `breakfast`, xác nhận hiển thị đủ 9 thông tin; tra cứu lại lần 2 trả về từ cache DB không gọi Gemini.

### Tests cho User Story 1

- [x] T018 [P] [US1] Viết Unit Test kiểm tra Zod schema từ điển (`dictionaryEntryAiSchema`) với dữ liệu hợp lệ và thiếu trường bắt buộc trong `tests/unit/ai.schemas.test.js`
- [x] T019 [P] [US1] Viết Unit Test cho `dictionary.service.js` (trả về cache khi đã có, gọi `AiProvider` khi chưa có, chuẩn hóa `normalizedWord`, xử lý lỗi AI) trong `tests/unit/dictionary.service.test.js`
- [x] T020 [P] [US1] Viết Integration Test Supertest cho `GET /dictionary` và `POST /dictionary/lookup` trong `tests/integration/dictionary.routes.test.js`

### Implementation cho User Story 1

- [x] T021 [US1] Cài đặt `dictionary.repository.js` truy vấn và lưu `dictionary_entries`, `dictionary_examples`, `dictionary_collocations` theo `dictionary_entries.normalized_word` (`data-model.md`) trong `src/modules/dictionary/dictionary.repository.js`
- [x] T022 [US1] Cài đặt `dictionary.service.js` chuẩn hóa từ khóa, kiểm tra cache DB, gọi `AiProvider.lookupWord()` và kiểm tra trạng thái đã lưu trong `user_vocabularies` trong `src/modules/dictionary/dictionary.service.js`
- [x] T023 [US1] Cài đặt `dictionary.controller.js` và `dictionary.routes.js` (`GET /dictionary`, `POST /dictionary/lookup` áp dụng rate limit + Zod input validation) trong `src/modules/dictionary/dictionary.controller.js` và `src/modules/dictionary/dictionary.routes.js`
- [x] T024 [US1] Tạo giao diện tra cứu từ điển hiển thị đủ 9 nhóm thông tin và nút lưu từ (form POST) trong `src/views/pages/dictionary.njk`

**Checkpoint**: User Story 1 hoạt động độc lập, tra cứu và cache từ điển hoàn chỉnh.

---

## Phase 4: User Story 2 - Quản Lý Từ Vựng Cá Nhân (Priority: P2)

**Mục tiêu**: Người học lưu từ vào kho cá nhân (chống trùng lặp), xem danh sách tại `/vocabulary`, tìm kiếm theo từ khóa, lọc theo chủ đề/CEFR/trạng thái ghi nhớ, thêm ghi chú cá nhân và cập nhật trạng thái (`Mới lưu`, `Đang học`, `Đã thuộc`).

**Kiểm thử độc lập**: Lưu một từ từ trang `/dictionary`, mở `/vocabulary`, gán chủ đề, sửa ghi chú, đổi trạng thái và lọc lại đúng từ đó.

### Tests cho User Story 2

- [x] T025 [P] [US2] Viết Unit Test cho `vocabulary.service.js` (ngăn lưu trùng `user_vocabularies.dictionary_entry_id`, lọc từ, cập nhật trạng thái và ghi nhận `daily_learning_stats`) trong `tests/unit/vocabulary.service.test.js`
- [x] T026 [P] [US2] Viết Integration Test Supertest cho `GET /vocabulary`, `POST /vocabulary/save`, `POST /vocabulary/:id/update`, `POST /vocabulary/:id/delete`, `POST /topics` trong `tests/integration/vocabulary.routes.test.js`

### Implementation cho User Story 2

- [x] T027 [US2] Cài đặt `vocabulary.repository.js` xử lý `topics` (`topics.name`, `topics.slug`) và `user_vocabularies` (`user_vocabularies.dictionary_entry_id`, `user_vocabularies.topic_id`, `user_vocabularies.memorization_status` theo `data-model.md`) kèm tìm kiếm, lọc và phân trang trong `src/modules/vocabulary/vocabulary.repository.js`
- [x] T028 [US2] Cài đặt `vocabulary.service.js` (chống trùng lặp, cập nhật `daily_learning_stats.words_saved_count` theo `data-model.md`) trong `src/modules/vocabulary/vocabulary.service.js`
- [x] T029 [US2] Cài đặt `vocabulary.controller.js` và `vocabulary.routes.js` cho các form SSR (`GET /vocabulary`, `POST /vocabulary/save`, `POST /vocabulary/:id/update`, `POST /vocabulary/:id/delete`, `POST /topics`) trong `src/modules/vocabulary/vocabulary.controller.js` và `src/modules/vocabulary/vocabulary.routes.js`
- [x] T030 [US2] Tạo giao diện quản lý từ vựng cá nhân (thanh tìm kiếm, bộ lọc, form tạo chủ đề, chỉnh sửa ghi chú và trạng thái) trong `src/views/pages/vocabulary.njk`

**Checkpoint**: User Stories 1 và 2 hoạt động trơn tru cùng nhau.

---

## Phase 5: User Story 3 - Luyện Tập Từ Vựng Đa Dạng (Priority: P3)

**Mục tiêu**: Người học truy cập `/practice`, tạo bài luyện tập từ kho từ cá nhân theo 5 hình thức (trắc nghiệm, điền từ vào chỗ trống, đoán nghĩa từ, dịch Anh–Việt, dịch Việt–Anh), nộp bài qua form SSR và xem ngay đáp án đúng kèm giải thích bằng tiếng Việt.

**Kiểm thử độc lập**: Tạo một bài luyện tập từ các từ đã lưu, trả lời câu hỏi trên `/practice` và xác nhận hiển thị đáp án + giải thích tiếng Việt ngay sau khi nộp.

### Tests cho User Story 3

- [x] T031 [P] [US3] Viết Unit Test cho `quiz.service.js` (kiểm tra số từ tối thiểu, validate `quizQuestionsAiSchema`, chấm điểm và cập nhật `daily_learning_stats`) trong `tests/unit/quiz.service.test.js`
- [x] T032 [P] [US3] Viết Integration Test Supertest cho `GET /practice`, `POST /practice/generate`, `GET /practice/attempts/:attemptId`, `POST /practice/attempts/:attemptId/answer` trong `tests/integration/practice.routes.test.js`

### Implementation cho User Story 3

- [x] T033 [US3] Cài đặt `quiz.repository.js` lưu và truy vấn `quizzes` (`quizzes.question_type`), `quiz_questions` (`quiz_questions.quiz_id`, `quiz_questions.user_vocabulary_id`), `quiz_options` (`quiz_options.question_id`, `quiz_options.is_correct`), `quiz_attempts` (`quiz_attempts.quiz_id`) và `quiz_attempt_answers` (`quiz_attempt_answers.attempt_id`, `quiz_attempt_answers.question_id`, `quiz_attempt_answers.is_correct` theo `data-model.md`) trong `src/modules/quiz/quiz.repository.js`
- [x] T034 [US3] Cài đặt `quiz.service.js` gọi `AiProvider.generateQuizQuestions()`, validate Zod, chấm điểm câu trả lời, hiển thị giải thích tiếng Việt và cập nhật thống kê trong `src/modules/quiz/quiz.service.js`
- [x] T035 [US3] Cài đặt `quiz.controller.js` và `quiz.routes.js` (`GET /practice`, `POST /practice/generate`, `GET /practice/attempts/:attemptId`, `POST /practice/attempts/:attemptId/answer`) trong `src/modules/quiz/quiz.controller.js` và `src/modules/quiz/quiz.routes.js`
- [x] T036 [US3] Tạo giao diện luyện tập (chọn dạng bài, làm từng câu hỏi, xem đáp án và giải thích tiếng Việt) trong `src/views/pages/practice.njk` và `public/js/practice.js`

**Checkpoint**: User Story 3 hoàn chỉnh và kiểm thử độc lập thành công.

---

## Phase 6: User Story 4 - Ôn Tập Từ Vựng Theo Lịch Thông Minh (Priority: P4)

**Mục tiêu**: Hệ thống tự động lên lịch ôn tập bằng thuật toán xác định (không dùng AI) trong `review.service.js`, ưu tiên từ thường trả lời sai lên trước tại `/review`, ghi nhận `review_logs` và cập nhật `mastery_level` / `next_review_at`.

**Kiểm thử độc lập**: Mở `/review`, trả lời sai một từ và đúng một từ, xác nhận từ sai bị hạ/giữ `mastery_level` và lên lịch ôn sớm hơn, đồng thời xuất hiện ưu tiên hơn.

### Tests cho User Story 4

- [x] T037 [P] [US4] Viết Unit Test chuyên sâu cho thuật toán lên lịch xác định (`masteryLevel` 0–5, giãn cách ngày, ưu tiên từ sai) trong `tests/unit/review.service.test.js`
- [x] T038 [P] [US4] Viết Integration Test Supertest cho `GET /review` và `POST /review/submit` trong `tests/integration/review.routes.test.js`

### Implementation cho User Story 4

- [x] T039 [US4] Cài đặt `review.repository.js` truy vấn hàng đợi theo index (`next_review_at <= now`, sắp xếp `wrong_count DESC, mastery_level ASC, next_review_at ASC`) và ghi `review_logs` (`review_logs.user_vocabulary_id`, `review_logs.is_correct` theo `data-model.md`) trong `src/modules/review/review.repository.js`
- [x] T040 [US4] Cài đặt `review.service.js` tính toán `mastery_level`, `memorization_status`, `next_review_at` và cập nhật `daily_learning_stats` trong `src/modules/review/review.service.js`
- [x] T041 [US4] Cài đặt `review.controller.js` và `review.routes.js` (`GET /review`, `POST /review/submit`) trong `src/modules/review/review.controller.js` và `src/modules/review/review.routes.js`
- [x] T042 [US4] Tạo giao diện phiên ôn tập flashcard/trả lời nhanh bằng tiếng Việt trong `src/views/pages/review.njk`

**Checkpoint**: User Story 4 hoạt động chính xác với thuật toán ôn tập xác định.

---

## Phase 7: User Story 5 - Dashboard Tổng Quan Tiến Độ Học Tập (Priority: P5)

**Mục tiêu**: Trang chủ `/` hiển thị tổng số từ đã lưu, tổng số từ đã học (`mastered`), số từ cần ôn tập hôm nay, lịch sử học tập gần đây và tiến độ theo ngày từ `daily_learning_stats`.

**Kiểm thử độc lập**: Mở `/`, xác nhận các chỉ số khớp 100% với dữ liệu sau khi lưu từ, luyện tập và ôn tập.

### Tests cho User Story 5

- [x] T043 [P] [US5] Viết Integration Test Supertest kiểm tra độ chính xác các chỉ số trên `GET /` trong `tests/integration/dashboard.routes.test.js`

### Implementation cho User Story 5

- [x] T044 [US5] Cài đặt `dashboard.repository.js` tổng hợp số liệu từ `user_vocabularies`, `review_logs` và `daily_learning_stats` (`daily_learning_stats.stat_date` theo `data-model.md`) trong `src/modules/dashboard/dashboard.repository.js`
- [x] T045 [US5] Cài đặt `dashboard.service.js`, `dashboard.controller.js` và `dashboard.routes.js` (`GET /`) trong `src/modules/dashboard/`
- [x] T046 [US5] Tạo giao diện Dashboard tiếng Việt thân thiện (kèm trạng thái trống cho người mới) trong `src/views/pages/dashboard.njk`

**Checkpoint**: Toàn bộ 5 User Stories của MVP hoàn tất.

---

## Phase 8: Polish & Cross-Cutting Concerns (Hoàn Thiện & Bảo Mật)

**Mục đích**: Củng cố bảo mật, backup dữ liệu, tối ưu giao diện và kiểm chứng toàn bộ quy trình.

- [x] T047 [P] Tạo script backup & hướng dẫn phục hồi dữ liệu Turso/libSQL trong `scripts/backup-db.ps1`
- [x] T048 [P] Đăng ký đầy đủ web routes (`dictionary`, `vocabulary`, `practice`, `review`, `dashboard`) trong `src/routes/web.routes.js` và rà soát loại bỏ mọi mã dư thừa
- [x] T049 Kiểm tra bảo mật (xác nhận không có `GEMINI_API_KEY` hay `TURSO_AUTH_TOKEN` trong `src/views/` và `public/`, kiểm tra `autoescape: true` của Nunjucks và rate limit)
- [x] T050 Chạy `npm run css:build` và `npm test` (toàn bộ Vitest + Supertest) xác nhận đạt 100%, sau đó kiểm chứng thủ công theo `specs/001-vocab-learning-mvp/quickstart.md`

---

## Phụ Thuộc & Thứ Tự Thực Hiện

```text
Phase 1 (Setup)
   └──► Phase 2 (Foundational: Config, DB Schema, AI Provider, Middlewares, Layout)
           ├──► Phase 3: US1 - Từ điển AI (P1 - MVP)
           │       └──► Phase 4: US2 - Quản lý từ vựng (P2)
           │               ├──► Phase 5: US3 - Luyện tập (P3)
           │               └──► Phase 6: US4 - Ôn tập theo lịch (P4)
           │                       └──► Phase 7: US5 - Dashboard (P5)
           └──────────────────────────────────────────────────► Phase 8: Polish
```

### Ví Dụ Chạy Song Song (Parallel Execution)
- **Trong Phase 2**: `T007`, `T008`, `T009`, `T010`, `T011` (các file schema Drizzle) và `T013`, `T015`, `T016` có thể thực hiện song song.
- **Trong Phase 3 (US1)**: `T018`, `T019`, `T020` (bộ test cho US1) viết song song trước khi cài đặt `T021`–`T024`.

## Chiến Lược Triển Khai Đề Xuất

1. **MVP First**: Hoàn thành Phase 1 → Phase 2 → Phase 3 (`US1`) để có ngay tính năng tra cứu từ điển AI hoạt động ổn định, có cache và test.
2. **Incremental Delivery**: Bổ sung lần lượt `US2` (lưu & quản lý từ) → `US3` (luyện tập) → `US4` (ôn tập theo lịch) → `US5` (Dashboard) → Phase 8 (Polish & Security).

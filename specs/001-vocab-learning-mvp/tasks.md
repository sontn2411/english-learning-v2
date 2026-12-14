---
description: "Danh sách tác vụ triển khai chi tiết cho ứng dụng desktop Tauri v2 + Rust Backend"
---

# Tasks: Ứng Dụng Học Từ Vựng Tiếng Anh Cá Nhân Desktop (MVP)

**Input**: Tài liệu thiết kế tại `specs/001-vocab-learning-mvp/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/tauri-ipc-v1.md`, `quickstart.md`).

**Prerequisites**: `plan.md` (Tauri v2 + Rust + SQLite + Web UI), `spec.md` (5 User Stories), `data-model.md`, `contracts/tauri-ipc-v1.md`.

**Tests**: Theo Nguyên tắc V của Hiến pháp (`v2.0.1`), bắt buộc viết và chạy kiểm thử tự động (`cargo test`) cho các nghiệp vụ cốt lõi (validate dữ liệu AI, quản lý từ vựng, sinh đề hệ thống & fallback, thuật toán ôn tập và thống kê Dashboard).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Có thể chạy song song (khác file, không phụ thuộc task chưa hoàn thành).
- **[Story]**: Nhãn User Story tương ứng (`[US1]`–`[US5]`). Không gắn nhãn ở Phase Setup, Foundational và Polish.

---

## Phase 1: Setup (Khởi Tạo Dự Án Tauri v2 + Rust)

**Purpose**: Khởi tạo khung ứng dụng desktop Tauri v2 với Rust Backend (`src-tauri/`) và Web UI TypeScript + Vite (`src/`).

- [X] T001 Khởi tạo cấu trúc dự án Tauri v2 gồm `package.json`, `vite.config.ts`, `tsconfig.json` ở thư mục gốc và `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json` với dependencies (`tauri`, `rusqlite` feature `bundled`, `reqwest`, `tokio`, `serde`, `serde_json`, `dotenvy`, `rand`, `chrono`)
- [X] T002 [P] Tạo tệp cấu hình biến môi trường mẫu `.env.example` (`AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`) và cấu hình `.gitignore` loại trừ `.env`, `target/`, `node_modules/`, `*.db`
- [X] T003 [P] Cấu hình kiểm tra tĩnh và format cho Rust (`rustfmt.toml`, `clippy`) và TypeScript (`tsconfig.json` strict mode)
- [X] T004 [P] Tổ chức bộ tài nguyên ảnh từ `assets/*.webp` vào thư mục tĩnh phục vụ Web UI trong `public/assets/`

---

## Phase 2: Foundational (Hạ Tầng Cốt Lõi — Bắt Buộc Trước Mọi User Story)

**Purpose**: Xây dựng lớp lỗi chuẩn hóa, khởi tạo SQLite schema (`data-model.md`), AI Service Layer + cấu hình khóa an toàn và khung Web UI dùng chung.

⚠️ **CRITICAL**: Không bắt đầu bất kỳ User Story nào trước khi Phase 2 hoàn tất.

- [X] T005 Tạo kiểu lỗi chuẩn hóa `AppError` (`INSUFFICIENT_VOCABULARY`, `AI_NOT_CONFIGURED`, `AI_REQUEST_FAILED`, `INVALID_INPUT`, `DUPLICATE_WORD`, `NOT_FOUND`) serialize thành `{ code, messageVi }` trong `src-tauri/src/error.rs`
- [X] T006 Tạo module khởi tạo SQLite, migration schema cho 6 bảng (`topics` với `topics.name`, `vocabularies` với `vocabularies.word`, `vocabularies.level`, `vocabularies.status`, `practice_quizzes` với `practice_quizzes.generation_mode`, `practice_questions`, `study_sessions` với `study_sessions.session_type`, `learning_history` với `learning_history.activity_date` theo `data-model.md`) và seed chủ đề mặc định trong `src-tauri/src/repositories/db.rs`
- [X] T007 [P] Định nghĩa các struct model & DTO (`serde::Serialize`/`Deserialize`) cho từ điển, từ vựng, bài luyện tập và Dashboard trong `src-tauri/src/models/vocabulary.rs`, `src-tauri/src/models/practice.rs`, `src-tauri/src/models/dashboard.rs` và `src-tauri/src/models/mod.rs`
- [X] T008 [P] Xây dựng `AiService` (đọc khóa từ `.env`/`app_config_dir()`, gọi HTTP API qua `reqwest`, timeout & parse JSON) cùng hàm kiểm tra hợp lệ `validate_dictionary_entry` và `validate_practice_questions` trong `src-tauri/src/services/ai_service.rs`
- [X] T009 Implement Tauri IPC commands cấu hình AI cục bộ (`get_ai_config_status`, `save_ai_config` theo `contracts/tauri-ipc-v1.md`, tuyệt đối không trả `apiKey` ra UI) trong `src-tauri/src/commands/settings.rs`
- [X] T010 [P] Tạo khung Web UI tiếng Việt (`index.html`, thanh điều hướng 5 màn hình + Cài đặt, hệ thống CSS theo phong cách `demo/`) trong `src/index.html`, `src/main.ts` và `src/styles/main.css`
- [X] T011 [P] Tạo wrapper gọi Tauri IPC `invoke()` có kiểu tĩnh và helper escape/sanitize chống XSS (`escapeHtml`, `setSafeText`) cùng component thông báo lỗi nổi (`Toast`) trong `src/api/tauriClient.ts`, `src/utils/sanitize.ts` và `src/components/toast.ts`
- [X] T012 Đăng ký state SQLite, quản lý cấu hình AI và các module command trong `src-tauri/src/lib.rs` và `src-tauri/src/main.rs`

**Checkpoint**: Hạ tầng SQLite, AI Service Layer, bảo mật API Key và khung Web UI Tauri v2 đã sẵn sàng.

---

## Phase 3: User Story 1 - Tra Cứu Từ Điển Tiếng Anh Bằng AI (Priority: P1) 🎯 MVP

**Goal**: Người học nhập từ tiếng Anh trên màn hình Từ điển, Rust Backend chuẩn hóa và kiểm tra ký tự hợp lệ, gọi `AiService`, validate đủ 9 nhóm thông tin phù hợp trình độ A1–A2 và trả về Web UI hiển thị bằng tiếng Việt.

**Independent Test**: Mở màn hình Từ điển, tra từ `"breakfast"`, xác nhận hiển thị đủ 9 nhóm thông tin; nhập ký tự đặc biệt/từ không hợp lệ hoặc tắt khóa AI sẽ nhận thông báo tiếng Việt thân thiện mà không crash.

### Tests cho User Story 1

- [X] T013 [P] [US1] Viết Unit Test `cargo test` kiểm tra chuẩn hóa từ khóa và `validate_dictionary_entry` (đạt chuẩn, thiếu trường bắt buộc, sai `level`) trong `src-tauri/src/services/ai_service.rs`

### Implementation cho User Story 1

- [X] T014 [US1] Cài đặt hàm tra cứu `lookup_word_with_ai` (chuẩn hóa từ khóa, kiểm tra `alreadySaved` từ SQLite, gọi `AiService` và validate 9 nhóm thông tin) trong `src-tauri/src/services/dictionary_service.rs`
- [X] T015 [US1] Implement Tauri IPC command `lookup_word` (theo `contracts/tauri-ipc-v1.md`) trong `src-tauri/src/commands/dictionary.rs`
- [X] T016 [US1] Xây dựng màn hình Từ điển AI (ô tìm kiếm, hiển thị đủ 9 nhóm thông tin, nút "Lưu vào kho cá nhân" và thông báo lỗi thân thiện) trong `src/pages/dictionary.ts`
- [X] T017 [US1] Tích hợp màn hình Từ điển vào bộ định tuyến giao diện trong `src/main.ts`

**Checkpoint**: User Story 1 hoạt động độc lập, tra cứu từ điển AI và bảo mật khóa truy cập hoàn chỉnh.

---

## Phase 4: User Story 2 - Quản Lý Từ Vựng Cá Nhân (Priority: P2)

**Goal**: Người học lưu từ vào kho cá nhân (ngăn trùng lặp không phân biệt hoa/thường), quản lý chủ đề, tìm kiếm theo từ khóa, lọc theo chủ đề/trình độ CEFR/trạng thái (`Mới lưu`, `Đang học`, `Đã thuộc`), chỉnh sửa ghi chú và cập nhật trạng thái.

**Independent Test**: Lưu từ `"breakfast"` từ màn hình Từ điển, mở Kho từ vựng, kiểm tra lưu trùng `"Breakfast"` bị chặn, gán chủ đề, sửa ghi chú, đổi trạng thái sang `Đang học` và lọc lại đúng từ đó.

### Tests cho User Story 2

- [X] T018 [P] [US2] Viết Unit/Integration Test `cargo test` cho `vocabulary_service` & `vocabulary_repo` (chặn trùng `vocabularies.word`, kiểm tra `vocabularies.level` & `vocabularies.status`, cập nhật `learning_history.activity_date` theo `data-model.md`) trong `src-tauri/src/services/vocabulary_service.rs`

### Implementation cho User Story 2

- [X] T019 [US2] Cài đặt `vocabulary_repo.rs` thao tác CRUD bảng `topics` (`topics.name`) và `vocabularies` (`vocabularies.word`, `vocabularies.level`, `vocabularies.status` theo `data-model.md`) kèm tìm kiếm/lọc đa điều kiện trong `src-tauri/src/repositories/vocabulary_repo.rs`
- [X] T020 [US2] Cài đặt `vocabulary_service.rs` (kiểm tra trùng lặp `DUPLICATE_WORD`, validate dữ liệu đầu vào, ghi nhận `words_added` vào `learning_history.activity_date` theo `data-model.md`) trong `src-tauri/src/services/vocabulary_service.rs`
- [X] T021 [US2] Implement Tauri IPC commands (`list_topics`, `create_topic`, `list_vocabularies`, `save_vocabulary`, `update_vocabulary`, `delete_vocabulary` theo `contracts/tauri-ipc-v1.md`) trong `src-tauri/src/commands/vocabulary.rs`
- [X] T022 [US2] Xây dựng màn hình Kho từ vựng cá nhân (tìm kiếm, bộ lọc chủ đề/CEFR/trạng thái `Mới lưu`/`Đang học`/`Đã thuộc`, tạo chủ đề mới, modal xem/sửa ghi chú & xóa từ) trong `src/pages/vocabulary.ts`

**Checkpoint**: User Stories 1 và 2 hoạt động liên thông đầy đủ.

---

## Phase 5: User Story 3 - Luyện Tập Từ Vựng Đa Dạng (Hệ Thống Ngẫu Nhiên & AI Tạo) (Priority: P3)

**Goal**: Màn hình Luyện tập cung cấp 2 tab riêng biệt (**Hệ thống tạo ngẫu nhiên** mở mặc định và **AI tạo**), hỗ trợ 5 dạng bài + Tổng hợp, kiểm tra ngưỡng tối thiểu 3 từ, tự đục lỗ câu ví dụ cho `fill_blank` (tự chuyển `multiple_choice` nếu thiếu ví dụ), bù đáp án nhiễu từ toàn kho khi lọc đúng 3 từ, báo lỗi rõ ràng khi tab AI lỗi (không fallback), lưu & hiển thị rõ nguồn tạo (`Hệ thống` / `AI`) trong Lịch sử.

**Independent Test**: Mở Luyện tập (tab Hệ thống mặc định), tạo bài dạng Điền từ vào chỗ trống khi chưa cấu hình AI (`< 300ms`, từ thiếu ví dụ tự chuyển trắc nghiệm); thử tạo khi `< 3` từ và thử tab AI khi lỗi đều hiện thông báo lỗi tiếng Việt rõ ràng; xem Lịch sử phân biệt rõ `Hệ thống` và `AI`.

### Tests cho User Story 3

- [X] T023 [P] [US3] Viết Unit/Integration Test `cargo test` cho `practice_service` (ngưỡng `< 3` từ, lọc `status`/`level`/`topic_id`, đục lỗ `fill_blank` & fallback `multiple_choice`, bù đáp án nhiễu khi có 3 từ, tab AI lỗi không fallback sang `system`, tốc độ sinh đề hệ thống `< 300ms`) trong `src-tauri/src/services/practice_service.rs`

### Implementation cho User Story 3

- [X] T024 [US3] Cài đặt `practice_repo.rs` lưu và truy vấn `practice_quizzes` (`practice_quizzes.generation_mode` theo `data-model.md`), `practice_questions` và `study_sessions` (`study_sessions.session_type` theo `data-model.md`) trong `src-tauri/src/repositories/practice_repo.rs`
- [X] T025 [US3] Cài đặt logic sinh đề **Hệ thống tạo ngẫu nhiên** (5 dạng + Tổng hợp, đục lỗ câu ví dụ cho `fill_blank` & fallback sang `multiple_choice`, bù đáp án nhiễu từ toàn kho) trong `src-tauri/src/services/practice_service.rs`
- [X] T026 [US3] Cài đặt logic sinh đề **AI tạo** (gọi `AiService`, không fallback khi lỗi), chấm điểm từng câu và cập nhật `learning_history.activity_date` (`words_practiced` theo `data-model.md`) trong `src-tauri/src/services/practice_service.rs`
- [X] T027 [US3] Implement Tauri IPC commands (`create_practice_quiz`, `get_practice_quiz`, `submit_practice_answer`, `list_practice_history` theo `contracts/tauri-ipc-v1.md`) trong `src-tauri/src/commands/practice.rs`
- [X] T028 [US3] Xây dựng màn hình Luyện tập 2 tab (tab Hệ thống mặc định với bộ lọc Dạng bài, Chủ đề, Trạng thái, Trình độ, Số câu; tab AI tạo; chuyển tab không reload trang; danh sách Lịch sử gắn nhãn `Hệ thống` / `AI`) trong `src/pages/practice.ts`
- [X] T029 [US3] Xây dựng giao diện làm bài từng bước (`step-by-step`) dùng chung cho cả 2 chế độ (hiển thị nguồn tạo, chấm điểm tức thì, đáp án chuẩn & giải thích tiếng Việt) trong `src/components/quizRunner.ts`

**Checkpoint**: User Story 3 hoàn chỉnh với cả 2 chế độ tạo bài và kiểm thử độc lập thành công.

---

## Phase 6: User Story 4 - Ôn Tập Từ Vựng Theo Lịch Thông Minh (Priority: P4)

**Goal**: Hệ thống tự động lên lịch ôn tập dựa trên kết quả đúng/sai, ưu tiên các từ hay trả lời sai xuất hiện trước và cập nhật `mastery_level`, `status` (`vocabularies.status`), `next_review_at`.

**Independent Test**: Tạo phiên ôn tập với ít nhất 2 từ, trả lời sai 1 từ và đúng 1 từ; xác nhận từ trả lời sai được lên lịch ôn lại sớm hơn và xếp ưu tiên trước ở lượt ôn kế tiếp.

### Tests cho User Story 4

- [X] T030 [P] [US4] Viết Unit Test `cargo test` cho thuật toán lặp lại ngắt quãng (`mastery_level` 0–5, giãn cách ngày, tự chuyển `vocabularies.status`, ưu tiên từ có `wrong_count` cao) trong `src-tauri/src/services/review_service.rs`

### Implementation cho User Story 4

- [X] T031 [US4] Cài đặt truy vấn hàng đợi ôn tập đến hạn (`next_review_at <= now`, sắp xếp `wrong_count DESC, mastery_level ASC, next_review_at ASC`) và cập nhật tiến độ từ trong `src-tauri/src/repositories/vocabulary_repo.rs`
- [X] T032 [US4] Cài đặt `review_service.rs` tính toán `mastery_level`, `vocabularies.status`, `next_review_at` (`data-model.md`) và ghi nhận `study_sessions` (`study_sessions.session_type = 'review'`) + `learning_history` trong `src-tauri/src/services/review_service.rs`
- [X] T033 [US4] Implement Tauri IPC commands (`get_due_reviews`, `submit_review_answer` theo `contracts/tauri-ipc-v1.md`) trong `src-tauri/src/commands/review.rs`
- [X] T034 [US4] Xây dựng màn hình Ôn tập theo lịch (lật thẻ / tự kiểm tra nghĩa, ghi nhận Đúng/Sai, trạng thái hoàn thành mục tiêu ngày khi hết từ đến hạn) trong `src/pages/review.ts`

**Checkpoint**: User Story 4 hoạt động chính xác với thuật toán ôn tập xác định.

---

## Phase 7: User Story 5 - Dashboard Tổng Quan Tiến Độ Học Tập (Priority: P5)

**Goal**: Màn hình Dashboard hiển thị chính xác tổng số từ đã lưu, tổng số từ đã thuộc, số từ cần ôn hôm nay, lịch sử hoạt động gần đây và trạng thái trống thân thiện cho người mới.

**Independent Test**: Lưu từ mới, hoàn thành 1 lượt luyện tập và 1 lượt ôn tập; kiểm tra các chỉ số trên Dashboard khớp 100% với dữ liệu trong SQLite.

### Tests cho User Story 5

- [X] T035 [P] [US5] Viết Integration Test `cargo test` kiểm tra độ chính xác số liệu tổng hợp của `dashboard_service` sau các thao tác lưu từ, luyện tập và ôn tập trong `src-tauri/src/services/dashboard_service.rs`

### Implementation cho User Story 5

- [X] T036 [US5] Cài đặt `history_repo.rs` truy vấn tổng hợp từ `vocabularies`, `study_sessions` và `learning_history` (`learning_history.activity_date` theo `data-model.md`) trong `src-tauri/src/repositories/history_repo.rs`
- [X] T037 [US5] Cài đặt `dashboard_service.rs` và Tauri IPC command `get_dashboard_summary` (`contracts/tauri-ipc-v1.md`) trong `src-tauri/src/services/dashboard_service.rs` và `src-tauri/src/commands/dashboard.rs`
- [X] T038 [US5] Xây dựng màn hình Dashboard tiếng Việt (thẻ chỉ số tổng quan, nút ôn tập nhanh, lịch sử gần đây, biểu đồ tiến độ và trạng thái trống thân thiện) trong `src/pages/dashboard.ts`

**Checkpoint**: Toàn bộ 5 User Stories của MVP hoàn tất.

---

## Phase 8: Polish & Cross-Cutting Concerns (Hoàn Thiện & Bảo Mật)

**Purpose**: Hoàn thiện màn hình Cài đặt AI, rà soát bảo mật API Key & XSS, và chạy kiểm chứng toàn bộ quy trình.

- [X] T039 [P] Xây dựng màn hình Cài đặt khóa AI cục bộ (chỉ hiển thị trạng thái đã cấu hình hay chưa, cho phép nhập khóa mới gửi xuống `save_ai_config`) trong `src/pages/settings.ts`
- [X] T040 [P] Kiểm tra bảo mật toàn diện (xác nhận không có `AI_API_KEY` trong `src/` hoặc `dist/`, xác nhận mọi chuỗi hiển thị đi qua `sanitize.ts`, kiểm tra `tauri.conf.json` capabilities tối thiểu)
- [X] T041 Chạy toàn bộ bộ kiểm thử `cargo test` trong `src-tauri/` và kiểm tra build TypeScript (`npm run build`) đạt 100% không lỗi
- [ ] T042 Chạy ứng dụng bằng `npm run tauri dev` và kiểm chứng đầu-cuối toàn bộ các kịch bản trong `specs/001-vocab-learning-mvp/quickstart.md`

---

## Phase 9: Tra Cứu & Lưu Nhiều Từ Cùng Lúc Bằng AI (`FR-016`, `FR-017`)

**Goal**: Cho phép người học chuyển sang chế độ **Tra nhiều từ** ngay trên màn hình Từ điển (nhập danh sách tối đa 30 từ hoặc nạp file `.txt`), lọc trùng & bỏ qua từ đã có sẵn, gọi AI theo nhóm `8–10` từ kèm gợi ý chủ đề, và bấm **Lưu toàn bộ** các từ hợp lệ chỉ trong một thao tác.

**Independent Test**: Mở Từ điển → **Tra nhiều từ**, dán danh sách gồm từ mới, từ trùng và từ đã có sẵn; xác nhận từ đã có gắn nhãn `"Đã có"`, từ mới hiển thị kèm chủ đề gợi ý có thể đổi lại, và bấm **Lưu toàn bộ** lưu thành công vào Kho từ vựng.

### Models & Tests cho Phase 9

- [X] T043 [P] [US1] Thêm DTO `BatchLookupItemDto`, `BatchLookupResultDto` và `BatchSaveResultDto` (theo `contracts/tauri-ipc-v1.md`) trong `src-tauri/src/models/vocabulary.rs`
- [X] T044 [P] [US1] Viết Unit Test `cargo test` cho chuẩn hóa, khử trùng, giới hạn 30 từ và tách từ đã có sẵn (`vocabularies.word` theo `data-model.md`) trong `src-tauri/src/services/dictionary_service.rs`

### Backend Rust cho Phase 9

- [X] T045 [US1] Cài đặt hàm gọi AI tra cứu theo nhóm `8–10` từ kèm danh sách `topics.name` (`data-model.md`) để sinh `DictionaryEntryDto` và chủ đề gợi ý cho từng từ trong `src-tauri/src/services/ai_service.rs`
- [X] T046 [US1] Cài đặt `lookup_words_batch` (khử trùng, bỏ qua gọi AI cho từ đã tồn tại trong `vocabularies.word`, chia lô `8–10` từ, giữ kết quả thành công khi có lỗi cục bộ) trong `src-tauri/src/services/dictionary_service.rs` và đăng ký Tauri command `lookup_words_batch` trong `src-tauri/src/commands/dictionary.rs` và `src-tauri/src/lib.rs`
- [X] T047 [US2] Cài đặt `save_vocabularies_batch` (lưu đồng loạt với `vocabularies.topic_id`, `vocabularies.status`, chống trùng `vocabularies.word`, cộng dồn `learning_history.activity_date` theo `data-model.md`) trong `src-tauri/src/services/vocabulary_service.rs` và đăng ký Tauri command `save_vocabularies_batch` trong `src-tauri/src/commands/vocabulary.rs` và `src-tauri/src/lib.rs`

### Frontend UI & Kiểm Chứng cho Phase 9

- [X] T048 [US1] Mở rộng màn hình Từ điển với nút chuyển `Tra đơn` / `Tra nhiều từ`, ô nhập danh sách + nạp file `.txt`, hiển thị kết quả từng từ (`"Đã có"`, `"Lỗi"`, chủ đề gợi ý dùng `FantasySelect`) và nút **Lưu toàn bộ** trong `src/pages/dictionary.ts` và `src/styles/dictionary.css`
- [ ] T049 [P] Chạy `npm run build` và `cargo test` kiểm tra biên dịch và toàn bộ unit test sau Phase 9
- [ ] T050 Kiểm chứng đầu-cuối kịch bản số 5 trong `specs/001-vocab-learning-mvp/quickstart.md`

---

## Phase 10: Độ Khó Bài Luyện Tập (`FR-019`)

**Goal**: Bổ sung tùy chọn **Độ khó (`Dễ` / `Trung bình` / `Khó`)** cho màn hình Tạo bài luyện tập: nâng độ nhiễu cùng loại từ ở Hệ thống, nâng ngữ cảnh B1–C1 ở AI, và áp dụng luật tối đa 1 lần thử lại + ẩn `hint` ở mức `Khó`.

**Independent Test**: Tạo bài ở mức `Khó`, thử trả lời sai 2 lần ở 1 câu hỏi → xác nhận không hiện gợi ý, sai lần 2 chốt câu sai và giữ nguyên `mastery_level`.

- [X] T051 [P] [US3] Thêm cột `practice_quizzes.difficulty` (`data-model.md`) với migration idempotent trong `src-tauri/src/repositories/db.rs` và cập nhật DTO `CreatePracticeQuizRequest` / `PracticeQuizDetailDto` (`contracts/tauri-ipc-v1.md`) trong `src-tauri/src/models/practice.rs` và `src-tauri/src/repositories/practice_repo.rs`
- [X] T052 [US3] Nâng cấp `practice_service.rs` để lọc đáp án nhiễu cùng `part_of_speech` ở mức `medium`/`hard`, ưu tiên câu gõ chữ ở `hard` (`mixed`) và truyền mức độ khó B1–C1 vào prompt AI trong `src-tauri/src/services/practice_service.rs`
- [X] T053 [US3] Cập nhật giao diện **Luyện tập** với dropdown chọn **Độ khó (`Dễ` / `Trung bình` / `Khó`)**, hiển thị badge độ khó khi làm bài, và áp dụng luật tối đa 1 lần thử lại + ẩn `hint` ở mức `Khó` trong `src/pages/practice.ts` và `src/styles/practice.css`
- [ ] T054 [P] Chạy `npm run build` và `cargo test` kiểm tra sau Phase 10
- [ ] T055 Kiểm chứng đầu-cuối kịch bản số 6 trong `specs/001-vocab-learning-mvp/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies
```text
Phase 1 (Setup)
   └──► Phase 2 (Foundational: Error, SQLite Schema, Models, AiService, UI Shell)
           ├──► Phase 3: US1 - Từ điển AI (P1 - MVP)
           │       └──► Phase 4: US2 - Quản lý từ vựng (P2)
           │               ├──► Phase 5: US3 - Luyện tập 2 chế độ (P3)
           │               └──► Phase 6: US4 - Ôn tập theo lịch (P4)
           │                       └──► Phase 7: US5 - Dashboard (P5)
           └──────────────────────────────────────────────────► Phase 8: Polish
                                                               └──► Phase 9: Tra & Lưu nhiều từ (`FR-016`, `FR-017`)
```

### Parallel Opportunities
- **Phase 1**: `T002`, `T003`, `T004` có thể chạy song song sau `T001`.
- **Phase 2**: `T007`, `T008`, `T010`, `T011` có thể thực hiện song song sau `T005`–`T006`.
- **US1..US5**: Sau khi Phase 2 hoàn tất, các task test `[P]` của mỗi User Story viết trước khi cài đặt phần implementation của story đó; `US3` và `US4` có thể phát triển song song sau `US2`.

## Implementation Strategy

1. **MVP First**: Hoàn thành Phase 1 → Phase 2 → Phase 3 (`US1`) để có ngay ứng dụng Tauri v2 tra cứu từ điển AI hoạt động ổn định.
2. **Incremental Delivery**: Bổ sung lần lượt `US2` (Kho từ vựng) → `US3` (Luyện tập 2 chế độ Hệ thống & AI) → `US4` (Ôn tập theo lịch) → `US5` (Dashboard) → Phase 8 (Polish & Security).

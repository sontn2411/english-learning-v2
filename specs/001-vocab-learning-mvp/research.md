# Nghiên Cứu Kiến Trúc & Kỹ Thuật: Ứng Dụng Học Từ Vựng Tiếng Anh Desktop (MVP)

**Nhánh tính năng**: `001-vocab-learning-mvp` | **Ngày**: 2026-12-14

## 1. Kiến Trúc Desktop & Giao Tiếp UI–Backend

- **Decision**: Sử dụng **Tauri v2** với **Rust Backend** (`src-tauri/`) và **Web UI gọn nhẹ (HTML/CSS/TypeScript + Vite)** (`src/`).
- **Rationale**:
  - Đáp ứng đúng Hiến pháp `v2.0.1` (Tauri v2, đơn giản, không kéo theo framework frontend cồng kềnh).
  - Tận dụng trực tiếp bộ tài nguyên ảnh `assets/*.webp` và thiết kế giao diện mẫu trong `demo/`.
  - Giao tiếp giữa UI và Rust thông qua Tauri IPC (`invoke` commands) với dữ liệu kiểu tĩnh (`serde`), không cần mở cổng HTTP cục bộ hay quản lý tiến trình server riêng.
- **Alternatives considered**:
  - *Dioxus / Slint / Iced*: Thuần Rust nhưng tốn nhiều công sức dựng lại các màn hình nhiều thẻ từ vựng, modal, biểu đồ tiến độ và rich-text tiếng Việt.
  - *Electron*: Kích thước gói cài đặt lớn và tiêu tốn RAM cao hơn Tauri v2.

## 2. Lưu Trữ Dữ Liệu Cục Bộ (Local-First Storage)

- **Decision**: Sử dụng **SQLite** thông qua crate **`rusqlite`** (bật feature `bundled`), lưu tệp cơ sở dữ liệu trong thư mục dữ liệu ứng dụng (`app_data_dir()`).
- **Rationale**:
  - `rusqlite` với `bundled` tự đóng gói SQLite vào binary Rust, người dùng cuối không cần cài đặt thêm thư viện ngoài.
  - Truy vấn đồng bộ cục bộ cực nhanh, dễ dàng đạt mục tiêu sinh đề hệ thống dưới `300ms` (`SC-004`) và hoạt động 100% offline cho các tính năng quản lý từ, luyện tập hệ thống, ôn tập và Dashboard.
- **Alternatives considered**:
  - *Tệp JSON thuần*: Dễ xung đột dữ liệu khi cập nhật đồng thời và khó lọc/truy vấn nhiều điều kiện (`topic`, `status`, `level`, `next_review_at`).
  - *SQLx async*: Nặng hơn cần thiết cho một ứng dụng desktop cá nhân một người dùng.

## 3. Tích Hợp Dịch Vụ AI & Bảo Mật Khóa Truy Cập

- **Decision**: Đóng gói toàn bộ giao tiếp AI trong `src-tauri/src/services/ai_service.rs` dùng **`reqwest`** + **`tokio`**, nạp khóa bí mật (`AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`) từ `.env` (`dotenvy`) hoặc tệp cấu hình cục bộ trong `app_config_dir()` phía Rust.
- **Rationale**:
  - Khóa `API Key` chỉ tồn tại trong bộ nhớ của tiến trình Rust; lớp WebView UI chỉ nhận trạng thái `configured: true/false` (không bao giờ nhận giá trị khóa).
  - Mọi phản hồi từ AI được parse qua `serde_json` và đi qua lớp kiểm tra hợp lệ (`validate_dictionary_entry`, `validate_practice_quiz`) trước khi trả về UI hoặc ghi xuống SQLite (tuân thủ Nguyên tắc III & IV).
- **Alternatives considered**:
  - *Gọi API AI trực tiếp từ TypeScript/fetch ở WebView*: Vi phạm nghiêm trọng Nguyên tắc IV (lộ API Key ở frontend).

## 4. Cơ Chế Sinh Bài Luyện Tập (2 Chế Độ: Hệ Thống & AI)

- **Decision**:
  - **Chế độ Hệ thống (`system`)**: Xử lý hoàn toàn trong `practice_service.rs` bằng truy vấn SQLite theo bộ lọc (`topic_id`, `status`, `level`), xáo trộn ngẫu nhiên bằng crate `rand`, và sinh đủ tối đa 4 lựa chọn cho trắc nghiệm (nếu tập lọc chỉ có 3 từ, lấy thêm đáp án nhiễu từ các từ khác trong bảng `vocabularies`). Với dạng `fill_blank`, tìm từ khóa (không phân biệt hoa/thường theo ranh giới từ) trong câu ví dụ sẵn có để thay bằng `______`; nếu không có ví dụ phù hợp thì tự động chuyển câu đó sang `multiple_choice`.
  - **Chế độ AI (`ai`)**: Gọi `ai_service.rs` để sinh câu hỏi ngữ cảnh. Nếu chưa cấu hình khóa AI hoặc gọi AI lỗi/timeout, trả về lỗi rõ ràng bằng tiếng Việt (`AppError`) để UI hiển thị thông báo và **không** tự động fallback sang chế độ `system`.
- **Rationale**: Đảm bảo đúng 100% các kịch bản đã làm rõ trong `spec.md` (`FR-007`–`FR-011`, `SC-004`, `SC-005`).

## 5. Thuật Toán Ôn Tập Theo Lịch Thông Minh

- **Decision**: Áp dụng cơ chế lặp lại ngắt quãng đơn giản (`spaced repetition`) trong `review_service.rs`:
  - Trả lời đúng: tăng `correct_count`, tăng `consecutive_correct`, nâng `mastery_level` (tối đa 5), giãn khoảng cách ngày ôn tiếp theo (`1 -> 3 -> 7 -> 14 -> 30` ngày). Tự động chuyển trạng thái `new` → `learning`, và `learning` → `mastered` khi `consecutive_correct >= 3`.
  - Trả lời sai: tăng `wrong_count`, đặt `consecutive_correct = 0`, giảm `mastery_level` (tối thiểu 0), lên lịch ôn lại sớm (trong ngày hoặc ngày hôm sau), và giữ/chuyển trạng thái về `learning` nếu đang `new`.
  - Truy vấn danh sách đến hạn (`next_review_at <= now`) sắp xếp ưu tiên `wrong_count DESC`, tỷ lệ sai cao hơn lên trước (`SC-006`).
- **Rationale**: Đơn giản, minh bạch, dễ kiểm thử đơn vị bằng `cargo test` (Nguyên tắc V).

## 6. Tra Cứu & Lưu Nhiều Từ Cùng Lúc Bằng AI (`FR-016`, `FR-017`)

- **Decision**:
  - **Chuẩn hóa & lọc trước ở Backend**: Tách danh sách đầu vào (tối đa `30` từ/lượt), chuẩn hóa viết thường, khử trùng nội bộ và đối chiếu bảng `vocabularies` để tách riêng các từ đã tồn tại (`status = 'already_saved'`) mà **không** gọi AI cho chúng.
  - **Chia nhóm gọi AI (`Chunking 8–10 từ/request`)**: Gửi từng nhóm 8–10 từ mới kèm danh sách tên `topics` hiện có trong database vào prompt của `ai_service.rs`. Mỗi từ trong JSON trả về phải qua `validate_dictionary_entry` và ánh xạ `suggestedTopic` sang `topic_id` khớp tên (không phân biệt hoa/thường).
  - **Chống lỗi cục bộ & Lưu đồng loạt**: Nếu một từ thiếu trong phản hồi hoặc lỗi cấu trúc, đánh dấu riêng `status = 'error'` kèm thông báo tiếng Việt mà không hủy các từ hợp lệ khác. Lệnh `save_vocabularies_batch` ghi toàn bộ danh sách từ mới hợp lệ và cập nhật `learning_history.words_added`.
- **Rationale**: Giữ kích thước JSON output an toàn (~2.500–3.500 tokens/nhóm), tránh `429 Rate Limit`, tiết kiệm token cho từ đã có và giữ trải nghiệm **Lưu toàn bộ** mượt mà.
- **Alternatives considered**:
  - *Gọi 1 request AI riêng cho từng từ*: Chậm và dễ chạm giới hạn tốc độ của Gemini API khi nhập 20–30 từ.
  - *Gửi cả 30+ từ trong 1 prompt*: Nguy cơ vượt giới hạn output tokens dẫn đến cắt cụt JSON.

## 7. Độ Khó Bài Luyện Tập (`FR-019`)

- **Decision**:
  - Lưu trường `difficulty` (`'easy' | 'medium' | 'hard'`, mặc định `'easy'`) vào bảng `practice_quizzes` (migration idempotent thêm cột nếu chưa có trên SQLite/Turso).
  - **Mức `medium` / `hard` ở chế độ Hệ thống**: `build_distractor_options` ưu tiên chọn đáp án nhiễu cùng `part_of_speech` với từ mục tiêu trước khi bổ sung từ nhóm khác; riêng mức `hard` ở dạng `mixed` tăng tỷ trọng câu gõ chữ (`fill_blank`, `vi_to_en`).
  - **Mức `medium` / `hard` ở chế độ AI**: truyền hướng dẫn độ khó vào prompt (`medium`: ngữ cảnh B1–B2; `hard`: câu ghép/bẫy ngữ cảnh B2–C1).
  - **Luật làm bài ở mức `hard` trên UI**: tối đa `1` lần thử lại (lần sai thứ 2 sẽ chốt `isCorrect = false`, hiển thị đáp án đúng + giải thích, lưu xuống `submit_practice_answer` mà không cộng/trừ `mastery_level`) và không hiển thị `hintVi`.
- **Rationale**: Nâng thử thách thực chất ở cả chất lượng câu hỏi lẫn luật chơi mà vẫn giữ an toàn dữ liệu và tương thích ngược với các bài luyện tập cũ.

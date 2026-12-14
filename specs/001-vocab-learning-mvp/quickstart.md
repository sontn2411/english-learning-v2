# Hướng Dẫn Kiểm Chứng Nhanh (Quickstart): English Learning V2 (Tauri v2 + Rust)

**Nhánh tính năng**: `001-vocab-learning-mvp` | **Ngày**: 2026-12-14

## 1. Điều Kiện Tiên Quyết
- **Rust toolchain**: `rustc` / `cargo` (đã kiểm tra môi trường hiện tại có `rustc 1.98.1`).
- **Node.js**: Node.js LTS (dùng cho Vite bundler và `@tauri-apps/cli`).
- **Windows WebView2**: Đã có sẵn trên Windows 10/11.

## 2. Cấu Hình & Khởi Chạy Phát Triển
1. Tạo tệp `.env` từ `.env.example` ở thư mục gốc (hoặc cấu hình trong màn hình Cài đặt của ứng dụng sau khi mở) với `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`.
2. Cài đặt phụ thuộc giao diện và chạy ứng dụng desktop ở chế độ dev:
   - `npm install`
   - `npm run tauri dev`
3. Chạy kiểm thử tự động phía Rust Backend:
   - `cd src-tauri`
   - `cargo test`

## 3. Kịch Bản Kiểm Chứng Đầu-Cuối (End-to-End Validation)

1. **Tra cứu từ điển AI (`FR-001`–`FR-003`)**:
   - Mở màn hình **Từ điển**, tra từ `"breakfast"`.
   - Xác nhận hiển thị đủ 9 nhóm thông tin tiếng Việt/A1–A2; kiểm tra Network/DevTools không chứa `API Key`.
2. **Quản lý từ vựng (`FR-004`–`FR-006`)**:
   - Lưu `"breakfast"` và thêm tối thiểu 3 từ (ví dụ kèm câu ví dụ và 1 từ không có câu ví dụ).
   - Kiểm tra lưu trùng `"Breakfast"` bị chặn; lọc theo chủ đề, trạng thái (`Mới lưu`, `Đang học`, `Đã thuộc`), trình độ (`A1`–`C2`).
3. **Luyện tập 2 chế độ (`FR-007`–`FR-011`, `SC-004`, `SC-005`)**:
   - Mở **Luyện tập**: xác nhận tab **Hệ thống tạo ngẫu nhiên** mở mặc định.
   - Tạo đề với bộ lọc `< 3` từ → nhận thông báo lỗi tiếng Việt rõ ràng.
   - Tạo đề hợp lệ dạng **Điền từ vào chỗ trống** → đề tạo dưới `300ms`, từ có ví dụ được đục lỗ, từ thiếu ví dụ tự chuyển sang **Trắc nghiệm chọn nghĩa**.
   - Chuyển sang tab **AI tạo** khi chưa cấu hình khóa AI → nhận thông báo lỗi rõ ràng, không tự chuyển sang chế độ ngẫu nhiên.
   - Xem **Lịch sử luyện tập**: phân biệt rõ nhãn `Hệ thống` và `AI`.
4. **Ôn tập theo lịch & Dashboard (`FR-012`–`FR-015`, `SC-006`, `SC-007`)**:
   - Thực hiện lượt ôn tập trả lời sai 1 từ và đúng 1 từ; kiểm tra từ trả lời sai được ưu tiên xuất hiện trước và các chỉ số trên **Dashboard** khớp chính xác.
5. **Tra cứu & Lưu nhiều từ cùng lúc (`FR-016`, `FR-017`)**:
   - Mở màn hình **Từ điển**, chuyển sang chế độ **Tra nhiều từ**, dán danh sách (hoặc nạp file `.txt`) gồm từ mới, từ trùng lặp và 1 từ đã có sẵn trong kho.
   - Xác nhận từ đã có gắn nhãn `"Đã có"` (không gọi AI), các từ mới hiển thị đủ thông tin kèm chủ đề gợi ý từ AI; chỉnh lại 1 chủ đề rồi bấm **Lưu toàn bộ** và kiểm tra các từ mới xuất hiện trong **Từ vựng của tôi**.
6. **Độ khó bài luyện tập (`FR-019`)**:
   - Mở **Luyện tập**, chọn độ khó **Khó**, tạo bài và cố tình trả lời sai 2 lần ở 1 câu hỏi.
   - Xác nhận không hiển thị `hint`, sai lần 2 chốt câu sai + hiện đáp án đúng và giữ nguyên `mastery_level` của từ đó.

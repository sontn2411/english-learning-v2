# Quickstart: Feature 002 - Practice Generation Modes

## 1. Chạy kiểm thử tự động

```bash
npm run css:build
npm test
```

## 2. Kiểm thử thủ công trên trình duyệt

1. Mở `/practice`:
   - Xác nhận tab **Hệ thống tạo ngẫu nhiên** đang được chọn mặc định.
   - Thử lọc theo **Trạng thái từ** (`Mới lưu`) và **Trình độ** (`A1`), bấm **Bắt đầu luyện tập**.
   - Xác nhận chuyển sang màn hình làm bài từng câu ngay lập tức, tiêu đề/nhãn hiển thị nguồn **Hệ thống**.
2. Quay lại `/practice`, chuyển sang tab **AI tạo**:
   - Nếu chưa cấu hình `GEMINI_API_KEY` (hoặc key không hợp lệ), bấm tạo bài sẽ hiển thị **Toast báo lỗi** màu đỏ ở góc trên bên phải và giữ nguyên tab AI.
   - Nếu đã cấu hình key hợp lệ, AI sinh câu hỏi ngữ cảnh và hiển thị nhãn **AI** trong lịch sử luyện tập.

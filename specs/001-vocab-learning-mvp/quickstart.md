# Hướng Dẫn Kiểm Chứng Nhanh (Quickstart)

**Tính năng**: `001-vocab-learning-mvp`
**Ngày**: 2026-12-11

## 1. Điều Kiện Tiên Quyết

- Node.js `>= 22.x` (khuyến nghị `v24.x`) và `npm`
- Google Gemini API Key (lấy từ Google AI Studio, chỉ cấu hình ở `.env` phía backend)
- Turso Database URL & Auth Token (cho môi trường staging/production) hoặc dùng SQLite cục bộ `file:./data/local.db` cho môi trường phát triển

## 2. Cấu Hình Môi Trường & Cài Đặt

1. Cập nhật `package.json` sang ES Modules (`"type": "module"`) và cài đặt các gói bắt buộc (`express`, `nunjucks`, `@libsql/client`, `drizzle-orm`, `@google/genai`, `zod`, `express-rate-limit`, `dotenv`, và devDependencies `drizzle-kit`, `vitest`, `supertest`, `tailwindcss`).
2. Sao chép `.env.example` thành `.env` và điền đầy đủ biến môi trường:
   - `PORT=3000`
   - `NODE_ENV=development`
   - `TURSO_DATABASE_URL=file:./data/local.db`
   - `TURSO_AUTH_TOKEN=` (để trống khi dùng file cục bộ)
   - `GEMINI_API_KEY=<your-secret-key>`
   - `GEMINI_MODEL=gemini-2.5-flash`
   - `AI_TIMEOUT_MS=15000`
3. Chạy migration và seed chủ đề mặc định:
   ```powershell
   npm run db:migrate
   npm run db:seed
   ```
4. Biên dịch CSS từ Tailwind và khởi chạy server:
   ```powershell
   npm run css:build
   npm run dev
   ```

## 3. Chạy Kiểm Thử Tự Động (Vitest + Supertest)

```powershell
npm test
```
Xác nhận toàn bộ Unit Test (thuật toán ôn tập, Zod validation cho dữ liệu AI, chuẩn hóa từ khóa) và Integration Test (API `/api/v1/*`) đều đạt 100%.

## 4. Kịch Bản Kiểm Chứng End-to-End (E2E)

1. **Tra cứu từ điển & Cache (`US1`)**:
   - Truy cập `/dictionary`, tra cứu từ `breakfast`. Xác nhận hiển thị đủ 9 thông tin bằng tiếng Việt dễ hiểu.
   - Tra cứu lại `breakfast`: xác nhận kết quả trả về từ cache DB (`source: "cache"`) không gọi lại Gemini.
   - Kiểm tra HTML/Network trên trình duyệt: không có `GEMINI_API_KEY` xuất hiện ở frontend.
2. **Quản lý từ vựng (`US2`)**:
   - Nhấn lưu từ `breakfast`, gán chủ đề `Ăn uống` và thêm ghi chú cá nhân.
   - Truy cập `/vocabulary`, tìm kiếm và lọc theo chủ đề/trạng thái, xác nhận hiển thị đúng.
3. **Luyện tập (`US3`)**:
   - Truy cập `/practice`, tạo bài luyện tập từ các từ đã lưu, trả lời câu hỏi và xác nhận hiển thị ngay đáp án đúng kèm giải thích tiếng Việt.
4. **Ôn tập theo lịch (`US4`)**:
   - Truy cập `/review`, trả lời sai một từ và đúng một từ. Xác nhận từ sai được ưu tiên và thời điểm `nextReviewAt` cập nhật đúng theo thuật toán xác định.
5. **Dashboard (`US5`)**:
   - Truy cập `/`, xác nhận tổng số từ đã lưu, đã thuộc, số từ cần ôn và lịch sử học tập khớp với các thao tác vừa thực hiện.

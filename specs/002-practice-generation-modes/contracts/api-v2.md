# API & Route Contracts: Feature 002

## 1. `GET /practice`

Hiển thị màn hình Tạo bài luyện tập với 2 tab (**Hệ thống tạo ngẫu nhiên** và **AI tạo**) và danh sách Lịch sử luyện tập.

- **Query params**:
  - `tab`: `'system' | 'ai'` (tùy chọn, mặc định `'system'`)
  - `error`: thông báo lỗi hiển thị qua Toast (tùy chọn)
- **View data bổ sung**:
  - `activeTab`: `'system' | 'ai'`
  - `recentAttempts`: mỗi item có thêm `generationMode` (`'system' | 'ai'`)

## 2. `POST /practice/generate`

Tạo một bài luyện tập mới theo chế độ được chọn.

- **Request Body (`application/x-www-form-urlencoded`)**:
  - `mode`: `'system' | 'ai'` (mặc định `'system'`)
  - `questionType`: `'multiple_choice' | 'fill_blank' | 'guess_meaning' | 'en_to_vi' | 'vi_to_en' | 'mixed'`
  - `topicId`: `''` hoặc số nguyên dương
  - `status`: `'all' | 'new' | 'learning' | 'mastered'` (áp dụng khi `mode === 'system'`)
  - `level`: `'all' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'` (áp dụng khi `mode === 'system'`)
  - `questionCount`: `3..10`
- **Responses**:
  - `302 Found` -> `/practice/attempts/:attemptId` khi tạo thành công.
  - `302 Found` -> `/practice?tab=<mode>&error=<encodedMessage>` khi thiếu từ (< 3 từ phù hợp) hoặc khi `mode === 'ai'` gặp lỗi API/chưa cấu hình key.

## 3. `GET /practice/attempts/:attemptId` & `POST /practice/attempts/:attemptId/answer`

- Giữ nguyên contract step-by-step hiện tại (`?step=N`), bổ sung `attemptData.quiz.generationMode` để hiển thị nhãn `Hệ thống` hoặc `AI` trên card thông tin bài làm.

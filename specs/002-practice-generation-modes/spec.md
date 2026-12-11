# Feature Specification: Chế độ tạo bài luyện tập (Hệ thống ngẫu nhiên & AI)

**Feature Branch**: `002-practice-generation-modes`  
**Created**: 2026-12-11  
**Status**: Clarified  
**Input**: User description: "Ở tạo bài tập có thể chia ra làm 2 loại: Do AI tạo, và Sử dụng hệ thống để tạo ngẫu nhiên để ôn từ vựng"

## Clarifications

### Session 2026-12-11
- Q: Trên màn hình tạo bài luyện tập, người học chọn giữa "Hệ thống tạo ngẫu nhiên" và "AI tạo" theo cách nào? -> A: Tách thành **2 tab riêng biệt** trên màn hình Tạo bài luyện tập (vì tab Hệ thống có các tùy chọn lọc khác với tab AI).
- Q: Ở tab Hệ thống tạo ngẫu nhiên, cần có thêm những tùy chọn lọc từ nào ngoài Chủ đề và Số câu hỏi? -> A: Gồm **Dạng bài tập**, **Chủ đề**, **Số câu hỏi**, cộng thêm **Trạng thái từ** (`Tất cả`, `Mới lưu`, `Đang học`, `Thành thạo`) và **Trình độ** (`Tất cả`, `A1`–`C2`).
- Q: Ở chế độ Hệ thống tạo ngẫu nhiên, những dạng bài tập nào được hỗ trợ và xử lý ra sao nếu chọn "Điền từ vào chỗ trống"? -> A: Hỗ trợ đủ **5 dạng** (và Tổng hợp); với dạng **Điền từ vào chỗ trống**, hệ thống tự đục lỗ từ câu ví dụ sẵn có của từ vựng và tự động chuyển sang **Trắc nghiệm chọn nghĩa** cho từ nào chưa có ví dụ phù hợp.
- Q: Tab nào mở mặc định khi vào trang Luyện tập, và nếu tab AI gặp lỗi hoặc chưa cấu hình API key thì xử lý thế nào? -> A: Mặc định mở tab **Hệ thống tạo ngẫu nhiên**; nếu tab **AI tạo** lỗi hoặc chưa cấu hình API key thì hiển thị **Toast báo lỗi** rõ ràng (không âm thầm fallback sang tạo ngẫu nhiên).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tạo bài luyện tập ngẫu nhiên từ kho từ vựng (Priority: P1)

Người học mở trang Luyện tập, mặc định ở tab **Hệ thống tạo ngẫu nhiên**, chọn các tiêu chí lọc (Dạng bài tập, Chủ đề, Trạng thái từ, Trình độ, Số câu hỏi) và bấm bắt đầu để hệ thống tự sinh bộ câu hỏi ngẫu nhiên ngay lập tức từ kho từ vựng cá nhân mà không cần gọi AI.

**Why this priority**: Giúp người học ôn tập từ vựng nhanh chóng, miễn phí, hoạt động ổn định ngay cả khi không có kết nối AI hoặc chưa cấu hình API key, đồng thời lọc chính xác nhóm từ đang cần ôn (như từ mới lưu hoặc trình độ A1–A2).

**Independent Test**: Có thể kiểm thử độc lập bằng cách tạo bài ở tab Hệ thống với nhiều tổ hợp bộ lọc (`status`, `level`, `topicId`, `questionType`, `questionCount`) mà không cần cấu hình AI API key, xác nhận bài luyện tập được tạo thành công và chuyển sang màn hình làm bài từng bước.

**Acceptance Scenarios**:

1. **Given** người học truy cập trang Luyện tập và có ít nhất 3 từ phù hợp trong kho, **When** mở trang lần đầu, **Then** tab **Hệ thống tạo ngẫu nhiên** được chọn mặc định với đầy đủ các bộ lọc: Dạng bài tập, Chủ đề, Trạng thái từ (`Tất cả`, `Mới lưu`, `Đang học`, `Thành thạo`), Trình độ (`Tất cả`, `A1`–`C2`) và Số câu hỏi.
2. **Given** người học chọn bộ lọc bất kỳ ở tab Hệ thống (ví dụ Trạng thái `Mới lưu`, Trình độ `A1`, Số câu `5`), **When** bấm bắt đầu luyện tập, **Then** hệ thống lấy ngẫu nhiên tối đa 5 từ khớp điều kiện lọc, tự sinh câu hỏi và đáp án nhiễu từ kho từ vựng, rồi chuyển sang màn hình làm bài từng câu.
3. **Given** người học chọn dạng **Điền từ vào chỗ trống** (hoặc **Tổng hợp**) ở tab Hệ thống, **When** một từ được chọn đã có câu ví dụ tiếng Anh chứa từ đó, **Then** hệ thống tự đục lỗ từ khóa trong câu ví dụ làm câu hỏi điền từ; nếu từ đó chưa có câu ví dụ phù hợp, hệ thống tự động chuyển câu đó sang dạng **Trắc nghiệm chọn nghĩa**.
4. **Given** bộ lọc ở tab Hệ thống khớp ít hơn 3 từ, **When** người học bấm bắt đầu luyện tập, **Then** hệ thống hiển thị **Toast báo lỗi** tiếng Việt nêu rõ số lượng từ phù hợp hiện có và yêu cầu tối thiểu 3 từ.

---

### User Story 2 - Tạo bài luyện tập bằng AI (Priority: P2)

Người học chuyển sang tab **AI tạo** trên màn hình Tạo bài luyện tập, chọn Dạng bài tập, Chủ đề và Số câu hỏi để AI sinh bộ câu hỏi ngữ cảnh tự nhiên và giải thích tiếng Việt chi tiết.

**Why this priority**: Mang lại trải nghiệm câu hỏi đa dạng, câu ví dụ mới theo ngữ cảnh khi người học muốn nâng cao khả năng vận dụng từ vựng ngoài dữ liệu tĩnh trong kho.

**Independent Test**: Có thể kiểm thử độc lập bằng cách chuyển sang tab AI tạo, gửi form tạo bài với `aiProvider` hợp lệ (tạo bài thành công) và với `aiProvider` lỗi/chưa cấu hình (hiển thị Toast báo lỗi và giữ nguyên ở trang Tạo bài luyện tập).

**Acceptance Scenarios**:

1. **Given** người học đang ở màn hình Tạo bài luyện tập, **When** chọn tab **AI tạo**, **Then** form hiển thị các tùy chọn phù hợp cho AI (Dạng bài tập, Chủ đề, Số câu hỏi) mà không hiển thị các bộ lọc chỉ dành cho hệ thống nếu không cần thiết.
2. **Given** hệ thống đã cấu hình AI hợp lệ và kho có ít nhất 3 từ phù hợp, **When** người học bấm bắt đầu ở tab AI tạo, **Then** hệ thống gọi AI sinh câu hỏi và chuyển sang màn hình làm bài từng câu.
3. **Given** AI API key chưa được cấu hình hoặc quá trình gọi AI gặp lỗi/timeout, **When** người học bấm bắt đầu ở tab AI tạo, **Then** hệ thống không âm thầm fallback sang tạo ngẫu nhiên mà chuyển hướng/giữ ở màn hình Tạo bài luyện tập kèm **Toast báo lỗi** rõ ràng gợi ý kiểm tra cấu hình hoặc chuyển sang tab Hệ thống.

---

### User Story 3 - Nhận diện chế độ tạo bài trong lịch sử và khi làm bài (Priority: P3)

Người học có thể phân biệt bài luyện tập được tạo từ **Hệ thống** hay **AI** trong danh sách lịch sử luyện tập và màn hình thông tin bài làm.

**Why this priority**: Giúp người học theo dõi rõ nguồn bài tập đã làm và tránh nhầm lẫn giữa hai chế độ.

**Independent Test**: Tạo 1 bài ở chế độ Hệ thống và 1 bài ở chế độ AI, sau đó kiểm tra tiêu đề/nhãn hiển thị trong Lịch sử luyện tập và card thông tin bài làm.

**Acceptance Scenarios**:

1. **Given** người học đã tạo bài từ tab Hệ thống hoặc tab AI, **When** xem danh sách **Lịch sử luyện tập** hoặc màn hình làm bài, **Then** bài luyện tập thể hiện rõ chế độ tạo (ví dụ nhãn/tiền tố `Hệ thống` hoặc `AI`).

---

### Edge Cases

- **Không đủ 4 từ khớp bộ lọc để tạo 4 đáp án nhiễu**: Khi bộ lọc (`topicId`, `status`, `level`) chỉ có đúng 3 từ (đạt ngưỡng tối thiểu) nhưng câu hỏi trắc nghiệm cần 4 lựa chọn, hệ thống lấy thêm đáp án nhiễu từ các từ khác trong toàn bộ kho từ vựng của người học để đảm bảo mỗi câu trắc nghiệm luôn có đủ tối đa 4 lựa chọn không trùng nghĩa.
- **Tham số `mode` không hợp lệ**: Nếu request gửi `mode` khác `'system'` và `'ai'`, hệ thống trả về thông báo lỗi hợp lệ qua Toast và không tạo bài tập rỗng.
- **Chuyển tab trên giao diện**: Chuyển qua lại giữa tab Hệ thống và tab AI không làm tải lại trang và giữ nguyên trạng thái Lịch sử luyện tập bên cạnh.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Giao diện Tạo bài luyện tập PHẢI cung cấp 2 tab riêng biệt: **Hệ thống tạo ngẫu nhiên** (mặc định khi tải trang) và **AI tạo**.
- **FR-002**: Tab **Hệ thống tạo ngẫu nhiên** PHẢI hỗ trợ các tùy chọn: Dạng bài tập (5 dạng + Tổng hợp), Chủ đề, Trạng thái từ (`all`, `new`, `learning`, `mastered`), Trình độ (`all`, `A1`–`C2`), và Số câu hỏi.
- **FR-003**: Chế độ **Hệ thống tạo ngẫu nhiên** PHẢI sinh câu hỏi hoàn toàn từ dữ liệu từ vựng trong cơ sở dữ liệu mà không gọi dịch vụ AI bên ngoài.
- **FR-004**: Trong chế độ **Hệ thống tạo ngẫu nhiên**, khi sinh câu hỏi **Điền từ vào chỗ trống**, hệ thống PHẢI ưu tiên đục lỗ từ khóa trong câu ví dụ có sẵn của từ vựng; nếu từ vựng không có câu ví dụ chứa từ khóa phù hợp, hệ thống PHẢI tự động chuyển câu đó sang dạng **Trắc nghiệm chọn nghĩa**.
- **FR-005**: Tab **AI tạo** PHẢI gọi dịch vụ AI để sinh câu hỏi; nếu AI chưa cấu hình hoặc xảy ra lỗi, hệ thống PHẢI trả về **Toast báo lỗi** tiếng Việt rõ ràng và KHÔNG tự động fallback sang chế độ tạo ngẫu nhiên.
- **FR-006**: Cả hai chế độ ĐỀU PHẢI kiểm tra ngưỡng tối thiểu 3 từ vựng phù hợp trước khi tạo đề và hiển thị **Toast báo lỗi** tiếng Việt nếu không đủ từ.
- **FR-007**: Bài luyện tập được tạo bởi mỗi chế độ PHẢI lưu và hiển thị rõ nguồn tạo (`system` / `ai`) trong lịch sử và thông tin bài làm, đồng thời tái sử dụng nguyên vẹn luồng làm bài từng bước (`step-by-step`) hiện có.

### Key Entities *(include if feature involves data)*

- **Quiz (`quizzes`)**: Bổ sung thuộc tính phân biệt chế độ tạo (`generation_mode`: `'system' | 'ai'`, mặc định `'system'` hoặc phân biệt qua metadata/tiêu đề) và bộ lọc nguồn đã dùng.
- **System Quiz Filter**: Bộ tham số lọc từ vựng gồm `topicId`, `status`, `level`, `questionType`, `questionCount`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Chế độ **Hệ thống tạo ngẫu nhiên** tạo xong bộ câu hỏi 3–10 câu và chuyển sang màn hình làm bài trong dưới `300ms` (không phụ thuộc mạng/AI).
- **SC-002**: 100% câu hỏi được tạo từ chế độ Hệ thống ở mọi dạng bài (kể cả khi từ thiếu câu ví dụ ở dạng điền từ) đều hợp lệ, có đáp án đúng và giải thích tiếng Việt đầy đủ.
- **SC-003**: 100% trường hợp thiếu từ (< 3 từ khớp bộ lọc) hoặc lỗi AI ở tab AI đều hiển thị Toast báo lỗi rõ ràng mà không gây crash hay chuyển hướng sai.

## Assumptions

- Kho từ vựng của người dùng đã có các trường `word`, `meaningVi`, `partOfSpeech`, `level`, `status`, `examples` như schema hiện tại.
- Luồng trả lời từng câu (`GET /practice/attempts/:attemptId`, `POST /practice/attempts/:attemptId/answer`) dùng chung cho cả bài tập do Hệ thống tạo và AI tạo.

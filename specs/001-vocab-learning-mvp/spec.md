# Đặc Tả Tính Năng: Ứng Dụng Học Từ Vựng Tiếng Anh Cá Nhân (MVP)

**Nhánh tính năng**: `001-vocab-learning-mvp`

**Ngày tạo**: 2026-12-11

**Trạng thái**: Bản nháp

**Đầu vào**: Mô tả từ người dùng: "Ứng dụng web học tiếng Anh cá nhân dành cho người Việt Nam có trình độ A1-A2, tập trung vào tra cứu từ bằng AI, quản lý từ vựng cá nhân, luyện tập, ôn tập theo lịch và Dashboard trong phạm vi MVP."

## Kịch Bản Người Dùng & Kiểm Thử *(bắt buộc)*

### Câu Chuyện Người Dùng 1 - Tra Cứu Từ Điển Tiếng Anh Bằng AI (Ưu tiên: P1)

Người học nhập một từ tiếng Anh muốn tìm hiểu vào thanh tra cứu. Hệ thống trả về thông tin chi tiết được trình bày bằng tiếng Việt thân thiện, phù hợp với trình độ A1–A2, bao gồm: nghĩa tiếng Việt, định nghĩa tiếng Anh đơn giản, phiên âm IPA, loại từ, trình độ CEFR, câu ví dụ kèm bản dịch tiếng Việt, từ đồng nghĩa/trái nghĩa và các cụm từ thường đi cùng.

**Lý do ưu tiên**: Đây là điểm khởi đầu cốt lõi của hành trình học từ vựng; nếu không tra cứu và hiểu được từ mới một cách dễ dàng, người học không thể xây dựng kho từ vựng cá nhân.

**Kiểm thử độc lập**: Có thể kiểm thử hoàn chỉnh bằng cách nhập một từ tiếng Anh bất kỳ (ví dụ: "breakfast") và xác nhận hệ thống hiển thị đầy đủ 9 nhóm thông tin chuẩn xác, dễ hiểu cho người mới bắt đầu.

**Kịch bản chấp nhận**:

1. **Giả sử** người học đang ở trang Từ điển, **Khi** nhập một từ tiếng Anh hợp lệ và gửi yêu cầu tra cứu, **Thì** hệ thống hiển thị đầy đủ nghĩa tiếng Việt, định nghĩa tiếng Anh đơn giản, phiên âm IPA, loại từ, trình độ CEFR, câu ví dụ kèm bản dịch, từ đồng nghĩa, từ trái nghĩa và cụm từ thường đi cùng.
2. **Giả sử** người học nhập từ sai chính tả nhẹ hoặc có khoảng trắng thừa, **Khi** gửi yêu cầu tra cứu, **Thì** hệ thống chuẩn hóa từ khóa (hoặc gợi ý từ đúng) và thông báo rõ ràng bằng tiếng Việt nếu không tìm thấy từ hợp lệ.
3. **Giả sử** dịch vụ tra cứu AI tạm thời gặp sự cố hoặc trả về dữ liệu thiếu trường bắt buộc, **Khi** hệ thống xử lý kết quả, **Thì** hệ thống từ chối hiển thị dữ liệu lỗi và thông báo thân thiện để người học thử lại.

---

### Câu Chuyện Người Dùng 2 - Quản Lý Từ Vựng Cá Nhân (Ưu tiên: P2)

Từ kết quả tra cứu (hoặc tự nhập), người học lưu từ vựng vào kho cá nhân, gắn chủ đề (ví dụ: Gia đình, Công việc, Du lịch), thêm ghi chú cá nhân và theo dõi trạng thái ghi nhớ (Mới lưu, Đang học, Đã thuộc). Người học có thể xem danh sách, tìm kiếm theo từ khóa và lọc theo chủ đề hoặc trạng thái ghi nhớ.

**Lý do ưu tiên**: Sau khi hiểu từ mới, người học cần lưu trữ có hệ thống để không bị quên và dễ dàng tìm lại khi cần.

**Kiểm thử độc lập**: Có thể kiểm thử bằng cách lưu một từ từ kết quả tra cứu, chỉnh sửa chủ đề/ghi chú, thay đổi trạng thái ghi nhớ và dùng bộ lọc để tìm lại đúng từ đó.

**Kịch bản chấp nhận**:

1. **Giả sử** người học vừa tra cứu xong một từ mới, **Khi** nhấn nút lưu từ vựng, **Thì** từ đó được lưu vào kho cá nhân với đầy đủ thông tin đã tra cứu và trạng thái mặc định là "Mới lưu".
2. **Giả sử** kho từ vựng đã có nhiều từ thuộc các chủ đề và trạng thái khác nhau, **Khi** người học nhập từ khóa tìm kiếm hoặc chọn bộ lọc chủ đề/trạng thái, **Thì** danh sách chỉ hiển thị các từ thỏa mãn điều kiện.
3. **Giả sử** người học mở chi tiết một từ đã lưu, **Khi** thêm/sửa ghi chú cá nhân, gán chủ đề mới hoặc cập nhật trạng thái ghi nhớ, **Thì** thay đổi được lưu lại và phản ánh ngay trên danh sách.
4. **Giả sử** người học lưu một từ đã tồn tại trong kho cá nhân, **Khi** xác nhận lưu, **Thì** hệ thống thông báo từ đã có trong danh sách thay vì tạo bản sao trùng lặp.

---

### Câu Chuyện Người Dùng 3 - Luyện Tập Từ Vựng Đa Dạng (Ưu tiên: P3)

Người học chọn luyện tập các từ trong kho cá nhân thông qua 5 dạng bài tập tương tác: trắc nghiệm chọn nghĩa, điền từ vào chỗ trống, đoán nghĩa từ, dịch Anh–Việt và dịch Việt–Anh. Sau mỗi câu trả lời, hệ thống hiển thị ngay đáp án đúng và giải thích ngắn gọn bằng tiếng Việt.

**Lý do ưu tiên**: Luyện tập chủ động giúp người học trình độ A1–A2 chuyển từ việc "nhận biết mặt chữ" sang "nhớ và sử dụng được từ".

**Kiểm thử độc lập**: Có thể kiểm thử bằng cách tạo một phiên luyện tập từ danh sách từ đã lưu, trả lời lần lượt các dạng câu hỏi và kiểm tra kết quả đúng/sai kèm phần giải thích.

**Kịch bản chấp nhận**:

1. **Giả sử** người học có ít nhất một số lượng từ tối thiểu trong kho cá nhân, **Khi** bắt đầu phiên luyện tập và chọn dạng bài tập (trắc nghiệm, điền từ, đoán nghĩa, dịch Anh–Việt hoặc Việt–Anh), **Thì** hệ thống sinh bộ câu hỏi phù hợp trình độ A1–A2.
2. **Giả sử** người học trả lời một câu hỏi (đúng hoặc sai), **Khi** gửi đáp án, **Thì** hệ thống hiển thị kết quả tức thì kèm đáp án chuẩn và giải thích rõ ràng bằng tiếng Việt.
3. **Giả sử** kho từ vựng của người học chưa có đủ từ để tạo bài tập trắc nghiệm nhiều lựa chọn, **Khi** chọn luyện tập, **Thì** hệ thống thông báo nhẹ nhàng số từ tối thiểu cần lưu thêm bằng tiếng Việt.

---

### Câu Chuyện Người Dùng 4 - Ôn Tập Từ Vựng Theo Lịch Thông Minh (Ưu tiên: P4)

Hệ thống tự động lên lịch ôn tập cho từng từ đã lưu dựa trên lịch sử trả lời của người học, theo dõi mức độ ghi nhớ và ưu tiên đưa những từ thường trả lời sai xuất hiện lại sớm hơn trong các phiên ôn tập.

**Lý do ưu tiên**: Người mới học rất dễ quên từ sau vài ngày; lịch ôn tập tự động và ưu tiên từ hay sai giúp tối ưu hóa thời gian học mà không cần người học tự ghi nhớ lịch.

**Kiểm thử độc lập**: Có thể kiểm thử bằng cách thực hiện một phiên ôn tập trong đó cố tình trả lời sai một từ và trả lời đúng một từ khác, sau đó kiểm tra lịch ôn tập tiếp theo và mức độ ghi nhớ được cập nhật tương ứng.

**Kịch bản chấp nhận**:

1. **Giả sử** có những từ đã đến hạn ôn tập theo lịch, **Khi** người học mở mục Ôn tập, **Thì** hệ thống hiển thị danh sách từ cần ôn với các từ thường trả lời sai được xếp ưu tiên lên trước.
2. **Giả sử** người học trả lời đúng một từ trong phiên ôn tập, **Khi** hoàn thành lượt ôn đó, **Thì** mức độ ghi nhớ của từ tăng lên và thời điểm ôn tập tiếp theo được giãn cách xa hơn.
3. **Giả sử** người học trả lời sai một từ trong phiên ôn tập, **Khi** hoàn thành lượt ôn đó, **Thì** số lần sai được ghi nhận, mức độ ghi nhớ điều chỉnh giảm/giữ nguyên và từ đó được lên lịch ôn lại sớm hơn.

---

### Câu Chuyện Người Dùng 5 - Dashboard Tổng Quan Tiến Độ Học Tập (Ưu tiên: P5)

Khi truy cập trang tổng quan (Dashboard), người học nhìn thấy ngay bức tranh toàn cảnh về việc học cá nhân: tổng số từ đã lưu, tổng số từ đã học (thuộc), số từ đang cần ôn tập hôm nay, lịch sử các hoạt động học gần đây và biểu đồ/chỉ số tiến độ học tập.

**Lý do ưu tiên**: Giúp người học duy trì động lực hàng ngày và biết ngay mình cần làm gì tiếp theo (ví dụ: nhấn vào ôn tập ngay nếu có từ đến hạn).

**Kiểm thử độc lập**: Có thể kiểm thử bằng cách thay đổi dữ liệu học tập (lưu thêm từ, hoàn thành một phiên ôn tập) và kiểm tra các chỉ số trên Dashboard cập nhật chính xác.

**Kịch bản chấp nhận**:

1. **Giả sử** người học truy cập Dashboard, **Khi** trang tải xong, **Thì** hệ thống hiển thị chính xác tổng số từ đã lưu, tổng số từ đã học, số từ cần ôn tập, lịch sử học tập gần đây và tiến độ học tập.
2. **Giả sử** người học chưa lưu từ nào (người dùng mới tinh), **Khi** mở Dashboard, **Thì** hệ thống hiển thị trạng thái trống thân thiện kèm lời nhắc bắt đầu tra cứu từ đầu tiên.

---

### Trường Hợp Biên (Edge Cases)

- **Từ tra cứu không tồn tại hoặc chứa ký tự đặc biệt/quá dài**: Hệ thống từ chối tra cứu và hướng dẫn người học nhập từ tiếng Anh hợp lệ.
- **Dữ liệu AI trả về không đầy đủ hoặc sai định dạng**: Hệ thống phát hiện qua bước kiểm tra hợp lệ, không lưu dữ liệu lỗi vào kho từ vựng và hiển thị thông báo thử lại.
- **Kho từ vựng trống khi vào Luyện tập hoặc Ôn tập**: Hệ thống hiển thị thông báo hướng dẫn người học quay lại Từ điển để lưu từ mới thay vì báo lỗi hệ thống.
- **Không có từ nào đến hạn ôn tập**: Hệ thống thông báo người học đã hoàn thành mục tiêu ôn tập hôm nay và gợi ý luyện tập tự do hoặc học từ mới.
- **Trùng lặp từ vựng khi lưu**: Ngăn lưu trùng từ giống nhau (không phân biệt chữ hoa/thường), cho phép xem hoặc cập nhật từ đã có.

## Yêu Cầu *(bắt buộc)*

### Yêu Cầu Chức Năng (Functional Requirements)

**Nhóm 1: Từ điển tiếng Anh (Tra cứu bằng AI)**
- **FR-001**: Hệ thống PHẢI cho phép người học tra cứu một từ tiếng Anh và hiển thị đầy đủ: nghĩa tiếng Việt, định nghĩa tiếng Anh đơn giản (phù hợp A1–A2), phiên âm IPA, loại từ, trình độ CEFR, câu ví dụ kèm bản dịch tiếng Việt, từ đồng nghĩa, từ trái nghĩa và các cụm từ thường đi cùng.
- **FR-002**: Hệ thống PHẢI kiểm tra tính hợp lệ và cấu trúc của mọi dữ liệu do AI tạo ra trước khi hiển thị hoặc lưu trữ vào kho từ vựng.
- **FR-003**: Toàn bộ giao tiếp với dịch vụ AI PHẢI được thực hiện an toàn ở phía máy chủ, tuyệt đối không để lộ khóa truy cập (`API Key`) ra giao diện người dùng.

**Nhóm 2: Quản lý từ vựng cá nhân**
- **FR-004**: Người học PHẢI có thể lưu từ vựng từ kết quả tra cứu (hoặc thêm thủ công) vào kho từ vựng cá nhân, đồng thời ngăn chặn lưu trùng lặp cùng một từ.
- **FR-005**: Hệ thống PHẢI hiển thị danh sách từ đã lưu và hỗ trợ tìm kiếm theo từ khóa cũng như lọc theo chủ đề, trình độ CEFR và trạng thái ghi nhớ.
- **FR-006**: Người học PHẢI có thể phân loại từ theo chủ đề, thêm/chỉnh sửa ghi chú cá nhân và cập nhật trạng thái ghi nhớ (Mới lưu, Đang học, Đã thuộc).

**Nhóm 3: Luyện tập từ vựng**
- **FR-007**: Hệ thống PHẢI hỗ trợ tạo bài luyện tập từ kho từ vựng cá nhân với 5 hình thức: câu hỏi trắc nghiệm, điền từ vào chỗ trống, đoán nghĩa từ, dịch Anh–Việt và dịch Việt–Anh.
- **FR-008**: Hệ thống PHẢI hiển thị ngay đáp án đúng và lời giải thích ngắn gọn bằng tiếng Việt sau khi người học trả lời từng câu hỏi.

**Nhóm 4: Ôn tập từ vựng**
- **FR-009**: Hệ thống PHẢI tự động tính toán và lên lịch ôn tập tiếp theo cho từng từ dựa trên kết quả trả lời của người học.
- **FR-010**: Hệ thống PHẢI theo dõi mức độ ghi nhớ (bao gồm số lần đúng/sai) của từng từ và ưu tiên hiển thị những từ thường trả lời sai lên trước trong các phiên ôn tập.

**Nhóm 5: Dashboard & Ngôn ngữ**
- **FR-011**: Dashboard PHẢI hiển thị tổng số từ đã lưu, tổng số từ đã học, số từ cần ôn tập, lịch sử học tập gần đây và tiến độ học tập.
- **FR-012**: Toàn bộ giao diện, nhãn nút bấm, thông báo lỗi và hướng dẫn PHẢI sử dụng tiếng Việt tự nhiên, rõ ràng, phù hợp cho người mới học (trình độ A1–A2).

### Phạm Vi Loại Trừ (Out of Scope cho MVP)

- Không triển khai tính năng hội thoại bằng giọng nói (Voice Chat / Speech-to-Text).
- Không triển khai tính năng mạng xã hội (kết bạn, bình luận, chia sẻ công khai).
- Không triển khai bảng xếp hạng (Leaderboard).
- Không triển khai thanh toán, gói cước hay cổng thu phí.
- Không triển khai các tính năng mở rộng ngoài học từ vựng cá nhân trong giai đoạn MVP.

### Thực Thể Chính (Key Entities)

- **Từ vựng (`Vocabulary`)**: Đại diện cho một từ tiếng Anh trong kho cá nhân; gồm từ gốc, nghĩa tiếng Việt, định nghĩa tiếng Anh đơn giản, phiên âm IPA, loại từ, trình độ CEFR, câu ví dụ & bản dịch, từ đồng nghĩa, từ trái nghĩa, cụm từ đi cùng, ghi chú cá nhân, chủ đề, trạng thái ghi nhớ, mức độ ghi nhớ, số lần đúng/sai và ngày ôn tập tiếp theo.
- **Chủ đề (`Topic`)**: Nhãn phân loại do hệ thống gợi ý sẵn hoặc người học tự tạo để nhóm các từ vựng liên quan (ví dụ: Gia đình, Mua sắm, Công việc).
- **Phiên luyện tập / Ôn tập (`StudySession`)**: Ghi nhận một lượt làm bài tập hoặc ôn tập của người học; gồm loại hình thức (luyện tập hay ôn tập), danh sách câu hỏi, câu trả lời của người học, kết quả đúng/sai và thời điểm thực hiện.
- **Lịch sử học tập (`LearningHistory`)**: Nhật ký tóm tắt các hoạt động học tập theo ngày (số từ mới đã lưu, số từ đã luyện tập/ôn tập) phục vụ thống kê trên Dashboard.

## Tiêu Chí Thành Công *(bắt buộc)*

### Kết Quả Đo Lường Được (Measurable Outcomes)

- **SC-001**: Người học trình độ A1–A2 có thể tra cứu một từ mới và lưu vào kho cá nhân hoàn chỉnh trong vòng dưới 30 giây.
- **SC-002**: 100% kết quả tra cứu từ AI được kiểm tra đầy đủ các trường thông tin bắt buộc trước khi lưu; không có bản ghi lỗi cấu trúc nào được phép lưu vào kho từ vựng.
- **SC-003**: Người học có thể tìm thấy một từ cụ thể trong kho cá nhân (bằng tìm kiếm hoặc bộ lọc chủ đề/trạng thái) trong vòng dưới 5 giây.
- **SC-004**: 100% câu hỏi luyện tập đều trả về đáp án đúng và giải thích bằng tiếng Việt ngay sau khi người học nộp câu trả lời.
- **SC-005**: Trong các phiên ôn tập, 100% từ có lịch sử trả lời sai nhiều hơn được ưu tiên xuất hiện trước các từ có tỷ lệ trả lời đúng cao trong cùng đợt đến hạn.
- **SC-006**: 100% các chỉ số trên Dashboard (tổng từ đã lưu, tổng từ đã học, số từ cần ôn tập) khớp chính xác tuyệt đối với dữ liệu thực tế sau mỗi thao tác lưu từ, luyện tập hoặc ôn tập.

## Giả Định (Assumptions)

- **Đối tượng sử dụng cá nhân**: Phiên bản MVP phục vụ một người học cá nhân trên môi trường web; chưa yêu cầu quy trình đăng ký/xác thực đa người dùng phức tạp nếu không có chỉ định thêm.
- **Kết nối mạng khi tra cứu AI**: Người học có kết nối internet ổn định khi sử dụng tính năng tra cứu từ mới bằng AI; các từ đã lưu có thể xem lại và ôn tập từ dữ liệu đã lưu trữ cục bộ.
- **Ngôn ngữ & trình độ**: Mọi nội dung giải thích, định nghĩa tiếng Anh đơn giản và câu ví dụ do AI sinh ra được định hướng ở mức từ vựng dễ hiểu tương đương trình độ CEFR A1–A2.
- **Trạng thái ghi nhớ mặc định**: Sử dụng 3 trạng thái rõ ràng cho người mới bắt đầu là "Mới lưu", "Đang học" và "Đã thuộc" kết hợp với lịch ôn tập tự động theo nguyên tắc lặp lại ngắt quãng đơn giản.

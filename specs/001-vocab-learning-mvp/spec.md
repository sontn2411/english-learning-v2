# Đặc Tả Tính Năng: Ứng Dụng Học Từ Vựng Tiếng Anh Cá Nhân (MVP)

**Nhánh tính năng**: `001-vocab-learning-mvp`

**Ngày tạo**: 2026-12-11

**Trạng thái**: Clarified

**Đầu vào**: Mô tả từ người dùng: "Ứng dụng desktop học tiếng Anh cá nhân dành cho người Việt Nam có trình độ A1-A2, tập trung vào tra cứu từ bằng AI, quản lý từ vựng cá nhân, luyện tập (hỗ trợ 2 chế độ: Hệ thống tạo ngẫu nhiên và AI tạo), ôn tập theo lịch và Dashboard trong phạm vi MVP."

## Làm Rõ Nghiệp Vụ (Clarifications)

### Phiên 2026-12-11 (Chế độ tạo bài luyện tập)
- **Cách chọn chế độ tạo bài**: Tách thành **2 tab riêng biệt** trên màn hình Tạo bài luyện tập: **Hệ thống tạo ngẫu nhiên** (mở mặc định) và **AI tạo** (vì tab Hệ thống có các tùy chọn lọc riêng).
- **Bộ lọc ở tab Hệ thống tạo ngẫu nhiên**: Gồm **Dạng bài tập** (5 dạng + Tổng hợp), **Chủ đề**, **Số câu hỏi**, **Trạng thái từ** (`Tất cả`, `Mới lưu`, `Đang học`, `Đã thuộc`) và **Trình độ** (`Tất cả`, `A1`–`C2`).
- **Xử lý dạng Điền từ vào chỗ trống ở chế độ Hệ thống**: Hệ thống tự đục lỗ từ khóa trong câu ví dụ sẵn có của từ vựng; nếu từ nào chưa có câu ví dụ phù hợp thì tự động chuyển câu đó sang dạng **Trắc nghiệm chọn nghĩa**.
- **Xử lý khi tab AI lỗi hoặc chưa cấu hình khóa truy cập**: Hiển thị **thông báo lỗi** tiếng Việt rõ ràng và giữ nguyên ở màn hình Tạo bài luyện tập (không âm thầm chuyển sang tạo ngẫu nhiên).

### Phiên 2026-12-14 (Tra cứu & lưu nhiều từ cùng lúc bằng AI)
- Q: Khi người dùng nhập danh sách nhiều từ, hệ thống gọi AI theo cách nào? → A: Không giới hạn số lượng đầu vào; hệ thống tự động tách thành từng nhóm nhỏ (8–10 từ/request AI) để xử lý lần lượt, đối chiếu danh sách và gọi bù nếu thiếu.
- Q: Chức năng đặt ở đâu và nhận đầu vào định dạng nào? → A: Tích hợp trong màn hình Từ điển qua nút chuyển chế độ (`Tra đơn` / `Tra nhiều từ`), nhận văn bản ngăn cách bởi xuống dòng hoặc dấu phẩy kèm tùy chọn nạp file `.txt`.
- Q: Xử lý từ trùng trong danh sách hoặc đã có sẵn trong kho thế nào? → A: Lọc trùng đầu vào, kiểm tra trước trong cơ sở dữ liệu và bỏ qua gọi AI cho từ đã có sẵn (gắn nhãn `"Đã có"`; nút **Lưu toàn bộ** chỉ lưu các từ mới).
- Q: Xử lý khi một vài từ lỗi hoặc không hợp lệ trong danh sách? → A: Vẫn cho phép bấm **Lưu toàn bộ** các từ tra cứu thành công; các từ lỗi được gắn nhãn rõ ràng để bỏ qua hoặc tra lại riêng.
- Q: Gán chủ đề khi bấm **Lưu toàn bộ** như thế nào? → A: AI tự động phân loại và gợi ý chủ đề phù hợp cho từng từ (ưu tiên chọn chủ đề sẵn có trong kho; nếu không khớp chủ đề nào, AI được phép đề xuất tên chủ đề mới bằng tiếng Việt ngắn gọn 1–3 từ), người học có thể chỉnh lại trước khi bấm **Lưu toàn bộ**.
- Q: Thời điểm nào chủ đề mới do AI đề xuất được tạo vào cơ sở dữ liệu? → A: Chỉ hiển thị nhãn gợi ý ở bước tra cứu và **chỉ thực sự tạo chủ đề mới vào database khi người dùng bấm Lưu / Lưu toàn bộ** (kèm kiểm tra chống trùng không phân biệt hoa/thường).

### Phiên 2026-12-14 (Mở rộng dạng câu hỏi Luyện tập)
- Q: Ngoài việc hiển thị đủ 5 dạng sẵn có lên giao diện, bổ sung thêm dạng câu hỏi nào? → A: Mở đủ 5 dạng sẵn có (`multiple_choice`, `fill_blank`, `guess_meaning`, `en_to_vi`, `vi_to_en`) và bổ sung 2 dạng mới: **Nghe phát âm (`listening`)** và **Đồng nghĩa / Trái nghĩa (`synonym_antonym`)**, cùng chế độ **Tổng hợp (`mixed`)**.
- Q: Dạng Nghe phát âm hoạt động như thế nào? → A: Phát âm trực tiếp từ tiếng Anh qua Web Speech (`en-US`) kèm nút **Nghe lại**, trả lời bằng trắc nghiệm 4 lựa chọn (100% offline ở chế độ Hệ thống).
- Q: Ở chế độ Hệ thống, nếu từ thiếu `synonyms`/`antonyms` cho dạng Đồng nghĩa / Trái nghĩa thì xử lý thế nào? → A: Tự động chuyển câu đó sang dạng **Trắc nghiệm chọn nghĩa** (nhất quán với `FR-009`).
- Q: Nút/nội dung Gợi ý (Hint) trong Luyện tập hoạt động thế nào? → A: Mỗi câu hỏi chỉ có **1 gợi ý duy nhất** (không trừ điểm) và **chỉ tự động hiển thị khi người học trả lời sai** để hỗ trợ lần thử lại.
- Q: Khi chọn sai trong Luyện tập và chấm điểm ghi nhớ từ vựng hoạt động thế nào? → A: Chọn sai sẽ khóa lựa chọn vừa sai và cho phép chọn/nhập lại (không lộ đáp án đúng ngay); trả lời đúng cộng `+1` điểm ghi nhớ (`0 → 3`), đủ `3` điểm tự động chuyển sang `Đã thuộc`, và khi tạo đề mới ưu tiên từ chưa thuộc + ít xuất hiện nhất.
- Q: Kho từ vựng tối ưu hiển thị và thao tác nhanh thế nào? → A: Tải danh sách theo dạng cuộn tải thêm (`Infinite Scroll` 25 từ/lượt), hiển thị điểm `0/3..3/3` và có nút thao tác nhanh **Học thuộc** / **Học lại** ngay trên màn hình Chi tiết từ vựng. Menu **Ôn tập** tạm thời vô hiệu hóa để phát triển sau.

### Phiên 2026-12-14 (Độ khó bài luyện tập)
- Q: Tăng độ khó bài luyện tập theo cơ chế nào? → A: Thêm tùy chọn **Độ khó** (`Dễ` / `Trung bình` / `Khó`) trên màn hình Tạo bài luyện tập: `Dễ` giữ cơ chế thân thiện; `Trung bình` lọc đáp án nhiễu cùng loại từ và AI tạo ngữ cảnh B1–B2; `Khó` ưu tiên câu gõ chữ tiếng Anh / bẫy ngữ cảnh B2–C1.
- Q: Luật làm bài ở mức Khó hoạt động thế nào? → A: Cho tối đa **1 lần thử lại** (sai lần 2 sẽ chốt sai, hiện đáp án đúng để học và sang câu tiếp), **không hiển thị gợi ý**, không giới hạn thời gian.
- Q: Khi chốt sai ở mức Khó thì điểm ghi nhớ của từ vựng xử lý thế nào? → A: Giữ nguyên `mastery_level` hiện tại (không cộng nhưng không trừ điểm).

## Kịch Bản Người Dùng & Kiểm Thử *(bắt buộc)*

### Câu Chuyện Người Dùng 1 - Tra Cứu Từ Điển Tiếng Anh Bằng AI (Ưu tiên: P1)

Người học nhập một từ tiếng Anh muốn tìm hiểu vào thanh tra cứu. Hệ thống trả về thông tin chi tiết được trình bày bằng tiếng Việt thân thiện, phù hợp với trình độ A1–A2, bao gồm: nghĩa tiếng Việt, định nghĩa tiếng Anh đơn giản, phiên âm IPA, loại từ, trình độ CEFR, câu ví dụ kèm bản dịch tiếng Việt, từ đồng nghĩa/trái nghĩa và các cụm từ thường đi cùng.

**Lý do ưu tiên**: Đây là điểm khởi đầu cốt lõi của hành trình học từ vựng; nếu không tra cứu và hiểu được từ mới một cách dễ dàng, người học không thể xây dựng kho từ vựng cá nhân.

**Kiểm thử độc lập**: Có thể kiểm thử hoàn chỉnh bằng cách nhập một từ tiếng Anh bất kỳ (ví dụ: "breakfast") và xác nhận hệ thống hiển thị đầy đủ 9 nhóm thông tin chuẩn xác, dễ hiểu cho người mới bắt đầu.

**Kịch bản chấp nhận**:

1. **Giả sử** người học đang ở màn hình Từ điển, **Khi** nhập một từ tiếng Anh hợp lệ và gửi yêu cầu tra cứu, **Thì** hệ thống hiển thị đầy đủ nghĩa tiếng Việt, định nghĩa tiếng Anh đơn giản, phiên âm IPA, loại từ, trình độ CEFR, câu ví dụ kèm bản dịch, từ đồng nghĩa, từ trái nghĩa và cụm từ thường đi cùng.
2. **Giả sử** người học nhập từ sai chính tả nhẹ hoặc có khoảng trắng thừa, **Khi** gửi yêu cầu tra cứu, **Thì** hệ thống chuẩn hóa từ khóa (hoặc gợi ý từ đúng) và thông báo rõ ràng bằng tiếng Việt nếu không tìm thấy từ hợp lệ.
3. **Giả sử** dịch vụ tra cứu AI tạm thời gặp sự cố hoặc trả về dữ liệu thiếu trường bắt buộc, **Khi** hệ thống xử lý kết quả, **Thì** hệ thống từ chối hiển thị dữ liệu lỗi và thông báo thân thiện để người học thử lại.
4. **Giả sử** người học chuyển sang chế độ **Tra nhiều từ** ở màn hình Từ điển và nhập/nạp file `.txt` danh sách tối đa 30 từ, **Khi** bấm tra cứu, **Thì** hệ thống lọc trùng, bỏ qua gọi AI cho từ đã có trong kho (gắn nhãn `"Đã có"`), chia nhóm 8–10 từ gọi AI để lấy đủ 9 nhóm thông tin kèm gợi ý chủ đề cho từng từ mới.
5. **Giả sử** danh sách tra cứu nhiều từ đã xử lý xong (kể cả khi có một vài từ lỗi được gắn nhãn riêng), **Khi** người học kiểm tra/chỉnh sửa chủ đề gợi ý và bấm **Lưu toàn bộ**, **Thì** hệ thống lưu tất cả các từ mới hợp lệ vào kho cá nhân chỉ trong một thao tác.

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

### Câu Chuyện Người Dùng 3 - Luyện Tập Từ Vựng Đa Dạng (Hệ Thống Ngẫu Nhiên & AI Tạo) (Ưu tiên: P3)

Người học chọn luyện tập các từ trong kho cá nhân thông qua 7 dạng bài tập tương tác (trắc nghiệm chọn nghĩa, điền từ vào chỗ trống, đoán nghĩa từ, dịch Anh–Việt, dịch Việt–Anh, nghe phát âm, đồng nghĩa/trái nghĩa) và chế độ Tổng hợp. Màn hình Tạo bài luyện tập chia làm 2 tab:
- **Hệ thống tạo ngẫu nhiên** (mở mặc định): Lọc từ theo Dạng bài tập, Chủ đề, Trạng thái từ (`Tất cả`, `Mới lưu`, `Đang học`, `Đã thuộc`), Trình độ (`Tất cả`, `A1`–`C2`) và Số câu hỏi để sinh đề tức thì từ dữ liệu cục bộ mà không cần gọi AI.
- **AI tạo**: Chọn Dạng bài tập, Chủ đề và Số câu hỏi để AI sinh bộ câu hỏi ngữ cảnh tự nhiên.

Khi trả lời đúng, hệ thống hiển thị giải thích ngắn gọn bằng tiếng Việt và cộng `+1` điểm ghi nhớ cho từ (`0 → 3`, đủ `3` điểm tự động thành `Đã thuộc`); khi trả lời sai, hệ thống giữ nguyên câu hỏi để người học thử lại kèm gợi ý (`hint`) duy nhất. Hệ thống cũng ghi nhận rõ nguồn tạo (**Hệ thống** hoặc **AI**) và ưu tiên chọn từ chưa thuộc, ít xuất hiện nhất để hạn chế lặp từ.

**Lý do ưu tiên**: Luyện tập chủ động giúp người học trình độ A1–A2 chuyển từ việc "nhận biết mặt chữ" sang "nhớ và sử dụng được từ", đồng thời chế độ Hệ thống tạo ngẫu nhiên đảm bảo học tập nhanh chóng, miễn phí và hoạt động ổn định cả khi không có mạng hoặc chưa cấu hình khóa AI.

**Kiểm thử độc lập**: Có thể kiểm thử bằng cách tạo bài ở tab Hệ thống với nhiều tổ hợp bộ lọc khi chưa cấu hình AI (xác nhận sinh đề và làm bài từng bước thành công), tạo bài ở tab AI khi đã cấu hình AI (và kiểm tra báo lỗi khi AI lỗi), rồi kiểm tra nhãn nguồn tạo trong Lịch sử luyện tập.

**Kịch bản chấp nhận**:

1. **Giả sử** người học mở màn hình Luyện tập và có ít nhất 3 từ phù hợp trong kho, **Khi** màn hình mở lần đầu, **Thì** tab **Hệ thống tạo ngẫu nhiên** được chọn mặc định với đầy đủ bộ lọc (Dạng bài tập, Chủ đề, Trạng thái từ, Trình độ, Số câu hỏi).
2. **Giả sử** người học chọn bộ lọc bất kỳ ở tab Hệ thống và bấm bắt đầu, **Khi** có ít nhất 3 từ khớp điều kiện lọc, **Thì** hệ thống lấy ngẫu nhiên tối đa theo số câu đã chọn, tự sinh câu hỏi cùng đáp án nhiễu từ kho từ vựng và chuyển sang màn hình làm bài từng bước.
3. **Giả sử** người học chọn dạng **Điền từ vào chỗ trống** (hoặc **Tổng hợp**) ở tab Hệ thống, **Khi** từ được chọn có câu ví dụ tiếng Anh chứa từ khóa, **Thì** hệ thống tự đục lỗ từ khóa làm câu hỏi điền từ; nếu từ đó chưa có câu ví dụ phù hợp, hệ thống tự động chuyển câu đó sang dạng **Trắc nghiệm chọn nghĩa**.
4. **Giả sử** người học chuyển sang tab **AI tạo** với dịch vụ AI đã cấu hình hợp lệ và kho có ít nhất 3 từ phù hợp, **Khi** bấm bắt đầu, **Thì** hệ thống gọi AI sinh bộ câu hỏi phù hợp trình độ A1–A2 và chuyển sang màn hình làm bài từng bước.
5. **Giả sử** khóa truy cập AI chưa cấu hình hoặc quá trình gọi AI gặp lỗi/hết thời gian chờ ở tab **AI tạo**, **Khi** bấm bắt đầu, **Thì** hệ thống giữ nguyên ở màn hình Tạo bài luyện tập, hiển thị **thông báo lỗi** tiếng Việt rõ ràng và không âm thầm chuyển sang chế độ tạo ngẫu nhiên.
6. **Giả sử** bộ lọc hoặc kho từ vựng có ít hơn 3 từ phù hợp ở bất kỳ chế độ nào, **Khi** bấm bắt đầu luyện tập, **Thì** hệ thống hiển thị **thông báo lỗi** tiếng Việt nêu rõ số lượng từ hiện có và yêu cầu tối thiểu 3 từ.
7. **Giả sử** người học trả lời một câu hỏi ở bất kỳ chế độ nào, **Khi** chọn/gõ sai thì hệ thống khóa lựa chọn sai, hiện gợi ý (`hint`) và cho thử lại; **Khi** trả lời đúng thì hiển thị lời giải thích tiếng Việt và cộng `+1` điểm ghi nhớ cho từ đó (đủ `3` điểm tự động chuyển `Đã thuộc`).
8. **Giả sử** người học đã hoàn thành hoặc tạo bài từ tab Hệ thống hoặc tab AI, **Khi** xem **Lịch sử luyện tập** hoặc thông tin bài làm, **Thì** bài luyện tập thể hiện rõ nguồn tạo (**Hệ thống** hoặc **AI**).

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

Khi truy cập màn hình tổng quan (Dashboard), người học nhìn thấy ngay bức tranh toàn cảnh về việc học cá nhân: tổng số từ đã lưu, tổng số từ đã học (thuộc), số từ đang cần ôn tập hôm nay, lịch sử các hoạt động học gần đây và biểu đồ/chỉ số tiến độ học tập.

**Lý do ưu tiên**: Giúp người học duy trì động lực hàng ngày và biết ngay mình cần làm gì tiếp theo (ví dụ: nhấn vào ôn tập ngay nếu có từ đến hạn).

**Kiểm thử độc lập**: Có thể kiểm thử bằng cách thay đổi dữ liệu học tập (lưu thêm từ, hoàn thành một phiên ôn tập) và kiểm tra các chỉ số trên Dashboard cập nhật chính xác.

**Kịch bản chấp nhận**:

1. **Giả sử** người học truy cập Dashboard, **Khi** màn hình tải xong, **Thì** hệ thống hiển thị chính xác tổng số từ đã lưu, tổng số từ đã học, số từ cần ôn tập, lịch sử học tập gần đây và tiến độ học tập.
2. **Giả sử** người học chưa lưu từ nào (người dùng mới tinh), **Khi** mở Dashboard, **Thì** hệ thống hiển thị trạng thái trống thân thiện kèm lời nhắc bắt đầu tra cứu từ đầu tiên.

---

### Trường Hợp Biên (Edge Cases)

- **Từ tra cứu không tồn tại hoặc chứa ký tự đặc biệt/quá dài**: Hệ thống từ chối tra cứu và hướng dẫn người học nhập từ tiếng Anh hợp lệ.
- **Dữ liệu AI trả về không đầy đủ hoặc sai định dạng**: Hệ thống phát hiện qua bước kiểm tra hợp lệ, không lưu dữ liệu lỗi vào kho từ vựng và hiển thị thông báo thử lại.
- **Kho từ vựng trống hoặc dưới 3 từ phù hợp khi vào Luyện tập**: Hệ thống hiển thị thông báo tiếng Việt hướng dẫn người học lưu thêm từ mới để đạt tối thiểu 3 từ thay vì báo lỗi hệ thống.
- **Không đủ 4 từ khớp bộ lọc để tạo 4 đáp án nhiễu**: Khi bộ lọc (Chủ đề, Trạng thái từ, Trình độ) chỉ có đúng 3 từ (đạt ngưỡng tối thiểu) nhưng câu hỏi trắc nghiệm cần 4 lựa chọn, hệ thống lấy thêm đáp án nhiễu từ các từ khác trong toàn bộ kho từ vựng để đảm bảo mỗi câu trắc nghiệm luôn có đủ tối đa 4 lựa chọn không trùng nghĩa.
- **Chế độ tạo bài không hợp lệ**: Nếu yêu cầu tạo bài gửi chế độ khác Hệ thống ngẫu nhiên hoặc AI, hệ thống trả về thông báo lỗi hợp lệ và không tạo bài tập rỗng.
- **Chuyển tab trên màn hình Luyện tập**: Chuyển qua lại giữa tab Hệ thống và tab AI không làm tải lại toàn bộ màn hình và giữ nguyên trạng thái Lịch sử luyện tập bên cạnh.
- **Kho từ vựng trống hoặc không có từ nào đến hạn ôn tập**: Hệ thống thông báo người học đã hoàn thành mục tiêu ôn tập hôm nay (hoặc hướng dẫn quay lại Từ điển nếu kho trống) và gợi ý luyện tập tự do hoặc học từ mới.
- **Trùng lặp từ vựng khi lưu**: Ngăn lưu trùng từ giống nhau (không phân biệt chữ hoa/thường), cho phép xem hoặc cập nhật từ đã có.
- **Tra cứu nhiều từ vượt giới hạn hoặc lỗi một phần**: Từ chối nếu vượt quá ngưỡng tối đa (~30 từ/lượt) với thông báo tiếng Việt rõ ràng; nếu một vài từ trong danh sách bị lỗi hoặc không hợp lệ, vẫn giữ kết quả các từ thành công để người học bấm **Lưu toàn bộ**.

## Yêu Cầu *(bắt buộc)*

### Yêu Cầu Chức Năng (Functional Requirements)

**Nhóm 1: Từ điển tiếng Anh (Tra cứu bằng AI)**
- **FR-001**: Hệ thống PHẢI cho phép người học tra cứu một từ tiếng Anh và hiển thị đầy đủ: nghĩa tiếng Việt, định nghĩa tiếng Anh đơn giản (phù hợp A1–A2), phiên âm IPA, loại từ, trình độ CEFR, câu ví dụ kèm bản dịch tiếng Việt, từ đồng nghĩa, từ trái nghĩa và các cụm từ thường đi cùng.
- **FR-002**: Hệ thống PHẢI kiểm tra tính hợp lệ và cấu trúc của mọi dữ liệu do AI tạo ra trước khi hiển thị hoặc lưu trữ vào kho từ vựng.
- **FR-003**: Toàn bộ giao tiếp với dịch vụ AI PHẢI được thực hiện an toàn ở tầng xử lý nền (backend) của ứng dụng desktop, tuyệt đối không để lộ khóa truy cập (`API Key`) ra lớp giao diện người dùng.
- **FR-016**: Màn hình Từ điển PHẢI hỗ trợ chế độ **Tra nhiều từ** (nhập văn bản ngăn cách bởi xuống dòng/dấu phẩy hoặc nạp file `.txt`, không giới hạn cứng số lượng), tự lọc trùng, bỏ qua gọi AI cho từ đã có trong kho (gắn nhãn `"Đã có"`), và tự động tách nhóm 8–10 từ/lần gọi AI để lấy đủ thông tin kèm chủ đề gợi ý (ưu tiên chọn từ danh sách chủ đề hiện có; nếu không khớp, AI có thể đề xuất tên chủ đề mới bằng tiếng Việt ngắn gọn 1–3 từ).
- **FR-017**: Sau khi tra cứu nhiều từ hoàn tất, giao diện PHẢI hiển thị kết quả từng từ (gồm cả nhãn lỗi riêng cho từ thất bại và nhãn chủ đề mới nếu có mà không hủy toàn bộ lượt tra), cho phép chỉnh lại chủ đề gợi ý và cung cấp nút **Lưu toàn bộ** để tự động tạo các chủ đề mới còn thiếu (chống trùng hoa/thường) rồi lưu đồng loạt các từ mới hợp lệ vào kho cá nhân.

**Nhóm 2: Quản lý từ vựng cá nhân**
- **FR-004**: Người học PHẢI có thể lưu từ vựng từ kết quả tra cứu (hoặc thêm thủ công) vào kho từ vựng cá nhân, đồng thời ngăn chặn lưu trùng lặp cùng một từ.
- **FR-005**: Hệ thống PHẢI hiển thị danh sách từ đã lưu theo cơ chế cuộn tải thêm (`Infinite Scroll`, `25` từ/lượt), hiển thị điểm ghi nhớ (`0/3`–`3/3`) và hỗ trợ tìm kiếm theo từ khóa cũng như lọc theo chủ đề, trình độ CEFR và trạng thái ghi nhớ.
- **FR-006**: Người học PHẢI có thể phân loại từ theo chủ đề, thêm/chỉnh sửa ghi chú cá nhân, bật form chỉnh sửa khi cần và thao tác nhanh bằng nút **Học thuộc** / **Học lại** để cập nhật trạng thái ghi nhớ (`Mới lưu`, `Đang học`, `Đã thuộc`).

**Nhóm 3: Luyện tập từ vựng (Hệ thống ngẫu nhiên & AI tạo)**
- **FR-007**: Giao diện Tạo bài luyện tập PHẢI cung cấp 2 tab/nguồn riêng biệt: **Hệ thống tạo ngẫu nhiên** (mặc định) và **AI tạo**, hiển thị đầy đủ 7 dạng bài (trắc nghiệm chọn nghĩa, điền từ vào chỗ trống, đoán nghĩa từ định nghĩa, dịch Anh–Việt dạng 4 lựa chọn, dịch Việt–Anh, nghe phát âm, đồng nghĩa/trái nghĩa) cùng chế độ **Tổng hợp**.
- **FR-008**: Tab **Hệ thống tạo ngẫu nhiên** PHẢI hỗ trợ lọc theo Dạng bài tập, Chủ đề, Trạng thái từ (`Tất cả`, `Mới lưu`, `Đang học`, `Đã thuộc`), Trình độ (`Tất cả`, `A1`–`C2`) và Số câu hỏi; đồng thời sinh câu hỏi hoàn toàn từ dữ liệu từ vựng cục bộ mà không gọi dịch vụ AI bên ngoài (dạng **Nghe phát âm** phát trực tiếp qua Web Speech `en-US` kèm nút Nghe lại).
- **FR-009**: Trong chế độ **Hệ thống tạo ngẫu nhiên**, khi sinh câu hỏi **Điền từ vào chỗ trống**, hệ thống PHẢI ưu tiên đục lỗ từ khóa trong câu ví dụ có sẵn của từ vựng; nếu từ vựng không có câu ví dụ chứa từ khóa phù hợp (hoặc thiếu `synonyms`/`antonyms` ở dạng **Đồng nghĩa / Trái nghĩa**), hệ thống PHẢI tự động chuyển câu đó sang dạng **Trắc nghiệm chọn nghĩa**.
- **FR-010**: Tab **AI tạo** PHẢI gọi dịch vụ AI để sinh câu hỏi; nếu AI chưa cấu hình hoặc xảy ra lỗi, hệ thống PHẢI trả về **thông báo lỗi** tiếng Việt rõ ràng và KHÔNG tự động chuyển sang chế độ tạo ngẫu nhiên.
- **FR-011**: Cả hai chế độ ĐỀU PHẢI kiểm tra ngưỡng tối thiểu 3 từ vựng phù hợp trước khi tạo đề (hiển thị **thông báo lỗi** tiếng Việt nếu không đủ từ), ưu tiên chọn các từ chưa thuộc và ít xuất hiện nhất trong lịch sử luyện tập, lưu rõ nguồn tạo (**Hệ thống** hoặc **AI**), cho phép thử lại khi trả lời sai (không lộ đáp án đúng ngay), hiển thị giải thích tiếng Việt khi trả lời đúng và cộng `+1` điểm ghi nhớ (`0 → 3`, đủ `3` điểm chuyển `Đã thuộc`).
- **FR-018**: Mỗi câu hỏi luyện tập PHẢI có tối đa 1 gợi ý (`hint`) duy nhất (không trừ điểm); gợi ý này PHẢI ẩn khi mới vào câu và chỉ tự động hiển thị ngay khi người học trả lời sai để hỗ trợ lần chọn/nhập lại.
- **FR-019**: Màn hình Tạo bài luyện tập PHẢI hỗ trợ chọn **Độ khó** (`easy` Dễ, `medium` Trung bình, `hard` Khó): ở mức `medium`/`hard`, chế độ Hệ thống ưu tiên đáp án nhiễu cùng loại từ (`part_of_speech`), chế độ AI sinh ngữ cảnh nâng cao (B1–C1); riêng mức `hard` giới hạn tối đa `1` lần thử lại (sai lần 2 chốt sai và giữ nguyên `mastery_level`) và ẩn gợi ý (`hint`).

**Nhóm 4: Ôn tập từ vựng** *(Menu Ôn tập tạm thời vô hiệu hóa trên giao diện để phát triển hoàn thiện ở giai đoạn sau)*
- **FR-012**: Hệ thống PHẢI tự động tính toán và lên lịch ôn tập tiếp theo cho từng từ dựa trên kết quả trả lời của người học.
- **FR-013**: Hệ thống PHẢI theo dõi mức độ ghi nhớ (bao gồm số lần đúng/sai) của từng từ và ưu tiên hiển thị những từ thường trả lời sai lên trước trong các phiên ôn tập.

**Nhóm 5: Dashboard & Ngôn ngữ**
- **FR-014**: Dashboard PHẢI hiển thị tổng số từ đã lưu, tổng số từ đã học, số từ cần ôn tập, lịch sử học tập gần đây và tiến độ học tập.
- **FR-015**: Toàn bộ giao diện, nhãn nút bấm, thông báo lỗi và hướng dẫn PHẢI sử dụng tiếng Việt tự nhiên, rõ ràng, phù hợp cho người mới học (trình độ A1–A2).

### Phạm Vi Loại Trừ (Out of Scope cho MVP)

- Không triển khai tính năng hội thoại bằng giọng nói (Voice Chat / Speech-to-Text).
- Không triển khai tính năng mạng xã hội (kết bạn, bình luận, chia sẻ công khai).
- Không triển khai bảng xếp hạng (Leaderboard).
- Không triển khai thanh toán, gói cước hay cổng thu phí.
- Không triển khai các tính năng mở rộng ngoài học từ vựng cá nhân trong giai đoạn MVP.

### Thực Thể Chính (Key Entities)

- **Từ vựng (`Vocabulary`)**: Đại diện cho một từ tiếng Anh trong kho cá nhân; gồm từ gốc, nghĩa tiếng Việt, định nghĩa tiếng Anh đơn giản, phiên âm IPA, loại từ, trình độ CEFR, câu ví dụ & bản dịch, từ đồng nghĩa, từ trái nghĩa, cụm từ đi cùng, ghi chú cá nhân, chủ đề, trạng thái ghi nhớ, mức độ ghi nhớ, số lần đúng/sai và ngày ôn tập tiếp theo.
- **Chủ đề (`Topic`)**: Nhãn phân loại do hệ thống gợi ý sẵn hoặc người học tự tạo để nhóm các từ vựng liên quan (ví dụ: Gia đình, Mua sắm, Công việc).
- **Bài luyện tập (`PracticeQuiz`)**: Đại diện cho một bài luyện tập được tạo bởi **Hệ thống tạo ngẫu nhiên** hoặc **AI tạo**, lưu nguồn tạo và bộ lọc nguồn đã dùng (Chủ đề, Trạng thái từ, Trình độ, Dạng bài tập, Số câu hỏi).
- **Phiên luyện tập / Ôn tập (`StudySession`)**: Ghi nhận một lượt làm bài tập hoặc ôn tập của người học; gồm loại hình thức (luyện tập hay ôn tập), nguồn tạo (nếu là luyện tập), danh sách câu hỏi, câu trả lời của người học, kết quả đúng/sai và thời điểm thực hiện.
- **Lịch sử học tập (`LearningHistory`)**: Nhật ký tóm tắt các hoạt động học tập theo ngày (số từ mới đã lưu, số từ đã luyện tập/ôn tập) phục vụ thống kê trên Dashboard.

## Tiêu Chí Thành Công *(bắt buộc)*

### Kết Quả Đo Lường Được (Measurable Outcomes)

- **SC-001**: Người học trình độ A1–A2 có thể tra cứu một từ mới và lưu vào kho cá nhân hoàn chỉnh trong vòng dưới 30 giây.
- **SC-002**: 100% kết quả tra cứu từ AI được kiểm tra đầy đủ các trường thông tin bắt buộc trước khi lưu; không có bản ghi lỗi cấu trúc nào được phép lưu vào kho từ vựng.
- **SC-003**: Người học có thể tìm thấy một từ cụ thể trong kho cá nhân (bằng tìm kiếm hoặc bộ lọc chủ đề/trạng thái) trong vòng dưới 5 giây.
- **SC-004**: Chế độ **Hệ thống tạo ngẫu nhiên** tạo xong bộ câu hỏi 3–10 câu và chuyển sang màn hình làm bài gần như tức thì (dưới `300ms`, không phụ thuộc mạng/AI); 100% câu hỏi ở mọi dạng bài (kể cả khi từ thiếu câu ví dụ ở dạng điền từ) đều hợp lệ và trả về đáp án đúng kèm giải thích tiếng Việt ngay sau khi nộp đáp án.
- **SC-005**: 100% trường hợp thiếu từ (< 3 từ khớp bộ lọc) hoặc lỗi AI ở tab AI đều hiển thị thông báo lỗi rõ ràng mà không gây treo ứng dụng hay chuyển hướng sai.
- **SC-006**: Trong các phiên ôn tập, 100% từ có lịch sử trả lời sai nhiều hơn được ưu tiên xuất hiện trước các từ có tỷ lệ trả lời đúng cao trong cùng đợt đến hạn.
- **SC-007**: 100% các chỉ số trên Dashboard (tổng từ đã lưu, tổng từ đã học, số từ cần ôn tập) khớp chính xác tuyệt đối với dữ liệu thực tế sau mỗi thao tác lưu từ, luyện tập hoặc ôn tập.

## Giả Định (Assumptions)

- **Đối tượng sử dụng cá nhân**: Phiên bản MVP phục vụ một người học cá nhân trên ứng dụng máy tính (desktop); chưa yêu cầu quy trình đăng ký/xác thực đa người dùng phức tạp nếu không có chỉ định thêm.
- **Hoạt động cục bộ & kết nối mạng khi dùng AI**: Người học có kết nối internet ổn định khi sử dụng tính năng tra cứu từ mới hoặc tạo bài luyện tập bằng AI; các từ đã lưu có thể xem lại, luyện tập bằng chế độ Hệ thống tạo ngẫu nhiên và ôn tập từ dữ liệu lưu trữ cục bộ.
- **Ngôn ngữ & trình độ**: Mọi nội dung giải thích, định nghĩa tiếng Anh đơn giản và câu ví dụ do AI sinh ra được định hướng ở mức từ vựng dễ hiểu tương đương trình độ CEFR A1–A2.
- **Trạng thái ghi nhớ mặc định**: Sử dụng 3 trạng thái rõ ràng cho người mới bắt đầu là "Mới lưu", "Đang học" và "Đã thuộc" kết hợp với lịch ôn tập tự động theo nguyên tắc lặp lại ngắt quãng đơn giản.
- **Luồng làm bài dùng chung**: Luồng làm bài và nộp đáp án từng câu được dùng chung cho cả bài tập do Hệ thống tạo và AI tạo trên ứng dụng desktop.

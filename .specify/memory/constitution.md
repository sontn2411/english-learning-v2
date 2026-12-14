<!--
Sync Impact Report:
- Version change: 2.0.0 -> 2.0.1
- Modified principles: None
- Added sections: None
- Removed sections: None
- Follow-up TODOs: None (đã chốt Tauri v2 cho UI Desktop)
-->

# Bộ Nguyên Tắc Phát Triển Dự Án English Learning V2

## Nguyên Tắc Cốt Lõi (Core Principles)

### I. Kiến trúc đơn giản, dễ bảo trì và mở rộng
Mọi thiết kế và triển khai PHẢI ưu tiên sự đơn giản (KISS, YAGNI), tuyệt đối tránh thiết kế quá phức tạp (`over-engineering`) hoặc trừu tượng hóa sớm khi chưa có nhu cầu thực tế. Mã nguồn PHẢI được tổ chức theo cấu trúc module rõ ràng (`commands`/`handlers`, `services`, `repositories`, `models`, `ui`) để bất kỳ thành viên nào cũng có thể đọc hiểu, bảo trì và mở rộng tính năng mới một cách an toàn.

### II. Tách biệt nghiệp vụ, dữ liệu và dịch vụ AI
Hệ thống BẮT BUỘC phải tách biệt rõ ràng 3 lớp trách nhiệm:
- **Lớp nghiệp vụ (`Business/Domain Layer`)**: Chứa quy tắc học tập, tiến độ từ vựng, logic ôn tập; KHÔNG phụ thuộc trực tiếp vào chi tiết cài đặt của cơ sở dữ liệu hay nhà cung cấp AI cụ thể.
- **Lớp dữ liệu (`Data/Repository Layer`)**: Đảm nhiệm việc đọc/ghi dữ liệu cục bộ và ánh xạ mô hình lưu trữ.
- **Lớp dịch vụ AI (`AI Service Layer`)**: Đóng gói toàn bộ giao tiếp với mô hình/API AI bên ngoài (gọi API, prompt, xử lý timeout/retry) và trả về dữ liệu chuẩn hóa cho lớp nghiệp vụ.

### III. Kiểm tra dữ liệu AI trước khi lưu (NON-NEGOTIABLE)
Mọi dữ liệu do AI tạo ra (từ vựng, phiên âm, nghĩa tiếng Việt, ví dụ minh họa, giải thích ngữ pháp) BẮT BUỘC phải đi qua bước kiểm tra tính hợp lệ (`Schema Validation`) về cấu trúc, kiểu dữ liệu, trường bắt buộc và nội dung an toàn trước khi lưu vào hệ thống hoặc hiển thị cho người dùng. Hệ thống PHẢI có cơ chế từ chối lưu hoặc xử lý lỗi rõ ràng khi dữ liệu AI trả về không đạt chuẩn.

### IV. Bảo mật API Key và thông tin nhạy cảm (NON-NEGOTIABLE)
Tuyệt đối KHÔNG để `API Key`, token bí mật hoặc thông tin xác thực xuất hiện ở lớp giao diện người dùng (`UI/Frontend`), payload giao tiếp giữa UI và Backend, hay được đóng gói cứng vào tệp thực thi phát hành. Mọi tích hợp với dịch vụ AI PHẢI thực hiện qua `Rust Backend` và nạp khóa bí mật từ cấu hình môi trường cục bộ (`.env` hoặc lưu trữ cấu hình an toàn của hệ điều hành), đồng thời đảm bảo tệp chứa bí mật không bao giờ bị đưa lên hệ thống quản lý mã nguồn (Git).

### V. Kiểm thử cho các nghiệp vụ quan trọng
Các nghiệp vụ cốt lõi (tính toán tiến độ học, thuật toán ôn tập từ vựng, kiểm tra đáp án, validate dữ liệu từ AI, xử lý dữ liệu người học) PHẢI có kiểm thử tự động (`Unit Test` và/hoặc `Integration Test`). Mọi thay đổi đối với các nghiệp vụ này PHẢI chạy qua bộ kiểm thử và đạt 100% trước khi được xem là hoàn thành.

### VI. Ưu tiên trải nghiệm học từ vựng cho người mới bắt đầu
Là ứng dụng học tiếng Anh cá nhân dành cho người Việt Nam, mọi tính năng học tập PHẢI ưu tiên sự dễ hiểu, trực quan và giảm tải nhận thức (`cognitive load`) cho người mới bắt đầu. Giao diện và hướng dẫn sử dụng hoàn toàn bằng tiếng Việt tự nhiên; nội dung từ vựng cần trình bày rõ ràng (từ, loại từ, phiên âm, nghĩa tiếng Việt ngắn gọn, câu ví dụ gần gũi kèm bản dịch) để người học tiếp thu nhanh và duy trì thói quen ôn tập.

## Ràng buộc Công nghệ & Bảo mật

- **Kiến trúc nền tảng**: Ứng dụng **Desktop** hoạt động cục bộ (`local-first`), ưu tiên tốc độ phản hồi nhanh và khả năng ôn tập ổn định ngay cả khi không có mạng (ngoại trừ bước tra cứu/tạo bài bằng AI).
- **Backend**: Sử dụng **Rust** làm tầng xử lý nền (`Backend`) đảm nhiệm toàn bộ nghiệp vụ, lưu trữ dữ liệu cục bộ, kiểm tra hợp lệ dữ liệu (`Schema Validation`) và giao tiếp an toàn với dịch vụ AI.
- **Giao diện Desktop (`UI Layer`)**: Sử dụng **Tauri v2** với lớp giao diện Web UI gọn nhẹ (HTML/CSS/TypeScript), giao tiếp với `Rust Backend` thông qua Tauri IPC (`invoke` commands) và tránh phụ thuộc các thư viện frontend cồng kềnh không cần thiết.
- **An toàn hiển thị & đầu vào**: Mọi dữ liệu đầu vào từ người dùng và dữ liệu phản hồi từ AI PHẢI được kiểm tra hợp lệ ở `Rust Backend` trước khi lưu hoặc hiển thị; lớp Web UI trên WebView PHẢI xử lý escape/sanitize nội dung hiển thị để phòng chống XSS.
- **Quản lý cấu hình**: Mọi biến môi trường đều phải được khai báo mẫu trong `.env.example` (không chứa giá trị bí mật thật).

## Quy trình Phát triển & Kiểm soát Chất lượng

- Mọi tính năng mới đều phải đối chiếu với 6 nguyên tắc cốt lõi trước khi lập kế hoạch và viết mã.
- Trong quá trình kiểm tra mã nguồn (`Code Review` / `Quality Gate`), BẮT BUỘC xác minh:
  1. Không có `API Key` hay secret nào bị lộ ra lớp `UI` hoặc nhúng cứng trong mã nguồn/binary.
  2. Dữ liệu từ AI đã được kiểm tra (`validate`) chặt chẽ ở Rust Backend trước khi lưu trữ.
  3. Nghiệp vụ quan trọng đã có kiểm thử tự động (`cargo test`) đi kèm và chạy thành công.
  4. Giải pháp giữ được sự đơn giản, tách bạch đúng lớp, không `over-engineering`.

## Quản trị Hiến pháp (Governance)

Bộ nguyên tắc này là tài liệu quy chuẩn cao nhất cho mọi quyết định kỹ thuật và sản phẩm của dự án **English Learning V2**. Mọi ngoại lệ hoặc sự phức tạp tăng thêm đều phải được giải trình lý do rõ ràng.

Việc sửa đổi bộ nguyên tắc tuân theo quy tắc đánh phiên bản `Semantic Versioning` (`MAJOR.MINOR.PATCH`):
- **MAJOR**: Thay đổi hoặc loại bỏ nguyên tắc gây ảnh hưởng không tương thích ngược với quy chuẩn hiện tại.
- **MINOR**: Bổ sung nguyên tắc mới hoặc mở rộng đáng kể hướng dẫn thực thi.
- **PATCH**: Chỉnh sửa câu chữ, làm rõ ngữ nghĩa hoặc sửa lỗi chính tả mà không thay đổi bản chất quy tắc.

**Version**: 2.0.1 | **Ratified**: 2026-12-11 | **Last Amended**: 2026-12-14

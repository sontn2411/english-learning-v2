<!--
Sync Impact Report:
- Version change: (template) -> 1.0.0
- Modified principles:
  - [PRINCIPLE_1_NAME] -> I. Kiến trúc đơn giản, dễ bảo trì và mở rộng
  - [PRINCIPLE_2_NAME] -> II. Tách biệt nghiệp vụ, dữ liệu và dịch vụ AI
  - [PRINCIPLE_3_NAME] -> III. Kiểm tra dữ liệu AI trước khi lưu (NON-NEGOTIABLE)
  - [PRINCIPLE_4_NAME] -> IV. Bảo mật API Key và thông tin nhạy cảm (NON-NEGOTIABLE)
  - [PRINCIPLE_5_NAME] -> V. Kiểm thử cho các nghiệp vụ quan trọng
  - Added: VI. Ưu tiên trải nghiệm học từ vựng cho người mới bắt đầu
- Added sections:
  - Ràng buộc Công nghệ & Bảo mật
  - Quy trình Phát triển & Kiểm soát Chất lượng
- Removed sections: None
- Follow-up TODOs: None
-->

# Bộ Nguyên Tắc Phát Triển Dự Án English Learning V2

## Nguyên Tắc Cốt Lõi (Core Principles)

### I. Kiến trúc đơn giản, dễ bảo trì và mở rộng
Mọi thiết kế và triển khai PHẢI ưu tiên sự đơn giản (KISS, YAGNI), tuyệt đối tránh thiết kế quá phức tạp (`over-engineering`) hoặc trừu tượng hóa sớm khi chưa có nhu cầu thực tế. Mã nguồn PHẢI được tổ chức theo cấu trúc module rõ ràng (`routes`, `controllers`, `services`, `repositories`, `views`) để bất kỳ thành viên nào cũng có thể đọc hiểu, bảo trì và mở rộng tính năng mới một cách an toàn.

### II. Tách biệt nghiệp vụ, dữ liệu và dịch vụ AI
Hệ thống BẮT BUỘC phải tách biệt rõ ràng 3 lớp trách nhiệm:
- **Lớp nghiệp vụ (`Business/Domain Layer`)**: Chứa quy tắc học tập, tiến độ từ vựng, logic ôn tập; KHÔNG phụ thuộc trực tiếp vào chi tiết cài đặt của cơ sở dữ liệu hay nhà cung cấp AI cụ thể.
- **Lớp dữ liệu (`Data/Repository Layer`)**: Đảm nhiệm việc đọc/ghi dữ liệu và ánh xạ mô hình lưu trữ.
- **Lớp dịch vụ AI (`AI Service Layer`)**: Đóng gói toàn bộ giao tiếp với mô hình/API AI bên ngoài (gọi API, prompt, xử lý timeout/retry) và trả về dữ liệu chuẩn hóa cho lớp nghiệp vụ.

### III. Kiểm tra dữ liệu AI trước khi lưu (NON-NEGOTIABLE)
Mọi dữ liệu do AI tạo ra (từ vựng, phiên âm, nghĩa tiếng Việt, ví dụ minh họa, giải thích ngữ pháp) BẮT BUỘC phải đi qua bước kiểm tra tính hợp lệ (`Schema Validation`) về cấu trúc, kiểu dữ liệu, trường bắt buộc và nội dung an toàn trước khi lưu vào hệ thống hoặc hiển thị cho người dùng. Hệ thống PHẢI có cơ chế từ chối lưu hoặc xử lý lỗi rõ ràng khi dữ liệu AI trả về không đạt chuẩn.

### IV. Bảo mật API Key và thông tin nhạy cảm (NON-NEGOTIABLE)
Tuyệt đối KHÔNG để `API Key`, token bí mật hoặc thông tin xác thực xuất hiện ở `Frontend` (file `.njk`, JavaScript phía client, HTML render ra trình duyệt hoặc payload API trả về client). Mọi tích hợp với dịch vụ AI PHẢI thực hiện qua `Backend` và nạp khóa bí mật từ biến môi trường (`.env`), đồng thời đảm bảo `.env` không bao giờ bị đưa lên hệ thống quản lý mã nguồn (Git).

### V. Kiểm thử cho các nghiệp vụ quan trọng
Các nghiệp vụ cốt lõi (tính toán tiến độ học, thuật toán ôn tập từ vựng, kiểm tra đáp án, validate dữ liệu từ AI, xử lý dữ liệu người học) PHẢI có kiểm thử tự động (`Unit Test` và/hoặc `Integration Test`). Mọi thay đổi đối với các nghiệp vụ này PHẢI chạy qua bộ kiểm thử và đạt 100% trước khi được xem là hoàn thành.

### VI. Ưu tiên trải nghiệm học từ vựng cho người mới bắt đầu
Là ứng dụng học tiếng Anh cá nhân dành cho người Việt Nam, mọi tính năng học tập PHẢI ưu tiên sự dễ hiểu, trực quan và giảm tải nhận thức (`cognitive load`) cho người mới bắt đầu. Giao diện và hướng dẫn sử dụng hoàn toàn bằng tiếng Việt tự nhiên; nội dung từ vựng cần trình bày rõ ràng (từ, loại từ, phiên âm, nghĩa tiếng Việt ngắn gọn, câu ví dụ gần gũi kèm bản dịch) để người học tiếp thu nhanh và duy trì thói quen ôn tập.

## Ràng buộc Công nghệ & Bảo mật

- **Ngăn xếp công nghệ (`Tech Stack`)**: Dự án sử dụng Node.js, Express và Nunjucks (`.njk`) theo hướng Server-Side Rendering (`SSR`) gọn nhẹ, hạn chế phụ thuộc vào các framework frontend phức tạp không cần thiết.
- **An toàn hiển thị & đầu vào**: Giữ nguyên cơ chế `autoescape: true` của Nunjucks để phòng chống XSS; mọi dữ liệu đầu vào từ người dùng phải được kiểm tra hợp lệ ở `Backend`.
- **Quản lý cấu hình**: Mọi biến môi trường đều phải được khai báo mẫu trong `.env.example` (không chứa giá trị bí mật thật).

## Quy trình Phát triển & Kiểm soát Chất lượng

- Mọi tính năng mới đều phải đối chiếu với 6 nguyên tắc cốt lõi trước khi lập kế hoạch và viết mã.
- Trong quá trình kiểm tra mã nguồn (`Code Review` / `Quality Gate`), BẮT BUỘC xác minh:
  1. Không có `API Key` hay secret nào bị lộ ra `Frontend`.
  2. Dữ liệu từ AI đã được kiểm tra (`validate`) trước khi lưu trữ.
  3. Nghiệp vụ quan trọng đã có kiểm thử tự động đi kèm và chạy thành công.
  4. Giải pháp giữ được sự đơn giản, tách bạch đúng lớp, không `over-engineering`.

## Quản trị Hiến pháp (Governance)

Bộ nguyên tắc này là tài liệu quy chuẩn cao nhất cho mọi quyết định kỹ thuật và sản phẩm của dự án **English Learning V2**. Mọi ngoại lệ hoặc sự phức tạp tăng thêm đều phải được giải trình lý do rõ ràng.

Việc sửa đổi bộ nguyên tắc tuân theo quy tắc đánh phiên bản `Semantic Versioning` (`MAJOR.MINOR.PATCH`):
- **MAJOR**: Thay đổi hoặc loại bỏ nguyên tắc gây ảnh hưởng không tương thích ngược với quy chuẩn hiện tại.
- **MINOR**: Bổ sung nguyên tắc mới hoặc mở rộng đáng kể hướng dẫn thực thi.
- **PATCH**: Chỉnh sửa câu chữ, làm rõ ngữ nghĩa hoặc sửa lỗi chính tả mà không thay đổi bản chất quy tắc.

**Version**: 1.0.0 | **Ratified**: 2026-12-11 | **Last Amended**: 2026-12-11

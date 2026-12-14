# Implementation Plan: Ứng Dụng Học Từ Vựng Tiếng Anh Cá Nhân Desktop (MVP)

**Branch**: `001-vocab-learning-mvp` | **Date**: 2026-12-14 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-vocab-learning-mvp/spec.md`

## Summary

Xây dựng ứng dụng desktop học từ vựng tiếng Anh cá nhân (trình độ A1–A2) trên nền tảng **Tauri v2** với **Rust Backend** và **Web UI gọn nhẹ (HTML/CSS/TypeScript)**. Toàn bộ dữ liệu từ vựng, chủ đề, bài luyện tập (2 chế độ: **Hệ thống tạo ngẫu nhiên** và **AI tạo**), lịch ôn tập thông minh và thống kê Dashboard được lưu trữ cục bộ trong **SQLite (`rusqlite`)**; giao tiếp dịch vụ AI và kiểm tra hợp lệ dữ liệu được thực hiện hoàn toàn ở Rust Backend để bảo mật tuyệt đối khóa truy cập (`API Key`).

## Technical Context

**Language/Version**: Rust (Edition 2021, môi trường hiện tại `rustc 1.98.1`) + TypeScript (ES2022)

**Primary Dependencies**: Tauri v2 (`tauri`), `rusqlite` (`bundled`), `reqwest`, `tokio`, `serde`, `serde_json`, `dotenvy`, `rand`, `chrono`, Vite (bundler cho Web UI)

**Storage**: SQLite cục bộ lưu tại thư mục `app_data_dir()` của hệ điều hành

**Testing**: `cargo test` (Unit Test & Integration Test cho các service nghiệp vụ, validation dữ liệu AI, thuật toán ôn tập và sinh đề hệ thống)

**Target Platform**: Desktop (Windows 10/11 là mục tiêu chính, tương thích macOS/Linux qua Tauri v2)

**Project Type**: desktop-app (Tauri v2: Rust Backend + WebView UI)

**Performance Goals**: Sinh đề chế độ **Hệ thống tạo ngẫu nhiên** `< 300ms`; tìm kiếm/lọc kho từ cá nhân `< 100ms`; giao diện phản hồi mượt ở 60 fps

**Constraints**: Hoạt động cục bộ (`local-first`) cho quản lý từ, luyện tập hệ thống, ôn tập và Dashboard; không lộ `API Key` ra WebView UI; toàn bộ giao diện và thông báo dùng tiếng Việt tự nhiên cho người mới bắt đầu

**Scale/Scope**: Ứng dụng cá nhân 1 người dùng, quy mô kho từ cá nhân vài nghìn từ, 5 màn hình chính (Dashboard, Từ điển AI, Kho từ vựng, Luyện tập 2 chế độ, Ôn tập theo lịch) + Cài đặt khóa AI

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Kiến trúc đơn giản, dễ bảo trì và mở rộng**: ĐẠT — Dùng cấu trúc module phẳng, rõ ràng trong `src-tauri/src/` (`commands/`, `services/`, `repositories/`, `models/`), UI dùng HTML/CSS/TS + Vite không kéo theo framework phức tạp.
- **II. Tách biệt nghiệp vụ, dữ liệu và dịch vụ AI**: ĐẠT — Tách riêng `services/` (logic học tập, luyện tập, ôn tập), `repositories/` (SQLite), `ai_service.rs` (giao tiếp HTTP AI).
- **III. Kiểm tra dữ liệu AI trước khi lưu (NON-NEGOTIABLE)**: ĐẠT — Mọi dữ liệu tra cứu từ điển và câu hỏi luyện tập do AI sinh ra đều phải qua bước `Schema Validation` trong Rust trước khi trả UI hoặc ghi SQLite.
- **IV. Bảo mật API Key và thông tin nhạy cảm (NON-NEGOTIABLE)**: ĐẠT — `API Key` chỉ nằm trong `.env` / `app_config_dir()` do Rust quản lý; UI chỉ nhận trạng thái `configured: bool`.
- **V. Kiểm thử cho các nghiệp vụ quan trọng**: ĐẠT — Thiết kế sẵn `cargo test` cho validation AI, sinh đề hệ thống (bao gồm đục lỗ `fill_blank` & fallback), thuật toán ôn tập và tính toán Dashboard.
- **VI. Ưu tiên trải nghiệm học từ vựng cho người mới bắt đầu**: ĐẠT — Toàn bộ nhãn, giải thích, thông báo lỗi bằng tiếng Việt tự nhiên, giữ nguyên thiết kế trực quan từ `demo/` và `assets/`.

*Re-check post-Phase 1*: Đã đối chiếu `data-model.md` và `contracts/tauri-ipc-v1.md`, không có vi phạm Hiến pháp `v2.0.1`.

## Project Structure

### Documentation (this feature)

```text
specs/001-vocab-learning-mvp/
├── plan.md              # Kế hoạch triển khai này
├── research.md          # Phase 0: Quyết định kiến trúc & kỹ thuật
├── data-model.md        # Phase 1: Lược đồ SQLite & quy tắc validate
├── quickstart.md        # Phase 1: Hướng dẫn chạy & kiểm chứng
├── contracts/
│   └── tauri-ipc-v1.md  # Phase 1: Hợp đồng Tauri IPC commands
└── tasks.md             # Phase 2: Danh sách task (/speckit-tasks)
```

### Source Code (repository root)

```text
src-tauri/
├── Cargo.toml
├── tauri.conf.json
└── src/
    ├── main.rs
    ├── lib.rs
    ├── error.rs                 # AppError chuẩn hóa trả về UI
    ├── models/                  # Struct dữ liệu & DTO (serde)
    │   ├── mod.rs
    │   ├── vocabulary.rs
    │   ├── practice.rs
    │   └── dashboard.rs
    ├── repositories/            # Tầng truy cập SQLite (rusqlite)
    │   ├── mod.rs
    │   ├── db.rs                # Khởi tạo & migration schema
    │   ├── vocabulary_repo.rs
    │   ├── practice_repo.rs
    │   └── history_repo.rs
    ├── services/                # Tầng nghiệp vụ & AI
    │   ├── mod.rs
    │   ├── ai_service.rs        # Gọi API AI + Schema Validation
    │   ├── vocabulary_service.rs
    │   ├── practice_service.rs  # Sinh đề Hệ thống (<300ms) & AI
    │   ├── review_service.rs    # Lịch ôn tập & ưu tiên từ hay sai
    │   └── dashboard_service.rs
    └── commands/                # Tauri #[tauri::command] handlers
        ├── mod.rs
        ├── dictionary.rs          # Tra đơn (lookup_word) & tra nhiều từ (lookup_words_batch)
        ├── vocabulary.rs          # Quản lý từ, chủ đề & lưu hàng loạt (save_vocabularies_batch)
        ├── practice.rs
        ├── review.rs
        └── settings.rs

src/                             # Web UI (HTML/CSS/TypeScript + Vite)
├── index.html
├── main.ts
├── api/
│   └── tauriClient.ts           # Wrapper gọi invoke() typed
├── pages/                       # 5 màn hình chính + Cài đặt
│   ├── dashboard.ts
│   ├── dictionary.ts
│   ├── vocabulary.ts
│   ├── practice.ts              # 2 tab: Hệ thống tạo & AI tạo
│   └── review.ts
├── components/                  # Toast/thông báo, modal, thẻ từ
├── utils/
│   └── sanitize.ts              # Escape/sanitize tránh XSS
└── styles/

assets/                          # Tài nguyên hình ảnh sẵn có (.webp)
```

**Structure Decision**: Chọn cấu trúc **Tauri v2 Desktop** tiêu chuẩn (`src-tauri/` cho Rust Backend + `src/` cho Web UI nhẹ qua Vite), phản ánh chính xác 3 lớp trách nhiệm của Hiến pháp mà không phát sinh thêm project hoặc microservice phụ.

## Complexity Tracking

Không có ngoại lệ hay vi phạm Hiến pháp cần giải trình.

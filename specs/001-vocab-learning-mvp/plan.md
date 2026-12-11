# Kế Hoạch Triển Khai Kỹ Thuật: Ứng Dụng Học Từ Vựng Tiếng Anh Cá Nhân (MVP)

**Nhánh**: `001-vocab-learning-mvp` | **Ngày**: 2026-12-11 | **Đặc tả**: [spec.md](file:///c:/sweetsoft/projects/english-learning-v2/specs/001-vocab-learning-mvp/spec.md)

**Đầu vào**: Tài liệu đặc tả tại `specs/001-vocab-learning-mvp/spec.md` và bộ nguyên tắc tại `.specify/memory/constitution.md`.

## Tóm Tắt (Summary)

Xây dựng ứng dụng web học từ vựng tiếng Anh cá nhân cho người Việt Nam trình độ A1–A2 theo kiến trúc **Modular Monolith** (Node.js + Express.js + ES Modules), kết hợp **Nunjucks** (SSR), **Tailwind CSS + Vanilla JS** ở giao diện, **Turso (libSQL) + Drizzle ORM** ở tầng dữ liệu, và **Google Gemini (`@google/genai`)** được cô lập qua lớp `AiProvider` có **Zod validation** và **DB caching**. Toàn bộ thuật toán lên lịch ôn tập là xác định (deterministic), tách biệt hoàn toàn khỏi AI, và được bảo vệ bằng **Vitest + Supertest**.

## Bối Cảnh Kỹ Thuật (Technical Context)

**Ngôn ngữ / Phiên bản**: Node.js `v24.18.0` (ES Modules — `"type": "module"` trong `package.json`; mã nguồn khởi tạo ban đầu sẽ được chuyển sang `import/export`)

**Thư viện chính**:
- Backend & Template: `express`, `nunjucks`, `dotenv`, `express-rate-limit`
- Database & ORM: `@libsql/client`, `drizzle-orm`, `drizzle-kit`
- AI & Validation: `@google/genai`, `zod`
- Frontend: `tailwindcss` (CLI build) + Vanilla JavaScript

**Lưu trữ**: Turso (`libSQL`) — dùng `file:./data/local.db` cho dev/test và `libsql://...` + `TURSO_AUTH_TOKEN` cho staging/production

**Kiểm thử**: `vitest` + `supertest` (Unit Test cho thuật toán ôn tập, Zod validation, service logic; Integration Test cho REST API `/api/v1`)

**Nền tảng mục tiêu**: Web Server (Linux/Windows container hoặc Node.js host)

**Loại dự án**: Modular Monolith Web Application (SSR Nunjucks + REST API `/api/v1`)

**Mục tiêu hiệu năng**:
- Phản hồi SSR và API đọc dữ liệu (có index) dưới `200ms`
- Tra cứu từ điển có cache dưới `50ms`; gọi Gemini lần đầu có timeout tối đa `15.000ms` (retry tối đa 2 lần cho lỗi tạm thời)

**Ràng buộc bảo mật & vận hành**:
- Validate toàn bộ input người dùng và output từ Gemini bằng Zod
- Rate limiting cho `/api/v1` (riêng các endpoint AI giới hạn chặt hơn: `20 req / 15 phút`)
- Tuyệt đối không để `GEMINI_API_KEY` hay `TURSO_AUTH_TOKEN` lọt ra frontend
- Không để AI tự quyết định lịch ôn tập; lịch ôn tính bằng thuật toán xác định
- Kiểm soát dung lượng bản ghi và có script backup/phục hồi Turso

**Phạm vi / Quy mô**: Ứng dụng cá nhân MVP gồm 5 module nghiệp vụ chính (`dictionary`, `vocabulary`, `quiz`, `review`, `dashboard`), 10 bảng quan hệ trên Turso.

## Kiểm Tra Hiến Pháp (Constitution Check)

*CỔNG KIỂM TRA: Đã đối chiếu trước Phase 0 và xác nhận lại sau thiết kế Phase 1.*

| Nguyên tắc Hiến pháp | Trạng thái | Cách đáp ứng trong thiết kế |
| :--- | :--- | :--- |
| **I. Kiến trúc đơn giản, dễ bảo trì và mở rộng** | ĐẠT | Dùng Modular Monolith theo 5 domain (`Controller -> Service -> Repository -> DB`), SSR Nunjucks + Vanilla JS + Tailwind CSS, không dùng framework SPA nặng nề. |
| **II. Tách biệt nghiệp vụ, dữ liệu và dịch vụ AI** | ĐẠT | Business Service chỉ giao tiếp qua `AiProvider` interface (`src/modules/ai/`) và `Repository` (`*.repository.js`), không import trực tiếp `@google/genai` hay Drizzle query thô. |
| **III. Kiểm tra dữ liệu AI trước khi lưu (NON-NEGOTIABLE)** | ĐẠT | Mọi output từ Gemini dùng Structured Output và đi qua Zod schema (`dictionaryEntryAiSchema`, `quizQuestionsAiSchema`, `answerExplanationAiSchema`) trước khi lưu DB. |
| **IV. Bảo mật API Key và thông tin nhạy cảm (NON-NEGOTIABLE)** | ĐẠT | Toàn bộ biến nhạy cảm đọc từ `process.env` qua `src/config/env.js` (validate bằng Zod khi boot). Frontend chỉ gọi `/api/v1/*`, không chứa key. |
| **V. Kiểm thử cho các nghiệp vụ quan trọng** | ĐẠT | Bắt buộc Vitest Unit Test cho `review.service` (lịch ôn tập, ưu tiên từ sai), `ai` Zod schema, `dictionary.service` (cache/fallback) và Supertest cho `/api/v1/*`. |
| **VI. Trải nghiệm từ vựng cho người mới bắt đầu** | ĐẠT | Giao diện 100% tiếng Việt, giải thích và ví dụ mức A1–A2, 3 trạng thái ghi nhớ trực quan (`Mới lưu`, `Đang học`, `Đã thuộc`). |

## Cấu Trúc Dự Án (Project Structure)

### Tài liệu thiết kế (Feature Documentation)

```text
specs/001-vocab-learning-mvp/
├── spec.md              # Đặc tả tính năng (/speckit-specify)
├── plan.md              # Kế hoạch kỹ thuật (/speckit-plan)
├── research.md          # Nghiên cứu & quyết định kiến trúc (Phase 0)
├── data-model.md        # Thiết kế CSDL Turso/Drizzle & Migration (Phase 1)
├── quickstart.md        # Hướng dẫn cài đặt & kiểm chứng E2E (Phase 1)
├── contracts/
│   └── api-v1.md        # Hợp đồng REST API /api/v1 & SSR routes (Phase 1)
└── checklists/
    └── requirements.md  # Bảng kiểm tra chất lượng đặc tả
```

### Mã nguồn (Repository Root — ES Modules Modular Monolith)

```text
drizzle/
└── migrations/                   # Các file SQL migration sinh bởi drizzle-kit
src/
├── config/
│   └── env.js                    # Nạp & validate biến môi trường bằng Zod
├── db/
│   ├── client.js                 # Khởi tạo @libsql/client & Drizzle instance
│   ├── migrate.js                # Script chạy migration
│   ├── seed.js                   # Seed chủ đề mặc định (idempotent)
│   └── schema/                   # Định nghĩa bảng Drizzle ORM (dictionary, vocabulary, quiz, review, stats)
├── middleware/
│   ├── validate.middleware.js    # Middleware validate req.body/query/params bằng Zod
│   ├── rateLimit.middleware.js   # Giới hạn tốc độ chung & riêng cho AI endpoints
│   └── error.middleware.js       # Chuẩn hóa lỗi JSON / SSR 404 & 500
├── modules/
│   ├── ai/
│   │   ├── ai.provider.js        # Interface/Contract cho AI Provider
│   │   ├── gemini.provider.js    # Cài đặt @google/genai (Structured Output, timeout, retry)
│   │   └── ai.schemas.js         # Zod schemas kiểm tra dữ liệu AI trả về
│   ├── dictionary/
│   │   ├── dictionary.routes.js
│   │   ├── dictionary.controller.js
│   │   ├── dictionary.service.js
│   │   └── dictionary.repository.js
│   ├── vocabulary/
│   │   ├── vocabulary.routes.js
│   │   ├── vocabulary.controller.js
│   │   ├── vocabulary.service.js
│   │   └── vocabulary.repository.js
│   ├── quiz/
│   │   ├── quiz.routes.js
│   │   ├── quiz.controller.js
│   │   ├── quiz.service.js
│   │   └── quiz.repository.js
│   ├── review/
│   │   ├── review.routes.js
│   │   ├── review.controller.js
│   │   ├── review.service.js     # Thuật toán lên lịch ôn tập xác định (không dùng AI)
│   │   └── review.repository.js
│   └── dashboard/
│       ├── dashboard.routes.js
│       ├── dashboard.controller.js
│       ├── dashboard.service.js
│       └── dashboard.repository.js
├── routes/
│   ├── web.routes.js             # SSR Nunjucks routes (/, /dictionary, /vocabulary, /practice, /review)
│   └── apiV1.routes.js           # Tổng hợp REST API dưới tiền tố /api/v1
├── views/                        # Nunjucks templates (.njk) với Tailwind CSS
│   ├── layouts/
│   ├── partials/
│   └── pages/
├── app.js                        # Cấu hình Express, Nunjucks, middlewares, routes
└── server.js                     # Điểm khởi chạy ứng dụng

public/
├── css/                          # input.css & output.css (Tailwind CLI)
└── js/                           # Vanilla JS cho tương tác từng trang

tests/
├── unit/                         # Vitest unit tests (review algorithm, AI Zod validation, services)
└── integration/                  # Supertest integration tests cho /api/v1/*
```

**Quyết định cấu trúc**: Sử dụng **Single Project Modular Monolith** với thư mục `src/modules/<domain>` để tách biệt rõ nghiệp vụ (`*.service.js`), truy cập dữ liệu (`*.repository.js`), điều phối HTTP (`*.controller.js`) và AI Provider (`src/modules/ai/`).

## Thiết Kế Bổ Sung Về AI, Bảo Mật & Hiệu Năng

1. **AI Provider Layer (`src/modules/ai/`)**:
   - Hỗ trợ 3 phương thức chính trên `AiProvider`: `lookupWord(word)`, `generateQuizQuestions(vocabList, questionType, count)`, `explainAnswer(question, userAnswer)`.
   - Dùng Structured Output (`responseMimeType: "application/json"`, `responseSchema`) của `@google/genai` kết hợp `ai.schemas.js` (Zod) để đảm bảo output hợp lệ trước khi lưu DB.
   - Timeout (`AI_TIMEOUT_MS = 15000`), retry tối đa 2 lần với exponential backoff cho lỗi mạng/429/5xx, và cache từ điển qua bảng `dictionary_entries`.
2. **Database & Tối ưu truy vấn**:
   - Sử dụng các chỉ mục (`idx_user_vocab_review_queue`, `idx_user_vocab_word`, `idx_user_vocab_status`, `idx_user_vocab_topic`) và phân trang bắt buộc (`limit/offset`) cho danh sách lớn.
   - Chi tiết bảng, khóa chính, khóa ngoại, unique constraints, migration và backup/phục hồi xem tại [data-model.md](file:///c:/sweetsoft/projects/english-learning-v2/specs/001-vocab-learning-mvp/data-model.md).

## Theo Dõi Độ Phức Tạp (Complexity Tracking)

Không có vi phạm Hiến pháp nào. Toàn bộ các lớp (`Controller`, `Service`, `Repository`, `AiProvider`) đều được yêu cầu trực tiếp bởi Hiến pháp và đặc tả dự án, giữ mức độ đơn giản tối đa cho MVP.

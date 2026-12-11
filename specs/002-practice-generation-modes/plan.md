# Implementation Plan: Chế độ tạo bài luyện tập (Hệ thống ngẫu nhiên & AI)

**Branch**: `002-practice-generation-modes` | **Date**: 2026-12-11 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `specs/002-practice-generation-modes/spec.md`

## Summary

Tách màn hình tạo bài luyện tập (`/practice`) thành **2 tab riêng biệt**:
1. **Hệ thống tạo ngẫu nhiên** (tab mặc định): Lọc từ vựng theo `topicId`, `memorizationStatus` (`all | new | learning | mastered`), `cefrLevel` (`all | A1..C2`), chọn ngẫu nhiên theo `questionCount` và tự sinh bộ câu hỏi + đáp án nhiễu từ chính kho từ vựng & câu ví dụ trong SQLite (không gọi AI). Riêng dạng `fill_blank`, nếu từ chưa có câu ví dụ phù hợp thì tự động fallback sang `multiple_choice`.
2. **AI tạo**: Giữ form gọn (`questionType`, `topicId`, `questionCount`), gọi `aiProvider.generateQuizQuestions(...)`. Nếu AI chưa cấu hình API key hoặc lỗi/timeout thì **không** âm thầm fallback sang ngẫu nhiên mà trả về lỗi qua cơ chế **Toast** sẵn có.

Cả hai chế độ đều lưu `generationMode` (`'system' | 'ai'`) vào bảng `quizzes` để hiển thị rõ nhãn nguồn tạo trong Lịch sử luyện tập và thẻ thông tin bài làm, đồng thời tái sử dụng nguyên vẹn luồng làm bài từng bước (`GET /practice/attempts/:attemptId`, `POST /practice/attempts/:attemptId/answer`).

## Technical Context

**Language/Version**: Node.js (ESM), JavaScript  
**Primary Dependencies**: Express, Nunjucks (`.njk`), Drizzle ORM (`better-sqlite3`), Zod, Tailwind CSS  
**Storage**: SQLite (`quizzes`, `quiz_questions`, `quiz_options`, `user_vocabularies`, `dictionary_entries`, `dictionary_examples`)  
**Testing**: Vitest + Supertest (`npm test`)  
**Target Platform**: Web SSR (Desktop & Landscape Mobile)  
**Project Type**: Monolithic SSR Web App (`routes`, `controllers`, `services`, `repositories`, `views`)  
**Performance Goals**: Chế độ Hệ thống tạo đề dưới `300ms` (thuần truy vấn SQLite + xử lý in-memory)  
**Constraints**: Không lộ API key ra frontend; không có lỗi/cảnh báo inline làm xô layout (dùng Toast); giữ `h-full overflow-hidden` trên `/practice`.  
**Scale/Scope**: Kho từ vựng cá nhân (hàng chục đến hàng nghìn từ)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

1. **I. Kiến trúc đơn giản (KISS/YAGNI)**: Mở rộng trực tiếp trong `quiz` module (`quiz.controller.js`, `quiz.service.js`, `quiz.repository.js`) và `practice.njk`, không tạo microservice hay abstraction thừa. -> **PASS**
2. **II. Tách biệt nghiệp vụ, dữ liệu và dịch vụ AI**:
   - `QuizRepository`: Truy vấn lọc từ vựng theo `topicId`, `status`, `level` kèm `examples` và pool đáp án nhiễu; lưu `generationMode`.
   - `QuizService`: Chứa pure helper sinh câu hỏi ngẫu nhiên từ kho (`buildSystemQuizQuestions`) và điều phối nhánh `mode === 'system'` vs `mode === 'ai'`.
   - `AiProvider`: Chỉ được gọi khi `mode === 'ai'`. -> **PASS**
3. **III. Kiểm tra dữ liệu AI trước khi lưu**: Giữ nguyên bước validate dữ liệu từ `aiProvider` (và kiểm tra `mode === 'ai'` báo lỗi rõ ràng nếu AI fail). -> **PASS**
4. **IV. Bảo mật API Key**: Toàn bộ gọi AI và đọc biến môi trường nằm ở backend. -> **PASS**
5. **V. Kiểm thử cho nghiệp vụ quan trọng**: Bổ sung unit test cho `buildSystemQuizQuestions` (5 dạng bài + fallback `fill_blank` + lọc `status`/`level`) và integration test cho `POST /practice/generate` cả `mode=system` và `mode=ai`. -> **PASS**
6. **VI. Trải nghiệm học từ vựng cho người mới bắt đầu**: Giao diện tiếng Việt tự nhiên, mặc định mở tab Hệ thống chạy tức thì, thông báo lỗi qua Toast. -> **PASS**

## Project Structure

### Documentation (this feature)

```text
specs/002-practice-generation-modes/
├── plan.md              # Kế hoạch triển khai này
├── research.md          # Phân tích kỹ thuật & quyết định thiết kế
├── data-model.md        # Thay đổi schema & mô hình lọc/sinh câu hỏi
├── quickstart.md        # Hướng dẫn chạy & kiểm thử nhanh
└── contracts/
    └── api-v2.md        # Contract form/route POST /practice/generate
```

### Source Code (repository root)

```text
src/
├── db/
│   └── schema/quiz.schema.js          # Thêm cột generationMode ('system' | 'ai')
├── modules/quiz/
│   ├── quiz.controller.js             # Mở rộng generateQuizSchema (mode, status, level)
│   ├── quiz.service.js                # Tách nhánh system vs ai + logic sinh câu hỏi ngẫu nhiên
│   └── quiz.repository.js             # Lọc vocab theo status/level, join examples, lấy distractor pool
├── views/pages/
│   └── practice.njk                   # 2 tab riêng biệt (Hệ thống mặc định, AI tạo) + badge nguồn
public/js/
└── practice.js                        # Chuyển tab client-side mượt mà (không reload trang)
tests/
├── unit/quiz.service.test.js          # Test sinh đề ngẫu nhiên & fallback fill_blank
└── integration/practice.routes.test.js # Test POST /practice/generate cho cả mode=system và mode=ai
```

**Structure Decision**: Giữ nguyên cấu trúc module hiện hành của dự án, chỉ bổ sung logic trong module `quiz`, schema `quiz.schema.js`, view `practice.njk` và `public/js/practice.js`.

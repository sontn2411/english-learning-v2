import { callCommand } from "../api/tauriClient";
import { mountQuizRunner, type PracticeQuizDetailDto } from "../components/quizRunner";
import { showToast } from "../components/toast";
import { escapeHtml } from "../utils/sanitize";
import type { TopicDto } from "./vocabulary";

interface PracticeHistoryItemDto {
  quizId: number;
  title: string;
  generationMode: "system" | "ai";
  questionType: string;
  questionCount: number;
  correctCount: number;
  createdAt: string;
}

export function mountPracticePage(root: HTMLElement): void {
  let activeMode: "system" | "ai" = "system";

  root.innerHTML = `
    <section class="page-stack" id="practice-shell">
      <div class="practice-layout">
        <div class="card page-stack">
          <div>
            <h2 style="margin: 0;">Tạo bài luyện tập</h2>
            <p class="muted-text" style="margin: 4px 0 0;">
              Chọn chế độ Hệ thống tạo ngẫu nhiên từ kho cá nhân hoặc AI tạo câu hỏi theo ngữ cảnh.
            </p>
          </div>

          <div class="tab-bar" role="tablist">
            <button type="button" class="tab-btn active" data-mode="system">Hệ thống tạo ngẫu nhiên</button>
            <button type="button" class="tab-btn" data-mode="ai">AI tạo</button>
          </div>

          <form id="practice-create-form" class="page-stack">
            <label class="field-label">
              Dạng bài tập
              <select id="practice-type" class="input">
                <option value="multiple_choice">Trắc nghiệm chọn nghĩa</option>
                <option value="fill_blank">Điền từ vào chỗ trống</option>
                <option value="guess_meaning">Đoán nghĩa từ</option>
                <option value="en_to_vi">Dịch Anh–Việt</option>
                <option value="vi_to_en">Dịch Việt–Anh</option>
                <option value="mixed">Tổng hợp</option>
              </select>
            </label>

            <label class="field-label">
              Chủ đề
              <select id="practice-topic" class="input">
                <option value="">Tất cả chủ đề</option>
              </select>
            </label>

            <div id="system-only-filters" class="two-col-grid">
              <label class="field-label">
                Trạng thái từ
                <select id="practice-status" class="input">
                  <option value="all">Tất cả</option>
                  <option value="new">Mới lưu</option>
                  <option value="learning">Đang học</option>
                  <option value="mastered">Đã thuộc</option>
                </select>
              </label>
              <label class="field-label">
                Trình độ CEFR
                <select id="practice-level" class="input">
                  <option value="all">Tất cả</option>
                  <option value="A1">A1</option>
                  <option value="A2">A2</option>
                  <option value="B1">B1</option>
                  <option value="B2">B2</option>
                  <option value="C1">C1</option>
                  <option value="C2">C2</option>
                </select>
              </label>
            </div>

            <label class="field-label">
              Số câu hỏi
              <select id="practice-count" class="input">
                <option value="3">3 câu</option>
                <option value="5" selected>5 câu</option>
                <option value="10">10 câu</option>
              </select>
            </label>

            <button id="btn-start-practice" type="submit" class="btn btn-primary">
              Bắt đầu luyện tập
            </button>
          </form>
        </div>

        <div class="card page-stack">
          <h3 style="margin: 0;">Lịch sử luyện tập</h3>
          <div id="practice-history-list" class="page-stack"></div>
        </div>
      </div>
    </section>
  `;

  const shell = document.getElementById("practice-shell")!;
  const tabButtons = shell.querySelectorAll<HTMLButtonElement>(".tab-btn[data-mode]");
  const systemFilters = document.getElementById("system-only-filters")!;
  const topicSelect = document.getElementById("practice-topic") as HTMLSelectElement;
  const historyList = document.getElementById("practice-history-list")!;
  const form = document.getElementById("practice-create-form") as HTMLFormElement;
  const startBtn = document.getElementById("btn-start-practice") as HTMLButtonElement;

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.mode as "system" | "ai";
      activeMode = mode;
      tabButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      systemFilters.style.display = mode === "system" ? "grid" : "none";
    });
  });

  async function loadTopicsAndHistory(): Promise<void> {
    try {
      const [topics, history] = await Promise.all([
        callCommand<TopicDto[]>("list_topics"),
        callCommand<PracticeHistoryItemDto[]>("list_practice_history", { limit: 15 }),
      ]);

      topicSelect.innerHTML =
        `<option value="">Tất cả chủ đề</option>` +
        topics.map((t) => `<option value="${t.id}">${escapeHtml(t.name)} (${t.wordCount})</option>`).join("");

      if (history.length === 0) {
        historyList.innerHTML = `<div class="muted-text">Chưa có bài luyện tập nào.</div>`;
      } else {
        historyList.innerHTML = history
          .map(
            (h) => `
              <div class="history-item">
                <div>
                  <div class="dict-word-row">
                    <strong>${escapeHtml(h.title)}</strong>
                    <span class="badge ${h.generationMode === "system" ? "badge-level" : "badge-pos"}">
                      ${h.generationMode === "system" ? "Hệ thống" : "AI"}
                    </span>
                  </div>
                  <div class="muted-text">Đúng ${h.correctCount}/${h.questionCount} câu</div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" data-open-quiz="${h.quizId}">
                  Xem / Làm tiếp
                </button>
              </div>
            `,
          )
          .join("");

        historyList.querySelectorAll<HTMLButtonElement>("button[data-open-quiz]").forEach((b) => {
          b.addEventListener("click", async () => {
            const quizId = Number(b.dataset.openQuiz);
            try {
              const detail = await callCommand<PracticeQuizDetailDto>("get_practice_quiz", { quizId });
              mountQuizRunner(root, detail, () => mountPracticePage(root));
            } catch (err) {
              showToast(err instanceof Error ? err.message : "Không mở được bài luyện tập.", "error");
            }
          });
        });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Lỗi tải dữ liệu luyện tập.", "error");
    }
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    startBtn.disabled = true;
    startBtn.textContent = activeMode === "system" ? "Đang tạo đề..." : "Đang gọi AI tạo đề...";

    const topicVal = topicSelect.value;
    const statusVal = (document.getElementById("practice-status") as HTMLSelectElement).value;
    const levelVal = (document.getElementById("practice-level") as HTMLSelectElement).value;
    const questionType = (document.getElementById("practice-type") as HTMLSelectElement).value;
    const questionCount = Number((document.getElementById("practice-count") as HTMLSelectElement).value);

    try {
      const quiz = await callCommand<PracticeQuizDetailDto>("create_practice_quiz", {
        request: {
          mode: activeMode,
          questionType,
          topicId: topicVal ? Number(topicVal) : null,
          status: activeMode === "system" ? statusVal : null,
          level: activeMode === "system" ? levelVal : null,
          questionCount,
        },
      });
      mountQuizRunner(root, quiz, () => mountPracticePage(root));
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Không thể tạo bài luyện tập.",
        "error",
      );
    } finally {
      startBtn.disabled = false;
      startBtn.textContent = "Bắt đầu luyện tập";
    }
  });

  void loadTopicsAndHistory();
}

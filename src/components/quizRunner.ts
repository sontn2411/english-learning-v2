import { callCommand } from "../api/tauriClient";
import { showToast } from "./toast";
import { escapeHtml } from "../utils/sanitize";

export interface PracticeQuestionDto {
  id: number;
  vocabularyId: number | null;
  questionType: string;
  prompt: string;
  options: string[];
  userAnswer: string | null;
  isCorrect: boolean | null;
  correctAnswer: string | null;
  explanationVi: string | null;
  orderIndex: number;
}

export interface PracticeQuizDetailDto {
  id: number;
  title: string;
  generationMode: "system" | "ai";
  questionType: string;
  questionCount: number;
  createdAt: string;
  questions: PracticeQuestionDto[];
}

interface SubmitPracticeAnswerResponse {
  isCorrect: boolean;
  correctAnswer: string;
  explanationVi: string;
  quizCompleted: boolean;
}

const QUESTION_TYPE_LABELS: Record<string, string> = {
  multiple_choice: "Trắc nghiệm chọn nghĩa",
  fill_blank: "Điền từ vào chỗ trống",
  guess_meaning: "Đoán nghĩa từ",
  en_to_vi: "Dịch Anh–Việt",
  vi_to_en: "Dịch Việt–Anh",
  mixed: "Tổng hợp",
};

/** Giao diện làm bài luyện tập từng bước dùng chung cho chế độ Hệ thống và AI. */
export function mountQuizRunner(
  container: HTMLElement,
  initialQuiz: PracticeQuizDetailDto,
  onExit: () => void,
): void {
  const quiz = initialQuiz;
  const firstUnanswered = quiz.questions.findIndex((q) => q.userAnswer === null);
  let currentIndex = firstUnanswered >= 0 ? firstUnanswered : 0;

  function renderStep(): void {
    const q = quiz.questions[currentIndex];
    if (!q) {
      renderSummary();
      return;
    }

    const modeBadge =
      quiz.generationMode === "system"
        ? `<span class="badge badge-level">Hệ thống</span>`
        : `<span class="badge badge-pos">AI</span>`;

    const isAnswered = q.userAnswer !== null;
    const hasOptions = q.options.length > 0;

    const answerInputHtml = hasOptions
      ? `<div class="quiz-options">
          ${q.options
            .map(
              (opt, idx) => `
                <button
                  type="button"
                  class="quiz-option-btn ${
                    isAnswered && q.correctAnswer === opt
                      ? "option-correct"
                      : isAnswered && q.userAnswer === opt && !q.isCorrect
                        ? "option-wrong"
                        : ""
                  }"
                  data-option="${escapeHtml(opt)}"
                  ${isAnswered ? "disabled" : ""}
                >
                  <span class="option-index">${String.fromCharCode(65 + idx)}.</span>
                  <span>${escapeHtml(opt)}</span>
                </button>
              `,
            )
            .join("")}
        </div>`
      : `<form id="quiz-text-form" class="search-row">
          <input
            id="quiz-text-input"
            class="input"
            type="text"
            placeholder="Nhập câu trả lời của bạn..."
            value="${escapeHtml(q.userAnswer ?? "")}"
            ${isAnswered ? "disabled" : ""}
          />
          ${
            isAnswered
              ? ""
              : `<button type="submit" class="btn btn-primary">Nộp đáp án</button>`
          }
        </form>`;

    const feedbackHtml = isAnswered
      ? `<div class="quiz-feedback ${q.isCorrect ? "feedback-ok" : "feedback-bad"}">
          <strong>${q.isCorrect ? "Chính xác!" : "Chưa đúng."}</strong>
          <div>Đáp án chuẩn: <strong>${escapeHtml(q.correctAnswer ?? "")}</strong></div>
          <div class="muted-text" style="margin-top: 4px;">${escapeHtml(q.explanationVi ?? "")}</div>
        </div>`
      : "";

    container.innerHTML = `
      <div class="card page-stack">
        <div class="vocab-header-row">
          <div class="dict-word-row">
            <h3 style="margin: 0;">${escapeHtml(quiz.title)}</h3>
            ${modeBadge}
          </div>
          <button type="button" id="btn-exit-quiz" class="btn btn-secondary btn-sm">Quay lại</button>
        </div>

        <div class="muted-text">
          Câu ${currentIndex + 1} / ${quiz.questions.length} · ${escapeHtml(
            QUESTION_TYPE_LABELS[q.questionType] ?? q.questionType,
          )}
        </div>

        <div class="quiz-prompt">${escapeHtml(q.prompt).replace(/\n/g, "<br>")}</div>

        ${answerInputHtml}
        ${feedbackHtml}

        <div class="modal-actions">
          ${
            isAnswered && currentIndex < quiz.questions.length - 1
              ? `<button type="button" id="btn-next-question" class="btn btn-primary">Câu tiếp theo</button>`
              : isAnswered
                ? `<button type="button" id="btn-finish-quiz" class="btn btn-primary">Xem tổng kết</button>`
                : ""
          }
        </div>
      </div>
    `;

    document.getElementById("btn-exit-quiz")?.addEventListener("click", onExit);

    async function handleSubmit(answer: string): Promise<void> {
      try {
        const res = await callCommand<SubmitPracticeAnswerResponse>(
          "submit_practice_answer",
          {
            quizId: quiz.id,
            questionId: q.id,
            userAnswer: answer,
          },
        );
        q.userAnswer = answer;
        q.isCorrect = res.isCorrect;
        q.correctAnswer = res.correctAnswer;
        q.explanationVi = res.explanationVi;
        renderStep();
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Không thể nộp đáp án.",
          "error",
        );
      }
    }

    if (hasOptions && !isAnswered) {
      container.querySelectorAll<HTMLButtonElement>(".quiz-option-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const opt = btn.dataset.option;
          if (opt) void handleSubmit(opt);
        });
      });
    } else if (!hasOptions && !isAnswered) {
      document.getElementById("quiz-text-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const val = (document.getElementById("quiz-text-input") as HTMLInputElement).value.trim();
        if (!val) {
          showToast("Vui lòng nhập đáp án trước khi nộp.", "error");
          return;
        }
        void handleSubmit(val);
      });
    }

    document.getElementById("btn-next-question")?.addEventListener("click", () => {
      currentIndex += 1;
      renderStep();
    });
    document.getElementById("btn-finish-quiz")?.addEventListener("click", renderSummary);
  }

  function renderSummary(): void {
    const correctCount = quiz.questions.filter((q) => q.isCorrect).length;
    container.innerHTML = `
      <div class="card page-stack">
        <h3 style="margin: 0;">Hoàn thành bài luyện tập!</h3>
        <div class="dict-meaning">Kết quả: ${correctCount} / ${quiz.questions.length} câu đúng</div>
        <div>
          <button type="button" id="btn-back-practice" class="btn btn-primary">Về trang Tạo bài luyện tập</button>
        </div>
      </div>
    `;
    document.getElementById("btn-back-practice")?.addEventListener("click", onExit);
  }

  renderStep();
}

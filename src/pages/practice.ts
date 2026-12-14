import "../styles/practice.css";
import { callCommand } from "../api/tauriClient";
import { enhanceSelects } from "../components/FantasySelect";
import { withGlobalLoading } from "../utils/loading";
import { escapeHtml } from "../utils/sanitize";

interface TopicDto {
  id: number;
  name: string;
  wordCount: number;
}

interface PracticeQuestionDto {
  id: number;
  questionType: string;
  prompt: string;
  options: string[];
  userAnswer: string | null;
  isCorrect: boolean | null;
  correctAnswer: string | null;
  explanationVi: string | null;
}

interface PracticeQuizDetailDto {
  id: number;
  title: string;
  generationMode: string;
  questionType: string;
  questionCount: number;
  questions: PracticeQuestionDto[];
}

interface SubmitPracticeAnswerResponse {
  isCorrect: boolean;
  correctAnswer: string;
  explanationVi: string;
  quizCompleted: boolean;
}

interface PracticeHistoryItemDto {
  quizId: number;
  title: string;
  generationMode: string;
  questionCount: number;
  correctCount: number;
  createdAt: string;
}

export function mountPracticePage(root: HTMLElement): void {
  let topics: TopicDto[] = [];
  let history: PracticeHistoryItemDto[] = [];
  let activeQuiz: PracticeQuizDetailDto | null = null;
  let currentIdx = 0;
  let errorMsg = "";
  let pendingSaves: Promise<unknown>[] = [];
  const wrongAttempts = new Map<number, Set<string>>();

  const loadInitial = async () => {
    await withGlobalLoading(async () => {
      const [tRows, hRows] = await Promise.all([
        callCommand<TopicDto[]>("list_topics"),
        callCommand<PracticeHistoryItemDto[]>("list_practice_history", { limit: 15 }),
      ]);
      topics = tRows;
      history = hRows;
      if (root.isConnected) render();
    }, "Đang tải dữ liệu Luyện tập...");
  };

  const renderQuizView = () => {
    if (!activeQuiz) return;
    const questions = activeQuiz.questions;
    const q = questions[currentIdx];

    if (!q) {
      const correctCount = questions.filter((item) => item.isCorrect).length;
      root.innerHTML = `
        <div class="practice-shell">
          <section class="practice-card practice-card-quiz">
            <h3 class="practice-title">Hoàn thành bài luyện tập!</h3>
            <p style="margin:0;font-size:16px;font-weight:700;color:#15803d;">
              Kết quả: ${correctCount}/${questions.length} câu đúng
            </p>
            <div class="practice-quiz-foot">
              <button type="button" id="btn-practice-back" class="fantasy-btn">Quay lại</button>
            </div>
          </section>
        </div>
      `;
      document.getElementById("btn-practice-back")?.addEventListener("click", () => {
        activeQuiz = null;
        void withGlobalLoading(async () => {
          if (pendingSaves.length > 0) {
            await Promise.allSettled(pendingSaves);
            pendingSaves = [];
          }
          await loadInitial();
        }, "Đang lưu kết quả...");
      });
      return;
    }

    const answered = q.userAnswer !== null;
    const triedWrong = wrongAttempts.get(q.id) ?? new Set<string>();
    const hasWrongAttempt = triedWrong.size > 0;
    const optionLetters = ["A", "B", "C", "D"];
    const progressPct = Math.round(((currentIdx + (answered ? 1 : 0)) / questions.length) * 100);
    const quizBannerLabel =
      activeQuiz.questionType === "fill_blank"
        ? "Điền từ"
        : activeQuiz.questionType === "mixed"
          ? "Hỗn hợp"
          : "Trắc nghiệm";

    const answerHtml =
      q.options.length > 0
        ? `<div class="practice-options">
            ${q.options
              .map((opt, idx) => {
                let cls = "";
                const optTriedWrong = triedWrong.has(opt);
                if (answered) {
                  if (opt === q.correctAnswer) cls = "is-correct";
                  else if (opt === q.userAnswer && !q.isCorrect) cls = "is-wrong";
                } else if (optTriedWrong) {
                  cls = "is-wrong";
                }
                const isDisabled = answered || optTriedWrong;
                const letter = optionLetters[idx] ?? String(idx + 1);
                return `
                  <button type="button" class="practice-option-btn ${cls}" data-opt="${escapeHtml(opt)}" ${isDisabled ? "disabled" : ""}>
                    <span class="practice-opt-key">${letter}</span>
                    <span class="practice-opt-text">${escapeHtml(opt)}</span>
                  </button>
                `;
              })
              .join("")}
          </div>`
        : `<form id="practice-fill-form" class="practice-fill-form">
            <input id="practice-fill-input" class="practice-fill-input" type="text" placeholder="Nhập đáp án..." value="${escapeHtml(q.userAnswer ?? "")}" ${answered ? "disabled" : ""} />
            ${answered ? "" : `<button type="submit" class="fantasy-btn">Trả lời</button>`}
          </form>`;

    const feedbackHtml = answered
      ? `<div class="practice-feedback ${q.isCorrect ? "is-ok" : "is-bad"}">
          <strong>${q.isCorrect ? "Chính xác!" : `Chưa đúng. Đáp án: ${escapeHtml(q.correctAnswer ?? "")}`}</strong>
          ${q.explanationVi ? `<div>${escapeHtml(q.explanationVi)}</div>` : ""}
        </div>`
      : hasWrongAttempt
        ? `<div class="practice-feedback is-bad">
            <strong>Chưa đúng rồi!</strong>
            <div>Hãy thử chọn lại đáp án khác nhé.</div>
          </div>`
        : `<div class="practice-feedback is-placeholder" aria-hidden="true"></div>`;

    root.innerHTML = `
      <div class="practice-shell">
        <div class="practice-quiz-wrap">
          <div class="practice-quiz-banner">
            <span class="practice-quiz-banner-text">${escapeHtml(quizBannerLabel)}</span>
          </div>
          <section class="practice-card practice-card-quiz">
            <div class="practice-quiz-head">
              <h3 class="practice-title">${escapeHtml(activeQuiz.title)}</h3>
              <span class="practice-progress-pill">Câu ${currentIdx + 1}/${questions.length}</span>
            </div>

            <div class="practice-progress-track">
              <div class="practice-progress-fill" style="width: ${progressPct}%;"></div>
            </div>

            <div class="practice-prompt">${escapeHtml(q.prompt)}</div>
            ${answerHtml}
            ${feedbackHtml}

            <div class="practice-quiz-foot">
              <button type="button" id="btn-practice-exit" class="practice-sec-btn">Thoát bài</button>
              ${
                answered
                  ? `<button type="button" id="btn-practice-next" class="fantasy-btn">${
                      currentIdx + 1 < questions.length ? "Câu tiếp theo" : "Xem tổng kết"
                    }</button>`
                  : ""
              }
            </div>
          </section>
        </div>
      </div>
    `;

    const submitAns = (ans: string) => {
      const trimmed = ans.trim();
      if (!trimmed || q.userAnswer !== null) return;

      const expected = (q.correctAnswer ?? "").trim();
      const isMatch = expected ? trimmed.toLowerCase() === expected.toLowerCase() : false;

      if (!isMatch) {
        const set = wrongAttempts.get(q.id) ?? new Set<string>();
        set.add(trimmed);
        wrongAttempts.set(q.id, set);
        renderQuizView();
        return;
      }

      q.userAnswer = trimmed;
      q.isCorrect = true;
      renderQuizView();

      const savePromise = callCommand<SubmitPracticeAnswerResponse>("submit_practice_answer", {
        quizId: activeQuiz!.id,
        questionId: q.id,
        userAnswer: trimmed,
      }).catch(() => null);
      pendingSaves.push(savePromise);
    };

    document.querySelectorAll<HTMLButtonElement>(".practice-option-btn[data-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        submitAns(btn.dataset.opt ?? "");
      });
    });

    document.getElementById("practice-fill-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = (document.getElementById("practice-fill-input") as HTMLInputElement | null)?.value.trim() ?? "";
      if (val) submitAns(val);
    });

    document.getElementById("btn-practice-next")?.addEventListener("click", () => {
      currentIdx += 1;
      renderQuizView();
    });

    document.getElementById("btn-practice-exit")?.addEventListener("click", () => {
      activeQuiz = null;
      void withGlobalLoading(async () => {
        if (pendingSaves.length > 0) {
          await Promise.allSettled(pendingSaves);
          pendingSaves = [];
        }
        await loadInitial();
      }, "Đang lưu tiến độ...");
    });
  };

  const render = () => {
    if (activeQuiz) {
      renderQuizView();
      return;
    }

    const historyHtml =
      history.length === 0
        ? `<div class="dict-empty">Chưa có bài luyện tập nào gần đây.</div>`
        : history
            .map(
              (h) => `
                <button type="button" class="practice-history-item" data-quiz-id="${h.quizId}">
                  <div class="practice-history-main">
                    <div class="practice-history-title">${escapeHtml(h.title)}</div>
                    <div class="practice-history-meta">${h.generationMode === "ai" ? "AI" : "Hệ thống"} • ${h.questionCount} câu</div>
                  </div>
                  <span class="practice-score-pill">${h.correctCount}/${h.questionCount}</span>
                </button>
              `,
            )
            .join("");

    root.innerHTML = `
      <div class="practice-shell">
        <div class="practice-setup-grid">
          <section class="practice-card practice-card-form">
            <h3 class="practice-title">Tạo bài luyện tập mới</h3>
            ${errorMsg ? `<div class="dict-error">${escapeHtml(errorMsg)}</div>` : ""}

            <div class="practice-form-grid">
              <div class="practice-field">
                <label for="pr-mode">Nguồn câu hỏi</label>
                <select id="pr-mode" class="practice-select">
                  <option value="system">Hệ thống (nhanh, offline)</option>
                  <option value="ai">Gemini AI (ngữ cảnh tự nhiên)</option>
                </select>
              </div>

              <div class="practice-field">
                <label for="pr-type">Dạng bài</label>
                <select id="pr-type" class="practice-select">
                  <option value="multiple_choice">Trắc nghiệm</option>
                  <option value="fill_blank">Điền từ</option>
                  <option value="mixed">Hỗn hợp</option>
                </select>
              </div>

              <div class="practice-field">
                <label for="pr-topic">Chủ đề</label>
                <select id="pr-topic" class="practice-select">
                  <option value="">Tất cả chủ đề</option>
                  ${topics.map((t) => `<option value="${t.id}">${escapeHtml(t.name)} (${t.wordCount})</option>`).join("")}
                </select>
              </div>

              <div class="practice-field">
                <label for="pr-status">Trạng thái từ</label>
                <select id="pr-status" class="practice-select">
                  <option value="">Mọi trạng thái</option>
                  <option value="new">Mới lưu</option>
                  <option value="learning">Đang học</option>
                  <option value="mastered">Đã thuộc</option>
                </select>
              </div>

              <div class="practice-field">
                <label for="pr-count">Số câu hỏi</label>
                <select id="pr-count" class="practice-select">
                  <option value="5">5 câu</option>
                  <option value="10" selected>10 câu</option>
                  <option value="15">15 câu</option>
                </select>
              </div>
            </div>

            <div style="display:flex;justify-content:flex-end;margin-top:auto;">
              <button type="button" id="btn-practice-create" class="fantasy-btn">Bắt đầu luyện tập</button>
            </div>
          </section>

          <section class="practice-card practice-card-history">
            <h3 class="practice-title">Lịch sử luyện tập</h3>
            <div class="practice-history-list">${historyHtml}</div>
          </section>
        </div>
      </div>
    `;
    enhanceSelects(root);

    document.getElementById("btn-practice-create")?.addEventListener("click", () => {
      const mode = (document.getElementById("pr-mode") as HTMLSelectElement | null)?.value ?? "system";
      const questionType = (document.getElementById("pr-type") as HTMLSelectElement | null)?.value ?? "multiple_choice";
      const topicVal = (document.getElementById("pr-topic") as HTMLSelectElement | null)?.value ?? "";
      const statusVal = (document.getElementById("pr-status") as HTMLSelectElement | null)?.value ?? "";
      const countVal = Number((document.getElementById("pr-count") as HTMLSelectElement | null)?.value ?? "10");
      errorMsg = "";

      void withGlobalLoading(async () => {
        try {
          activeQuiz = await callCommand<PracticeQuizDetailDto>("create_practice_quiz", {
            request: {
              mode,
              questionType,
              topicId: topicVal ? Number(topicVal) : null,
              status: statusVal || null,
              level: null,
              questionCount: countVal,
            },
          });
          currentIdx = 0;
        } catch (err) {
          errorMsg = err instanceof Error ? err.message : String(err);
        }
        if (root.isConnected) render();
      }, "Đang tạo bài luyện tập...");
    });

    document.querySelectorAll<HTMLButtonElement>(".practice-history-item[data-quiz-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const quizId = Number(btn.dataset.quizId);
        void withGlobalLoading(async () => {
          activeQuiz = await callCommand<PracticeQuizDetailDto>("get_practice_quiz", { quizId });
          const nextUnanswered = activeQuiz.questions.findIndex((q) => q.userAnswer === null);
          currentIdx = nextUnanswered >= 0 ? nextUnanswered : 0;
          if (root.isConnected) render();
        }, "Đang mở bài luyện tập...");
      });
    });
  };

  root.innerHTML = "";
  void loadInitial();
}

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
  hintVi: string | null;
}

interface PracticeQuizDetailDto {
  id: number;
  title: string;
  generationMode: string;
  questionType: string;
  questionCount: number;
  difficulty: "easy" | "medium" | "hard";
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

const QUESTION_TYPE_LABELS: Record<string, string> = {
  multiple_choice: "Trắc nghiệm chọn nghĩa",
  fill_blank: "Điền từ vào chỗ trống",
  guess_meaning: "Đoán nghĩa từ định nghĩa",
  en_to_vi: "Dịch Anh – Việt",
  vi_to_en: "Dịch Việt – Anh",
  listening: "Nghe phát âm",
  synonym_antonym: "Đồng nghĩa / Trái nghĩa",
  mixed: "Hỗn hợp",
};

function speakPracticeWord(word: string): void {
  if (!("speechSynthesis" in window) || !word.trim()) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(word);
  utter.lang = "en-US";
  utter.rate = 0.92;
  window.speechSynthesis.speak(utter);
}

function toLocalDateIso(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function formatHistoryDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${dd}/${mm} ${hh}:${min}`;
}

export function mountPracticePage(root: HTMLElement): void {
  let topics: TopicDto[] = [];
  let history: PracticeHistoryItemDto[] = [];
  let historyDateFilter = "";
  let historyRangeFilter: "all" | "today" | "yesterday" | "7days" = "all";
  let formMode = "system";
  let formType = "multiple_choice";
  let formTopic = "";
  let formStatus = "";
  let formCount = "10";
  let formDifficulty = "easy";
  let activeQuiz: PracticeQuizDetailDto | null = null;
  let currentIdx = 0;
  let errorMsg = "";
  let pendingSaves: Promise<unknown>[] = [];
  let lastSpokenQuestionId: number | null = null;
  let cleanupEnterKey: (() => void) | null = null;
  const wrongAttempts = new Map<number, Set<string>>();

  const loadInitial = async () => {
    await withGlobalLoading(async () => {
      const [tRows, hRows] = await Promise.all([
        callCommand<TopicDto[]>("list_topics"),
        callCommand<PracticeHistoryItemDto[]>("list_practice_history", { limit: 100 }),
      ]);
      topics = tRows;
      history = hRows;
      if (root.isConnected) render();
    }, "Đang tải dữ liệu Luyện tập...");
  };

  const renderQuizView = () => {
    cleanupEnterKey?.();
    cleanupEnterKey = null;
    if (!activeQuiz) return;
    const questions = activeQuiz.questions;
    const q = questions[currentIdx];

    if (!q) {
      const correctCount = questions.filter((item) => item.isCorrect).length;
      root.innerHTML = `
        <div class="practice-shell">
          <div class="practice-quiz-wrap">
            <div class="practice-quiz-banner">
              <span class="practice-quiz-banner-text">Tổng kết</span>
            </div>
            <section class="practice-card practice-card-quiz practice-summary-card">
              <div class="practice-summary-body">
                <img src="/assets/cup.webp" alt="" class="practice-summary-icon" />
                <h3 class="practice-summary-title">Hoàn thành bài luyện tập!</h3>
                <span class="practice-summary-score">Kết quả: ${correctCount}/${questions.length} câu đúng</span>
                <button type="button" id="btn-practice-back" class="fantasy-btn">Quay lại</button>
              </div>
            </section>
          </div>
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
      QUESTION_TYPE_LABELS[activeQuiz.questionType] ?? "Luyện tập";
    const isListening = q.questionType === "listening" && Boolean(q.correctAnswer);

    const isInputQuestion = q.questionType === "fill_blank" || q.questionType === "vi_to_en" || q.options.length === 0;
    const answerHtml =
      !isInputQuestion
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
        : `<form id="practice-fill-form" class="practice-fill-form" autocomplete="off">
            <input id="practice-fill-input" class="practice-fill-input" type="text" placeholder="Nhập đáp án..." value="${escapeHtml(q.userAnswer ?? "")}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" ${answered ? "disabled" : ""} />
            ${answered ? "" : `<button type="submit" class="fantasy-btn">Trả lời</button>`}
          </form>`;

    const isHard = activeQuiz.difficulty === "hard";
    const diffLabel =
      activeQuiz.difficulty === "hard"
        ? "Khó"
        : activeQuiz.difficulty === "medium"
          ? "Trung bình"
          : "Dễ";

    const feedbackHtml = answered
      ? `<div class="practice-feedback ${q.isCorrect ? "is-ok" : "is-bad"}">
          <strong>${q.isCorrect ? "Chính xác!" : `Chưa đúng. Đáp án: ${escapeHtml(q.correctAnswer ?? "")}`}</strong>
          ${q.explanationVi ? `<div>${escapeHtml(q.explanationVi)}</div>` : ""}
        </div>`
      : hasWrongAttempt
        ? `<div class="practice-feedback is-bad">
            <strong>${
              isHard
                ? "Chưa đúng rồi! Bạn còn 1 lần thử lại cuối cùng."
                : "Chưa đúng rồi! Hãy thử chọn lại đáp án khác nhé."
            }</strong>
            ${!isHard && q.hintVi ? `<div>💡 <strong>Gợi ý:</strong> ${escapeHtml(q.hintVi)}</div>` : ""}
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
              <div class="practice-head-badges">
                <span class="practice-diff-pill diff-${escapeHtml(activeQuiz.difficulty)}">${diffLabel}</span>
                <span class="practice-progress-pill">Câu ${currentIdx + 1}/${questions.length}</span>
              </div>
            </div>

            <div class="practice-progress-track">
              <div class="practice-progress-fill" style="width: ${progressPct}%;"></div>
            </div>

            <div class="practice-prompt">
              <span>${escapeHtml(q.prompt)}</span>
              ${
                isListening
                  ? `<button type="button" id="btn-practice-listen" class="practice-audio-btn">🔊 Nghe phát âm</button>`
                  : ""
              }
            </div>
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

        if (isHard && set.size >= 2) {
          q.userAnswer = trimmed;
          q.isCorrect = false;
          renderQuizView();
          const savePromise = callCommand<SubmitPracticeAnswerResponse>("submit_practice_answer", {
            quizId: activeQuiz!.id,
            questionId: q.id,
            userAnswer: trimmed,
          }).catch(() => null);
          pendingSaves.push(savePromise);
          return;
        }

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

    document.getElementById("btn-practice-listen")?.addEventListener("click", () => {
      if (q.correctAnswer) speakPracticeWord(q.correctAnswer);
    });

    if (isListening && !answered && lastSpokenQuestionId !== q.id && q.correctAnswer) {
      lastSpokenQuestionId = q.id;
      speakPracticeWord(q.correctAnswer);
    }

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

    if (isInputQuestion && !answered) {
      const fillInput = document.getElementById("practice-fill-input") as HTMLInputElement | null;
      fillInput?.focus();
    }

    const nextBtn = document.getElementById("btn-practice-next");
    nextBtn?.addEventListener("click", () => {
      currentIdx += 1;
      renderQuizView();
    });

    if (answered && nextBtn) {
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key !== "Enter" || e.defaultPrevented || !root.isConnected || !activeQuiz) return;
        e.preventDefault();
        currentIdx += 1;
        renderQuizView();
      };
      document.addEventListener("keydown", onKeyDown);
      cleanupEnterKey = () => document.removeEventListener("keydown", onKeyDown);
    }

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

    const todayStr = toLocalDateIso(new Date().toISOString());
    const yestDate = new Date();
    yestDate.setDate(yestDate.getDate() - 1);
    const yestStr = toLocalDateIso(yestDate.toISOString());
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 6);
    const weekStr = toLocalDateIso(weekAgo.toISOString());

    const filteredHistory = history.filter((h) => {
      const itemDate = toLocalDateIso(h.createdAt);
      if (historyDateFilter) {
        return itemDate === historyDateFilter;
      }
      if (historyRangeFilter === "today") return itemDate === todayStr;
      if (historyRangeFilter === "yesterday") return itemDate === yestStr;
      if (historyRangeFilter === "7days") return itemDate >= weekStr && itemDate <= todayStr;
      return true;
    });

    const historyHtml =
      filteredHistory.length === 0
        ? `<div class="dict-empty">${
            history.length === 0
              ? "Chưa có bài luyện tập nào gần đây."
              : "Không có bài luyện tập nào trong ngày đã chọn."
          }</div>`
        : filteredHistory
            .map((h) => {
              const dt = formatHistoryDateTime(h.createdAt);
              return `
                <button type="button" class="practice-history-item" data-quiz-id="${h.quizId}">
                  <div class="practice-history-main">
                    <div class="practice-history-title">${escapeHtml(h.title)}</div>
                    <div class="practice-history-meta">${h.generationMode === "ai" ? "AI" : "Hệ thống"} • ${h.questionCount} câu${dt ? ` • ${dt}` : ""}</div>
                  </div>
                  <span class="practice-score-pill">${h.correctCount}/${h.questionCount}</span>
                </button>
              `;
            })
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
                  <option value="system" ${formMode === "system" ? "selected" : ""}>Hệ thống (nhanh, offline)</option>
                  <option value="ai" ${formMode === "ai" ? "selected" : ""}>Gemini AI (ngữ cảnh tự nhiên)</option>
                </select>
              </div>

              <div class="practice-field">
                <label for="pr-type">Dạng bài</label>
                <select id="pr-type" class="practice-select">
                  <option value="multiple_choice" ${formType === "multiple_choice" ? "selected" : ""}>Trắc nghiệm chọn nghĩa</option>
                  <option value="fill_blank" ${formType === "fill_blank" ? "selected" : ""}>Điền từ vào chỗ trống</option>
                  <option value="guess_meaning" ${formType === "guess_meaning" ? "selected" : ""}>Đoán nghĩa từ định nghĩa</option>
                  <option value="en_to_vi" ${formType === "en_to_vi" ? "selected" : ""}>Dịch Anh – Việt</option>
                  <option value="vi_to_en" ${formType === "vi_to_en" ? "selected" : ""}>Dịch Việt – Anh</option>
                  <option value="listening" ${formType === "listening" ? "selected" : ""}>Nghe phát âm</option>
                  <option value="synonym_antonym" ${formType === "synonym_antonym" ? "selected" : ""}>Đồng nghĩa / Trái nghĩa</option>
                  <option value="mixed" ${formType === "mixed" ? "selected" : ""}>Hỗn hợp (tất cả dạng)</option>
                </select>
              </div>

              <div class="practice-field">
                <label for="pr-topic">Chủ đề</label>
                <select id="pr-topic" class="practice-select">
                  <option value="" ${formTopic === "" ? "selected" : ""}>Tất cả chủ đề</option>
                  ${topics.map((t) => `<option value="${t.id}" ${formTopic === String(t.id) ? "selected" : ""}>${escapeHtml(t.name)} (${t.wordCount})</option>`).join("")}
                </select>
              </div>

              <div class="practice-field">
                <label for="pr-status">Trạng thái từ</label>
                <select id="pr-status" class="practice-select">
                  <option value="" ${formStatus === "" ? "selected" : ""}>Mọi trạng thái</option>
                  <option value="new" ${formStatus === "new" ? "selected" : ""}>Mới lưu</option>
                  <option value="learning" ${formStatus === "learning" ? "selected" : ""}>Đang học</option>
                  <option value="mastered" ${formStatus === "mastered" ? "selected" : ""}>Đã thuộc</option>
                </select>
              </div>

              <div class="practice-field">
                <label for="pr-count">Số câu hỏi</label>
                <select id="pr-count" class="practice-select">
                  <option value="5" ${formCount === "5" ? "selected" : ""}>5 câu</option>
                  <option value="10" ${formCount === "10" ? "selected" : ""}>10 câu</option>
                  <option value="15" ${formCount === "15" ? "selected" : ""}>15 câu</option>
                </select>
              </div>

              <div class="practice-field">
                <label for="pr-difficulty">Độ khó</label>
                <select id="pr-difficulty" class="practice-select">
                  <option value="easy" ${formDifficulty === "easy" ? "selected" : ""}>Dễ (có gợi ý, thử lại thoải mái)</option>
                  <option value="medium" ${formDifficulty === "medium" ? "selected" : ""}>Trung bình (nhiễu sát nghĩa hơn)</option>
                  <option value="hard" ${formDifficulty === "hard" ? "selected" : ""}>Khó (1 lần thử lại, không gợi ý)</option>
                </select>
              </div>
            </div>

            <div style="display:flex;justify-content:flex-end;margin-top:auto;">
              <button type="button" id="btn-practice-create" class="fantasy-btn">Bắt đầu luyện tập</button>
            </div>
          </section>

          <section class="practice-card practice-card-history">
            <div class="practice-history-head">
              <h3 class="practice-title">Lịch sử luyện tập</h3>
              <div class="practice-history-filters">
                <select id="pr-history-range" class="vocab-select" aria-label="Lọc khoảng thời gian">
                  <option value="all" ${historyRangeFilter === "all" && !historyDateFilter ? "selected" : ""}>Tất cả</option>
                  <option value="today" ${historyRangeFilter === "today" && !historyDateFilter ? "selected" : ""}>Hôm nay</option>
                  <option value="yesterday" ${historyRangeFilter === "yesterday" && !historyDateFilter ? "selected" : ""}>Hôm qua</option>
                  <option value="7days" ${historyRangeFilter === "7days" && !historyDateFilter ? "selected" : ""}>7 ngày qua</option>
                </select>
                <input id="pr-history-date" class="practice-date-input" type="date" value="${escapeHtml(historyDateFilter)}" aria-label="Chọn ngày cụ thể" />
              </div>
            </div>
            <div class="practice-history-list">${historyHtml}</div>
          </section>
        </div>
      </div>
    `;
    enhanceSelects(root);

    document.getElementById("pr-mode")?.addEventListener("change", (e) => {
      formMode = (e.target as HTMLSelectElement).value;
    });
    document.getElementById("pr-type")?.addEventListener("change", (e) => {
      formType = (e.target as HTMLSelectElement).value;
    });
    document.getElementById("pr-topic")?.addEventListener("change", (e) => {
      formTopic = (e.target as HTMLSelectElement).value;
    });
    document.getElementById("pr-status")?.addEventListener("change", (e) => {
      formStatus = (e.target as HTMLSelectElement).value;
    });
    document.getElementById("pr-count")?.addEventListener("change", (e) => {
      formCount = (e.target as HTMLSelectElement).value;
    });
    document.getElementById("pr-difficulty")?.addEventListener("change", (e) => {
      formDifficulty = (e.target as HTMLSelectElement).value;
    });

    document.getElementById("pr-history-range")?.addEventListener("change", (e) => {
      const val = (e.target as HTMLSelectElement).value as "all" | "today" | "yesterday" | "7days";
      historyRangeFilter = val;
      historyDateFilter = "";
      render();
    });

    document.getElementById("pr-history-date")?.addEventListener("change", (e) => {
      historyDateFilter = (e.target as HTMLInputElement).value;
      render();
    });

    document.getElementById("btn-practice-create")?.addEventListener("click", () => {
      const mode = (document.getElementById("pr-mode") as HTMLSelectElement | null)?.value ?? "system";
      const questionType = (document.getElementById("pr-type") as HTMLSelectElement | null)?.value ?? "multiple_choice";
      const topicVal = (document.getElementById("pr-topic") as HTMLSelectElement | null)?.value ?? "";
      const statusVal = (document.getElementById("pr-status") as HTMLSelectElement | null)?.value ?? "";
      const countVal = Number((document.getElementById("pr-count") as HTMLSelectElement | null)?.value ?? "10");
      const difficultyVal = (document.getElementById("pr-difficulty") as HTMLSelectElement | null)?.value ?? "easy";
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
              difficulty: difficultyVal,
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
        errorMsg = "";
        void withGlobalLoading(async () => {
          try {
            activeQuiz = await callCommand<PracticeQuizDetailDto>("get_practice_quiz", { quizId });
            const nextUnanswered = activeQuiz.questions.findIndex((q) => q.userAnswer === null);
            currentIdx = nextUnanswered >= 0 ? nextUnanswered : 0;
          } catch (err) {
            errorMsg = err instanceof Error ? err.message : String(err);
          }
          if (root.isConnected) render();
        }, "Đang mở bài luyện tập...");
      });
    });
  };

  root.innerHTML = "";
  void loadInitial();
}

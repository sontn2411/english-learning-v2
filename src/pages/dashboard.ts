import { callCommand } from "../api/tauriClient";
import { showToast } from "../components/toast";
import { escapeHtml } from "../utils/sanitize";

interface LearningHistoryDto {
  activityDate: string;
  wordsAdded: number;
  wordsPracticed: number;
  wordsReviewed: number;
}

interface StudySessionDto {
  id: number;
  sessionType: "practice" | "review";
  quizId: number | null;
  title: string;
  generationMode: "system" | "ai" | null;
  totalQuestions: number;
  correctCount: number;
  completedAt: string | null;
  createdAt: string;
}

interface DashboardSummaryDto {
  totalWords: number;
  masteredWords: number;
  learningWords: number;
  newWords: number;
  dueReviewCount: number;
  recentHistory: LearningHistoryDto[];
  recentSessions: StudySessionDto[];
}

export function mountDashboardPage(
  root: HTMLElement,
  navigateTo: (page: "dictionary" | "vocabulary" | "practice" | "review") => void,
): void {
  root.innerHTML = `<div class="card muted-text">Đang tải tổng quan tiến độ học tập...</div>`;

  void (async () => {
    try {
      const data = await callCommand<DashboardSummaryDto>("get_dashboard_summary");

      if (data.totalWords === 0) {
        root.innerHTML = `
          <section class="card page-stack">
            <h2 style="margin: 0;">Chào mừng bạn đến với English Learning V2!</h2>
            <p class="muted-text" style="margin: 0;">
              Bạn chưa lưu từ vựng nào trong kho cá nhân. Hãy bắt đầu tra cứu từ tiếng Anh đầu tiên bằng AI để xây dựng kho từ của riêng mình.
            </p>
            <div>
              <button type="button" id="btn-first-lookup" class="btn btn-primary">
                Tra cứu từ đầu tiên
              </button>
            </div>
          </section>
        `;
        document
          .getElementById("btn-first-lookup")
          ?.addEventListener("click", () => navigateTo("dictionary"));
        return;
      }

      const maxActivity = Math.max(
        1,
        ...data.recentHistory.map(
          (h) => h.wordsAdded + h.wordsPracticed + h.wordsReviewed,
        ),
      );

      const historyBarsHtml =
        data.recentHistory.length === 0
          ? `<div class="muted-text">Chưa có nhật ký hoạt động gần đây.</div>`
          : data.recentHistory
              .slice()
              .reverse()
              .map((h) => {
                const total = h.wordsAdded + h.wordsPracticed + h.wordsReviewed;
                const pct = Math.round((total / maxActivity) * 100);
                return `
                  <div class="progress-row">
                    <span class="muted-text" style="width: 92px;">${escapeHtml(h.activityDate)}</span>
                    <div class="progress-track">
                      <div class="progress-fill" style="width: ${pct}%;"></div>
                    </div>
                    <span class="muted-text" style="min-width: 110px; text-align: right;">
                      +${h.wordsAdded} từ · ${h.wordsPracticed + h.wordsReviewed} lượt
                    </span>
                  </div>
                `;
              })
              .join("");

      const sessionsHtml =
        data.recentSessions.length === 0
          ? `<div class="muted-text">Chưa có phiên luyện tập hoặc ôn tập nào.</div>`
          : data.recentSessions
              .map(
                (s) => `
                  <div class="history-item">
                    <div>
                      <div class="dict-word-row">
                        <strong>${escapeHtml(s.title)}</strong>
                        ${
                          s.generationMode
                            ? `<span class="badge ${s.generationMode === "system" ? "badge-level" : "badge-pos"}">${
                                s.generationMode === "system" ? "Hệ thống" : "AI"
                              }</span>`
                            : `<span class="badge badge-status-learning">Ôn tập</span>`
                        }
                      </div>
                      <div class="muted-text">Đúng ${s.correctCount}/${s.totalQuestions} câu</div>
                    </div>
                  </div>
                `,
              )
              .join("");

      root.innerHTML = `
        <section class="page-stack">
          <div class="stats-grid">
            <div class="card stat-card">
              <div class="dict-label">Tổng số từ đã lưu</div>
              <div class="stat-value">${data.totalWords}</div>
              <div class="muted-text">Mới lưu: ${data.newWords} · Đang học: ${data.learningWords}</div>
            </div>
            <div class="card stat-card">
              <div class="dict-label">Từ đã thuộc</div>
              <div class="stat-value" style="color: var(--primary);">${data.masteredWords}</div>
              <div class="muted-text">Tỷ lệ thuộc: ${Math.round((data.masteredWords / data.totalWords) * 100)}%</div>
            </div>
            <div class="card stat-card">
              <div class="dict-label">Cần ôn tập hôm nay</div>
              <div class="stat-value" style="color: var(--accent);">${data.dueReviewCount}</div>
              <div style="margin-top: 8px;">
                <button type="button" id="btn-go-review" class="btn btn-primary btn-sm">
                  ${data.dueReviewCount > 0 ? "Ôn tập ngay" : "Mở mục Ôn tập"}
                </button>
              </div>
            </div>
          </div>

          <div class="practice-layout">
            <div class="card page-stack">
              <h3 style="margin: 0;">Tiến độ 7 ngày gần nhất</h3>
              <div class="page-stack">${historyBarsHtml}</div>
            </div>
            <div class="card page-stack">
              <h3 style="margin: 0;">Hoạt động gần đây</h3>
              <div class="page-stack">${sessionsHtml}</div>
            </div>
          </div>
        </section>
      `;

      document
        .getElementById("btn-go-review")
        ?.addEventListener("click", () => navigateTo("review"));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Không tải được Dashboard.", "error");
    }
  })();
}

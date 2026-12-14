import "../styles/dashboard.css";
import { callCommand } from "../api/tauriClient";
import { withGlobalLoading } from "../utils/loading";
import { escapeHtml } from "../utils/sanitize";
import { isPageDisabled, type PageId } from "../main";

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

const DEFAULT_SUMMARY: DashboardSummaryDto = {
  totalWords: 0,
  masteredWords: 0,
  learningWords: 0,
  newWords: 0,
  dueReviewCount: 0,
  recentHistory: [],
  recentSessions: [],
};

interface DayChartPoint {
  label: string;
  added: number;
  reviewed: number;
  practiced: number;
}

const WEEKDAY_VI = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

function buildLast7Days(history: LearningHistoryDto[]): DayChartPoint[] {
  const byDate = new Map(history.map((h) => [h.activityDate, h]));
  const result: DayChartPoint[] = [];
  const today = new Date();

  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const iso = `${yyyy}-${mm}-${dd}`;
    const item = byDate.get(iso);

    result.push({
      label: WEEKDAY_VI[d.getDay()],
      added: item?.wordsAdded ?? 0,
      reviewed: item?.wordsReviewed ?? 0,
      practiced: item?.wordsPracticed ?? 0,
    });
  }
  return result;
}

function formatRelativeTimeVi(iso: string): string {
  const timeMs = Date.parse(iso);
  if (Number.isNaN(timeMs)) return iso;
  const diffMin = Math.max(0, Math.floor((Date.now() - timeMs) / 60000));
  if (diffMin < 1) return "Vừa xong";
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const d = new Date(timeMs);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function renderComboChartSvg(days: DayChartPoint[]): string {
  const width = 760;
  const height = 290;
  const padLeft = 36;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const rawMax = Math.max(
    20,
    ...days.flatMap((d) => [d.added, d.reviewed, d.practiced]),
  );
  const yMax = Math.max(20, Math.ceil(rawMax / 20) * 20);
  const ticks = [0, yMax * 0.25, yMax * 0.5, yMax * 0.75, yMax];

  const toY = (val: number) =>
    padTop + plotH - Math.min(1, Math.max(0, val / yMax)) * plotH;
  const stepX = plotW / days.length;
  const colCenterX = (idx: number) => padLeft + stepX * idx + stepX / 2;

  const gridLines = ticks
    .map((tick) => {
      const y = toY(tick);
      return `
        <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}"
              stroke="rgba(120, 92, 68, 0.22)" stroke-width="1" />
        <text x="${padLeft - 10}" y="${y + 4}" text-anchor="end"
              fill="#6b5340" font-size="13" font-weight="600">${Math.round(tick)}</text>
      `;
    })
    .join("");

  const barW = 36;
  const barsAndLabels = days
    .map((d, i) => {
      const cx = colCenterX(i);
      const barY = toY(d.added);
      const barH = Math.max(0, padTop + plotH - barY);
      const x = cx - barW / 2;
      return `
        <rect x="${x}" y="${barY}" width="${barW}" height="${barH}" rx="8"
              fill="url(#barBlueGrad)" />
        <text x="${cx}" y="${Math.max(padTop + 13, barY - 7)}" text-anchor="middle"
              fill="#1e40af" font-size="13.5" font-weight="800">${d.added}</text>
        <text x="${cx}" y="${height - 8}" text-anchor="middle"
              fill="#4b3222" font-size="13.5" font-weight="700">${escapeHtml(d.label)}</text>
      `;
    })
    .join("");

  const reviewedPts = days.map((d, i) => `${colCenterX(i)},${toY(d.reviewed)}`).join(" ");
  const practicedPts = days.map((d, i) => `${colCenterX(i)},${toY(d.practiced)}`).join(" ");

  const reviewedNodes = days
    .map((d, i) => {
      const cx = colCenterX(i);
      const cy = toY(d.reviewed);
      return `<circle cx="${cx}" cy="${cy}" r="6" fill="#22c55e" stroke="#ffffff" stroke-width="2.2" />`;
    })
    .join("");

  const practicedNodes = days
    .map((d, i) => {
      const cx = colCenterX(i);
      const cy = toY(d.practiced);
      return `<circle cx="${cx}" cy="${cy}" r="6" fill="#f87171" stroke="#ffffff" stroke-width="2.2" />`;
    })
    .join("");

  return `
    <svg class="combo-chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Biểu đồ tiến độ học tập 7 ngày">
      <defs>
        <linearGradient id="barBlueGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#60a5fa" />
          <stop offset="100%" stop-color="#3b82f6" />
        </linearGradient>
      </defs>
      ${gridLines}
      ${barsAndLabels}
      <polyline fill="none" stroke="#22c55e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${reviewedPts}" />
      <polyline fill="none" stroke="#f87171" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${practicedPts}" />
      ${reviewedNodes}
      ${practicedNodes}
    </svg>
  `;
}

function getMotivationCopy(data: DashboardSummaryDto): {
  headline: string;
  subtext: string;
} {
  if (data.totalWords === 0) {
    return {
      headline: "Bắt đầu thôi nào!",
      subtext: "Hãy tra cứu và lưu từ đầu tiên nhé! ✨",
    };
  }
  if (data.dueReviewCount > 0) {
    return {
      headline: "Giữ vững phong độ!",
      subtext: `Hôm nay có ${data.dueReviewCount} từ đang chờ ôn tập nhé! ✨`,
    };
  }
  return {
    headline: "Tuyệt vời lắm!",
    subtext: "Hôm nay hãy học thêm một vài từ mới nhé! ✨",
  };
}

export function mountDashboardPage(
  root: HTMLElement,
  navigateTo: (page: PageId) => void,
): void {
  const reviewDisabled = isPageDisabled("review");
  const render = (data: DashboardSummaryDto, loading: boolean) => {
    const copy = loading
      ? {
          headline: "Cố lên bạn ơi!",
          subtext: "Đang tải tiến độ học tập của bạn...",
        }
      : getMotivationCopy(data);

    const masteredPct =
      data.totalWords > 0
        ? Math.round((data.masteredWords / data.totalWords) * 100)
        : 0;

    const days = buildLast7Days(data.recentHistory);
    const comboChartSvg = renderComboChartSvg(days);

    const sessionsHtml =
      data.recentSessions.length === 0
        ? `<div class="activity-empty">Chưa có hoạt động luyện tập hoặc ôn tập nào gần đây.</div>`
        : data.recentSessions
            .map((s) => {
              const sourceLabel =
                s.generationMode === "system"
                  ? "Hệ thống"
                  : s.generationMode === "ai"
                    ? "AI"
                    : "Ôn tập";
              const sourceClass =
                s.generationMode === "system"
                  ? "pill-system"
                  : s.generationMode === "ai"
                    ? "pill-ai"
                    : "pill-review";
              const done = Boolean(s.completedAt);

              return `
                <div class="activity-row">
                  <div class="activity-main">
                    <span class="activity-title">${escapeHtml(s.title)}</span>
                    <div class="activity-meta">
                      <span class="activity-pill ${sourceClass}">${sourceLabel}</span>
                      <span class="activity-time">${escapeHtml(formatRelativeTimeVi(s.createdAt))}</span>
                    </div>
                  </div>
                  <div class="activity-right">
                    <span class="activity-score-pill">${s.correctCount}/${s.totalQuestions}</span>
                    <span class="activity-status ${done ? "status-done" : "status-pending"}">
                      ${done ? "Hoàn thành" : "Đang làm"}
                    </span>
                  </div>
                </div>
              `;
            })
            .join("");

    root.innerHTML = `
      <div class="dashboard-stack">
        <div class="dashboard-top-row">
          <section class="motivation-banner">
            <img src="/assets/mascot-motivation-banner.webp" alt="" class="motivation-bg" />
            <div class="motivation-content">
              <h3 class="motivation-title">${escapeHtml(copy.headline)}</h3>
              <p class="motivation-sub">${escapeHtml(copy.subtext)}</p>
            </div>
          </section>

          <section class="stats-grid" aria-label="Chỉ số tổng quan">
            <article class="stat-card stat-card-01">
              <div class="stat-header">
                <img src="/assets/book.webp" alt="" class="stat-icon" />
                <span class="stat-label">Tổng từ đã lưu</span>
              </div>
              <div class="stat-value">${data.totalWords}</div>
              <div class="stat-sub">
                Mới lưu ${data.newWords} &nbsp;•&nbsp; Đang học ${data.learningWords}
              </div>
            </article>

            <article class="stat-card stat-card-02">
              <div class="stat-header">
                <img src="/assets/cup.webp" alt="" class="stat-icon" />
                <span class="stat-label">Đã thuộc</span>
              </div>
              <div class="stat-value">${data.masteredWords}</div>
              <div class="stat-progress-wrap">
                <div class="stat-progress-track">
                  <div class="stat-progress-fill" style="width: ${masteredPct}%;"></div>
                </div>
                <span class="stat-pct">${masteredPct}%</span>
              </div>
            </article>

            <article class="stat-card stat-card-03">
              <div class="stat-header">
                <img src="/assets/review.webp" alt="" class="stat-icon" />
                <span class="stat-label">Cần ôn hôm nay</span>
              </div>
              <div class="stat-value">${data.dueReviewCount}</div>
              <button
                type="button"
                id="btn-stat-review"
                class="fantasy-btn stat-cta"
                ${reviewDisabled ? 'disabled title="Tính năng Ôn tập đang phát triển"' : ""}
              >
                ${reviewDisabled ? "Đang phát triển" : data.dueReviewCount > 0 ? "Ôn tập ngay" : "Mở Ôn tập"}
              </button>
            </article>
          </section>
        </div>

        <section class="dashboard-bottom-row">
          <article class="chart-card">
            <div class="chart-card-header">
              <div class="chart-title-block">
                <h3 class="chart-card-title">Tiến độ học tập theo ngày</h3>
                <div class="chart-legend">
                  <span class="legend-item"><i class="legend-dot dot-added"></i>Từ lưu mới</span>
                  <span class="legend-item"><i class="legend-dot dot-reviewed"></i>Từ ôn tập</span>
                  <span class="legend-item"><i class="legend-dot dot-practiced"></i>Luyện tập</span>
                </div>
              </div>
              <span class="chart-range-pill">7 ngày</span>
            </div>
            <div class="chart-svg-wrap">
              ${comboChartSvg}
            </div>
          </article>

          <article class="activity-card">
            <div class="activity-card-header">
              <div class="activity-heading-wrap">
                <img src="/assets/book.webp" alt="" class="activity-header-icon" />
                <h3 class="chart-card-title">Hoạt động học tập gần đây</h3>
              </div>
              <button type="button" id="btn-activity-all" class="activity-all-btn">
                Xem tất cả
              </button>
            </div>
            <div class="activity-list">
              ${sessionsHtml}
            </div>
          </article>
        </section>
      </div>
    `;

    document
      .getElementById("btn-stat-review")
      ?.addEventListener("click", () => navigateTo("review"));
    document
      .getElementById("btn-activity-all")
      ?.addEventListener("click", () => navigateTo("practice"));
  };

  root.innerHTML = "";

  void withGlobalLoading(async () => {
    try {
      const data = await callCommand<DashboardSummaryDto>("get_dashboard_summary");
      if (root.isConnected) {
        render(data, false);
      }
    } catch {
      if (root.isConnected) {
        render(DEFAULT_SUMMARY, false);
      }
    }
  }, "Đang tải thống kê...");
}

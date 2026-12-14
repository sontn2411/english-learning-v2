import { setSafeText } from "./utils/sanitize";

export type PageId =
  | "dashboard"
  | "dictionary"
  | "vocabulary"
  | "practice"
  | "review"
  | "settings";

const PAGE_LABELS: Record<PageId, string> = {
  dashboard: "Tổng quan tiến độ học tập",
  dictionary: "Tra cứu từ điển AI",
  vocabulary: "Kho từ vựng cá nhân",
  practice: "Luyện tập từ vựng",
  review: "Ôn tập theo lịch thông minh",
  settings: "Cài đặt khóa truy cập AI",
};

function renderPage(pageId: PageId): void {
  const root = document.getElementById("page-root");
  if (!root) return;

  root.innerHTML = `
    <section class="card">
      <h2 id="page-heading" style="margin-top: 0;"></h2>
      <p style="color: var(--text-muted); margin-bottom: 0;">
        Màn hình đang sẵn sàng cho giai đoạn triển khai tính năng (Phase 3–8).
      </p>
    </section>
  `;
  setSafeText(document.getElementById("page-heading"), PAGE_LABELS[pageId]);
}

function initNavigation(): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>(".nav-item[data-page]");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const page = btn.dataset.page as PageId | undefined;
      if (!page) return;
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderPage(page);
    });
  });

  renderPage("dashboard");
}

document.addEventListener("DOMContentLoaded", initNavigation);

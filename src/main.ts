import { mountDashboardPage } from "./pages/dashboard";
import { mountDictionaryPage } from "./pages/dictionary";
import { mountPracticePage } from "./pages/practice";
import { mountReviewPage } from "./pages/review";
import { mountSettingsPage } from "./pages/settings";
import { mountVocabularyPage } from "./pages/vocabulary";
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

function navigateTo(pageId: PageId): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>(".nav-item[data-page]");
  buttons.forEach((b) => {
    b.classList.toggle("active", b.dataset.page === pageId);
  });
  renderPage(pageId);
}

function renderPage(pageId: PageId): void {
  const root = document.getElementById("page-root");
  if (!root) return;

  if (pageId === "dashboard") {
    mountDashboardPage(root, navigateTo);
    return;
  }
  if (pageId === "dictionary") {
    mountDictionaryPage(root);
    return;
  }
  if (pageId === "vocabulary") {
    mountVocabularyPage(root);
    return;
  }
  if (pageId === "practice") {
    mountPracticePage(root);
    return;
  }
  if (pageId === "review") {
    mountReviewPage(root);
    return;
  }
  if (pageId === "settings") {
    mountSettingsPage(root);
    return;
  }

  root.innerHTML = `
    <section class="card">
      <h2 id="page-heading" style="margin-top: 0;"></h2>
      <p style="color: var(--text-muted); margin-bottom: 0;">
        Màn hình đang sẵn sàng cho các giai đoạn triển khai tiếp theo.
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

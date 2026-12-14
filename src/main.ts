import "@fontsource/baloo-2/700.css";
import "@fontsource/baloo-2/800.css";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/noto-sans/400.css";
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

interface MenuItem {
  id: PageId;
  label: string;
  icon: string;
  disabled?: boolean;
}

const ISLAND_MENU_ITEMS: MenuItem[] = [
  { id: "dictionary", label: "Từ điển", icon: "/assets/dictionary.webp" },
  { id: "vocabulary", label: "Từ vựng của tôi", icon: "/assets/vocabulary.webp" },
  { id: "practice", label: "Luyện tập", icon: "/assets/practice.webp" },
  { id: "review", label: "Ôn tập", icon: "/assets/review.webp", disabled: true },
  { id: "dashboard", label: "Thống kê", icon: "/assets/dashboard.webp" },
];

export function isPageDisabled(pageId: PageId): boolean {
  return ISLAND_MENU_ITEMS.some((m) => m.id === pageId && Boolean(m.disabled));
}

let activePage: PageId = "dashboard";
let isMenuOpen = false;

function renderLayout(): void {
  const app = document.getElementById("app");
  if (!app) return;

  app.innerHTML = `
    <div class="layout-shell">
      <header class="app-header">
        <button type="button" id="btn-brand-home" class="brand-btn" aria-label="Về trang Thống kê">
          <img src="/assets/logo.png" alt="English Learning V2" class="brand-logo" />
        </button>

        <div class="page-title-banner">
          <h2 id="page-title" class="page-title-text"></h2>
        </div>

        <div class="header-actions">
          <button type="button" id="btn-settings-header" class="header-icon-btn" aria-label="Cài đặt">
            <img src="/assets/icon-setting.webp" alt="Cài đặt" class="header-action-icon" />
          </button>
          <button type="button" id="btn-menu-toggle" class="header-icon-btn" aria-label="Mở menu" aria-expanded="false">
            <img src="/assets/icon-menu.webp" alt="Menu" class="header-action-icon" />
          </button>
        </div>
      </header>

      <div id="menu-overlay" class="menu-overlay" aria-label="Menu điều hướng" aria-hidden="true">
        <button type="button" id="btn-menu-close" class="menu-close-btn" aria-label="Đóng menu">
          <img src="/assets/icon-close.webp" alt="Đóng" class="menu-close-icon" />
        </button>

        <nav class="island-menu-row">
          ${ISLAND_MENU_ITEMS.map(
            (item) => `
              <button type="button" class="island-menu-item${item.disabled ? " is-disabled" : ""}" data-page="${item.id}" aria-label="${item.label}"${item.disabled ? ' disabled aria-disabled="true" title="Đang phát triển"' : ""}>
                <img src="/assets/arrow-active-menu.webp" alt="" class="island-active-arrow" />
                <img src="${item.icon}" alt="${item.label}" class="island-icon" />
                <span class="island-label-banner">${item.label}</span>
              </button>
            `,
          ).join("")}
        </nav>
      </div>

      <main id="page-root" class="page-root"></main>

      <nav class="quick-menu-dock" aria-label="Menu nhanh">
        ${ISLAND_MENU_ITEMS.filter((item) => !item.disabled)
          .map(
            (item) => `
            <button type="button" class="quick-dock-item" data-page="${item.id}" aria-label="${item.label}" title="${item.label}">
              <img src="/assets/arrow-active-menu.webp" alt="" class="quick-dock-arrow" />
              <img src="${item.icon}" alt="" class="quick-dock-icon" />
              <span class="quick-dock-banner">${item.label}</span>
            </button>
          `,
          )
          .join("")}
      </nav>

      <div id="global-loading" class="global-loading" role="status" aria-live="polite" aria-hidden="true">
        <div class="global-loading-card">
          <div class="global-loading-spinner">
            <img src="/assets/logo-favicon.png" alt="" class="global-loading-logo" />
          </div>
          <p id="global-loading-text" class="global-loading-text">Đang tải dữ liệu...</p>
        </div>
      </div>
    </div>
  `;

  const toggleBtn = document.getElementById("btn-menu-toggle");
  const closeBtn = document.getElementById("btn-menu-close");
  const overlay = document.getElementById("menu-overlay");
  const brandBtn = document.getElementById("btn-brand-home");
  const settingsBtn = document.getElementById("btn-settings-header");

  const setMenuOpen = (open: boolean) => {
    isMenuOpen = open;
    if (overlay) {
      overlay.classList.toggle("is-open", open);
      overlay.setAttribute("aria-hidden", String(!open));
    }
    toggleBtn?.setAttribute("aria-expanded", String(open));
  };

  toggleBtn?.addEventListener("click", () => setMenuOpen(!isMenuOpen));
  closeBtn?.addEventListener("click", () => setMenuOpen(false));
  overlay?.addEventListener("click", (e) => {
    if (e.target === overlay) setMenuOpen(false);
  });

  brandBtn?.addEventListener("click", () => {
    setMenuOpen(false);
    navigateTo("dashboard");
  });

  settingsBtn?.addEventListener("click", () => {
    setMenuOpen(false);
    navigateTo("settings");
  });

  document.querySelectorAll<HTMLButtonElement>(".island-menu-item[data-page], .quick-dock-item[data-page]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.disabled || btn.classList.contains("is-disabled")) return;
      const page = btn.dataset.page as PageId | undefined;
      if (!page) return;
      setMenuOpen(false);
      navigateTo(page);
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isMenuOpen) {
      setMenuOpen(false);
    }
  });

  navigateTo("dashboard");
}

function navigateTo(pageId: PageId): void {
  if (isPageDisabled(pageId)) {
    return;
  }
  activePage = pageId;
  document.querySelectorAll<HTMLButtonElement>(".island-menu-item[data-page], .quick-dock-item[data-page]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.page === pageId);
  });

  const pageRoot = document.getElementById("page-root");
  if (!pageRoot) return;

  const label =
    pageId === "settings"
      ? "Cài đặt"
      : ISLAND_MENU_ITEMS.find((m) => m.id === activePage)?.label ?? "";
  setSafeText(document.getElementById("page-title"), label);

  if (pageId === "dashboard") {
    mountDashboardPage(pageRoot, navigateTo);
    return;
  }
  if (pageId === "dictionary") {
    mountDictionaryPage(pageRoot);
    return;
  }
  if (pageId === "vocabulary") {
    mountVocabularyPage(pageRoot);
    return;
  }
  if (pageId === "practice") {
    mountPracticePage(pageRoot);
    return;
  }
  if (pageId === "review") {
    mountReviewPage(pageRoot, navigateTo);
    return;
  }
  if (pageId === "settings") {
    mountSettingsPage(pageRoot);
    return;
  }
}

document.addEventListener("DOMContentLoaded", renderLayout);

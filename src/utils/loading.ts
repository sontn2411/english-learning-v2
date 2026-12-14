let activeLoadingCount = 0;

export function updateGlobalLoadingText(message: string): void {
  const textEl = document.getElementById("global-loading-text");
  if (textEl) {
    textEl.textContent = message;
  }
}

export function showGlobalLoading(message = "Đang tải dữ liệu..."): void {
  activeLoadingCount += 1;
  const overlay = document.getElementById("global-loading");
  const textEl = document.getElementById("global-loading-text");
  if (textEl) {
    textEl.textContent = message;
  }
  if (overlay) {
    overlay.classList.add("is-visible");
    overlay.setAttribute("aria-hidden", "false");
  }
}

export function hideGlobalLoading(): void {
  activeLoadingCount = Math.max(0, activeLoadingCount - 1);
  if (activeLoadingCount > 0) return;

  const overlay = document.getElementById("global-loading");
  if (overlay) {
    overlay.classList.remove("is-visible");
    overlay.setAttribute("aria-hidden", "true");
  }
}

export function resetGlobalLoading(): void {
  activeLoadingCount = 0;
  const overlay = document.getElementById("global-loading");
  if (overlay) {
    overlay.classList.remove("is-visible");
    overlay.setAttribute("aria-hidden", "true");
  }
}

export async function withGlobalLoading<T>(
  task: () => Promise<T>,
  message = "Đang tải dữ liệu...",
): Promise<T> {
  showGlobalLoading(message);
  try {
    return await task();
  } finally {
    hideGlobalLoading();
  }
}

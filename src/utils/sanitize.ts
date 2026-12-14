const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Mã hóa chuỗi văn bản trước khi đưa vào HTML để phòng chống XSS. */
export function escapeHtml(raw: string): string {
  return raw.replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

/** Gán văn bản an toàn vào phần tử DOM thông qua textContent. */
export function setSafeText(el: Element | null, text: string): void {
  if (el) {
    el.textContent = text;
  }
}


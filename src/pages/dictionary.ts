import { callCommand, IpcCommandError } from "../api/tauriClient";
import { showToast } from "../components/toast";
import { escapeHtml } from "../utils/sanitize";

export interface ExamplePair {
  en: string;
  vi: string;
}

export interface DictionaryEntryDto {
  word: string;
  meaningVi: string;
  definitionEn: string;
  ipa: string;
  partOfSpeech: string;
  level: string;
  examples: ExamplePair[];
  synonyms: string[];
  antonyms: string[];
  collocations: string[];
  alreadySaved: boolean;
}

function renderTagList(items: string[], emptyLabel: string): string {
  if (items.length === 0) {
    return `<span class="muted-text">${escapeHtml(emptyLabel)}</span>`;
  }
  return items
    .map((item) => `<span class="tag-pill">${escapeHtml(item)}</span>`)
    .join("");
}

function renderDictionaryResult(entry: DictionaryEntryDto): string {
  const examplesHtml = entry.examples
    .map(
      (ex) => `
        <li class="example-item">
          <div class="example-en">${escapeHtml(ex.en)}</div>
          <div class="example-vi">${escapeHtml(ex.vi)}</div>
        </li>
      `,
    )
    .join("");

  return `
    <div class="card dict-result">
      <div class="dict-header">
        <div>
          <div class="dict-word-row">
            <h3 class="dict-word">${escapeHtml(entry.word)}</h3>
            <span class="badge badge-level">${escapeHtml(entry.level)}</span>
            <span class="badge badge-pos">${escapeHtml(entry.partOfSpeech)}</span>
          </div>
          <div class="dict-ipa">${escapeHtml(entry.ipa)}</div>
        </div>
        <button
          id="btn-save-vocab"
          class="btn ${entry.alreadySaved ? "btn-secondary" : "btn-primary"}"
          ${entry.alreadySaved ? "disabled" : ""}
        >
          ${entry.alreadySaved ? "Đã có trong kho" : "Lưu vào kho cá nhân"}
        </button>
      </div>

      <div class="dict-section">
        <div class="dict-label">Nghĩa tiếng Việt</div>
        <div class="dict-meaning">${escapeHtml(entry.meaningVi)}</div>
      </div>

      <div class="dict-section">
        <div class="dict-label">Định nghĩa tiếng Anh (A1–A2)</div>
        <div>${escapeHtml(entry.definitionEn)}</div>
      </div>

      <div class="dict-section">
        <div class="dict-label">Câu ví dụ</div>
        <ul class="example-list">${examplesHtml}</ul>
      </div>

      <div class="dict-grid">
        <div class="dict-section">
          <div class="dict-label">Từ đồng nghĩa</div>
          <div class="tag-row">${renderTagList(entry.synonyms, "Chưa có gợi ý")}</div>
        </div>
        <div class="dict-section">
          <div class="dict-label">Từ trái nghĩa</div>
          <div class="tag-row">${renderTagList(entry.antonyms, "Chưa có gợi ý")}</div>
        </div>
        <div class="dict-section">
          <div class="dict-label">Cụm từ thường đi cùng</div>
          <div class="tag-row">${renderTagList(entry.collocations, "Chưa có gợi ý")}</div>
        </div>
      </div>
    </div>
  `;
}

/** Khởi tạo và hiển thị màn hình Tra cứu từ điển AI. */
export function mountDictionaryPage(root: HTMLElement): void {
  root.innerHTML = `
    <section class="page-stack">
      <div class="card">
        <h2 style="margin-top: 0;">Tra cứu từ điển tiếng Anh bằng AI</h2>
        <p class="muted-text" style="margin-top: 4px;">
          Nhập một từ tiếng Anh để xem nghĩa tiếng Việt, phiên âm IPA, ví dụ và cụm từ gợi ý ở mức A1–A2.
        </p>
        <form id="dict-search-form" class="search-row">
          <input
            id="dict-word-input"
            type="text"
            class="input"
            placeholder="Ví dụ: breakfast, family, travel..."
            maxlength="64"
            autocomplete="off"
          />
          <button id="btn-lookup" type="submit" class="btn btn-primary">Tra cứu</button>
        </form>
      </div>
      <div id="dict-result-container"></div>
    </section>
  `;

  const form = document.getElementById("dict-search-form") as HTMLFormElement | null;
  const input = document.getElementById("dict-word-input") as HTMLInputElement | null;
  const submitBtn = document.getElementById("btn-lookup") as HTMLButtonElement | null;
  const resultContainer = document.getElementById("dict-result-container");

  if (!form || !input || !submitBtn || !resultContainer) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const word = input.value.trim();
    if (!word) {
      showToast("Vui lòng nhập từ tiếng Anh cần tra cứu.", "error");
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Đang tra cứu...";
    resultContainer.innerHTML = `<div class="card muted-text">Đang tra cứu thông tin từ vựng bằng AI...</div>`;

    try {
      const entry = await callCommand<DictionaryEntryDto>("lookup_word", { word });
      resultContainer.innerHTML = renderDictionaryResult(entry);

      const saveBtn = document.getElementById("btn-save-vocab") as HTMLButtonElement | null;
      if (saveBtn && !entry.alreadySaved) {
        saveBtn.addEventListener("click", async () => {
          try {
            await callCommand("save_vocabulary", {
              input: {
                word: entry.word,
                meaningVi: entry.meaningVi,
                definitionEn: entry.definitionEn,
                ipa: entry.ipa,
                partOfSpeech: entry.partOfSpeech,
                level: entry.level,
                examples: entry.examples,
                synonyms: entry.synonyms,
                antonyms: entry.antonyms,
                collocations: entry.collocations,
                notes: "",
                topicId: null,
              },
            });
            saveBtn.disabled = true;
            saveBtn.textContent = "Đã có trong kho";
            saveBtn.className = "btn btn-secondary";
            showToast(`Đã lưu từ "${entry.word}" vào kho cá nhân.`, "success");
          } catch (err) {
            const msg =
              err instanceof IpcCommandError
                ? err.message
                : "Tính năng lưu từ vựng sẽ sẵn sàng sau khi hoàn tất Phase 4.";
            showToast(msg, "error");
          }
        });
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Không thể tra cứu từ lúc này. Vui lòng thử lại.";
      resultContainer.innerHTML = `<div class="card error-box">${escapeHtml(message)}</div>`;
      showToast(message, "error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Tra cứu";
    }
  });
}

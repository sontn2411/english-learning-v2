import "../styles/dictionary.css";
import { callCommand } from "../api/tauriClient";
import { enhanceSelects } from "../components/FantasySelect";
import { withGlobalLoading } from "../utils/loading";
import { escapeHtml } from "../utils/sanitize";

interface ExamplePair {
  en: string;
  vi: string;
}

interface DictionaryEntryDto {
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

interface TopicDto {
  id: number;
  name: string;
  isDefault: boolean;
  wordCount: number;
}

function speakWord(word: string): void {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(word);
  utter.lang = "en-US";
  utter.rate = 0.92;
  window.speechSynthesis.speak(utter);
}

export function mountDictionaryPage(root: HTMLElement): void {
  let topics: TopicDto[] = [];
  let entry: DictionaryEntryDto | null = null;
  let errorMsg = "";
  let savedBanner = "";
  let lastQuery = "";

  const render = () => {
    const topicOptions = topics
      .map(
        (t) =>
          `<option value="${t.id}" ${t.isDefault ? "selected" : ""}>${escapeHtml(t.name)}</option>`,
      )
      .join("");

    const resultHtml = !entry
      ? `<div class="dict-empty">Nhập một từ hoặc cụm từ tiếng Anh để AI giải nghĩa, phiên âm IPA, ví dụ và từ đồng nghĩa.</div>`
      : `
        <div class="dict-entry-head">
          <div class="dict-word-group">
            <h3 class="dict-word">${escapeHtml(entry.word)}</h3>
            <span class="ipa-text dict-ipa">${escapeHtml(entry.ipa)}</span>
            <span class="dict-badge">${escapeHtml(entry.partOfSpeech)}</span>
            <span class="dict-badge dict-badge-level">${escapeHtml(entry.level)}</span>
            <button type="button" id="btn-dict-speak" class="dict-chip-btn">🔊 Phát âm</button>
          </div>

          <div class="dict-save-bar">
            ${
              entry.alreadySaved
                ? `<span class="dict-saved-pill">✓ Đã lưu trong kho</span>`
                : `
                  <select id="dict-topic-select" class="dict-select" aria-label="Chọn chủ đề">
                    <option value="">Không chọn chủ đề</option>
                    ${topicOptions}
                  </select>
                  <button type="button" id="btn-dict-save" class="fantasy-btn">Lưu từ vựng</button>
                `
            }
          </div>
        </div>

        ${savedBanner ? `<div class="dict-saved-pill">${escapeHtml(savedBanner)}</div>` : ""}

        <div class="dict-meaning-box">
          <div class="dict-meaning-vi">${escapeHtml(entry.meaningVi)}</div>
          <div class="dict-def-en">${escapeHtml(entry.definitionEn)}</div>
        </div>

        <div class="dict-grid-two">
          <div class="dict-subcard">
            <h4>Ví dụ ngữ cảnh</h4>
            ${
              entry.examples.length === 0
                ? `<p class="dict-example-vi">Chưa có ví dụ.</p>`
                : `<ul class="dict-example-list">
                    ${entry.examples
                      .map(
                        (ex) => `
                          <li>
                            <div>${escapeHtml(ex.en)}</div>
                            <div class="dict-example-vi">${escapeHtml(ex.vi)}</div>
                          </li>
                        `,
                      )
                      .join("")}
                  </ul>`
            }
          </div>

          <div class="dict-subcard">
            <h4>Từ liên quan & Collocations</h4>
            <div class="dict-tags">
              ${entry.synonyms.map((s) => `<span class="dict-tag">≈ ${escapeHtml(s)}</span>`).join("")}
              ${entry.antonyms.map((a) => `<span class="dict-tag">≠ ${escapeHtml(a)}</span>`).join("")}
              ${entry.collocations.map((c) => `<span class="dict-tag">• ${escapeHtml(c)}</span>`).join("")}
              ${
                entry.synonyms.length + entry.antonyms.length + entry.collocations.length === 0
                  ? `<span class="dict-example-vi">Chưa có dữ liệu mở rộng.</span>`
                  : ""
              }
            </div>
          </div>
        </div>
      `;

    root.innerHTML = `
      <div class="dict-shell">
        <section class="dict-search-card">
          <form id="dict-search-form" class="dict-search-form">
            <input
              id="dict-search-input"
              class="dict-input"
              type="text"
              placeholder="Nhập từ tiếng Anh cần tra cứu (ví dụ: resilient, serendipity)..."
              value="${escapeHtml(lastQuery)}"
              autocomplete="off"
            />
            <button type="submit" class="fantasy-btn">Tra cứu</button>
          </form>
          <div class="dict-samples">
            <span>Gợi ý nhanh:</span>
            ${["resilient", "ephemeral", "pragmatic", "eloquent"]
              .map(
                (w) =>
                  `<button type="button" class="dict-chip-btn dict-sample-btn" data-word="${w}">${w}</button>`,
              )
              .join("")}
          </div>
          ${errorMsg ? `<div class="dict-error">${escapeHtml(errorMsg)}</div>` : ""}
        </section>

        <section class="dict-result-card">
          ${resultHtml}
        </section>
      </div>
    `;
    enhanceSelects(root);

    const form = document.getElementById("dict-search-form") as HTMLFormElement | null;
    const input = document.getElementById("dict-search-input") as HTMLInputElement | null;

    const runLookup = async (word: string) => {
      const trimmed = word.trim();
      if (!trimmed) return;
      lastQuery = trimmed;
      errorMsg = "";
      savedBanner = "";

      await withGlobalLoading(async () => {
        try {
          entry = await callCommand<DictionaryEntryDto>("lookup_word", { word: trimmed });
        } catch (err) {
          errorMsg = err instanceof Error ? err.message : String(err);
        }
        if (root.isConnected) render();
      }, `Đang tra cứu "${trimmed}"...`);
    };

    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      void runLookup(input?.value ?? "");
    });

    document.querySelectorAll<HTMLButtonElement>(".dict-sample-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const word = btn.dataset.word ?? "";
        void runLookup(word);
      });
    });

    document.getElementById("btn-dict-speak")?.addEventListener("click", () => {
      if (entry) speakWord(entry.word);
    });

    document.getElementById("btn-dict-save")?.addEventListener("click", () => {
      if (!entry) return;
      const select = document.getElementById("dict-topic-select") as HTMLSelectElement | null;
      const topicId = select?.value ? Number(select.value) : null;

      void withGlobalLoading(async () => {
        try {
          await callCommand("save_vocabulary", {
            input: {
              word: entry!.word,
              meaningVi: entry!.meaningVi,
              definitionEn: entry!.definitionEn,
              ipa: entry!.ipa,
              partOfSpeech: entry!.partOfSpeech,
              level: entry!.level,
              examples: entry!.examples,
              synonyms: entry!.synonyms,
              antonyms: entry!.antonyms,
              collocations: entry!.collocations,
              notes: "",
              topicId,
            },
          });
          entry = { ...entry!, alreadySaved: true };
          savedBanner = `Đã lưu "${entry.word}" vào kho từ vựng.`;
        } catch (err) {
          errorMsg = err instanceof Error ? err.message : String(err);
        }
        if (root.isConnected) render();
      }, "Đang lưu từ vựng...");
    });
  };

  root.innerHTML = "";
  void withGlobalLoading(async () => {
    try {
      topics = await callCommand<TopicDto[]>("list_topics");
    } catch {
      topics = [];
    }
    if (root.isConnected) render();
  }, "Đang chuẩn bị Từ điển...");
}

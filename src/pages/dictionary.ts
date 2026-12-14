import "../styles/dictionary.css";
import { callCommand } from "../api/tauriClient";
import { enhanceSelects } from "../components/FantasySelect";
import { updateGlobalLoadingText, withGlobalLoading } from "../utils/loading";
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

interface BatchLookupItemDto {
  word: string;
  status: "ok" | "already_saved" | "error";
  entry: DictionaryEntryDto | null;
  suggestedTopicId: number | null;
  suggestedTopicName: string | null;
  errorVi: string | null;
}

interface BatchLookupResultDto {
  items: BatchLookupItemDto[];
}

interface BatchSaveResultDto {
  savedCount: number;
  skippedCount: number;
}

function parseWordList(raw: string): string[] {
  const seen = new Set<string>();
  const words: string[] = [];
  for (const part of raw.split(/[\r\n,;]+/)) {
    const cleaned = part.trim().toLowerCase();
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      words.push(cleaned);
    }
  }
  return words;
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
  let mode: "single" | "batch" = "single";
  let topics: TopicDto[] = [];
  let entry: DictionaryEntryDto | null = null;
  let batchText = "";
  let batchItems: BatchLookupItemDto[] = [];
  let errorMsg = "";
  let savedBanner = "";
  let lastQuery = "";

  const renderBatchResultHtml = () => {
    if (batchItems.length === 0) {
      return `<div class="dict-empty">Dán danh sách từ hoặc nạp file <code>.txt</code> rồi bấm <strong>Tra cứu danh sách</strong>. AI sẽ tự phân tích và gợi ý chủ đề cho từng từ.</div>`;
    }

    const okItems = batchItems.filter((it) => it.status === "ok" && it.entry);
    const savedCount = batchItems.filter((it) => it.status === "already_saved").length;
    const errCount = batchItems.filter((it) => it.status === "error").length;

    return `
      <div class="dict-batch-summary">
        <div class="dict-batch-counts">
          <span class="dict-badge">Từ mới: ${okItems.length}</span>
          <span class="dict-saved-pill">Đã có: ${savedCount}</span>
          ${errCount > 0 ? `<span class="dict-badge dict-badge-err">Lỗi: ${errCount}</span>` : ""}
        </div>
        <button type="button" id="btn-dict-save-all" class="fantasy-btn" ${okItems.length === 0 ? "disabled" : ""}>
          Lưu toàn bộ (${okItems.length})
        </button>
      </div>
      ${savedBanner ? `<div class="dict-saved-pill">${escapeHtml(savedBanner)}</div>` : ""}

      <div class="dict-batch-list">
        ${batchItems
          .map((item, idx) => {
            if (item.status === "already_saved") {
              return `
                <div class="dict-batch-row">
                  <div class="dict-batch-info">
                    <span class="dict-batch-word">${escapeHtml(item.word)}</span>
                    <span class="dict-example-vi">Từ này đã có trong kho từ vựng của bạn.</span>
                  </div>
                  <span class="dict-saved-pill">Đã có</span>
                </div>
              `;
            }

            if (item.status === "error" || !item.entry) {
              return `
                <div class="dict-batch-row">
                  <div class="dict-batch-info">
                    <span class="dict-batch-word">${escapeHtml(item.word)}</span>
                    <span class="dict-batch-err-text">${escapeHtml(item.errorVi ?? "Không tra cứu được từ này.")}</span>
                  </div>
                  <div class="dict-batch-actions">
                    <span class="dict-badge dict-badge-err">Lỗi</span>
                    <button type="button" class="dict-chip-btn dict-batch-retry-btn" data-index="${idx}">Thử lại</button>
                  </div>
                </div>
              `;
            }

            const e = item.entry;
            const firstEx = e.examples[0];
            return `
              <div class="dict-batch-row">
                <div class="dict-batch-info">
                  <div class="dict-batch-word-line">
                    <span class="dict-batch-word">${escapeHtml(e.word)}</span>
                    <span class="ipa-text dict-ipa">${escapeHtml(e.ipa)}</span>
                    <span class="dict-badge">${escapeHtml(e.partOfSpeech)}</span>
                    <span class="dict-badge dict-badge-level">${escapeHtml(e.level)}</span>
                    <button type="button" class="dict-chip-btn dict-batch-speak-btn" data-word="${escapeHtml(e.word)}" aria-label="Phát âm ${escapeHtml(e.word)}">🔊</button>
                  </div>
                  <div class="dict-batch-meaning">${escapeHtml(e.meaningVi)}</div>
                  ${firstEx ? `<div class="dict-example-vi">${escapeHtml(firstEx.en)} — ${escapeHtml(firstEx.vi)}</div>` : ""}
                </div>
                <div class="dict-batch-actions">
                  <select class="dict-select dict-batch-topic" data-index="${idx}" aria-label="Chủ đề cho ${escapeHtml(e.word)}">
                    <option value="">Không chọn chủ đề</option>
                    ${
                      item.suggestedTopicId === null && item.suggestedTopicName
                        ? `<option value="__new__" selected>✨ Mới: ${escapeHtml(item.suggestedTopicName)}</option>`
                        : ""
                    }
                    ${topics
                      .map(
                        (t) =>
                          `<option value="${t.id}" ${item.suggestedTopicId === t.id ? "selected" : ""}>${escapeHtml(t.name)}</option>`,
                      )
                      .join("")}
                  </select>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  };

  const render = () => {
    const topicOptions = topics
      .map(
        (t) =>
          `<option value="${t.id}" ${t.isDefault ? "selected" : ""}>${escapeHtml(t.name)}</option>`,
      )
      .join("");

    const parsedWords = parseWordList(batchText);

    const searchCardHtml =
      mode === "single"
        ? `
          <form id="dict-search-form" class="dict-search-form" autocomplete="off">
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
        `
        : `
          <textarea
            id="dict-batch-input"
            class="dict-textarea"
            placeholder="Nhập hoặc dán danh sách từ tiếng Anh (mỗi dòng 1 từ hoặc cách nhau bởi dấu phẩy — hệ thống sẽ tự chia nhóm để tra cứu)..."
          >${escapeHtml(batchText)}</textarea>
          <div class="dict-batch-controls">
            <div class="dict-batch-left-ctrl">
              <label class="dict-sec-btn" for="dict-batch-file">📄 Nạp file .txt</label>
              <input id="dict-batch-file" type="file" accept=".txt,text/plain" hidden />
              <span id="dict-batch-count" class="dict-badge">
                ${parsedWords.length} từ
              </span>
            </div>
            <button type="button" id="btn-dict-batch-lookup" class="fantasy-btn">Tra cứu danh sách</button>
          </div>
        `;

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
          <div class="dict-mode-tabs" role="tablist" aria-label="Chế độ tra cứu">
            <button type="button" class="dict-mode-tab ${mode === "single" ? "is-active" : ""}" data-mode="single">Tra đơn</button>
            <button type="button" class="dict-mode-tab ${mode === "batch" ? "is-active" : ""}" data-mode="batch">Tra nhiều từ</button>
          </div>
          ${searchCardHtml}
          ${errorMsg ? `<div class="dict-error">${escapeHtml(errorMsg)}</div>` : ""}
        </section>

        <section class="dict-result-card">
          ${mode === "single" ? resultHtml : renderBatchResultHtml()}
        </section>
      </div>
    `;
    enhanceSelects(root);

    document.querySelectorAll<HTMLButtonElement>(".dict-mode-tab[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextMode = btn.dataset.mode as "single" | "batch";
        if (nextMode === mode) return;
        mode = nextMode;
        errorMsg = "";
        savedBanner = "";
        render();
      });
    });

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

    const batchTextarea = document.getElementById("dict-batch-input") as HTMLTextAreaElement | null;
    const batchCountEl = document.getElementById("dict-batch-count");
    batchTextarea?.addEventListener("input", () => {
      batchText = batchTextarea.value;
      const count = parseWordList(batchText).length;
      if (batchCountEl) {
        batchCountEl.textContent = `${count} từ`;
      }
    });

    const fileInput = document.getElementById("dict-batch-file") as HTMLInputElement | null;
    fileInput?.addEventListener("change", () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      const MAX_TXT_BYTES = 512 * 1024;
      if (file.size > MAX_TXT_BYTES) {
        errorMsg = "Tệp .txt vượt quá giới hạn 512 KB. Vui lòng chia nhỏ danh sách từ.";
        fileInput.value = "";
        render();
        return;
      }
      void file.text().then((content) => {
        batchText = batchText.trim() ? `${batchText.trim()}\n${content}` : content;
        errorMsg = "";
        fileInput.value = "";
        render();
      });
    });

    document.getElementById("btn-dict-batch-lookup")?.addEventListener("click", () => {
      const words = parseWordList(batchText);
      errorMsg = "";
      savedBanner = "";
      if (words.length === 0) {
        errorMsg = "Vui lòng nhập ít nhất 1 từ tiếng Anh hợp lệ.";
        render();
        return;
      }

      const UI_SLICE_SIZE = 16;
      const slices: string[][] = [];
      for (let i = 0; i < words.length; i += UI_SLICE_SIZE) {
        slices.push(words.slice(i, i + UI_SLICE_SIZE));
      }

      void withGlobalLoading(async () => {
        const aggregated: BatchLookupItemDto[] = [];
        try {
          let processed = 0;
          for (const slice of slices) {
            updateGlobalLoadingText(
              `Đang tra cứu ${Math.min(processed + slice.length, words.length)}/${words.length} từ bằng AI...`,
            );
            const res = await callCommand<BatchLookupResultDto>("lookup_words_batch", {
              words: slice,
            });
            aggregated.push(...res.items);
            processed += slice.length;
          }
          batchItems = aggregated;
        } catch (err) {
          if (aggregated.length > 0) {
            batchItems = aggregated;
          }
          errorMsg = err instanceof Error ? err.message : String(err);
        }
        if (root.isConnected) render();
      }, `Đang tra cứu ${words.length} từ bằng AI...`);
    });

    document.querySelectorAll<HTMLSelectElement>(".dict-batch-topic[data-index]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const idx = Number(sel.dataset.index);
        const item = batchItems[idx];
        if (!item) return;
        if (sel.value === "__new__") {
          item.suggestedTopicId = null;
        } else {
          item.suggestedTopicId = sel.value ? Number(sel.value) : null;
          if (!sel.value) {
            item.suggestedTopicName = null;
          }
        }
      });
    });

    document.querySelectorAll<HTMLButtonElement>(".dict-batch-speak-btn[data-word]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const word = btn.dataset.word;
        if (word) speakWord(word);
      });
    });

    document.querySelectorAll<HTMLButtonElement>(".dict-batch-retry-btn[data-index]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.index);
        const targetItem = batchItems[idx];
        if (!targetItem) return;

        void withGlobalLoading(async () => {
          try {
            const res = await callCommand<BatchLookupResultDto>("lookup_words_batch", {
              words: [targetItem.word],
            });
            if (res.items[0]) {
              batchItems[idx] = res.items[0];
            }
          } catch (err) {
            targetItem.errorVi = err instanceof Error ? err.message : String(err);
          }
          if (root.isConnected) render();
        }, `Đang thử lại "${targetItem.word}"...`);
      });
    });

    document.getElementById("btn-dict-save-all")?.addEventListener("click", () => {
      const readyItems = batchItems.filter((it) => it.status === "ok" && it.entry);
      if (readyItems.length === 0) return;

      void withGlobalLoading(async () => {
        try {
          const payload = readyItems.map((it) => ({
            word: it.entry!.word,
            meaningVi: it.entry!.meaningVi,
            definitionEn: it.entry!.definitionEn,
            ipa: it.entry!.ipa,
            partOfSpeech: it.entry!.partOfSpeech,
            level: it.entry!.level,
            examples: it.entry!.examples,
            synonyms: it.entry!.synonyms,
            antonyms: it.entry!.antonyms,
            collocations: it.entry!.collocations,
            notes: "",
            topicId: it.suggestedTopicId ?? null,
            newTopicName: it.suggestedTopicId === null ? it.suggestedTopicName ?? null : null,
          }));

          const res = await callCommand<BatchSaveResultDto>("save_vocabularies_batch", {
            items: payload,
          });
          topics = await callCommand<TopicDto[]>("list_topics");

          const savedSet = new Set(readyItems.map((it) => it.word.toLowerCase()));
          batchItems = batchItems.map((it) =>
            savedSet.has(it.word.toLowerCase()) && it.status === "ok"
              ? { ...it, status: "already_saved" }
              : it,
          );
          savedBanner = `Đã lưu thành công ${res.savedCount} từ mới${res.skippedCount > 0 ? ` (bỏ qua ${res.skippedCount} từ trùng)` : ""}.`;
        } catch (err) {
          errorMsg = err instanceof Error ? err.message : String(err);
        }
        if (root.isConnected) render();
      }, `Đang lưu ${readyItems.length} từ vào kho...`);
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

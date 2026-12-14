import "../styles/vocabulary.css";
import { callCommand } from "../api/tauriClient";
import { enhanceSelects } from "../components/FantasySelect";
import { withGlobalLoading } from "../utils/loading";
import { escapeHtml } from "../utils/sanitize";

interface ExamplePair {
  en: string;
  vi: string;
}

interface TopicDto {
  id: number;
  name: string;
  isDefault: boolean;
  wordCount: number;
}

interface VocabularyDto {
  id: number;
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
  notes: string;
  topicId: number | null;
  topicName: string | null;
  status: string;
  masteryLevel: number;
}

function statusLabel(status: string, masteryLevel: number): { text: string; cls: string } {
  const score = Math.max(0, Math.min(3, masteryLevel));
  if (status === "mastered") return { text: `Đã thuộc ${score}/3`, cls: "status-mastered" };
  if (status === "learning") return { text: `Đang học ${score}/3`, cls: "status-learning" };
  return { text: `Mới lưu ${score}/3`, cls: "status-new" };
}

function speakWord(word: string): void {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(word);
  utter.lang = "en-US";
  utter.rate = 0.92;
  window.speechSynthesis.speak(utter);
}

const PAGE_SIZE = 25;

export function mountVocabularyPage(root: HTMLElement): void {
  let topics: TopicDto[] = [];
  let topicsLoaded = false;
  let items: VocabularyDto[] = [];
  let hasMore = false;
  let isLoadingMore = false;
  let savedListScrollTop = 0;
  let selectedId: number | null = null;
  let query = "";
  let topicFilter = "";
  let statusFilter = "";
  let levelFilter = "";
  let feedback = "";
  let errorMsg = "";
  let isEditing = false;

  const buildFilter = (offset: number) => ({
    query: query.trim() || null,
    topicId: topicFilter ? Number(topicFilter) : null,
    status: statusFilter || null,
    level: levelFilter || null,
    limit: PAGE_SIZE + 1,
    offset,
  });

  const loadData = async (loadingMsg: string, refreshTopics = false) => {
    savedListScrollTop = 0;
    await withGlobalLoading(async () => {
      try {
        const vocabPromise = callCommand<VocabularyDto[]>("list_vocabularies", {
          filter: buildFilter(0),
        });
        if (!topicsLoaded || refreshTopics) {
          const [topicRows, vocabRows] = await Promise.all([
            callCommand<TopicDto[]>("list_topics"),
            vocabPromise,
          ]);
          topics = topicRows;
          topicsLoaded = true;
          hasMore = vocabRows.length > PAGE_SIZE;
          items = hasMore ? vocabRows.slice(0, PAGE_SIZE) : vocabRows;
        } else {
          const vocabRows = await vocabPromise;
          hasMore = vocabRows.length > PAGE_SIZE;
          items = hasMore ? vocabRows.slice(0, PAGE_SIZE) : vocabRows;
        }

        if (items.length > 0 && !items.some((v) => v.id === selectedId)) {
          selectedId = items[0].id;
        } else if (items.length === 0) {
          selectedId = null;
        }
        errorMsg = "";
      } catch (err) {
        errorMsg = err instanceof Error ? err.message : String(err);
      }
      if (root.isConnected) render();
    }, loadingMsg);
  };

  const loadMore = async () => {
    if (!hasMore || isLoadingMore) return;
    const listEl = root.querySelector<HTMLElement>(".vocab-items");
    savedListScrollTop = listEl?.scrollTop ?? 0;
    isLoadingMore = true;
    const moreStatusEl = document.getElementById("vocab-load-more-status");
    if (moreStatusEl) moreStatusEl.textContent = "Đang tải thêm...";

    try {
      const nextRows = await callCommand<VocabularyDto[]>("list_vocabularies", {
        filter: buildFilter(items.length),
      });
      hasMore = nextRows.length > PAGE_SIZE;
      const sliced = hasMore ? nextRows.slice(0, PAGE_SIZE) : nextRows;
      items = [...items, ...sliced];
    } finally {
      isLoadingMore = false;
    }
    if (root.isConnected) render();
  };

  const render = () => {
    const selected = items.find((v) => v.id === selectedId) ?? null;

    const listHtml =
      items.length === 0
        ? `<div class="dict-empty">Không có từ vựng nào khớp bộ lọc.</div>`
        : `
          <div class="vocab-table-head">
            <span>Từ vựng</span>
            <span>Loại từ</span>
            <span>Trình độ</span>
            <span>Trạng thái</span>
          </div>
          ${items
            .map((v) => {
              const st = statusLabel(v.status, v.masteryLevel);
              return `
                <button type="button" class="vocab-item ${v.id === selectedId ? "is-selected" : ""}" data-id="${v.id}">
                  <div class="vocab-item-left">
                    <div class="vocab-item-word">${escapeHtml(v.word)} <span class="ipa-text vocab-item-ipa">${escapeHtml(v.ipa)}</span></div>
                    <div class="vocab-item-meaning">${escapeHtml(v.meaningVi)}</div>
                  </div>
                  <span class="vocab-pos-pill">${escapeHtml(v.partOfSpeech)}</span>
                  <span class="vocab-level-pill">${escapeHtml(v.level)}</span>
                  <span class="vocab-status-pill ${st.cls}">${st.text}</span>
                </button>
              `;
            })
            .join("")}
          ${
            hasMore
              ? `<div class="vocab-load-more-wrap">
                  <button type="button" id="btn-vocab-load-more" class="vocab-mini-btn">
                    <span id="vocab-load-more-status">${isLoadingMore ? "Đang tải thêm..." : "Tải thêm từ"}</span>
                  </button>
                </div>`
              : ""
          }
        `;

    const detailHtml = !selected
      ? `<div class="dict-empty">Chọn một từ ở danh sách bên trái để xem chi tiết hoặc chỉnh sửa ghi chú.</div>`
      : `
        <div class="vocab-panel-head">
          <div>
            <h3 class="vocab-panel-title">${escapeHtml(selected.word)}</h3>
            <span class="ipa-text" style="font-size:14px;color:#5c402e;">${escapeHtml(selected.ipa)} • ${escapeHtml(selected.partOfSpeech)} • ${escapeHtml(selected.level)} • Điểm: ${Math.max(0, Math.min(3, selected.masteryLevel))}/3</span>
          </div>
          <button type="button" id="btn-vocab-speak" class="vocab-mini-btn">🔊 Phát âm</button>
        </div>

        ${errorMsg ? `<div class="vocab-feedback is-err">${escapeHtml(errorMsg)}</div>` : ""}
        ${feedback ? `<div class="vocab-feedback">${escapeHtml(feedback)}</div>` : ""}

        <div class="dict-meaning-box">
          <div class="dict-meaning-vi">${escapeHtml(selected.meaningVi)}</div>
          <div class="dict-def-en">${escapeHtml(selected.definitionEn)}</div>
        </div>

        ${
          selected.examples.length > 0
            ? `<div class="dict-subcard">
                <h4>Ví dụ</h4>
                <ul class="dict-example-list">
                  ${selected.examples
                    .slice(0, 2)
                    .map(
                      (ex) => `<li><div>${escapeHtml(ex.en)}</div><div class="dict-example-vi">${escapeHtml(ex.vi)}</div></li>`,
                    )
                    .join("")}
                </ul>
              </div>`
            : ""
        }

        ${
          selected.synonyms.length + selected.antonyms.length + selected.collocations.length > 0
            ? `<div class="vocab-rel-grid">
                ${
                  selected.synonyms.length > 0
                    ? `<div><strong>Đồng nghĩa:</strong> ${escapeHtml(selected.synonyms.slice(0, 4).join(", "))}</div>`
                    : ""
                }
                ${
                  selected.antonyms.length > 0
                    ? `<div><strong>Trái nghĩa:</strong> ${escapeHtml(selected.antonyms.slice(0, 4).join(", "))}</div>`
                    : ""
                }
                ${
                  selected.collocations.length > 0
                    ? `<div><strong>Cụm từ:</strong> ${escapeHtml(selected.collocations.slice(0, 3).join(", "))}</div>`
                    : ""
                }
              </div>`
            : ""
        }

        ${
          isEditing
            ? `
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:4px;">
                <select id="vocab-edit-topic" class="vocab-select" aria-label="Chủ đề">
                  <option value="">Không có chủ đề</option>
                  ${topics
                    .map(
                      (t) =>
                        `<option value="${t.id}" ${selected.topicId === t.id ? "selected" : ""}>${escapeHtml(t.name)}</option>`,
                    )
                    .join("")}
                </select>

                <select id="vocab-edit-status" class="vocab-select" aria-label="Trạng thái">
                  <option value="new" ${selected.status === "new" ? "selected" : ""}>Mới lưu</option>
                  <option value="learning" ${selected.status === "learning" ? "selected" : ""}>Đang học</option>
                  <option value="mastered" ${selected.status === "mastered" ? "selected" : ""}>Đã thuộc</option>
                </select>
              </div>

              <textarea id="vocab-edit-notes" class="vocab-textarea" placeholder="Ghi chú cá nhân...">${escapeHtml(selected.notes)}</textarea>

              <div class="vocab-detail-actions">
                <button type="button" id="btn-vocab-edit-cancel" class="vocab-mini-btn">Hủy</button>
                <button type="button" id="btn-vocab-update" class="fantasy-btn">Lưu thay đổi</button>
              </div>
            `
            : `
              ${
                selected.notes
                  ? `<div class="vocab-rel-grid"><div><strong>Ghi chú:</strong> ${escapeHtml(selected.notes)}</div></div>`
                  : ""
              }

              <div class="vocab-detail-actions" style="margin-top:auto;">
                <button type="button" id="btn-vocab-delete" class="vocab-danger-btn">Xóa từ</button>
                <div class="vocab-detail-right-actions">
                  ${
                    selected.status !== "mastered"
                      ? `<button type="button" id="btn-vocab-master" class="vocab-master-btn">✓ Học thuộc</button>`
                      : `<button type="button" id="btn-vocab-unmaster" class="vocab-mini-btn">↺ Học lại</button>`
                  }
                  <button type="button" id="btn-vocab-edit-toggle" class="fantasy-btn">Chỉnh sửa</button>
                </div>
              </div>
            `
        }
      `;

    const totalTopicWords = topics.reduce((sum, t) => sum + t.wordCount, 0);
    const topicsListHtml = `
      <button type="button" class="vocab-topic-item ${topicFilter === "" ? "is-selected" : ""}" data-topic-id="">
        <span class="vocab-topic-name">Tất cả chủ đề</span>
        <span class="vocab-topic-count">${totalTopicWords}</span>
      </button>
      ${topics
        .map(
          (t) => `
            <button type="button" class="vocab-topic-item ${topicFilter === String(t.id) ? "is-selected" : ""}" data-topic-id="${t.id}">
              <span class="vocab-topic-name">${escapeHtml(t.name)}</span>
              <span class="vocab-topic-count">${t.wordCount}</span>
            </button>
          `,
        )
        .join("")}
    `;

    root.innerHTML = `
      <div class="vocab-shell">
        <article class="vocab-topics-card">
          <div class="vocab-panel-head">
            <h3 class="vocab-panel-title">Chủ đề</h3>
          </div>
          <div class="vocab-topics-list">${topicsListHtml}</div>
          <div class="vocab-topic-create">
            <input id="vocab-new-topic" class="vocab-topic-input" type="text" placeholder="Tên chủ đề mới..." autocomplete="off" />
            <button type="button" id="btn-vocab-add-topic" class="vocab-mini-btn">+ Thêm</button>
          </div>
        </article>

        <section class="vocab-toolbar">
          <input id="vocab-filter-query" class="vocab-input" type="text" placeholder="Tìm kiếm từ vựng hoặc nghĩa..." value="${escapeHtml(query)}" autocomplete="off" />
          <select id="vocab-filter-level" class="vocab-select" aria-label="Lọc trình độ">
            <option value="">Tất cả trình độ</option>
            ${["A1", "A2", "B1", "B2", "C1", "C2"]
              .map((lv) => `<option value="${lv}" ${levelFilter === lv ? "selected" : ""}>${lv}</option>`)
              .join("")}
          </select>
          <select id="vocab-filter-status" class="vocab-select" aria-label="Lọc trạng thái">
            <option value="">Tất cả trạng thái</option>
            <option value="new" ${statusFilter === "new" ? "selected" : ""}>Mới lưu</option>
            <option value="learning" ${statusFilter === "learning" ? "selected" : ""}>Đang học</option>
            <option value="mastered" ${statusFilter === "mastered" ? "selected" : ""}>Đã thuộc</option>
          </select>
          <button type="button" id="btn-vocab-search" class="vocab-mini-btn">Lọc</button>
        </section>

        <article class="vocab-list-card">
          <div class="vocab-panel-head">
            <h3 class="vocab-panel-title">Danh sách từ (${items.length}${hasMore ? "+" : ""})</h3>
          </div>
          ${!selected && errorMsg ? `<div class="vocab-feedback is-err">${escapeHtml(errorMsg)}</div>` : ""}
          <div class="vocab-items">${listHtml}</div>
        </article>

        <div class="vocab-detail-wrap">
          <div class="vocab-detail-banner">
            <span class="vocab-detail-banner-text">Chi tiết từ vựng</span>
          </div>
          <article class="vocab-detail-card">
            ${detailHtml}
          </article>
        </div>
      </div>
    `;
    enhanceSelects(root);

    const applyFilter = () => {
      query = (document.getElementById("vocab-filter-query") as HTMLInputElement | null)?.value ?? "";
      statusFilter = (document.getElementById("vocab-filter-status") as HTMLSelectElement | null)?.value ?? "";
      levelFilter = (document.getElementById("vocab-filter-level") as HTMLSelectElement | null)?.value ?? "";
      feedback = "";
      isEditing = false;
      void loadData("Đang lọc kho từ vựng...");
    };

    document.getElementById("btn-vocab-search")?.addEventListener("click", applyFilter);
    document.getElementById("vocab-filter-query")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") applyFilter();
    });
    document.getElementById("vocab-filter-status")?.addEventListener("change", applyFilter);
    document.getElementById("vocab-filter-level")?.addEventListener("change", applyFilter);

    document.querySelectorAll<HTMLButtonElement>(".vocab-topic-item[data-topic-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        topicFilter = btn.dataset.topicId ?? "";
        feedback = "";
        void loadData("Đang lọc theo chủ đề...");
      });
    });

    document.getElementById("btn-vocab-add-topic")?.addEventListener("click", () => {
      const input = document.getElementById("vocab-new-topic") as HTMLInputElement | null;
      const name = input?.value.trim() ?? "";
      if (!name) return;
      void withGlobalLoading(async () => {
        try {
          await callCommand("create_topic", { name });
          feedback = `Đã tạo chủ đề "${name}".`;
          errorMsg = "";
          await loadData("Đang cập nhật chủ đề...", true);
        } catch (err) {
          errorMsg = err instanceof Error ? err.message : String(err);
          if (root.isConnected) render();
        }
      }, "Đang tạo chủ đề...");
    });

    const listEl = root.querySelector<HTMLElement>(".vocab-items");
    if (listEl) {
      if (savedListScrollTop > 0) {
        listEl.scrollTop = savedListScrollTop;
      }
      listEl.addEventListener("scroll", () => {
        savedListScrollTop = listEl.scrollTop;
        if (listEl.scrollTop + listEl.clientHeight >= listEl.scrollHeight - 60) {
          void loadMore();
        }
      });
    }

    document.getElementById("btn-vocab-load-more")?.addEventListener("click", () => {
      void loadMore();
    });

    document.querySelectorAll<HTMLButtonElement>(".vocab-item[data-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        savedListScrollTop = listEl?.scrollTop ?? 0;
        selectedId = Number(btn.dataset.id);
        feedback = "";
        isEditing = false;
        render();
      });
    });

    document.getElementById("btn-vocab-speak")?.addEventListener("click", () => {
      if (selected) speakWord(selected.word);
    });

    document.getElementById("btn-vocab-edit-toggle")?.addEventListener("click", () => {
      isEditing = true;
      feedback = "";
      render();
    });

    const quickSetStatus = (nextStatus: "mastered" | "learning", msg: string) => {
      if (!selected) return;
      const targetId = selected.id;
      void withGlobalLoading(async () => {
        try {
          const updated = await callCommand<VocabularyDto>("update_vocabulary", {
            input: {
              id: targetId,
              topicId: null,
              clearTopic: false,
              notes: null,
              status: nextStatus,
            },
          });
          feedback = msg;
          errorMsg = "";
          if (statusFilter && statusFilter !== nextStatus) {
            await loadData("Đang cập nhật danh sách...", false);
          } else {
            items = items.map((it) => (it.id === updated.id ? updated : it));
            if (root.isConnected) render();
          }
        } catch (err) {
          errorMsg = err instanceof Error ? err.message : String(err);
          if (root.isConnected) render();
        }
      }, "Đang cập nhật trạng thái...");
    };

    document.getElementById("btn-vocab-master")?.addEventListener("click", () => {
      quickSetStatus("mastered", "Đã đánh dấu học thuộc (3/3).");
    });

    document.getElementById("btn-vocab-unmaster")?.addEventListener("click", () => {
      quickSetStatus("learning", "Đã chuyển về trạng thái Đang học.");
    });

    document.getElementById("btn-vocab-edit-cancel")?.addEventListener("click", () => {
      isEditing = false;
      render();
    });

    document.getElementById("btn-vocab-update")?.addEventListener("click", () => {
      if (!selected) return;
      const topicVal = (document.getElementById("vocab-edit-topic") as HTMLSelectElement | null)?.value ?? "";
      const statusVal = (document.getElementById("vocab-edit-status") as HTMLSelectElement | null)?.value ?? "new";
      const notesVal = (document.getElementById("vocab-edit-notes") as HTMLTextAreaElement | null)?.value ?? "";

      void withGlobalLoading(async () => {
        try {
          await callCommand("update_vocabulary", {
            input: {
              id: selected.id,
              topicId: topicVal ? Number(topicVal) : null,
              clearTopic: !topicVal,
              notes: notesVal,
              status: statusVal,
            },
          });
          feedback = "Đã cập nhật từ vựng.";
          errorMsg = "";
          isEditing = false;
          await loadData("Đang tải lại danh sách...", true);
        } catch (err) {
          errorMsg = err instanceof Error ? err.message : String(err);
          if (root.isConnected) render();
        }
      }, "Đang lưu thay đổi...");
    });

    document.getElementById("btn-vocab-delete")?.addEventListener("click", () => {
      if (!selected) return;
      void withGlobalLoading(async () => {
        try {
          await callCommand("delete_vocabulary", { id: selected.id });
          feedback = `Đã xóa "${selected.word}".`;
          errorMsg = "";
          selectedId = null;
          await loadData("Đang tải lại danh sách...", true);
        } catch (err) {
          errorMsg = err instanceof Error ? err.message : String(err);
          if (root.isConnected) render();
        }
      }, "Đang xóa từ vựng...");
    });
  };

  root.innerHTML = "";
  void loadData("Đang tải kho từ vựng...");
}

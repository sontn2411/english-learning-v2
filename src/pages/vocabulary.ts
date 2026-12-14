import { callCommand } from "../api/tauriClient";
import { showToast } from "../components/toast";
import { escapeHtml } from "../utils/sanitize";
import type { ExamplePair } from "./dictionary";

export interface TopicDto {
  id: number;
  name: string;
  isDefault: boolean;
  wordCount: number;
}

export interface VocabularyDto {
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
  status: "new" | "learning" | "mastered";
  masteryLevel: number;
  correctCount: number;
  wrongCount: number;
  consecutiveCorrect: number;
  nextReviewAt: string;
  createdAt: string;
  updatedAt: string;
}

const STATUS_LABELS: Record<VocabularyDto["status"], string> = {
  new: "Mới lưu",
  learning: "Đang học",
  mastered: "Đã thuộc",
};

function renderVocabCard(item: VocabularyDto): string {
  return `
    <article class="card vocab-card" data-vocab-id="${item.id}">
      <div class="vocab-card-top">
        <div>
          <div class="dict-word-row">
            <strong class="vocab-word">${escapeHtml(item.word)}</strong>
            <span class="badge badge-level">${escapeHtml(item.level)}</span>
            <span class="badge badge-pos">${escapeHtml(item.partOfSpeech)}</span>
            <span class="badge badge-status-${item.status}">${escapeHtml(STATUS_LABELS[item.status])}</span>
          </div>
          <div class="muted-text">${escapeHtml(item.ipa)} · ${escapeHtml(item.topicName ?? "Chưa phân chủ đề")}</div>
        </div>
        <div class="vocab-actions">
          <button class="btn btn-secondary btn-sm" data-action="edit" data-id="${item.id}">Chi tiết / Sửa</button>
          <button class="btn btn-danger-outline btn-sm" data-action="delete" data-id="${item.id}">Xóa</button>
        </div>
      </div>
      <div class="vocab-meaning">${escapeHtml(item.meaningVi)}</div>
      ${item.notes ? `<div class="vocab-notes">Ghi chú: ${escapeHtml(item.notes)}</div>` : ""}
    </article>
  `;
}

export function mountVocabularyPage(root: HTMLElement): void {
  root.innerHTML = `
    <section class="page-stack">
      <div class="card">
        <div class="vocab-header-row">
          <div>
            <h2 style="margin: 0;">Kho từ vựng cá nhân</h2>
            <p class="muted-text" style="margin: 4px 0 0;">
              Tìm kiếm, phân loại chủ đề, cập nhật ghi chú và theo dõi trạng thái ghi nhớ.
            </p>
          </div>
          <form id="topic-create-form" class="topic-form">
            <input id="new-topic-name" class="input input-sm" type="text" placeholder="Tên chủ đề mới..." maxlength="50" />
            <button type="submit" class="btn btn-secondary btn-sm">+ Thêm chủ đề</button>
          </form>
        </div>

        <div class="filter-grid">
          <input id="vocab-search-input" class="input" type="text" placeholder="Tìm theo từ, nghĩa tiếng Việt hoặc ghi chú..." />
          <select id="vocab-topic-filter" class="input">
            <option value="">Tất cả chủ đề</option>
          </select>
          <select id="vocab-status-filter" class="input">
            <option value="all">Tất cả trạng thái</option>
            <option value="new">Mới lưu</option>
            <option value="learning">Đang học</option>
            <option value="mastered">Đã thuộc</option>
          </select>
          <select id="vocab-level-filter" class="input">
            <option value="all">Tất cả trình độ</option>
            <option value="A1">A1</option>
            <option value="A2">A2</option>
            <option value="B1">B1</option>
            <option value="B2">B2</option>
            <option value="C1">C1</option>
            <option value="C2">C2</option>
          </select>
        </div>
      </div>

      <div id="vocab-list-container" class="page-stack"></div>
      <div id="vocab-modal-root"></div>
    </section>
  `;

  const searchInput = document.getElementById("vocab-search-input") as HTMLInputElement | null;
  const topicSelect = document.getElementById("vocab-topic-filter") as HTMLSelectElement | null;
  const statusSelect = document.getElementById("vocab-status-filter") as HTMLSelectElement | null;
  const levelSelect = document.getElementById("vocab-level-filter") as HTMLSelectElement | null;
  const listContainer = document.getElementById("vocab-list-container");
  const modalRoot = document.getElementById("vocab-modal-root");
  const topicForm = document.getElementById("topic-create-form") as HTMLFormElement | null;
  const topicNameInput = document.getElementById("new-topic-name") as HTMLInputElement | null;

  if (!searchInput || !topicSelect || !statusSelect || !levelSelect || !listContainer || !modalRoot || !topicForm || !topicNameInput) {
    return;
  }

  let topics: TopicDto[] = [];
  let currentItems: VocabularyDto[] = [];

  async function loadTopics(): Promise<void> {
    topics = await callCommand<TopicDto[]>("list_topics");
    const selected = topicSelect!.value;
    topicSelect!.innerHTML =
      `<option value="">Tất cả chủ đề</option>` +
      topics
        .map(
          (t) =>
            `<option value="${t.id}">${escapeHtml(t.name)} (${t.wordCount})</option>`,
        )
        .join("");
    topicSelect!.value = selected;
  }

  function openEditModal(item: VocabularyDto): void {
    const topicOptions =
      `<option value="">Chưa phân chủ đề</option>` +
      topics
        .map(
          (t) =>
            `<option value="${t.id}" ${item.topicId === t.id ? "selected" : ""}>${escapeHtml(t.name)}</option>`,
        )
        .join("");

    modalRoot!.innerHTML = `
      <div class="modal-backdrop" id="vocab-edit-backdrop">
        <div class="card modal-card">
          <h3 style="margin-top: 0;">Cập nhật từ: ${escapeHtml(item.word)}</h3>
          <p class="muted-text" style="margin-top: -6px;">${escapeHtml(item.meaningVi)} · ${escapeHtml(item.ipa)}</p>
          <form id="vocab-edit-form" class="page-stack">
            <label class="field-label">
              Chủ đề
              <select id="edit-vocab-topic" class="input">${topicOptions}</select>
            </label>
            <label class="field-label">
              Trạng thái ghi nhớ
              <select id="edit-vocab-status" class="input">
                <option value="new" ${item.status === "new" ? "selected" : ""}>Mới lưu</option>
                <option value="learning" ${item.status === "learning" ? "selected" : ""}>Đang học</option>
                <option value="mastered" ${item.status === "mastered" ? "selected" : ""}>Đã thuộc</option>
              </select>
            </label>
            <label class="field-label">
              Ghi chú cá nhân
              <textarea id="edit-vocab-notes" class="input" rows="3" placeholder="Thêm mẹo nhớ hoặc ngữ cảnh sử dụng...">${escapeHtml(item.notes)}</textarea>
            </label>
            <div class="modal-actions">
              <button type="button" id="btn-cancel-edit" class="btn btn-secondary">Đóng</button>
              <button type="submit" class="btn btn-primary">Lưu thay đổi</button>
            </div>
          </form>
        </div>
      </div>
    `;

    const closeModal = () => {
      modalRoot!.innerHTML = "";
    };

    document.getElementById("btn-cancel-edit")?.addEventListener("click", closeModal);
    document.getElementById("vocab-edit-backdrop")?.addEventListener("click", (e) => {
      if (e.target === e.currentTarget) closeModal();
    });

    document.getElementById("vocab-edit-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const topicVal = (document.getElementById("edit-vocab-topic") as HTMLSelectElement).value;
      const statusVal = (document.getElementById("edit-vocab-status") as HTMLSelectElement).value;
      const notesVal = (document.getElementById("edit-vocab-notes") as HTMLTextAreaElement).value;

      try {
        await callCommand("update_vocabulary", {
          input: {
            id: item.id,
            topicId: topicVal ? Number(topicVal) : null,
            clearTopic: !topicVal,
            status: statusVal,
            notes: notesVal,
          },
        });
        closeModal();
        showToast(`Đã cập nhật từ "${item.word}".`, "success");
        await refresh();
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Không thể cập nhật từ vựng.", "error");
      }
    });
  }

  async function loadVocabularies(): Promise<void> {
    const topicVal = topicSelect!.value;
    currentItems = await callCommand<VocabularyDto[]>("list_vocabularies", {
      filter: {
        query: searchInput!.value.trim() || null,
        topicId: topicVal ? Number(topicVal) : null,
        status: statusSelect!.value,
        level: levelSelect!.value,
      },
    });

    if (currentItems.length === 0) {
      listContainer!.innerHTML = `
        <div class="card muted-text">
          Chưa tìm thấy từ vựng phù hợp. Hãy vào mục <strong>Từ điển AI</strong> để tra cứu và lưu từ mới.
        </div>
      `;
      return;
    }

    listContainer!.innerHTML = currentItems.map(renderVocabCard).join("");
    listContainer!.querySelectorAll<HTMLButtonElement>("button[data-action]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = Number(btn.dataset.id);
        const action = btn.dataset.action;
        const found = currentItems.find((v) => v.id === id);
        if (!found) return;

        if (action === "edit") {
          openEditModal(found);
        } else if (action === "delete") {
          try {
            await callCommand("delete_vocabulary", { id });
            showToast(`Đã xóa từ "${found.word}".`, "info");
            await refresh();
          } catch (err) {
            showToast(err instanceof Error ? err.message : "Không thể xóa từ vựng.", "error");
          }
        }
      });
    });
  }

  async function refresh(): Promise<void> {
    try {
      await loadTopics();
      await loadVocabularies();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Lỗi tải kho từ vựng.", "error");
    }
  }

  topicForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = topicNameInput.value.trim();
    if (!name) {
      showToast("Vui lòng nhập tên chủ đề mới.", "error");
      return;
    }
    try {
      await callCommand("create_topic", { name });
      topicNameInput.value = "";
      showToast(`Đã thêm chủ đề "${name}".`, "success");
      await refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Không thể tạo chủ đề.", "error");
    }
  });

  searchInput.addEventListener("input", () => void loadVocabularies());
  topicSelect.addEventListener("change", () => void loadVocabularies());
  statusSelect.addEventListener("change", () => void loadVocabularies());
  levelSelect.addEventListener("change", () => void loadVocabularies());

  void refresh();
}

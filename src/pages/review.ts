import "../styles/review.css";
import { callCommand } from "../api/tauriClient";
import { withGlobalLoading } from "../utils/loading";
import { escapeHtml } from "../utils/sanitize";
import type { PageId } from "../main";

interface ExamplePair {
  en: string;
  vi: string;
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
  notes: string;
  masteryLevel: number;
}

interface ReviewItemDto {
  vocabulary: VocabularyDto;
}

function speakWord(word: string): void {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(word);
  utter.lang = "en-US";
  utter.rate = 0.92;
  window.speechSynthesis.speak(utter);
}

export function mountReviewPage(
  root: HTMLElement,
  navigateTo: (page: PageId) => void,
): void {
  let queue: ReviewItemDto[] = [];
  let revealed = false;

  const render = () => {
    const current = queue[0]?.vocabulary ?? null;

    if (!current) {
      root.innerHTML = `
        <div class="review-shell">
          <section class="review-card">
            <div class="review-empty">
              <img src="/assets/cup.webp" alt="" style="width:72px;height:72px;object-fit:contain;" />
              <h3 style="margin:0;font-family:var(--font-display);font-size:24px;color:#2c1810;">
                Bạn đã hoàn thành toàn bộ từ cần ôn hôm nay!
              </h3>
              <p style="margin:0;color:#5c402e;font-size:15px;">
                Quay lại Thống kê hoặc chuyển sang Luyện tập để củng cố thêm nhé.
              </p>
              <div class="review-actions">
                <button type="button" id="btn-review-home" class="fantasy-btn">Về Thống kê</button>
                <button type="button" id="btn-review-practice" class="fantasy-btn review-btn-good">Luyện tập</button>
              </div>
            </div>
          </section>
        </div>
      `;
      document.getElementById("btn-review-home")?.addEventListener("click", () => navigateTo("dashboard"));
      document.getElementById("btn-review-practice")?.addEventListener("click", () => navigateTo("practice"));
      return;
    }

    const firstEx = current.examples[0];

    root.innerHTML = `
      <div class="review-shell">
        <section class="review-card">
          <div class="review-head">
            <span class="review-counter">Còn ${queue.length} từ cần ôn hôm nay</span>
            <button type="button" id="btn-review-speak" class="vocab-mini-btn">🔊 Phát âm</button>
          </div>

          <div class="review-front">
            <h3 class="review-word">${escapeHtml(current.word)}</h3>
            <div class="review-meta">
              <span class="ipa-text">${escapeHtml(current.ipa)}</span>
              <span>•</span>
              <span>${escapeHtml(current.partOfSpeech)}</span>
              <span>•</span>
              <span>${escapeHtml(current.level)}</span>
            </div>
          </div>

          ${
            revealed
              ? `
                <div class="review-answer-box">
                  <div class="review-meaning">${escapeHtml(current.meaningVi)}</div>
                  <div style="font-size:14.5px;color:#3a2618;">${escapeHtml(current.definitionEn)}</div>
                  ${
                    firstEx
                      ? `<div style="font-size:13.5px;color:#5c402e;margin-top:4px;">
                          <strong>Ví dụ:</strong> ${escapeHtml(firstEx.en)} — ${escapeHtml(firstEx.vi)}
                        </div>`
                      : ""
                  }
                  ${
                    current.notes
                      ? `<div style="font-size:13px;color:#6b5340;"><strong>Ghi chú:</strong> ${escapeHtml(current.notes)}</div>`
                      : ""
                  }
                </div>

                <div class="review-actions">
                  <button type="button" id="btn-review-forgot" class="fantasy-btn review-btn-hard">Chưa nhớ</button>
                  <button type="button" id="btn-review-remembered" class="fantasy-btn review-btn-good">Đã nhớ</button>
                </div>
              `
              : `
                <div class="review-actions">
                  <button type="button" id="btn-review-reveal" class="fantasy-btn">Hiện đáp án</button>
                </div>
              `
          }
        </section>
      </div>
    `;

    document.getElementById("btn-review-speak")?.addEventListener("click", () => speakWord(current.word));
    document.getElementById("btn-review-reveal")?.addEventListener("click", () => {
      revealed = true;
      render();
    });

    const submitGrade = (isCorrect: boolean) => {
      void withGlobalLoading(async () => {
        await callCommand("submit_review_answer", {
          vocabularyId: current.id,
          isCorrect,
        });
        queue.shift();
        revealed = false;
        if (root.isConnected) render();
      }, "Đang lưu kết quả ôn tập...");
    };

    document.getElementById("btn-review-forgot")?.addEventListener("click", () => submitGrade(false));
    document.getElementById("btn-review-remembered")?.addEventListener("click", () => submitGrade(true));
  };

  root.innerHTML = "";
  void withGlobalLoading(async () => {
    try {
      queue = await callCommand<ReviewItemDto[]>("get_due_reviews", { limit: 20 });
    } catch {
      queue = [];
    }
    if (root.isConnected) render();
  }, "Đang tải danh sách ôn tập...");
}

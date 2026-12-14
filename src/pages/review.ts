import { callCommand } from "../api/tauriClient";
import { showToast } from "../components/toast";
import { escapeHtml } from "../utils/sanitize";
import type { VocabularyDto } from "./vocabulary";

interface ReviewItemDto {
  vocabulary: VocabularyDto;
}

export function mountReviewPage(root: HTMLElement): void {
  let queue: ReviewItemDto[] = [];
  let index = 0;
  let revealed = false;

  function render(): void {
    if (queue.length === 0 || index >= queue.length) {
      root.innerHTML = `
        <section class="card page-stack">
          <h2 style="margin: 0;">Ôn tập theo lịch thông minh</h2>
          <p class="dict-meaning" style="margin: 0; color: var(--primary);">
            Bạn đã hoàn thành mục tiêu ôn tập hôm nay!
          </p>
          <p class="muted-text" style="margin: 0;">
            Các từ vựng sẽ tự động xuất hiện lại khi đến hạn ôn tập tiếp theo. Bạn có thể chuyển sang mục
            <strong>Luyện tập</strong> hoặc <strong>Từ điển AI</strong> để học thêm từ mới.
          </p>
          <div>
            <button type="button" id="btn-reload-reviews" class="btn btn-secondary">Kiểm tra lại hàng đợi</button>
          </div>
        </section>
      `;
      document.getElementById("btn-reload-reviews")?.addEventListener("click", () => void loadQueue());
      return;
    }

    const vocab = queue[index].vocabulary;
    const firstExample = vocab.examples[0];

    root.innerHTML = `
      <section class="page-stack">
        <div class="card page-stack">
          <div class="vocab-header-row">
            <h2 style="margin: 0;">Ôn tập theo lịch thông minh</h2>
            <span class="muted-text">Từ ${index + 1} / ${queue.length}</span>
          </div>

          <div class="flashcard">
            <div class="dict-word-row" style="justify-content: center;">
              <span class="badge badge-level">${escapeHtml(vocab.level)}</span>
              <span class="badge badge-pos">${escapeHtml(vocab.partOfSpeech)}</span>
              ${
                vocab.wrongCount > 0
                  ? `<span class="badge badge-danger">Hay sai (${vocab.wrongCount} lần)</span>`
                  : ""
              }
            </div>
            <div class="flashcard-word">${escapeHtml(vocab.word)}</div>
            <div class="muted-text">${escapeHtml(vocab.ipa)}</div>

            ${
              revealed
                ? `<div class="flashcard-back">
                    <div class="dict-meaning">${escapeHtml(vocab.meaningVi)}</div>
                    <div class="muted-text">${escapeHtml(vocab.definitionEn)}</div>
                    ${
                      firstExample
                        ? `<div class="example-item" style="margin-top: 8px;">
                            <div class="example-en">${escapeHtml(firstExample.en)}</div>
                            <div class="example-vi">${escapeHtml(firstExample.vi)}</div>
                          </div>`
                        : ""
                    }
                  </div>`
                : `<p class="muted-text" style="margin-top: 16px;">Hãy tự nhớ lại nghĩa tiếng Việt rồi nhấn nút bên dưới.</p>`
            }
          </div>

          <div class="review-actions">
            ${
              revealed
                ? `<button type="button" id="btn-review-wrong" class="btn btn-danger-outline">Chưa nhớ / Trả lời sai</button>
                   <button type="button" id="btn-review-correct" class="btn btn-primary">Đã nhớ / Trả lời đúng</button>`
                : `<button type="button" id="btn-reveal-answer" class="btn btn-primary">Hiện nghĩa &amp; kiểm tra</button>`
            }
          </div>
        </div>
      </section>
    `;

    document.getElementById("btn-reveal-answer")?.addEventListener("click", () => {
      revealed = true;
      render();
    });

    async function handleReview(isCorrect: boolean): Promise<void> {
      try {
        await callCommand("submit_review_answer", {
          vocabularyId: vocab.id,
          isCorrect,
        });
        revealed = false;
        index += 1;
        render();
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Không thể lưu kết quả ôn tập.", "error");
      }
    }

    document.getElementById("btn-review-wrong")?.addEventListener("click", () => void handleReview(false));
    document.getElementById("btn-review-correct")?.addEventListener("click", () => void handleReview(true));
  }

  async function loadQueue(): Promise<void> {
    root.innerHTML = `<div class="card muted-text">Đang tải danh sách từ cần ôn tập...</div>`;
    try {
      queue = await callCommand<ReviewItemDto[]>("get_due_reviews", { limit: 20 });
      index = 0;
      revealed = false;
      render();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Không thể tải hàng đợi ôn tập.", "error");
    }
  }

  void loadQueue();
}

import { callCommand } from "../api/tauriClient";
import { showToast } from "../components/toast";
import { escapeHtml } from "../utils/sanitize";

interface AiConfigStatusDto {
  configured: boolean;
  baseUrl: string;
  model: string;
}

export function mountSettingsPage(root: HTMLElement): void {
  root.innerHTML = `<div class="card muted-text">Đang tải trạng thái cấu hình AI...</div>`;

  void (async () => {
    try {
      const status = await callCommand<AiConfigStatusDto>("get_ai_config_status");
      render(status);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Không tải được cấu hình AI.",
        "error",
      );
    }
  })();

  function render(status: AiConfigStatusDto): void {
    root.innerHTML = `
      <section class="page-stack">
        <div class="card page-stack">
          <div class="vocab-header-row">
            <div>
              <h2 style="margin: 0;">Cài đặt dịch vụ AI</h2>
              <p class="muted-text" style="margin: 4px 0 0;">
                Khóa API Key được lưu và xử lý hoàn toàn ở tầng Rust Backend, không bao giờ gửi ra giao diện.
              </p>
            </div>
            <span class="badge ${status.configured ? "badge-status-mastered" : "badge-danger"}">
              ${status.configured ? "Đã cấu hình" : "Chưa cấu hình"}
            </span>
          </div>

          <form id="ai-settings-form" class="page-stack">
            <label class="field-label">
              Khóa truy cập (API Key)
              <input
                id="ai-api-key"
                class="input"
                type="password"
                placeholder="${
                  status.configured
                    ? "Đã có khóa được lưu (nhập khóa mới nếu muốn thay đổi)"
                    : "Nhập API Key (OpenAI hoặc Gemini)..."
                }"
                autocomplete="off"
              />
            </label>

            <label class="field-label">
              Địa chỉ API (Base URL — chỉ hỗ trợ HTTPS hoặc localhost)
              <input
                id="ai-base-url"
                class="input"
                type="url"
                value="${escapeHtml(status.baseUrl)}"
                placeholder="https://api.openai.com/v1"
              />
            </label>

            <label class="field-label">
              Tên mô hình (Model)
              <input
                id="ai-model"
                class="input"
                type="text"
                value="${escapeHtml(status.model)}"
                placeholder="gpt-4o-mini hoặc gemini-2.0-flash"
              />
            </label>

            <div>
              <button id="btn-save-ai-settings" type="submit" class="btn btn-primary">
                Lưu cấu hình AI
              </button>
            </div>
          </form>
        </div>
      </section>
    `;

    const form = document.getElementById("ai-settings-form") as HTMLFormElement | null;
    const saveBtn = document.getElementById("btn-save-ai-settings") as HTMLButtonElement | null;
    if (!form || !saveBtn) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const apiKey = (document.getElementById("ai-api-key") as HTMLInputElement).value.trim();
      const baseUrl = (document.getElementById("ai-base-url") as HTMLInputElement).value.trim();
      const model = (document.getElementById("ai-model") as HTMLInputElement).value.trim();

      if (!apiKey) {
        showToast("Vui lòng nhập khóa API Key mới để lưu cấu hình.", "error");
        return;
      }

      saveBtn.disabled = true;
      saveBtn.textContent = "Đang lưu...";
      try {
        const updated = await callCommand<AiConfigStatusDto>("save_ai_config", {
          apiKey,
          baseUrl,
          model,
        });
        showToast("Đã lưu cấu hình AI an toàn ở Rust Backend.", "success");
        render(updated);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Không thể lưu cấu hình AI.",
          "error",
        );
        saveBtn.disabled = false;
        saveBtn.textContent = "Lưu cấu hình AI";
      }
    });
  }
}

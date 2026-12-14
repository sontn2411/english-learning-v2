import { callCommand } from "../api/tauriClient";
import { showToast } from "../components/toast";
import { escapeHtml } from "../utils/sanitize";

interface AiConfigStatusDto {
  configured: boolean;
  baseUrl: string;
  model: string;
}

interface DbConfigStatusDto {
  mode: "local" | "turso";
  tursoUrl: string;
  tokenConfigured: boolean;
}

export function mountSettingsPage(root: HTMLElement): void {
  root.innerHTML = `<div class="card muted-text">Đang tải cấu hình hệ thống...</div>`;

  void (async () => {
    try {
      const [aiStatus, dbStatus] = await Promise.all([
        callCommand<AiConfigStatusDto>("get_ai_config_status"),
        callCommand<DbConfigStatusDto>("get_db_config_status"),
      ]);
      render(aiStatus, dbStatus);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Không tải được cấu hình hệ thống.",
        "error",
      );
    }
  })();

  function render(aiStatus: AiConfigStatusDto, dbStatus: DbConfigStatusDto): void {
    root.innerHTML = `
      <section class="page-stack">
        <div class="card page-stack">
          <div class="vocab-header-row">
            <div>
              <h2 style="margin: 0;">Cài đặt Database &amp; Đồng bộ (Windows / MacBook)</h2>
              <p class="muted-text" style="margin: 4px 0 0;">
                Chọn chạy SQLite cục bộ hoàn toàn hoặc đồng bộ qua Turso Cloud (Embedded Replica). Token được giữ an toàn ở Rust Backend.
              </p>
            </div>
            <span class="badge ${dbStatus.mode === "turso" ? "badge-level" : "badge-pos"}">
              ${dbStatus.mode === "turso" ? "Đồng bộ Turso" : "Cục bộ"}
            </span>
          </div>

          <form id="db-settings-form" class="page-stack">
            <label class="field-label">
              Chế độ lưu trữ
              <select id="db-mode-select" class="input">
                <option value="local" ${dbStatus.mode === "local" ? "selected" : ""}>Database cục bộ (SQLite trên máy)</option>
                <option value="turso" ${dbStatus.mode === "turso" ? "selected" : ""}>Database ngoài — Đồng bộ Turso Cloud</option>
              </select>
            </label>

            <div id="turso-fields" class="page-stack" style="display: ${dbStatus.mode === "turso" ? "flex" : "none"};">
              <label class="field-label">
                TURSO_DATABASE_URL (libsql:// hoặc https://)
                <input
                  id="turso-url-input"
                  class="input"
                  type="url"
                  value="${escapeHtml(dbStatus.tursoUrl)}"
                  placeholder="libsql://your-db-name.turso.io"
                />
              </label>

              <label class="field-label">
                <span>
                  TURSO_AUTH_TOKEN
                  <span class="badge ${dbStatus.tokenConfigured ? "badge-status-mastered" : "badge-danger"}" style="margin-left: 6px;">
                    ${dbStatus.tokenConfigured ? "Đã lưu an toàn ở Backend" : "Chưa có token"}
                  </span>
                </span>
                <input
                  id="turso-token-input"
                  class="input"
                  type="password"
                  placeholder="${
                    dbStatus.tokenConfigured
                      ? "Token đã được lưu (chỉ nhập nếu muốn đổi token mới)"
                      : "Nhập Turso Auth Token..."
                  }"
                  autocomplete="off"
                />
              </label>
            </div>

            <div class="vocab-actions">
              <button id="btn-save-db" type="submit" class="btn btn-primary">Lưu &amp; Áp dụng Database</button>
              ${
                dbStatus.mode === "turso"
                  ? `<button id="btn-sync-db" type="button" class="btn btn-secondary">Đồng bộ ngay</button>`
                  : ""
              }
            </div>
          </form>
        </div>

        <div class="card page-stack">
          <div class="vocab-header-row">
            <div>
              <h2 style="margin: 0;">Cài đặt dịch vụ AI</h2>
              <p class="muted-text" style="margin: 4px 0 0;">
                Khóa API Key được lưu và xử lý hoàn toàn ở tầng Rust Backend, không bao giờ gửi ra giao diện.
              </p>
            </div>
            <span class="badge ${aiStatus.configured ? "badge-status-mastered" : "badge-danger"}">
              ${aiStatus.configured ? "Đã cấu hình" : "Chưa cấu hình"}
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
                  aiStatus.configured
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
                value="${escapeHtml(aiStatus.baseUrl)}"
                placeholder="https://api.openai.com/v1"
              />
            </label>

            <label class="field-label">
              Tên mô hình (Model)
              <input
                id="ai-model"
                class="input"
                type="text"
                value="${escapeHtml(aiStatus.model)}"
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

    const modeSelect = document.getElementById("db-mode-select") as HTMLSelectElement | null;
    const tursoFields = document.getElementById("turso-fields") as HTMLElement | null;
    modeSelect?.addEventListener("change", () => {
      if (tursoFields) {
        tursoFields.style.display = modeSelect.value === "turso" ? "flex" : "none";
      }
    });

    document.getElementById("db-settings-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const mode = modeSelect?.value ?? "local";
      const tursoUrl = (document.getElementById("turso-url-input") as HTMLInputElement).value.trim();
      const tursoToken = (document.getElementById("turso-token-input") as HTMLInputElement).value.trim();
      const btn = document.getElementById("btn-save-db") as HTMLButtonElement;
      btn.disabled = true;
      btn.textContent = "Đang kết nối...";

      try {
        const updatedDb = await callCommand<DbConfigStatusDto>("save_db_config", {
          mode,
          tursoUrl,
          tursoAuthToken: tursoToken || null,
        });
        showToast(
          mode === "turso"
            ? "Đã kết nối và đồng bộ với Turso Cloud!"
            : "Đã chuyển sang Database cục bộ.",
          "success",
        );
        render(aiStatus, updatedDb);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Không thể lưu cấu hình Database.",
          "error",
        );
        btn.disabled = false;
        btn.textContent = "Lưu & Áp dụng Database";
      }
    });

    document.getElementById("btn-sync-db")?.addEventListener("click", async () => {
      const btn = document.getElementById("btn-sync-db") as HTMLButtonElement;
      btn.disabled = true;
      btn.textContent = "Đang đồng bộ...";
      try {
        const msg = await callCommand<string>("sync_database");
        showToast(msg, "success");
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Đồng bộ thất bại.", "error");
      } finally {
        btn.disabled = false;
        btn.textContent = "Đồng bộ ngay";
      }
    });

    const aiForm = document.getElementById("ai-settings-form") as HTMLFormElement | null;
    const saveAiBtn = document.getElementById("btn-save-ai-settings") as HTMLButtonElement | null;
    aiForm?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!saveAiBtn) return;
      const apiKey = (document.getElementById("ai-api-key") as HTMLInputElement).value.trim();
      const baseUrl = (document.getElementById("ai-base-url") as HTMLInputElement).value.trim();
      const model = (document.getElementById("ai-model") as HTMLInputElement).value.trim();

      if (!apiKey) {
        showToast("Vui lòng nhập khóa API Key mới để lưu cấu hình.", "error");
        return;
      }

      saveAiBtn.disabled = true;
      saveAiBtn.textContent = "Đang lưu...";
      try {
        const updatedAi = await callCommand<AiConfigStatusDto>("save_ai_config", {
          apiKey,
          baseUrl,
          model,
        });
        showToast("Đã lưu cấu hình AI an toàn ở Rust Backend.", "success");
        render(updatedAi, dbStatus);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "Không thể lưu cấu hình AI.",
          "error",
        );
        saveAiBtn.disabled = false;
        saveAiBtn.textContent = "Lưu cấu hình AI";
      }
    });
  }
}

import "../styles/settings.css";
import { callCommand } from "../api/tauriClient";
import { enhanceSelects } from "../components/FantasySelect";
import { withGlobalLoading } from "../utils/loading";
import { escapeHtml } from "../utils/sanitize";

interface AiConfigStatusDto {
  configured: boolean;
  baseUrl: string;
  model: string;
}

interface DbConfigStatusDto {
  mode: string;
  tursoUrl: string;
  tokenConfigured: boolean;
}

export function mountSettingsPage(root: HTMLElement): void {
  let aiStatus: AiConfigStatusDto = { configured: false, baseUrl: "", model: "gemini-2.5-flash" };
  let dbStatus: DbConfigStatusDto = { mode: "local", tursoUrl: "", tokenConfigured: false };
  let aiMsg: { ok: boolean; text: string } | null = null;
  let dbMsg: { ok: boolean; text: string } | null = null;

  const loadStatus = async () => {
    await withGlobalLoading(async () => {
      try {
        const [ai, db] = await Promise.all([
          callCommand<AiConfigStatusDto>("get_ai_config_status"),
          callCommand<DbConfigStatusDto>("get_db_config_status"),
        ]);
        aiStatus = ai;
        dbStatus = db;
      } catch (err) {
        const text = err instanceof Error ? err.message : String(err);
        aiMsg = { ok: false, text: `Không thể tải cấu hình: ${text}` };
      }
      if (root.isConnected) render();
    }, "Đang tải cấu hình...");
  };

  const render = () => {
    root.innerHTML = `
      <div class="settings-shell">
        <section class="settings-card settings-card-ai">
          <div class="settings-head">
            <h3 class="settings-title">Cấu hình Gemini AI</h3>
            <span class="settings-badge ${aiStatus.configured ? "is-ok" : "is-warn"}">
              ${aiStatus.configured ? "Đã cấu hình" : "Chưa có API Key"}
            </span>
          </div>

          <div class="settings-field">
            <label for="st-ai-key">API Key</label>
            <input id="st-ai-key" class="settings-input" type="password" autocomplete="new-password"
              placeholder="${aiStatus.configured ? "Đã lưu an toàn (nhập mới để thay đổi)" : "Nhập Gemini API Key..."}" />
          </div>

          <div class="settings-field">
            <label for="st-ai-url">Base URL</label>
            <input id="st-ai-url" class="settings-input" type="text" autocomplete="off" value="${escapeHtml(aiStatus.baseUrl)}" />
          </div>

          <div class="settings-field">
            <label for="st-ai-model">Model</label>
            <input id="st-ai-model" class="settings-input" type="text" list="st-ai-models" value="${escapeHtml(aiStatus.model)}" />
            <datalist id="st-ai-models">
              <option value="gemini-2.5-flash"></option>
              <option value="gemini-2.5-flash-lite"></option>
            </datalist>
          </div>

          ${
            aiMsg
              ? `<div class="settings-msg ${aiMsg.ok ? "is-ok" : "is-err"}">${escapeHtml(aiMsg.text)}</div>`
              : ""
          }

          <div class="settings-actions">
            <button type="button" id="btn-ai-save" class="fantasy-btn">Lưu cấu hình AI</button>
            <button type="button" id="btn-ai-test" class="settings-sec-btn">Kiểm tra kết nối AI</button>
          </div>
        </section>

        <section class="settings-card settings-card-db">
          <div class="settings-head">
            <h3 class="settings-title">Database & Đồng bộ Turso</h3>
            <span class="settings-badge ${dbStatus.mode === "turso" && dbStatus.tokenConfigured ? "is-ok" : "is-warn"}">
              ${dbStatus.mode === "turso" ? "Turso Cloud" : "Cục bộ"}
            </span>
          </div>

          <div class="settings-field">
            <label for="st-db-mode">Chế độ lưu trữ</label>
            <select id="st-db-mode" class="settings-select">
              <option value="local" ${dbStatus.mode === "local" ? "selected" : ""}>Database cục bộ (SQLite)</option>
              <option value="turso" ${dbStatus.mode === "turso" ? "selected" : ""}>Turso Cloud (đồng bộ nhiều máy)</option>
            </select>
          </div>

          <div class="settings-field">
            <label for="st-db-url">Turso Database URL</label>
            <input id="st-db-url" class="settings-input" type="text" autocomplete="off" value="${escapeHtml(dbStatus.tursoUrl)}" placeholder="libsql://..." />
          </div>

          <div class="settings-field">
            <label for="st-db-token">Turso Auth Token</label>
            <input id="st-db-token" class="settings-input" type="password" autocomplete="new-password"
              placeholder="${dbStatus.tokenConfigured ? "Đã lưu token (nhập mới để thay đổi)" : "Nhập Turso Auth Token..."}" />
          </div>

          ${
            dbMsg
              ? `<div class="settings-msg ${dbMsg.ok ? "is-ok" : "is-err"}">${escapeHtml(dbMsg.text)}</div>`
              : ""
          }

          <div class="settings-actions">
            <button type="button" id="btn-db-save" class="fantasy-btn">Lưu cấu hình DB</button>
            <button type="button" id="btn-db-test" class="settings-sec-btn">Kiểm tra kết nối DB</button>
            <button type="button" id="btn-db-sync" class="settings-sec-btn">Đồng bộ ngay</button>
          </div>
        </section>
      </div>
    `;
    enhanceSelects(root);

    document.getElementById("btn-ai-save")?.addEventListener("click", () => {
      const apiKey = (document.getElementById("st-ai-key") as HTMLInputElement | null)?.value.trim() ?? "";
      const baseUrl = (document.getElementById("st-ai-url") as HTMLInputElement | null)?.value.trim() ?? "";
      const model = (document.getElementById("st-ai-model") as HTMLInputElement | null)?.value.trim() ?? "";

      void withGlobalLoading(async () => {
        try {
          aiStatus = await callCommand<AiConfigStatusDto>("save_ai_config", { apiKey, baseUrl, model });
          aiMsg = { ok: true, text: "Đã lưu cấu hình AI thành công." };
        } catch (err) {
          aiMsg = { ok: false, text: err instanceof Error ? err.message : String(err) };
        }
        if (root.isConnected) render();
      }, "Đang lưu cấu hình AI...");
    });

    document.getElementById("btn-ai-test")?.addEventListener("click", () => {
      void withGlobalLoading(async () => {
        try {
          const msg = await callCommand<string>("test_ai_connection");
          aiMsg = { ok: true, text: msg };
        } catch (err) {
          aiMsg = { ok: false, text: err instanceof Error ? err.message : String(err) };
        }
        if (root.isConnected) render();
      }, "Đang kiểm tra kết nối AI...");
    });

    document.getElementById("btn-db-save")?.addEventListener("click", () => {
      const mode = (document.getElementById("st-db-mode") as HTMLSelectElement | null)?.value ?? "local";
      const tursoUrl = (document.getElementById("st-db-url") as HTMLInputElement | null)?.value.trim() ?? "";
      const tokenVal = (document.getElementById("st-db-token") as HTMLInputElement | null)?.value.trim() ?? "";

      void withGlobalLoading(async () => {
        try {
          dbStatus = await callCommand<DbConfigStatusDto>("save_db_config", {
            mode,
            tursoUrl,
            tursoAuthToken: tokenVal || null,
          });
          dbMsg = { ok: true, text: "Đã lưu cấu hình Database thành công." };
        } catch (err) {
          dbMsg = { ok: false, text: err instanceof Error ? err.message : String(err) };
        }
        if (root.isConnected) render();
      }, "Đang lưu cấu hình Database...");
    });

    document.getElementById("btn-db-test")?.addEventListener("click", () => {
      void withGlobalLoading(async () => {
        try {
          const msg = await callCommand<string>("test_db_connection");
          dbMsg = { ok: true, text: msg };
        } catch (err) {
          dbMsg = { ok: false, text: err instanceof Error ? err.message : String(err) };
        }
        if (root.isConnected) render();
      }, "Đang kiểm tra kết nối Database...");
    });

    document.getElementById("btn-db-sync")?.addEventListener("click", () => {
      void withGlobalLoading(async () => {
        try {
          const msg = await callCommand<string>("sync_database");
          dbMsg = { ok: true, text: msg };
        } catch (err) {
          dbMsg = { ok: false, text: err instanceof Error ? err.message : String(err) };
        }
        if (root.isConnected) render();
      }, "Đang đồng bộ Turso...");
    });
  };

  root.innerHTML = "";
  void loadStatus();
}

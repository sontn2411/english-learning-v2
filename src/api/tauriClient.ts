import { invoke } from "@tauri-apps/api/core";

export interface AppErrorPayload {
  code: string;
  messageVi: string;
}

export class IpcCommandError extends Error {
  public readonly code: string;

  constructor(code: string, messageVi: string) {
    super(messageVi);
    this.name = "IpcCommandError";
    this.code = code;
  }
}

/** Gọi Tauri IPC command với kiểu trả về rõ ràng và chuẩn hóa lỗi tiếng Việt. */
export async function callCommand<T>(
  command: string,
  args?: Record<string, unknown>,
): Promise<T> {
  try {
    return await invoke<T>(command, args);
  } catch (err: unknown) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      "messageVi" in err
    ) {
      const payload = err as AppErrorPayload;
      throw new IpcCommandError(payload.code, payload.messageVi);
    }
    throw new IpcCommandError(
      "INTERNAL_ERROR",
      typeof err === "string"
        ? err
        : "Đã xảy ra lỗi không xác định khi giao tiếp với hệ thống.",
    );
  }
}


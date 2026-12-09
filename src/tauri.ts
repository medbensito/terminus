import { invoke } from "@tauri-apps/api/core";

/** Vrai dans TERMINUS ; faux dans un simple navigateur (développement). */
export const inTerminus = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export async function openApp(url: string): Promise<void> {
  if (!inTerminus) {
    window.open(url, "_blank", "noopener");
    return;
  }
  await invoke("open_app", { url });
}

export async function closeApp(): Promise<void> {
  if (inTerminus) await invoke("close_app");
}

export async function reloadApp(): Promise<void> {
  if (inTerminus) await invoke("reload_app");
}

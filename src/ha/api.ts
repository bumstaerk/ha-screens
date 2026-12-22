import type { Connection } from "home-assistant-js-websocket";
import type { Screen, ScreenInput, ScreenPatch } from "../../shared/screen";

// The API lives where this code was loaded from: the same origin for the
// standalone app, and the ha-screens server when HA loads the panel.
const API_BASE = new URL(/* @vite-ignore */ "/api", import.meta.url).href;

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Calls the ha-screens API with the HA login the connection already holds. */
export function createApi(conn: Connection) {
  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const auth = conn.options.auth;
    if (!auth) throw new ApiError(401, "Not logged in to Home Assistant.");
    if (auth.expired) await auth.refreshAccessToken();

    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${auth.accessToken}`, "Content-Type": "application/json", ...init.headers },
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new ApiError(res.status, body?.error ?? `The server answered ${res.status}.`);
    }
    return (res.status === 204 ? undefined : await res.json()) as T;
  }

  return {
    listScreens: () => request<Screen[]>("/screens"),
    getScreen: (id: string) => request<Screen>(`/screens/${encodeURIComponent(id)}`),
    createScreen: (input: ScreenInput) => request<Screen>("/screens", { method: "POST", body: JSON.stringify(input) }),
    updateScreen: (id: string, patch: ScreenPatch) =>
      request<Screen>(`/screens/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(patch) }),
    deleteScreen: (id: string) => request<void>(`/screens/${encodeURIComponent(id)}`, { method: "DELETE" }),
  };
}

export type Api = ReturnType<typeof createApi>;

// Standalone mode (pnpm dev): log in through HA's own login page, keep the
// tokens in localStorage, and open a WebSocket. Inside HA (the deployed panel)
// none of this runs: the panel reuses HA's connection instead.
import { createConnection, ERR_INVALID_AUTH, getAuth, type AuthData } from "home-assistant-js-websocket";

const KEY = "ha-screens:tokens";

declare global {
  interface Window {
    /** From /config.js: HA_URL in .env.local (dev) or the container's environment. */
    __HA_SCREENS__?: { haUrl: string | null };
  }
}

/** Your Home Assistant's address. */
export const HA_URL: string | undefined = window.__HA_SCREENS__?.haUrl?.replace(/\/$/, "") || undefined;

export async function connectStandalone() {
  if (!HA_URL) throw new Error("HA_URL isn't set: put your Home Assistant's address in .env.local (dev, see .env.example) or the container's environment.");
  const options = {
    hassUrl: HA_URL,
    saveTokens: (data: AuthData | null) =>
      data ? localStorage.setItem(KEY, JSON.stringify(data)) : localStorage.removeItem(KEY),
    loadTokens: async () => {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as AuthData) : null;
    },
  };

  // With no saved tokens, getAuth redirects to HA's login page; HA sends the
  // browser back here with ?auth_callback=1&code=..., which getAuth exchanges.
  const auth = await getAuth(options);
  if (location.search.includes("auth_callback=1")) {
    history.replaceState(null, "", location.pathname);
  }

  try {
    return await createConnection({ auth });
  } catch (err) {
    // Tokens revoked in HA (profile > Security): forget them and log in again.
    if (err === ERR_INVALID_AUTH) {
      localStorage.removeItem(KEY);
      location.reload();
    }
    throw err;
  }
}

export function logOut() {
  localStorage.removeItem(KEY);
  location.reload();
}

// The API takes the same HA access token the app already uses for its
// WebSocket connection, and asks HA whether it's valid. Anyone who can log
// in to your Home Assistant can use ha-screens; there are no other accounts.
import { createHash } from "node:crypto";
import type { MiddlewareHandler } from "hono";

const OK_FOR_MS = 60_000;

export function haAuth(haUrl: string): MiddlewareHandler {
  const valid = new Map<string, number>(); // sha256(token) -> valid until

  return async (c, next) => {
    const token = c.req.header("Authorization")?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return c.json({ error: "Log in to Home Assistant first." }, 401);

    const key = createHash("sha256").update(token).digest("hex");
    if ((valid.get(key) ?? 0) > Date.now()) return next();

    let res: Response;
    try {
      res = await fetch(`${haUrl}/api/`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      return c.json({ error: `Couldn't reach Home Assistant at ${haUrl} to check the login.` }, 503);
    }
    if (res.status === 401 || res.status === 403) {
      return c.json({ error: "Home Assistant didn't accept this login." }, 401);
    }
    if (!res.ok) return c.json({ error: `Home Assistant answered ${res.status}.` }, 503);

    if (valid.size > 1000) valid.clear();
    valid.set(key, Date.now() + OK_FOR_MS);
    return next();
  };
}

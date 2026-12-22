import { Hono } from "hono";
import { cors } from "hono/cors";
import { haAuth } from "./auth";
import type { ScreensRepo } from "./db/repo";
import { layoutSchema, screenInputSchema, screenPatchSchema } from "../shared/screen";

export interface AppOptions {
  repo: ScreensRepo;
  /** HA as the browser reaches it: written to /config.js, and the CORS origin for the panel. */
  haUrl: string;
  /** HA as this server reaches it, to check logins. Defaults to haUrl. */
  haInternalUrl?: string;
}

export function createApi({ repo, haUrl, haInternalUrl }: AppOptions) {
  const api = new Hono();

  // The HA panel calls the API from HA's own address.
  api.use("*", cors({ origin: new URL(haUrl).origin, allowHeaders: ["Authorization", "Content-Type"] }));

  api.get("/health", (c) => c.json({ ok: true }));

  api.use("/screens/*", haAuth(haInternalUrl ?? haUrl));
  api.use("/screens", haAuth(haInternalUrl ?? haUrl));

  api.get("/screens", async (c) => c.json(await repo.list()));

  api.post("/screens", async (c) => {
    const parsed = screenInputSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "Invalid screen.", issues: parsed.error.issues }, 400);
    return c.json(await repo.create(parsed.data), 201);
  });

  api.get("/screens/:id", async (c) => {
    const screen = await repo.get(c.req.param("id"));
    return screen ? c.json(screen) : c.json({ error: "No such screen." }, 404);
  });

  api.patch("/screens/:id", async (c) => {
    const parsed = screenPatchSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "Invalid change.", issues: parsed.error.issues }, 400);
    const patch = {
      ...(parsed.data.name !== undefined && { name: parsed.data.name }),
      ...(parsed.data.layout !== undefined && { layout: layoutSchema.parse(parsed.data.layout) }),
    };
    const screen = await repo.update(c.req.param("id"), patch);
    return screen ? c.json(screen) : c.json({ error: "No such screen." }, 404);
  });

  api.delete("/screens/:id", async (c) =>
    (await repo.remove(c.req.param("id"))) ? c.body(null, 204) : c.json({ error: "No such screen." }, 404),
  );

  api.notFound((c) => c.json({ error: "Not found." }, 404));
  api.onError((err, c) => {
    console.error(err);
    return c.json({ error: "Something went wrong on the server." }, 500);
  });

  return api;
}

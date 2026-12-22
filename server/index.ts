// The ha-screens server: the API under /api, and in production the built app
// (dist/) with the HA panel files. In dev, Vite serves the app and proxies /api.
import { existsSync } from "node:fs";
import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { createApi } from "./app";
import { openRepo } from "./db";

const haUrl = process.env.HA_URL?.replace(/\/$/, "") || undefined;
if (!haUrl) {
  console.error("HA_URL isn't set: your Home Assistant's address, e.g. https://homeassistant.example.com");
  process.exit(1);
}
const port = Number(process.env.PORT ?? 8080);
const repo = openRepo(process.env.DATABASE_URL ?? "file:data/ha-screens.db");

const app = new Hono();
// Compose passes unset variables as "", so empty means "not set".
const haInternalUrl = process.env.HA_INTERNAL_URL?.replace(/\/$/, "") || undefined;
app.route("/api", createApi({ repo, haUrl, haInternalUrl }));
// Unknown API paths are JSON 404s, never the app's index.html.
app.all("/api/*", (c) => c.json({ error: "Not found." }, 404));

// Runtime settings for the standalone app.
app.get("/config.js", (c) => {
  c.header("Cache-Control", "no-cache");
  return c.body(`window.__HA_SCREENS__ = ${JSON.stringify({ haUrl })};\n`, 200, {
    "Content-Type": "text/javascript; charset=utf-8",
  });
});

const root = "./dist";
if (existsSync(root)) {
  // Fingerprinted build files never change.
  app.use("/assets/*", async (c, next) => {
    await next();
    if (c.res.ok) c.res.headers.set("Cache-Control", "public, max-age=31536000, immutable");
  });
  // index.html names the current fingerprinted files: always revalidate it.
  for (const path of ["/", "/index.html"]) {
    app.use(path, async (c, next) => {
      await next();
      c.res.headers.set("Cache-Control", "no-cache");
    });
  }
  // The panel files: HA loads them from its own address, so they need CORS.
  app.use("/ha-screens*", async (c, next) => {
    await next();
    c.res.headers.set("Cache-Control", "no-cache");
    c.res.headers.set("Access-Control-Allow-Origin", "*");
  });
  app.use("/*", serveStatic({ root }));
  // Single-page app: any other path is a route.
  app.get("*", async (c, next) => {
    if (c.req.path.startsWith("/assets/")) return c.notFound();
    await next();
    c.res.headers.set("Cache-Control", "no-cache");
  }, serveStatic({ path: `${root}/index.html` }));
}

const server = serve({ fetch: app.fetch, port }, (info) => {
  console.log(`ha-screens on :${info.port} (Home Assistant: ${haUrl})`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close();
    repo.close().finally(() => process.exit(0));
  });
}

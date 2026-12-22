import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

// Two builds into one dist/ (see package.json "build"):
//   vite build               -> the standalone app: index.html + assets/
//   vite build --mode panel  -> ha-screens-app.js, one self-contained module
//                               HA loads as a custom panel (React bundled in)
// public/ is copied by the first: ha-screens.js (the stable panel entry).

/**
 * /config.js holds the runtime settings (your HA's address). The container
 * writes it at startup from HA_URL (docker/40-ha-screens-config.sh); in dev
 * this serves it from HA_URL in .env.local, so the app has one code path.
 */
function devConfig(haUrl: string | undefined): Plugin {
  return {
    name: "ha-screens-dev-config",
    configureServer(server) {
      server.middlewares.use("/config.js", (_req, res) => {
        res.setHeader("Content-Type", "text/javascript");
        res.end(`window.__HA_SCREENS__ = ${JSON.stringify({ haUrl: haUrl ?? null })};\n`);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const panel = mode === "panel";

  return {
    plugins: [react(), devConfig(env.HA_URL)],
    server: { port: 5173, strictPort: true },
    define: panel
      ? // Library builds don't replace this by themselves, and React needs it.
        { "process.env.NODE_ENV": JSON.stringify("production") }
      : {},
    build: panel
      ? {
          target: "es2022",
          emptyOutDir: false, // keep the app build
          copyPublicDir: false,
          lib: {
            entry: "src/panel.tsx",
            formats: ["es"],
            fileName: () => "ha-screens-app.js",
          },
          // Vite leaves library builds unminified (they're usually bundled
          // again); this one goes straight to the browser.
          rolldownOptions: { output: { minify: true } },
        }
      : { target: "es2022" },
  };
});

// Standalone entry (pnpm dev, index.html): our own login and connection.
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { connectStandalone, HA_URL } from "./ha/connect";
import "./fonts.css";
import "./styles.css";

const root = createRoot(document.getElementById("root")!);

connectStandalone().then(
  (conn) => root.render(<App conn={conn} />),
  (err) => root.render(<p className="status">Couldn't connect to {HA_URL ?? "Home Assistant"}: {err instanceof Error ? err.message : String(err)}</p>),
);

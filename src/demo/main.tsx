// Demo mode (pnpm dev, then /demo.html): the app with a fake Home Assistant
// and screens in localStorage. No HA, server or login needed.
import { createRoot } from "react-dom/client";
import { App } from "../App";
import { createDemoConnection } from "./connection";
import { demoApi } from "./api";
import "../fonts.css";
import "../styles.css";

createRoot(document.getElementById("root")!).render(<App conn={createDemoConnection()} api={demoApi} basename="/demo" />);

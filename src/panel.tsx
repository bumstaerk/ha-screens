// Panel entry (the build HA loads): HA creates <ha-screens-panel> and sets `hass`,
// `narrow`, `route` and `panel` on it. We only need HA's connection, so React
// is mounted once and live data comes from our own subscriptions on it.
import { createRoot, type Root } from "react-dom/client";
import type { Connection } from "home-assistant-js-websocket";
import { App } from "./App";
import { PanelContext } from "./ha/panelContext";
import css from "./styles.css?inline";

const TAG = "ha-screens-panel"; // must match `name:` in panel_custom

class HaScreensPanel extends HTMLElement {
  private conn?: Connection;
  private root?: Root;
  panel?: { url_path: string };

  set hass(hass: { connection: Connection }) {
    // Later updates arrive through our own subscriptions; only the connection matters.
    if (this.conn) return;
    this.conn = hass.connection;
    // HA may set `panel` right after `hass`: wait for it.
    queueMicrotask(() => this.mount());
  }

  connectedCallback() {
    this.mount();
  }

  disconnectedCallback() {
    // HA removes the panel when you switch to another page.
    this.root?.unmount();
    this.root = undefined;
  }

  private mount() {
    if (this.root || !this.conn || !this.isConnected) return;
    const shadow = this.shadowRoot ?? this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = css;
    const container = document.createElement("div");
    shadow.replaceChildren(style, container);

    const toggleMenu = () =>
      this.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: true, composed: true }));

    this.root = createRoot(container);
    this.root.render(
      <PanelContext.Provider value={{ toggleMenu }}>
        <App conn={this.conn} basename={`/${this.panel?.url_path ?? "ha-screens"}`} />
      </PanelContext.Provider>,
    );
  }
}

if (!customElements.get(TAG)) customElements.define(TAG, HaScreensPanel);

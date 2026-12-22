# ha-screens

Custom screens for [Home Assistant](https://www.home-assistant.io/), built in React. It's a panel in HA's sidebar with your own layouts, cards and styling, using live data from HA.

> **Early days.** Today it's a working base: rooms, controls, sensors and history. The goal is screens you put together yourself, from cards you choose and style.

## What's there now

| Route | Shows |
|---|---|
| `/` | Every room (HA area): lights on, temperature |
| `/rooms/:areaId` | A room's controls (tap to toggle), sensors and everything else |
| `/entities/:entityId` | One entity: state, on/off, and its last 24 hours |

An entity belongs to a room if it, or its device, is assigned to that area in HA. Entities HA keeps off dashboards (config, diagnostic, hidden, disabled) are left out.

## How it works

The same React app runs two ways:

- **Standalone, for development:** `pnpm dev` serves it on `localhost`. It logs in through HA's normal login page (OAuth) and talks to HA's WebSocket API with [`home-assistant-js-websocket`](https://github.com/home-assistant/home-assistant-js-websocket). HA needs no configuration for this.
- **As a panel inside HA:** HA loads it as a [custom panel](https://developers.home-assistant.io/docs/frontend/custom-ui/creating-custom-panels/), `<ha-screens-panel>`. It reuses HA's own connection, so there's no second login, and it works in the companion app. React renders into a shadow root, so its styles and HA's don't mix.

## Development

Needs Node 22+ and pnpm (`npm i -g pnpm`).

```bash
pnpm install
cp .env.example .env.local   # set HA_URL to your Home Assistant
pnpm dev                     # http://localhost:5173
```

The first time, you're sent to HA's login page and back. Tokens stay in the browser's `localStorage`. **Log out** forgets them, and HA lists the login under your profile > **Security** as `http://localhost:5173/`.

### Code

| Path | What it is |
|---|---|
| `src/App.tsx` | Routes (react-router) |
| `src/routes/` | One component per page, plus the layout |
| `src/components/` | Cards: `EntityTile`, `HistoryChart` |
| `src/ha/HassProvider.tsx` | `useHass()`: `entities` (every state, live), `registry` (rooms), `user`, `callService()`, and the raw `conn` |
| `src/ha/history.ts` | `useHistory(entityId, hours)` |
| `src/ha/registry.ts` | Areas, devices and entities, to work out rooms |
| `src/ha/connect.ts` | Standalone login |
| `src/main.tsx` | Standalone entry (`index.html`). Reads HA's address from `/config.js` |
| `src/panel.tsx` | Panel entry: the custom element HA creates |
| `src/styles.css` | All styling. Independent of HA's theme |
| `Dockerfile`, `docker/` | The image: nginx, plus a startup script that writes `/config.js` from `HA_URL` |

Anything HA's WebSocket API offers is reachable through `useHass().conn`. HA's frontend source is the best reference for message types: [`home-assistant/frontend/src/data`](https://github.com/home-assistant/frontend/tree/dev/src/data).

## Running it

Released as a container image, `ghcr.io/bumstaerk/ha-screens`, for amd64 and arm64. nginx serves two things from it:

- **The standalone app** at `/`. Open it in any browser and log in with your HA account.
- **The HA panel** at `/ha-screens.js`, for HA to load into its sidebar.

### With Docker Compose (or Arcane)

[`compose.yaml`](compose.yaml) runs it behind [Traefik](https://traefik.io/) on an external `proxy` network. Set two variables in Arcane, or in a `.env` file next to it:

| Variable | Example | What it is |
|---|---|---|
| `HA_URL` | `https://homeassistant.example.com` | Your HA, as the browser reaches it |
| `HOST` | `screens.example.com` | The address ha-screens is served at |

Not using Traefik? Drop the `labels:` and `networks:` and publish port 80 instead.

Arcane can deploy straight from this repo: add it under **Git Syncs > Git Repositories**, then **Projects > From Git Repo** with compose file `compose.yaml`, auto sync on, and the two variables. Each release updates the image tag in `compose.yaml` (see [Releasing](#releasing)), and Arcane redeploys on its next sync.

### As a panel in Home Assistant

Add this to `configuration.yaml` and restart HA:

```yaml
panel_custom:
  - name: ha-screens-panel
    url_path: ha-screens
    sidebar_title: Screens
    sidebar_icon: mdi:view-dashboard
    module_url: https://screens.example.com/ha-screens.js   # your HOST
```

HA loads the panel from the container, so a new release shows up in HA on the next page reload. Inside HA the panel reuses HA's own login.

Without the container, copy `dist/` from `pnpm build` to `/config/www/ha-screens/` in HA and use `module_url: /local/ha-screens/ha-screens.js`.

## Releasing

```bash
pnpm version patch -m "release %s"   # or minor/major: commits and tags v0.1.1
git push --follow-tags
```

The tag starts [`release.yml`](.github/workflows/release.yml), which:

1. builds the image for amd64 and arm64, and pushes it to `ghcr.io` as `0.1.1`, `0.1` and `latest`;
2. then commits `deploy: ha-screens 0.1.1` to `main`, changing the image tag in `compose.yaml`.

A deployment that follows `main` (like Arcane's Git sync) picks up the new version only after the image exists. Every push and pull request also runs [`ci.yml`](.github/workflows/ci.yml): type check and build.

## License

[MIT](LICENSE)

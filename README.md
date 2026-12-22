# ha-screens

Custom screens for [Home Assistant](https://www.home-assistant.io/), built in React. It's a panel in HA's sidebar with your own layouts, cards and styling, using live data from HA.

> **Early days.** Today it's a working base: rooms, controls, sensors and history. The goal is screens you put together yourself, from cards you choose and style.

## What's there now

| Route | Shows |
|---|---|
| `/` | Every room (HA area): lights on, temperature |
| `/rooms/:areaId` | A room's controls (tap to toggle), sensors and everything else |
| `/entities/:entityId` | One entity: state, on/off, and its last 24 hours |
| `/screens` | Saved screens: create, list, delete. Each saved screen also gets a tab in the top bar |
| `/screens/:slug` | A screen: its cards on a 12-column grid (stacked on phones) |
| `/screens/:slug/edit` | The builder: add cards from the list, drag and resize them on the grid, set each one up on the right, then save. With no card selected, the right side has the screen's settings |
| `/kiosk/:slug` | Kiosk mode, for wall tablets: just the screen, full screen, the display kept on |

**Cards:**

| Group | Cards |
|---|---|
| At a glance | **Clock**, **Weather** (now, and the forecast when 3 rows tall), **Alerts** (doors and windows left open, leaks, smoke, problems; or the sensors you pick), **Heading** |
| Control | **Room** (temperature, humidity, lights; a tap switches the room's lights), **Light** (switch and dim), **Entity** (toggles, or shows a value), **Scene** (runs a scene or script), **Thermostat** (temperature and target, − / +) |
| Data | **History** (a sensor over time), **Energy** (today, hour by hour, from HA's statistics), **Media** (what's playing, play/pause) |

Most cards can be drawn **Outline**, **Tinted** or **Solid**.

**Screen settings:** theme (**Dark** or **Light**), accent colour (indigo, green, amber, pink) and density (**Comfortable** or **Compact**).

**Kiosk mode:** **Kiosk mode** on a screen opens it full screen, without the top bar. The display is kept on (Screen Wake Lock: needs HTTPS, so not on a plain `http://` address), and the cursor hides when idle. Touch the screen or move the mouse for the controls: **Open at start on this device** makes that browser go straight to the screen whenever ha-screens opens, which is what a wall tablet wants. In the HA panel, full screen hides HA's sidebar too.

An entity belongs to a room if it, or its device, is assigned to that area in HA. Entities HA keeps off dashboards (config, diagnostic, hidden, disabled) are left out.

## How it works

The same React app runs two ways:

- **Standalone, for development:** `pnpm dev` serves it on `localhost`. It logs in through HA's normal login page (OAuth) and talks to HA's WebSocket API with [`home-assistant-js-websocket`](https://github.com/home-assistant/home-assistant-js-websocket). HA needs no configuration for this.
- **As a panel inside HA:** HA loads it as a [custom panel](https://developers.home-assistant.io/docs/frontend/custom-ui/creating-custom-panels/), `<ha-screens-panel>`. It reuses HA's own connection, so there's no second login, and it works in the companion app. React renders into a shadow root, so its styles and HA's don't mix.

Live data comes straight from HA. **Saved screens** go to the ha-screens server, a small [Hono](https://hono.dev/) app that also serves the app and the panel files:

- **Storage:** [Drizzle ORM](https://orm.drizzle.team/) on SQLite. Routes only use the `ScreensRepo` interface (`server/db/repo.ts`), so Postgres and other databases can be added as another implementation of it.
- **Login:** the API takes the HA access token the app already has and asks HA whether it's valid (cached for a minute). Anyone who can log in to your HA can use ha-screens; there are no other accounts.
- **Screens are shared** by everyone who logs in.

## Development

Needs Node 22+ and pnpm (`npm i -g pnpm`).

```bash
pnpm install
cp .env.example .env.local   # set HA_URL to your Home Assistant
pnpm dev                     # app on http://localhost:5173, API on :8787
```

`pnpm dev` runs Vite and the API server side by side; Vite passes `/api` on to the server. Screens are saved in `data/dev.db` (gitignored).

**Demo mode:** with `pnpm dev` running, open <http://localhost:5173/demo/>. It's the app with a pretend Home Assistant (four rooms, lights, sensors, scenes) and screens kept in the browser's `localStorage`. No HA, API or login needed: handy for working on cards and the builder. It's only in development; builds leave it out.

The first time, you're sent to HA's login page and back. Tokens stay in the browser's `localStorage`. **Log out** forgets them, and HA lists the login under your profile > **Security** as `http://localhost:5173/`.

### Code

| Path | What it is |
|---|---|
| `src/App.tsx` | Routes (react-router) |
| `src/routes/` | One component per page, plus the layout |
| `src/screen/` | Screen themes and density (`theme.ts`), kiosk helpers (`kiosk.ts`) |
| `src/cards/` | Card types for screens. Each has a name, default size, settings (`fields`) and a component; `registry.ts` lists them. Add a card there |
| `src/routes/ScreenEditor.tsx` | The builder ([react-grid-layout](https://github.com/react-grid-layout/react-grid-layout)) |
| `src/components/` | `ScreenGrid` (draws a saved screen), `Inspector` (card settings), `EntityTile`, `HistoryChart` |
| `src/demo/` | Demo mode: a pretend HA connection and a `localStorage` API (`demo.html`) |
| `src/ha/HassProvider.tsx` | `useHass()`: `entities` (every state, live), `registry` (rooms), `user`, `callService()`, and the raw `conn` |
| `src/ha/history.ts` | `useHistory(entityId, hours)` |
| `src/ha/registry.ts` | Areas, devices and entities, to work out rooms |
| `src/ha/connect.ts` | Standalone login |
| `src/main.tsx` | Standalone entry (`index.html`). Reads HA's address from `/config.js` |
| `src/panel.tsx` | Panel entry: the custom element HA creates |
| `src/styles.css`, `src/fonts.css` | All styling (IBM Plex). Independent of HA's theme |
| `src/ha/api.ts`, `src/ha/screens.tsx` | The API client (sends HA's token) and `useScreens()` |
| `shared/screen.ts` | What a screen is: a grid and the cards on it. zod schemas, used by the API to validate and by the app for types |
| `server/index.ts` | The server: `/api`, `/config.js`, and the built app |
| `server/app.ts`, `server/auth.ts` | API routes, and the HA login check |
| `server/db/` | `ScreensRepo` and its SQLite implementation (Drizzle schema in `server/db/sqlite/schema.ts`) |
| `drizzle/sqlite/` | SQL migrations, applied when the server starts |
| `Dockerfile` | The image: Node, the built app and server, migrations |

### Changing the database schema

Edit `server/db/sqlite/schema.ts`, then:

```bash
pnpm db:generate   # writes a new migration to drizzle/sqlite/
```

Commit the migration with the change. The server applies new migrations when it starts.

Anything HA's WebSocket API offers is reachable through `useHass().conn`. HA's frontend source is the best reference for message types: [`home-assistant/frontend/src/data`](https://github.com/home-assistant/frontend/tree/dev/src/data).

## Running it

Released as a container image, `ghcr.io/bumstaerk/ha-screens`, for amd64 and arm64. It serves, on port 8080:

- **The standalone app** at `/`. Open it in any browser and log in with your HA account.
- **The HA panel** at `/ha-screens.js`, for HA to load into its sidebar.
- **The API** at `/api`, which saves screens in SQLite on the `/data` volume.

### With Docker Compose (or Arcane)

[`compose.yaml`](compose.yaml) runs it behind [Traefik](https://traefik.io/) on an external `proxy` network, with screens saved on the `ha_screens_data` volume. Set the variables in Arcane, or in a `.env` file next to it:

| Variable | Example | What it is |
|---|---|---|
| `HA_URL` | `https://homeassistant.example.com` | Your HA, as the browser reaches it. The panel's API calls are allowed from this address only |
| `HOST` | `screens.example.com` | The address ha-screens is served at |
| `HA_INTERNAL_URL` | `http://192.168.1.20:8123` | Optional: HA as the container reaches it, if `HA_URL` doesn't work from inside the container. Used to check logins |

Not using Traefik? Drop the `labels:` and `networks:` and publish port 8080 instead.

Arcane can deploy straight from this repo: add it under **Git Syncs > Git Repositories**, then **Projects > From Git Repo** with compose file `compose.yaml`, auto sync on, and the variables. Each release updates the image tag in `compose.yaml` (see [Releasing](#releasing)), and Arcane redeploys on its next sync.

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

The panel needs the container: it saves screens through the container's API, at the address it was loaded from.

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

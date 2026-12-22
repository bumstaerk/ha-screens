// A fake Home Assistant for demo mode: just enough of a Connection for the
// app (entity states, registries, history, the user, service calls), with
// sample data. Lets you try ha-screens without HA, and test the UI.
import type { Connection } from "home-assistant-js-websocket";

type Attrs = Record<string, unknown>;
interface Ent { s: string; a: Attrs; lc: number }

const now = () => Date.now() / 1000;

const areas = [
  { area_id: "living_room", name: "Living room", icon: null },
  { area_id: "kitchen", name: "Kitchen", icon: null },
  { area_id: "office", name: "Office", icon: null },
  { area_id: "bedroom", name: "Bedroom", icon: null },
];

const seed: [string, string, Attrs, string | null][] = [
  ["light.living_room_ceiling", "on", { friendly_name: "Living room Ceiling" }, "living_room"],
  ["light.living_room_floor_lamp", "on", { friendly_name: "Living room Floor lamp" }, "living_room"],
  ["light.living_room_shelf", "off", { friendly_name: "Living room Shelf strip" }, "living_room"],
  ["sensor.living_room_temperature", "21.4", { friendly_name: "Living room Temperature", device_class: "temperature", unit_of_measurement: "°C" }, "living_room"],
  ["sensor.living_room_humidity", "44", { friendly_name: "Living room Humidity", device_class: "humidity", unit_of_measurement: "%" }, "living_room"],
  ["light.kitchen", "on", { friendly_name: "Kitchen" }, "kitchen"],
  ["switch.coffee_machine", "off", { friendly_name: "Coffee machine" }, "kitchen"],
  ["sensor.kitchen_temperature", "22.0", { friendly_name: "Kitchen Temperature", device_class: "temperature", unit_of_measurement: "°C" }, "kitchen"],
  ["light.office_desk", "off", { friendly_name: "Office Desk lamp" }, "office"],
  ["switch.3d_printer", "on", { friendly_name: "3D printer" }, "office"],
  ["sensor.office_temperature", "20.1", { friendly_name: "Office Temperature", device_class: "temperature", unit_of_measurement: "°C" }, "office"],
  ["light.bedroom", "off", { friendly_name: "Bedroom" }, "bedroom"],
  ["sensor.bedroom_temperature", "18.6", { friendly_name: "Bedroom Temperature", device_class: "temperature", unit_of_measurement: "°C" }, "bedroom"],
  ["sensor.outside_temperature", "3.8", { friendly_name: "Outside", device_class: "temperature", unit_of_measurement: "°C" }, null],
  ["sensor.energy_today", "11.6", { friendly_name: "Energy today", unit_of_measurement: "kWh" }, null],
  ["scene.morning", "2026-12-22T06:30:00+00:00", { friendly_name: "Morning" }, null],
  ["scene.evening", "2026-12-21T17:00:00+00:00", { friendly_name: "Evening" }, null],
  ["scene.movie", "2026-12-20T20:00:00+00:00", { friendly_name: "Movie" }, null],
  ["script.away", "off", { friendly_name: "Away" }, null],
];

export function createDemoConnection(): Connection {
  const ents = new Map<string, Ent>(seed.map(([id, s, a]) => [id, { s, a, lc: now() - 3600 }]));
  const areaOf = new Map(seed.filter(([, , , area]) => area).map(([id, , , area]) => [id, area!]));
  const subscribers = new Set<(msg: unknown) => void>();

  const push = (ids: string[]) => {
    const c: Record<string, unknown> = {};
    for (const id of ids) c[id] = { "+": { s: ents.get(id)!.s, lc: ents.get(id)!.lc, lu: ents.get(id)!.lc } };
    subscribers.forEach((cb) => cb({ c }));
  };
  const setState = (ids: string[], fn: (e: Ent) => string) => {
    for (const id of ids) {
      const e = ents.get(id);
      if (e) ents.set(id, { ...e, s: fn(e), lc: now() });
    }
    push(ids);
  };

  function callService(msg: { domain: string; service: string; target?: { entity_id?: string | string[]; area_id?: string } }) {
    const t = msg.target ?? {};
    let ids = [t.entity_id ?? []].flat();
    if (t.area_id) ids = [...ents.keys()].filter((id) => areaOf.get(id) === t.area_id && id.startsWith(`${msg.domain}.`));
    if (msg.service === "toggle") setState(ids, (e) => (e.s === "on" ? "off" : "on"));
    if (msg.service === "turn_on" && !["scene", "script"].includes(msg.domain)) setState(ids, () => "on");
    if (msg.service === "turn_off") setState(ids, () => "off");
  }

  function history(entityId: string, start: string) {
    const from = new Date(start).getTime() / 1000;
    const e = ents.get(entityId);
    if (!e) return {};
    const base = Number(e.s);
    if (Number.isNaN(base)) return { [entityId]: [{ s: "off", lu: from }, { s: "on", lu: from + 7200 }, { s: e.s, lu: e.lc }] };
    const points = Array.from({ length: 24 }, (_, i) => ({
      s: (base + Math.sin(i / 3) * 1.2 - 0.6).toFixed(1),
      lu: from + (i * (now() - from)) / 24,
    }));
    return { [entityId]: points };
  }

  const conn = {
    haVersion: "2026.12.3",
    connected: true,
    options: { auth: { accessToken: "demo", expired: false, refreshAccessToken: async () => {} } },
    addEventListener() {},
    removeEventListener() {},
    async subscribeMessage(cb: (msg: unknown) => void, msg: { type: string }) {
      if (msg.type === "subscribe_entities") {
        subscribers.add(cb);
        const a: Record<string, unknown> = {};
        for (const [id, e] of ents) a[id] = { s: e.s, a: e.a, lc: e.lc };
        queueMicrotask(() => cb({ a }));
      }
      return async () => void subscribers.delete(cb);
    },
    async subscribeEvents() {
      return async () => {};
    },
    async sendMessagePromise(msg: Record<string, unknown>) {
      switch (msg.type) {
        case "auth/current_user":
          return { id: "demo", name: "Demo", is_admin: true, is_owner: true, credentials: [], mfa_modules: [] };
        case "config/area_registry/list":
          return areas;
        case "config/device_registry/list":
          return [];
        case "config/entity_registry/list":
          return [...ents.keys()].map((id) => ({
            entity_id: id, area_id: areaOf.get(id) ?? null, device_id: null, entity_category: null, hidden_by: null, disabled_by: null,
          }));
        case "history/history_during_period":
          return history((msg.entity_ids as string[])[0], msg.start_time as string);
        case "call_service":
          callService(msg as never);
          return { context: { id: "demo" } };
        default:
          throw new Error(`Demo mode doesn't know ${String(msg.type)}`);
      }
    },
  };
  return conn as unknown as Connection;
}

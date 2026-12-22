// HA's registries: which room (area) each entity belongs to. The live states
// don't say; HA keeps that in the area, device and entity registries.
import type { Connection } from "home-assistant-js-websocket";

export interface Area {
  area_id: string;
  name: string;
  icon: string | null;
  floor_id?: string | null;
}

interface Device {
  id: string;
  area_id: string | null;
}

interface EntityEntry {
  entity_id: string;
  area_id: string | null;
  device_id: string | null;
  entity_category: "config" | "diagnostic" | null;
  hidden_by: string | null;
  disabled_by: string | null;
}

export interface Registry {
  areas: Area[];
  /** entity_id -> area_id, from the entity itself or else its device. */
  areaOf: Map<string, string>;
  /** Entities HA itself keeps off dashboards: config/diagnostic, hidden, disabled. */
  hidden: Set<string>;
}

export async function loadRegistry(conn: Connection): Promise<Registry> {
  const [areas, devices, entities] = await Promise.all([
    conn.sendMessagePromise<Area[]>({ type: "config/area_registry/list" }),
    conn.sendMessagePromise<Device[]>({ type: "config/device_registry/list" }),
    conn.sendMessagePromise<EntityEntry[]>({ type: "config/entity_registry/list" }),
  ]);

  const deviceArea = new Map(devices.map((d) => [d.id, d.area_id]));
  const areaOf = new Map<string, string>();
  const hidden = new Set<string>();

  for (const e of entities) {
    const area = e.area_id ?? (e.device_id ? deviceArea.get(e.device_id) : null);
    if (area) areaOf.set(e.entity_id, area);
    if (e.entity_category || e.hidden_by || e.disabled_by) hidden.add(e.entity_id);
  }

  areas.sort((a, b) => a.name.localeCompare(b.name));
  return { areas, areaOf, hidden };
}

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  callService,
  getUser,
  subscribeEntities,
  type Connection,
  type HassEntities,
  type HassServiceTarget,
  type HassUser,
} from "home-assistant-js-websocket";
import { loadRegistry, type Registry } from "./registry";
import { createApi, type Api } from "./api";

export interface Hass {
  conn: Connection;
  /** Every entity's live state, keyed by entity_id. Replaced on every change. */
  entities: HassEntities;
  registry: Registry;
  user: HassUser;
  /** target: an entity_id, or a target object such as { area_id: "kitchen" }. */
  callService: (domain: string, service: string, data?: object, target?: string | HassServiceTarget) => Promise<unknown>;
  /** The ha-screens API (saved screens), logged in with the same HA token. */
  api: Api;
}

const HassContext = createContext<Hass | null>(null);

export function useHass(): Hass {
  const hass = useContext(HassContext);
  if (!hass) throw new Error("useHass() outside <HassProvider>");
  return hass;
}

/** Works the same with a connection we opened ourselves or the one HA hands a panel. */
export function HassProvider({ conn, api: apiOverride, children }: { conn: Connection; api?: Api; children: ReactNode }) {
  const [entities, setEntities] = useState<HassEntities | null>(null);
  const [registry, setRegistry] = useState<Registry | null>(null);
  const [user, setUser] = useState<HassUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const api = useMemo(() => apiOverride ?? createApi(conn), [conn, apiOverride]);

  useEffect(() => subscribeEntities(conn, setEntities), [conn]);

  useEffect(() => {
    Promise.all([loadRegistry(conn), getUser(conn)])
      .then(([r, u]) => {
        setRegistry(r);
        setUser(u);
      })
      .catch((e) => setError(e?.message ?? String(e)));
    // Rooms renamed or devices moved in HA: reload the registry.
    const events = ["area_registry_updated", "device_registry_updated", "entity_registry_updated"];
    const unsubs = events.map((type) =>
      conn.subscribeEvents(() => loadRegistry(conn).then(setRegistry), type),
    );
    return () => unsubs.forEach((p) => p.then((unsub) => unsub()).catch(() => {}));
  }, [conn]);

  if (error) return <p className="status">Couldn't load from Home Assistant: {error}</p>;
  if (!entities || !registry || !user) return <p className="status">Loading…</p>;

  const hass: Hass = {
    conn,
    entities,
    registry,
    user,
    api,
    callService: (domain, service, data, target) =>
      callService(conn, domain, service, data, typeof target === "string" ? { entity_id: target } : target),
  };
  return <HassContext.Provider value={hass}>{children}</HassContext.Provider>;
}

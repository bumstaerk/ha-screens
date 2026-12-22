import { useEffect, useState } from "react";
import { useHass } from "./HassProvider";

export interface Point {
  time: number; // ms
  state: string;
}

// HA's compressed history format: s = state, lu/lc = last updated/changed (seconds).
type Compressed = { s: string; lu?: number; lc?: number };

/** An entity's state changes over the last `hours`, re-fetched when it changes. */
export function useHistory(entityId: string, hours = 24) {
  const { conn, entities } = useHass();
  const [points, setPoints] = useState<Point[] | null>(null);
  const lastChanged = entities[entityId]?.last_changed;

  useEffect(() => {
    let cancelled = false;
    conn
      .sendMessagePromise<Record<string, Compressed[]>>({
        type: "history/history_during_period",
        start_time: new Date(Date.now() - hours * 3600_000).toISOString(),
        entity_ids: [entityId],
        minimal_response: true,
        no_attributes: true,
      })
      .then((res) => {
        if (cancelled) return;
        setPoints(
          (res[entityId] ?? []).map((p) => ({ time: (p.lu ?? p.lc ?? 0) * 1000, state: p.s })),
        );
      });
    return () => {
      cancelled = true;
    };
  }, [conn, entityId, hours, lastChanged]);

  return points;
}

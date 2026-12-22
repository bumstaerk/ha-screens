import { useEffect, useState } from "react";
import { useHass } from "../ha/HassProvider";
import { name } from "../ha/entities";
import { defineCard, type CardProps, type CardStyle } from "./types";
import { CardFrame } from "./CardFrame";

type Options = { entityId: string; name: string; style: CardStyle };

interface StatRow {
  start: number | string;
  change?: number | null;
}

/**
 * Use per hour since midnight, from HA's long-term statistics. Works for any
 * sensor with a state class (energy meters are "total_increasing").
 */
function useHourly(entityId: string) {
  const { conn } = useHass();
  const [hours, setHours] = useState<{ hour: number; change: number }[] | null>(null);

  useEffect(() => {
    if (!entityId) return setHours(null);
    let gone = false;
    const load = () => {
      const midnight = new Date();
      midnight.setHours(0, 0, 0, 0);
      conn
        .sendMessagePromise<Record<string, StatRow[]>>({
          type: "recorder/statistics_during_period",
          start_time: midnight.toISOString(),
          period: "hour",
          statistic_ids: [entityId],
          types: ["change"],
        })
        .then((res) => {
          if (gone) return;
          setHours((res[entityId] ?? []).map((r) => ({ hour: new Date(r.start).getHours(), change: Math.max(0, r.change ?? 0) })));
        })
        .catch(() => !gone && setHours([]));
    };
    load();
    const t = setInterval(load, 5 * 60_000);
    return () => {
      gone = true;
      clearInterval(t);
    };
  }, [conn, entityId]);
  return hours;
}

function Energy({ options }: CardProps<Options>) {
  const { entities } = useHass();
  const e = entities[options.entityId];
  const hours = useHourly(options.entityId);
  if (!e) return <CardFrame style={options.style}><span className="card-meta">Pick an energy sensor in the settings.</span></CardFrame>;

  const unit = (e.attributes.unit_of_measurement as string | undefined) ?? "";
  // With statistics, today's total is the sum of the hours; without, the sensor's own value.
  const total = hours?.length ? hours.reduce((s, h) => s + h.change, 0) : Number(e.state);
  const peak = Math.max(...(hours ?? []).map((h) => h.change), 0.0001);
  const bars = Array.from({ length: new Date().getHours() + 1 }, (_, i) => hours?.find((h) => h.hour === i)?.change ?? 0);

  return (
    <CardFrame style={options.style} className="card--energy">
      <span className="card-title">{options.name || name(e)}</span>
      <span className="energy-total">
        <span className="card-value">{Number.isFinite(total) ? total.toLocaleString(undefined, { maximumFractionDigits: 1 }) : e.state}</span>
        <span className="card-meta">{unit}</span>
      </span>
      {hours && hours.length > 0 ? (
        <>
          <span className="bars" aria-hidden="true">
            {bars.map((v, i) => (
              <span key={i} className={i === bars.length - 1 ? "bar is-now" : "bar"} style={{ height: `${Math.max(4, (v / peak) * 100)}%` }} />
            ))}
          </span>
          <span className="bars-axis">
            <span>00</span>
            {bars.length > 8 && <span>{String(Math.floor(bars.length / 2)).padStart(2, "0")}</span>}
            <span>Now</span>
          </span>
        </>
      ) : (
        hours && <span className="card-meta">No hourly history for this sensor.</span>
      )}
    </CardFrame>
  );
}

export const energyCard = defineCard<Options>({
  type: "energy",
  name: "Energy",
  group: "Data",
  description: "Use today, hour by hour",
  size: { w: 4, h: 3 },
  minSize: { w: 3, h: 2 },
  defaults: { entityId: "", name: "Energy today", style: "tinted" },
  fields: [
    { key: "entityId", label: "Energy meter", kind: "entity", domains: ["sensor"] },
    { key: "name", label: "Name", kind: "text", placeholder: "Energy today" },
  ],
  Component: Energy,
});

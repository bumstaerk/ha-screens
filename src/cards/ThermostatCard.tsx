import { useEffect, useRef, useState } from "react";
import { useHass } from "../ha/HassProvider";
import { isUnavailable, name } from "../ha/entities";
import { defineCard, type CardProps, type CardStyle } from "./types";
import { CardFrame } from "./CardFrame";

type Options = { entityId: string; name: string; style: CardStyle };

const ACTIONS: Record<string, string> = {
  heating: "Heating",
  cooling: "Cooling",
  drying: "Drying",
  fan: "Fan",
  idle: "Idle",
  off: "Off",
  preheating: "Preheating",
  defrosting: "Defrosting",
};

const fmt = (n: unknown) => (typeof n === "number" ? n.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "–");

/** A climate entity: the room's temperature, the target, and − / + to change it. */
function Thermostat({ options, editing }: CardProps<Options>) {
  const { entities, callService } = useHass();
  const e = entities[options.entityId];
  const target = e?.attributes.temperature as number | undefined;
  // Taps change a local target; it's sent to HA once they stop.
  const [pending, setPending] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => setPending(null), [target]);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (!e) return <CardFrame style={options.style}><span className="card-meta">Pick a thermostat in the settings.</span></CardFrame>;

  const step = (e.attributes.target_temp_step as number | undefined) ?? 0.5;
  const min = (e.attributes.min_temp as number | undefined) ?? 5;
  const max = (e.attributes.max_temp as number | undefined) ?? 35;
  const shown = pending ?? target;
  const action = e.attributes.hvac_action as string | undefined;
  const heating = action === "heating" || action === "cooling";

  const nudge = (dir: 1 | -1) => {
    if (shown === undefined) return;
    const next = Math.min(max, Math.max(min, Math.round((shown + dir * step) / step) * step));
    setPending(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => callService("climate", "set_temperature", { temperature: next }, e.entity_id), 900);
  };
  const off = e.state === "off";

  return (
    <CardFrame style={options.style} on={heating} unavailable={isUnavailable(e)} className="card--thermostat">
      <span className="card-row">
        <span className="card-title">{options.name || name(e)}</span>
        <span className="card-status">
          <span className="dot" aria-hidden="true" />
          {off ? "Off" : (ACTIONS[action ?? ""] ?? e.state)}
        </span>
      </span>
      <span className="thermostat-row">
        <span>
          <span className="card-value">{fmt(e.attributes.current_temperature)}°</span>
          <span className="card-meta block">{target !== undefined && !off ? `Set to ${fmt(shown)}°` : "Now"}</span>
        </span>
        {target !== undefined && !off && (
          <span className="stepper">
            <button type="button" aria-label="Lower" disabled={editing} onClick={() => nudge(-1)}>
              −
            </button>
            <button type="button" aria-label="Raise" disabled={editing} onClick={() => nudge(1)}>
              +
            </button>
          </span>
        )}
      </span>
    </CardFrame>
  );
}

export const thermostatCard = defineCard<Options>({
  type: "thermostat",
  name: "Thermostat",
  group: "Control",
  description: "A room's temperature and its target, with − and +",
  size: { w: 4, h: 2 },
  minSize: { w: 3, h: 2 },
  defaults: { entityId: "", name: "", style: "tinted" },
  fields: [
    { key: "entityId", label: "Thermostat", kind: "entity", domains: ["climate"] },
    { key: "name", label: "Name", kind: "text", placeholder: "Its name in Home Assistant" },
  ],
  Component: Thermostat,
});

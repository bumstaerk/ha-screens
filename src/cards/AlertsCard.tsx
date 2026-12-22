import type { HassEntity } from "home-assistant-js-websocket";
import { useHass } from "../ha/HassProvider";
import { domain, name } from "../ha/entities";
import { useNow } from "../ha/time";
import { defineCard, type CardProps } from "./types";

type Options = { entityIds: string[]; allClear: boolean };

/** What "on" means for each kind of binary sensor. */
const ALERT_CLASSES: Record<string, string> = {
  door: "Open",
  garage_door: "Open",
  window: "Open",
  opening: "Open",
  moisture: "Wet",
  smoke: "Smoke",
  gas: "Gas",
  carbon_monoxide: "Carbon monoxide",
  problem: "Problem",
  safety: "Unsafe",
  tamper: "Tampered with",
};

const isAlerting = (e: HassEntity) =>
  domain(e) === "binary_sensor" ? e.state === "on" : !["off", "ok", "closed", "locked", "unavailable", "unknown"].includes(e.state);

function describe(e: HassEntity) {
  if (domain(e) === "binary_sensor") return ALERT_CLASSES[e.attributes.device_class as string] ?? "On";
  return e.state.charAt(0).toUpperCase() + e.state.slice(1).replace(/_/g, " ");
}

export function since(from: string, now: number) {
  const min = Math.max(0, Math.round((now - new Date(from).getTime()) / 60000));
  if (min < 1) return "just now";
  if (min < 60) return `for ${min} minute${min === 1 ? "" : "s"}`;
  const h = Math.round(min / 60);
  return h < 24 ? `for ${h} hour${h === 1 ? "" : "s"}` : `for ${Math.round(h / 24)} days`;
}

/** Doors and windows left open, leaks, smoke, problems: whatever's wrong right now. */
function Alerts({ options }: CardProps<Options>) {
  const { entities, registry } = useHass();
  const now = useNow(30_000);

  const watched = options.entityIds.length
    ? options.entityIds.map((id) => entities[id]).filter(Boolean)
    : Object.values(entities).filter(
        (e) => domain(e) === "binary_sensor" && (e.attributes.device_class as string) in ALERT_CLASSES && !registry.hidden.has(e.entity_id),
      );
  const alerts = watched.filter(isAlerting).sort((a, b) => a.last_changed.localeCompare(b.last_changed));

  if (alerts.length === 0)
    return (
      <div className={`card card--ok ${options.allClear ? "" : "card--quiet"}`}>
        <span className="card-label">Alerts</span>
        <span className="card-title">{options.allClear ? "All clear" : ""}</span>
      </div>
    );

  const [first, ...rest] = alerts;
  return (
    <div className="card card--warn" role="status">
      <span className="card-title alert-title">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
          <path d="M12 9v4M12 17h.01" />
        </svg>
        {name(first)}: {describe(first).toLowerCase()}
      </span>
      <span className="card-meta">{since(first.last_changed, now).replace(/^./, (c) => c.toUpperCase())}</span>
      {rest.length > 0 && (
        <ul className="alert-list">
          {rest.map((e) => (
            <li key={e.entity_id}>
              {name(e)}: {describe(e).toLowerCase()}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export const alertsCard = defineCard<Options>({
  type: "alerts",
  name: "Alerts",
  group: "At a glance",
  description: "Doors and windows left open, leaks, smoke and problems",
  size: { w: 4, h: 2 },
  minSize: { w: 2, h: 1 },
  defaults: { entityIds: [], allClear: true },
  fields: [
    {
      key: "entityIds",
      label: "Watch",
      kind: "entities",
      domains: ["binary_sensor", "lock", "cover", "alarm_control_panel"],
      hint: "Leave empty to watch every door, window, leak, smoke and problem sensor.",
    },
    { key: "allClear", label: "Say “All clear” when nothing's wrong", kind: "boolean" },
  ],
  Component: Alerts,
});

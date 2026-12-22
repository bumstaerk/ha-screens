import type { HassEntity } from "home-assistant-js-websocket";

export const domain = (e: HassEntity) => e.entity_id.split(".")[0];
export const name = (e: HassEntity) => (e.attributes.friendly_name as string | undefined) ?? e.entity_id;
export const byName = (a: HassEntity, b: HassEntity) => name(a).localeCompare(name(b));

const TOGGLEABLE = new Set(["light", "switch", "fan", "input_boolean", "automation"]);
export const isToggleable = (e: HassEntity) => TOGGLEABLE.has(domain(e));
export const isOn = (e: HassEntity) => e.state === "on";
export const isUnavailable = (e: HassEntity) => e.state === "unavailable" || e.state === "unknown";

/** A sensor with a number and a unit, e.g. 21.4 °C. */
export const isMeasurement = (e: HassEntity) =>
  domain(e) === "sensor" && e.attributes.unit_of_measurement !== undefined && !Number.isNaN(Number(e.state));

/** Strip the room name from the start of an entity name: "Kitchen Ceiling" in Kitchen -> "Ceiling". */
export function shortName(e: HassEntity, roomName?: string) {
  const n = name(e);
  if (roomName && n.toLowerCase().startsWith(roomName.toLowerCase() + " ")) {
    return n.slice(roomName.length + 1);
  }
  return n;
}

export function formatState(e: HassEntity) {
  const unit = e.attributes.unit_of_measurement as string | undefined;
  if (isMeasurement(e)) return `${Number(e.state).toLocaleString(undefined, { maximumFractionDigits: 1 })}${unit ? ` ${unit}` : ""}`;
  return e.state.charAt(0).toUpperCase() + e.state.slice(1).replace(/_/g, " ");
}

import { useEffect, useState } from "react";
import { useHass } from "../ha/HassProvider";
import { isOn, isUnavailable, name } from "../ha/entities";
import { defineCard, type CardProps, type CardStyle } from "./types";
import { CardFrame } from "./CardFrame";

type Options = { entityId: string; name: string; style: CardStyle };

const percent = (b: unknown) => (typeof b === "number" ? Math.max(1, Math.round((b / 255) * 100)) : 0);

/** One light: tap the name to switch it, drag the bar to dim it (when it dims). */
function Light({ options, editing, card }: CardProps<Options>) {
  const { entities, callService } = useHass();
  const e = entities[options.entityId];
  const brightness = percent(e?.attributes.brightness);
  // Follow HA, except while the slider is being dragged.
  const [dragging, setDragging] = useState<number | null>(null);
  useEffect(() => setDragging(null), [brightness]);

  if (!e) return <CardFrame style={options.style}><span className="card-meta">Pick a light in the settings.</span></CardFrame>;

  const label = options.name || name(e);
  const on = isOn(e);
  const modes = (e.attributes.supported_color_modes as string[] | undefined) ?? [];
  const dims = modes.some((m) => m !== "onoff");
  const shown = dragging ?? brightness;

  return (
    <CardFrame style={options.style} on={on} unavailable={isUnavailable(e)} className="card--light">
      <button
        type="button"
        className="card-hit"
        aria-pressed={on}
        disabled={editing || isUnavailable(e)}
        onClick={() => callService("light", "toggle", {}, e.entity_id)}
      >
        <span className="card-title">{label}</span>
        <span className="card-status">
          <span className="dot" aria-hidden="true" />
          {on ? (dims ? `${shown} %` : "On") : "Off"}
        </span>
      </button>
      {dims && card.h >= 2 && (
        <input
          type="range"
          className="slider"
          min={1}
          max={100}
          value={on ? shown : 0}
          aria-label={`${label} brightness`}
          disabled={editing || isUnavailable(e)}
          onChange={(ev) => setDragging(Number(ev.target.value))}
          onPointerUp={(ev) => callService("light", "turn_on", { brightness_pct: Number(ev.currentTarget.value) }, e.entity_id)}
          onKeyUp={(ev) => callService("light", "turn_on", { brightness_pct: Number(ev.currentTarget.value) }, e.entity_id)}
        />
      )}
    </CardFrame>
  );
}

export const lightCard = defineCard<Options>({
  type: "light",
  name: "Light",
  group: "Control",
  description: "One light: switch it, and dim it when 2 rows tall",
  size: { w: 3, h: 2 },
  minSize: { w: 2, h: 1 },
  defaults: { entityId: "", name: "", style: "tinted" },
  fields: [
    { key: "entityId", label: "Light", kind: "entity", domains: ["light"] },
    { key: "name", label: "Name", kind: "text", placeholder: "Its name in Home Assistant" },
  ],
  Component: Light,
});

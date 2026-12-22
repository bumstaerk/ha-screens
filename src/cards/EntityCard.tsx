import { useHass } from "../ha/HassProvider";
import { formatState, isMeasurement, isOn, isToggleable, isUnavailable, name } from "../ha/entities";
import { defineCard, type CardProps, type CardStyle } from "./types";
import { CardFrame } from "./CardFrame";

type Options = { entityId: string; name: string; style: CardStyle };

/** Any entity: lights and switches toggle, sensors show their value large. */
function Entity({ options, editing }: CardProps<Options>) {
  const { entities, callService } = useHass();
  const e = entities[options.entityId];
  if (!e) return <CardFrame style={options.style}><span className="card-meta">Pick an entity in the settings.</span></CardFrame>;

  const label = options.name || name(e);
  const toggle = isToggleable(e);
  return (
    <CardFrame
      style={options.style}
      on={toggle && isOn(e)}
      unavailable={isUnavailable(e)}
      label={toggle ? `${label}: toggle` : undefined}
      onClick={toggle && !editing && !isUnavailable(e) ? () => callService("homeassistant", "toggle", {}, e.entity_id) : undefined}
    >
      <span className="card-title">{label}</span>
      {isMeasurement(e) ? <span className="card-value">{formatState(e)}</span> : <span className="card-status">{formatState(e)}</span>}
    </CardFrame>
  );
}

export const entityCard = defineCard<Options>({
  type: "entity",
  name: "Entity",
  group: "Control",
  description: "A light, switch or sensor: toggles or shows its value",
  size: { w: 3, h: 2 },
  minSize: { w: 2, h: 1 },
  defaults: { entityId: "", name: "", style: "tinted" },
  fields: [
    { key: "entityId", label: "Entity", kind: "entity" },
    { key: "name", label: "Name", kind: "text", placeholder: "Its name in Home Assistant" },
  ],
  Component: Entity,
});

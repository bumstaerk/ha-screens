import { useHass } from "../ha/HassProvider";
import { domain, formatState, isOn } from "../ha/entities";
import { defineCard, type CardProps, type CardStyle } from "./types";
import { CardFrame } from "./CardFrame";

type Options = { areaId: string; style: CardStyle };

/** A room: temperature and lights; a tap switches all its lights on or off. */
function Room({ options, editing }: CardProps<Options>) {
  const { entities, registry, callService } = useHass();
  const area = registry.areas.find((a) => a.area_id === options.areaId);
  if (!area) return <CardFrame style={options.style}><span className="card-meta">Pick a room in the settings.</span></CardFrame>;

  const inRoom = Object.values(entities).filter(
    (e) => registry.areaOf.get(e.entity_id) === area.area_id && !registry.hidden.has(e.entity_id),
  );
  const lights = inRoom.filter((e) => domain(e) === "light");
  const on = lights.filter(isOn).length;
  const temp = inRoom.find((e) => domain(e) === "sensor" && e.attributes.device_class === "temperature");

  return (
    <CardFrame
      style={options.style}
      on={on > 0}
      label={`${area.name}: turn lights ${on ? "off" : "on"}`}
      onClick={
        editing || lights.length === 0
          ? undefined
          : () => callService("light", on ? "turn_off" : "turn_on", {}, { area_id: area.area_id })
      }
    >
      <span className="card-row">
        <span className="card-title">{area.name}</span>
        {temp && <span className="card-mono">{formatState(temp)}</span>}
      </span>
      <span className="card-status">
        <span className="dot" aria-hidden="true" />
        {lights.length === 0 ? `${inRoom.length} entities` : on ? `${on} of ${lights.length} lights on` : "All lights off"}
      </span>
    </CardFrame>
  );
}

export const roomCard = defineCard<Options>({
  type: "room",
  name: "Room",
  group: "Control",
  description: "A room's temperature and lights; tap to switch them",
  size: { w: 4, h: 2 },
  minSize: { w: 2, h: 2 },
  defaults: { areaId: "", style: "tinted" },
  fields: [{ key: "areaId", label: "Room", kind: "area" }],
  Component: Room,
});

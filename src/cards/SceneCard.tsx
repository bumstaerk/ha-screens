import { useState } from "react";
import { useHass } from "../ha/HassProvider";
import { domain, name } from "../ha/entities";
import { defineCard, type CardProps, type CardStyle } from "./types";
import { CardFrame } from "./CardFrame";

type Options = { entityId: string; name: string; hint: string; style: CardStyle };

/** Runs a scene or script. Scenes have no on/off, so the card lights up briefly. */
function Scene({ options, editing }: CardProps<Options>) {
  const { entities, callService } = useHass();
  const [ran, setRan] = useState(false);
  const e = entities[options.entityId];
  if (!e) return <CardFrame style={options.style}><span className="card-meta">Pick a scene in the settings.</span></CardFrame>;

  const label = options.name || name(e);
  const run = () => {
    callService(domain(e), "turn_on", {}, e.entity_id);
    setRan(true);
    setTimeout(() => setRan(false), 1500);
  };
  return (
    <CardFrame style={options.style} on={ran} label={`Run ${label}`} onClick={editing ? undefined : run}>
      <span className="card-title">{label}</span>
      {options.hint && <span className="card-meta">{options.hint}</span>}
    </CardFrame>
  );
}

export const sceneCard = defineCard<Options>({
  type: "scene",
  name: "Scene",
  group: "Control",
  description: "Runs a scene or script",
  size: { w: 3, h: 1 },
  minSize: { w: 2, h: 1 },
  defaults: { entityId: "", name: "", hint: "", style: "tinted" },
  fields: [
    { key: "entityId", label: "Scene or script", kind: "entity", domains: ["scene", "script"] },
    { key: "name", label: "Name", kind: "text", placeholder: "Its name in Home Assistant" },
    { key: "hint", label: "Line below", kind: "text", placeholder: "Warm, 40 %" },
  ],
  Component: Scene,
});

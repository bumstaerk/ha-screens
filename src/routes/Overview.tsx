import { Link } from "react-router";
import type { HassEntity } from "home-assistant-js-websocket";
import { useHass } from "../ha/HassProvider";
import { domain, formatState, isOn } from "../ha/entities";

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

/** Every room, with how many lights are on and its temperature. */
export function Overview() {
  const { entities, registry, user } = useHass();

  const byArea = new Map<string, HassEntity[]>();
  for (const e of Object.values(entities)) {
    const area = registry.areaOf.get(e.entity_id);
    if (!area || registry.hidden.has(e.entity_id)) continue;
    byArea.set(area, [...(byArea.get(area) ?? []), e]);
  }

  const lightsOn = Object.values(entities).filter((e) => domain(e) === "light" && isOn(e)).length;

  return (
    <>
      <h1>
        {greeting()}, {user.name.split(" ")[0]}
      </h1>
      <p className="muted">
        {lightsOn === 0 ? "All lights are off." : `${lightsOn} light${lightsOn === 1 ? "" : "s"} on.`}
      </p>

      <h2>Rooms</h2>
      {registry.areas.length === 0 ? (
        <p className="muted">No areas yet. Create them in HA under Settings &gt; Areas, labels &amp; zones.</p>
      ) : (
        <div className="grid">
          {registry.areas.map((area) => {
            const list = byArea.get(area.area_id) ?? [];
            const lights = list.filter((e) => domain(e) === "light");
            const on = lights.filter(isOn).length;
            const temp = list.find((e) => e.attributes.device_class === "temperature" && domain(e) === "sensor");
            return (
              <Link key={area.area_id} to={`/rooms/${area.area_id}`} className={`tile tile-main room ${on ? "on" : ""}`}>
                <span className="tile-name">{area.name}</span>
                {temp && <span className="tile-value">{formatState(temp)}</span>}
                <span className="tile-state">
                  {lights.length ? `${on} of ${lights.length} lights on` : `${list.length} entities`}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}

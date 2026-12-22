import { Link } from "react-router";
import type { HassEntity } from "home-assistant-js-websocket";
import { useHass } from "../ha/HassProvider";
import { formatState, isMeasurement, isOn, isToggleable, isUnavailable, shortName } from "../ha/entities";

/** A tile for one entity: tap to toggle, ⋯ for its own page. Measurements open their page. */
export function EntityTile({ entity, roomName }: { entity: HassEntity; roomName?: string }) {
  const { callService } = useHass();
  const label = shortName(entity, roomName);
  const unavailable = isUnavailable(entity);
  const href = `/entities/${entity.entity_id}`;

  if (isToggleable(entity)) {
    return (
      <div className={`tile ${isOn(entity) ? "on" : ""}`} data-unavailable={unavailable || undefined}>
        <button
          className="tile-main"
          disabled={unavailable}
          onClick={() => callService("homeassistant", "toggle", {}, entity.entity_id)}
        >
          <span className="tile-name">{label}</span>
          <span className="tile-state">{formatState(entity)}</span>
        </button>
        <Link className="tile-more" to={href} aria-label={`${label} details`}>
          ⋯
        </Link>
      </div>
    );
  }

  return (
    <Link className="tile tile-main" to={href} data-unavailable={unavailable || undefined}>
      <span className="tile-name">{label}</span>
      <span className={isMeasurement(entity) ? "tile-value" : "tile-state"}>{formatState(entity)}</span>
    </Link>
  );
}

import { Link, useParams } from "react-router";
import { useHass } from "../ha/HassProvider";
import { useHistory } from "../ha/history";
import { formatState, isMeasurement, isOn, isToggleable, isUnavailable, name } from "../ha/entities";
import { HistoryChart } from "../components/HistoryChart";
import { NotFound } from "./Room";

export function Entity() {
  const { entityId = "" } = useParams();
  const { entities, registry, callService } = useHass();
  const entity = entities[entityId];
  const history = useHistory(entityId);
  if (!entity) return <NotFound what="entity" />;

  const area = registry.areas.find((a) => a.area_id === registry.areaOf.get(entityId));
  const unit = entity.attributes.unit_of_measurement as string | undefined;
  const changes = (history ?? []).slice(-12).reverse();

  return (
    <>
      <nav className="crumbs">
        <Link to="/">Rooms</Link> /{" "}
        {area && (
          <>
            <Link to={`/rooms/${area.area_id}`}>{area.name}</Link> /
          </>
        )}
      </nav>
      <h1>{name(entity)}</h1>

      <div className="hero">
        <span className="hero-value">{formatState(entity)}</span>
        {isToggleable(entity) && (
          <button
            className={`toggle ${isOn(entity) ? "on" : ""}`}
            disabled={isUnavailable(entity)}
            onClick={() => callService("homeassistant", "toggle", {}, entityId)}
          >
            Turn {isOn(entity) ? "off" : "on"}
          </button>
        )}
      </div>
      <p className="muted">
        Changed {new Date(entity.last_changed).toLocaleString()} · <code>{entityId}</code>
      </p>

      <h2>Last 24 hours</h2>
      {history === null ? (
        <p className="muted">Loading history…</p>
      ) : isMeasurement(entity) ? (
        <HistoryChart points={history} unit={unit} />
      ) : changes.length === 0 ? (
        <p className="muted">No changes.</p>
      ) : (
        <ul className="changes">
          {changes.map((p) => (
            <li key={p.time}>
              <span>{p.state}</span>
              <time className="muted">{new Date(p.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

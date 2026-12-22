import { Link, useParams } from "react-router";
import { useHass } from "../ha/HassProvider";
import { byName, isMeasurement, isToggleable } from "../ha/entities";
import { EntityTile } from "../components/EntityTile";

export function Room() {
  const { areaId } = useParams();
  const { entities, registry } = useHass();
  const area = registry.areas.find((a) => a.area_id === areaId);
  if (!area) return <NotFound what="room" />;

  const list = Object.values(entities)
    .filter((e) => registry.areaOf.get(e.entity_id) === areaId && !registry.hidden.has(e.entity_id))
    .sort(byName);
  const controls = list.filter(isToggleable);
  const measurements = list.filter(isMeasurement);
  const other = list.filter((e) => !isToggleable(e) && !isMeasurement(e));

  const section = (title: string, items: typeof list) =>
    items.length > 0 && (
      <section>
        <h2>{title}</h2>
        <div className="grid">
          {items.map((e) => (
            <EntityTile key={e.entity_id} entity={e} roomName={area.name} />
          ))}
        </div>
      </section>
    );

  return (
    <>
      <nav className="crumbs">
        <Link to="/">Rooms</Link> /
      </nav>
      <h1>{area.name}</h1>
      {list.length === 0 && <p className="muted">Nothing in this room yet.</p>}
      {section("Controls", controls)}
      {section("Sensors", measurements)}
      {section("Other", other)}
    </>
  );
}

export function NotFound({ what = "page" }: { what?: string }) {
  return (
    <>
      <h1>Not found</h1>
      <p className="muted">
        That {what} doesn't exist. <Link to="/">Back to rooms</Link>
      </p>
    </>
  );
}

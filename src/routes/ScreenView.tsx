import { Link, useParams } from "react-router";
import { useScreens } from "../ha/screens";
import { ScreenGrid } from "../components/ScreenGrid";
import { NotFound } from "./Room";

export function ScreenView() {
  const { slug } = useParams();
  const { screens, error } = useScreens();
  if (error) return <p className="error">Couldn't load screens: {error}</p>;
  if (!screens) return <p className="muted">Loading…</p>;
  const screen = screens.find((s) => s.slug === slug);
  if (!screen) return <NotFound what="screen" />;

  return (
    <>
      <div className="page-head">
        <h1>{screen.name}</h1>
        <Link className="button" to={`/screens/${screen.slug}/edit`}>
          Edit screen
        </Link>
      </div>
      {screen.layout.cards.length === 0 ? (
        <p className="muted">
          This screen is empty. <Link to={`/screens/${screen.slug}/edit`}>Add cards</Link>
        </p>
      ) : (
        <ScreenGrid layout={screen.layout} />
      )}
    </>
  );
}

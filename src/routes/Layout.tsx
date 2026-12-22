import { Link, NavLink, Outlet } from "react-router";
import { useHass } from "../ha/HassProvider";
import { useScreens } from "../ha/screens";
import { usePanel } from "../ha/panelContext";
import { logOut } from "../ha/connect";

export function Layout() {
  const { user } = useHass();
  const { screens } = useScreens();
  const panel = usePanel();

  return (
    <div className="app">
      <header className="topbar">
        {panel && (
          <button className="menu" onClick={panel.toggleMenu} aria-label="Menu">
            ☰
          </button>
        )}
        <Link to="/" className="brand">
          Home
        </Link>
        <nav className="nav">
          <NavLink to="/" end>
            Rooms
          </NavLink>
          {screens?.map((s) => (
            <NavLink key={s.id} to={`/screens/${s.slug}`}>
              {s.name}
            </NavLink>
          ))}
          <NavLink to="/screens" end>
            Manage screens
          </NavLink>
        </nav>
        <span className="spacer" />
        <span className="muted">{user.name}</span>
        {!panel && (
          <button className="link" onClick={logOut}>
            Log out
          </button>
        )}
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}

import { Link, Outlet } from "react-router";
import { useHass } from "../ha/HassProvider";
import { usePanel } from "../ha/panelContext";
import { logOut } from "../ha/connect";

export function Layout() {
  const { user } = useHass();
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

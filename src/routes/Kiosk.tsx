import { useCallback, useState } from "react";
import { Link, useParams } from "react-router";
import { useScreens } from "../ha/screens";
import { usePanel } from "../ha/panelContext";
import { ScreenGrid } from "../components/ScreenGrid";
import { getStartScreen, setStartScreen, useFullscreen, useIdle, useWakeLock } from "../screen/kiosk";
import { themeProps } from "../screen/theme";

/**
 * A screen on its own, for a wall tablet: no top bar, the display kept on,
 * the cursor hidden. Touch or move the mouse to show the controls for a few
 * seconds.
 */
export function Kiosk() {
  const { slug } = useParams();
  const { screens, error } = useScreens();
  const panel = usePanel();
  const idle = useIdle(4000);
  const awake = useWakeLock();
  const fullscreen = useFullscreen();
  const [start, setStart] = useState(() => getStartScreen() === slug);
  const screen = screens?.find((s) => s.slug === slug);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    // In HA, the panel goes full screen, so HA's sidebar is hidden too.
    else (panel?.host ?? document.documentElement).requestFullscreen().catch(() => {});
  }, [panel]);

  if (error) return <p className="status">Couldn't load screens: {error}</p>;
  if (!screens) return <p className="status">Loading…</p>;
  if (!screen)
    return (
      <p className="status">
        There's no screen called “{slug}”. <Link to="/screens">Pick another</Link>
      </p>
    );

  const theme = themeProps(screen.settings);
  return (
    <div className={`kiosk ${theme.className} ${idle ? "is-idle" : ""}`} style={theme.style}>
      <ScreenGrid layout={screen.layout} settings={screen.settings} />
      <div className="kiosk-bar" role="toolbar" aria-label="Kiosk" aria-hidden={idle}>
        <span className="kiosk-name">{screen.name}</span>
        {!awake && <span className="muted small">This browser may let the display sleep.</span>}
        <span className="spacer" />
        <label className="check">
          <input
            type="checkbox"
            checked={start}
            onChange={(e) => {
              setStartScreen(e.target.checked ? screen.slug : null);
              setStart(e.target.checked);
            }}
          />
          Open at start on this device
        </label>
        {document.fullscreenEnabled && (
          <button type="button" className="button" onClick={toggleFullscreen}>
            {fullscreen ? "Leave full screen" : "Full screen"}
          </button>
        )}
        <Link
          className="button"
          to={`/screens/${screen.slug}`}
          onClick={() => document.fullscreenElement && document.exitFullscreen().catch(() => {})}
        >
          Exit
        </Link>
      </div>
    </div>
  );
}

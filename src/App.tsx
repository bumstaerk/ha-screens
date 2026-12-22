import { createBrowserRouter, Navigate, useRouteError } from "react-router";
import { RouterProvider } from "react-router/dom";
import { useMemo } from "react";
import type { Connection } from "home-assistant-js-websocket";
import { HassProvider } from "./ha/HassProvider";
import { ScreensProvider } from "./ha/screens";
import { Layout } from "./routes/Layout";
import { Overview } from "./routes/Overview";
import { Room, NotFound } from "./routes/Room";
import { Entity } from "./routes/Entity";
import { Screens } from "./routes/Screens";
import { ScreenView } from "./routes/ScreenView";
import { ScreenEditor } from "./routes/ScreenEditor";
import { Kiosk } from "./routes/Kiosk";
import { getStartScreen } from "./screen/kiosk";
import type { Api } from "./ha/api";

function RouteError() {
  const error = useRouteError() as Error | undefined;
  return <p className="status">Something broke: {error?.message ?? String(error)}</p>;
}

// A device with a start screen (set in kiosk mode) opens it, once per page load.
let started = false;
function Start() {
  const slug = started ? null : getStartScreen();
  started = true;
  return slug ? <Navigate to={`/kiosk/${slug}`} replace /> : <Overview />;
}

const routes = [
  {
    path: "/",
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Start /> },
      { path: "rooms/:areaId", element: <Room /> },
      { path: "entities/:entityId", element: <Entity /> },
      { path: "screens", element: <Screens /> },
      { path: "screens/:slug", element: <ScreenView /> },
      { path: "screens/:slug/edit", element: <ScreenEditor /> },
      { path: "*", element: <NotFound /> },
    ],
  },
  // Outside the layout: no top bar.
  { path: "/kiosk/:slug", element: <Kiosk />, errorElement: <RouteError /> },
];

interface Props {
  conn: Connection;
  /** The panel's URL inside HA (/ha-screens); "/" when standalone. */
  basename?: string;
  /** Replaces the ha-screens API (demo mode). */
  api?: Api;
}

export function App({ conn, basename = "/", api }: Props) {
  const router = useMemo(() => createBrowserRouter(routes, { basename }), [basename]);
  return (
    <HassProvider conn={conn} api={api}>
      <ScreensProvider>
        <RouterProvider router={router} />
      </ScreensProvider>
    </HassProvider>
  );
}

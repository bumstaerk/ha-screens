import { createBrowserRouter, useRouteError } from "react-router";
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
import type { Api } from "./ha/api";

function RouteError() {
  const error = useRouteError() as Error | undefined;
  return <p className="status">Something broke: {error?.message ?? String(error)}</p>;
}

const routes = [
  {
    path: "/",
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Overview /> },
      { path: "rooms/:areaId", element: <Room /> },
      { path: "entities/:entityId", element: <Entity /> },
      { path: "screens", element: <Screens /> },
      { path: "screens/:slug", element: <ScreenView /> },
      { path: "screens/:slug/edit", element: <ScreenEditor /> },
      { path: "*", element: <NotFound /> },
    ],
  },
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

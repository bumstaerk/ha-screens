import { createBrowserRouter, useRouteError } from "react-router";
import { RouterProvider } from "react-router/dom";
import { useMemo } from "react";
import type { Connection } from "home-assistant-js-websocket";
import { HassProvider } from "./ha/HassProvider";
import { Layout } from "./routes/Layout";
import { Overview } from "./routes/Overview";
import { Room, NotFound } from "./routes/Room";
import { Entity } from "./routes/Entity";
import { Screens } from "./routes/Screens";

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
      { path: "*", element: <NotFound /> },
    ],
  },
];

/** `basename` is the panel's URL inside HA (/ha-screens); "/" when standalone. */
export function App({ conn, basename = "/" }: { conn: Connection; basename?: string }) {
  const router = useMemo(() => createBrowserRouter(routes, { basename }), [basename]);
  return (
    <HassProvider conn={conn}>
      <RouterProvider router={router} />
    </HassProvider>
  );
}

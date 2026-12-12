import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider, useParams } from "react-router-dom";
import "leaflet/dist/leaflet.css";
import "./styles.css";
import { requestPersistentStorage } from "./data/db";
import { ErrorBoundary, RouteError } from "./ErrorBoundary";
import { OverviewPage } from "./pages/OverviewPage";
import { MapPage } from "./pages/MapPage";

void requestPersistentStorage();

/** Eigener Key pro Karte: Beim Wechsel über einen Notiz-Link startet die Seite frisch. */
function MapRoute() {
  const { mapId = "" } = useParams();
  return <MapPage key={mapId} mapId={mapId} />;
}

// Data-Router (statt <BrowserRouter>), damit useBlocker für ungespeicherte Änderungen verfügbar ist.
const router = createBrowserRouter([
  { path: "/", element: <OverviewPage />, errorElement: <RouteError /> },
  { path: "/map/:mapId", element: <MapRoute />, errorElement: <RouteError /> },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  </StrictMode>,
);

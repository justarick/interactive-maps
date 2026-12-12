import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createHashRouter, RouterProvider, useParams } from "react-router-dom";
import "leaflet/dist/leaflet.css";
import "./styles.css";
import { requestPersistentStorage } from "./data/db";
import { ErrorBoundary, RouteError } from "./ErrorBoundary";
import { AppShell } from "./pages/AppShell";
import { HandbookPage } from "./pages/HandbookPage";
import { OverviewPage } from "./pages/OverviewPage";
import { MapPage } from "./pages/MapPage";
import { PlayerPage } from "./pages/PlayerPage";
import { PLAYER_PATH } from "./presentation/channel";

void requestPersistentStorage();

/** Eigener Key pro Karte: Beim Wechsel über einen Suchtreffer oder eine verlinkte Karte startet die Seite frisch. */
function MapRoute() {
  const { mapId = "" } = useParams();
  return <MapPage key={mapId} mapId={mapId} />;
}

// Data-Router (statt <BrowserRouter>), damit useBlocker für ungespeicherte Änderungen verfügbar ist.
// AppShell umschließt alle Seiten (Willkommens-Dialog, Warnung beim Schließen) außer der
// Spieleransicht (ADR 0013).
// Hash-Router (ADR 0014): GitHub Pages kennt keinen Fallback für Single-Page-Apps; mit „#/…“
// funktioniert ein Neuladen auf jeder Seite, auch unter einem Unterpfad.
const router = createHashRouter([
  {
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      { path: "/", element: <OverviewPage />, errorElement: <RouteError /> },
      { path: "/map/:mapId", element: <MapRoute />, errorElement: <RouteError /> },
      { path: "/handbuch", element: <HandbookPage />, errorElement: <RouteError /> },
    ],
  },
  { path: PLAYER_PATH, element: <PlayerPage />, errorElement: <RouteError /> },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  </StrictMode>,
);

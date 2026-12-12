import L from "leaflet";
import { useEffect } from "react";
import type { MapObject } from "../data/types";
import { objectBounds } from "./geometry";

export interface FocusRequest {
  id: string;
  /** Erhöhen, um erneut auf dasselbe Objekt zu fokussieren. */
  nonce: number;
}

interface Props {
  map: L.Map;
  width: number;
  height: number;
  objects: MapObject[];
  request: FocusRequest | null;
}

/** Bewegt die Karte zu einem Objekt, sobald eine neue Fokus-Anfrage eintrifft. */
export function FocusController({ map, width, height, objects, request }: Props) {
  const target = request && objects.find((o) => o.id === request.id);

  useEffect(() => {
    if (!target) return;
    const bounds = objectBounds(target, width, height);
    if (target.kind === "marker") {
      map.flyTo(bounds.getCenter(), Math.max(map.getZoom(), 0), { duration: 0.6 });
    } else {
      map.flyToBounds(bounds, { padding: [80, 80], maxZoom: 1, duration: 0.6 });
    }
    // Nur auf neue Anfragen reagieren, nicht auf Datenänderungen am Ziel.
  }, [map, request?.nonce, target === undefined]);

  return null;
}

import L from "leaflet";
import { useEffect, useRef } from "react";
import type { MapObject } from "../data/types";
import type { ImageFrame } from "./coords";
import { objectBounds } from "./geometry";
import { insetPadding, type Insets } from "./MapCanvas";

export interface FocusRequest {
  id: string;
  /** Erhöhen, um erneut auf dasselbe Objekt zu fokussieren. */
  nonce: number;
}

interface Props {
  map: L.Map;
  frame: ImageFrame;
  objects: MapObject[];
  request: FocusRequest | null;
  /** Ränder überlagernder Leisten: Das Ziel landet im freien Bereich. */
  insets?: Insets;
}

/** Bewegt die Karte zu einem Objekt, sobald eine neue Fokus-Anfrage eintrifft. */
export function FocusController({ map, frame, objects, request, insets }: Props) {
  const target = request && objects.find((o) => o.id === request.id);
  const insetsRef = useRef(insets);
  insetsRef.current = insets;

  useEffect(() => {
    if (!target) return;
    const bounds = objectBounds(target, frame);
    // Ein Marker ist ein Punkt: flyToBounds nimmt dann maxZoom, also mindestens die aktuelle Stufe.
    const maxZoom = target.kind === "marker" ? Math.max(map.getZoom(), 0) : 1;
    map.flyToBounds(bounds, { ...insetPadding(insetsRef.current, 80), maxZoom, duration: 0.6 });
    // Nur auf neue Anfragen reagieren, nicht auf Datenänderungen am Ziel.
  }, [map, request?.nonce, target === undefined]);

  return null;
}

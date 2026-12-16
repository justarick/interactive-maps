import L from "leaflet";
import { useEffect } from "react";
import type { Point } from "../data/types";
import { toLatLng, type ImageFrame } from "./coords";
import { partyIcon } from "./markerIcon";

interface Props {
  map: L.Map;
  frame: ImageFrame;
  position: Point | undefined;
}

/** Position der Spielergruppe; beim Spielleiter und in der Spieleransicht gleich dargestellt. */
export function PartyMarker({ map, frame, position }: Props) {
  const x = position?.x;
  const y = position?.y;
  useEffect(() => {
    if (x === undefined || y === undefined) return;
    const marker = L.marker(toLatLng({ x, y }, frame), {
      icon: partyIcon(),
      interactive: false,
      keyboard: false,
      zIndexOffset: 3000,
    }).addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, frame, x, y]);
  return null;
}

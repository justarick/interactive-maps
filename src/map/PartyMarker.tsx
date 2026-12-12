import L from "leaflet";
import { useEffect } from "react";
import type { Point } from "../data/types";
import { toLatLng } from "./coords";
import { partyIcon } from "./markerIcon";

interface Props {
  map: L.Map;
  width: number;
  height: number;
  position: Point | undefined;
}

/** Position der Spielergruppe; beim Spielleiter und in der Spieler-Ansicht gleich dargestellt. */
export function PartyMarker({ map, width, height, position }: Props) {
  const x = position?.x;
  const y = position?.y;
  useEffect(() => {
    if (x === undefined || y === undefined) return;
    const marker = L.marker(toLatLng({ x, y }, width, height), {
      icon: partyIcon(),
      interactive: false,
      keyboard: false,
      zIndexOffset: 3000,
    }).addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, width, height, x, y]);
  return null;
}

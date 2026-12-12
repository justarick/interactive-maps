import L from "leaflet";
import type { Point } from "../data/types";

/**
 * Leaflet CRS.Simple: lat = Zeile von unten, lng = Spalte.
 * Wir bilden das Bild auf [0, height] × [0, width] ab und speichern normiert (0–1, oben links).
 */
export function imageBounds(width: number, height: number): L.LatLngBounds {
  return L.latLngBounds([0, 0], [height, width]);
}

export function toLatLng(p: Point, width: number, height: number): L.LatLng {
  return L.latLng((1 - p.y) * height, p.x * width);
}

export function fromLatLng(ll: L.LatLng, width: number, height: number): Point {
  return { x: ll.lng / width, y: 1 - ll.lat / height };
}

/** Sichtbarer Ausschnitt → normiertes Rechteck (für „Zeigen“). */
export function boundsToRect(bounds: L.LatLngBounds, width: number, height: number) {
  const nw = fromLatLng(bounds.getNorthWest(), width, height);
  const se = fromLatLng(bounds.getSouthEast(), width, height);
  return { x0: nw.x, y0: nw.y, x1: se.x, y1: se.y };
}

/** Normiertes Rechteck → Leaflet-Ausschnitt. */
export function rectToBounds(
  rect: { x0: number; y0: number; x1: number; y1: number },
  width: number,
  height: number,
): L.LatLngBounds {
  return L.latLngBounds(toLatLng({ x: rect.x0, y: rect.y0 }, width, height), toLatLng({ x: rect.x1, y: rect.y1 }, width, height));
}

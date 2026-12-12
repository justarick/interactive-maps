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

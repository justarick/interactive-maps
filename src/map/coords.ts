import L from "leaflet";
import type { Point, Rotation } from "../data/types";
import { rotatedSize, rotatePoint, unrotatePoint } from "../domain/rotation";

/**
 * Das Kartenbild, wie es angezeigt wird: Pixelmaße des Originals und die Drehung (ADR 0022).
 * Gespeicherte Positionen beziehen sich immer auf das ungedrehte Original.
 */
export interface ImageFrame {
  width: number;
  height: number;
  rotation: Rotation;
}

/**
 * Leaflet CRS.Simple: lat = Zeile von unten, lng = Spalte.
 * Wir bilden das angezeigte (gedrehte) Bild auf [0, Höhe] × [0, Breite] ab und speichern normiert
 * (0–1, oben links im Originalbild).
 */
export function imageBounds(frame: ImageFrame): L.LatLngBounds {
  const { width, height } = rotatedSize(frame.width, frame.height, frame.rotation);
  return L.latLngBounds([0, 0], [height, width]);
}

export function toLatLng(p: Point, frame: ImageFrame): L.LatLng {
  const { width, height } = rotatedSize(frame.width, frame.height, frame.rotation);
  const q = rotatePoint(p, frame.rotation);
  return L.latLng((1 - q.y) * height, q.x * width);
}

export function fromLatLng(ll: L.LatLng, frame: ImageFrame): Point {
  const { width, height } = rotatedSize(frame.width, frame.height, frame.rotation);
  return unrotatePoint({ x: ll.lng / width, y: 1 - ll.lat / height }, frame.rotation);
}

/**
 * Kreisradius: normiert auf die Breite des Originalbildes. Die Drehung ändert den Maßstab nicht,
 * in CRS.Simple ist der Radius daher immer in Pixeln des Originals.
 */
export const radiusToLeaflet = (radius: number, frame: ImageFrame) => radius * frame.width;
export const radiusFromLeaflet = (radius: number, frame: ImageFrame) => radius / frame.width;

/** Sichtbarer Ausschnitt → normiertes Rechteck im Originalbild (für „Zeigen“). */
export function boundsToRect(bounds: L.LatLngBounds, frame: ImageFrame) {
  const a = fromLatLng(bounds.getNorthWest(), frame);
  const b = fromLatLng(bounds.getSouthEast(), frame);
  return { x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y) };
}

/** Normiertes Rechteck → Leaflet-Ausschnitt. */
export function rectToBounds(
  rect: { x0: number; y0: number; x1: number; y1: number },
  frame: ImageFrame,
): L.LatLngBounds {
  return L.latLngBounds(toLatLng({ x: rect.x0, y: rect.y0 }, frame), toLatLng({ x: rect.x1, y: rect.y1 }, frame));
}

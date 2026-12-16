import L from "leaflet";
import type { MapObject, Point, RegionShape } from "../data/types";
import { fromLatLng, radiusFromLeaflet, radiusToLeaflet, toLatLng, type ImageFrame } from "./coords";

const GEOMAN_NAMES = { polygon: "Polygon", circle: "Circle" } as const;

/** Leaflet-Layer für eine Regions-Geometrie (Bildkoordinaten → LatLng). */
export function shapeToLayer(
  shape: RegionShape,
  frame: ImageFrame,
  style: L.PathOptions,
): L.Path {
  const ll = (p: Point) => toLatLng(p, frame);
  switch (shape.type) {
    case "polygon":
      return L.polygon(shape.points.map(ll), style);
    case "circle":
      return L.circle(ll(shape.center), { ...style, radius: radiusToLeaflet(shape.radius, frame) });
  }
}

/** Von Geoman gezeichneten Layer in eine normierte Regions-Geometrie umwandeln. Rechtecke werden Polygone. */
export function layerToShape(
  geomanShape: string,
  layer: L.Layer,
  frame: ImageFrame,
): RegionShape | null {
  const pt = (ll: L.LatLng) => fromLatLng(ll, frame);
  if (geomanShape === "Circle" && layer instanceof L.Circle) {
    return { type: "circle", center: pt(layer.getLatLng()), radius: radiusFromLeaflet(layer.getRadius(), frame) };
  }
  if ((geomanShape === "Polygon" || geomanShape === "Rectangle") && layer instanceof L.Polygon) {
    const ring = (layer.getLatLngs() as L.LatLng[][])[0] ?? [];
    if (ring.length < 3) return null;
    return { type: "polygon", points: ring.map(pt) };
  }
  return null;
}

/** Wie layerToShape, aber für einen bearbeiteten Layer mit bekanntem Typ. */
export function editedLayerToShape(
  type: RegionShape["type"],
  layer: L.Layer,
  frame: ImageFrame,
): RegionShape | null {
  return layerToShape(GEOMAN_NAMES[type], layer, frame);
}

/** Begrenzungsrahmen eines Objekts (ohne dass es auf der Karte liegen muss). */
export function objectBounds(obj: MapObject, frame: ImageFrame): L.LatLngBounds {
  if (obj.kind === "marker") {
    const ll = toLatLng(obj.position, frame);
    return L.latLngBounds(ll, ll);
  }
  const { shape } = obj;
  if (shape.type === "circle") {
    const c = toLatLng(shape.center, frame);
    const r = radiusToLeaflet(shape.radius, frame); // CRS.Simple: Radius in Bildpixeln
    return L.latLngBounds([c.lat - r, c.lng - r], [c.lat + r, c.lng + r]);
  }
  return L.latLngBounds(shape.points.map((p) => toLatLng(p, frame)));
}

/** Abstand auf dem Bildschirm, ab dem ein Punkt an Ecken und Kanten einrastet (Issue #12). */
export const SNAP_DISTANCE = 10;

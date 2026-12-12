import L from "leaflet";
import type { AreaShape, MapObject, Point } from "../data/types";
import { fromLatLng, toLatLng } from "./coords";

const GEOMAN_NAMES = { polygon: "Polygon", rectangle: "Rectangle", circle: "Circle" } as const;

/** Leaflet-Layer für eine Area-Geometrie (Bildkoordinaten → LatLng). */
export function shapeToLayer(
  shape: AreaShape,
  width: number,
  height: number,
  style: L.PathOptions,
): L.Path {
  const ll = (p: Point) => toLatLng(p, width, height);
  switch (shape.type) {
    case "polygon":
      return L.polygon(shape.points.map(ll), style);
    case "rectangle":
      return L.rectangle(L.latLngBounds(shape.points.map(ll)), style);
    case "circle":
      return L.circle(ll(shape.center), { ...style, radius: shape.radius * width });
  }
}

/** Von Geoman gezeichneten Layer in eine normierte Area-Geometrie umwandeln. */
export function layerToShape(
  geomanShape: string,
  layer: L.Layer,
  width: number,
  height: number,
): AreaShape | null {
  const pt = (ll: L.LatLng) => fromLatLng(ll, width, height);
  if (geomanShape === "Circle" && layer instanceof L.Circle) {
    return { type: "circle", center: pt(layer.getLatLng()), radius: layer.getRadius() / width };
  }
  if ((geomanShape === "Polygon" || geomanShape === "Rectangle") && layer instanceof L.Polygon) {
    const ring = (layer.getLatLngs() as L.LatLng[][])[0] ?? [];
    if (ring.length < 3) return null;
    return {
      type: geomanShape === "Rectangle" ? "rectangle" : "polygon",
      points: ring.map(pt),
    };
  }
  return null;
}

/** Wie layerToShape, aber für einen bearbeiteten Layer mit bekanntem Typ. */
export function editedLayerToShape(
  type: AreaShape["type"],
  layer: L.Layer,
  width: number,
  height: number,
): AreaShape | null {
  return layerToShape(GEOMAN_NAMES[type], layer, width, height);
}

/** Begrenzungsrahmen eines Objekts (ohne dass es auf der Karte liegen muss). */
export function objectBounds(obj: MapObject, width: number, height: number): L.LatLngBounds {
  if (obj.kind === "marker") {
    const ll = toLatLng(obj.position, width, height);
    return L.latLngBounds(ll, ll);
  }
  const { shape } = obj;
  if (shape.type === "circle") {
    const c = toLatLng(shape.center, width, height);
    const r = shape.radius * width; // CRS.Simple: Radius in Bildpixeln
    return L.latLngBounds([c.lat - r, c.lng - r], [c.lat + r, c.lng + r]);
  }
  return L.latLngBounds(shape.points.map((p) => toLatLng(p, width, height)));
}

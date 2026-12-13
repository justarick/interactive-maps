import type { MapObject, Point, RegionShape } from "../data/types";

/**
 * Gemeinsame Grenzen von Regionen (Issue #12, ADR 0019): Ecken zweier Polygone derselben Ebene sind
 * gemeinsam, wenn ihre Koordinaten exakt gleich sind. Hier steht, wie eine Änderung an der
 * bearbeiteten Region auf die Nachbarn wirkt.
 */

export type Ring = Point[];

/** Ein anderes Polygon derselben Ebene, mit seinem aktuellen (ggf. schon bearbeiteten) Umriss. */
export interface Neighbor {
  id: string;
  points: Ring;
  /** Sichtbar (Auge offen): nur dann entstehen neue Verbindungen. */
  visible: boolean;
}

export interface EditResult {
  points: Ring;
  /** Nur Nachbarn, deren Umriss sich ändert. */
  neighbors: Record<string, Ring>;
}

/** Punkte gelten als derselbe, wenn sie nur durch Rundung beim Umrechnen abweichen. */
const SAME_EPS = 1e-9;
/** Ein eingerasteter Punkt liegt so genau auf einer Kante (Geoman rechnet ohne Rundung). */
const EDGE_EPS = 1e-7;

export const samePoint = (a: Point, b: Point) => a.x === b.x && a.y === b.y;

const near = (a: Point, b: Point, eps: number) => Math.abs(a.x - b.x) <= eps && Math.abs(a.y - b.y) <= eps;

/** Ersetzt Punkte, die praktisch auf einem bekannten Punkt liegen, durch genau diesen. */
export function canonicalize(points: Ring, known: Point[]): Ring {
  return points.map((pt) => known.find((k) => near(pt, k, SAME_EPS)) ?? pt);
}

export type RingChange =
  | { type: "move"; index: number; from: Point; to: Point }
  | { type: "insert"; point: Point; prev: Point; next: Point }
  | { type: "remove"; point: Point }
  | { type: "none" }
  | { type: "other" };

/** Was hat sich zwischen zwei Ständen eines Umrisses geändert? Erwartet exakte Koordinaten. */
export function diffRing(before: Ring, after: Ring): RingChange {
  const n = before.length;
  if (after.length === n) {
    const changed = before.flatMap((pt, i) => (samePoint(pt, after[i]) ? [] : [i]));
    if (changed.length === 0) return { type: "none" };
    if (changed.length > 1) return { type: "other" };
    const i = changed[0];
    return { type: "move", index: i, from: before[i], to: after[i] };
  }
  if (after.length === n + 1) {
    let i = 0;
    while (i < n && samePoint(before[i], after[i])) i++;
    const rest = after.slice(i + 1);
    if (!rest.every((pt, k) => samePoint(pt, before[i + k]))) return { type: "other" };
    return { type: "insert", point: after[i], prev: before[(i - 1 + n) % n], next: before[i % n] };
  }
  if (after.length === n - 1) {
    let i = 0;
    while (i < n - 1 && samePoint(before[i], after[i])) i++;
    const rest = before.slice(i + 1);
    if (!rest.every((pt, k) => samePoint(pt, after[i + k]))) return { type: "other" };
    return { type: "remove", point: before[i] };
  }
  return { type: "other" };
}

/** Liegt p auf der Kante a–b, aber nicht auf ihren Enden? */
function onEdge(pt: Point, a: Point, b: Point): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0 || near(pt, a, SAME_EPS) || near(pt, b, SAME_EPS)) return false;
  const t = ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / len2;
  if (t <= 0 || t >= 1) return false;
  return Math.hypot(a.x + t * dx - pt.x, a.y + t * dy - pt.y) <= EDGE_EPS;
}

/** Fügt p als Ecke ein, wenn es auf einer Kante des Umrisses liegt und noch keine Ecke ist. */
export function insertOnEdge(ring: Ring, pt: Point): Ring | null {
  if (ring.some((q) => samePoint(q, pt))) return null;
  for (let i = 0; i < ring.length; i++) {
    if (onEdge(pt, ring[i], ring[(i + 1) % ring.length])) {
      return [...ring.slice(0, i + 1), pt, ...ring.slice(i + 1)];
    }
  }
  return null;
}

/** Ersetzt jede Ecke `from` durch `to`. Null, wenn der Umriss `from` nicht hat. */
export function replaceVertex(ring: Ring, from: Point, to: Point): Ring | null {
  if (!ring.some((q) => samePoint(q, from))) return null;
  return ring.map((q) => (samePoint(q, from) ? to : q));
}

/** Weniger als drei Ecken: keine Fläche mehr, die Region wird beim Speichern gelöscht. */
export const isDegenerate = (ring: Ring) => ring.length < 3;

/** Fügt p zwischen a und b ein, wenn beide im Umriss nebeneinanderliegen. */
function insertBetween(ring: Ring, a: Point, b: Point, pt: Point): Ring | null {
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if ((samePoint(ring[i], a) && samePoint(ring[j], b)) || (samePoint(ring[i], b) && samePoint(ring[j], a))) {
      return [...ring.slice(0, i + 1), pt, ...ring.slice(i + 1)];
    }
  }
  return null;
}

const vertices = (neighbors: Neighbor[]) => neighbors.flatMap((n) => n.points);

/** Neue Verbindungen: Ecke auf einer Kante eines sichtbaren Nachbarn wird dort zur Ecke. */
function linkPoint(pt: Point, rings: Map<string, Ring>, neighbors: Neighbor[]) {
  for (const n of neighbors) {
    if (!n.visible) continue;
    const inserted = insertOnEdge(rings.get(n.id)!, pt);
    if (inserted) rings.set(n.id, inserted);
  }
}

function changedRings(rings: Map<string, Ring>, neighbors: Neighbor[]): Record<string, Ring> {
  const out: Record<string, Ring> = {};
  for (const n of neighbors) {
    const ring = rings.get(n.id)!;
    if (ring !== n.points) out[n.id] = ring;
  }
  return out;
}

/**
 * Übernimmt eine Änderung am Umriss der bearbeiteten Region (`before` → `rawAfter`, frisch aus
 * Leaflet umgerechnet) in die Nachbarn derselben Ebene.
 *
 * - Verschobene gemeinsame Ecke: wandert in allen Nachbarn mit, auch in ausgeblendeten.
 * - Neuer Punkt auf einer gemeinsamen Kante: wird auch beim Nachbarn eingefügt.
 * - Gelöschte gemeinsame Ecke: verschwindet auch in allen Nachbarn. Wer dabei unter drei Ecken
 *   fällt, wird beim Speichern gelöscht (`isDegenerate`).
 * - Ein Punkt, der auf einer Ecke oder Kante eines sichtbaren Nachbarn einrastet, wird gemeinsam.
 * - Einrasten aus: Nachbarn bleiben unverändert, eine gezogene oder gelöschte gemeinsame Ecke löst sich.
 */
export function applyRingEdit(before: Ring, rawAfter: Ring, neighbors: Neighbor[], snapping: boolean): EditResult {
  // Unveränderte Ecken bleiben exakt, damit bestehende Verbindungen nicht durch Rundung reißen.
  let after = canonicalize(rawAfter, before);
  if (!snapping) return { points: after, neighbors: {} };
  after = canonicalize(after, vertices(neighbors.filter((n) => n.visible)));

  const rings = new Map(neighbors.map((n) => [n.id, n.points]));
  const change = diffRing(before, after);
  let touched: Point | null = null;
  if (change.type === "move") {
    touched = change.to;
    for (const n of neighbors) {
      const moved = replaceVertex(rings.get(n.id)!, change.from, change.to);
      if (moved) rings.set(n.id, moved);
    }
  } else if (change.type === "insert") {
    touched = change.point;
    for (const n of neighbors) {
      const inserted = insertBetween(rings.get(n.id)!, change.prev, change.next, change.point);
      if (inserted) rings.set(n.id, inserted);
    }
  } else if (change.type === "remove") {
    for (const n of neighbors) {
      const ring = rings.get(n.id)!;
      if (ring.some((q) => samePoint(q, change.point))) rings.set(n.id, ring.filter((q) => !samePoint(q, change.point)));
    }
  }
  if (touched) linkPoint(touched, rings, neighbors);
  return { points: after, neighbors: changedRings(rings, neighbors) };
}

/** Verbindet einen frisch gezeichneten Umriss mit den sichtbaren Nachbarn seiner Ebene. */
export function linkNewRing(points: Ring, neighbors: Neighbor[]): EditResult {
  const visible = neighbors.filter((n) => n.visible);
  const linked = canonicalize(points, vertices(visible));
  const rings = new Map(neighbors.map((n) => [n.id, n.points]));
  for (const pt of linked) linkPoint(pt, rings, neighbors);
  return { points: linked, neighbors: changedRings(rings, neighbors) };
}

/** Welche Ecken des Umrisses hat auch ein Nachbar? (für die Darstellung) */
export function sharedVertices(points: Ring, neighbors: Neighbor[]): boolean[] {
  return points.map((pt) => neighbors.some((n) => n.points.some((q) => samePoint(q, pt))));
}

/** Nachbarn, die die Ecke `pt` haben. */
export function neighborsWithVertex(pt: Point, neighbors: Neighbor[]): Neighbor[] {
  return neighbors.filter((n) => n.points.some((q) => samePoint(q, pt)));
}

/**
 * Rechteck → Polygon mit den vier Ecken seines Rahmens, in der Reihenfolge, in der Leaflet ein
 * Rechteck zeichnet (unten links, oben links, oben rechts, unten rechts). Für Migration und Import.
 */
export function rectangleToPolygon(points: Point[]): Ring {
  const xs = points.map((q) => q.x);
  const ys = points.map((q) => q.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return [
    { x: x0, y: y1 },
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
  ];
}

/** Form aus älteren Daten (Datenbank vor Schema 6, Export von 1.0): Rechtecke werden Polygone. */
export function legacyShape(shape: unknown): RegionShape {
  const s = shape as { type?: string; points?: Point[] };
  if (s?.type === "rectangle" && Array.isArray(s.points)) return { type: "polygon", points: rectangleToPolygon(s.points) };
  return shape as RegionShape;
}

/**
 * Polygone einer Ebene als Nachbarn, ohne das Objekt `excludeId`. Kreise und Marker teilen keine
 * Ecken. `isVisible` entscheidet, ob neue Verbindungen entstehen dürfen.
 */
export function regionNeighbors(
  objects: MapObject[],
  layerId: string,
  excludeId: string | null,
  isVisible: (obj: MapObject) => boolean,
): Neighbor[] {
  return objects.flatMap((o) =>
    o.kind === "region" && o.shape.type === "polygon" && o.layerId === layerId && o.id !== excludeId
      ? [{ id: o.id, points: o.shape.points, visible: isVisible(o) }]
      : [],
  );
}

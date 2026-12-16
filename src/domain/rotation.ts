import type { Point, Rotation } from "../data/types";

/**
 * Drehung einer Karte in 90°-Schritten im Uhrzeigersinn (Issue #20, ADR 0022). Gespeichert wird
 * nur der Winkel; Bild und Positionen bleiben unverändert. Gedreht wird erst beim Anzeigen.
 */

export const ROTATIONS: readonly Rotation[] = [0, 90, 180, 270];

export type TurnDirection = "left" | "right";

/** Nächste Drehung: rechts = im Uhrzeigersinn, links = gegen den Uhrzeigersinn. */
export function turn(rotation: Rotation, direction: TurnDirection): Rotation {
  return (((rotation + (direction === "right" ? 90 : 270)) % 360) as Rotation);
}

/** Gespeicherter oder importierter Wert → gültige Drehung; Fehlendes und Unbekanntes ergibt 0°. */
export function normalizeRotation(value: unknown): Rotation {
  return ROTATIONS.includes(value as Rotation) ? (value as Rotation) : 0;
}

/** Liegt das Bild gedreht quer zu seiner ursprünglichen Ausrichtung? */
export const isQuarterTurn = (rotation: Rotation) => rotation === 90 || rotation === 270;

/** Maße des angezeigten, gedrehten Bildes. */
export function rotatedSize(width: number, height: number, rotation: Rotation): { width: number; height: number } {
  return isQuarterTurn(rotation) ? { width: height, height: width } : { width, height };
}

/** Normierter Punkt im Originalbild → normierter Punkt im angezeigten, gedrehten Bild. */
export function rotatePoint(p: Point, rotation: Rotation): Point {
  switch (rotation) {
    case 0:
      return { x: p.x, y: p.y };
    case 90:
      return { x: 1 - p.y, y: p.x };
    case 180:
      return { x: 1 - p.x, y: 1 - p.y };
    case 270:
      return { x: p.y, y: 1 - p.x };
  }
}

/** Umkehrung von rotatePoint: Punkt im angezeigten Bild → Punkt im Originalbild. */
export function unrotatePoint(q: Point, rotation: Rotation): Point {
  return rotatePoint(q, ((360 - rotation) % 360) as Rotation);
}

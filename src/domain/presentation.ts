import type { Layer, MapObject } from "../data/types";

/**
 * Präsentation am Tisch (Backlog 0003, ADR 0013): Regeln und Nachrichten zwischen dem Fenster des
 * Spielleiters und der Spieleransicht.
 */

/** Sichtbar für Spieler, wenn Ebene UND Objekt freigegeben sind – unabhängig von den Augen. */
export function isVisibleToPlayers(obj: MapObject, layersById: Map<string, Layer>): boolean {
  return obj.playerVisible && !!layersById.get(obj.layerId)?.playerVisible;
}

/** Kartenausschnitt, normiert wie alle Positionen (0–1, Ursprung oben links). */
export interface NormRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Was die Spieleransicht gerade zeigt. */
export type PlayerState = { mode: "dark" } | { mode: "map"; mapId: string };

export type PresentationMessage =
  /** Spielleiter → Spieler: diese Karte mit diesem Ausschnitt zeigen */
  | { type: "show"; mapId: string; rect: NormRect }
  /** Spielleiter → Spieler: dunklen Bildschirm zeigen */
  | { type: "darken" }
  /**
   * Spielleiter → Spieler: „Freigeben“, das zuletzt Gezeigte wieder zeigen. Wurde noch nichts
   * gezeigt, gilt `fallback` (aktuelle Karte und Ausschnitt des Spielleiters).
   */
  | { type: "reveal"; fallback: { mapId: string; rect: NormRect } }
  /** Spielleiter → Spieler: Zustand melden */
  | { type: "ping" }
  /** Spieler → Spielleiter: die Spieler haben selbst geschwenkt oder gezoomt */
  | { type: "moved" }
  /** Spieler → Spielleiter: aktueller Zustand; null = Fenster wird geschlossen */
  | { type: "status"; state: PlayerState | null };

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function parseRect(v: unknown): NormRect | null {
  if (!isObject(v)) return null;
  const { x0, y0, x1, y1 } = v;
  return isNumber(x0) && isNumber(y0) && isNumber(x1) && isNumber(y1) ? { x0, y0, x1, y1 } : null;
}

function parseState(v: unknown): PlayerState | null | undefined {
  if (v === null) return null;
  if (!isObject(v)) return undefined;
  if (v.mode === "dark") return { mode: "dark" };
  if (v.mode === "map" && typeof v.mapId === "string") return { mode: "map", mapId: v.mapId };
  return undefined;
}

/** Prüft eine empfangene Nachricht; Unbekanntes und Unvollständiges ergibt null. */
export function parseMessage(data: unknown): PresentationMessage | null {
  if (!isObject(data)) return null;
  switch (data.type) {
    case "show": {
      const rect = parseRect(data.rect);
      return typeof data.mapId === "string" && rect ? { type: "show", mapId: data.mapId, rect } : null;
    }
    case "darken":
      return { type: "darken" };
    case "reveal": {
      const fb = isObject(data.fallback) ? data.fallback : null;
      const rect = fb && parseRect(fb.rect);
      return fb && typeof fb.mapId === "string" && rect
        ? { type: "reveal", fallback: { mapId: fb.mapId, rect } }
        : null;
    }
    case "ping":
      return { type: "ping" };
    case "moved":
      return { type: "moved" };
    case "status": {
      const state = parseState(data.state);
      return state === undefined ? null : { type: "status", state };
    }
    default:
      return null;
  }
}

/** Statuszeile in der Präsentationsleiste. */
export function statusText(state: PlayerState | null, mapName: (id: string) => string | undefined): string {
  if (!state) return "Keine Spieleransicht offen";
  if (state.mode === "dark") return "Spieler sehen: dunkel";
  return `Spieler sehen: ${mapName(state.mapId) ?? "unbekannte Karte"}`;
}

/** Wie viel einer Karte für Spieler freigegeben ist (Ebenen und Objekte zusammen). */
export function playerVisibilitySummary(layers: Layer[], objects: MapObject[]): "all" | "none" | "some" {
  const flags = [...layers, ...objects].map((x) => x.playerVisible);
  if (flags.every(Boolean)) return "all";
  if (!flags.some(Boolean)) return "none";
  return "some";
}

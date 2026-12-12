import type { Layer, MapObject } from "../data/types";

/** Sichtbar, wenn das eigene Auge an ist UND seine Ebene sichtbar ist (ADR 0011). */
export function isObjectVisible(obj: MapObject, layersById: Map<string, Layer>): boolean {
  return obj.visible && !!layersById.get(obj.layerId)?.visible;
}

export function sortLayers(layers: Layer[]): Layer[] {
  return [...layers].sort((a, b) => a.order - b.order);
}

/** Aktive Ebene nach Löschen o. Ä.: die bisherige, falls noch vorhanden, sonst die oberste. */
export function resolveActiveLayerId(layers: Layer[], preferred?: string): string | undefined {
  if (preferred && layers.some((l) => l.id === preferred)) return preferred;
  return sortLayers(layers)[0]?.id;
}

/**
 * Für die Migration von Objekten auf mehreren Ebenen: die oberste der angegebenen Ebenen,
 * die es noch gibt; sonst die erste angegebene.
 */
export function topmostLayerId(layerIds: string[], layers: Layer[]): string | undefined {
  const top = sortLayers(layers).find((l) => layerIds.includes(l.id));
  return top?.id ?? layerIds[0];
}

export type LayerDeletion =
  | { mode: "deleteContents" }
  | { mode: "moveTo"; targetLayerId: string };

export interface LayerDeletionPlan {
  /** Objekte, die gelöscht werden. */
  deleted: MapObject[];
  /** Objekte, die auf die Ziel-Ebene wandern (neuer Zustand). */
  updated: MapObject[];
}

/**
 * Berechnet, was beim Löschen einer Ebene mit ihren Objekten passiert:
 * - deleteContents: alle Objekte der Ebene werden gelöscht.
 * - moveTo: alle Objekte der Ebene wandern auf das Ziel.
 */
export function planLayerDeletion(layerId: string, objects: MapObject[], how: LayerDeletion): LayerDeletionPlan {
  const affected = objects.filter((o) => o.layerId === layerId);
  return how.mode === "deleteContents"
    ? { deleted: affected, updated: [] }
    : { deleted: [], updated: affected.map((o) => ({ ...o, layerId: how.targetLayerId })) };
}

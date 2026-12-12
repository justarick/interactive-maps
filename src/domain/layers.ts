import type { Layer, MapObject } from "../data/types";

/** Sichtbar, wenn das eigene Auge an ist UND mindestens eine seiner Ebenen sichtbar ist. */
export function isObjectVisible(obj: MapObject, layersById: Map<string, Layer>): boolean {
  if (!obj.visible) return false;
  return obj.layerIds.some((id) => layersById.get(id)?.visible);
}

export function sortLayers(layers: Layer[]): Layer[] {
  return [...layers].sort((a, b) => a.order - b.order);
}

/** Aktive Ebene nach Löschen o. Ä.: die bisherige, falls noch vorhanden, sonst die oberste. */
export function resolveActiveLayerId(layers: Layer[], preferred?: string): string | undefined {
  if (preferred && layers.some((l) => l.id === preferred)) return preferred;
  return sortLayers(layers)[0]?.id;
}

export type LayerDeletion =
  | { mode: "deleteContents" }
  | { mode: "moveTo"; targetLayerId: string };

export interface LayerDeletionPlan {
  /** Objekte, die komplett gelöscht werden. */
  deleted: MapObject[];
  /** Objekte mit geänderter Ebenen-Zuordnung (neuer Zustand). */
  updated: MapObject[];
}

/**
 * Berechnet, was beim Löschen einer Ebene mit den Objekten passiert.
 * - deleteContents: Objekte nur auf dieser Ebene werden gelöscht, andere verlieren die Zuordnung.
 * - moveTo: die Ebene wird durch das Ziel ersetzt (ohne Duplikate).
 */
export function planLayerDeletion(
  layerId: string,
  objects: MapObject[],
  how: LayerDeletion,
): LayerDeletionPlan {
  const deleted: MapObject[] = [];
  const updated: MapObject[] = [];
  for (const obj of objects) {
    if (!obj.layerIds.includes(layerId)) continue;
    const remaining = obj.layerIds.filter((id) => id !== layerId);
    if (how.mode === "deleteContents") {
      if (remaining.length === 0) deleted.push(obj);
      else updated.push({ ...obj, layerIds: remaining });
    } else {
      const layerIds = remaining.includes(how.targetLayerId)
        ? remaining
        : [...remaining, how.targetLayerId];
      updated.push({ ...obj, layerIds });
    }
  }
  return { deleted, updated };
}

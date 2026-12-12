import { db, newId } from "./db";
import { recordChange } from "./exportState";
import type { Layer } from "./types";
import { planLayerDeletion, resolveActiveLayerId, type LayerDeletion } from "../domain/layers";
import { suggestNumberedName } from "../domain/naming";

/** Hängt eine neue Ebene „Ebene n“ unten an. */
export async function addLayer(mapId: string): Promise<Layer> {
  const layers = await db.layers.where({ mapId }).sortBy("order");
  const layer: Layer = {
    id: newId(),
    mapId,
    name: suggestNumberedName("Ebene", layers.map((l) => l.name)),
    order: (layers.at(-1)?.order ?? -1) + 1,
    visible: true,
    playerVisible: false,
  };
  await db.layers.add(layer);
  await recordChange("content");
  return layer;
}

export async function renameLayer(id: string, name: string): Promise<void> {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Eine Ebene braucht einen Namen.");
  await db.layers.update(id, { name: trimmed });
  await recordChange("content");
}

export async function setLayerVisible(id: string, visible: boolean): Promise<void> {
  await db.layers.update(id, { visible });
  await recordChange("visibility");
}

/** Wählt die Ebene, auf der neue Objekte vorausgewählt werden. */
export async function setActiveLayer(mapId: string, layerId: string): Promise<void> {
  await db.maps.update(mapId, { activeLayerId: layerId });
  await recordChange("activeLayer");
}

/** Speichert eine neue Reihenfolge (Index = order). */
export async function reorderLayers(orderedIds: string[]): Promise<void> {
  await db.transaction("rw", db.layers, async () => {
    await Promise.all(orderedIds.map((id, order) => db.layers.update(id, { order })));
  });
  await recordChange("layerOrder");
}

/**
 * Löscht eine Ebene samt Folgen für ihre Objekte (siehe planLayerDeletion).
 * Die letzte Ebene einer Karte kann nicht gelöscht werden.
 */
export async function deleteLayer(layer: Layer, how: LayerDeletion): Promise<void> {
  await db.transaction("rw", [db.layers, db.objects, db.maps], async () => {
    const layers = await db.layers.where({ mapId: layer.mapId }).toArray();
    if (layers.length <= 1) throw new Error("Die letzte Ebene kann nicht gelöscht werden.");
    if (how.mode === "moveTo" && !layers.some((l) => l.id === how.targetLayerId && l.id !== layer.id)) {
      throw new Error("Die Ziel-Ebene existiert nicht.");
    }
    const objects = await db.objects.where({ mapId: layer.mapId }).toArray();
    const plan = planLayerDeletion(layer.id, objects, how);
    const now = Date.now();

    await db.objects.bulkDelete(plan.deleted.map((o) => o.id));
    await db.objects.bulkPut(plan.updated.map((o) => ({ ...o, updatedAt: now })));
    await db.layers.delete(layer.id);

    const map = await db.maps.get(layer.mapId);
    if (map) {
      const remaining = layers.filter((l) => l.id !== layer.id);
      await db.maps.update(map.id, {
        activeLayerId: resolveActiveLayerId(remaining, map.activeLayerId),
        updatedAt: now,
      });
    }
  });
  await recordChange("content");
}

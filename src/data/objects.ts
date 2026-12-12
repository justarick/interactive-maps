import { db, newId } from "./db";
import { recordChange } from "./exportState";
import {
  DEFAULT_COLOR,
  DEFAULT_FILL_OPACITY,
  DEFAULT_ICON,
  type AreaShape,
  type MapObject,
  type Point,
} from "./types";

/** Frisch gezeichnete Geometrie, die noch auf Name + Ebenen wartet. */
export type Draft =
  | { kind: "marker"; position: Point }
  | { kind: "area"; shape: AreaShape };

export const DEFAULT_NAMES = { marker: "Marker", area: "Area" } as const;

export async function createObject(
  mapId: string,
  draft: Draft,
  name: string,
  layerId: string,
): Promise<MapObject> {
  if (!layerId) throw new Error("Ein Objekt braucht eine Ebene.");
  const now = Date.now();
  const base = {
    id: newId(),
    mapId,
    name: name.trim(),
    layerId,
    color: DEFAULT_COLOR,
    visible: true,
    playerVisible: false,
    description: "",
    showLabel: false,
    createdAt: now,
    updatedAt: now,
  };
  const obj: MapObject =
    draft.kind === "marker"
      ? { ...base, kind: "marker", position: draft.position, icon: DEFAULT_ICON }
      : {
          ...base,
          kind: "area",
          shape: draft.shape,
          fillOpacity: DEFAULT_FILL_OPACITY,
        };

  await db.transaction("rw", [db.objects, db.maps], async () => {
    await db.objects.add(obj);
    await db.maps.update(mapId, { updatedAt: now });
  });
  await recordChange("content");
  return obj;
}

/**
 * Speichert den bearbeiteten Zustand eines Objekts. Die Sichtbarkeit (Auge und „für Spieler“) wird
 * bewusst nicht übernommen, da sie unabhängig vom Bearbeiten umgeschaltet werden kann.
 */
export async function saveObject(obj: MapObject): Promise<void> {
  if (!obj.layerId) throw new Error("Ein Objekt braucht eine Ebene.");
  if (!obj.name.trim()) throw new Error("Ein Objekt braucht einen Namen.");
  const now = Date.now();
  const { visible: _visible, playerVisible: _playerVisible, ...fields } = obj;
  await db.transaction("rw", [db.objects, db.maps], async () => {
    await db.objects.update(obj.id, { ...fields, name: obj.name.trim(), updatedAt: now });
    await db.maps.update(obj.mapId, { updatedAt: now });
  });
  await recordChange("content");
}

export async function setObjectVisible(id: string, visible: boolean): Promise<void> {
  await db.objects.update(id, { visible });
  await recordChange("visibility");
}

/**
 * Legt ein Objekt auf eine andere Ebene derselben Karte (Drag & Drop in der Seitenleiste).
 * Wirkt sofort, ohne Bearbeiten-Modus, und zählt als Änderung (ADR 0011).
 */
export async function moveObjectToLayer(id: string, layerId: string): Promise<void> {
  const now = Date.now();
  await db.transaction("rw", [db.objects, db.layers, db.maps], async () => {
    const obj = await db.objects.get(id);
    if (!obj) throw new Error("Das Objekt gibt es nicht mehr.");
    const layer = await db.layers.get(layerId);
    if (!layer || layer.mapId !== obj.mapId) throw new Error("Die Ziel-Ebene gehört nicht zu dieser Karte.");
    if (obj.layerId === layerId) return;
    await db.objects.update(id, { layerId, updatedAt: now });
    await db.maps.update(obj.mapId, { updatedAt: now });
  });
  await recordChange("content");
}

export async function deleteObject(obj: MapObject): Promise<void> {
  await db.transaction("rw", [db.objects, db.maps], async () => {
    await db.objects.delete(obj.id);
    await db.maps.update(obj.mapId, { updatedAt: Date.now() });
  });
  await recordChange("content");
}

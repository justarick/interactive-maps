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
  layerIds: string[],
): Promise<MapObject> {
  if (layerIds.length === 0) throw new Error("Ein Objekt braucht mindestens eine Ebene.");
  const now = Date.now();
  const base = {
    id: newId(),
    mapId,
    name: name.trim(),
    layerIds,
    color: DEFAULT_COLOR,
    visible: true,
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
 * Speichert den bearbeiteten Zustand eines Objekts. Die Sichtbarkeit (Auge) wird bewusst nicht
 * übernommen, da sie unabhängig vom Bearbeiten in der Seitenleiste umgeschaltet werden kann.
 */
export async function saveObject(obj: MapObject): Promise<void> {
  if (obj.layerIds.length === 0) throw new Error("Ein Objekt braucht mindestens eine Ebene.");
  if (!obj.name.trim()) throw new Error("Ein Objekt braucht einen Namen.");
  const now = Date.now();
  const { visible: _ignored, ...fields } = obj;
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

export async function deleteObject(obj: MapObject): Promise<void> {
  await db.transaction("rw", [db.objects, db.maps], async () => {
    await db.objects.delete(obj.id);
    await db.maps.update(obj.mapId, { updatedAt: Date.now() });
  });
  await recordChange("content");
}

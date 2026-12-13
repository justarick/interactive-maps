import { db, newId } from "./db";
import { recordChange } from "./exportState";
import { isDegenerate } from "../domain/sharedBorders";
import {
  DEFAULT_COLOR,
  DEFAULT_FILL_OPACITY,
  DEFAULT_ICON,
  type MapObject,
  type Point,
  type RegionShape,
} from "./types";

/** Frisch gezeichnete Geometrie, die noch auf Name + Ebenen wartet. */
export type Draft =
  | { kind: "marker"; position: Point }
  | { kind: "region"; shape: RegionShape };

export const DEFAULT_NAMES = { marker: "Marker", region: "Region" } as const;

/**
 * Neue Umrisse von Nachbar-Regionen, deren gemeinsame Grenzen mitgeändert wurden (Issue #12).
 * Weniger als drei Ecken heißt: Die Region wird gelöscht.
 */
export type NeighborShapes = Record<string, Point[]>;

/** Schreibt die Umrisse der Nachbarn; nur innerhalb einer Transaktion aufrufen. */
async function writeNeighbors(neighbors: NeighborShapes, now: number) {
  for (const [id, points] of Object.entries(neighbors)) {
    if (isDegenerate(points)) {
      await db.objects.delete(id);
      continue;
    }
    await db.objects
      .where("id")
      .equals(id)
      .modify((obj) => {
        if (obj.kind !== "region") return;
        obj.shape = { type: "polygon", points };
        obj.updatedAt = now;
      });
  }
}

export async function createObject(
  mapId: string,
  draft: Draft,
  name: string,
  layerId: string,
  neighbors: NeighborShapes = {},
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
          kind: "region",
          shape: draft.shape,
          fillOpacity: DEFAULT_FILL_OPACITY,
        };

  await db.transaction("rw", [db.objects, db.maps], async () => {
    await db.objects.add(obj);
    await writeNeighbors(neighbors, now);
    await db.maps.update(mapId, { updatedAt: now });
  });
  await recordChange("content");
  return obj;
}

/**
 * Speichert den bearbeiteten Zustand eines Objekts. Die Sichtbarkeit (Auge und „für Spieler“) wird
 * bewusst nicht übernommen, da sie unabhängig vom Bearbeiten umgeschaltet werden kann.
 * Mitgeänderte Nachbarn (gemeinsame Grenzen) werden im selben Schritt gespeichert.
 */
export async function saveObject(obj: MapObject, neighbors: NeighborShapes = {}): Promise<void> {
  if (!obj.layerId) throw new Error("Ein Objekt braucht eine Ebene.");
  if (!obj.name.trim()) throw new Error("Ein Objekt braucht einen Namen.");
  const now = Date.now();
  const { visible: _visible, playerVisible: _playerVisible, ...fields } = obj;
  await db.transaction("rw", [db.objects, db.maps], async () => {
    await db.objects.update(obj.id, { ...fields, name: obj.name.trim(), updatedAt: now });
    await writeNeighbors(neighbors, now);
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

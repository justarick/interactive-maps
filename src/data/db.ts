import Dexie, { type EntityTable } from "dexie";
import type { ImageRecord, Layer, MapObject, MapRecord } from "./types";

export const db = new Dexie("interactive-maps") as Dexie & {
  maps: EntityTable<MapRecord, "id">;
  images: EntityTable<ImageRecord, "id">;
  layers: EntityTable<Layer, "id">;
  objects: EntityTable<MapObject, "id">;
};

db.version(1).stores({
  maps: "id, world, updatedAt",
  images: "id",
  layers: "id, mapId",
  objects: "id, mapId, kind, *layerIds",
});

export const newId = () => crypto.randomUUID();

/** Bittet den Browser, die Daten nicht automatisch zu löschen. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}

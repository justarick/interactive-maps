import { db, newId } from "./db";
import { recordChange } from "./exportState";
import { turn, type TurnDirection } from "../domain/rotation";
import type { Layer, MapRecord } from "./types";

const THUMBNAIL_MAX = 480;

async function loadBitmap(blob: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(blob);
  } catch {
    throw new Error("Die Datei konnte nicht als Bild gelesen werden.");
  }
}

async function makeThumbnail(bitmap: ImageBitmap): Promise<Blob> {
  const scale = Math.min(1, THUMBNAIL_MAX / Math.max(bitmap.width, bitmap.height));
  const canvas = new OffscreenCanvas(
    Math.round(bitmap.width * scale),
    Math.round(bitmap.height * scale),
  );
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.convertToBlob({ type: "image/webp", quality: 0.8 });
}

export async function createMap(input: { image: File; name: string; world: string }) {
  const bitmap = await loadBitmap(input.image);
  const thumbnail = await makeThumbnail(bitmap);
  const now = Date.now();

  const layer: Layer = { id: newId(), mapId: "", name: "Ebene 1", order: 0, visible: true, playerVisible: false };
  const map: MapRecord = {
    id: newId(),
    name: input.name.trim(),
    world: input.world.trim(),
    imageId: newId(),
    thumbnailId: newId(),
    width: bitmap.width,
    height: bitmap.height,
    rotation: 0,
    activeLayerId: layer.id,
    createdAt: now,
    updatedAt: now,
  };
  layer.mapId = map.id;
  bitmap.close();

  await db.transaction("rw", [db.maps, db.images, db.layers], async () => {
    await db.images.bulkAdd([
      { id: map.imageId, blob: input.image },
      { id: map.thumbnailId, blob: thumbnail },
    ]);
    await db.layers.add(layer);
    await db.maps.add(map);
  });
  await recordChange("content");
  return map;
}

export interface PreparedImage {
  file: Blob;
  thumbnail: Blob;
  width: number;
  height: number;
}

/** Liest ein neues Kartenbild ein (Maße + Vorschaubild), ohne etwas zu speichern. */
export async function prepareImage(file: Blob): Promise<PreparedImage> {
  const bitmap = await loadBitmap(file);
  try {
    return { file, thumbnail: await makeThumbnail(bitmap), width: bitmap.width, height: bitmap.height };
  } finally {
    bitmap.close();
  }
}

/** Weicht das Seitenverhältnis um mehr als 1 % ab? (Dann verschieben sich Objekte relativ zum Bild.) */
export function aspectRatioDiffers(a: { width: number; height: number }, b: { width: number; height: number }) {
  const ra = a.width / a.height;
  const rb = b.width / b.height;
  return Math.abs(ra - rb) / ra > 0.01;
}

/**
 * Speichert Name/Welt und tauscht optional das Bild aus.
 * Positionen sind normiert gespeichert und bleiben daher relativ zum Bild erhalten.
 */
export async function updateMap(
  map: MapRecord,
  changes: { name: string; world: string; image?: PreparedImage },
): Promise<void> {
  const name = changes.name.trim();
  if (!name) throw new Error("Eine Karte braucht einen Namen.");
  await db.transaction("rw", [db.maps, db.images], async () => {
    const patch: Partial<MapRecord> = { name, world: changes.world.trim(), updatedAt: Date.now() };
    if (changes.image) {
      const imageId = newId();
      const thumbnailId = newId();
      await db.images.bulkAdd([
        { id: imageId, blob: changes.image.file },
        { id: thumbnailId, blob: changes.image.thumbnail },
      ]);
      await db.images.bulkDelete([map.imageId, map.thumbnailId]);
      Object.assign(patch, {
        imageId,
        thumbnailId,
        width: changes.image.width,
        height: changes.image.height,
      });
    }
    await db.maps.update(map.id, patch);
  });
  await recordChange("content");
}

/**
 * Dreht eine Karte um 90° nach links oder rechts (Issue #20). Wirkt sofort, ohne „Bearbeiten“
 * (Ausnahme von ADR 0006, siehe ADR 0022). Bild und Positionen bleiben unverändert.
 */
export async function rotateMap(mapId: string, direction: TurnDirection): Promise<void> {
  await db.transaction("rw", db.maps, async () => {
    const map = await db.maps.get(mapId);
    if (!map) throw new Error("Die Karte gibt es nicht mehr.");
    await db.maps.update(mapId, { rotation: turn(map.rotation, direction), updatedAt: Date.now() });
  });
  await recordChange("content");
}

/**
 * Löscht eine Karte mit Bild, Ebenen und Objekten.
 * Marker anderer Karten, die auf diese Karte verweisen, verlieren die Verknüpfung.
 */
export async function deleteMap(map: MapRecord): Promise<void> {
  await db.transaction("rw", [db.maps, db.images, db.layers, db.objects], async () => {
    await db.objects.where({ mapId: map.id }).delete();
    await db.layers.where({ mapId: map.id }).delete();
    await db.images.bulkDelete([map.imageId, map.thumbnailId]);
    await db.maps.delete(map.id);
    await db.objects
      .filter((o) => o.kind === "marker" && o.linkedMapId === map.id)
      .modify((o) => {
        if (o.kind === "marker") delete o.linkedMapId;
      });
  });
  await recordChange("content");
}

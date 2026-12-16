import Dexie, { type EntityTable } from "dexie";
import { topmostLayerId } from "../domain/layers";
import { legacyKind } from "../domain/legacyKind";
import { noteToDescription } from "../domain/legacyNotes";
import { normalizeRotation } from "../domain/rotation";
import { legacyShape } from "../domain/sharedBorders";
import type { ImageRecord, Layer, MapObject, MapRecord, Setting } from "./types";

export const db = new Dexie("interactive-maps") as Dexie & {
  maps: EntityTable<MapRecord, "id">;
  images: EntityTable<ImageRecord, "id">;
  layers: EntityTable<Layer, "id">;
  objects: EntityTable<MapObject, "id">;
  settings: EntityTable<Setting, "key">;
};

db.version(1).stores({
  maps: "id, world, updatedAt",
  images: "id",
  layers: "id, mapId",
  objects: "id, mapId, kind, *layerIds",
});

// v2: Einstellungen der App (z. B. Zeitpunkt des letzten Exports). Keine Datenmigration nötig.
db.version(2).stores({
  settings: "key",
});

// v3: Kurzbeschreibung statt Markdown-Notiz (ADR 0015). Links werden durch ihren Namen ersetzt.
db.version(3)
  .stores({})
  .upgrade((tx) =>
    tx
      .table("objects")
      .toCollection()
      .modify((obj: Record<string, unknown>) => {
        obj.description = noteToDescription(typeof obj.note === "string" ? obj.note : "");
        delete obj.note;
      }),
  );

// v4: genau eine Ebene pro Objekt (ADR 0011). Objekte auf mehreren Ebenen behalten die oberste.
db.version(4)
  .stores({ objects: "id, mapId, kind, layerId" })
  .upgrade(async (tx) => {
    const layers = (await tx.table("layers").toArray()) as Layer[];
    await tx
      .table("objects")
      .toCollection()
      .modify((obj: Record<string, unknown>) => {
        const layerIds = Array.isArray(obj.layerIds) ? (obj.layerIds as string[]) : [];
        obj.layerId = topmostLayerId(layerIds, layers) ?? "";
        delete obj.layerIds;
      });
  });

// v5: Schalter „für Spieler“ an Ebenen und Objekten (ADR 0013). Vorhandenes ist zunächst verborgen.
db.version(5)
  .stores({})
  .upgrade(async (tx) => {
    const hide = (row: Record<string, unknown>) => {
      if (typeof row.playerVisible !== "boolean") row.playerVisible = false;
    };
    await tx.table("layers").toCollection().modify(hide);
    await tx.table("objects").toCollection().modify(hide);
  });

// v6: Rechtecke werden Polygone, damit sie Ecken mit Nachbarn teilen können (Issue #12, ADR 0019).
db.version(6)
  .stores({})
  .upgrade((tx) =>
    tx
      .table("objects")
      .toCollection()
      .modify((obj: Record<string, unknown>) => {
        if (obj.kind === "area") obj.shape = legacyShape(obj.shape);
      }),
  );

// v7: Areas heißen Regionen, auch im gespeicherten Objekttyp (ADR 0021).
db.version(7)
  .stores({})
  .upgrade((tx) =>
    tx
      .table("objects")
      .toCollection()
      .modify((obj: { kind: string }) => {
        obj.kind = legacyKind(obj.kind);
      }),
  );

// v8: Karten lassen sich drehen (Issue #20, ADR 0022). Vorhandene Karten bleiben ungedreht.
db.version(8)
  .stores({})
  .upgrade((tx) =>
    tx
      .table("maps")
      .toCollection()
      .modify((map: { rotation?: unknown }) => {
        map.rotation = normalizeRotation(map.rotation);
      }),
  );

/** Name der einzigen Tabelle, die keine Inhalte enthält. */
export const SETTINGS_TABLE = "settings";

/**
 * Tabellen mit Inhalten der App: alle außer den Einstellungen, also auch künftige Tabellen.
 * Grundlage für „Daten vorhanden“ (Warnung beim Schließen) und für den Import.
 */
export const dataTables = () => db.tables.filter((t) => t.name !== SETTINGS_TABLE);

export const newId = () => crypto.randomUUID();

/** Bittet den Browser, die Daten nicht automatisch zu löschen. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}

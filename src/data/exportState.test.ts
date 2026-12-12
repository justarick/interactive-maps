import { describe, expect, it } from "vitest";
import { makeMarker, seedMap } from "../test/fixtures";
import { db } from "./db";
import { hasAppData, readExportState, recordExport } from "./exportState";
import { addLayer, deleteLayer, renameLayer, reorderLayers, setActiveLayer, setLayerVisible } from "./layers";
import { deleteMap, updateMap } from "./maps";
import { createObject, deleteObject, saveObject, setObjectVisible } from "./objects";

const EXPORTED = "2000-01-01T00:00:00.000Z";

/** Karte mit Marker, Stand „exportiert“. */
async function exportedWorld() {
  const { map, layers } = await seedMap({ layerNames: ["A", "B"] });
  const marker = makeMarker(map.id, [layers[0].id], { name: "Rabenfels" });
  await db.objects.add(marker);
  await recordExport(EXPORTED);
  return { map, layers, marker };
}

async function changedSinceExport() {
  const { lastExportAt, lastChangeAt } = await readExportState();
  return !!lastChangeAt && lastChangeAt > lastExportAt!;
}

describe("hasAppData", () => {
  it("prüft alle Tabellen außer den Einstellungen", async () => {
    expect(await hasAppData()).toBe(false);
    await recordExport(EXPORTED); // nur eine Einstellung
    expect(await hasAppData()).toBe(false);
    await db.images.add({ id: "x", blob: new Blob(["x"]) }); // irgendeine Inhalts-Tabelle
    expect(await hasAppData()).toBe(true);
  });
});

describe("Änderungen für den Exportstatus", () => {
  it.each([
    ["Objekt anlegen", async ({ map, layers }: Awaited<ReturnType<typeof exportedWorld>>) => {
      await createObject(map.id, { kind: "marker", position: { x: 0, y: 0 } }, "Neu", [layers[0].id]);
    }],
    ["Objekt speichern", async ({ marker }: Awaited<ReturnType<typeof exportedWorld>>) => saveObject({ ...marker, name: "X" })],
    ["Objekt löschen", async ({ marker }: Awaited<ReturnType<typeof exportedWorld>>) => deleteObject(marker)],
    ["Auge eines Objekts", async ({ marker }: Awaited<ReturnType<typeof exportedWorld>>) => setObjectVisible(marker.id, false)],
    ["Auge einer Ebene", async ({ layers }: Awaited<ReturnType<typeof exportedWorld>>) => setLayerVisible(layers[0].id, false)],
    ["Ebene anlegen", async ({ map }: Awaited<ReturnType<typeof exportedWorld>>) => { await addLayer(map.id); }],
    ["Ebene umbenennen", async ({ layers }: Awaited<ReturnType<typeof exportedWorld>>) => renameLayer(layers[0].id, "Neu")],
    ["Ebene löschen", async ({ layers }: Awaited<ReturnType<typeof exportedWorld>>) => deleteLayer(layers[1], { mode: "deleteContents" })],
    ["Karte bearbeiten", async ({ map }: Awaited<ReturnType<typeof exportedWorld>>) => updateMap(map, { name: "Neu", world: "" })],
    ["Karte löschen", async ({ map }: Awaited<ReturnType<typeof exportedWorld>>) => deleteMap(map)],
  ])("%s zählt als Änderung", async (_name, change) => {
    const world = await exportedWorld();
    expect(await changedSinceExport()).toBe(false);
    await change(world);
    expect(await changedSinceExport()).toBe(true);
  });

  it("Ebenen-Reihenfolge zählt nicht als Änderung, wird aber gespeichert", async () => {
    const { layers } = await exportedWorld();
    await reorderLayers([layers[1].id, layers[0].id]);
    expect(await changedSinceExport()).toBe(false);
    expect((await db.layers.get(layers[1].id))?.order).toBe(0);
  });

  it("aktive Ebene zählt nicht als Änderung, wird aber gespeichert", async () => {
    const { map, layers } = await exportedWorld();
    await setActiveLayer(map.id, layers[1].id);
    expect(await changedSinceExport()).toBe(false);
    expect((await db.maps.get(map.id))?.activeLayerId).toBe(layers[1].id);
  });

  it("Ebene anlegen vergibt den nächsten Namen und hängt sie unten an", async () => {
    const { map } = await seedMap({ layerNames: ["Ebene 1"] });
    const layer = await addLayer(map.id);
    expect(layer).toMatchObject({ name: "Ebene 2", order: 1, visible: true });
  });
});

import { describe, expect, it } from "vitest";
import { makeMarker, seedMap } from "../test/fixtures";
import { db } from "./db";
import { readExportState, recordExport } from "./exportState";
import { addLayer } from "./layers";
import { createObject, saveObject } from "./objects";
import { setLayerPlayerVisible, setMapPlayerVisibility, setObjectPlayerVisible, setPartyPosition } from "./presentation";

const EXPORTED = "2000-01-01T00:00:00.000Z";
const changedSinceExport = async () => (await readExportState()).lastChangeAt !== undefined;

describe("Standard: für Spieler verborgen", () => {
  it("gilt für neue Ebenen und neue Objekte", async () => {
    const { map, layers: [a] } = await seedMap();
    const layer = await addLayer(map.id);
    const obj = await createObject(map.id, { kind: "marker", position: { x: 0, y: 0 } }, "X", a.id);
    expect((await db.layers.get(layer.id))?.playerVisible).toBe(false);
    expect((await db.objects.get(obj.id))?.playerVisible).toBe(false);
  });
});

describe("Schalter „für Spieler“", () => {
  it("setzt Ebene und Objekt und zählt als Änderung", async () => {
    const { map, layers: [a] } = await seedMap();
    const obj = makeMarker(map.id, a.id);
    await db.objects.add(obj);
    await recordExport(EXPORTED);

    await setLayerPlayerVisible(a.id, true);
    await setObjectPlayerVisible(obj.id, true);

    expect((await db.layers.get(a.id))?.playerVisible).toBe(true);
    expect((await db.objects.get(obj.id))?.playerVisible).toBe(true);
    expect(await changedSinceExport()).toBe(true);
  });

  it("Speichern eines Objekts überschreibt den Schalter nicht", async () => {
    const { map, layers: [a] } = await seedMap();
    const obj = await createObject(map.id, { kind: "marker", position: { x: 0, y: 0 } }, "X", a.id);
    const draft = { ...obj, name: "Y" }; // Entwurf mit playerVisible: false
    await setObjectPlayerVisible(obj.id, true); // währenddessen aufgedeckt

    await saveObject(draft);

    expect(await db.objects.get(obj.id)).toMatchObject({ name: "Y", playerVisible: true });
  });
});

describe("setMapPlayerVisibility", () => {
  it("setzt alle Ebenen und Objekte einer Karte, andere Karten bleiben", async () => {
    const west = await seedMap({ name: "Westmark", layerNames: ["A", "B"] });
    const ost = await seedMap({ name: "Ostreich" });
    await db.objects.bulkAdd([
      makeMarker(west.map.id, west.layers[0].id),
      makeMarker(west.map.id, west.layers[1].id),
      makeMarker(ost.map.id, ost.layers[0].id),
    ]);

    await setMapPlayerVisibility(west.map.id, true);

    const flags = async (mapId: string) => [
      ...(await db.layers.where({ mapId }).toArray()).map((l) => l.playerVisible),
      ...(await db.objects.where({ mapId }).toArray()).map((o) => o.playerVisible),
    ];
    expect(await flags(west.map.id)).toEqual([true, true, true, true]);
    expect(await flags(ost.map.id)).toEqual([false, false]);

    await setMapPlayerVisibility(west.map.id, false);
    expect(await flags(west.map.id)).toEqual([false, false, false, false]);
  });
});

describe("setPartyPosition", () => {
  it("setzt und entfernt die Gruppenposition und zählt als Änderung", async () => {
    const { map } = await seedMap();
    await recordExport(EXPORTED);

    await setPartyPosition(map.id, { x: 0.25, y: 0.75 });
    expect((await db.maps.get(map.id))?.partyPosition).toEqual({ x: 0.25, y: 0.75 });
    expect(await changedSinceExport()).toBe(true);

    await setPartyPosition(map.id, undefined);
    expect((await db.maps.get(map.id))?.partyPosition).toBeUndefined();
  });
});

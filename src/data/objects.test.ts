import { describe, expect, it } from "vitest";
import { seedMap } from "../test/fixtures";
import { db } from "./db";
import { readExportState, recordExport } from "./exportState";
import { createObject, deleteObject, moveObjectToLayer, saveObject, setObjectVisible } from "./objects";
import { DEFAULT_COLOR, type Region } from "./types";
import { makeRegion } from "../test/fixtures";

describe("createObject", () => {
  it("legt Marker mit Standardwerten an", async () => {
    const { map, layers: [a] } = await seedMap();
    const obj = await createObject(map.id, { kind: "marker", position: { x: 0.2, y: 0.3 } }, " Rabenfels ", a.id);
    expect(await db.objects.get(obj.id)).toMatchObject({
      kind: "marker",
      name: "Rabenfels",
      color: DEFAULT_COLOR,
      visible: true,
      showLabel: false,
      description: "",
      icon: "pin",
      position: { x: 0.2, y: 0.3 },
    });
  });

  it("verlangt eine Ebene", async () => {
    const { map } = await seedMap();
    await expect(
      createObject(map.id, { kind: "marker", position: { x: 0, y: 0 } }, "X", ""),
    ).rejects.toThrow("Ebene");
  });
});

describe("saveObject", () => {
  it("übernimmt die Sichtbarkeit nicht aus dem Entwurf (Auge wird separat gespeichert)", async () => {
    const { map, layers: [a] } = await seedMap();
    const obj = await createObject(map.id, { kind: "marker", position: { x: 0, y: 0 } }, "X", a.id);
    const draft = { ...obj, name: "Y" };            // Entwurf mit visible: true
    await setObjectVisible(obj.id, false);          // währenddessen Auge aus

    await saveObject(draft);

    expect(await db.objects.get(obj.id)).toMatchObject({ name: "Y", visible: false });
  });

  it("lehnt leere Namen und fehlende Ebenen ab", async () => {
    const { map, layers: [a] } = await seedMap();
    const obj = await createObject(map.id, { kind: "marker", position: { x: 0, y: 0 } }, "X", a.id);
    await expect(saveObject({ ...obj, name: " " })).rejects.toThrow("Namen");
    await expect(saveObject({ ...obj, layerId: "" })).rejects.toThrow("Ebene");
  });
});

describe("gemeinsame Grenzen (Issue #12)", () => {
  const moved = [{ x: 0.5, y: 0.1 }, { x: 0.9, y: 0.1 }, { x: 0.9, y: 0.5 }, { x: 0.55, y: 0.6 }];

  it("saveObject speichert die Nachbarn in einem Schritt mit", async () => {
    const { map, layers: [a] } = await seedMap();
    const left = makeRegion(map.id, a.id, { name: "West" });
    const right = makeRegion(map.id, a.id, { name: "Ost" });
    await db.objects.bulkAdd([left, right]);
    await recordExport("2000-01-01T00:00:00.000Z");

    await saveObject({ ...left, name: "Westen" }, { [right.id]: moved });

    expect(await db.objects.get(left.id)).toMatchObject({ name: "Westen" });
    const saved = (await db.objects.get(right.id)) as Region;
    expect(saved.shape).toEqual({ type: "polygon", points: moved });
    expect(saved.updatedAt).toBeGreaterThan(0);
    expect((await readExportState()).lastChangeAt).toBeDefined();
  });

  it("saveObject löscht einen Nachbarn, der weniger als drei Ecken behält", async () => {
    const { map, layers: [a] } = await seedMap();
    const left = makeRegion(map.id, a.id, { name: "West" });
    const triangle = makeRegion(map.id, a.id, { name: "Dreieck" });
    await db.objects.bulkAdd([left, triangle]);

    await saveObject(left, { [triangle.id]: moved.slice(0, 2) });

    expect(await db.objects.get(triangle.id)).toBeUndefined();
    expect(await db.objects.get(left.id)).toBeDefined();
  });

  it("createObject passt beim Anlegen die Nachbarn an", async () => {
    const { map, layers: [a] } = await seedMap();
    const right = makeRegion(map.id, a.id, { name: "Ost" });
    await db.objects.add(right);

    await createObject(map.id, { kind: "region", shape: { type: "polygon", points: moved.slice(0, 3) } }, "Neu", a.id, {
      [right.id]: moved,
    });

    expect(((await db.objects.get(right.id)) as Region).shape).toEqual({ type: "polygon", points: moved });
  });
});

describe("deleteObject", () => {
  it("entfernt das Objekt", async () => {
    const { map, layers: [a] } = await seedMap();
    const obj = await createObject(map.id, { kind: "marker", position: { x: 0, y: 0 } }, "X", a.id);
    await deleteObject(obj);
    expect(await db.objects.get(obj.id)).toBeUndefined();
  });
});

describe("moveObjectToLayer", () => {
  it("legt das Objekt auf die Ziel-Ebene und zählt als Änderung", async () => {
    const { map, layers: [a, b] } = await seedMap({ layerNames: ["A", "B"] });
    const obj = await createObject(map.id, { kind: "marker", position: { x: 0, y: 0 } }, "X", a.id);
    await recordExport("2000-01-01T00:00:00.000Z");

    await moveObjectToLayer(obj.id, b.id);

    expect((await db.objects.get(obj.id))?.layerId).toBe(b.id);
    expect((await readExportState()).lastChangeAt).toBeDefined();
  });

  it("lehnt Ebenen anderer Karten ab", async () => {
    const west = await seedMap({ name: "Westmark" });
    const ost = await seedMap({ name: "Ostreich" });
    const obj = await createObject(west.map.id, { kind: "marker", position: { x: 0, y: 0 } }, "X", west.layers[0].id);

    await expect(moveObjectToLayer(obj.id, ost.layers[0].id)).rejects.toThrow("Ebene");
    expect((await db.objects.get(obj.id))?.layerId).toBe(west.layers[0].id);
  });
});

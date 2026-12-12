import { describe, expect, it } from "vitest";
import { seedMap } from "../test/fixtures";
import { db } from "./db";
import { createObject, deleteObject, saveObject, setObjectVisible } from "./objects";
import { DEFAULT_COLOR } from "./types";

describe("createObject", () => {
  it("legt Marker mit Standardwerten an", async () => {
    const { map, layers: [a] } = await seedMap();
    const obj = await createObject(map.id, { kind: "marker", position: { x: 0.2, y: 0.3 } }, " Rabenfels ", [a.id]);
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

  it("verlangt mindestens eine Ebene", async () => {
    const { map } = await seedMap();
    await expect(
      createObject(map.id, { kind: "marker", position: { x: 0, y: 0 } }, "X", []),
    ).rejects.toThrow("mindestens eine Ebene");
  });
});

describe("saveObject", () => {
  it("übernimmt die Sichtbarkeit nicht aus dem Entwurf (Auge wird separat gespeichert)", async () => {
    const { map, layers: [a] } = await seedMap();
    const obj = await createObject(map.id, { kind: "marker", position: { x: 0, y: 0 } }, "X", [a.id]);
    const draft = { ...obj, name: "Y" };            // Entwurf mit visible: true
    await setObjectVisible(obj.id, false);          // währenddessen Auge aus

    await saveObject(draft);

    expect(await db.objects.get(obj.id)).toMatchObject({ name: "Y", visible: false });
  });

  it("lehnt leere Namen und fehlende Ebenen ab", async () => {
    const { map, layers: [a] } = await seedMap();
    const obj = await createObject(map.id, { kind: "marker", position: { x: 0, y: 0 } }, "X", [a.id]);
    await expect(saveObject({ ...obj, name: " " })).rejects.toThrow("Namen");
    await expect(saveObject({ ...obj, layerIds: [] })).rejects.toThrow("Ebene");
  });
});

describe("deleteObject", () => {
  it("entfernt das Objekt", async () => {
    const { map, layers: [a] } = await seedMap();
    const obj = await createObject(map.id, { kind: "marker", position: { x: 0, y: 0 } }, "X", [a.id]);
    await deleteObject(obj);
    expect(await db.objects.get(obj.id)).toBeUndefined();
  });
});

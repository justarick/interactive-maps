import Dexie from "dexie";
import { describe, expect, it } from "vitest";
import { db } from "./db";

const LINK = "11111111-1111-4111-8111-111111111111";

/** Legt die Datenbank in einem älteren Schema an und füllt sie. */
async function seedOld(
  version: 2 | 3 | 4 | 5 | 6 | 7,
  data: { maps?: Record<string, unknown>[]; layers?: Record<string, unknown>[]; objects: Record<string, unknown>[] },
) {
  db.close();
  await Dexie.delete(db.name);
  const old = new Dexie(db.name);
  old.version(1).stores({
    maps: "id, world, updatedAt",
    images: "id",
    layers: "id, mapId",
    objects: "id, mapId, kind, *layerIds",
  });
  old.version(2).stores({ settings: "key" });
  if (version >= 3) old.version(3).stores({});
  if (version >= 4) old.version(4).stores({ objects: "id, mapId, kind, layerId" });
  if (version >= 5) old.version(5).stores({});
  if (version >= 6) old.version(6).stores({});
  if (version >= 7) old.version(7).stores({});
  await old.table("maps").bulkAdd(data.maps ?? []);
  await old.table("layers").bulkAdd(data.layers ?? []);
  await old.table("objects").bulkAdd(data.objects);
  old.close();
}

describe("Migration auf Schema v3", () => {
  it("macht aus der Notiz die Kurzbeschreibung und ersetzt Links durch Namen", async () => {
    await seedOld(2, {
      objects: [
        { id: "a", mapId: "m", kind: "marker", layerIds: ["l"], name: "A", note: `**Burg** nahe [[${LINK}|Hafen]].` },
        { id: "b", mapId: "m", kind: "area", layerIds: ["l"], name: "B", note: "" },
      ],
    });

    await db.open();

    const [a, b] = await db.objects.orderBy("id").toArray();
    expect(a).toMatchObject({ description: "**Burg** nahe Hafen." });
    expect(a).not.toHaveProperty("note");
    expect(b).toMatchObject({ description: "" });
    expect(b).not.toHaveProperty("note");
  });
});

describe("Migration auf Schema v4", () => {
  it("lässt jedes Objekt auf genau einer Ebene, der obersten seiner bisherigen", async () => {
    await seedOld(3, {
      layers: [
        { id: "oben", mapId: "m", name: "Oben", order: 0, visible: true },
        { id: "unten", mapId: "m", name: "Unten", order: 1, visible: true },
      ],
      objects: [
        { id: "a", mapId: "m", kind: "marker", layerIds: ["unten", "oben"], name: "A", description: "" },
        { id: "b", mapId: "m", kind: "marker", layerIds: ["unten"], name: "B", description: "" },
      ],
    });

    await db.open();

    const [a, b] = await db.objects.orderBy("id").toArray();
    expect(a).toMatchObject({ layerId: "oben" });
    expect(a).not.toHaveProperty("layerIds");
    expect(b).toMatchObject({ layerId: "unten" });
    expect(await db.objects.where({ layerId: "unten" }).count()).toBe(1);
  });
});

describe("Migration auf Schema v5", () => {
  it("verbirgt vorhandene Ebenen und Objekte zunächst vor den Spielern", async () => {
    await seedOld(4, {
      layers: [{ id: "l", mapId: "m", name: "Ebene 1", order: 0, visible: true }],
      objects: [{ id: "a", mapId: "m", kind: "marker", layerId: "l", name: "A", description: "" }],
    });

    await db.open();

    expect(await db.layers.get("l")).toMatchObject({ playerVisible: false });
    expect(await db.objects.get("a")).toMatchObject({ playerVisible: false });
  });
});

describe("Migration auf Schema v6", () => {
  it("macht aus Rechtecken Polygone mit den vier Ecken (Issue #12)", async () => {
    const rect = [{ x: 0.2, y: 0.6 }, { x: 0.2, y: 0.1 }, { x: 0.7, y: 0.1 }, { x: 0.7, y: 0.6 }];
    await seedOld(5, {
      objects: [
        { id: "r", mapId: "m", kind: "area", layerId: "l", name: "R", shape: { type: "rectangle", points: rect } },
        { id: "k", mapId: "m", kind: "area", layerId: "l", name: "K", shape: { type: "circle", center: { x: 0.5, y: 0.5 }, radius: 0.1 } },
      ],
    });

    await db.open();

    expect((await db.objects.get("r")) as unknown).toMatchObject({ shape: { type: "polygon", points: rect } });
    expect((await db.objects.get("k")) as unknown).toMatchObject({ shape: { type: "circle" } });
  });
});

describe("Migration auf Schema v7", () => {
  it("macht aus Areas Regionen und lässt alles andere stehen", async () => {
    const points = [{ x: 0.1, y: 0.1 }, { x: 0.3, y: 0.1 }, { x: 0.2, y: 0.3 }];
    await seedOld(6, {
      objects: [
        { id: "a", mapId: "m", kind: "area", layerId: "l", name: "Moor", shape: { type: "polygon", points } },
        { id: "b", mapId: "m", kind: "marker", layerId: "l", name: "Burg" },
      ],
    });

    await db.open();

    expect(await db.objects.get("a")).toMatchObject({ kind: "region", name: "Moor", shape: { type: "polygon", points } });
    expect(await db.objects.get("b")).toMatchObject({ kind: "marker" });
    expect(await db.objects.where({ kind: "region" }).count()).toBe(1);
  });
});

describe("Migration auf Schema v8", () => {
  it("lässt vorhandene Karten ungedreht (Issue #20)", async () => {
    await seedOld(7, {
      maps: [{ id: "m", name: "Westmark", world: "", width: 1600, height: 1000, updatedAt: 0 }],
      objects: [],
    });

    await db.open();

    expect(await db.maps.get("m")).toMatchObject({ name: "Westmark", rotation: 0 });
  });
});

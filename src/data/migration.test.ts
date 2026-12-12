import Dexie from "dexie";
import { describe, expect, it } from "vitest";
import { db } from "./db";

const LINK = "11111111-1111-4111-8111-111111111111";

/** Legt die Datenbank im Schema v2 (Objekte mit Markdown-Notiz) an. */
async function seedV2(objects: Record<string, unknown>[]) {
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
  await old.table("objects").bulkAdd(objects);
  old.close();
}

describe("Migration auf Schema v3", () => {
  it("macht aus der Notiz die Kurzbeschreibung und ersetzt Links durch Namen", async () => {
    await seedV2([
      { id: "a", mapId: "m", kind: "marker", layerIds: ["l"], name: "A", note: `**Burg** nahe [[${LINK}|Hafen]].` },
      { id: "b", mapId: "m", kind: "area", layerIds: ["l"], name: "B", note: "" },
    ]);

    await db.open();

    const [a, b] = await db.objects.orderBy("id").toArray();
    expect(a).toMatchObject({ description: "**Burg** nahe Hafen." });
    expect(a).not.toHaveProperty("note");
    expect(b).toMatchObject({ description: "" });
    expect(b).not.toHaveProperty("note");
  });
});

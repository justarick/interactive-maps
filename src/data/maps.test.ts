import { describe, expect, it } from "vitest";
import { makeMarker, seedMap } from "../test/fixtures";
import { db } from "./db";
import { aspectRatioDiffers, deleteMap, updateMap } from "./maps";

describe("aspectRatioDiffers", () => {
  it("toleriert Abweichungen bis 1 %", () => {
    expect(aspectRatioDiffers({ width: 1600, height: 1000 }, { width: 3200, height: 2000 })).toBe(false);
    expect(aspectRatioDiffers({ width: 1600, height: 1000 }, { width: 1610, height: 1000 })).toBe(false);
    expect(aspectRatioDiffers({ width: 1600, height: 1000 }, { width: 900, height: 900 })).toBe(true);
  });
});

describe("updateMap", () => {
  it("speichert Name und Welt ohne Leerraum", async () => {
    const { map } = await seedMap();
    await updateMap(map, { name: " Neu ", world: " Myranor " });
    expect(await db.maps.get(map.id)).toMatchObject({ name: "Neu", world: "Myranor" });
  });

  it("tauscht das Bild aus und entfernt das alte", async () => {
    const { map } = await seedMap();
    const file = new Blob(["neu"], { type: "image/png" });
    await updateMap(map, {
      name: map.name,
      world: map.world,
      image: { file, thumbnail: new Blob(["t"]), width: 900, height: 900 },
    });
    const updated = (await db.maps.get(map.id))!;
    expect(updated).toMatchObject({ width: 900, height: 900 });
    expect(updated.imageId).not.toBe(map.imageId);
    expect(await db.images.get(map.imageId)).toBeUndefined();
    expect(await db.images.get(map.thumbnailId)).toBeUndefined();
    expect(await db.images.count()).toBe(2);
  });

  it("lehnt leere Namen ab", async () => {
    const { map } = await seedMap();
    await expect(updateMap(map, { name: " ", world: "" })).rejects.toThrow();
  });
});

describe("deleteMap", () => {
  it("löscht Karte, Bilder, Ebenen und Objekte und entfernt fremde Kartenverweise", async () => {
    const west = await seedMap({ name: "Westmark" });
    const ost = await seedMap({ name: "Ostreich" });
    const zielObjekt = makeMarker(west.map.id, [west.layers[0].id]);
    const verweis = makeMarker(ost.map.id, [ost.layers[0].id], {
      linkedMapId: west.map.id,
      note: `[[${zielObjekt.id}|Ziel]]`,
    });
    await db.objects.bulkAdd([zielObjekt, verweis]);

    await deleteMap(west.map);

    expect(await db.maps.get(west.map.id)).toBeUndefined();
    expect(await db.layers.where({ mapId: west.map.id }).count()).toBe(0);
    expect(await db.objects.where({ mapId: west.map.id }).count()).toBe(0);
    expect(await db.images.count()).toBe(2); // nur noch die Bilder von Ostreich
    const rest = (await db.objects.get(verweis.id))!;
    expect(rest.kind === "marker" && rest.linkedMapId).toBeFalsy();
    expect(rest.note).toContain(zielObjekt.id); // Notiz-Link bleibt (wird als toter Link angezeigt)
  });
});

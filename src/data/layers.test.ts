import { describe, expect, it } from "vitest";
import { makeMarker, seedMap } from "../test/fixtures";
import { db } from "./db";
import { deleteLayer, renameLayer, reorderLayers } from "./layers";

describe("deleteLayer", () => {
  it("Inhalte löschen: entfernt exklusive Objekte, andere verlieren nur die Zuordnung", async () => {
    const { map, layers: [a, b] } = await seedMap({ layerNames: ["A", "B"] });
    const nurA = makeMarker(map.id, [a.id], { name: "nur A" });
    const beide = makeMarker(map.id, [a.id, b.id], { name: "beide" });
    await db.objects.bulkAdd([nurA, beide]);

    await deleteLayer(a, { mode: "deleteContents" });

    expect(await db.layers.get(a.id)).toBeUndefined();
    expect(await db.objects.get(nurA.id)).toBeUndefined();
    expect((await db.objects.get(beide.id))?.layerIds).toEqual([b.id]);
  });

  it("Verschieben: legt die Objekte auf die Ziel-Ebene", async () => {
    const { map, layers: [a, b] } = await seedMap({ layerNames: ["A", "B"] });
    const obj = makeMarker(map.id, [a.id]);
    await db.objects.add(obj);

    await deleteLayer(a, { mode: "moveTo", targetLayerId: b.id });

    expect((await db.objects.get(obj.id))?.layerIds).toEqual([b.id]);
  });

  it("macht die oberste verbleibende Ebene aktiv, wenn die aktive gelöscht wird", async () => {
    const { map, layers: [a, b, c] } = await seedMap({ layerNames: ["A", "B", "C"] });
    await db.maps.update(map.id, { activeLayerId: a.id });
    await reorderLayers([a.id, c.id, b.id]);

    await deleteLayer(a, { mode: "deleteContents" });

    expect((await db.maps.get(map.id))?.activeLayerId).toBe(c.id);
  });

  it("behält die aktive Ebene, wenn eine andere gelöscht wird", async () => {
    const { map, layers: [a, b] } = await seedMap({ layerNames: ["A", "B"] });
    await deleteLayer(b, { mode: "deleteContents" });
    expect((await db.maps.get(map.id))?.activeLayerId).toBe(a.id);
  });

  it("verweigert das Löschen der letzten Ebene", async () => {
    const { layers: [a] } = await seedMap();
    await expect(deleteLayer(a, { mode: "deleteContents" })).rejects.toThrow("letzte Ebene");
    expect(await db.layers.get(a.id)).toBeDefined();
  });

  it("verweigert ein Ziel, das nicht existiert oder die Ebene selbst ist", async () => {
    const { layers: [a] } = await seedMap({ layerNames: ["A", "B"] });
    await expect(deleteLayer(a, { mode: "moveTo", targetLayerId: a.id })).rejects.toThrow("Ziel-Ebene");
  });
});

describe("renameLayer / reorderLayers", () => {
  it("speichert den Namen ohne Leerraum und lehnt leere Namen ab", async () => {
    const { layers: [a] } = await seedMap();
    await renameLayer(a.id, "  Städte ");
    expect((await db.layers.get(a.id))?.name).toBe("Städte");
    await expect(renameLayer(a.id, "  ")).rejects.toThrow();
  });

  it("setzt order nach der übergebenen Reihenfolge", async () => {
    const { layers: [a, b, c] } = await seedMap({ layerNames: ["A", "B", "C"] });
    await reorderLayers([c.id, a.id, b.id]);
    const sorted = (await db.layers.orderBy("id").toArray()).sort((x, y) => x.order - y.order);
    expect(sorted.map((l) => l.name)).toEqual(["C", "A", "B"]);
  });
});

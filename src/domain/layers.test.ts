import { describe, expect, it } from "vitest";
import { makeLayer, makeMarker } from "../test/fixtures";
import { isObjectVisible, planLayerDeletion, resolveActiveLayerId, sortLayers } from "./layers";

const mapId = "karte";
const staedte = makeLayer(mapId, { name: "Städte", order: 0 });
const quests = makeLayer(mapId, { name: "Questorte", order: 1 });
const byId = (...layers: typeof staedte[]) => new Map(layers.map((l) => [l.id, l]));

describe("isObjectVisible", () => {
  const obj = makeMarker(mapId, [staedte.id, quests.id]);

  it("ist sichtbar, wenn mindestens eine Ebene sichtbar ist (ODER)", () => {
    expect(isObjectVisible(obj, byId(staedte, { ...quests, visible: false }))).toBe(true);
  });

  it("ist unsichtbar, wenn alle Ebenen ausgeblendet sind", () => {
    expect(isObjectVisible(obj, byId({ ...staedte, visible: false }, { ...quests, visible: false }))).toBe(false);
  });

  it("ist unsichtbar, wenn das eigene Auge aus ist", () => {
    expect(isObjectVisible({ ...obj, visible: false }, byId(staedte, quests))).toBe(false);
  });

  it("ignoriert Verweise auf nicht vorhandene Ebenen", () => {
    expect(isObjectVisible(makeMarker(mapId, ["gibt-es-nicht"]), byId(staedte))).toBe(false);
  });
});

describe("sortLayers / resolveActiveLayerId", () => {
  it("sortiert nach order, ohne das Original zu verändern", () => {
    const input = [quests, staedte];
    expect(sortLayers(input).map((l) => l.name)).toEqual(["Städte", "Questorte"]);
    expect(input[0]).toBe(quests);
  });

  it("behält die bevorzugte Ebene, falls vorhanden, sonst die oberste", () => {
    expect(resolveActiveLayerId([staedte, quests], quests.id)).toBe(quests.id);
    expect(resolveActiveLayerId([quests, staedte], "geloescht")).toBe(staedte.id);
    expect(resolveActiveLayerId([], "x")).toBeUndefined();
  });
});

describe("planLayerDeletion", () => {
  const nurStaedte = makeMarker(mapId, [staedte.id], { name: "nur Städte" });
  const beide = makeMarker(mapId, [staedte.id, quests.id], { name: "beide" });
  const nurQuests = makeMarker(mapId, [quests.id], { name: "nur Quests" });
  const all = [nurStaedte, beide, nurQuests];

  it("Inhalte löschen: löscht nur Objekte, die ausschließlich auf der Ebene liegen", () => {
    const plan = planLayerDeletion(staedte.id, all, { mode: "deleteContents" });
    expect(plan.deleted.map((o) => o.name)).toEqual(["nur Städte"]);
    expect(plan.updated).toEqual([{ ...beide, layerIds: [quests.id] }]);
  });

  it("Verschieben: ersetzt die Ebene durch das Ziel", () => {
    const ziel = makeLayer(mapId, { name: "Ziel" });
    const plan = planLayerDeletion(staedte.id, all, { mode: "moveTo", targetLayerId: ziel.id });
    expect(plan.deleted).toEqual([]);
    expect(plan.updated.map((o) => [o.name, o.layerIds])).toEqual([
      ["nur Städte", [ziel.id]],
      ["beide", [quests.id, ziel.id]],
    ]);
  });

  it("Verschieben: erzeugt keine doppelte Zuordnung, wenn das Objekt schon auf dem Ziel liegt", () => {
    const plan = planLayerDeletion(staedte.id, [beide], { mode: "moveTo", targetLayerId: quests.id });
    expect(plan.updated[0].layerIds).toEqual([quests.id]);
  });

  it("lässt Objekte anderer Ebenen unberührt", () => {
    const plan = planLayerDeletion(staedte.id, [nurQuests], { mode: "deleteContents" });
    expect(plan).toEqual({ deleted: [], updated: [] });
  });
});

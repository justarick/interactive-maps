import { describe, expect, it } from "vitest";
import { makeLayer, makeMarker } from "../test/fixtures";
import { isObjectVisible, planLayerDeletion, resolveActiveLayerId, sortLayers, topmostLayerId } from "./layers";

const mapId = "karte";
const staedte = makeLayer(mapId, { name: "Städte", order: 0 });
const quests = makeLayer(mapId, { name: "Questorte", order: 1 });
const byId = (...layers: typeof staedte[]) => new Map(layers.map((l) => [l.id, l]));

describe("isObjectVisible", () => {
  const obj = makeMarker(mapId, staedte.id);

  it("ist sichtbar, wenn Ebene und eigenes Auge an sind", () => {
    expect(isObjectVisible(obj, byId(staedte, quests))).toBe(true);
  });

  it("ist unsichtbar, wenn die Ebene ausgeblendet ist (UND)", () => {
    expect(isObjectVisible(obj, byId({ ...staedte, visible: false }, quests))).toBe(false);
  });

  it("ist unsichtbar, wenn das eigene Auge aus ist", () => {
    expect(isObjectVisible({ ...obj, visible: false }, byId(staedte, quests))).toBe(false);
  });

  it("ist unsichtbar bei einem Verweis auf eine nicht vorhandene Ebene", () => {
    expect(isObjectVisible(makeMarker(mapId, "gibt-es-nicht"), byId(staedte))).toBe(false);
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

describe("topmostLayerId", () => {
  it("wählt die oberste der angegebenen Ebenen", () => {
    expect(topmostLayerId([quests.id, staedte.id], [quests, staedte])).toBe(staedte.id);
  });

  it("überspringt Ebenen, die es nicht gibt", () => {
    expect(topmostLayerId(["weg", quests.id], [staedte, quests])).toBe(quests.id);
  });

  it("nimmt sonst die erste angegebene Ebene", () => {
    expect(topmostLayerId(["weg", "auch-weg"], [staedte])).toBe("weg");
  });
});

describe("planLayerDeletion", () => {
  const a = makeMarker(mapId, staedte.id, { name: "A" });
  const b = makeMarker(mapId, staedte.id, { name: "B" });
  const andere = makeMarker(mapId, quests.id, { name: "andere" });
  const all = [a, b, andere];

  it("Inhalte löschen: löscht alle Objekte der Ebene", () => {
    const plan = planLayerDeletion(staedte.id, all, { mode: "deleteContents" });
    expect(plan.deleted.map((o) => o.name)).toEqual(["A", "B"]);
    expect(plan.updated).toEqual([]);
  });

  it("Verschieben: legt alle Objekte der Ebene auf das Ziel", () => {
    const plan = planLayerDeletion(staedte.id, all, { mode: "moveTo", targetLayerId: quests.id });
    expect(plan.deleted).toEqual([]);
    expect(plan.updated.map((o) => [o.name, o.layerId])).toEqual([
      ["A", quests.id],
      ["B", quests.id],
    ]);
  });

  it("lässt Objekte anderer Ebenen unberührt", () => {
    expect(planLayerDeletion(staedte.id, [andere], { mode: "deleteContents" })).toEqual({ deleted: [], updated: [] });
  });
});

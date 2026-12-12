import { describe, expect, it } from "vitest";
import { makeMap, makeMarker } from "../test/fixtures";
import { highlight, search, searchTerms } from "./search";

describe("search", () => {
  const map = makeMap({ name: "Westmark", world: "Aventurien" });
  const rabenfels = makeMarker(map.id, ["e"], { name: "Rabenfels", description: "Alte Burg der Korvinen." });
  const hafen = makeMarker(map.id, ["e"], { name: "Hafen von Ost" });
  const posten = makeMarker(map.id, ["e"], { name: "Grenzposten bei Rabenfels" });
  const objects = [rabenfels, hafen, posten];

  it("liefert nichts bei leerer Suche", () => {
    expect(search("   ", objects)).toEqual([]);
  });

  it("findet Objekte über den Namen, Namensanfang zuerst", () => {
    expect(search("raben", objects).map((h) => h.name)).toEqual(["Rabenfels", "Grenzposten bei Rabenfels"]);
  });

  it("durchsucht die Kurzbeschreibung nicht", () => {
    expect(search("korvinen", objects)).toEqual([]);
  });

  it("verlangt alle Suchbegriffe (UND)", () => {
    expect(search("hafen ost", objects).map((h) => h.name)).toEqual(["Hafen von Ost"]);
    expect(search("hafen west", objects)).toEqual([]);
  });

  it("durchsucht Kartenname und Welt nur, wenn Karten übergeben werden", () => {
    expect(search("aventurien", objects)).toEqual([]);
    const hits = search("aventurien", objects, { maps: [map] });
    expect(hits.map((h) => [h.kind, h.name, h.world])).toEqual([["map", "Westmark", "Aventurien"]]);
  });

  it("ignoriert Groß-/Kleinschreibung", () => {
    expect(searchTerms("  Burg  KORVINEN ")).toEqual(["burg", "korvinen"]);
  });
});

describe("highlight", () => {
  it("markiert alle Begriffe unabhängig von der Schreibweise", () => {
    expect(highlight("Salz und salzig", ["salz"])).toEqual([
      { text: "Salz", match: true },
      { text: " und ", match: false },
      { text: "salz", match: true },
      { text: "ig", match: false },
    ]);
  });

  it("behandelt Regex-Sonderzeichen wörtlich", () => {
    expect(highlight("a (b) c", ["(b)"]).filter((p) => p.match)).toEqual([{ text: "(b)", match: true }]);
  });
});

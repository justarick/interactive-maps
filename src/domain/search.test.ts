import { describe, expect, it } from "vitest";
import { makeMap, makeMarker } from "../test/fixtures";
import { highlight, noteToPlainText, search, searchTerms } from "./search";

const LINK = "33333333-3333-4333-8333-333333333333";
const nameOf = (id: string) => (id === LINK ? "Hafen von Ost" : undefined);

describe("noteToPlainText", () => {
  it("ersetzt Links durch aktuelle Namen und entfernt Markdown", () => {
    const note = `# Rabenfels\n\n**Burg** nahe [[${LINK}|alt]].\n\n- [x] besucht\n> Zitat\n\n| A | B |\n|---|---|`;
    expect(noteToPlainText(note, nameOf)).toBe("Rabenfels Burg nahe Hafen von Ost. besucht Zitat A B");
  });

  it("nutzt bei toten Links den Rückfall-Namen", () => {
    expect(noteToPlainText(`[[${"4".repeat(8)}-4444-4444-8444-${"4".repeat(12)}|Alt]]`, nameOf)).toBe("Alt");
  });
});

describe("search", () => {
  const map = makeMap({ name: "Westmark", world: "Aventurien" });
  const rabenfels = makeMarker(map.id, ["e"], { name: "Rabenfels", note: "Alte Burg der Korvinen. Der Graf hortet Salz." });
  const hafen = makeMarker(map.id, ["e"], { id: LINK, name: "Hafen von Ost", note: "Umschlagplatz für Salz." });
  const posten = makeMarker(map.id, ["e"], { name: "Grenzposten", note: `Boten aus Rabenfels, nahe [[${LINK}|x]].` });
  const objects = [rabenfels, hafen, posten];

  it("liefert nichts bei leerer Suche", () => {
    expect(search("   ", objects, { nameOf })).toEqual([]);
  });

  it("findet Namen und Notizen, Namens-Treffer zuerst", () => {
    expect(search("raben", objects, { nameOf }).map((h) => h.name)).toEqual(["Rabenfels", "Grenzposten"]);
  });

  it("verlangt alle Suchbegriffe (UND)", () => {
    expect(search("burg korvinen", objects, { nameOf }).map((h) => h.name)).toEqual(["Rabenfels"]);
    expect(search("burg salz fisch", objects, { nameOf })).toEqual([]);
  });

  it("findet verlinkte Namen in Notizen", () => {
    expect(search("hafen", objects, { nameOf }).map((h) => h.name)).toEqual(["Hafen von Ost", "Grenzposten"]);
  });

  it("durchsucht Kartenname und Welt nur, wenn Karten übergeben werden", () => {
    expect(search("aventurien", objects, { nameOf })).toEqual([]);
    const hits = search("aventurien", objects, { nameOf, maps: [map] });
    expect(hits.map((h) => [h.kind, h.name])).toEqual([["map", "Westmark"]]);
  });

  it("erzeugt einen Ausschnitt um den Treffer, ausgerichtet an Wortgrenzen", () => {
    const lang = makeMarker(map.id, ["e"], {
      name: "Lang",
      note: "Ein sehr langer einleitender Text über vieles Unwichtige, bevor schließlich der Drache erwähnt wird und danach noch mehr Text folgt, der nicht mehr in den Ausschnitt passt.",
    });
    const [hit] = search("drache", [lang], { nameOf });
    expect(hit.snippet.startsWith("… ")).toBe(true);
    expect(hit.snippet).toContain("Drache");
    const firstWord = hit.snippet.slice(2).split(" ")[0];
    expect(lang.note.split(" ")).toContain(firstWord);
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

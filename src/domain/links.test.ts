import { describe, expect, it } from "vitest";
import { makeMarker } from "../test/fixtures";
import { findBacklinks, formatLink, linksTo, parseLinks, refreshLinkNames } from "./links";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

describe("parseLinks", () => {
  it("findet Links mit und ohne Namen samt Position", () => {
    const text = `Siehe [[${A}|Rabenfels]] und [[${B}]].`;
    const links = parseLinks(text);
    expect(links.map((l) => [l.id, l.fallbackName])).toEqual([
      [A, "Rabenfels"],
      [B, undefined],
    ]);
    expect(text.slice(links[0].from, links[0].to)).toBe(`[[${A}|Rabenfels]]`);
  });

  it("ignoriert Wiki-Links ohne gültige ID", () => {
    expect(parseLinks("[[Rabenfels]] [[123|x]]")).toEqual([]);
  });
});

describe("formatLink", () => {
  it("entfernt Zeichen, die den Link zerbrechen würden", () => {
    expect(formatLink(A, "Burg | Turm ]")).toBe(`[[${A}|Burg   Turm]]`);
    expect(parseLinks(formatLink(A, "a]]b"))).toHaveLength(1);
  });
});

describe("refreshLinkNames", () => {
  it("setzt aktuelle Namen ein und lässt tote Links unverändert", () => {
    const text = `[[${A}|Alt]] und [[${B}|Gelöscht]]`;
    const names: Record<string, string> = { [A]: "Neu" };
    expect(refreshLinkNames(text, (id) => names[id])).toBe(`[[${A}|Neu]] und [[${B}|Gelöscht]]`);
  });
});

describe("Rückverweise", () => {
  const ziel = makeMarker("karte", ["e"], { id: A, name: "Ziel" });
  const quelle = makeMarker("andere", ["e"], { name: "Quelle", note: `Nach [[${A}|Ziel]]` });
  const selbst = makeMarker("karte", ["e"], { id: B, note: `[[${B}|ich]]` });

  it("linksTo erkennt Links auf eine ID", () => {
    expect(linksTo(quelle.note, A)).toBe(true);
    expect(linksTo(quelle.note, B)).toBe(false);
  });

  it("findBacklinks liefert verlinkende Objekte (kartenübergreifend), ohne Selbstverweise", () => {
    expect(findBacklinks([ziel, quelle, selbst], A)).toEqual([quelle]);
    expect(findBacklinks([ziel, quelle, selbst], B)).toEqual([]);
  });
});

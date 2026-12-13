import { describe, expect, it } from "vitest";
import { suggestName, suggestNumberedName } from "./naming";

describe("suggestName (Marker/Region)", () => {
  it("schlägt den Grundnamen vor, solange er frei ist", () => {
    expect(suggestName("Marker", [])).toBe("Marker");
    expect(suggestName("Marker", ["Region", "Marker 2"])).toBe("Marker");
  });

  it("nummeriert ab 2, wenn der Grundname vergeben ist", () => {
    expect(suggestName("Marker", ["Marker"])).toBe("Marker 2");
    expect(suggestName("Marker", ["Marker", "Marker 2"])).toBe("Marker 3");
  });

  it("nimmt die kleinste freie Zahl", () => {
    expect(suggestName("Region", ["Region", "Region 3"])).toBe("Region 2");
  });
});

describe("suggestNumberedName (Ebenen)", () => {
  it("nummeriert immer, beginnend bei 1", () => {
    expect(suggestNumberedName("Ebene", [])).toBe("Ebene 1");
    expect(suggestNumberedName("Ebene", ["Ebene 1"])).toBe("Ebene 2");
  });

  it("ignoriert den unnummerierten Grundnamen (Regression: neue Ebenen hießen „Ebene“)", () => {
    expect(suggestNumberedName("Ebene", ["Ebene 1", "Städte"])).toBe("Ebene 2");
  });

  it("füllt Lücken auf", () => {
    expect(suggestNumberedName("Ebene", ["Ebene 1", "Ebene 3"])).toBe("Ebene 2");
  });
});

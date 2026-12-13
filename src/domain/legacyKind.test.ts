import { describe, expect, it } from "vitest";
import { legacyKind } from "./legacyKind";

describe("legacyKind", () => {
  it("macht aus dem alten Objekttyp „area“ eine Region", () => {
    expect(legacyKind("area")).toBe("region");
  });

  it("lässt aktuelle und unbekannte Objekttypen unverändert", () => {
    expect(legacyKind("marker")).toBe("marker");
    expect(legacyKind("region")).toBe("region");
    expect(legacyKind("anders")).toBe("anders");
  });
});

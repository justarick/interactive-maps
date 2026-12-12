import { describe, expect, it } from "vitest";
import { isStartOfWork } from "./session";

describe("isStartOfWork", () => {
  it("ist ein Start im ersten Tab, der noch nicht begrüßt wurde", () => {
    expect(isStartOfWork({ greetedInTab: false, otherTabOpen: false })).toBe(true);
  });

  it("ist kein Start, wenn schon ein anderer Tab der App offen ist (z. B. Spieler-Ansicht)", () => {
    expect(isStartOfWork({ greetedInTab: false, otherTabOpen: true })).toBe(false);
  });

  it("ist kein Start beim Neuladen eines bereits begrüßten Tabs", () => {
    expect(isStartOfWork({ greetedInTab: true, otherTabOpen: false })).toBe(false);
  });
});

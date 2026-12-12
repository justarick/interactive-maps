import { describe, expect, it } from "vitest";
import { makeLayer, makeMarker } from "../test/fixtures";
import { isVisibleToPlayers, parseMessage, playerVisibilitySummary, statusText } from "./presentation";

describe("isVisibleToPlayers", () => {
  const shown = makeLayer("m", { playerVisible: true });
  const hidden = makeLayer("m", { playerVisible: false });
  const byId = new Map([shown, hidden].map((l) => [l.id, l]));

  it("verlangt Ebene UND Objekt „für Spieler“", () => {
    expect(isVisibleToPlayers(makeMarker("m", shown.id, { playerVisible: true }), byId)).toBe(true);
    expect(isVisibleToPlayers(makeMarker("m", shown.id, { playerVisible: false }), byId)).toBe(false);
    expect(isVisibleToPlayers(makeMarker("m", hidden.id, { playerVisible: true }), byId)).toBe(false);
  });

  it("hängt nicht von den Augen des Spielleiters ab", () => {
    const eyeOff = new Map([[shown.id, { ...shown, visible: false }]]);
    expect(isVisibleToPlayers(makeMarker("m", shown.id, { playerVisible: true, visible: false }), eyeOff)).toBe(true);
  });

  it("ist bei einer unbekannten Ebene verborgen", () => {
    expect(isVisibleToPlayers(makeMarker("m", "weg", { playerVisible: true }), byId)).toBe(false);
  });
});

describe("parseMessage", () => {
  const rect = { x0: 0.1, y0: 0.2, x1: 0.6, y1: 0.7 };

  it("erkennt gültige Nachrichten", () => {
    expect(parseMessage({ type: "show", mapId: "a", rect })).toEqual({ type: "show", mapId: "a", rect });
    expect(parseMessage({ type: "darken" })).toEqual({ type: "darken" });
    expect(parseMessage({ type: "ping" })).toEqual({ type: "ping" });
    expect(parseMessage({ type: "moved" })).toEqual({ type: "moved" });
    expect(parseMessage({ type: "reveal", fallback: { mapId: "a", rect } })).toEqual({
      type: "reveal",
      fallback: { mapId: "a", rect },
    });
    expect(parseMessage({ type: "status", state: { mode: "map", mapId: "a" } })).toEqual({
      type: "status",
      state: { mode: "map", mapId: "a" },
    });
    expect(parseMessage({ type: "status", state: { mode: "dark" } })).toEqual({ type: "status", state: { mode: "dark" } });
    expect(parseMessage({ type: "status", state: null })).toEqual({ type: "status", state: null });
  });

  it("verwirft Unbekanntes und Unvollständiges", () => {
    expect(parseMessage(null)).toBeNull();
    expect(parseMessage("show")).toBeNull();
    expect(parseMessage({ type: "unbekannt" })).toBeNull();
    expect(parseMessage({ type: "show", mapId: "a" })).toBeNull();
    expect(parseMessage({ type: "show", mapId: "a", rect: { x0: "0" } })).toBeNull();
    expect(parseMessage({ type: "reveal" })).toBeNull();
    expect(parseMessage({ type: "status", state: { mode: "map" } })).toBeNull();
  });
});

describe("statusText", () => {
  const nameOf = (id: string) => (id === "w" ? "Westmark" : undefined);

  it("beschreibt, was die Spieler sehen", () => {
    expect(statusText(null, nameOf)).toBe("Keine Spieleransicht offen");
    expect(statusText({ mode: "dark" }, nameOf)).toBe("Spieler sehen: dunkel");
    expect(statusText({ mode: "map", mapId: "w" }, nameOf)).toBe("Spieler sehen: Westmark");
    expect(statusText({ mode: "map", mapId: "x" }, nameOf)).toBe("Spieler sehen: unbekannte Karte");
  });
});

describe("playerVisibilitySummary", () => {
  const layer = (playerVisible: boolean) => makeLayer("m", { playerVisible });
  const marker = (playerVisible: boolean) => makeMarker("m", "l", { playerVisible });

  it("„all“, wenn alle Ebenen und Objekte freigegeben sind", () => {
    expect(playerVisibilitySummary([layer(true)], [marker(true)])).toBe("all");
  });

  it("„none“, wenn nichts freigegeben ist", () => {
    expect(playerVisibilitySummary([layer(false)], [marker(false)])).toBe("none");
  });

  it("„some“ im Mischzustand, auch zwischen Ebene und Objekt", () => {
    expect(playerVisibilitySummary([layer(true)], [marker(false)])).toBe("some");
    expect(playerVisibilitySummary([layer(false), layer(true)], [])).toBe("some");
  });
});

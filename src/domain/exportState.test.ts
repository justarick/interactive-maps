import { describe, expect, it } from "vitest";
import { countsAsChange, exportFileName, exportStatus, formatAgo, deviceStandAt, formatStandDate, isExportOlderThanDevice } from "./exportState";

describe("countsAsChange", () => {
  it("zählt, was die Darstellung verändert: Inhalte und Sichtbarkeit", () => {
    expect(countsAsChange("content")).toBe(true);
    expect(countsAsChange("visibility")).toBe(true);
  });

  it("zählt Ebenen-Reihenfolge und aktive Ebene nicht", () => {
    expect(countsAsChange("layerOrder")).toBe(false);
    expect(countsAsChange("activeLayer")).toBe(false);
  });
});

describe("exportStatus", () => {
  const T1 = "2026-12-12T10:00:00.000Z";
  const T2 = "2026-12-12T11:00:00.000Z";

  it("ohne Daten: leer, unabhängig von früheren Exporten", () => {
    expect(exportStatus({ hasData: false, lastExportAt: T1 })).toEqual({ kind: "empty" });
  });

  it("Daten, aber nie exportiert", () => {
    expect(exportStatus({ hasData: true })).toEqual({ kind: "never" });
    expect(exportStatus({ hasData: true, lastChangeAt: T1 })).toEqual({ kind: "never" });
  });

  it("exportiert, solange keine Änderung danach kam", () => {
    expect(exportStatus({ hasData: true, lastExportAt: T2 })).toEqual({ kind: "exported", at: T2 });
    expect(exportStatus({ hasData: true, lastExportAt: T2, lastChangeAt: T1 })).toEqual({ kind: "exported", at: T2 });
  });

  it("Änderung nach dem Export: nicht exportierte Änderungen", () => {
    expect(exportStatus({ hasData: true, lastExportAt: T1, lastChangeAt: T2 })).toEqual({ kind: "changed", at: T1 });
  });
});

describe("formatAgo", () => {
  const now = new Date("2026-12-12T12:00:00Z");
  const ago = (ms: number) => formatAgo(new Date(now.getTime() - ms), now);
  const MIN = 60_000;

  it.each([
    [30 * 1000, "gerade eben"],
    [5 * MIN, "vor 5 Min."],
    [59 * MIN, "vor 59 Min."],
    [2 * 60 * MIN, "vor 2 Std."],
    [24 * 60 * MIN, "vor 1 Tag"],
    [3 * 24 * 60 * MIN, "vor 3 Tagen"],
  ])("%i ms → %s", (ms, text) => {
    expect(ago(ms)).toBe(text);
  });
});

describe("exportFileName", () => {
  it("enthält Datum und Uhrzeit in Ortszeit, zweistellig aufgefüllt", () => {
    expect(exportFileName(new Date(2026, 0, 5, 9, 7))).toBe("interactive-maps-export-2026-01-05-0907.zip");
    expect(exportFileName(new Date(2026, 11, 12, 14, 30))).toBe("interactive-maps-export-2026-12-12-1430.zip");
  });
});

describe("Stand dieses Geräts (Backlog 0005)", () => {
  const exported = "2026-12-10T20:00:00.000Z";
  const changed = "2026-12-11T20:00:00.000Z";

  it("ist der spätere von letztem Export und letzter Änderung", () => {
    expect(deviceStandAt({ hasData: true })).toBeUndefined();
    expect(deviceStandAt({ hasData: true, lastExportAt: exported })).toBe(exported);
    expect(deviceStandAt({ hasData: true, lastExportAt: exported, lastChangeAt: changed })).toBe(changed);
    expect(deviceStandAt({ hasData: true, lastExportAt: changed, lastChangeAt: exported })).toBe(changed);
  });

  it("ein Export ist älter, wenn er vor dem Stand dieses Geräts liegt", () => {
    const state = { hasData: true, lastExportAt: exported, lastChangeAt: changed };
    expect(isExportOlderThanDevice("2026-12-11T10:00:00.000Z", state)).toBe(true);
    expect(isExportOlderThanDevice(changed, state)).toBe(false);
    expect(isExportOlderThanDevice("2026-12-12T10:00:00.000Z", state)).toBe(false);
  });

  it("derselbe Export noch einmal ist nicht älter", () => {
    expect(isExportOlderThanDevice(exported, { hasData: true, lastExportAt: exported })).toBe(false);
  });

  it("ohne Stand (nie exportiert, nie geändert) gibt es keine Warnung", () => {
    expect(isExportOlderThanDevice(exported, { hasData: true })).toBe(false);
  });

  it("formatiert kurz mit Tag, Monat und Uhrzeit", () => {
    expect(formatStandDate(new Date(2026, 11, 12, 21, 40).toISOString())).toBe("12.12., 21:40");
  });
});

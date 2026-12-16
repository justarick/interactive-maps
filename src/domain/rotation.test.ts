import { describe, expect, it } from "vitest";
import { normalizeRotation, rotatedSize, rotatePoint, ROTATIONS, turn, unrotatePoint } from "./rotation";

describe("turn", () => {
  it("dreht rechts im Uhrzeigersinn und links dagegen, jeweils um 90°", () => {
    expect(turn(0, "right")).toBe(90);
    expect(turn(270, "right")).toBe(0);
    expect(turn(0, "left")).toBe(270);
    expect(turn(90, "left")).toBe(0);
  });

  it("ergibt nach vier Schritten in eine Richtung wieder die Ausgangslage", () => {
    let r = turn(turn(turn(turn(180, "left"), "left"), "left"), "left");
    expect(r).toBe(180);
    r = turn(turn(turn(turn(90, "right"), "right"), "right"), "right");
    expect(r).toBe(90);
  });
});

describe("normalizeRotation", () => {
  it("übernimmt gültige Winkel", () => {
    for (const r of ROTATIONS) expect(normalizeRotation(r)).toBe(r);
  });

  it("macht aus Fehlendem und Unbekanntem 0°", () => {
    expect(normalizeRotation(undefined)).toBe(0);
    expect(normalizeRotation(45)).toBe(0);
    expect(normalizeRotation("90")).toBe(0);
  });
});

describe("rotatedSize", () => {
  it("tauscht Breite und Höhe bei 90° und 270°", () => {
    expect(rotatedSize(1600, 1000, 0)).toEqual({ width: 1600, height: 1000 });
    expect(rotatedSize(1600, 1000, 90)).toEqual({ width: 1000, height: 1600 });
    expect(rotatedSize(1600, 1000, 180)).toEqual({ width: 1600, height: 1000 });
    expect(rotatedSize(1600, 1000, 270)).toEqual({ width: 1000, height: 1600 });
  });
});

describe("rotatePoint", () => {
  it("bringt die Ecke oben links an die richtige Stelle", () => {
    const topLeft = { x: 0, y: 0 };
    expect(rotatePoint(topLeft, 0)).toEqual({ x: 0, y: 0 });
    expect(rotatePoint(topLeft, 90)).toEqual({ x: 1, y: 0 });
    expect(rotatePoint(topLeft, 180)).toEqual({ x: 1, y: 1 });
    expect(rotatePoint(topLeft, 270)).toEqual({ x: 0, y: 1 });
  });

  it("entspricht zweimal 90° einer Drehung um 180°", () => {
    const p = { x: 0.2, y: 0.7 };
    expect(rotatePoint(rotatePoint(p, 90), 90)).toEqual(rotatePoint(p, 180));
  });

  it("wird von unrotatePoint für jeden Winkel aufgehoben", () => {
    const p = { x: 0.25, y: 0.75 };
    for (const r of ROTATIONS) expect(unrotatePoint(rotatePoint(p, r), r)).toEqual(p);
  });
});

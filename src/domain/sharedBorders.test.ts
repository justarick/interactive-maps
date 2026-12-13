import { describe, expect, it } from "vitest";
import type { MapObject, Point } from "../data/types";
import {
  applyRingEdit,
  canonicalize,
  diffRing,
  insertOnEdge,
  isDegenerate,
  linkNewRing,
  rectangleToPolygon,
  regionNeighbors,
  sharedVertices,
  type Neighbor,
} from "./sharedBorders";

const p = (x: number, y: number): Point => ({ x, y });

// Zwei Quadrate, die sich die Kante x = 0.5 teilen.
const left = [p(0.1, 0.1), p(0.5, 0.1), p(0.5, 0.5), p(0.1, 0.5)];
const right = [p(0.5, 0.1), p(0.9, 0.1), p(0.9, 0.5), p(0.5, 0.5)];
const nb = (id: string, points: Point[], visible = true): Neighbor => ({ id, points, visible });

describe("canonicalize", () => {
  it("ersetzt fast gleiche Punkte durch den bekannten Punkt", () => {
    const known = [p(0.5, 0.1)];
    expect(canonicalize([p(0.5 + 1e-12, 0.1 - 1e-12), p(0.3, 0.3)], known)).toEqual([p(0.5, 0.1), p(0.3, 0.3)]);
  });

  it("lässt Punkte mit spürbarem Abstand unverändert", () => {
    expect(canonicalize([p(0.501, 0.1)], [p(0.5, 0.1)])).toEqual([p(0.501, 0.1)]);
  });
});

describe("diffRing", () => {
  it("erkennt eine verschobene Ecke", () => {
    const after = [...left];
    after[2] = p(0.6, 0.6);
    expect(diffRing(left, after)).toEqual({ type: "move", index: 2, from: p(0.5, 0.5), to: p(0.6, 0.6) });
  });

  it("erkennt eine eingefügte Ecke samt ihrer Nachbarecken", () => {
    const after = [left[0], left[1], p(0.5, 0.3), left[2], left[3]];
    expect(diffRing(left, after)).toEqual({ type: "insert", point: p(0.5, 0.3), prev: left[1], next: left[2] });
  });

  it("erkennt eine Ecke, die am Ende auf der schließenden Kante eingefügt wurde", () => {
    const after = [...left, p(0.1, 0.3)];
    expect(diffRing(left, after)).toEqual({ type: "insert", point: p(0.1, 0.3), prev: left[3], next: left[0] });
  });

  it("erkennt eine entfernte Ecke und keine Änderung", () => {
    expect(diffRing(left, [left[0], left[2], left[3]])).toEqual({ type: "remove", point: left[1] });
    expect(diffRing(left, [...left])).toEqual({ type: "none" });
  });
});

describe("insertOnEdge", () => {
  it("fügt einen Punkt auf einer Kante als Ecke ein", () => {
    expect(insertOnEdge(right, p(0.5, 0.3))).toEqual([p(0.5, 0.1), p(0.9, 0.1), p(0.9, 0.5), p(0.5, 0.5), p(0.5, 0.3)]);
  });

  it("ändert nichts, wenn der Punkt neben der Kante oder schon auf einer Ecke liegt", () => {
    expect(insertOnEdge(right, p(0.49, 0.3))).toBeNull();
    expect(insertOnEdge(right, p(0.5, 0.1))).toBeNull();
  });
});

describe("applyRingEdit", () => {
  it("zieht beim Verschieben einer gemeinsamen Ecke den Nachbarn mit", () => {
    const after = [...left];
    after[2] = p(0.55, 0.6);
    const result = applyRingEdit(left, after, [nb("r", right)], true);
    expect(result.points[2]).toEqual(p(0.55, 0.6));
    expect(result.neighbors.r).toEqual([p(0.5, 0.1), p(0.9, 0.1), p(0.9, 0.5), p(0.55, 0.6)]);
  });

  it("zieht auch einen ausgeblendeten Nachbarn mit", () => {
    const after = [...left];
    after[2] = p(0.55, 0.6);
    expect(applyRingEdit(left, after, [nb("r", right, false)], true).neighbors.r?.[3]).toEqual(p(0.55, 0.6));
  });

  it("löst die Ecke, wenn das Einrasten aus ist", () => {
    const after = [...left];
    after[2] = p(0.55, 0.6);
    expect(applyRingEdit(left, after, [nb("r", right)], false).neighbors).toEqual({});
  });

  it("fügt einen neuen Punkt auf einer gemeinsamen Kante auch beim Nachbarn ein", () => {
    const after = [left[0], left[1], p(0.5, 0.3), left[2], left[3]];
    const result = applyRingEdit(left, after, [nb("r", right)], true);
    expect(result.neighbors.r).toEqual([p(0.5, 0.1), p(0.9, 0.1), p(0.9, 0.5), p(0.5, 0.5), p(0.5, 0.3)]);
  });

  it("fügt keinen Punkt beim Nachbarn ein, wenn die Kante nicht gemeinsam ist", () => {
    const after = [left[0], p(0.3, 0.1), left[1], left[2], left[3]];
    expect(applyRingEdit(left, after, [nb("r", right)], true).neighbors).toEqual({});
  });

  it("entfernt eine gemeinsame Ecke auch in den Nachbarn, auch in ausgeblendeten", () => {
    const after = [left[0], left[1], left[3]];
    const result = applyRingEdit(left, after, [nb("r", right, false)], true);
    expect(result.points).toEqual(after);
    expect(result.neighbors.r).toEqual([p(0.5, 0.1), p(0.9, 0.1), p(0.9, 0.5)]);
  });

  it("lässt einen Nachbarn mit weniger als drei Ecken zurück, wenn er nur so wenige hatte", () => {
    const triangle = [p(0.5, 0.1), p(0.8, 0.3), p(0.5, 0.5)];
    const after = [left[0], left[1], left[3]];
    const result = applyRingEdit(left, after, [nb("t", triangle)], true);
    expect(result.neighbors.t).toEqual([p(0.5, 0.1), p(0.8, 0.3)]);
    expect(isDegenerate(result.neighbors.t)).toBe(true);
  });

  it("entfernt eine gemeinsame Ecke nur in der bearbeiteten Region, wenn das Einrasten aus ist", () => {
    const after = [left[0], left[1], left[3]];
    expect(applyRingEdit(left, after, [nb("r", right)], false).neighbors).toEqual({});
  });

  it("macht eine auf eine fremde Ecke gezogene Ecke exakt gleich", () => {
    const other = [p(0.6, 0.6), p(0.8, 0.6), p(0.8, 0.8)];
    const after = [...left];
    after[2] = p(0.6 + 1e-13, 0.6 - 1e-13);
    expect(applyRingEdit(left, after, [nb("o", other)], true).points[2]).toEqual(p(0.6, 0.6));
  });

  it("gibt dem Nachbarn eine Ecke, wenn eine Ecke auf seiner Kante einrastet", () => {
    const other = [p(0.6, 0.6), p(0.8, 0.6), p(0.8, 0.8)];
    const after = [...left];
    after[2] = p(0.7, 0.6);
    expect(applyRingEdit(left, after, [nb("o", other)], true).neighbors.o).toEqual([
      p(0.6, 0.6),
      p(0.7, 0.6),
      p(0.8, 0.6),
      p(0.8, 0.8),
    ]);
  });

  it("verbindet sich nicht neu mit ausgeblendeten Regionen", () => {
    const other = [p(0.6, 0.6), p(0.8, 0.6), p(0.8, 0.8)];
    const after = [...left];
    after[2] = p(0.7, 0.6);
    expect(applyRingEdit(left, after, [nb("o", other, false)], true).neighbors).toEqual({});
  });

  it("hält unveränderte Ecken exakt, auch nach einer ungenauen Umrechnung", () => {
    const after = left.map((q) => p(q.x + 1e-15, q.y - 1e-15));
    after[0] = p(0.05, 0.05);
    const result = applyRingEdit(left, after, [nb("r", right)], true);
    expect(result.points.slice(1)).toEqual(left.slice(1));
    expect(result.neighbors).toEqual({});
  });
});

describe("linkNewRing", () => {
  it("macht eingerastete Ecken exakt gleich und gibt Nachbarn Ecken auf ihren Kanten", () => {
    const drawn = [p(0.5 + 1e-13, 0.5), p(0.5, 0.3), p(0.3, 0.7)];
    const result = linkNewRing(drawn, [nb("r", right)]);
    expect(result.points[0]).toEqual(p(0.5, 0.5));
    expect(result.neighbors.r).toEqual([p(0.5, 0.1), p(0.9, 0.1), p(0.9, 0.5), p(0.5, 0.5), p(0.5, 0.3)]);
  });

  it("verbindet sich nicht mit ausgeblendeten Regionen", () => {
    const result = linkNewRing([p(0.5, 0.3), p(0.3, 0.3), p(0.3, 0.6)], [nb("r", right, false)]);
    expect(result.neighbors).toEqual({});
  });
});

describe("sharedVertices", () => {
  it("markiert Ecken, die ein Nachbar ebenfalls hat", () => {
    expect(sharedVertices(left, [nb("r", right)])).toEqual([false, true, true, false]);
  });
});

describe("rectangleToPolygon", () => {
  it("macht aus einem Rechteck die vier Ecken seines Rahmens", () => {
    expect(rectangleToPolygon([p(0.2, 0.6), p(0.2, 0.1), p(0.7, 0.1), p(0.7, 0.6)])).toEqual([
      p(0.2, 0.6),
      p(0.2, 0.1),
      p(0.7, 0.1),
      p(0.7, 0.6),
    ]);
    expect(rectangleToPolygon([p(0.7, 0.1), p(0.2, 0.6)])).toEqual([p(0.2, 0.6), p(0.2, 0.1), p(0.7, 0.1), p(0.7, 0.6)]);
  });
});

describe("regionNeighbors", () => {
  it("liefert nur Polygone derselben Ebene, ohne das bearbeitete Objekt", () => {
    const base = { mapId: "m", name: "", color: "", visible: true, playerVisible: false, description: "", createdAt: 0, updatedAt: 0, fillOpacity: 0.3 };
    const objects = [
      { ...base, id: "a", kind: "region", layerId: "l", shape: { type: "polygon", points: left } },
      { ...base, id: "b", kind: "region", layerId: "l", shape: { type: "polygon", points: right }, visible: false },
      { ...base, id: "c", kind: "region", layerId: "l", shape: { type: "circle", center: p(0.5, 0.5), radius: 0.1 } },
      { ...base, id: "d", kind: "region", layerId: "anders", shape: { type: "polygon", points: right } },
      { ...base, id: "e", kind: "marker", layerId: "l", position: p(0.5, 0.5), icon: "pin" },
    ] as MapObject[];
    expect(regionNeighbors(objects, "l", "a", (o) => o.visible)).toEqual([nb("b", right, false)]);
  });
});

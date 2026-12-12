import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { headingSlug } from "./headings";

describe("headingSlug", () => {
  it("bildet Anker wie GitHub, Umlaute bleiben", () => {
    expect(headingSlug("Ebene löschen")).toBe("ebene-löschen");
    expect(headingSlug("Ein- und Ausblenden")).toBe("ein--und-ausblenden");
    expect(headingSlug("Karte bearbeiten, Bild austauschen, Karte löschen")).toBe(
      "karte-bearbeiten-bild-austauschen-karte-löschen",
    );
  });

  it("jeder Anker-Link im Benutzerhandbuch zeigt auf eine vorhandene Überschrift", () => {
    const handbook = fs.readFileSync(path.resolve(__dirname, "../../docs/benutzerhandbuch.md"), "utf8");
    const withoutCode = handbook.replace(/```[\s\S]*?```/g, "");
    const slugs = new Set([...withoutCode.matchAll(/^#{1,4}\s+(.+)$/gm)].map((m) => headingSlug(m[1])));
    const anchors = [...withoutCode.matchAll(/\]\(#([^)]+)\)/g)].map((m) => m[1]);
    expect(anchors.length).toBeGreaterThan(10);
    expect(anchors.filter((a) => !slugs.has(a))).toEqual([]);
    expect(slugs.has("datensicherung")).toBe(true); // Ziel aus dem Willkommens-Dialog
  });
});

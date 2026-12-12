import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { describe, expect, it, vi } from "vitest";
import { makeArea, makeMarker, seedMap } from "../test/fixtures";
import { APP_VERSION } from "../version";
import { db } from "./db";
import { readExportState, recordChange } from "./exportState";
import { applyImport, exportAll, FORMAT, readImport, slugify } from "./transfer";

// createImageBitmap/OffscreenCanvas gibt es in Node nicht: Bildaufbereitung durch Attrappe ersetzen.
vi.mock("./maps", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./maps")>()),
  prepareImage: vi.fn(async (file: Blob) => ({
    file,
    thumbnail: new Blob(["vorschau"], { type: "image/webp" }),
    width: 1600,
    height: 1000,
  })),
}));

/** Zwei Karten: Westmark (Rabenfels → Hafen) und Ostreich (Grenzposten → Rabenfels, verlinkte Karte Westmark). */
async function seedWorld() {
  const west = await seedMap({ name: "Westmark", layerNames: ["Städte", "Geheim"] });
  const ost = await seedMap({ name: "Ostreich" });
  const hafen = makeMarker(west.map.id, [west.layers[0].id], { name: "Hafen von Ost", note: "Salz." });
  const rabenfels = makeArea(west.map.id, [west.layers[0].id, west.layers[1].id], {
    name: "Rabenfels",
    note: `# Burg\n\nNahe [[${hafen.id}|Hafen von Ost]].`,
  });
  const posten = makeMarker(ost.map.id, [ost.layers[0].id], {
    name: "Grenzposten",
    note: `Boten aus [[${rabenfels.id}|Rabenfels]].`,
    linkedMapId: west.map.id,
  });
  const leer = makeMarker(west.map.id, [west.layers[0].id], { name: "Ohne Notiz" });
  await db.objects.bulkAdd([hafen, rabenfels, posten, leer]);
  return { west, ost, hafen, rabenfels, posten, leer };
}

const sortById = <T extends { id: string }>(xs: T[]) => [...xs].sort((a, b) => a.id.localeCompare(b.id));
const clearAll = () => Promise.all(db.tables.map((t) => t.clear()));

describe("slugify", () => {
  it("erzeugt dateinamentaugliche Namen", () => {
    expect(slugify("Nebelmoor (Übersicht) – Süd")).toBe("nebelmoor-uebersicht-sued");
    expect(slugify("Café Ölmühle")).toBe("cafe-oelmuehle");
    expect(slugify("!!!")).toBe("unbenannt");
  });
});

describe("exportAll", () => {
  it("exportiert alle Karten mit Manifest, map.json, Bild und Notizen als .md", async () => {
    const { west, rabenfels, leer } = await seedWorld();
    const { blob, exportedAt } = await exportAll();
    const zip = await JSZip.loadAsync(blob);
    const manifest = JSON.parse(await zip.file("manifest.json")!.async("string"));
    expect(manifest).toMatchObject({ format: FORMAT, version: 1, appVersion: APP_VERSION, exportedAt });
    expect(manifest.maps).toHaveLength(2);

    const folder = manifest.maps.find((m: { id: string }) => m.id === west.map.id).folder;
    expect(folder).toMatch(/^maps\/westmark-[0-9a-f]{8}$/);
    const data = JSON.parse(await zip.file(`${folder}/map.json`)!.async("string"));
    expect(data.layers.map((l: { name: string }) => l.name)).toEqual(["Städte", "Geheim"]);
    expect(data.objects.every((o: object) => !("note" in o))).toBe(true);
    expect(data.objects.find((o: { id: string }) => o.id === leer.id).noteFile).toBeUndefined();

    const noteFile = data.objects.find((o: { id: string }) => o.id === rabenfels.id).noteFile;
    expect(await zip.file(`${folder}/${noteFile}`)!.async("string")).toBe(rabenfels.note);
    expect(zip.file(`${folder}/image.png`)).not.toBeNull();
  });
});

describe("readImport", () => {
  it("liest einen Export vollständig zurück, ohne etwas zu speichern", async () => {
    const { west, rabenfels } = await seedWorld();
    const { blob, exportedAt } = await exportAll();
    await clearAll();
    const pkg = await readImport(blob);
    expect(pkg.exportedAt).toBe(exportedAt);
    expect(pkg.maps).toHaveLength(2);
    const w = pkg.maps.find((m) => m.map.id === west.map.id)!;
    expect(w.objects.find((o) => o.id === rabenfels.id)?.note).toBe(rabenfels.note);
    expect(await w.image.text()).toBe("bild");
    expect(await db.maps.count()).toBe(0);
  });

  it.each([
    ["keine ZIP-Datei", () => new Blob(["kein zip"]), "keine gültige ZIP"],
    ["ZIP ohne Manifest", async () => { const z = new JSZip(); z.file("a.txt", "x"); return z.generateAsync({ type: "blob" }); }, "manifest.json"],
    ["fremdes Format", async () => { const z = new JSZip(); z.file("manifest.json", JSON.stringify({ format: "anders", version: 1, maps: [] })); return z.generateAsync({ type: "blob" }); }, "kein Export"],
    ["neuere Version", async () => { const z = new JSZip(); z.file("manifest.json", JSON.stringify({ format: FORMAT, version: 99, maps: [{}] })); return z.generateAsync({ type: "blob" }); }, "neuer"],
  ])("lehnt %s mit verständlicher Meldung ab", async (_name, make, message) => {
    await expect(readImport(await make())).rejects.toThrow(message);
  });

  it("lehnt Objekte ohne vorhandene Ebene ab", async () => {
    await seedWorld();
    const zip = await JSZip.loadAsync((await exportAll()).blob);
    const mapJsonPath = Object.keys(zip.files).find((f) => f.endsWith("map.json"))!;
    const data = JSON.parse(await zip.file(mapJsonPath)!.async("string"));
    data.objects[0].layerIds = ["gibt-es-nicht"];
    zip.file(mapJsonPath, JSON.stringify(data));
    await expect(readImport(await zip.generateAsync({ type: "blob" }))).rejects.toThrow("keiner vorhandenen Ebene");
  });
});

describe("applyImport", () => {
  it("Rundreise in eine leere Datenbank ergibt denselben Inhalt", async () => {
    await seedWorld();
    const before = { objects: await db.objects.toArray(), layers: await db.layers.toArray() };
    const { blob } = await exportAll();
    await clearAll();

    expect(await applyImport(await readImport(blob))).toEqual({ maps: 2 });

    expect(sortById(await db.objects.toArray())).toEqual(sortById(before.objects));
    expect(sortById(await db.layers.toArray())).toEqual(sortById(before.layers));
    expect(await db.images.count()).toBe(4); // Bild + neu erzeugte Vorschau je Karte
  });

  it("ersetzt alle vorhandenen Daten, auch Karten, die nicht im Export stecken", async () => {
    const { west, posten } = await seedWorld();
    const { blob } = await exportAll();
    const neu = await seedMap({ name: "Erst nach dem Export angelegt" });
    await db.objects.update(posten.id, { name: "Lokal umbenannt" });

    await applyImport(await readImport(blob));

    expect(await db.maps.get(neu.map.id)).toBeUndefined();
    expect((await db.objects.get(posten.id))?.name).toBe("Grenzposten");
    expect(await db.maps.count()).toBe(2);
    expect(await db.images.count()).toBe(4); // keine verwaisten Bilder
    expect((await db.maps.get(west.map.id))?.name).toBe("Westmark");
  });

  it("setzt den Exportstatus auf den eingespielten Export", async () => {
    await seedWorld();
    const { blob, exportedAt } = await exportAll();
    await recordChange("content");

    await applyImport(await readImport(blob));

    expect(await readExportState()).toEqual({ hasData: true, lastExportAt: exportedAt, lastChangeAt: undefined });
  });
});

describe("Fortschritt", () => {
  type Step = { percent: number; label: string };
  const isMonotonic = (steps: Step[]) => steps.every((s, i) => i === 0 || s.percent >= steps[i - 1].percent);

  it("Export meldet steigenden Fortschritt bis 100 % mit den Datensätzen", async () => {
    await seedWorld();
    const steps: Step[] = [];
    await exportAll((p) => steps.push(p));

    expect(isMonotonic(steps)).toBe(true);
    expect(steps.at(-1)).toEqual({ percent: 100, label: "Export abgeschlossen" });
    const labels = steps.map((s) => s.label);
    expect(labels).toContain("Westmark · wird gelesen");
    expect(labels).toContain("Westmark · Notiz „Rabenfels“");
    expect(labels).toContain("Ostreich · Kartenbild");
  });

  it("Lesen und Speichern beim Import melden je 0–100 % mit den Datensätzen", async () => {
    await seedWorld();
    const { blob } = await exportAll();
    const read: Step[] = [];
    const pkg = await readImport(blob, (p) => read.push(p));
    const applied: Step[] = [];
    await applyImport(pkg, (p) => applied.push(p));

    for (const steps of [read, applied]) {
      expect(isMonotonic(steps)).toBe(true);
      expect(steps.at(-1)?.percent).toBe(100);
    }
    expect(read.map((s) => s.label)).toContain("Westmark · Notiz „Hafen von Ost“");
    expect(applied.map((s) => s.label)).toEqual(
      expect.arrayContaining(["Westmark · Vorschaubild", "Ostreich · Vorschaubild", "Daten werden gespeichert"]),
    );
  });
});

describe("Kompatibilität", () => {
  const fixture = path.resolve(__dirname, "../../e2e/fixtures/export-v1.zip");

  it("importiert den dauerhaft abgelegten Export im Format v1 (ohne appVersion) und ersetzt alles", async () => {
    await seedMap({ name: "Wird ersetzt" });
    const pkg = await readImport(new Blob([fs.readFileSync(fixture)]));
    expect(pkg.appVersion).toBeUndefined();
    const result = await applyImport(pkg);
    expect(result.maps).toBe(pkg.maps.length);
    expect((await db.maps.toArray()).map((m) => m.name).sort()).toEqual(["Burg Rabenfels", "Westmark"]);
    const notes = (await db.objects.toArray()).map((o) => o.note).join("\n");
    expect(notes).toMatch(/\[\[[0-9a-f-]{36}\|/);
  });
});

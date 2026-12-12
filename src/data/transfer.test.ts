import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { describe, expect, it, vi } from "vitest";
import { makeArea, makeMarker, seedMap } from "../test/fixtures";
import { db } from "./db";
import { APP_VERSION } from "../version";
import { applyImport, exportMaps, FORMAT, readImport, slugify } from "./transfer";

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

async function exportAll(): Promise<Blob> {
  return exportMaps((await db.maps.toArray()).map((m) => m.id));
}

describe("slugify", () => {
  it("erzeugt dateinamentaugliche Namen", () => {
    expect(slugify("Nebelmoor (Übersicht) – Süd")).toBe("nebelmoor-uebersicht-sued");
    expect(slugify("Café Ölmühle")).toBe("cafe-oelmuehle");
    expect(slugify("!!!")).toBe("unbenannt");
  });
});

describe("exportMaps", () => {
  it("schreibt Manifest, map.json, Bild und Notizen als .md", async () => {
    const { west, rabenfels, leer } = await seedWorld();
    const zip = await JSZip.loadAsync(await exportAll());
    const manifest = JSON.parse(await zip.file("manifest.json")!.async("string"));
    expect(manifest).toMatchObject({ format: FORMAT, version: 1, appVersion: APP_VERSION });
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
  it("liest einen Export vollständig zurück und erkennt Kollisionen", async () => {
    const { west, rabenfels } = await seedWorld();
    const pkg = await readImport(await exportAll());
    expect(pkg.maps).toHaveLength(2);
    const w = pkg.maps.find((m) => m.map.id === west.map.id)!;
    expect(w.existing?.id).toBe(west.map.id);
    expect(w.objects.find((o) => o.id === rabenfels.id)?.note).toBe(rabenfels.note);
    expect(await w.image.text()).toBe("bild");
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
    const zip = await JSZip.loadAsync(await exportAll());
    const mapJsonPath = Object.keys(zip.files).find((f) => f.endsWith("map.json"))!;
    const data = JSON.parse(await zip.file(mapJsonPath)!.async("string"));
    data.objects[0].layerIds = ["gibt-es-nicht"];
    zip.file(mapJsonPath, JSON.stringify(data));
    await expect(readImport(await zip.generateAsync({ type: "blob" }))).rejects.toThrow("keiner vorhandenen Ebene");
  });
});

describe("applyImport", () => {
  it("übernimmt neue Karten unverändert (Rundreise in leere Datenbank)", async () => {
    await seedWorld();
    const before = { objects: await db.objects.toArray(), layers: await db.layers.toArray() };
    const zip = await exportAll();
    await Promise.all(db.tables.map((t) => t.clear()));

    const result = await applyImport(await readImport(zip), {});

    expect(result).toEqual({ imported: 2, overwritten: 0, copied: 0 });
    const sortById = <T extends { id: string }>(xs: T[]) => [...xs].sort((a, b) => a.id.localeCompare(b.id));
    expect(sortById(await db.objects.toArray())).toEqual(sortById(before.objects));
    expect(sortById(await db.layers.toArray())).toEqual(sortById(before.layers));
    expect(await db.images.count()).toBe(4); // Bild + neu erzeugte Vorschau je Karte
  });

  it("Überschreiben ersetzt die Karte samt lokaler Änderungen", async () => {
    const { west } = await seedWorld();
    const zip = await exportAll();
    const lokal = makeMarker(west.map.id, [west.layers[0].id], { name: "Lokale Änderung" });
    await db.objects.add(lokal);

    const pkg = await readImport(zip);
    const decisions = Object.fromEntries(pkg.maps.map((m) => [m.map.id, "overwrite" as const]));
    const result = await applyImport(pkg, decisions);

    expect(result.overwritten).toBe(2);
    expect(await db.objects.get(lokal.id)).toBeUndefined();
    expect(await db.maps.count()).toBe(2);
    expect(await db.images.count()).toBe(4); // alte Bilder entfernt
  });

  it("Kopie einer Karte: neue IDs, Verweise auf nicht kopierte Karten bleiben beim Original", async () => {
    const { west, ost, rabenfels, posten } = await seedWorld();
    const pkg = await readImport(await exportAll());

    await applyImport(pkg, { [west.map.id]: "overwrite", [ost.map.id]: "copy" });

    const copy = (await db.maps.toArray()).find((m) => m.name === "Ostreich (Kopie)")!;
    expect(copy.id).not.toBe(ost.map.id);
    const [copiedPost] = await db.objects.where({ mapId: copy.id }).toArray();
    expect(copiedPost.id).not.toBe(posten.id);
    expect(copiedPost.note).toContain(rabenfels.id);
    expect(copiedPost.kind === "marker" && copiedPost.linkedMapId).toBe(west.map.id);
    const copiedLayer = await db.layers.get(copiedPost.layerIds[0]);
    expect(copiedLayer?.mapId).toBe(copy.id);
    expect(copy.activeLayerId).toBe(copiedLayer?.id);
  });

  it("Kopie mehrerer Karten: Verweise innerhalb des Imports zeigen auf die Kopien", async () => {
    const { west, ost, rabenfels, hafen } = await seedWorld();
    const pkg = await readImport(await exportAll());

    await applyImport(pkg, { [west.map.id]: "copy", [ost.map.id]: "copy" });

    const maps = await db.maps.toArray();
    const westCopy = maps.find((m) => m.name === "Westmark (Kopie)")!;
    const ostCopy = maps.find((m) => m.name === "Ostreich (Kopie)")!;
    const westObjects = await db.objects.where({ mapId: westCopy.id }).toArray();
    const rabCopy = westObjects.find((o) => o.name === "Rabenfels")!;
    const hafenCopy = westObjects.find((o) => o.name === "Hafen von Ost")!;
    const [postCopy] = await db.objects.where({ mapId: ostCopy.id }).toArray();

    expect(rabCopy.note).toBe(`# Burg\n\nNahe [[${hafenCopy.id}|Hafen von Ost]].`);
    expect(rabCopy.note).not.toContain(hafen.id);
    expect(postCopy.note).toContain(rabCopy.id);
    expect(postCopy.note).not.toContain(rabenfels.id);
    expect(postCopy.kind === "marker" && postCopy.linkedMapId).toBe(westCopy.id);
    expect(await db.maps.count()).toBe(4);
  });
});

describe("Kompatibilität", () => {
  const fixture = path.resolve(__dirname, "../../e2e/fixtures/export-v1.zip");

  it("importiert den dauerhaft abgelegten Export im Format v1", async () => {
    const pkg = await readImport(new Blob([fs.readFileSync(fixture)]));
    const result = await applyImport(pkg, {});
    expect(result.imported).toBe(pkg.maps.length);
    expect(await db.objects.count()).toBeGreaterThan(0);
    const notes = (await db.objects.toArray()).map((o) => o.note).join("\n");
    expect(notes).toMatch(/\[\[[0-9a-f-]{36}\|/);
  });
});

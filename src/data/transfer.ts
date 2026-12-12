import JSZip from "jszip";
import { dataTables, db, newId } from "./db";
import { resetAfterImport } from "./exportState";
import { prepareImage } from "./maps";
import type { Layer, MapObject, MapRecord } from "./types";
import { APP_VERSION } from "../version";

/**
 * Export/Import als ZIP:
 *   manifest.json                       Format, Formatversion, App-Version, Karten
 *   maps/<slug>/map.json                Karte, Ebenen, Objekte (Notizen als Dateiverweis)
 *   maps/<slug>/image.<ext>             Kartenbild im Original
 *   maps/<slug>/notes/<slug>.md         eine Markdown-Datei pro Objekt
 * Vorschaubilder werden beim Import neu erzeugt.
 *
 * Exportiert wird immer alles, ein Import ersetzt alle Daten (ADR 0010).
 */
export const FORMAT = "interactive-maps";
export const FORMAT_VERSION = 1;

interface Manifest {
  format: typeof FORMAT;
  version: number;
  /** Version der App, die den Export erzeugt hat (seit 0.2.0; ältere Exporte haben keine). */
  appVersion?: string;
  exportedAt: string;
  maps: { id: string; name: string; folder: string }[];
}

type ExportedObject = Omit<MapObject, "note"> & { noteFile?: string };

interface MapFile {
  map: Omit<MapRecord, "imageId" | "thumbnailId"> & { imageFile: string; imageType: string };
  layers: Layer[];
  objects: ExportedObject[];
}

// ---------------------------------------------------------------- Export

const IMAGE_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "image/avif": "avif",
  "image/bmp": "bmp",
};

export function slugify(name: string): string {
  const slug = name
    .toLocaleLowerCase("de")
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return slug || "unbenannt";
}

const shortId = (id: string) => id.slice(0, 8);

export interface ExportResult {
  blob: Blob;
  /** Zeitpunkt aus dem Manifest (ISO) */
  exportedAt: string;
}

/** Erzeugt eine ZIP-Datei mit allen Daten der App. */
export async function exportAll(): Promise<ExportResult> {
  const zip = new JSZip();
  const manifest: Manifest = {
    format: FORMAT,
    version: FORMAT_VERSION,
    appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    maps: [],
  };

  for (const map of await db.maps.toArray()) {
    const mapId = map.id;
    const [image, layers, objects] = await Promise.all([
      db.images.get(map.imageId),
      db.layers.where({ mapId }).sortBy("order"),
      db.objects.where({ mapId }).toArray(),
    ]);
    if (!image) throw new Error(`Das Bild der Karte „${map.name}“ fehlt.`);

    const folder = `maps/${slugify(map.name)}-${shortId(map.id)}`;
    const imageType = image.blob.type || "image/png";
    const imageFile = `image.${IMAGE_EXT[imageType] ?? "bin"}`;
    zip.file(`${folder}/${imageFile}`, image.blob);

    const exportedObjects: ExportedObject[] = objects.map(({ note, ...rest }) => {
      if (!note.trim()) return rest;
      const noteFile = `notes/${slugify(rest.name)}-${shortId(rest.id)}.md`;
      zip.file(`${folder}/${noteFile}`, note);
      return { ...rest, noteFile };
    });

    const { imageId: _i, thumbnailId: _t, ...mapData } = map;
    const file: MapFile = {
      map: { ...mapData, imageFile, imageType },
      layers,
      objects: exportedObjects,
    };
    zip.file(`${folder}/map.json`, JSON.stringify(file, null, 2));
    manifest.maps.push({ id: map.id, name: map.name, folder });
  }

  zip.file("manifest.json", JSON.stringify(manifest, null, 2));
  const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
  return { blob, exportedAt: manifest.exportedAt };
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// ---------------------------------------------------------------- Import

export interface ImportedMap {
  map: MapRecord;
  image: Blob;
  layers: Layer[];
  objects: MapObject[];
}

export interface ImportPackage {
  exportedAt: string;
  appVersion?: string;
  maps: ImportedMap[];
}

class ImportError extends Error {}

function fail(message: string): never {
  throw new ImportError(message);
}

/** Liest und prüft eine Export-ZIP, ohne etwas zu speichern. */
export async function readImport(file: Blob): Promise<ImportPackage> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    fail("Die Datei ist keine gültige ZIP-Datei.");
  }
  const manifestFile = zip.file("manifest.json");
  if (!manifestFile) fail("Die ZIP-Datei enthält keine manifest.json – ist es ein Export dieser App?");
  const manifest = parseJson<Manifest>(await manifestFile.async("string"), "manifest.json");
  if (manifest.format !== FORMAT) fail("Die ZIP-Datei ist kein Export dieser App.");
  if (typeof manifest.version !== "number" || manifest.version > FORMAT_VERSION) {
    fail(`Das Export-Format (Version ${manifest.version}) ist neuer als diese App (Version ${FORMAT_VERSION}).`);
  }
  if (!Array.isArray(manifest.maps) || manifest.maps.length === 0) fail("Der Export enthält keine Karten.");

  const maps: ImportedMap[] = [];
  for (const entry of manifest.maps) {
    const folder = entry.folder;
    const mapJson = zip.file(`${folder}/map.json`);
    if (!mapJson) fail(`${folder}/map.json fehlt.`);
    const data = parseJson<MapFile>(await mapJson.async("string"), `${folder}/map.json`);
    validateMapFile(data, folder);

    const imageEntry = zip.file(`${folder}/${data.map.imageFile}`);
    if (!imageEntry) fail(`Das Kartenbild ${folder}/${data.map.imageFile} fehlt.`);
    const image = new Blob([await imageEntry.async("arraybuffer")], { type: data.map.imageType });

    const objects: MapObject[] = [];
    for (const { noteFile, ...obj } of data.objects) {
      const noteEntry = noteFile ? zip.file(`${folder}/${noteFile}`) : null;
      const note = noteEntry ? await noteEntry.async("string") : "";
      objects.push({ ...obj, note } as MapObject);
    }

    const { imageFile: _f, imageType: _t, ...mapData } = data.map;
    const map: MapRecord = { ...mapData, imageId: "", thumbnailId: "" };
    maps.push({ map, image, layers: data.layers, objects });
  }
  return { exportedAt: manifest.exportedAt, appVersion: manifest.appVersion, maps };
}

function parseJson<T>(text: string, name: string): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    fail(`${name} ist kein gültiges JSON.`);
  }
}

function validateMapFile(data: MapFile, folder: string) {
  const m = data?.map;
  if (!m || typeof m.id !== "string" || typeof m.name !== "string" || typeof m.imageFile !== "string") {
    fail(`${folder}/map.json: Kartendaten sind unvollständig.`);
  }
  if (!Array.isArray(data.layers) || data.layers.length === 0) fail(`${folder}/map.json: Ebenen fehlen.`);
  if (!Array.isArray(data.objects)) fail(`${folder}/map.json: Objekte fehlen.`);
  const layerIds = new Set(data.layers.map((l) => l.id));
  for (const o of data.objects) {
    if (o.kind !== "marker" && o.kind !== "area") fail(`${folder}/map.json: unbekannter Objekttyp.`);
    if (!Array.isArray(o.layerIds) || !o.layerIds.some((id) => layerIds.has(id))) {
      fail(`${folder}/map.json: „${o.name}“ liegt auf keiner vorhandenen Ebene.`);
    }
  }
}

export interface ImportResult {
  maps: number;
}

/**
 * Ersetzt alle Daten der App durch den Inhalt des Exports, in einer Transaktion.
 * Danach gilt der Stand als exportiert (Zeitpunkt des eingespielten Exports).
 */
export async function applyImport(pkg: ImportPackage): Promise<ImportResult> {
  // Bilder vorbereiten (Maße + Vorschau) außerhalb der Transaktion.
  const prepared = await Promise.all(pkg.maps.map((m) => prepareImage(m.image)));

  await db.transaction("rw", [...dataTables(), db.settings], async () => {
    await Promise.all(dataTables().map((t) => t.clear()));
    for (const [i, entry] of pkg.maps.entries()) {
      const image = prepared[i];
      const map: MapRecord = {
        ...entry.map,
        imageId: newId(),
        thumbnailId: newId(),
        width: image.width,
        height: image.height,
      };
      if (!entry.layers.some((l) => l.id === map.activeLayerId)) map.activeLayerId = entry.layers[0].id;
      await db.images.bulkAdd([
        { id: map.imageId, blob: image.file },
        { id: map.thumbnailId, blob: image.thumbnail },
      ]);
      await db.layers.bulkAdd(entry.layers.map((l) => ({ ...l, mapId: map.id })));
      await db.objects.bulkAdd(entry.objects.map((o) => ({ ...o, mapId: map.id })));
      await db.maps.add(map);
    }
    await resetAfterImport(pkg.exportedAt || new Date().toISOString());
  });
  return { maps: pkg.maps.length };
}

export function isImportError(err: unknown): err is ImportError {
  return err instanceof ImportError;
}

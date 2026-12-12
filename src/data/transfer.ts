import JSZip from "jszip";
import { db, newId } from "./db";
import { prepareImage } from "./maps";
import type { Layer, MapObject, MapRecord } from "./types";
import { LINK_PATTERN } from "../domain/links";
import { APP_VERSION } from "../version";

/**
 * Export/Import als ZIP:
 *   manifest.json                       Format, Formatversion, App-Version, Karten
 *   maps/<slug>/map.json                Karte, Ebenen, Objekte (Notizen als Dateiverweis)
 *   maps/<slug>/image.<ext>             Kartenbild im Original
 *   maps/<slug>/notes/<slug>.md         eine Markdown-Datei pro Objekt
 * Vorschaubilder werden beim Import neu erzeugt.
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

/** Erzeugt eine ZIP-Datei mit den angegebenen Karten. */
export async function exportMaps(mapIds: string[]): Promise<Blob> {
  const zip = new JSZip();
  const manifest: Manifest = {
    format: FORMAT,
    version: FORMAT_VERSION,
    appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    maps: [],
  };

  for (const mapId of mapIds) {
    const map = await db.maps.get(mapId);
    if (!map) continue;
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
  return zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
}

export function exportFileName(label: string): string {
  const date = new Date().toISOString().slice(0, 10);
  return `${slugify(label)}-${date}.zip`;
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
  /** Gibt es bereits eine Karte mit dieser ID? */
  existing: MapRecord | undefined;
}

export interface ImportPackage {
  exportedAt: string;
  appVersion?: string;
  maps: ImportedMap[];
}

export type ImportDecision = "overwrite" | "copy";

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
    maps.push({ map, image, layers: data.layers, objects, existing: await db.maps.get(map.id) });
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
  imported: number;
  overwritten: number;
  copied: number;
}

/**
 * Speichert die importierten Karten.
 * - overwrite: die vorhandene Karte (inkl. Ebenen, Objekte, Bilder) wird ersetzt, IDs bleiben.
 * - copy: alle IDs werden neu vergeben; Notiz-Links und "verlinkte Karte" innerhalb des
 *   Imports werden auf die neuen IDs umgeschrieben.
 * Karten ohne Kollision werden unverändert übernommen.
 */
export async function applyImport(
  pkg: ImportPackage,
  decisions: Record<string, ImportDecision>,
): Promise<ImportResult> {
  // ID-Zuordnung für Kopien (alt → neu), über alle Karten des Imports hinweg.
  const idMap = new Map<string, string>();
  const copying = pkg.maps.filter((m) => m.existing && decisions[m.map.id] === "copy");
  for (const m of copying) {
    idMap.set(m.map.id, newId());
    for (const l of m.layers) idMap.set(l.id, newId());
    for (const o of m.objects) idMap.set(o.id, newId());
  }
  const remap = (id: string) => idMap.get(id) ?? id;
  const remapNote = (note: string) =>
    note.replace(LINK_PATTERN, (whole, id: string, name?: string) =>
      idMap.has(id) ? `[[${idMap.get(id)}${name !== undefined ? `|${name}` : ""}]]` : whole,
    );

  // Bilder vorbereiten (Maße + Vorschau) außerhalb der Transaktion.
  const prepared = await Promise.all(pkg.maps.map((m) => prepareImage(m.image)));
  const result: ImportResult = { imported: 0, overwritten: 0, copied: 0 };

  await db.transaction("rw", [db.maps, db.images, db.layers, db.objects], async () => {
    for (const [i, entry] of pkg.maps.entries()) {
      const decision = entry.existing ? decisions[entry.map.id] ?? "copy" : undefined;
      const copy = decision === "copy";

      if (decision === "overwrite" && entry.existing) {
        const old = entry.existing;
        await db.objects.where({ mapId: old.id }).delete();
        await db.layers.where({ mapId: old.id }).delete();
        await db.images.bulkDelete([old.imageId, old.thumbnailId]);
        await db.maps.delete(old.id);
      }

      const image = prepared[i];
      const imageId = newId();
      const thumbnailId = newId();
      const mapId = copy ? remap(entry.map.id) : entry.map.id;
      const layers = entry.layers.map((l) => ({ ...l, id: copy ? remap(l.id) : l.id, mapId }));
      const objects = entry.objects.map((o): MapObject => {
        const base = {
          ...o,
          id: copy ? remap(o.id) : o.id,
          mapId,
          layerIds: o.layerIds.map((id) => (copy ? remap(id) : id)),
          note: remapNote(o.note),
        };
        return base.kind === "marker" && base.linkedMapId
          ? { ...base, linkedMapId: remap(base.linkedMapId) }
          : base;
      });
      const map: MapRecord = {
        ...entry.map,
        id: mapId,
        name: copy ? `${entry.map.name} (Kopie)` : entry.map.name,
        imageId,
        thumbnailId,
        width: image.width,
        height: image.height,
        activeLayerId: copy ? remap(entry.map.activeLayerId) : entry.map.activeLayerId,
        updatedAt: Date.now(),
      };
      if (!layers.some((l) => l.id === map.activeLayerId)) map.activeLayerId = layers[0].id;

      await db.images.bulkPut([
        { id: imageId, blob: image.file },
        { id: thumbnailId, blob: image.thumbnail },
      ]);
      await db.layers.bulkPut(layers);
      await db.objects.bulkPut(objects);
      await db.maps.put(map);

      if (decision === "overwrite") result.overwritten++;
      else if (copy) result.copied++;
      else result.imported++;
    }
  });
  return result;
}

export function isImportError(err: unknown): err is ImportError {
  return err instanceof ImportError;
}

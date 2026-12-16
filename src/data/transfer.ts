import JSZip from "jszip";
import { dataTables, db, newId } from "./db";
import { resetAfterImport } from "./exportState";
import { prepareImage, type PreparedImage } from "./maps";
import type { Layer, MapObject, MapRecord } from "./types";
import { APP_VERSION } from "../version";
import { legacyKind } from "../domain/legacyKind";
import { normalizeRotation } from "../domain/rotation";
import { legacyShape } from "../domain/sharedBorders";

/**
 * Export/Import als ZIP:
 *   manifest.json                       Format, Formatversion, App-Version, Karten
 *   maps/<slug>/map.json                Karte, Ebenen, Objekte samt Kurzbeschreibung
 *   maps/<slug>/image.<ext>             Kartenbild im Original
 * Vorschaubilder werden beim Import neu erzeugt.
 *
 * Exportiert wird immer alles, ein Import ersetzt alle Daten (ADR 0010).
 * Exporte jeder 1.x-Version (ab Format 4) bleiben importierbar und werden beim Lesen umgewandelt;
 * ältere Formate von vor 1.0 werden abgelehnt (ADR 0012).
 *
 * Formatversionen: 4 = 1.0, 5 = Objekttyp „region“ statt „area“ (ADR 0021).
 */
export const FORMAT = "interactive-maps";
export const FORMAT_VERSION = 6;
/** Ältestes Format, das sich noch importieren lässt: das von 1.0. */
export const OLDEST_FORMAT_VERSION = 4;

interface Manifest {
  format: typeof FORMAT;
  version: number;
  /** Version der App, die den Export erzeugt hat (seit 0.2.0; ältere Exporte haben keine). */
  appVersion?: string;
  exportedAt: string;
  maps: { id: string; name: string; folder: string }[];
}

interface MapFile {
  map: Omit<MapRecord, "imageId" | "thumbnailId"> & { imageFile: string; imageType: string };
  layers: Layer[];
  objects: MapObject[];
}

// ---------------------------------------------------------------- Fortschritt

/** Fortschritt eines Exports oder Imports: Prozent (0–100) und der Datensatz, der gerade dran ist. */
export interface TransferProgress {
  percent: number;
  label: string;
}

export type OnProgress = (progress: TransferProgress) => void;

const noProgress: OnProgress = () => {};

/** Beschriftung eines Datensatzes, z. B. „Westmark · Kartenbild“. */
export const recordLabel = (mapName: string, part: string) => `${mapName} · ${part}`;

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

/** Anteil des Einlesens am Export; der Rest ist das Packen der ZIP-Datei. */
const EXPORT_READ_SHARE = 20;

/** Erzeugt eine ZIP-Datei mit allen Daten der App. */
export async function exportAll(onProgress: OnProgress = noProgress): Promise<ExportResult> {
  const zip = new JSZip();
  const manifest: Manifest = {
    format: FORMAT,
    version: FORMAT_VERSION,
    appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    maps: [],
  };

  // Datei in der ZIP → Datensatz, für die Fortschrittsanzeige beim Packen.
  const labels = new Map<string, string>([["manifest.json", "Übersicht der Karten"]]);
  const allMaps = await db.maps.toArray();

  for (const [index, map] of allMaps.entries()) {
    const mapId = map.id;
    onProgress({ percent: (EXPORT_READ_SHARE * index) / allMaps.length, label: recordLabel(map.name, "wird gelesen") });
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
    labels.set(`${folder}/${imageFile}`, recordLabel(map.name, "Kartenbild"));

    const { imageId: _i, thumbnailId: _t, ...mapData } = map;
    const file: MapFile = {
      map: { ...mapData, imageFile, imageType },
      layers,
      objects,
    };
    zip.file(`${folder}/map.json`, JSON.stringify(file, null, 2));
    labels.set(`${folder}/map.json`, recordLabel(map.name, "Ebenen und Objekte"));
    manifest.maps.push({ id: map.id, name: map.name, folder });
  }

  zip.file("manifest.json", JSON.stringify(manifest, null, 2));
  let label = "";
  const blob = await zip.generateAsync(
    { type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } },
    ({ percent, currentFile }) => {
      label = (currentFile && labels.get(currentFile)) || label;
      onProgress({ percent: EXPORT_READ_SHARE + (percent * (100 - EXPORT_READ_SHARE)) / 100, label });
    },
  );
  onProgress({ percent: 100, label: "Export abgeschlossen" });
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
export async function readImport(file: Blob, onProgress: OnProgress = noProgress): Promise<ImportPackage> {
  onProgress({ percent: 0, label: "Datei wird geöffnet" });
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
  if (manifest.version < OLDEST_FORMAT_VERSION) {
    fail(
      `Der Export stammt von einer älteren Version der App vor 1.0 (Format ${manifest.version}) und lässt sich nicht mehr importieren. ` +
        `Diese App liest Exporte ab Format ${OLDEST_FORMAT_VERSION}.`,
    );
  }
  if (!Array.isArray(manifest.maps) || manifest.maps.length === 0) fail("Der Export enthält keine Karten.");

  const maps: ImportedMap[] = [];
  for (const [index, entry] of manifest.maps.entries()) {
    const folder = entry.folder;
    const name = typeof entry.name === "string" ? entry.name : folder;
    /** Fortschritt innerhalb dieser Karte (0–1) auf das Ganze umrechnen. */
    const report = (fraction: number, label: string) =>
      onProgress({ percent: (100 * (index + fraction)) / manifest.maps.length, label });
    report(0, recordLabel(name, "Ebenen und Objekte"));
    const mapJson = zip.file(`${folder}/map.json`);
    if (!mapJson) fail(`${folder}/map.json fehlt.`);
    const data = upgradeMapFile(parseJson<MapFile>(await mapJson.async("string"), `${folder}/map.json`), manifest.version);
    validateMapFile(data, folder);

    const imageEntry = zip.file(`${folder}/${data.map.imageFile}`);
    if (!imageEntry) fail(`Das Kartenbild ${folder}/${data.map.imageFile} fehlt.`);
    report(0.2, recordLabel(name, "Kartenbild"));
    const image = new Blob([await imageEntry.async("arraybuffer")], { type: data.map.imageType });
    const objects = data.objects.map((o) => ({
      ...o,
      ...(o.kind === "region" ? { shape: legacyShape(o.shape) } : {}),
      description: typeof o.description === "string" ? o.description : "",
      playerVisible: o.playerVisible === true,
    }));
    const layers = data.layers.map((l) => ({ ...l, playerVisible: l.playerVisible === true }));

    const { imageFile: _f, imageType: _t, ...mapData } = data.map;
    const map: MapRecord = { ...mapData, rotation: normalizeRotation(mapData.rotation), imageId: "", thumbnailId: "" };
    maps.push({ map, image, layers, objects });
  }
  onProgress({ percent: 100, label: "Datei gelesen" });
  return { exportedAt: manifest.exportedAt, appVersion: manifest.appVersion, maps };
}

function parseJson<T>(text: string, name: string): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    fail(`${name} ist kein gültiges JSON.`);
  }
}

/**
 * Bringt eine map.json eines älteren 1.x-Formats auf das aktuelle, vor der Prüfung (ADR 0012).
 * Jede Formatversion fügt hier ihren Schritt an.
 */
function upgradeMapFile(data: MapFile, version: number): MapFile {
  // 4 → 5: Objekttyp „area“ heißt „region“ (ADR 0021).
  if (version < 5 && Array.isArray(data?.objects)) {
    data = { ...data, objects: data.objects.map((o) => ({ ...o, kind: legacyKind(o.kind) }) as MapObject) };
  }
  // 5 → 6: Karten haben eine Drehung; ältere Exporte sind ungedreht (ADR 0022).
  if (version < 6 && data?.map) {
    data = { ...data, map: { ...data.map, rotation: 0 } };
  }
  return data;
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
    if (o.kind !== "marker" && o.kind !== "region") fail(`${folder}/map.json: unbekannter Objekttyp.`);
    if (typeof o.layerId !== "string" || !layerIds.has(o.layerId)) {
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
export async function applyImport(pkg: ImportPackage, onProgress: OnProgress = noProgress): Promise<ImportResult> {
  // Bilder vorbereiten (Maße + Vorschau) außerhalb der Transaktion; das dauert am längsten.
  const prepared: PreparedImage[] = [];
  for (const [index, entry] of pkg.maps.entries()) {
    onProgress({ percent: (90 * index) / pkg.maps.length, label: recordLabel(entry.map.name, "Vorschaubild") });
    prepared.push(await prepareImage(entry.image));
  }
  onProgress({ percent: 90, label: "Daten werden gespeichert" });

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
  onProgress({ percent: 100, label: "Import abgeschlossen" });
  return { maps: pkg.maps.length };
}

export function isImportError(err: unknown): err is ImportError {
  return err instanceof ImportError;
}

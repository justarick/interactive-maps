/**
 * Regeln für den Exportstatus (Backlog 0001, ADR 0010).
 * Als Änderung zählt, was die Darstellung der Karte verändert.
 */

/** Art einer gespeicherten Änderung. */
export type ChangeKind =
  /** Karten, Ebenen, Objekte anlegen, bearbeiten oder löschen */
  | "content"
  /** Auge eines Objekts oder einer Ebene */
  | "visibility"
  /** Reihenfolge der Ebenen: ordnet nur den Baum, nicht die Darstellung */
  | "layerOrder"
  /** aktive Ebene: nur die Vorauswahl für neue Objekte */
  | "activeLayer";

export function countsAsChange(kind: ChangeKind): boolean {
  return kind === "content" || kind === "visibility";
}

export type ExportStatus =
  | { kind: "empty" }
  | { kind: "never" }
  | { kind: "exported"; at: string }
  | { kind: "changed"; at: string };

export interface ExportState {
  hasData: boolean;
  /** ISO-Zeitpunkt des letzten Exports bzw. des eingespielten Exports */
  lastExportAt?: string;
  /** ISO-Zeitpunkt der letzten zählenden Änderung */
  lastChangeAt?: string;
}

export function exportStatus({ hasData, lastExportAt, lastChangeAt }: ExportState): ExportStatus {
  if (!hasData) return { kind: "empty" };
  if (!lastExportAt) return { kind: "never" };
  if (lastChangeAt && lastChangeAt > lastExportAt) return { kind: "changed", at: lastExportAt };
  return { kind: "exported", at: lastExportAt };
}

/**
 * Stand dieses Geräts (Backlog 0005): der spätere Zeitpunkt aus letztem Export bzw. eingespieltem
 * Export und letzter zählender Änderung. ISO-Zeitpunkte lassen sich als Text vergleichen.
 */
export function deviceStandAt({ lastExportAt, lastChangeAt }: ExportState): string | undefined {
  if (!lastExportAt) return lastChangeAt;
  if (!lastChangeAt) return lastExportAt;
  return lastChangeAt > lastExportAt ? lastChangeAt : lastExportAt;
}

/** Würde der Import dieses Exports neuere Arbeit auf diesem Gerät überschreiben? */
export function isExportOlderThanDevice(exportedAt: string, state: ExportState): boolean {
  const stand = deviceStandAt(state);
  return stand !== undefined && exportedAt < stand;
}

/** Kurzes Datum für Hinweise: „12.12., 21:40“ (Ortszeit). */
export function formatStandDate(at: string): string {
  const d = new Date(at);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}., ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** „gerade eben“, „vor 5 Min.“, „vor 2 Std.“, „vor 1 Tag“, „vor 3 Tagen“. */
export function formatAgo(at: string | Date, now: Date = new Date()): string {
  const minutes = Math.floor((now.getTime() - new Date(at).getTime()) / 60_000);
  if (minutes < 1) return "gerade eben";
  if (minutes < 60) return `vor ${minutes} Min.`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `vor ${hours} Std.`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "vor 1 Tag" : `vor ${days} Tagen`;
}

/** Dateiname des Exports in Ortszeit: interactive-maps-export-2026-12-12-1430.zip */
export function exportFileName(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `interactive-maps-export-${day}-${pad(date.getHours())}${pad(date.getMinutes())}.zip`;
}

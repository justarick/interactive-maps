import { countsAsChange, type ChangeKind, type ExportState } from "../domain/exportState";
import { dataTables, db } from "./db";

const LAST_EXPORT = "lastExportAt";
const LAST_CHANGE = "lastChangeAt";

/**
 * Merkt sich eine gespeicherte Änderung für den Exportstatus, falls sie zählt.
 * Aufruf nach dem Schreiben (außerhalb der Transaktion der eigentlichen Änderung).
 */
export async function recordChange(kind: ChangeKind): Promise<void> {
  if (!countsAsChange(kind)) return;
  await db.settings.put({ key: LAST_CHANGE, value: new Date().toISOString() });
}

/** Nach einem Export: Zeitpunkt aus dem Manifest. */
export async function recordExport(exportedAt: string): Promise<void> {
  await db.settings.put({ key: LAST_EXPORT, value: exportedAt });
}

/** Nach einem Import: Der Stand entspricht genau dem eingespielten Export. */
export async function resetAfterImport(exportedAt: string): Promise<void> {
  await db.settings.put({ key: LAST_EXPORT, value: exportedAt });
  await db.settings.delete(LAST_CHANGE);
}

/** Enthält irgendeine Tabelle der App Inhalte? (alle Tabellen außer den Einstellungen) */
export async function hasAppData(): Promise<boolean> {
  for (const table of dataTables()) {
    if ((await table.count()) > 0) return true;
  }
  return false;
}

export async function readExportState(): Promise<ExportState> {
  const [hasData, lastExport, lastChange] = await Promise.all([
    hasAppData(),
    db.settings.get(LAST_EXPORT),
    db.settings.get(LAST_CHANGE),
  ]);
  return {
    hasData,
    lastExportAt: typeof lastExport?.value === "string" ? lastExport.value : undefined,
    lastChangeAt: typeof lastChange?.value === "string" ? lastChange.value : undefined,
  };
}

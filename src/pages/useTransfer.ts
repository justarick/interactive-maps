import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { hasAppData, recordExport } from "../data/exportState";
import {
  applyImport,
  downloadBlob,
  exportAll,
  isImportError,
  readImport,
  type ImportPackage,
  type ImportResult,
  type OnProgress,
} from "../data/transfer";
import { exportFileName } from "../domain/exportState";
import type { OverlayState } from "./TransferOverlay";

const message = (err: unknown) => (isImportError(err) || err instanceof Error ? err.message : String(err));

/** So lange bleibt das Overlay mindestens sichtbar, damit es nicht nur aufblitzt. */
const MIN_OVERLAY_MS = 500;
const EXPORT_TITLE = "Daten werden exportiert";
const IMPORT_TITLE = "Daten werden importiert";
/** Anteil des Einlesens der Datei am Import; der Rest ist das Speichern. */
const IMPORT_READ_SHARE = 30;

/** Export-/Import-Aktionen mit Fortschritt (Overlay) und Fehlerzustand für die Oberfläche. */
export function useTransfer() {
  const navigate = useNavigate();
  const [overlay, setOverlay] = useState<OverlayState | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Eingelesener Export, der vorhandene Daten ersetzen würde und auf Bestätigung wartet. */
  const [pending, setPending] = useState<ImportPackage | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);

  /**
   * Führt `work` unter dem Overlay aus. Der Fortschritt von `work` (0–100) wird auf den
   * Bereich `from`–`to` der Anzeige umgerechnet.
   */
  async function withOverlay<T>(title: string, from: number, to: number, work: (onProgress: OnProgress) => Promise<T>) {
    const started = Date.now();
    setOverlay({ title, percent: from, label: "" });
    try {
      return await work(({ percent, label }) => setOverlay({ title, percent: from + (percent * (to - from)) / 100, label }));
    } finally {
      const rest = MIN_OVERLAY_MS - (Date.now() - started);
      if (rest > 0) await new Promise((r) => setTimeout(r, rest));
      setOverlay(null);
    }
  }

  /** Exportiert alle Daten als ZIP und merkt sich den Zeitpunkt für den Exportstatus. */
  async function runExport() {
    setError(null);
    try {
      const { blob, exportedAt } = await withOverlay(EXPORT_TITLE, 0, 100, exportAll);
      downloadBlob(blob, exportFileName(new Date(exportedAt)));
      await recordExport(exportedAt);
    } catch (err) {
      setError(`Export fehlgeschlagen: ${message(err)}`);
    }
  }

  async function apply(pkg: ImportPackage) {
    setError(null);
    try {
      const imported = await withOverlay(IMPORT_TITLE, IMPORT_READ_SHARE, 100, (p) => applyImport(pkg, p));
      setPending(null);
      setResult(imported);
      navigate("/");
    } catch (err) {
      setError(`Import fehlgeschlagen: ${message(err)}`);
    }
  }

  /**
   * Öffnet einen Dateidialog und liest die gewählte ZIP-Datei ein. Ist die App leer, wird sofort
   * importiert, sonst wartet der Import auf Bestätigung (er ersetzt alle Daten).
   */
  function pickImport() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".zip,application/zip";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      setError(null);
      let pkg: ImportPackage;
      try {
        pkg = await withOverlay(IMPORT_TITLE, 0, IMPORT_READ_SHARE, (p) => readImport(file, p));
      } catch (err) {
        setError(`Import nicht möglich: ${message(err)}`);
        return;
      }
      if (await hasAppData()) setPending(pkg);
      else await apply(pkg);
    };
    input.click();
  }

  return {
    busy: overlay !== null,
    overlay,
    error,
    clearError: () => setError(null),
    pending,
    result,
    confirmImport: () => pending && apply(pending),
    cancelImport: () => setPending(null),
    closeResult: () => setResult(null),
    runExport,
    pickImport,
  };
}

export type Transfer = ReturnType<typeof useTransfer>;

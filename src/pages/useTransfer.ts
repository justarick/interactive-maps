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
} from "../data/transfer";
import { exportFileName } from "../domain/exportState";

const message = (err: unknown) => (isImportError(err) || err instanceof Error ? err.message : String(err));

/** Export-/Import-Aktionen mit Lade- und Fehlerzustand für die Oberfläche. */
export function useTransfer() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Eingelesener Export, der vorhandene Daten ersetzen würde und auf Bestätigung wartet. */
  const [pending, setPending] = useState<ImportPackage | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);

  /** Exportiert alle Daten als ZIP und merkt sich den Zeitpunkt für den Exportstatus. */
  async function runExport() {
    setBusy(true);
    setError(null);
    try {
      const { blob, exportedAt } = await exportAll();
      downloadBlob(blob, exportFileName(new Date(exportedAt)));
      await recordExport(exportedAt);
    } catch (err) {
      setError(`Export fehlgeschlagen: ${message(err)}`);
    } finally {
      setBusy(false);
    }
  }

  async function apply(pkg: ImportPackage) {
    setBusy(true);
    setError(null);
    try {
      setResult(await applyImport(pkg));
      setPending(null);
      navigate("/");
    } catch (err) {
      setError(`Import fehlgeschlagen: ${message(err)}`);
    } finally {
      setBusy(false);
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
      setBusy(true);
      setError(null);
      let pkg: ImportPackage;
      try {
        pkg = await readImport(file);
      } catch (err) {
        setError(`Import nicht möglich: ${message(err)}`);
        setBusy(false);
        return;
      }
      if (await hasAppData()) {
        setPending(pkg);
        setBusy(false);
      } else {
        await apply(pkg);
      }
    };
    input.click();
  }

  return {
    busy,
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

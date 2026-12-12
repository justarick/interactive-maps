import { useState } from "react";
import {
  downloadBlob,
  exportFileName,
  exportMaps,
  isImportError,
  readImport,
  type ImportPackage,
} from "../data/transfer";

/** Export-/Import-Aktionen mit Lade- und Fehlerzustand für die Oberfläche. */
export function useTransfer() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<ImportPackage | null>(null);

  async function runExport(mapIds: string[], label: string) {
    setBusy(true);
    setError(null);
    try {
      downloadBlob(await exportMaps(mapIds), exportFileName(label));
    } catch (err) {
      setError(`Export fehlgeschlagen: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  }

  /** Öffnet einen Dateidialog und liest die gewählte ZIP-Datei ein. */
  function pickImport() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".zip,application/zip";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      setBusy(true);
      setError(null);
      try {
        setPending(await readImport(file));
      } catch (err) {
        setError(
          `Import nicht möglich: ${isImportError(err) || err instanceof Error ? err.message : String(err)}`,
        );
      } finally {
        setBusy(false);
      }
    };
    input.click();
  }

  return {
    busy,
    error,
    clearError: () => setError(null),
    pending,
    closeImport: () => setPending(null),
    runExport,
    pickImport,
  };
}

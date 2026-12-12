import { formatAgo } from "../domain/exportState";
import { useExportStatus } from "./useExportStatus";
import { useTransfer } from "./useTransfer";

/** Button „Daten exportieren“ mit danebenstehender Statusanzeige (ohne Klickfunktion). */
export function ExportControls() {
  const transfer = useTransfer();
  const { status, now } = useExportStatus();
  if (!status) return null;

  return (
    <div className="export-controls">
      <button
        onClick={transfer.runExport}
        disabled={transfer.busy || status.kind === "empty"}
        title="Alle Karten mit Bildern und Notizen als ZIP-Datei herunterladen"
      >
        Daten exportieren
      </button>
      {status.kind === "exported" && (
        <span className="export-status ok" role="status">✓ Exportiert {formatAgo(status.at, now)}</span>
      )}
      {status.kind === "changed" && (
        <span className="export-status warn" role="status" title={`Letzter Export ${formatAgo(status.at, now)}`}>
          ⚠ Nicht exportierte Änderungen
        </span>
      )}
      {status.kind === "never" && (
        <span className="export-status warn" role="status">⚠ Noch nie exportiert</span>
      )}
      {transfer.error && <span className="error small">{transfer.error}</span>}
    </div>
  );
}

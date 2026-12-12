import { Download } from "lucide-static";
import { IconButton } from "./IconButton";
import { formatAgo } from "../domain/exportState";
import { TransferOverlay } from "./TransferOverlay";
import { useExportStatus } from "./useExportStatus";
import { useTransfer } from "./useTransfer";

/**
 * Button „Daten exportieren“ mit Statusanzeige (ohne Klickfunktion) und Fehlermeldung.
 * `stacked`: Hinweise unter dem Button (Übersicht), sonst daneben (Seitenleiste).
 */
export function ExportControls({ stacked = false }: { stacked?: boolean }) {
  const transfer = useTransfer();
  const { status, now } = useExportStatus();
  if (!status) return null;

  return (
    <div className={`export-controls${stacked ? " stacked" : ""}`}>
      <IconButton
        icon={Download}
        label="Daten exportieren"
        hint="Alle Karten mit Bildern, Ebenen und Objekten als ZIP-Datei herunterladen"
        onClick={transfer.runExport}
        disabled={transfer.busy || status.kind === "empty"}
      />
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
      {transfer.overlay && <TransferOverlay state={transfer.overlay} />}
    </div>
  );
}

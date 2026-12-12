import { ConfirmDialog } from "./ConfirmDialog";
import { TransferOverlay } from "./TransferOverlay";
import type { Transfer } from "./useTransfer";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" });

/** Bestätigung (Import ersetzt alle Daten) und Ergebnis eines Imports. */
export function ImportDialogs({ transfer }: { transfer: Transfer }) {
  const { pending, result, overlay } = transfer;
  if (overlay) return <TransferOverlay state={overlay} />;
  if (pending) {
    const maps = pending.maps.length === 1 ? "1 Karte" : `${pending.maps.length} Karten`;
    return (
      <ConfirmDialog
        title="Alle Daten ersetzen?"
        confirmLabel="Importieren"
        danger
        onConfirm={() => void transfer.confirmImport()}
        onCancel={transfer.cancelImport}
      >
        <p>
          Alle vorhandenen Daten werden durch den Export vom {formatDate(pending.exportedAt)} ersetzt.
          Nicht exportierte Änderungen gehen verloren.
        </p>
        <p className="muted">
          Inhalt: {maps}
          {pending.appVersion && <> · erstellt mit Version {pending.appVersion}</>}
        </p>
        {transfer.error && <p className="error">{transfer.error}</p>}
      </ConfirmDialog>
    );
  }
  if (result) {
    return (
      <div className="modal-backdrop" onKeyDown={(e) => e.key === "Escape" && transfer.closeResult()}>
        <div className="modal" role="dialog" aria-label="Import abgeschlossen">
          <h2>Import abgeschlossen</h2>
          <p>{result.maps === 1 ? "1 Karte importiert." : `${result.maps} Karten importiert.`}</p>
          <div className="modal-actions">
            <button onClick={transfer.closeResult} autoFocus>Schließen</button>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

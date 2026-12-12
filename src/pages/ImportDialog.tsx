import { deviceStandAt, formatStandDate, isExportOlderThanDevice } from "../domain/exportState";
import { ConfirmDialog } from "./ConfirmDialog";
import { TransferOverlay } from "./TransferOverlay";
import { useExportStatus } from "./useExportStatus";
import type { Transfer } from "./useTransfer";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" });

/** Bestätigung (Import ersetzt alle Daten) und Ergebnis eines Imports. */
export function ImportDialogs({ transfer }: { transfer: Transfer }) {
  const { pending, result, overlay } = transfer;
  const { state } = useExportStatus();
  if (overlay) return <TransferOverlay state={overlay} />;
  if (pending) {
    const maps = pending.maps.length === 1 ? "1 Karte" : `${pending.maps.length} Karten`;
    // Mehrere Geräte (Backlog 0005): Ein älterer Export würde neuere Arbeit überschreiben.
    const stand = state && deviceStandAt(state);
    const older = state !== undefined && isExportOlderThanDevice(pending.exportedAt, state);
    return (
      <ConfirmDialog
        title="Alle Daten ersetzen?"
        confirmLabel={older ? "Trotzdem importieren" : "Importieren"}
        danger
        onConfirm={() => void transfer.confirmImport()}
        onCancel={transfer.cancelImport}
      >
        <p>
          Alle vorhandenen Daten werden durch den Export vom {formatDate(pending.exportedAt)} ersetzt.
          Nicht exportierte Änderungen gehen verloren.
        </p>
        {older && stand && (
          <p className="error">
            Dieser Export (vom {formatStandDate(pending.exportedAt)}) ist älter als der Stand auf
            diesem Gerät (vom {formatStandDate(stand)}). Neuere Arbeit geht verloren.
          </p>
        )}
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

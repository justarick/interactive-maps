import { formatStandDate, type ExportStatus } from "../domain/exportState";

interface Props {
  status: ExportStatus | undefined;
  onHandbook: () => void;
  onImport: () => void;
  onClose: () => void;
}

/** Erscheint beim Start der Arbeit (erster Tab der App), siehe Backlog 0001. */
export function WelcomeDialog({ status, onHandbook, onImport, onClose }: Props) {
  return (
    <div className="modal-backdrop" onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div className="modal welcome-dialog" role="dialog" aria-label="Willkommen bei Interactive Maps">
        <h2>Willkommen bei Interactive Maps</h2>
        <p>
          Hier verwaltest du Karten für deine Spielwelten: Bild hochladen, Marker und Areas auf
          Ebenen setzen und mit Kurzbeschreibungen versehen.
        </p>
        <p>
          <strong>Wichtig: Deine Daten liegen nur in diesem Browser.</strong> Löscht der Browser
          seine Daten, etwa beim Beenden oder über „Browserdaten löschen“, sind auch deine Inhalte
          weg.
        </p>
        <p>
          <strong>Exportiere deshalb am Ende jeder Sitzung alle Daten</strong> über „Daten
          exportieren“. Bewahre die ZIP-Datei in einem eigenen Ordner auf. Über „Importieren“ holst
          du sie bei Bedarf zurück.
        </p>
        {status && <StatusLine status={status} />}
        <div className="modal-actions">
          <button type="button" onClick={onHandbook}>Mehr im Handbuch</button>
          <button type="button" onClick={onImport}>Importieren</button>
          <span className="spacer" />
          <button type="button" className="primary" onClick={onClose} autoFocus>Loslegen</button>
        </div>
      </div>
    </div>
  );
}

function StatusLine({ status }: { status: ExportStatus }) {
  switch (status.kind) {
    case "empty":
      return (
        <p className="welcome-status">
          Keine Daten vorhanden. Neu hier oder Daten verloren? Dann importiere deinen letzten Export.
        </p>
      );
    case "never":
      return (
        <>
          <p className="welcome-status warn">⚠ Noch nie exportiert</p>
          <MultiDeviceHint />
        </>
      );
    default:
      return (
        <>
          <p className="welcome-status">
            Stand auf diesem Gerät: Export vom {formatStandDate(status.at)}
            {status.kind === "changed" && ", danach geändert"}
          </p>
          <MultiDeviceHint />
        </>
      );
  }
}

/** Erinnerung für den Betrieb auf mehreren Geräten (Backlog 0005). */
function MultiDeviceHint() {
  return <p className="muted small">Arbeitest du auf mehreren Geräten? Importiere zuerst deinen neuesten Export.</p>;
}

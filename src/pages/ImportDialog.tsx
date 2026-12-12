import { useState } from "react";
import {
  applyImport,
  isImportError,
  type ImportDecision,
  type ImportPackage,
  type ImportResult,
} from "../data/transfer";

interface Props {
  pkg: ImportPackage;
  onClose: () => void;
}

/** Vorschau eines Imports; bei vorhandenen Karten: überschreiben oder als Kopie anlegen. */
export function ImportDialog({ pkg, onClose }: Props) {
  const [decisions, setDecisions] = useState<Record<string, ImportDecision>>(() =>
    Object.fromEntries(pkg.maps.filter((m) => m.existing).map((m) => [m.map.id, "copy"])),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const collisions = pkg.maps.filter((m) => m.existing).length;

  async function run() {
    setBusy(true);
    setError(null);
    try {
      setResult(await applyImport(pkg, decisions));
    } catch (err) {
      setError(isImportError(err) || err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  const setAll = (decision: ImportDecision) =>
    setDecisions(Object.fromEntries(Object.keys(decisions).map((id) => [id, decision])));

  if (result) {
    const parts = [
      result.imported && `${result.imported} neu`,
      result.overwritten && `${result.overwritten} überschrieben`,
      result.copied && `${result.copied} als Kopie`,
    ].filter(Boolean);
    return (
      <div className="modal-backdrop">
        <div className="modal" role="dialog" aria-label="Import abgeschlossen">
          <h2>Import abgeschlossen</h2>
          <p>Karten importiert: {parts.join(", ")}.</p>
          <div className="modal-actions">
            <button onClick={onClose} autoFocus>Schließen</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-backdrop" onKeyDown={(e) => e.key === "Escape" && !busy && onClose()}>
      <div className="modal import-dialog" role="dialog" aria-label="Importieren">
        <h2>Importieren</h2>
        <p className="muted">
          Export vom {new Date(pkg.exportedAt).toLocaleString("de-DE")}
          {pkg.appVersion && <> (Version {pkg.appVersion})</>} ·{" "}
          {pkg.maps.length === 1 ? "1 Karte" : `${pkg.maps.length} Karten`}
        </p>
        {collisions > 0 && (
          <p>
            {collisions === 1
              ? "1 Karte gibt es bereits."
              : `${collisions} Karten gibt es bereits.`}{" "}
            Überschreiben ersetzt die vorhandene Karte samt Ebenen, Objekten und Notizen. Eine
            Kopie bekommt neue IDs und den Zusatz „(Kopie)“.
          </p>
        )}
        <ul className="import-list">
          {pkg.maps.map((m) => (
            <li key={m.map.id}>
              <div className="import-map">
                <strong>{m.map.name}</strong>
                {m.map.world && <span className="tag">{m.map.world}</span>}
                <span className="muted small">
                  {m.layers.length} {m.layers.length === 1 ? "Ebene" : "Ebenen"} ·{" "}
                  {m.objects.length} {m.objects.length === 1 ? "Objekt" : "Objekte"}
                </span>
              </div>
              {m.existing ? (
                <div className="import-choice">
                  <span className="hint">existiert bereits</span>
                  <label>
                    <input
                      type="radio"
                      checked={decisions[m.map.id] === "overwrite"}
                      onChange={() => setDecisions({ ...decisions, [m.map.id]: "overwrite" })}
                    />
                    Überschreiben
                  </label>
                  <label>
                    <input
                      type="radio"
                      checked={decisions[m.map.id] === "copy"}
                      onChange={() => setDecisions({ ...decisions, [m.map.id]: "copy" })}
                    />
                    Als Kopie anlegen
                  </label>
                </div>
              ) : (
                <span className="muted small">neu</span>
              )}
            </li>
          ))}
        </ul>
        {collisions > 1 && (
          <div className="import-all">
            Für alle: <button onClick={() => setAll("overwrite")}>Überschreiben</button>
            <button onClick={() => setAll("copy")}>Als Kopie</button>
          </div>
        )}
        {error && <p className="error">{error}</p>}
        <div className="modal-actions">
          <button onClick={onClose} disabled={busy}>Abbrechen</button>
          <button onClick={run} disabled={busy}>{busy ? "Importiere …" : "Importieren"}</button>
        </div>
      </div>
    </div>
  );
}

import { useState } from "react";
import { deleteLayer } from "../data/layers";
import type { Layer, MapObject } from "../data/types";
import { planLayerDeletion, type LayerDeletion } from "../domain/layers";
import { CollapsibleList } from "./CollapsibleList";

interface Props {
  layer: Layer;
  /** Alle Ebenen der Karte (inkl. der zu löschenden). */
  layers: Layer[];
  objects: MapObject[];
  onClose: () => void;
}

/** Rückfrage beim Löschen einer Ebene: Inhalte löschen oder auf eine andere Ebene verschieben. */
export function DeleteLayerDialog({ layer, layers, objects, onClose }: Props) {
  const others = layers.filter((l) => l.id !== layer.id);
  const [mode, setMode] = useState<LayerDeletion["mode"]>("deleteContents");
  const [targetId, setTargetId] = useState(others[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const how: LayerDeletion =
    mode === "deleteContents" ? { mode } : { mode, targetLayerId: targetId };
  const plan = planLayerDeletion(layer.id, objects, how);
  const affected = objects.filter((o) => o.layerIds.includes(layer.id));
  const deletedIds = new Set(plan.deleted.map((o) => o.id));
  const target = others.find((l) => l.id === targetId);
  const layerNames = new Map(layers.map((l) => [l.id, l.name]));

  function outcome(obj: MapObject): string {
    if (deletedIds.has(obj.id)) return "wird gelöscht";
    const rest = obj.layerIds.filter((id) => id !== layer.id).map((id) => layerNames.get(id));
    if (mode === "moveTo" && target && !obj.layerIds.includes(target.id)) {
      return `→ ${target.name}`;
    }
    return `bleibt auf ${rest.join(", ")}`;
  }

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await deleteLayer(layer, how);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  const keep = affected.length - plan.deleted.length;
  return (
    <div className="modal-backdrop" onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div className="modal" role="alertdialog" aria-label="Ebene löschen">
        <h2>Ebene „{layer.name}“ löschen?</h2>
        {affected.length === 0 ? (
          <p>Die Ebene ist leer.</p>
        ) : (
          <>
            <p>
              Auf dieser Ebene {affected.length === 1 ? "liegt 1 Objekt" : `liegen ${affected.length} Objekte`}.
              Was soll mit {affected.length === 1 ? "ihm" : "ihnen"} passieren?
            </p>
            <fieldset className="radio-group">
              <label>
                <input
                  type="radio"
                  checked={mode === "deleteContents"}
                  onChange={() => setMode("deleteContents")}
                />
                Inhalte löschen
              </label>
              <label>
                <input type="radio" checked={mode === "moveTo"} onChange={() => setMode("moveTo")} />
                Verschieben nach
                <select
                  value={targetId}
                  onChange={(e) => {
                    setTargetId(e.target.value);
                    setMode("moveTo");
                  }}
                >
                  {others.map((l) => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>
              </label>
            </fieldset>
            <p>
              {mode === "deleteContents"
                ? `${plan.deleted.length} ${plan.deleted.length === 1 ? "Objekt wird" : "Objekte werden"} gelöscht, ${keep} ${keep === 1 ? "bleibt" : "bleiben"} auf anderen Ebenen.`
                : `${affected.length} ${affected.length === 1 ? "Objekt liegt" : "Objekte liegen"} danach auf „${target?.name ?? "?"}“.`}
            </p>
            <CollapsibleList
              summary="Betroffene Objekte anzeigen"
              items={affected
                .slice()
                .sort((a, b) => a.name.localeCompare(b.name, "de"))
                .map((o) => ({
                  key: o.id,
                  content: (
                    <>
                      {o.name} <span className={deletedIds.has(o.id) ? "error" : "muted"}>· {outcome(o)}</span>
                    </>
                  ),
                }))}
            />
          </>
        )}
        {error && <p className="error">{error}</p>}
        <div className="modal-actions">
          <button onClick={onClose} disabled={busy} autoFocus>Abbrechen</button>
          <button className="danger" onClick={confirm} disabled={busy}>Ebene löschen</button>
        </div>
      </div>
    </div>
  );
}

import { useState, type FormEvent } from "react";
import type { Layer, MapObjectKind } from "../data/types";
import { LayerSelect } from "./LayerSelect";

interface Props {
  kind: MapObjectKind;
  suggestedName: string;
  /** Namen der vorhandenen Objekte dieser Karte (für den Duplikat-Hinweis). */
  existingNames: Set<string>;
  layers: Layer[];
  activeLayerId: string;
  onSave: (name: string, layerId: string) => Promise<void>;
  onCancel: () => void;
}

export function CreateObjectDialog(props: Props) {
  const { kind, suggestedName, existingNames, layers, activeLayerId, onSave, onCancel } = props;
  const [name, setName] = useState(suggestedName);
  const [layerId, setLayerId] = useState(() =>
    layers.some((l) => l.id === activeLayerId) ? activeLayerId : (layers[0]?.id ?? ""),
  );
  const [busy, setBusy] = useState(false);

  const trimmed = name.trim();
  const isDuplicate = existingNames.has(trimmed);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!trimmed || !layerId) return;
    setBusy(true);
    try {
      await onSave(trimmed, layerId);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onKeyDown={(e) => e.key === "Escape" && onCancel()}>
      <form className="modal" onSubmit={submit} role="dialog" aria-label={kind === "marker" ? "Neuer Marker" : "Neue Region"}>
        <h2>{kind === "marker" ? "Neuer Marker" : "Neue Region"}</h2>
        <label>
          Name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onFocus={(e) => e.target.select()}
            autoFocus
            required
          />
        </label>
        {isDuplicate && (
          <p className="hint">Auf dieser Karte gibt es bereits ein Objekt mit diesem Namen.</p>
        )}
        <LayerSelect layers={layers} value={layerId} onChange={setLayerId} />
        <div className="modal-actions">
          <button type="button" onClick={onCancel} disabled={busy}>Abbrechen</button>
          <button type="submit" disabled={busy || !trimmed || !layerId}>Anlegen</button>
        </div>
      </form>
    </div>
  );
}

import { useState, type FormEvent } from "react";
import type { Layer, MapObjectKind } from "../data/types";
import { LayerCheckboxes } from "./LayerCheckboxes";

interface Props {
  kind: MapObjectKind;
  suggestedName: string;
  /** Namen der vorhandenen Objekte dieser Karte (für den Duplikat-Hinweis). */
  existingNames: Set<string>;
  layers: Layer[];
  activeLayerId: string;
  onSave: (name: string, layerIds: string[]) => Promise<void>;
  onCancel: () => void;
}

export function CreateObjectDialog(props: Props) {
  const { kind, suggestedName, existingNames, layers, activeLayerId, onSave, onCancel } = props;
  const [name, setName] = useState(suggestedName);
  const [layerIds, setLayerIds] = useState<string[]>(() => {
    const valid = layers.some((l) => l.id === activeLayerId);
    return valid ? [activeLayerId] : layers.slice(0, 1).map((l) => l.id);
  });
  const [busy, setBusy] = useState(false);

  const trimmed = name.trim();
  const isDuplicate = existingNames.has(trimmed);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!trimmed || layerIds.length === 0) return;
    setBusy(true);
    try {
      await onSave(trimmed, layerIds);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onKeyDown={(e) => e.key === "Escape" && onCancel()}>
      <form className="modal" onSubmit={submit} role="dialog" aria-label={kind === "marker" ? "Neuer Marker" : "Neue Area"}>
        <h2>{kind === "marker" ? "Neuer Marker" : "Neue Area"}</h2>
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
        <fieldset>
          <legend>Ebenen</legend>
          <LayerCheckboxes layers={layers} selected={layerIds} onChange={setLayerIds} />
        </fieldset>
        <div className="modal-actions">
          <button type="button" onClick={onCancel} disabled={busy}>Abbrechen</button>
          <button type="submit" disabled={busy || !trimmed || layerIds.length === 0}>Anlegen</button>
        </div>
      </form>
    </div>
  );
}

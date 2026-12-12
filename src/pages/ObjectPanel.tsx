import { useState } from "react";
import { Link } from "react-router-dom";
import { DEFAULT_COLOR, type Layer, type MapObject, type MapRecord } from "../data/types";
import { ICONS, getIcon } from "../map/icons";
import { pinSvg } from "../map/markerIcon";
import { findBacklinks } from "../domain/links";
import { NoteEditor } from "../notes/NoteEditor";
import { NoteView } from "../notes/NoteView";
import type { ObjectIndex } from "../notes/objectIndex";
import { LayerCheckboxes } from "./LayerCheckboxes";

interface Props {
  /** Gespeicherter Zustand. */
  object: MapObject;
  /** Ungespeicherter Zustand im Bearbeiten-Modus, sonst null (Lesemodus). */
  editing: MapObject | null;
  layers: Layer[];
  /** Alle Karten (für "verlinkte Karte"). */
  maps: MapRecord[];
  /** Namen anderer Objekte dieser Karte (für den Duplikat-Hinweis). */
  otherNames: Set<string>;
  /** Kartenübergreifender Objekt-Index für Links und Rückverweise. */
  index: ObjectIndex;
  onOpenObject: (id: string) => void;
  onStartEdit: () => void;
  onChange: (next: MapObject) => void;
  onSave: () => Promise<void>;
  onCancel: () => void;
  onDelete: () => void;
  onClose: () => void;
}

export function ObjectPanel(props: Props) {
  return (
    <aside className="object-panel" aria-label="Objekt-Panel">
      {props.editing ? <EditView {...props} editing={props.editing} /> : <ReadView {...props} />}
    </aside>
  );
}

function ReadView({ object, layers, maps, index, onOpenObject, onStartEdit, onDelete, onClose }: Props) {
  const backlinks = findBacklinks(index.objects, object.id).sort((a, b) =>
    a.name.localeCompare(b.name, "de"),
  );
  const objLayers = layers.filter((l) => object.layerIds.includes(l.id));
  const linkedMap =
    object.kind === "marker" && object.linkedMapId
      ? maps.find((m) => m.id === object.linkedMapId)
      : undefined;

  return (
    <>
      <header className="panel-header">
        <span className="kind-dot" style={{ background: object.color }}>
          {object.kind === "marker" ? "●" : "▰"}
        </span>
        <h2>{object.name}</h2>
        <button className="icon-button" onClick={onClose} title="Schließen" aria-label="Panel schließen">✕</button>
      </header>

      <div className="panel-meta">
        <span className="muted">{object.kind === "marker" ? "Marker" : "Area"}</span>
        {objLayers.map((l) => (
          <span key={l.id} className="tag">{l.name}</span>
        ))}
      </div>

      {linkedMap && (
        <Link className="linked-map" to={`/map/${linkedMap.id}`}>
          🗺 Karte öffnen: <strong>{linkedMap.name}</strong>
        </Link>
      )}

      <div className="panel-body">
        <NoteView markdown={object.note} index={index} onOpenObject={onOpenObject} />
        {backlinks.length > 0 && (
          <section className="backlinks">
            <h3>Erwähnt in</h3>
            <ul>
              {backlinks.map((b) => {
                const otherMap = b.mapId !== object.mapId ? index.mapsById.get(b.mapId) : undefined;
                return (
                  <li key={b.id}>
                    <a
                      href="#"
                      className="object-link"
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenObject(b.id);
                      }}
                    >
                      {b.name}
                    </a>
                    {otherMap && <span className="muted"> · {otherMap.name}</span>}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>

      <footer className="panel-actions">
        <button className="danger" onClick={onDelete}>Löschen</button>
        <span className="spacer" />
        <button onClick={onStartEdit}>Bearbeiten</button>
      </footer>
    </>
  );
}

function EditView({
  editing,
  layers,
  maps,
  otherNames,
  index,
  onChange,
  onSave,
  onCancel,
}: Props & { editing: MapObject }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = editing.name.trim();

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await onSave();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  return (
    <>
      <header className="panel-header">
        <h2>{editing.kind === "marker" ? "Marker bearbeiten" : "Area bearbeiten"}</h2>
      </header>

      <div className="panel-body form">
        <label>
          Name
          <input
            value={editing.name}
            onChange={(e) => onChange({ ...editing, name: e.target.value })}
            required
          />
        </label>
        {!trimmed && <p className="error">Ein Name ist erforderlich.</p>}
        {trimmed && otherNames.has(trimmed) && (
          <p className="hint">Auf dieser Karte gibt es bereits ein Objekt mit diesem Namen.</p>
        )}

        <fieldset>
          <legend>Ebenen</legend>
          <LayerCheckboxes
            layers={layers}
            selected={editing.layerIds}
            onChange={(layerIds) => onChange({ ...editing, layerIds })}
          />
        </fieldset>

        <label>
          Farbe
          <span className="color-row">
            <input
              type="color"
              value={editing.color}
              onChange={(e) => onChange({ ...editing, color: e.target.value })}
            />
            <button
              type="button"
              disabled={editing.color === DEFAULT_COLOR}
              onClick={() => onChange({ ...editing, color: DEFAULT_COLOR })}
            >
              Standard (grau)
            </button>
          </span>
        </label>

        {editing.kind === "marker" ? (
          <>
            <fieldset>
              <legend>Symbol: {getIcon(editing.icon).label}</legend>
              <div className="icon-grid">
                {ICONS.map((icon) => (
                  <button
                    key={icon.id}
                    type="button"
                    title={icon.label}
                    className={icon.id === editing.icon ? "selected" : ""}
                    onClick={() => onChange({ ...editing, icon: icon.id })}
                    dangerouslySetInnerHTML={{ __html: pinSvg(editing.color, icon.id) }}
                  />
                ))}
              </div>
            </fieldset>
            <label>
              Verlinkte Karte
              <select
                value={editing.linkedMapId ?? ""}
                onChange={(e) =>
                  onChange({ ...editing, linkedMapId: e.target.value || undefined })
                }
              >
                <option value="">– keine –</option>
                {maps
                  .filter((m) => m.id !== editing.mapId)
                  .sort((a, b) => a.name.localeCompare(b.name, "de"))
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}{m.world ? ` (${m.world})` : ""}
                    </option>
                  ))}
              </select>
            </label>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={!!editing.showLabel}
                onChange={(e) => onChange({ ...editing, showLabel: e.target.checked })}
              />
              Namen auf der Karte anzeigen
            </label>
            <p className="muted small">Position: Marker auf der Karte ziehen.</p>
          </>
        ) : (
          <>
            <label>
              Deckkraft der Füllung: {Math.round(editing.fillOpacity * 100)} %
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={editing.fillOpacity}
                onChange={(e) => onChange({ ...editing, fillOpacity: Number(e.target.value) })}
              />
            </label>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={!!editing.showLabel}
                onChange={(e) => onChange({ ...editing, showLabel: e.target.checked })}
              />
              Namen auf der Karte anzeigen
            </label>
            <p className="muted small">
              Form: Eckpunkte auf der Karte ziehen
              {editing.shape.type === "polygon" ? " (Zwischenpunkte ziehen fügt Ecken hinzu, Rechtsklick auf eine Ecke entfernt sie)" : ""}.
            </p>
          </>
        )}
        <label className="note-label">
          Notiz (Markdown)
        </label>
        <NoteEditor
          value={editing.note}
          onChange={(note) => onChange({ ...editing, note })}
          index={index}
          selfId={editing.id}
        />
        {error && <p className="error">{error}</p>}
      </div>

      <footer className="panel-actions">
        <button onClick={onCancel} disabled={busy}>Abbrechen</button>
        <span className="spacer" />
        <button onClick={save} disabled={busy || !trimmed || editing.layerIds.length === 0}>
          Speichern
        </button>
      </footer>
    </>
  );
}

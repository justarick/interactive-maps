import { useLiveQuery } from "dexie-react-hooks";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../data/db";
import {
  aspectRatioDiffers,
  deleteMap,
  prepareImage,
  updateMap,
  type PreparedImage,
} from "../data/maps";
import type { MapRecord } from "../data/types";
import { parseLinks } from "../domain/links";
import type { ObjectIndex } from "../notes/objectIndex";
import { CollapsibleList } from "./CollapsibleList";

interface Props {
  map: MapRecord;
  index: ObjectIndex;
  onClose: () => void;
}

/** Karte bearbeiten: Name, Welt, Bild austauschen – und Karte löschen. */
export function MapSettingsDialog({ map, index, onClose }: Props) {
  const navigate = useNavigate();
  const worlds = useLiveQuery(async () => {
    const all = await db.maps.toArray();
    return [...new Set(all.map((m) => m.world).filter(Boolean))].sort();
  }) ?? [];
  const [name, setName] = useState(map.name);
  const [world, setWorld] = useState(map.world);
  const [image, setImage] = useState<PreparedImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function pickImage(file: File | undefined) {
    setImage(null);
    setError(null);
    if (!file) return;
    try {
      setImage(await prepareImage(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await updateMap(map, { name, world, image: image ?? undefined });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  if (confirmDelete) {
    return (
      <DeleteMapConfirm
        map={map}
        index={index}
        onCancel={() => setConfirmDelete(false)}
        onDeleted={() => navigate("/", { replace: true })}
      />
    );
  }

  const ratioWarning = image && aspectRatioDiffers(map, image);
  return (
    <div className="modal-backdrop" onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <form className="modal" onSubmit={submit} role="dialog" aria-label="Karte bearbeiten">
        <h2>Karte bearbeiten</h2>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
        </label>
        <label>
          Welt
          <input
            value={world}
            onChange={(e) => setWorld(e.target.value)}
            placeholder="optional"
            list="world-suggestions"
          />
          <datalist id="world-suggestions">
            {worlds.map((w) => <option key={w} value={w} />)}
          </datalist>
        </label>
        <label>
          Bild austauschen
          <input type="file" accept="image/*" onChange={(e) => pickImage(e.target.files?.[0])} />
          <span className="small">
            Aktuell: {map.width} × {map.height} px
            {image && <> → neu: {image.width} × {image.height} px</>}
          </span>
        </label>
        {ratioWarning && (
          <p className="hint">
            ⚠ Das Seitenverhältnis weicht ab (bisher {ratio(map)}, neu {ratio(image)}). Marker und
            Areas bleiben an ihrer relativen Position und verschieben sich daher gegenüber dem
            Bildinhalt.
          </p>
        )}
        {error && <p className="error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="danger" onClick={() => setConfirmDelete(true)} disabled={busy}>
            Karte löschen
          </button>
          <span className="spacer" />
          <button type="button" onClick={onClose} disabled={busy}>Abbrechen</button>
          <button type="submit" disabled={busy || !name.trim()}>Speichern</button>
        </div>
      </form>
    </div>
  );
}

function ratio(size: { width: number; height: number }) {
  return (size.width / size.height).toFixed(2).replace(".", ",");
}

function DeleteMapConfirm({
  map,
  index,
  onCancel,
  onDeleted,
}: {
  map: MapRecord;
  index: ObjectIndex;
  onCancel: () => void;
  onDeleted: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const own = index.objects.filter((o) => o.mapId === map.id);
  const ownIds = new Set(own.map((o) => o.id));
  // Notizen anderer Karten, die auf Objekte dieser Karte verlinken.
  const linkingNotes = index.objects.filter(
    (o) => o.mapId !== map.id && parseLinks(o.note).some((l) => ownIds.has(l.id)),
  );
  // Marker anderer Karten, die diese Karte als "verlinkte Karte" haben.
  const linkingMarkers = index.objects.filter(
    (o) => o.kind === "marker" && o.linkedMapId === map.id,
  );
  const mapName = (id: string) => index.mapsById.get(id)?.name ?? "?";

  return (
    <div className="modal-backdrop" onKeyDown={(e) => e.key === "Escape" && onCancel()}>
      <div className="modal" role="alertdialog" aria-label="Karte löschen">
        <h2>Karte „{map.name}“ löschen?</h2>
        <p>
          Die Karte wird mit Bild, allen Ebenen und{" "}
          {own.length === 1 ? "1 Objekt" : `${own.length} Objekten`} samt Notizen endgültig
          gelöscht.
        </p>
        {linkingNotes.length > 0 && (
          <>
            <p>
              {linkingNotes.length === 1
                ? "1 Notiz auf anderen Karten verlinkt"
                : `${linkingNotes.length} Notizen auf anderen Karten verlinken`}{" "}
              auf Objekte dieser Karte. Diese Links werden danach als tote Links angezeigt.
            </p>
            <CollapsibleList
              summary="Betroffene Notizen anzeigen"
              items={linkingNotes.map((o) => ({
                key: o.id,
                content: <>{o.name} <span className="muted">· {mapName(o.mapId)}</span></>,
              }))}
            />
          </>
        )}
        {linkingMarkers.length > 0 && (
          <>
            <p>
              {linkingMarkers.length === 1
                ? "1 Marker verweist"
                : `${linkingMarkers.length} Marker verweisen`}{" "}
              als „verlinkte Karte“ hierher und {linkingMarkers.length === 1 ? "verliert" : "verlieren"} diese Verknüpfung.
            </p>
            <CollapsibleList
              summary="Betroffene Marker anzeigen"
              items={linkingMarkers.map((o) => ({
                key: o.id,
                content: <>{o.name} <span className="muted">· {mapName(o.mapId)}</span></>,
              }))}
            />
          </>
        )}
        <div className="modal-actions">
          <button onClick={onCancel} disabled={busy} autoFocus>Abbrechen</button>
          <button
            className="danger"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await deleteMap(map);
              onDeleted();
            }}
          >
            Karte löschen
          </button>
        </div>
      </div>
    </div>
  );
}

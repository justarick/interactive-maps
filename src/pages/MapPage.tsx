import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useBlocker, useNavigate, useSearchParams } from "react-router-dom";
import { db } from "../data/db";
import { createObject, deleteObject, DEFAULT_NAMES, saveObject, type Draft } from "../data/objects";
import { useImageUrl } from "../data/useBlobUrl";
import type { AreaShape, MapObject, Point } from "../data/types";
import { isObjectVisible, sortLayers } from "../domain/layers";
import { search, type SearchHit } from "../domain/search";
import { findBacklinks, refreshLinkNames } from "../domain/links";
import { suggestName } from "../domain/naming";
import { DrawToolbar } from "../map/DrawToolbar";
import { FocusController, type FocusRequest } from "../map/FocusController";
import { MapCanvas } from "../map/MapCanvas";
import { ObjectsOverlay } from "../map/ObjectsOverlay";
import { useObjectIndex, type ObjectIndex } from "../notes/objectIndex";
import { CollapsibleList } from "./CollapsibleList";
import { ConfirmDialog } from "./ConfirmDialog";
import { CreateObjectDialog } from "./CreateObjectDialog";
import { LayerTree } from "./LayerTree";
import { MapSettingsDialog } from "./MapSettingsDialog";
import { SearchResults } from "./SearchResults";
import { useSearchKeys } from "./useSearchKeys";
import { useTransfer } from "./useTransfer";
import { ObjectPanel } from "./ObjectPanel";

const NO_OBJECTS: MapObject[] = [];

export function MapPage({ mapId }: { mapId: string }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const index = useObjectIndex();
  const map = useLiveQuery(() => db.maps.get(mapId), [mapId], null);
  const allMaps = useLiveQuery(() => db.maps.toArray()) ?? [];
  const rawLayers = useLiveQuery(() => db.layers.where({ mapId }).toArray(), [mapId]);
  const objects = useLiveQuery(() => db.objects.where({ mapId }).toArray(), [mapId]) ?? NO_OBJECTS;
  const imageUrl = useImageUrl(map?.imageId);

  const [draft, setDraft] = useState<Draft | null>(null);
  const [editing, setEditing] = useState<MapObject | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<MapObject | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [query, setQuery] = useState("");
  const transfer = useTransfer();
  // Beim Öffnen mit ?obj=… direkt auf das Objekt fokussieren (z. B. aus Suche oder Notiz-Link).
  const [focus, setFocus] = useState<FocusRequest | null>(() => {
    const id = searchParams.get("obj");
    return id ? { id, nonce: 0 } : null;
  });

  const selectedId = searchParams.get("obj");
  const selected = objects.find((o) => o.id === selectedId) ?? null;

  // Ungespeicherte Änderungen? (Das Auge zählt nicht – es wird unabhängig gespeichert.)
  const dirty =
    editing !== null &&
    selected !== null &&
    JSON.stringify({ ...editing, visible: selected.visible }) !== JSON.stringify(selected);

  // Wegnavigieren innerhalb der App bzw. Tab schließen bei ungespeicherten Änderungen abfangen.
  const blocker = useBlocker(dirty);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const layers = useMemo(() => (rawLayers ? sortLayers(rawLayers) : undefined), [rawLayers]);
  const existingNames = useMemo(() => new Set(objects.map((o) => o.name)), [objects]);
  const otherNames = useMemo(
    () => new Set(objects.filter((o) => o.id !== selectedId).map((o) => o.name)),
    [objects, selectedId],
  );

  const setSelected = useCallback(
    (id: string | null) =>
      setSearchParams(id ? { obj: id } : {}, { replace: true }),
    [setSearchParams],
  );
  const selectAndFocus = useCallback(
    (id: string) => {
      setSelected(id);
      setFocus((prev) => ({ id, nonce: (prev?.nonce ?? 0) + 1 }));
    },
    [setSelected],
  );
  /** Notiz-Link oder Rückverweis: ggf. Kartenwechsel, dann Fokus + Panel. */
  const openObject = useCallback(
    (id: string) => {
      const target = index.byId.get(id);
      if (!target) return;
      if (target.mapId === mapId) selectAndFocus(id);
      else navigate(`/map/${target.mapId}?obj=${id}`);
    },
    [index, mapId, navigate, selectAndFocus],
  );
  // Suche nur über die Objekte dieser Karte.
  const hits = useMemo(
    () => search(query, objects, { nameOf: (id) => index.byId.get(id)?.name }),
    [query, objects, index],
  );
  const openHit = (hit: SearchHit) => {
    if (!editing) selectAndFocus(hit.id);
  };
  const searchKeys = useSearchKeys(hits, openHit, () => setQuery(""));
  const onDrawn = useCallback((d: Draft) => setDraft(d), []);
  const onGeometryChange = useCallback(
    (change: { position: Point } | { shape: AreaShape }) =>
      setEditing((prev) => (prev ? ({ ...prev, ...change } as MapObject) : prev)),
    [],
  );

  if (map === null) return null; // lädt noch
  if (!map) {
    return (
      <div className="page">
        <p>Karte nicht gefunden. <Link to="/">Zur Übersicht</Link></p>
      </div>
    );
  }

  return (
    <div className="map-page">
      <aside className="sidebar" aria-label="Seitenleiste">
        <header className="sidebar-header">
          <Link to="/">← Übersicht</Link>
          <div className="map-title-row">
            <h2>{map.name}</h2>
            <button
              className="small-button"
              onClick={() => setShowSettings(true)}
              disabled={editing !== null}
              title={editing ? "Erst die Bearbeitung des Objekts abschließen." : "Name, Welt und Bild der Karte bearbeiten oder Karte löschen"}
            >
              Bearbeiten
            </button>
            <button
              className="small-button"
              onClick={() => transfer.runExport([map.id], `karte-${map.name}`)}
              disabled={transfer.busy}
              title="Diese Karte mit Bild und Notizen als ZIP-Datei herunterladen"
            >
              Exportieren
            </button>
          </div>
          {transfer.error && <p className="error small">{transfer.error}</p>}
          {map.world && <span className="tag">{map.world}</span>}
        </header>
        <input
          type="search"
          className="search-input"
          placeholder="Suche in dieser Karte …"
          aria-label="Suche in dieser Karte"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            searchKeys.resetActive();
          }}
          onKeyDown={searchKeys.onKeyDown}
        />
        {query.trim() && layers ? (
          <section className="map-search">
            <p className="muted small">
              {hits.length === 1 ? "1 Treffer" : `${hits.length} Treffer`}
              {editing && " · Auswahl während der Bearbeitung gesperrt"}
            </p>
            <SearchResults
              hits={hits}
              activeIndex={searchKeys.activeIndex}
              onOpen={openHit}
              note={(hit) => {
                const obj = objects.find((o) => o.id === hit.id);
                const byId = new Map(layers.map((l) => [l.id, l]));
                return obj && !isObjectVisible(obj, byId) ? "ausgeblendet" : undefined;
              }}
            />
          </section>
        ) : layers && (
          <LayerTree
            map={map}
            layers={layers}
            objects={objects}
            selectedId={selectedId}
            selectionLocked={editing !== null}
            onSelect={selectAndFocus}
          />
        )}
      </aside>

      <main className="map-main">
        {imageUrl && layers && (
          <MapCanvas imageUrl={imageUrl} width={map.width} height={map.height}>
            {(leaflet) => (
              <>
                <ObjectsOverlay
                  map={leaflet}
                  width={map.width}
                  height={map.height}
                  objects={objects}
                  layers={layers}
                  draft={draft}
                  selectedId={selectedId}
                  editing={editing}
                  onSelect={setSelected}
                  onGeometryChange={onGeometryChange}
                />
                <FocusController
                  map={leaflet}
                  width={map.width}
                  height={map.height}
                  objects={objects}
                  request={focus}
                />
                <DrawToolbar
                  map={leaflet}
                  width={map.width}
                  height={map.height}
                  disabled={draft !== null || editing !== null}
                  onDrawn={onDrawn}
                />
              </>
            )}
          </MapCanvas>
        )}
      </main>

      {selected && layers && (
        <ObjectPanel
          key={selected.id}
          object={selected}
          editing={editing}
          layers={layers}
          maps={allMaps}
          otherNames={otherNames}
          index={index}
          onOpenObject={openObject}
          onStartEdit={() => setEditing(selected)}
          onChange={setEditing}
          onSave={async () => {
            if (editing) {
              const note = refreshLinkNames(editing.note, (id) =>
                id === editing.id ? editing.name : index.byId.get(id)?.name,
              );
              await saveObject({ ...editing, note });
            }
            setEditing(null);
          }}
          onCancel={() => (dirty ? setConfirmDiscard(true) : setEditing(null))}
          onDelete={() => setConfirmDelete(selected)}
          onClose={() => setSelected(null)}
        />
      )}

      {draft && layers && (
        <CreateObjectDialog
          kind={draft.kind}
          suggestedName={suggestName(DEFAULT_NAMES[draft.kind], existingNames)}
          existingNames={existingNames}
          layers={layers}
          activeLayerId={map.activeLayerId}
          onCancel={() => setDraft(null)}
          onSave={async (name, layerIds) => {
            const obj = await createObject(map.id, draft, name, layerIds);
            setDraft(null);
            setSelected(obj.id);
          }}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          title={`„${confirmDelete.name}“ löschen?`}
          confirmLabel="Löschen"
          danger
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            await deleteObject(confirmDelete);
            setConfirmDelete(null);
            setSelected(null);
          }}
        >
          <p>
            {confirmDelete.kind === "marker" ? "Der Marker" : "Die Area"} wird samt Notiz endgültig
            gelöscht.
          </p>
          <DeleteBacklinks target={confirmDelete} index={index} />
        </ConfirmDialog>
      )}

      {showSettings && (
        <MapSettingsDialog map={map} index={index} onClose={() => setShowSettings(false)} />
      )}

      {confirmDiscard && (
        <ConfirmDialog
          title="Änderungen verwerfen?"
          confirmLabel="Verwerfen"
          danger
          onCancel={() => setConfirmDiscard(false)}
          onConfirm={() => {
            setConfirmDiscard(false);
            setEditing(null);
          }}
        >
          <p>Die ungespeicherten Änderungen gehen verloren.</p>
        </ConfirmDialog>
      )}

      {blocker.state === "blocked" && (
        <ConfirmDialog
          title="Seite verlassen?"
          confirmLabel="Verwerfen und verlassen"
          danger
          onCancel={() => blocker.reset()}
          onConfirm={() => blocker.proceed()}
        >
          <p>Du bearbeitest gerade ein Objekt. Die ungespeicherten Änderungen gehen verloren.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}

/** Notizen, die auf ein zu löschendes Objekt verlinken (danach tote Links). */
function DeleteBacklinks({ target, index }: { target: MapObject; index: ObjectIndex }) {
  const backlinks = findBacklinks(index.objects, target.id);
  if (backlinks.length === 0) return null;
  return (
    <>
      <p>
        {backlinks.length === 1
          ? "1 Notiz verlinkt auf dieses Objekt."
          : `${backlinks.length} Notizen verlinken auf dieses Objekt.`}{" "}
        Diese Links werden danach als tote Links angezeigt.
      </p>
      <CollapsibleList
        summary="Betroffene Notizen anzeigen"
        items={backlinks.map((b) => ({
          key: b.id,
          content: (
            <>
              {b.name}
              <span className="muted"> · {index.mapsById.get(b.mapId)?.name ?? "?"}</span>
            </>
          ),
        }))}
      />
    </>
  );
}

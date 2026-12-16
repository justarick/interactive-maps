import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useBlocker, useSearchParams } from "react-router-dom";
import { db } from "../data/db";
import { createObject, deleteObject, DEFAULT_NAMES, saveObject, type Draft, type NeighborShapes } from "../data/objects";
import { useImageUrl } from "../data/useBlobUrl";
import type { MapObject } from "../data/types";
import { isObjectVisible, sortLayers } from "../domain/layers";
import { isDegenerate, linkNewRing, regionNeighbors } from "../domain/sharedBorders";
import { search, type SearchHit } from "../domain/search";
import { suggestName } from "../domain/naming";
import { DrawToolbar } from "../map/DrawToolbar";
import { FocusController, type FocusRequest } from "../map/FocusController";
import { MapCanvas, useImageFrame } from "../map/MapCanvas";
import { ObjectsOverlay, type GeometryChange } from "../map/ObjectsOverlay";
import { PartyMarker } from "../map/PartyMarker";
import { ConfirmDialog } from "./ConfirmDialog";
import { CreateObjectDialog } from "./CreateObjectDialog";
import { LayerTree } from "./LayerTree";
import { MapSettingsDialog } from "./MapSettingsDialog";
import { SearchResults } from "./SearchResults";
import { useSearchKeys } from "./useSearchKeys";
import { ExportControls } from "./ExportControls";
import { Pencil } from "lucide-static";
import { IconButton } from "./IconButton";
import { ObjectPanel } from "./ObjectPanel";
import { PresentationToolbar } from "./PresentationToolbar";
import { OBJECT_PANEL_WIDTH, SIDEBAR_WIDTH, SidePanel, STRIP_WIDTH } from "./SidePanel";
import { useStoredFlag } from "./useStoredFlag";
import { useObjectIndex } from "./useObjectIndex";

const NO_OBJECTS: MapObject[] = [];
const NO_NEIGHBORS: NeighborShapes = {};

export function MapPage({ mapId }: { mapId: string }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const index = useObjectIndex();
  const map = useLiveQuery(() => db.maps.get(mapId), [mapId], null);
  const allMaps = useLiveQuery(() => db.maps.toArray()) ?? [];
  const rawLayers = useLiveQuery(() => db.layers.where({ mapId }).toArray(), [mapId]);
  const storedObjects = useLiveQuery(() => db.objects.where({ mapId }).toArray(), [mapId]) ?? NO_OBJECTS;
  const imageUrl = useImageUrl(map?.imageId);
  const frame = useImageFrame(map);

  const [draft, setDraft] = useState<Draft | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [editing, setEditingState] = useState<MapObject | null>(null);
  // Nachbar-Regionen, deren gemeinsame Grenzen beim Bearbeiten mitgeändert wurden (Issue #12).
  const [neighborEdits, setNeighborEdits] = useState<NeighborShapes>(NO_NEIGHBORS);
  /** Bearbeitung starten oder beenden; mitgeänderte Nachbarn gehören zur Bearbeitung. */
  const setEditing = useCallback((obj: MapObject | null) => {
    setEditingState(obj);
    if (!obj) setNeighborEdits(NO_NEIGHBORS);
  }, []);
  const [confirmDelete, setConfirmDelete] = useState<MapObject | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [query, setQuery] = useState("");
  // Was eingeklappt ist, merkt sich der Browser für alle Karten (Issue #11).
  const [sidebarPinned, setSidebarPinned] = useStoredFlag("sidebarPinned", true);
  const [panelPinned, setPanelPinned] = useStoredFlag("objectPanelPinned", true);
  const [objectToolbar, setObjectToolbar] = useStoredFlag("objectToolbarExpanded", true);
  const [presentationToolbar, setPresentationToolbar] = useStoredFlag("presentationToolbarExpanded", true);
  const [snapping, setSnapping] = useStoredFlag("snapping", true);
  // Beim Öffnen mit ?obj=… direkt auf das Objekt fokussieren (z. B. aus der Suche in der Übersicht).
  const [focus, setFocus] = useState<FocusRequest | null>(() => {
    const id = searchParams.get("obj");
    return id ? { id, nonce: 0 } : null;
  });

  // Was die Karte zeigt: mitgeänderte Nachbarn mit ihrem ungespeicherten Umriss. Wer unter drei
  // Ecken fällt, verschwindet und wird beim Speichern gelöscht.
  const objects = useMemo(
    () =>
      Object.keys(neighborEdits).length === 0
        ? storedObjects
        : storedObjects.flatMap((o) => {
            const points = o.kind === "region" ? neighborEdits[o.id] : undefined;
            if (!points) return [o];
            if (isDegenerate(points)) return [];
            return [{ ...o, shape: { type: "polygon" as const, points } }];
          }),
    [storedObjects, neighborEdits],
  );

  const selectedId = searchParams.get("obj");
  const selected = storedObjects.find((o) => o.id === selectedId) ?? null;

  // Festgeheftete Leisten halten diesen Rand frei: Werkzeugleisten, Fokus und Einpassen richten sich
  // danach. Hover-Overlays zählen nicht, damit nichts springt.
  const insets = useMemo(
    () => ({
      left: sidebarPinned ? SIDEBAR_WIDTH : STRIP_WIDTH,
      right: selected ? (panelPinned ? OBJECT_PANEL_WIDTH : STRIP_WIDTH) : 0,
    }),
    [sidebarPinned, panelPinned, selected !== null],
  );

  // Ungespeicherte Änderungen? (Auge und „für Spieler“ zählen nicht – sie werden unabhängig gespeichert.)
  const dirty =
    editing !== null &&
    selected !== null &&
    (Object.keys(neighborEdits).length > 0 ||
      JSON.stringify({ ...editing, visible: selected.visible, playerVisible: selected.playerVisible }) !==
        JSON.stringify(selected));

  // Wegnavigieren innerhalb der App bzw. Tab schließen bei ungespeicherten Änderungen abfangen.
  const blocker = useBlocker(dirty);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const layers = useMemo(() => (rawLayers ? sortLayers(rawLayers) : undefined), [rawLayers]);
  const mapName = useCallback((id: string) => allMaps.find((m) => m.id === id)?.name, [allMaps]);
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
  // Suche nur über die Objekte dieser Karte.
  const hits = useMemo(() => search(query, objects), [query, objects]);
  const openHit = (hit: SearchHit) => {
    if (!editing) selectAndFocus(hit.id);
  };
  const searchKeys = useSearchKeys(hits, openHit, () => setQuery(""));
  const onDrawn = useCallback((d: Draft) => setDraft(d), []);
  const onGeometryChange = useCallback((change: GeometryChange) => {
    const { neighbors, ...geometry } = "shape" in change ? change : { ...change, neighbors: undefined };
    setEditingState((prev) => (prev ? ({ ...prev, ...geometry } as MapObject) : prev));
    if (neighbors && Object.keys(neighbors).length > 0) setNeighborEdits((prev) => ({ ...prev, ...neighbors }));
  }, []);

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
      <SidePanel side="left" name="Seitenleiste" pinned={sidebarPinned} onPinnedChange={setSidebarPinned}>
      <aside className="sidebar" aria-label="Seitenleiste">
        <header className="sidebar-header">
          <Link to="/">← Übersicht</Link>
          <div className="map-title-row">
            <h2>{map.name}</h2>
            <IconButton
              icon={Pencil}
              label="Karte bearbeiten"
              className="icon-button"
              hint={editing ? "Erst die Bearbeitung des Objekts abschließen." : "Name, Welt und Bild ändern oder die Karte löschen"}
              onClick={() => setShowSettings(true)}
              disabled={editing !== null}
            />
          </div>
          <ExportControls />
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
      </SidePanel>

      <main
        className="map-main"
        style={{ "--inset-left": `${insets.left}px`, "--inset-right": `${insets.right}px` } as React.CSSProperties}
      >
        {imageUrl && layers && frame && (
          <MapCanvas imageUrl={imageUrl} frame={frame} insets={insets}>
            {(leaflet) => (
              <>
                <ObjectsOverlay
                  map={leaflet}
                  frame={frame}
                  objects={objects}
                  layers={layers}
                  draft={draft}
                  selectedId={selectedId}
                  editing={editing}
                  snapLayerId={editing ? editing.layerId : map.activeLayerId}
                  snapping={snapping}
                  onSelect={setSelected}
                  onGeometryChange={onGeometryChange}
                />
                <FocusController
                  map={leaflet}
                  frame={frame}
                  objects={objects}
                  request={focus}
                  insets={insets}
                />
                <PartyMarker map={leaflet} frame={frame} position={map.partyPosition} />
                <PresentationToolbar
                  map={leaflet}
                  record={map}
                  frame={frame}
                  layers={layers}
                  objects={objects}
                  mapName={mapName}
                  locked={draft !== null || editing !== null || drawing}
                  expanded={presentationToolbar}
                  onExpandedChange={setPresentationToolbar}
                />
                <DrawToolbar
                  map={leaflet}
                  frame={frame}
                  disabled={draft !== null || editing !== null}
                  onDrawn={onDrawn}
                  onDrawingChange={setDrawing}
                  snapping={snapping}
                  onSnappingChange={setSnapping}
                  expanded={objectToolbar}
                  onExpandedChange={setObjectToolbar}
                />
              </>
            )}
          </MapCanvas>
        )}
      </main>

      {selected && layers && (
        <SidePanel
          side="right"
          name="Objekt-Panel"
          pinned={panelPinned}
          onPinnedChange={setPanelPinned}
          forceOpen={editing !== null}
          strip={
            <span className="kind-dot strip-dot" style={{ background: selected.color }} title={selected.name}>
              {selected.kind === "marker" ? "●" : "▰"}
            </span>
          }
        >
        <ObjectPanel
          key={selected.id}
          object={selected}
          editing={editing}
          layers={layers}
          maps={allMaps}
          otherNames={otherNames}
          onStartEdit={() => setEditing(selected)}
          onChange={setEditing}
          onSave={async () => {
            if (editing) await saveObject(editing, neighborEdits);
            setEditing(null);
          }}
          onCancel={() => (dirty ? setConfirmDiscard(true) : setEditing(null))}
          onDelete={() => setConfirmDelete(selected)}
          onClose={() => setSelected(null)}
        />
        </SidePanel>
      )}

      {draft && layers && (
        <CreateObjectDialog
          kind={draft.kind}
          suggestedName={suggestName(DEFAULT_NAMES[draft.kind], existingNames)}
          existingNames={existingNames}
          layers={layers}
          activeLayerId={map.activeLayerId}
          onCancel={() => setDraft(null)}
          onSave={async (name, layerId) => {
            // Eingerastete Ecken mit den sichtbaren Polygonen der gewählten Ebene verbinden (Issue #12).
            let finalDraft = draft;
            let neighbors: NeighborShapes = {};
            if (snapping && draft.kind === "region" && draft.shape.type === "polygon") {
              const byId = new Map((layers ?? []).map((l) => [l.id, l]));
              const linked = linkNewRing(
                draft.shape.points,
                regionNeighbors(storedObjects, layerId, null, (o) => isObjectVisible(o, byId)),
              );
              finalDraft = { kind: "region", shape: { type: "polygon", points: linked.points } };
              neighbors = linked.neighbors;
            }
            const obj = await createObject(map.id, finalDraft, name, layerId, neighbors);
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
            {confirmDelete.kind === "marker" ? "Der Marker" : "Die Region"} wird endgültig gelöscht.
          </p>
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

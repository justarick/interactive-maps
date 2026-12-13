import L from "leaflet";
import { useEffect, useRef } from "react";
import type { Draft, NeighborShapes } from "../data/objects";
import {
  DEFAULT_COLOR,
  DEFAULT_FILL_OPACITY,
  DEFAULT_ICON,
  type Layer,
  type MapObject,
  type Point,
  type RegionShape,
} from "../data/types";
import { isObjectVisible } from "../domain/layers";
import { isVisibleToPlayers } from "../domain/presentation";
import {
  applyRingEdit,
  neighborsWithVertex,
  regionNeighbors,
  replaceVertex,
  sharedVertices,
  type Neighbor,
} from "../domain/sharedBorders";
import { fromLatLng, toLatLng } from "./coords";
import { editedLayerToShape, shapeToLayer, SNAP_DISTANCE } from "./geometry";
import { markerIcon } from "./markerIcon";
import { regionStyle, createObjectLayer } from "./objectLayer";

export type GeometryChange = { position: Point } | { shape: RegionShape; neighbors?: NeighborShapes };

interface Props {
  map: L.Map;
  width: number;
  height: number;
  /** Objekte der Karte, mitgeänderte Nachbarn schon mit ihrem ungespeicherten Umriss. */
  objects: MapObject[];
  layers: Layer[];
  draft: Draft | null;
  selectedId: string | null;
  /** Objekt im Bearbeiten-Modus (ungespeicherter Zustand). Seine Geometrie ist verschiebbar. */
  editing: MapObject | null;
  /** Ebene, an deren sichtbaren Polygonen Punkte einrasten (Issue #12). */
  snapLayerId: string | null;
  snapping: boolean;
  onSelect: (id: string) => void;
  onGeometryChange: (change: GeometryChange) => void;
}

/** Polygone der Einrast-Ebene auf der Karte, damit Nachbarn beim Ziehen live mitwandern. */
type SnapTargets = Map<string, L.Polygon>;

/**
 * Zeichnet alle sichtbaren Marker/Regionen, einen offenen Entwurf und das Objekt in Bearbeitung.
 * Was die Spieler nicht sehen, erscheint blass (Issue #6).
 */
export function ObjectsOverlay(props: Props) {
  const { map, width, height, objects, layers, draft, selectedId, editing, snapLayerId, onSelect } = props;

  const editingId = editing?.id ?? null;
  const snapTargets = useRef<SnapTargets>(new Map());
  /** Nachbarn, deren Ecke gerade mitgezogen wird: an ihnen darf der Punkt nicht einrasten. */
  const snapExcluded = useRef(new Set<string>());

  useEffect(() => {
    const layersById = new Map(layers.map((l) => [l.id, l]));
    const group = L.layerGroup();
    const targets: SnapTargets = new Map();
    // Während der Bearbeitung kein Auswahlwechsel (ungespeicherte Änderungen).
    const select = (id: string) => () => !editingId && onSelect(id);

    const visible = objects.filter((o) => o.id !== editingId && isObjectVisible(o, layersById));
    // Regionen zuerst, damit Marker darüber liegen.
    const ordered = [...visible.filter((o) => o.kind === "region"), ...visible.filter((o) => o.kind === "marker")];
    for (const obj of ordered) {
      const layer = createObjectLayer(obj, width, height, {
        selected: obj.id === selectedId,
        hiddenFromPlayers: !isVisibleToPlayers(obj, layersById),
      });
      // Geoman läuft im Opt-in-Modus: Nur ausdrücklich freigegebene Layer sind Einrast-Ziele.
      if (obj.kind === "region" && obj.shape.type === "polygon" && obj.layerId === snapLayerId && layer instanceof L.Polygon) {
        layer.options.snapIgnore = snapExcluded.current.has(obj.id);
        targets.set(obj.id, layer);
      }
      layer.on("click", select(obj.id));
      group.addLayer(layer);
    }
    snapTargets.current = targets;

    if (draft) {
      group.addLayer(
        draft.kind === "marker"
          ? L.marker(toLatLng(draft.position, width, height), {
              icon: markerIcon(DEFAULT_COLOR, DEFAULT_ICON, { draft: true }),
              interactive: false,
            })
          : shapeToLayer(draft.shape, width, height, {
              color: DEFAULT_COLOR,
              fillOpacity: DEFAULT_FILL_OPACITY,
              dashArray: "6 4",
              weight: 2,
              interactive: false,
            }),
      );
    }

    group.addTo(map);
    return () => {
      group.remove();
    };
  }, [map, width, height, objects, layers, draft, selectedId, editingId, snapLayerId, onSelect]);

  if (!editing) return null;
  const layersById = new Map(layers.map((l) => [l.id, l]));
  const neighbors = regionNeighbors(objects, editing.layerId, editing.id, (o) => isObjectVisible(o, layersById));
  return (
    <EditableObject
      {...props}
      editing={editing}
      neighbors={neighbors}
      snapTargets={snapTargets}
      snapExcluded={snapExcluded}
    />
  );
}

interface EditableProps extends Props {
  editing: MapObject;
  neighbors: Neighbor[];
  snapTargets: React.RefObject<SnapTargets>;
  snapExcluded: React.RefObject<Set<string>>;
}

type VertexEvent = L.LeafletEvent & { indexPath?: number[] };

/** Geoman: Index der Ecke aus `indexPath` (bei Polygonen [Ring, Ecke]). */
const vertexIndex = (e: VertexEvent) => e.indexPath?.[e.indexPath.length - 1] ?? -1;

/**
 * Das Objekt in Bearbeitung: Marker per Drag verschiebbar, Regionen mit Geoman-Eckpunkten.
 * Der Layer wird nur beim Start der Bearbeitung erzeugt, damit das Ziehen nicht unterbrochen wird;
 * Darstellungsänderungen (Farbe, Icon …) werden auf den bestehenden Layer angewendet.
 *
 * Polygone teilen Ecken mit Nachbarn derselben Ebene (Issue #12): Eine gezogene gemeinsame Ecke
 * zieht die Nachbarn mit, ein neuer Punkt auf einer gemeinsamen Kante entsteht auch dort.
 */
function EditableObject({
  map,
  width,
  height,
  editing,
  neighbors,
  snapping,
  snapTargets,
  snapExcluded,
  onGeometryChange,
}: EditableProps) {
  const layerRef = useRef<L.Marker | L.Path | null>(null);
  const changeRef = useRef(onGeometryChange);
  changeRef.current = onGeometryChange;
  const initial = useRef(editing);
  // Aktueller Stand der Nachbarn und des eigenen Umrisses. Wird bei jeder Änderung sofort
  // nachgeführt, weil Geoman mehrere Ereignisse schickt, bevor React neu rendert.
  const neighborsRef = useRef(neighbors);
  neighborsRef.current = neighbors;
  const ringRef = useRef<Point[]>(editing.kind === "region" && editing.shape.type === "polygon" ? editing.shape.points : []);
  const snappingRef = useRef(snapping);
  snappingRef.current = snapping;
  const markSharedRef = useRef(() => {});

  useEffect(() => {
    const obj = initial.current;
    if (obj.kind === "marker") {
      const marker = L.marker(toLatLng(obj.position, width, height), {
        icon: markerIcon(obj.color, obj.icon, { selected: true }),
        draggable: true,
        autoPan: true,
        zIndexOffset: 2000,
      });
      marker.on("dragend", () =>
        changeRef.current({ position: fromLatLng(marker.getLatLng(), width, height) }),
      );
      marker.addTo(map);
      layerRef.current = marker;
      return () => {
        marker.remove();
        layerRef.current = null;
      };
    }

    const type = obj.shape.type;
    const path = shapeToLayer(obj.shape, width, height, {
      ...regionStyle(obj, true),
      pmIgnore: false,
    });
    path.addTo(map);
    layerRef.current = path;

    if (type === "circle") {
      path.pm.enable({ allowSelfIntersection: false, snappable: false });
      const report = () => {
        const shape = editedLayerToShape(type, path, width, height);
        if (shape) changeRef.current({ shape });
      };
      path.on("pm:edit", report);
      return () => {
        path.off("pm:edit", report);
        path.pm.disable();
        path.remove();
        layerRef.current = null;
      };
    }

    const ll = (p: Point) => toLatLng(p, width, height);
    const currentRing = () =>
      ((path as L.Polygon).getLatLngs() as L.LatLng[][])[0].map((x) => fromLatLng(x, width, height));
    /** Nachbarn auf der Karte auf ihren (ggf. mitgezogenen) Umriss setzen. */
    const showNeighbor = (id: string, ring: Point[]) => snapTargets.current?.get(id)?.setLatLngs(ring.map(ll));

    // Gemeinsame Ecken erscheinen gefüllt. Geoman hält seine Eckpunkte in `_markers` (nicht öffentlich).
    const markShared = () => {
      const markers = (path.pm as unknown as { _markers?: L.Marker[][] })._markers?.[0] ?? [];
      const shared = sharedVertices(ringRef.current, neighborsRef.current);
      markers.forEach((m, i) => m.getElement()?.classList.toggle("shared-vertex", !!shared[i]));
    };
    markSharedRef.current = markShared;

    let drag: { from: Point; coupled: Neighbor[] } | null = null;
    const onDragStart = (e: VertexEvent) => {
      const from = ringRef.current[vertexIndex(e)];
      const coupled = from && snappingRef.current ? neighborsWithVertex(from, neighborsRef.current) : [];
      drag = from ? { from, coupled } : null;
      // Die mitgezogenen Nachbarn sind keine Einrast-Ziele, sonst bliebe der Punkt an sich selbst hängen.
      const excluded = snapExcluded.current!;
      excluded.clear();
      coupled.forEach((n) => excluded.add(n.id));
      snapTargets.current?.forEach((layer, id) => (layer.options.snapIgnore = excluded.has(id)));
    };
    const onDrag = (e: VertexEvent) => {
      if (!drag?.coupled.length) return;
      const to = currentRing()[vertexIndex(e)];
      if (!to) return;
      for (const n of drag.coupled) showNeighbor(n.id, replaceVertex(n.points, drag.from, to) ?? n.points);
    };
    const onDragEnd = () => {
      // Zurück auf den letzten Stand; pm:edit übernimmt gleich danach das Ergebnis. Setzt Geoman
      // die Ecke zurück (Selbstüberschneidung), bleibt es dabei.
      drag?.coupled.forEach((n) => showNeighbor(n.id, n.points));
      drag = null;
      snapExcluded.current!.clear();
    };
    const onEdit = () => {
      const result = applyRingEdit(ringRef.current, currentRing(), neighborsRef.current, snappingRef.current);
      ringRef.current = result.points;
      neighborsRef.current = neighborsRef.current.map((n) =>
        result.neighbors[n.id] ? { ...n, points: result.neighbors[n.id] } : n,
      );
      for (const [id, ring] of Object.entries(result.neighbors)) showNeighbor(id, ring);
      changeRef.current({ shape: { type: "polygon", points: result.points }, neighbors: result.neighbors });
      markShared();
    };

    path.on("pm:markerdragstart", onDragStart);
    path.on("pm:markerdrag", onDrag);
    path.on("pm:markerdragend", onDragEnd);
    path.on("pm:edit", onEdit);
    path.on("pm:layerreset", markShared);
    return () => {
      path.off("pm:markerdragstart", onDragStart);
      path.off("pm:markerdrag", onDrag);
      path.off("pm:markerdragend", onDragEnd);
      path.off("pm:edit", onEdit);
      path.off("pm:layerreset", markShared);
      path.pm.disable();
      path.remove();
      layerRef.current = null;
      markSharedRef.current = () => {};
    };
  }, [map, width, height, snapTargets, snapExcluded]);

  // Einrasten an/aus, auch mitten in der Bearbeitung: Geoman baut seine Eckpunkte dafür neu auf.
  useEffect(() => {
    const layer = layerRef.current;
    if (!(layer instanceof L.Polygon)) return;
    layer.pm.disable();
    layer.pm.enable({
      allowSelfIntersection: false,
      snappable: snapping,
      snapDistance: SNAP_DISTANCE,
      snapMiddle: false,
    });
    markSharedRef.current();
  }, [snapping]);

  // Gemeinsame Ecken neu kennzeichnen, wenn sich die Nachbarn ändern (z. B. Ebenenwechsel).
  useEffect(() => markSharedRef.current(), [neighbors]);

  // Darstellung live nachführen.
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    if (editing.kind === "marker" && layer instanceof L.Marker) {
      layer.setIcon(markerIcon(editing.color, editing.icon, { selected: true }));
    } else if (editing.kind === "region" && layer instanceof L.Path) {
      layer.setStyle(regionStyle(editing, true));
    }
  }, [editing]);

  return null;
}

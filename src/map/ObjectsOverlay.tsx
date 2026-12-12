import L from "leaflet";
import { useEffect, useRef } from "react";
import type { Draft } from "../data/objects";
import {
  DEFAULT_COLOR,
  DEFAULT_FILL_OPACITY,
  DEFAULT_ICON,
  type AreaShape,
  type Layer,
  type MapObject,
  type Point,
} from "../data/types";
import { isObjectVisible } from "../domain/layers";
import { fromLatLng, toLatLng } from "./coords";
import { editedLayerToShape, shapeToLayer } from "./geometry";
import { markerIcon } from "./markerIcon";

const SELECTED_STROKE = "#c9a45c";

interface Props {
  map: L.Map;
  width: number;
  height: number;
  objects: MapObject[];
  layers: Layer[];
  draft: Draft | null;
  selectedId: string | null;
  /** Objekt im Bearbeiten-Modus (ungespeicherter Zustand). Seine Geometrie ist verschiebbar. */
  editing: MapObject | null;
  onSelect: (id: string) => void;
  onGeometryChange: (change: { position: Point } | { shape: AreaShape }) => void;
}

/** Zeichnet alle sichtbaren Marker/Areas, einen offenen Entwurf und das Objekt in Bearbeitung. */
export function ObjectsOverlay(props: Props) {
  const { map, width, height, objects, layers, draft, selectedId, editing, onSelect } = props;

  const editingId = editing?.id ?? null;

  useEffect(() => {
    const layersById = new Map(layers.map((l) => [l.id, l]));
    const group = L.layerGroup();
    // Während der Bearbeitung kein Auswahlwechsel (ungespeicherte Änderungen).
    const select = (id: string) => () => !editingId && onSelect(id);

    const visible = objects.filter((o) => o.id !== editingId && isObjectVisible(o, layersById));
    // Areas zuerst, damit Marker darüber liegen.
    for (const obj of visible) {
      if (obj.kind !== "area") continue;
      const selected = obj.id === selectedId;
      const path = shapeToLayer(obj.shape, width, height, areaStyle(obj, selected));
      path.bindTooltip(escapeHtml(obj.name), {
        permanent: !!obj.showLabel,
        direction: "center",
        className: obj.showLabel ? "map-label" : "",
      });
      path.on("click", select(obj.id));
      group.addLayer(path);
    }
    for (const obj of visible) {
      if (obj.kind !== "marker") continue;
      const selected = obj.id === selectedId;
      const marker = L.marker(toLatLng(obj.position, width, height), {
        icon: markerIcon(obj.color, obj.icon, { selected }),
        keyboard: false,
        zIndexOffset: selected ? 1000 : 0,
      });
      marker.bindTooltip(
        escapeHtml(obj.name),
        obj.showLabel
          ? // Dauerhaftes Label unter der Nadelspitze (tooltipAnchor liegt über der Nadel).
            { permanent: true, direction: "bottom", offset: [0, 32], className: "map-label" }
          : { direction: "top" },
      );
      marker.on("click", select(obj.id));
      group.addLayer(marker);
    }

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
  }, [map, width, height, objects, layers, draft, selectedId, editingId, onSelect]);

  return editing ? <EditableObject {...props} editing={editing} /> : null;
}

/**
 * Das Objekt in Bearbeitung: Marker per Drag verschiebbar, Areas mit Geoman-Eckpunkten.
 * Der Layer wird nur beim Start der Bearbeitung erzeugt, damit das Ziehen nicht unterbrochen wird;
 * Darstellungsänderungen (Farbe, Icon …) werden auf den bestehenden Layer angewendet.
 */
function EditableObject({
  map,
  width,
  height,
  editing,
  onGeometryChange,
}: Props & { editing: MapObject }) {
  const layerRef = useRef<L.Marker | L.Path | null>(null);
  const changeRef = useRef(onGeometryChange);
  changeRef.current = onGeometryChange;
  const initial = useRef(editing);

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
      ...areaStyle(obj, true),
      pmIgnore: false,
    });
    path.addTo(map);
    path.pm.enable({ allowSelfIntersection: false, snappable: false });
    const report = () => {
      const shape = editedLayerToShape(type, path, width, height);
      if (shape) changeRef.current({ shape });
    };
    path.on("pm:edit", report);
    layerRef.current = path;
    return () => {
      path.off("pm:edit", report);
      path.pm.disable();
      path.remove();
      layerRef.current = null;
    };
  }, [map, width, height]);

  // Darstellung live nachführen.
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    if (editing.kind === "marker" && layer instanceof L.Marker) {
      layer.setIcon(markerIcon(editing.color, editing.icon, { selected: true }));
    } else if (editing.kind === "area" && layer instanceof L.Path) {
      layer.setStyle(areaStyle(editing, true));
    }
  }, [editing]);

  return null;
}

function areaStyle(obj: Extract<MapObject, { kind: "area" }>, selected: boolean): L.PathOptions {
  return {
    color: selected ? SELECTED_STROKE : obj.color,
    fillColor: obj.color,
    fillOpacity: obj.fillOpacity,
    weight: selected ? 3 : 2,
  };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

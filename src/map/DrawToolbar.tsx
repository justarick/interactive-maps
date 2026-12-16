import L from "leaflet";
import { ChevronUp, Circle, Magnet, MapPin, Pentagon, Square } from "lucide-static";
import { useEffect, useRef, useState } from "react";
import type { Draft } from "../data/objects";
import { fromLatLng, type ImageFrame } from "./coords";
import { layerToShape, SNAP_DISTANCE } from "./geometry";
import { SvgIcon } from "./SvgIcon";

export type DrawMode = "marker" | "polygon" | "rectangle" | "circle";

const GEOMAN_SHAPES = { polygon: "Polygon", rectangle: "Rectangle", circle: "Circle" } as const;

const TOOLS: { mode: DrawMode; label: string; icon: string; hint: string }[] = [
  { mode: "marker", label: "Marker", icon: MapPin, hint: "Klicken, um den Marker zu setzen" },
  { mode: "polygon", label: "Polygon", icon: Pentagon, hint: "Punkte setzen, ersten Punkt anklicken zum Schließen" },
  { mode: "rectangle", label: "Rechteck", icon: Square, hint: "Erste Ecke klicken, gegenüberliegende Ecke klicken" },
  { mode: "circle", label: "Kreis", icon: Circle, hint: "Mittelpunkt klicken, Radius klicken" },
];

interface Props {
  map: L.Map;
  frame: ImageFrame;
  /** Während ein Entwurf auf Bestätigung wartet, ist das Zeichnen gesperrt. */
  disabled: boolean;
  onDrawn: (draft: Draft) => void;
  /** Meldet, ob gerade ein Zeichenwerkzeug aktiv ist (dann ist z. B. das Drehen gesperrt). */
  onDrawingChange: (drawing: boolean) => void;
  /** Einrasten an Ecken und Kanten (Issue #12); bleibt auch während einer Bearbeitung schaltbar. */
  snapping: boolean;
  onSnappingChange: (snapping: boolean) => void;
  /** Leiste aufgeklappt (im Browser gemerkt, Issue #11). */
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
}

/**
 * Objektleiste oben in der Mitte zum Anlegen neuer Marker und Regionen (nur Symbole). Esc bricht ab.
 * Eingeklappt bleibt ein einzelnes Symbol.
 */
export function DrawToolbar(props: Props) {
  const { map, frame, disabled, onDrawn, onDrawingChange, snapping, onSnappingChange, expanded, onExpandedChange } = props;
  const [mode, setMode] = useState<DrawMode | null>(null);
  const snappingRef = useRef(snapping);
  snappingRef.current = snapping;

  useEffect(() => {
    onDrawingChange(mode !== null);
  }, [mode, onDrawingChange]);

  useEffect(() => {
    if (!mode) return;
    const container = map.getContainer();
    const finish = () => setMode(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && finish();
    window.addEventListener("keydown", onKey);

    if (mode === "marker") {
      container.classList.add("placing-marker");
      const onClick = (e: L.LeafletMouseEvent) => {
        onDrawn({ kind: "marker", position: fromLatLng(e.latlng, frame) });
        finish();
      };
      map.once("click", onClick);
      return () => {
        container.classList.remove("placing-marker");
        map.off("click", onClick);
        window.removeEventListener("keydown", onKey);
      };
    }

    const onCreate = (e: { shape: string; layer: L.Layer }) => {
      const shape = layerToShape(e.shape, e.layer, frame);
      e.layer.remove(); // Darstellung übernimmt ab hier ObjectsOverlay
      if (shape) onDrawn({ kind: "region", shape });
      finish();
    };
    map.on("pm:create", onCreate);
    map.on("pm:drawend", finish);
    map.pm.enableDraw(GEOMAN_SHAPES[mode], {
      snappable: snappingRef.current,
      snapDistance: SNAP_DISTANCE,
      snapMiddle: false,
      continueDrawing: false,
      templineStyle: { color: "#c9a45c" },
      hintlineStyle: { color: "#c9a45c", dashArray: "5 5" },
      pathOptions: { color: "#c9a45c" },
    });
    return () => {
      map.off("pm:create", onCreate);
      map.off("pm:drawend", finish);
      map.pm.disableDraw();
      window.removeEventListener("keydown", onKey);
    };
  }, [map, mode, frame, onDrawn]);

  // Umschalten mitten im Zeichnen: Geoman liest die Option bei jeder Mausbewegung neu.
  useEffect(() => {
    if (!mode || mode === "marker") return;
    const draw = (map.pm.Draw as unknown as Record<string, { options: { snappable?: boolean } } | undefined>)[
      GEOMAN_SHAPES[mode]
    ];
    if (draw) draw.options.snappable = snapping;
  }, [map, mode, snapping]);

  if (!expanded) {
    return (
      <div className="toolbar-slot top">
        <button
          className="toolbar-collapsed"
          title="Objektleiste aufklappen"
          aria-label="Objektleiste aufklappen"
          onClick={() => onExpandedChange(true)}
        >
          <SvgIcon svg={MapPin} />
        </button>
      </div>
    );
  }

  return (
    <div className="toolbar-slot top">
      <div className="draw-toolbar" role="toolbar" aria-label="Objektleiste">
        {TOOLS.map((t) => (
          <button
            key={t.mode}
            title={`${t.label}: ${t.hint}`}
            aria-label={t.label}
            disabled={disabled}
            className={mode === t.mode ? "active" : ""}
            onClick={() => setMode(mode === t.mode ? null : t.mode)}
          >
            <SvgIcon svg={t.icon} />
          </button>
        ))}
        <button
          title={snapping ? "Einrasten an" : "Einrasten aus"}
          aria-label="Einrasten"
          aria-pressed={snapping}
          className={snapping ? "active" : ""}
          onClick={() => onSnappingChange(!snapping)}
        >
          <SvgIcon svg={Magnet} />
        </button>
        <button
          className="collapse-toolbar"
          title="Objektleiste einklappen"
          aria-label="Objektleiste einklappen"
          onClick={() => {
            setMode(null);
            onExpandedChange(false);
          }}
        >
          <SvgIcon svg={ChevronUp} />
        </button>
      </div>
      {mode && (
        <p className="toolbar-hint">
          {TOOLS.find((t) => t.mode === mode)!.hint} · Esc zum Abbrechen
        </p>
      )}
    </div>
  );
}

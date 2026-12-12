import L from "leaflet";
import { useEffect, useState } from "react";
import type { Draft } from "../data/objects";
import { fromLatLng } from "./coords";
import { layerToShape } from "./geometry";

export type DrawMode = "marker" | "polygon" | "rectangle" | "circle";

const GEOMAN_SHAPES = { polygon: "Polygon", rectangle: "Rectangle", circle: "Circle" } as const;

const TOOLS: { mode: DrawMode; label: string; hint: string }[] = [
  { mode: "marker", label: "📍 Marker", hint: "Klicken, um den Marker zu setzen" },
  { mode: "polygon", label: "⬠ Polygon", hint: "Punkte setzen, ersten Punkt anklicken zum Schließen" },
  { mode: "rectangle", label: "▭ Rechteck", hint: "Erste Ecke klicken, gegenüberliegende Ecke klicken" },
  { mode: "circle", label: "◯ Kreis", hint: "Mittelpunkt klicken, Radius klicken" },
];

interface Props {
  map: L.Map;
  width: number;
  height: number;
  /** Während ein Entwurf auf Bestätigung wartet, ist das Zeichnen gesperrt. */
  disabled: boolean;
  onDrawn: (draft: Draft) => void;
}

/** Werkzeugleiste zum Anlegen neuer Marker und Areas. Esc bricht ab. */
export function DrawToolbar({ map, width, height, disabled, onDrawn }: Props) {
  const [mode, setMode] = useState<DrawMode | null>(null);

  useEffect(() => {
    if (!mode) return;
    const container = map.getContainer();
    const finish = () => setMode(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && finish();
    window.addEventListener("keydown", onKey);

    if (mode === "marker") {
      container.classList.add("placing-marker");
      const onClick = (e: L.LeafletMouseEvent) => {
        onDrawn({ kind: "marker", position: fromLatLng(e.latlng, width, height) });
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
      const shape = layerToShape(e.shape, e.layer, width, height);
      e.layer.remove(); // Darstellung übernimmt ab hier ObjectsOverlay
      if (shape) onDrawn({ kind: "area", shape });
      finish();
    };
    map.on("pm:create", onCreate);
    map.on("pm:drawend", finish);
    map.pm.enableDraw(GEOMAN_SHAPES[mode], {
      snappable: false,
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
  }, [map, mode, width, height, onDrawn]);

  return (
    <div className="draw-toolbar" role="toolbar" aria-label="Zeichenwerkzeuge">
      {TOOLS.map((t) => (
        <button
          key={t.mode}
          title={t.hint}
          disabled={disabled}
          className={mode === t.mode ? "active" : ""}
          onClick={() => setMode(mode === t.mode ? null : t.mode)}
        >
          {t.label}
        </button>
      ))}
      {mode && (
        <span className="draw-hint">
          {TOOLS.find((t) => t.mode === mode)!.hint} · Esc zum Abbrechen
        </span>
      )}
    </div>
  );
}

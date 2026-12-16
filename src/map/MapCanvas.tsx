import L from "leaflet";
import "@geoman-io/leaflet-geoman-free";
import "@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { MapRecord } from "../data/types";
import { rotatedSize } from "../domain/rotation";
import { boundsToRect, fromLatLng, imageBounds, rectToBounds, toLatLng, type ImageFrame } from "./coords";

// Geoman nur dort aktivieren, wo wir es ausdrücklich wollen (pmIgnore: false).
// Achtung: Das gilt auch für die Karte selbst – ohne pmIgnore: false bleibt map.pm undefined.
L.PM.setOptIn(true);

interface Props {
  imageUrl: string;
  frame: ImageFrame;
  /**
   * Was beim Drehen der Karte erhalten bleibt (Issue #20): die Mitte samt Zoom (Spielleiter) oder
   * der ganze sichtbare Ausschnitt, der dafür neu eingepasst wird (Spieleransicht).
   */
  keepOnRotate?: "center" | "view";
  /**
   * Breite der Leisten, die links und rechts über der Karte liegen (px). Das Einpassen des Bildes
   * hält diesen Rand frei.
   */
  insets?: Insets;
  /** Weitere Kartenbestandteile, die die Leaflet-Instanz brauchen. */
  children?: (map: L.Map) => ReactNode;
}

/** Leaflet-Karte mit dem Kartenbild als Grundlage (CRS.Simple). */
export interface Insets {
  left: number;
  right: number;
}

/** Leaflet-Optionen, die Ränder für überlagernde Leisten freihalten. */
export function insetPadding(insets: Insets | undefined, extra = 0): L.FitBoundsOptions {
  return {
    paddingTopLeft: [(insets?.left ?? 0) + extra, extra],
    paddingBottomRight: [(insets?.right ?? 0) + extra, extra],
  };
}

/** Bildrahmen einer Karte, stabil, solange sich Maße und Drehung nicht ändern (für Effekt-Abhängigkeiten). */
export function useImageFrame(map: MapRecord | null | undefined): ImageFrame | null {
  const width = map?.width;
  const height = map?.height;
  const rotation = map?.rotation;
  return useMemo(
    () => (width === undefined || height === undefined || rotation === undefined ? null : { width, height, rotation }),
    [width, height, rotation],
  );
}

export function MapCanvas({ imageUrl, frame, keepOnRotate = "center", insets, children }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<L.Map | null>(null);
  /** Für welchen Bildrahmen der Ausschnitt zuletzt gesetzt wurde. */
  const shownFrame = useRef(frame);
  const insetsRef = useRef(insets);
  insetsRef.current = insets;
  const { width, height, rotation } = frame;

  useEffect(() => {
    const instance = L.map(containerRef.current!, {
      crs: L.CRS.Simple,
      minZoom: -5,
      maxZoom: 4,
      zoomSnap: 0.25,
      attributionControl: false,
      // Zoomen per Mausrad, Doppelklick und + / − (Issue #11).
      zoomControl: false,
      pmIgnore: false,
    });
    // Sofort einen Ausschnitt setzen: Kind-Komponenten (z. B. FocusController) laufen ihre
    // Effekte vor denen dieser Komponente und brauchen eine initialisierte Ansicht.
    instance.fitBounds(imageBounds(frame), insetPadding(insetsRef.current));
    shownFrame.current = frame;
    setMap(instance);
    // Seitenpanels ändern die Größe des Containers → Leaflet muss neu messen.
    const observer = new ResizeObserver(() => instance.invalidateSize());
    observer.observe(containerRef.current!);
    return () => {
      observer.disconnect();
      instance.remove();
      setMap(null);
    };
    // Nur einmal anlegen; Bildwechsel behandelt der nächste Effekt.
  }, []);

  useEffect(() => {
    if (!map) return;
    const current: ImageFrame = { width, height, rotation };
    const bounds = imageBounds(current);
    // Ganz nach hinten: Regionen liegen im selben Pane und müssen über dem Bild bleiben.
    const overlay = imageOverlay(imageUrl, current).addTo(map).bringToBack();
    const prev = shownFrame.current;
    // Während der Ausschnitt neu gesetzt wird, darf ihn die alte Begrenzung nicht zurückschieben.
    map.setMaxBounds(L.latLngBounds([]));
    if (prev.width !== width || prev.height !== height) {
      // Nur bei geänderten Bildmaßen neu einpassen – sonst würde ein laufender Fokus überschrieben.
      map.fitBounds(bounds, insetPadding(insetsRef.current));
    } else if (prev.rotation !== rotation) {
      if (keepOnRotate === "view") {
        map.fitBounds(rectToBounds(boundsToRect(map.getBounds(), prev), current), { animate: false });
      } else {
        map.setView(toLatLng(fromLatLng(map.getCenter(), prev), current), map.getZoom(), { animate: false });
      }
    }
    shownFrame.current = current;
    map.setMaxBounds(bounds.pad(0.5));
    return () => {
      overlay.remove();
    };
  }, [map, imageUrl, width, height, rotation, keepOnRotate]);

  return (
    <>
      <div ref={containerRef} className="map-canvas" />
      {map && children?.(map)}
    </>
  );
}

const SVG_NS = "http://www.w3.org/2000/svg";

/** Verschiebung nach der Drehung, damit das gedrehte Bild wieder bei (0, 0) beginnt. */
const ROTATE_TRANSFORM: Record<90 | 180 | 270, (w: number, h: number) => string> = {
  90: (_w, h) => `translate(${h} 0) rotate(90)`,
  180: (w, h) => `translate(${w} ${h}) rotate(180)`,
  270: (w) => `translate(0 ${w}) rotate(270)`,
};

/**
 * Kartenbild als Leaflet-Layer. Gedreht als SVG mit dem Originalbild darin (ADR 0022): Das Bild
 * wird nicht neu berechnet, der Browser dreht es nur beim Zeichnen.
 */
function imageOverlay(url: string, frame: ImageFrame): L.ImageOverlay | L.SVGOverlay {
  const bounds = imageBounds(frame);
  if (frame.rotation === 0) return L.imageOverlay(url, bounds);
  const shown = rotatedSize(frame.width, frame.height, frame.rotation);
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${shown.width} ${shown.height}`);
  svg.setAttribute("preserveAspectRatio", "none");
  const image = document.createElementNS(SVG_NS, "image");
  image.setAttribute("href", url);
  image.setAttribute("width", String(frame.width));
  image.setAttribute("height", String(frame.height));
  image.setAttribute("preserveAspectRatio", "none");
  image.setAttribute("transform", ROTATE_TRANSFORM[frame.rotation](frame.width, frame.height));
  svg.append(image);
  return L.svgOverlay(svg, bounds);
}

import L from "leaflet";
import "@geoman-io/leaflet-geoman-free";
import "@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { imageBounds } from "./coords";

// Geoman nur dort aktivieren, wo wir es ausdrücklich wollen (pmIgnore: false).
// Achtung: Das gilt auch für die Karte selbst – ohne pmIgnore: false bleibt map.pm undefined.
L.PM.setOptIn(true);

interface Props {
  imageUrl: string;
  width: number;
  height: number;
  /** Zoom-Buttons anzeigen (Standard); die Spieler-Ansicht verzichtet darauf. */
  zoomControl?: boolean;
  /** Weitere Kartenbestandteile, die die Leaflet-Instanz brauchen. */
  children?: (map: L.Map) => ReactNode;
}

/** Leaflet-Karte mit dem Kartenbild als Grundlage (CRS.Simple). */
export function MapCanvas({ imageUrl, width, height, zoomControl = true, children }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<L.Map | null>(null);
  /** Für welche Bildmaße der Ausschnitt zuletzt eingepasst wurde. */
  const fittedFor = useRef("");

  useEffect(() => {
    const instance = L.map(containerRef.current!, {
      crs: L.CRS.Simple,
      minZoom: -5,
      maxZoom: 4,
      zoomSnap: 0.25,
      attributionControl: false,
      zoomControl,
      pmIgnore: false,
    });
    // Sofort einen Ausschnitt setzen: Kind-Komponenten (z. B. FocusController) laufen ihre
    // Effekte vor denen dieser Komponente und brauchen eine initialisierte Ansicht.
    instance.fitBounds(imageBounds(width, height));
    fittedFor.current = `${width}x${height}`;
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
    const bounds = imageBounds(width, height);
    const overlay = L.imageOverlay(imageUrl, bounds).addTo(map);
    // Nur bei geänderten Bildmaßen neu einpassen – sonst würde ein laufender Fokus überschrieben.
    const size = `${width}x${height}`;
    if (fittedFor.current !== size) {
      map.fitBounds(bounds);
      fittedFor.current = size;
    }
    map.setMaxBounds(bounds.pad(0.5));
    return () => {
      overlay.remove();
    };
  }, [map, imageUrl, width, height]);

  return (
    <>
      <div ref={containerRef} className="map-canvas" />
      {map && children?.(map)}
    </>
  );
}

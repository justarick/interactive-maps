/** Alle Positionen sind auf das Kartenbild normiert: x, y ∈ [0, 1], Ursprung oben links. */
export type Point = { x: number; y: number };

/** Drehung einer Karte im Uhrzeigersinn, nur in 90°-Schritten (Issue #20, ADR 0022). */
export type Rotation = 0 | 90 | 180 | 270;

export interface MapRecord {
  id: string;
  name: string;
  world: string;
  imageId: string;
  thumbnailId: string;
  /** Pixelmaße des aktuellen Bildes (für Seitenverhältnis und Leaflet-Bounds). */
  width: number;
  height: number;
  /** Drehung beim Anzeigen; Bild und Positionen bleiben ungedreht gespeichert (ADR 0022). */
  rotation: Rotation;
  activeLayerId: string;
  /** Position der Spielergruppe auf dieser Karte, falls gesetzt (Issue #6). */
  partyPosition?: Point;
  createdAt: number;
  updatedAt: number;
}

export interface ImageRecord {
  id: string;
  blob: Blob;
}

export interface Layer {
  id: string;
  mapId: string;
  name: string;
  /** Sortierreihenfolge in der Seitenleiste, aufsteigend = oben. */
  order: number;
  visible: boolean;
  /** Für die Spieleransicht freigegeben (ADR 0013); neue Ebenen sind verborgen. */
  playerVisible: boolean;
}

interface MapObjectBase {
  id: string;
  mapId: string;
  name: string;
  /** Genau eine Ebene derselben Karte (ADR 0011). */
  layerId: string;
  color: string;
  visible: boolean;
  /** Für die Spieleransicht freigegeben (ADR 0013); neue Objekte sind verborgen. */
  playerVisible: boolean;
  /** Kurzbeschreibung als Klartext, nur für den Spielleiter (ADR 0015). */
  description: string;
  /**
   * Name dauerhaft auf der Karte anzeigen (sonst nur beim Hovern).
   * Optional, weil ältere Marker das Feld noch nicht haben – fehlt es, gilt "aus".
   */
  showLabel?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Marker extends MapObjectBase {
  kind: "marker";
  position: Point;
  icon: string;
  linkedMapId?: string;
}

/** Rechtecke werden seit Schema 6 als Polygon gespeichert (Issue #12, ADR 0019). */
export type RegionShape =
  | { type: "polygon"; points: Point[] }
  /** radius normiert auf die Bildbreite */
  | { type: "circle"; center: Point; radius: number };

export interface Region extends MapObjectBase {
  kind: "region";
  shape: RegionShape;
  fillOpacity: number;
}

export type MapObject = Marker | Region;
export type MapObjectKind = MapObject["kind"];

export const DEFAULT_COLOR = "#808080";
export const DEFAULT_FILL_OPACITY = 0.3;
export const DEFAULT_ICON = "pin";

/** Einstellung der App (Schlüssel/Wert); zählt nicht zu den Inhalten und wird nicht exportiert. */
export interface Setting {
  key: string;
  value: unknown;
}

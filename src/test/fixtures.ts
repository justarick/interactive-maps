import { db, newId } from "../data/db";
import {
  DEFAULT_COLOR,
  DEFAULT_FILL_OPACITY,
  type Layer,
  type MapRecord,
  type Marker,
  type Region,
  type Rotation,
} from "../data/types";

/** Testdaten-Bausteine mit sinnvollen Standardwerten; Abweichungen per `overrides`. */
export function makeMap(overrides: Partial<MapRecord> = {}): MapRecord {
  return {
    id: newId(),
    name: "Westmark",
    world: "Aventurien",
    imageId: newId(),
    thumbnailId: newId(),
    width: 1600,
    height: 1000,
    rotation: 0,
    activeLayerId: "",
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

export function makeLayer(mapId: string, overrides: Partial<Layer> = {}): Layer {
  return { id: newId(), mapId, name: "Ebene 1", order: 0, visible: true, playerVisible: false, ...overrides };
}

export function makeMarker(mapId: string, layerId: string, overrides: Partial<Marker> = {}): Marker {
  return {
    id: newId(),
    mapId,
    kind: "marker",
    name: "Marker",
    layerId,
    color: DEFAULT_COLOR,
    visible: true,
    playerVisible: false,
    description: "",
    showLabel: false,
    position: { x: 0.5, y: 0.5 },
    icon: "pin",
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

export function makeRegion(mapId: string, layerId: string, overrides: Partial<Region> = {}): Region {
  return {
    id: newId(),
    mapId,
    kind: "region",
    name: "Region",
    layerId,
    color: DEFAULT_COLOR,
    visible: true,
    playerVisible: false,
    description: "",
    showLabel: false,
    shape: { type: "polygon", points: [{ x: 0.1, y: 0.1 }, { x: 0.3, y: 0.1 }, { x: 0.2, y: 0.3 }] },
    fillOpacity: DEFAULT_FILL_OPACITY,
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

/** Legt eine Karte mit Ebenen und Bild-Blobs in der Datenbank an. */
export async function seedMap(options: { name?: string; layerNames?: string[]; rotation?: Rotation } = {}) {
  const map = makeMap({ name: options.name ?? "Westmark", rotation: options.rotation ?? 0 });
  const layers = (options.layerNames ?? ["Ebene 1"]).map((name, order) =>
    makeLayer(map.id, { name, order }),
  );
  map.activeLayerId = layers[0].id;
  await db.images.bulkAdd([
    { id: map.imageId, blob: new Blob(["bild"], { type: "image/png" }) },
    { id: map.thumbnailId, blob: new Blob(["vorschau"], { type: "image/webp" }) },
  ]);
  await db.layers.bulkAdd(layers);
  await db.maps.add(map);
  return { map, layers };
}

import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import { db } from "../data/db";
import type { MapObject, MapRecord } from "../data/types";

/** Kartenübergreifender Index aller Objekte und Karten – für die globale Suche und den Lösch-Dialog der Karte. */
export interface ObjectIndex {
  objects: MapObject[];
  mapsById: Map<string, MapRecord>;
}

const EMPTY: ObjectIndex = { objects: [], mapsById: new Map() };

export function useObjectIndex(): ObjectIndex {
  const objects = useLiveQuery(() => db.objects.toArray());
  const maps = useLiveQuery(() => db.maps.toArray());
  return useMemo(() => {
    if (!objects || !maps) return EMPTY;
    return { objects, mapsById: new Map(maps.map((m) => [m.id, m])) };
  }, [objects, maps]);
}

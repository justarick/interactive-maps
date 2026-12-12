import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import { db } from "../data/db";
import type { MapObject, MapRecord } from "../data/types";

/** Kartenübergreifender Index aller Objekte – für Notiz-Links, Rückverweise und Autovervollständigung. */
export interface ObjectIndex {
  objects: MapObject[];
  byId: Map<string, MapObject>;
  mapsById: Map<string, MapRecord>;
}

const EMPTY: ObjectIndex = { objects: [], byId: new Map(), mapsById: new Map() };

export function useObjectIndex(): ObjectIndex {
  const objects = useLiveQuery(() => db.objects.toArray());
  const maps = useLiveQuery(() => db.maps.toArray());
  return useMemo(() => {
    if (!objects || !maps) return EMPTY;
    return {
      objects,
      byId: new Map(objects.map((o) => [o.id, o])),
      mapsById: new Map(maps.map((m) => [m.id, m])),
    };
  }, [objects, maps]);
}

export const KIND_LABELS = { marker: "Marker", area: "Area" } as const;

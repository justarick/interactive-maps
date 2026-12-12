import L from "leaflet";
import { useEffect } from "react";
import type { Layer, MapObject } from "../data/types";
import { isVisibleToPlayers } from "../domain/presentation";
import { createObjectLayer } from "./objectLayer";

interface Props {
  map: L.Map;
  width: number;
  height: number;
  objects: MapObject[];
  layers: Layer[];
}

/** Spieler-Ansicht: nur freigegebene Objekte, nicht anklickbar, Namen nur als dauerhaftes Label. */
export function PlayerObjectsOverlay({ map, width, height, objects, layers }: Props) {
  useEffect(() => {
    const layersById = new Map(layers.map((l) => [l.id, l]));
    const shown = objects.filter((o) => isVisibleToPlayers(o, layersById));
    const group = L.layerGroup();
    for (const obj of [...shown.filter((o) => o.kind === "area"), ...shown.filter((o) => o.kind === "marker")]) {
      group.addLayer(createObjectLayer(obj, width, height, { presentation: true }));
    }
    group.addTo(map);
    return () => {
      group.remove();
    };
  }, [map, width, height, objects, layers]);
  return null;
}

import L from "leaflet";
import type { MapObject } from "../data/types";
import { toLatLng } from "./coords";
import { shapeToLayer } from "./geometry";
import { markerIcon } from "./markerIcon";

const SELECTED_STROKE = "#c9a45c";

export interface ObjectLayerOptions {
  selected?: boolean;
  /** Für Spieler verborgen: beim Spielleiter blass, Regionen gestrichelt. */
  hiddenFromPlayers?: boolean;
  /** Spieleransicht: nicht anklickbar, kein Namen beim Hovern (nur dauerhafte Labels). */
  presentation?: boolean;
}

/** Leaflet-Layer für einen Marker oder eine Region, samt Namenslabel. */
export function createObjectLayer(
  obj: MapObject,
  width: number,
  height: number,
  opts: ObjectLayerOptions = {},
): L.Marker | L.Path {
  const interactive = !opts.presentation;
  if (obj.kind === "region") {
    const path = shapeToLayer(obj.shape, width, height, { ...regionStyle(obj, !!opts.selected, opts.hiddenFromPlayers), interactive });
    if (obj.showLabel || interactive) {
      path.bindTooltip(escapeHtml(obj.name), {
        permanent: !!obj.showLabel,
        direction: "center",
        className: obj.showLabel ? "map-label" : "",
      });
    }
    return path;
  }
  const marker = L.marker(toLatLng(obj.position, width, height), {
    icon: markerIcon(obj.color, obj.icon, { selected: opts.selected, hiddenFromPlayers: opts.hiddenFromPlayers }),
    keyboard: false,
    interactive,
    zIndexOffset: opts.selected ? 1000 : 0,
  });
  if (obj.showLabel) {
    // Dauerhaftes Label unter der Nadelspitze (tooltipAnchor liegt über der Nadel).
    marker.bindTooltip(escapeHtml(obj.name), { permanent: true, direction: "bottom", offset: [0, 32], className: "map-label" });
  } else if (interactive) {
    marker.bindTooltip(escapeHtml(obj.name), { direction: "top" });
  }
  return marker;
}

export function regionStyle(
  obj: Extract<MapObject, { kind: "region" }>,
  selected: boolean,
  hiddenFromPlayers = false,
): L.PathOptions {
  return {
    color: selected ? SELECTED_STROKE : obj.color,
    fillColor: obj.color,
    fillOpacity: hiddenFromPlayers ? obj.fillOpacity * 0.5 : obj.fillOpacity,
    weight: selected ? 3 : 2,
    dashArray: hiddenFromPlayers ? "6 5" : undefined,
    opacity: hiddenFromPlayers ? 0.6 : 1,
  };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

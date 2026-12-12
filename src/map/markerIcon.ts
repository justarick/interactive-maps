import L from "leaflet";
import { Users } from "lucide-static";
import { getIcon } from "./icons";

interface Options {
  draft?: boolean;
  selected?: boolean;
  /** Für Spieler verborgen: beim Spielleiter blass dargestellt. */
  hiddenFromPlayers?: boolean;
}

/** SVG der Stecknadel (für Karte und Icon-Picker). */
export function pinSvg(color: string, iconId: string, opts: Options = {}): string {
  const symbol = getIcon(iconId).svg;
  const inner = symbol
    ? // Lucide-SVG verschachtelt einbetten, weiß, zentriert im Kopf der Nadel
      symbol
        .replace(/width="24"/, 'x="6" y="5.5" width="12"')
        .replace(/height="24"/, 'height="12"')
        .replace(/stroke="currentColor"/, 'stroke="#fff"')
        .replace(/stroke-width="2"/, 'stroke-width="2.4"')
    : `<circle cx="12" cy="11.5" r="4" fill="#fff" fill-opacity="0.85"/>`;
  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 34" width="28" height="40">
      <path d="M12 1C6 1 1.5 5.5 1.5 11.3 1.5 19 12 33 12 33s10.5-14 10.5-21.7C22.5 5.5 18 1 12 1z"
        fill="${color}" stroke="${opts.selected ? "#c9a45c" : "#111"}"
        stroke-width="${opts.selected ? 2 : 1.2}" ${opts.draft ? 'stroke-dasharray="3 2"' : ""}/>
      ${inner}
    </svg>`;
}

/** Marker-Symbol als DivIcon (keine externen Bilddateien → offline & in beliebiger Farbe). */
export function markerIcon(color: string, iconId: string, opts: Options = {}): L.DivIcon {
  return L.divIcon({
    html: pinSvg(color, iconId, opts),
    className: `map-marker-icon${opts.selected ? " selected" : ""}${opts.hiddenFromPlayers ? " hidden-from-players" : ""}`,
    iconSize: [28, 40],
    iconAnchor: [14, 39],
    tooltipAnchor: [0, -34],
  });
}

/** Symbol der Spielergruppe: feste Darstellung, nicht wählbar (Backlog 0003). */
export function partyIcon(): L.DivIcon {
  const symbol = Users.replace(/stroke="currentColor"/, 'stroke="#1b1d21"').replace(/stroke-width="2"/, 'stroke-width="2.4"');
  return L.divIcon({
    html: `<span class="party-ring"></span><span class="party-symbol">${symbol}</span>`,
    className: "party-marker",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}

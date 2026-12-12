import type { MapObject } from "../data/types";

/**
 * Notiz-Links haben die Form [[ID|Name]] (Name optional).
 * Maßgeblich ist die ID; der Name ist nur Rückfall für tote Links und lesbare Exporte.
 */
export const LINK_PATTERN = /\[\[([0-9a-fA-F-]{36})(?:\|([^\]\n]*))?\]\]/g;

export interface ParsedLink {
  id: string;
  fallbackName: string | undefined;
  from: number;
  to: number;
}

export function parseLinks(text: string): ParsedLink[] {
  return [...text.matchAll(LINK_PATTERN)].map((m) => ({
    id: m[1],
    fallbackName: m[2] || undefined,
    from: m.index,
    to: m.index + m[0].length,
  }));
}

/** Name so bereinigen, dass er den Link nicht zerbricht. */
function safeName(name: string): string {
  return name.replace(/[\]|\n]/g, " ").trim();
}

export function formatLink(id: string, name: string): string {
  return `[[${id}|${safeName(name)}]]`;
}

/** Ersetzt die Rückfall-Namen aller Links durch die aktuellen Namen (tote Links bleiben unverändert). */
export function refreshLinkNames(text: string, nameOf: (id: string) => string | undefined): string {
  return text.replace(LINK_PATTERN, (whole, id: string) => {
    const name = nameOf(id);
    return name === undefined ? whole : formatLink(id, name);
  });
}

export function linksTo(text: string, targetId: string): boolean {
  return parseLinks(text).some((l) => l.id === targetId);
}

/** Alle Objekte (außer dem Ziel selbst), deren Notiz auf das Ziel verlinkt. */
export function findBacklinks(objects: MapObject[], targetId: string): MapObject[] {
  return objects.filter((o) => o.id !== targetId && linksTo(o.note, targetId));
}

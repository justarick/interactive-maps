import type { MapObject, MapRecord } from "../data/types";

export interface SearchHit {
  kind: "marker" | "region" | "map";
  /** Objekt-ID bzw. bei Karten die Karten-ID. */
  id: string;
  mapId: string;
  name: string;
  /** Nur bei Karten: der Welt-Tag. */
  world?: string;
  /** Alle Suchbegriffe (klein geschrieben) – zum Hervorheben. */
  terms: string[];
  score: number;
}

export function searchTerms(query: string): string[] {
  return query.toLocaleLowerCase("de").split(/\s+/).filter(Boolean);
}

/**
 * Durchsucht die Namen der Objekte und optional Karten (Name + Welt).
 * Alle Suchbegriffe müssen vorkommen (Groß-/Kleinschreibung egal).
 * Exakte Treffer und Treffer am Namensanfang stehen vorn.
 */
export function search(query: string, objects: MapObject[], options: { maps?: MapRecord[] } = {}): SearchHit[] {
  const terms = searchTerms(query);
  if (terms.length === 0) return [];
  const hits: SearchHit[] = [];

  for (const map of options.maps ?? []) {
    const hay = `${map.name} ${map.world}`.toLocaleLowerCase("de");
    if (terms.every((t) => hay.includes(t))) {
      hits.push({ kind: "map", id: map.id, mapId: map.id, name: map.name, world: map.world, terms, score: 3 });
    }
  }

  for (const obj of objects) {
    const name = obj.name.toLocaleLowerCase("de");
    if (!terms.every((t) => name.includes(t))) continue;
    const score = (name === terms.join(" ") ? 4 : 0) + (name.startsWith(terms[0]) ? 1 : 0);
    hits.push({ kind: obj.kind, id: obj.id, mapId: obj.mapId, name: obj.name, terms, score });
  }

  return hits.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "de"));
}

/** Zerlegt Text in Abschnitte mit/ohne Treffer – zum Hervorheben. */
export function highlight(text: string, terms: string[]): { text: string; match: boolean }[] {
  if (!text || terms.length === 0) return [{ text, match: false }];
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`(${escaped.join("|")})`, "gi");
  return text
    .split(re)
    .filter(Boolean)
    .map((part) => ({ text: part, match: terms.includes(part.toLocaleLowerCase("de")) }));
}

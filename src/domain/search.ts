import type { MapObject, MapRecord } from "../data/types";
import { LINK_PATTERN } from "./links";

export interface SearchHit {
  kind: "marker" | "area" | "map";
  /** Objekt-ID bzw. bei Karten die Karten-ID. */
  id: string;
  mapId: string;
  name: string;
  /** Textausschnitt aus der Notiz rund um den ersten Treffer (leer, wenn nur der Name passt). */
  snippet: string;
  /** Alle Suchbegriffe (klein geschrieben) – zum Hervorheben. */
  terms: string[];
  score: number;
}

const SNIPPET_RADIUS = 45;

export function searchTerms(query: string): string[] {
  return query.toLocaleLowerCase("de").split(/\s+/).filter(Boolean);
}

/**
 * Notiz als Klartext für Suche und Ausschnitt: Links werden durch den aktuellen Namen ersetzt,
 * gängige Markdown-Zeichen entfernt.
 */
export function noteToPlainText(note: string, nameOf: (id: string) => string | undefined): string {
  return note
    .replace(LINK_PATTERN, (_m, id: string, fallback?: string) => nameOf(id) ?? fallback ?? "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1") // [Text](url)
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "") // Überschriften, Zitate, Listen
    .replace(/\[[ xX]\]\s/g, "") // Checkboxen
    .replace(/[*_`~|]+/g, " ") // Hervorhebungen, Code, Tabellen
    .replace(/^\s*:?-{3,}:?(\s+:?-{3,}:?)*\s*$/gm, "") // Tabellen-Trennzeilen
    .replace(/\s+/g, " ")
    .trim();
}

function makeSnippet(text: string, lower: string, terms: string[]): string {
  const positions = terms.map((t) => lower.indexOf(t)).filter((i) => i >= 0);
  if (positions.length === 0) return "";
  const first = Math.min(...positions);
  let start = Math.max(0, first - SNIPPET_RADIUS);
  let end = Math.min(text.length, first + SNIPPET_RADIUS * 2);
  // An Wortgrenzen ausrichten, damit der Ausschnitt nicht mitten im Wort beginnt/endet.
  if (start > 0) {
    const space = text.indexOf(" ", start);
    if (space !== -1 && space < first) start = space + 1;
  }
  if (end < text.length) {
    const space = text.lastIndexOf(" ", end);
    if (space > first) end = space;
  }
  return (start > 0 ? "… " : "") + text.slice(start, end).trim() + (end < text.length ? " …" : "");
}

/**
 * Durchsucht Objekte (Name + Notiz) und optional Karten (Name + Welt).
 * Alle Suchbegriffe müssen vorkommen (Groß-/Kleinschreibung egal).
 * Treffer im Namen werden vor Treffern nur in der Notiz einsortiert.
 */
export function search(
  query: string,
  objects: MapObject[],
  options: { maps?: MapRecord[]; nameOf: (id: string) => string | undefined },
): SearchHit[] {
  const terms = searchTerms(query);
  if (terms.length === 0) return [];
  const hits: SearchHit[] = [];

  for (const map of options.maps ?? []) {
    const hay = `${map.name} ${map.world}`.toLocaleLowerCase("de");
    if (terms.every((t) => hay.includes(t))) {
      hits.push({ kind: "map", id: map.id, mapId: map.id, name: map.name, snippet: map.world, terms, score: 3 });
    }
  }

  for (const obj of objects) {
    const name = obj.name.toLocaleLowerCase("de");
    const text = noteToPlainText(obj.note, options.nameOf);
    const lower = text.toLocaleLowerCase("de");
    if (!terms.every((t) => name.includes(t) || lower.includes(t))) continue;
    const nameHits = terms.filter((t) => name.includes(t)).length;
    const score =
      (name === terms.join(" ") ? 4 : 0) +
      (name.startsWith(terms[0]) ? 1 : 0) +
      nameHits / terms.length;
    hits.push({
      kind: obj.kind,
      id: obj.id,
      mapId: obj.mapId,
      name: obj.name,
      snippet: makeSnippet(text, lower, terms),
      terms,
      score,
    });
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

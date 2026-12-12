/**
 * Nur für die Migration alter Daten (Schema v2): Notizen hatten Links der Form [[ID|Name]].
 * Seit der Kurzbeschreibung (ADR 0015) gibt es keine Links mehr.
 */
const LEGACY_LINK = /\[\[[0-9a-fA-F-]{36}(?:\|([^\]\n]*))?\]\]/g;

/** Ersetzt alte Notiz-Links durch ihren Namen; alles andere bleibt wörtlich stehen. */
export function noteToDescription(note: string): string {
  return note.replace(LEGACY_LINK, (_whole, name?: string) => name ?? "");
}

/**
 * Namensvorschlag für ein neues Objekt: "Marker", dann "Marker 2", "Marker 3" …
 * (nächste freie Zahl unter den vorhandenen Namen der Karte).
 */
export function suggestName(base: string, existingNames: Iterable<string>): string {
  const taken = new Set(existingNames);
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) {
    const candidate = `${base} ${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}

/** Durchgehend nummerierter Vorschlag: "Ebene 1", "Ebene 2" … (kleinste freie Zahl). */
export function suggestNumberedName(base: string, existingNames: Iterable<string>): string {
  const taken = new Set(existingNames);
  for (let n = 1; ; n++) {
    const candidate = `${base} ${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}

/**
 * Wann erscheint der Willkommens-Dialog? (Backlog 0001)
 * Ein „Start“ ist es, wenn kein anderer Tab der App offen ist und dieser Tab noch nicht
 * begrüßt wurde (Neuladen zeigt ihn nicht erneut).
 */
export function isStartOfWork({ greetedInTab, otherTabOpen }: { greetedInTab: boolean; otherTabOpen: boolean }): boolean {
  return !greetedInTab && !otherTabOpen;
}

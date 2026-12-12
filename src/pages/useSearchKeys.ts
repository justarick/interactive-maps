import { useState, type KeyboardEvent } from "react";

/**
 * Tastatursteuerung für ein Suchfeld mit Trefferliste:
 * ↑/↓ wählt, Enter öffnet (ohne Auswahl den ersten Treffer), Esc leert das Feld.
 */
export function useSearchKeys<T>(hits: T[], onOpen: (hit: T) => void, onClear: () => void) {
  const [activeIndex, setActiveIndex] = useState(-1);
  const clamped = Math.min(activeIndex, hits.length - 1);

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex(Math.min(clamped + 1, hits.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(Math.max(clamped - 1, -1));
    } else if (e.key === "Enter") {
      const hit = hits[Math.max(clamped, 0)];
      if (hit) onOpen(hit);
    } else if (e.key === "Escape") {
      onClear();
      setActiveIndex(-1);
    }
  }

  return { activeIndex: clamped, onKeyDown, resetActive: () => setActiveIndex(-1) };
}

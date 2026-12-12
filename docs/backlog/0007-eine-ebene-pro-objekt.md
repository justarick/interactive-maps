# 0007 – Genau eine Ebene pro Objekt

- **Art:** Feature
- **Status:** Geplant
- **Zielversion:** 1.0.0

## Problem / Ziel

Objekte auf mehreren Ebenen (ADR 0004) machen Seitenleiste, Lösch-Dialog und
Sichtbarkeit kompliziert. Mit den Schaltern „für Spieler“ (0003) käme noch eine
zweite Sichtbarkeitsregel dazu. Künftig gehört jedes Marker- und Area-Objekt zu
**genau einer** Ebene.

Entscheidung: [ADR 0011](../adr/0011-genau-eine-ebene-pro-objekt.md).

## Verhalten

- Datenmodell: `layerId` statt `layerIds[]`.
- Migration (`db.version(n)`): Objekte mit mehreren Ebenen behalten die
  **oberste** ihrer Ebenen.
- **Sichtbarkeit für den Spielleiter:** Ebenen-Auge UND Objekt-Auge (statt
  der bisherigen ODER-Regel).
- **Objekt-Panel:** Auswahlliste statt Checkboxen. Beim Anlegen ist die aktive
  Ebene vorausgewählt. Ändern nur im Bearbeiten-Modus.
- **Seitenleiste:** Jedes Objekt erscheint genau einmal, unter seiner Ebene.
  Objekte lassen sich per **Drag & Drop** in eine andere Ebene ziehen.
- **Ebene löschen:** „Inhalte löschen“ löscht alle Objekte der Ebene,
  „Verschieben nach X“ verschiebt sie nach X. Die Sonderfälle („verliert nur
  die Zuordnung“, „bereits auf X“) entfallen.

## Offene Fragen

- Drag & Drop eines Objekts in eine andere Ebene: Ist das eine Änderung ohne
  „Bearbeiten“, wie das Umsortieren der Ebenen? Oder braucht es den
  Bearbeiten-Modus? Vor der Umsetzung gegen ADR 0006 klären.
- Bestimmt die Reihenfolge innerhalb einer Ebene etwas (Sortierung in der
  Seitenleiste)?

## Stand

Geplant am 2026-12-12. Umsetzung nach 0004, vor 0003.

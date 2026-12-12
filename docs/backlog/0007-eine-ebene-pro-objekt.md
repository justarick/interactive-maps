# 0007 – Genau eine Ebene pro Objekt

- **Art:** Feature
- **Status:** Umgesetzt (noch nicht veröffentlicht)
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
- **Seitenleiste:** Jedes Objekt erscheint genau einmal, unter seiner Ebene,
  innerhalb der Ebene weiterhin **alphabetisch** sortiert. Eine eigene
  Reihenfolge gibt es nicht.
- **Ebene löschen:** „Inhalte löschen“ löscht alle Objekte der Ebene,
  „Verschieben nach X“ verschiebt sie nach X. Die Sonderfälle („verliert nur
  die Zuordnung“, „bereits auf X“) entfallen.

### Objekt per Drag & Drop in eine andere Ebene

- Gezogen wird an einem **Griff** links an der Objektzeile, wie bei den
  Ebenen. Ein Klick auf die Zeile wählt weiterhin nur aus.
- Ziel ist die **Ebenenzeile** oder der **Bereich mit den Objekten** einer
  Ebene. Die Ziel-Ebene wird beim Darüberziehen hervorgehoben. Fallenlassen
  auf die eigene Ebene bewirkt nichts.
- Das Verschieben **wirkt sofort**, ohne „Bearbeiten“, wie das Umsortieren
  der Ebenen. Es zählt als **Änderung** für den Exportstatus
  (`recordChange("content")`), weil es die Sichtbarkeit beeinflusst.
- Solange **irgendein Objekt bearbeitet** wird, ist Drag & Drop für alle
  Objekte gesperrt (wie die Auswahl). Die Ebene des bearbeiteten Objekts
  ändert man dann über die Auswahlliste im Panel.

## Offene Fragen

Keine. Geklärt am 2026-12-12: Verschieben wirkt sofort und zählt als Änderung,
Ziehen am Griff, Ziel ist Ebenenzeile oder Objektbereich, gesperrt während
einer Bearbeitung, alphabetische Sortierung bleibt.

## Stand

Umgesetzt am 2026-12-12, steht im Changelog unter `[Unreleased]`. Beim
nächsten Release den Status auf „Umgesetzt (Version)“ setzen.

- Datenbank-Schema 4 (Migration in `src/data/db.ts`, Auswahl der obersten
  Ebene über `topmostLayerId` in `src/domain/layers.ts`), Export-Format 3.
- `moveObjectToLayer` in `src/data/objects.ts`; Griff und Ziel-Ebene in
  `src/pages/LayerTree.tsx`.
- `LayerCheckboxes` ist durch `LayerSelect` (Auswahlliste „Ebene“) ersetzt.

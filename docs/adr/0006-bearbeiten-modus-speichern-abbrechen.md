# 0006 – Gemeinsamer Bearbeiten-Modus mit Speichern/Abbrechen statt Autosave

- **Status:** akzeptiert
- **Datum:** 2026-12-12

## Kontext

Ursprünglich war Autosave für Notizen geplant. Gleichzeitig sollen
Eigenschaften (Name, Ebenen, Farbe, Symbol, Label) und Geometrie bearbeitbar
sein. Bei Geometrie ist „Abbrechen“ wichtig, weil man sich leicht verzieht.
Beides zu mischen (Notiz mit Autosave, der Rest mit Speichern) wirkt
widersprüchlich.

## Entscheidung

- Grundsatz: **Jedes Bearbeiten startet über einen expliziten
  „Bearbeiten“-Button**, Bearbeiten per Doppelklick gibt es nicht. Das gilt für Objekte,
  Ebenen-Namen (Stift-Button) und Karten.
- Ein Objekt hat **einen** Bearbeiten-Modus für Eigenschaften, Geometrie und
  Notiz. „Speichern“ übernimmt alles, „Abbrechen“ verwirft alles. Autosave
  gibt es nicht.
- Während der Bearbeitung hält `MapPage` eine vollständige Kopie des Objekts
  (`editing`). Die Karte zeigt diese Kopie verschiebbar an.
- Ungespeicherte Änderungen werden abgesichert: Rückfrage bei „Abbrechen“,
  `useBlocker` bei Navigation in der App, `beforeunload` beim Schließen des Tabs.
- Während der Bearbeitung sind Auswahlwechsel, Zeichnen und das Löschen von
  Ebenen gesperrt.
- Das Auge (Sichtbarkeit) wird unabhängig vom Bearbeiten gespeichert. Beim
  Speichern wird `visible` daher nicht überschrieben.

## Folgen

- Ein konsistentes Bedienmodell, Geometrie-Änderungen lassen sich gefahrlos
  ausprobieren.
- Längere Notizen gehen nur verloren, wenn der Nutzer die Rückfrage aktiv
  bestätigt.
- Undo/Redo gibt es in v1 nicht. „Abbrechen“ und der Export sind das
  Sicherheitsnetz.

# 0004 – Notizen werden Kurzbeschreibung

- **Art:** Feature
- **Status:** Geplant
- **Zielversion:** 1.0.0

## Problem / Ziel

Die Markdown-Notizen mit `[[Links]]`, Rückverweisen und Volltextsuche
überschneiden sich mit Obsidian, wo alles Wissen über die Welt liegt. Die App
soll Karten zeigen, nicht Wissen verwalten ([Vision](../vision.md)). Der
Rückbau verkleinert Code und Abhängigkeiten, bevor die Präsentation am Tisch
(0003) darauf aufsetzt.

Entscheidung: [ADR 0015](../adr/0015-kurzbeschreibung-statt-notizen.md).

## Verhalten

| Bisher | Künftig |
|---|---|
| Markdown-Notiz mit CodeMirror-Editor und gerendertem Lesemodus | **Kurzbeschreibung**: einfaches Textfeld, Klartext, Zeilenumbrüche erlaubt, kein Markdown |
| `[[ID\|Name]]`-Links, Autovervollständigung, tote Links | entfallen |
| „Erwähnt in“ (Rückverweise) | entfällt |
| Lösch-Dialoge listen verlinkende Notizen bzw. eingehende Links | entfällt |
| Globale Suche über Objektnamen und Notiztexte | nur noch **Suche nach Objektnamen** (global und in der Karte) |
| Marker → verlinkte Karte | **bleibt** |

- Die Kurzbeschreibung sieht **nur der Spielleiter**, nie die Spieler-Ansicht.
- Bearbeitet wird sie im gemeinsamen Bearbeiten-Modus des Objekts (ADR 0006).
- Abhängigkeiten `@codemirror/*`, `@uiw/react-codemirror`, `react-markdown`
  und `remark-gfm` fallen weg, sofern nichts anderes sie braucht.
- Datenbank: `db.version(n)` mit Migration. Vorhandene Notizen werden zur
  Kurzbeschreibung; `[[ID|Name]]` wird dabei zu `Name`.
- Export: neue `FORMAT_VERSION` 2. Die Kurzbeschreibung steht in `map.json`,
  die `.md`-Dateien entfallen. Exporte mit Format 1 werden mit klarer
  Fehlermeldung abgelehnt ([ADR 0012](../adr/0012-formatstabilitaet-ab-1-0.md)).
  `e2e/fixtures/export-v1.zip` und die zugehörigen Tests entfallen.

## Offene Fragen

- Maximale Länge der Kurzbeschreibung?
- Bleibt die Suche in der Karte als eigenes Feld, oder reicht die globale
  Suche?

## Stand

Geplant am 2026-12-12. Erster Schritt auf dem Weg zu 1.0.

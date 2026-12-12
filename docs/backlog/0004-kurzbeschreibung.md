# 0004 – Notizen werden Kurzbeschreibung

- **Art:** Feature
- **Status:** Umgesetzt (noch nicht veröffentlicht)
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
| Globale Suche über Karten (Name, Welt-Tag) sowie Objektnamen und Notiztexte, mit Textausschnitten | Karten wie bisher, Objekte **nur nach Namen**, keine Textausschnitte |
| Suche in der Karte über Objektnamen und Notiztexte | **bleibt**, nur nach Objektnamen |
| Marker → verlinkte Karte | **bleibt** |

### Kurzbeschreibung

- Sieht **nur der Spielleiter**, nie die Spieler-Ansicht.
- Erscheint **nur im Objekt-Panel**, als Klartext mit Zeilenumbrüchen. Der
  Hover auf der Karte zeigt weiterhin nur den Namen.
- Bearbeitet wird sie im gemeinsamen Bearbeiten-Modus des Objekts (ADR 0006),
  in einem mehrzeiligen Textfeld.
- **Keine Längengrenze.** „Kurz“ ist eine Absicht, keine Regel; Längeres
  gehört nach Obsidian.

### Suche

- Beide Suchen bleiben und nutzen weiter `search()` aus
  `src/domain/search.ts`, aber nur noch über Namen.
- Textausschnitte (`snippet`, `makeSnippet`) und `noteToPlainText` entfallen.
  Bei Karten zeigt die Trefferliste weiter den Welt-Tag.

### Daten und Code

- Feldname im Code, in der Datenbank und im Export: **`description`** statt
  `note`.
- Datenbank: `db.version(n)` mit Migration. Aus `note` wird `description`,
  dabei werden **nur** Links ersetzt (`[[ID|Name]]` → `Name`). Alles andere
  bleibt wörtlich stehen, Markdown-Zeichen werden zu sichtbarem Text.
- Export: neue `FORMAT_VERSION` 2. Die Kurzbeschreibung steht in `map.json`,
  die `.md`-Dateien entfallen. Exporte mit Format 1 werden mit klarer
  Fehlermeldung abgelehnt ([ADR 0012](../adr/0012-formatstabilitaet-ab-1-0.md)).
  `e2e/fixtures/export-v1.zip` und die zugehörigen Tests entfallen.
- Abhängigkeiten: `@codemirror/*` und `@uiw/react-codemirror` fallen weg.
  `react-markdown` und `remark-gfm` **bleiben**, weil das Handbuch
  (`src/pages/HandbookPage.tsx`) sie zum Rendern braucht.
- Wegfallender Code: unter anderem `src/notes/` (Editor, Ansicht,
  Link-Plugin, Objektindex), `src/domain/links.ts` und die Linklisten in den
  Lösch-Dialogen. Was davon noch anderswo genutzt wird, bei der Umsetzung
  prüfen.

## Offene Fragen

Keine. Geklärt am 2026-12-12: keine Längengrenze, beide Suchen bleiben
(nur Namen), Anzeige nur im Objekt-Panel, Migration ersetzt nur Links,
Feldname `description`.

## Stand

Umgesetzt am 2026-12-12, steht im Changelog unter `[Unreleased]`. Beim
nächsten Release den Status auf „Umgesetzt (Version)“ setzen.

- Datenbank-Schema 3 (Migration in `src/data/db.ts`, Umwandlung in
  `src/domain/legacyNotes.ts`), Export-Format 2.
- `src/notes/` und `src/domain/links.ts` entfernt; der Objekt-Index liegt
  jetzt in `src/pages/useObjectIndex.ts`.
- CodeMirror-Pakete deinstalliert.
- `e2e/fixtures/export-v1.zip` und `e2e/links.spec.ts` entfernt; der Test
  „Marker mit verlinkter Karte öffnet diese Karte“ steht jetzt in
  `e2e/maps.spec.ts`.

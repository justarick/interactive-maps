# 0010 – Datensicherung als Prozess statt neuer Speichertechnik

- **Status:** akzeptiert
- **Datum:** 2026-12-12
- **Ersetzt teilweise:** [ADR 0007](0007-export-als-zip-mit-markdown.md) (Export pro Karte, Kollisionsbehandlung beim Import)

## Kontext

Am 2026-12-12 waren alle Daten nach einem Neustart weg: Firefox löschte beim
Beenden alle Website-Daten und damit die IndexedDB. Einen Export gab es nicht.
Die App soll in jedem Browser funktionieren, und die Daten sollen als lesbare
Dateien außerhalb des Browsers überleben können. Ausführliche Klärung:
[Issue #4](https://github.com/justarick/interactive-maps/issues/4).

## Entscheidung

Die App bleibt eine reine Browser-App mit IndexedDB
([ADR 0001](0001-browser-app-mit-indexeddb.md) gilt weiter). Datenverlust wird
**über einen Prozess** verhindert, den die App anleitet und sichtbar macht:

- **Ein Export, immer alles:** „Daten exportieren“ lädt eine ZIP mit allen
  Karten herunter (`interactive-maps-export-JJJJ-MM-TT-HHMM.zip`). Der Export
  einzelner Karten entfällt.
- **Import ersetzt alles:** Ein Import stellt genau den Stand eines Exports her.
  Bei vorhandenen Daten fragt die App vorher nach. Überschreiben pro Karte,
  Kopien und Zusammenführen entfallen.
- **Exportstatus:** Die App merkt sich in der Tabelle `settings` den Zeitpunkt des
  letzten Exports und der letzten Änderung und zeigt beim Export-Button den Status:
  „✓ Exportiert vor …“, „⚠ Nicht exportierte Änderungen“, „⚠ Noch nie
  exportiert“. Als Änderung zählt, was die Darstellung verändert (Inhalte,
  Sichtbarkeit), nicht aber Ebenen-Reihenfolge und aktive Ebene
  (`countsAsChange` in `src/domain/exportState.ts`).
- **Overlay bei Export und Import**, das die App sperrt und Fortschritt samt
  aktuellem Datensatz zeigt.
- **Warnung beim Schließen** (`beforeunload`), solange irgendeine Tabelle außer
  `settings` Daten enthält, also auch künftige Tabellen.
- **Willkommens-Dialog** beim Start der Arbeit: erster Tab der App
  (`BroadcastChannel`), nicht nach dem Neuladen (`sessionStorage`). Er erklärt,
  wo die Daten liegen, mahnt zum Export und bietet den Import an.
- **Handbuch in der App** (`/handbuch`) mit einem Kapitel zur Datensicherung,
  inklusive Ausnahmen für Browser, die beim Beenden löschen.

## Folgen

- Der Schutz hängt an der Gewohnheit, am Ende jeder Sitzung zu exportieren.
  Die Warnung beim Schließen ist nur ein Stolperstein: ohne vorherige
  Interaktion, beim Herunterfahren und bei Abstürzen erscheint sie nicht.
- Die App weiß nicht, ob ein Download tatsächlich gespeichert wurde; ein
  abgebrochener Download zählt trotzdem als Export.
- Zusammenführen von Daten aus zwei Browsern ist nicht mehr möglich.
- Jede neue Schreibfunktion in `src/data/` muss `recordChange` mit der passenden
  Art aufrufen, sonst stimmt der Exportstatus nicht.
- Schema-Version 2 (neue Tabelle `settings`); das Export-Format bleibt
  Version 1, `settings` wird nicht exportiert.

## Verworfene Alternativen

- **Lokaler Node-Dienst**, der in einen Ordner schreibt: robust und
  browserunabhängig, verlangt aber einen Server und stößt ADR 0001 um.
- **File System Access API** (Ordner direkt beschreiben): nur in
  Chromium-Browsern, nicht in Firefox.
- **Desktop-App** (Tauri, Electron): Paketierung und neue Laufzeit, zu viel
  Ballast für eine App mit einem Nutzer.
- **Warnung nur bei nicht exportierten Änderungen:** verworfen zugunsten einer
  Warnung, sobald Daten vorhanden sind.

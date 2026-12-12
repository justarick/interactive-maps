# 0001 – Datensicherung als Prozess

- **Art:** Feature
- **Status:** Umgesetzt (0.3.0)
- **Zielversion:** 0.3.0

## Problem / Ziel

Am 2026-12-12 waren alle Daten nach einem Neustart weg: Firefox war so
eingestellt, dass er beim Beenden Cookies und Website-Daten löscht, und damit
die IndexedDB der App. Es gab keinen Export.

Ziel: Kein Browser-Aufräumen, kein Browserwechsel und keine neue Adresse soll
die Daten mehr vernichten können (die Exporte sind lesbare Dateien in einem
eigenen Ordner, der auch in OneDrive liegen kann). Gelöst wird das **über einen
Prozess, nicht über neue Speichertechnik**: Die App bleibt eine reine
Browser-App mit IndexedDB ([ADR 0001](../adr/0001-browser-app-mit-indexeddb.md)
gilt weiter). Sie soll in jedem Browser funktionieren.

## Verhalten

### Grundsatz

- **Alles oder nichts:** Es gibt nur noch einen Export aller Daten. Der Export
  einzelner Karten entfällt, auch der Button „Exportieren“ in der Kartenansicht.
- Begriffe bleiben **„Exportieren“ und „Importieren“**. Der Button heißt
  **„Daten exportieren“**.
- Dateiname mit Datum und Uhrzeit, damit nichts überschrieben wird:
  `interactive-maps-export-2026-12-12-1430.zip`.

### Import

- Ein Import **ersetzt alle Daten**. Gibt es schon Daten, kommt vorher eine
  Bestätigung: „Alle vorhandenen Daten werden durch den Export vom … ersetzt.
  Nicht exportierte Änderungen gehen verloren.“ Bei leerer App entfällt sie.
- Auswahl pro Karte, Kopien und Zusammenführen entfallen.
- Ältere Exporte bleiben importierbar, auch solche mit einzelnen Karten; sie
  ersetzen dann ebenfalls alles.
- Nach dem Import zeigt der Exportstatus „exportiert“ mit dem Datum des
  eingespielten Exports (`exportedAt` aus dem Manifest).

### Warnung beim Schließen

- Erscheint beim Schließen des Tabs oder Browsers, sobald **irgendeine Tabelle
  der App** Daten enthält, auch künftige Tabellen (z. B. für das Wiki,
  [0002](0002-wiki.md)). Einstellungen der App (Zeitpunkt des letzten Exports,
  Änderungsstand, „begrüßt“) zählen nicht.
- Der Browser zeigt seinen eigenen Standardtext; eigener Text oder Buttons sind
  nicht möglich.
- Grenzen, die wir akzeptieren: ohne vorherigen Klick in der App, beim
  Herunterfahren von Windows und bei Abstürzen erscheint sie nicht.

### Exportstatus

- Button **„Daten exportieren“** und daneben eine **reine Statusanzeige** (ohne
  Klickfunktion), in der Übersicht und in der Seitenleiste der Kartenansicht
  (dort, wo bisher „Exportieren“ stand).
- Zustände: „✓ Exportiert vor 2 Std.“ · „⚠ Nicht exportierte Änderungen“ ·
  „⚠ Noch nie exportiert“.
- **Als Änderung zählt, was die Darstellung der Karte verändert:**

  | Zustand | zählt als Änderung |
  |---|---|
  | Inhalte: Karten, Ebenen, Objekte, Notizen anlegen/bearbeiten/löschen | ✔ |
  | Auge eines Objekts | ✔ |
  | Auge einer Ebene | ✔ |
  | Ebenen-Reihenfolge (ordnet nur den Baum, siehe [ADR 0004](../adr/0004-ebenen-mehrfachzugehoerigkeit.md)) | ✘ |
  | aktive Ebene | ✘ |

  Reihenfolge und aktive Ebene werden weiter gespeichert und exportiert.

### Willkommens-Dialog

- Erscheint **beim Start**: wenn kein anderer Tab der App offen ist
  (Nachfrage per `BroadcastChannel`). Neuladen eines bereits begrüßten Tabs
  (Merker in `sessionStorage`) zeigt ihn nicht erneut. Unabhängig davon, ob
  Daten existieren. Ein zweiter Tab der App (z. B. später die Spieler-Ansicht,
  [0003](0003-spieler-ansicht.md)) zeigt ihn nicht.
- Text:

  > **Willkommen bei Interactive Maps**
  >
  > Hier verwaltest du Karten für deine Spielwelten: Bild hochladen, Marker und
  > Areas auf Ebenen setzen, Notizen schreiben und verlinken.
  >
  > **Wichtig: Deine Daten liegen nur in diesem Browser.** Löscht der Browser
  > seine Daten, etwa beim Beenden oder über „Browserdaten löschen“, sind auch
  > deine Inhalte weg.
  >
  > **Exportiere deshalb am Ende jeder Sitzung alle Daten** über „Daten
  > exportieren“. Bewahre die ZIP-Datei in einem eigenen Ordner auf. Über
  > „Importieren“ holst du sie bei Bedarf zurück.

- Wechselnde Zeile darunter: „Letzter Export: vor …“ · „⚠ Noch nie exportiert“ ·
  „Keine Daten vorhanden. Neu hier oder Daten verloren? Dann importiere deinen
  letzten Export.“
- Aktionen: **Mehr im Handbuch** · **Importieren** · **Loslegen**.

### Handbuch in der App

- Eigene Seite **`/handbuch`**, erzeugt aus `docs/benutzerhandbuch.md` (eine
  Quelle).
- Erreichbar über den Link **„Handbuch“** im Footer der Übersicht und aus dem
  Willkommens-Dialog; Sprungziele per Anker (z. B. `/handbuch#datensicherung`).
- Oben immer sichtbar **„← Zurück zur App“**: führt genau dorthin zurück, wo man
  war (Browser-Verlauf, inklusive Suche bzw. geöffnetem Objekt); bei direktem
  Aufruf zur Übersicht. Öffnet im selben Tab.
- Neues Kapitel **„Datensicherung“**: Firefox-Ausnahme für `localhost:4711`
  („Cookies und Website-Daten“ → „Ausnahmen verwalten“ → Erlauben), im Browser
  „jedes Mal nach dem Speicherort fragen“ einstellen, eigener Ordner (z. B. in
  OneDrive), alte Exporte von Hand aufräumen.

## Umsetzung

1. ADR 0010 „Datensicherung als Prozess“ mit den verworfenen Alternativen:
   lokaler Node-Dienst, der in einen Ordner schreibt (verstößt gegen ADR 0001),
   File System Access API (nicht in Firefox), Desktop-App (Tauri/Electron, zu
   viel Ballast).
2. Zeitpunkt des letzten Exports und Änderungsstand speichert die App im
   Browser neben den Daten. Gehen sie verloren, ist das gewollt: Dann erscheint
   der Willkommens-Dialog mit „Keine Daten vorhanden“.
3. Tests ([testing.md](../testing.md)):
   - Unit: Regeln „zählt als Änderung“, „ist ein Start“, Dateiname
   - Integration: Änderungsstand bei Schreibfunktionen, Import ersetzt alles
   - E2E: Willkommens-Dialog (erster Tab, Neuladen, zweiter Tab), Exportstatus,
     Warnung beim Schließen, Import mit Bestätigung, Handbuch mit Rückweg
4. SPEC, Handbuch (inkl. neues Kapitel, Import, Export), Changelog, README
   nachziehen.
5. Release **0.3.0** nach [releases.md](../releases.md). Der Import ändert sein
   Verhalten grundlegend; solange die Version mit `0.` beginnt, reicht MINOR.

## Offene Fragen

Keine. Alles in der Klärung am 2026-12-12 entschieden.

## Stand

Umgesetzt am 2026-12-12, erschienen in Version 0.3.0. Die fachlichen Regeln
stehen in [SPEC](../SPEC.md) (Abschnitte „Export / Import“, „Datensicherung“,
„Handbuch“), die Entscheidung in
[ADR 0010](../adr/0010-datensicherung-als-prozess.md).

Abweichungen von der Planung: keine. Ergänzt: Ohne Daten zeigt die
Statusanzeige nichts und „Daten exportieren“ ist gesperrt.

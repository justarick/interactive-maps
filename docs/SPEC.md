# Interactive Maps – Spezifikation (v1)

Schmale lokale WebApp zur Verwaltung von Karten für Pen-&-Paper-Spielwelten.

## Betrieb & Technik

- Reine Browser-App, Daten in IndexedDB (Dexie), `navigator.storage.persist()` wird angefragt.
- Start über `npm start` (Build + Auslieferung auf festem Port `4711`). Auch der Dev-Server läuft auf diesem Port, da IndexedDB an den Origin gebunden ist.
- Ist die Datenbank leer, zeigt die App einen deutlichen Hinweis inkl. „Importieren?“ (damit ein falscher Origin nicht wie Datenverlust aussieht).
- Datensicherung als Prozess (siehe unten und ADR 0010): Willkommens-Dialog, Exportstatus, Warnung beim Schließen.
- Stack: Vite + React + TypeScript, Leaflet (`CRS.Simple`) + leaflet-geoman, CodeMirror, react-markdown + remark-gfm, Dexie, JSZip.
- UI-Sprache Deutsch, Code und Bezeichner Englisch.
- Bilder bis ca. 8000 px, ganzes Bild ohne Tiling.

## Übersicht (Startseite)

- Kachelraster aller Karten: Vorschaubild, Name, Welt-Tag.
- Filter nach Welt-Tag.
- Globale Suche über alle Kartendaten (Objektnamen + Notiztexte). Treffer als Liste (Objektname, Typ, Karte, Textausschnitt). Klick → Karte öffnen, auf Objekt zoomen, Notiz öffnen.
- Buttons: „Neue Karte“ (Bild, Name, Welt-Tag), „Daten exportieren“ mit Exportstatus, „Importieren“.
- Footer: Link „Handbuch“ und App-Version.

## Karte

- Felder: Name, Welt-Tag (Freitext), Bild. Keine eigene Notiz, kein Linkziel für `[[…]]`.
- Bild austauschbar. Positionen werden normiert (0–1) gespeichert; bei abweichendem Seitenverhältnis Warnung.
- Löschen mit Bestätigung; der Dialog zeigt eingehende Links aus anderen Karten (einklappbare Liste).
- Suche innerhalb der Karte: nur Daten dieser Karte.
- „Daten exportieren“ mit Exportstatus in der Seitenleiste; kein Export einzelner Karten.

## Ebenen

- Pro Karte frei anlegbar: Name, Reihenfolge (Drag & Drop), Sichtbarkeits-Schalter. Keine Farbe. Keine Standard-Ebene.
- Neue Karte startet automatisch mit „Ebene 1“ (umbenennbar).
- Mindestens eine Ebene pro Karte; die letzte verbleibende Ebene kann nicht gelöscht werden.
- Es gibt immer genau eine **aktive Ebene** (in der Seitenleiste hervorgehoben, per Klick wechselbar). Beim Öffnen: zuletzt aktive, beim ersten Öffnen die oberste. Wird die aktive gelöscht, wird die oberste verbleibende aktiv.
- Löschen einer Ebene fragt immer nach:
  - **Inhalte löschen**: Objekte, die *nur* auf dieser Ebene liegen, werden gelöscht; Objekte auf weiteren Ebenen verlieren nur die Zuordnung.
  - **Verschieben nach Ebene X**: die gelöschte Ebene wird bei allen betroffenen Objekten durch X ersetzt (bereits auf X → bleibt).
  - Dialog zeigt Anzahl und eine **einklappbare Liste** der Objekte, bei denen sich etwas ändert.

## Marker & Areas

- Gehören zu **mindestens einer, beliebig vielen** Ebenen. Im Objekt-Panel ist die letzte Ebenen-Checkbox nicht abwählbar (ausgegraut + Tooltip).
- Sichtbarkeit: sichtbar, wenn **mindestens eine** seiner Ebenen sichtbar ist (ODER) **und** das eigene Auge an ist. Sichtbarkeitszustand wird gespeichert.
- Standardfarbe grau, pro Objekt änderbar.
- **Marker**: Icon aus mitgebündeltem Offline-Icon-Set (Icon-Picker), Name erscheint beim Hover. Optional „verlinkte Karte“ – Klick öffnet diese Karte.
- **Areas**: Polygon; Rechteck und Kreis als Abkürzung. Füllfarbe, Deckkraft, optionales Namenslabel auf der Karte.
- **Anlegen**: Marker platzieren bzw. Polygon schließen → Dialog mit Pflicht-Name und Ebenen-Checkboxen (vorausgewählt: aktive Ebene). Namensvorschlag „Marker“ / „Area“, bei Vorhandensein „Marker 2“, „Marker 3“ … (nächste freie Zahl pro Karte). „Abbrechen“ verwirft das Objekt.
- Namen dürfen doppelt vorkommen; bei Duplikat auf derselben Karte nur Hinweis.
- Verschieben (Marker) und Eckpunkte bearbeiten (Areas) nur im expliziten Bearbeiten-Modus.
- Löschen mit Bestätigung; der Dialog listet verlinkende Notizen (einklappbar). Danach werden diese Links als tote Links dargestellt.
- Kein Undo/Redo in v1.

## Seitenleiste

- Baum: Ebenen → zugehörige Marker/Areas, jeweils mit Augen-Icon.
- Ein Objekt auf mehreren Ebenen erscheint unter jeder dieser Ebenen; das Auge ist ein einziger Zustand pro Objekt.

## Notizen

- Jedes Marker/Area-Objekt hat eine Markdown-Notiz.
- Seitenpanel rechts: Lesemodus (gerendertes Markdown, GFM: Tabellen, Checklisten).
- Ein gemeinsamer Bearbeiten-Modus für Eigenschaften, Geometrie und Notiz (CodeMirror-Editor). „Speichern“/„Abbrechen“ gelten für alles; kein Autosave. Werden ungespeicherte Änderungen verworfen (Abbrechen, Wegnavigieren, Tab schließen), fragt die App nach.
- Links: `[[` öffnet Autovervollständigung (Name + Karte + Typ) über Marker und Areas **aller** Karten. Gespeichert wird `[[ID|Name]]`: maßgeblich ist die **ID**, angezeigt der aktuelle Name (auch im Editor als Chip). Der Name im Link dient nur als Rückfall für tote Links und lesbare Exporte und wird beim Speichern aktualisiert. Klick → ggf. Kartenwechsel, Zoom auf Objekt, Notiz öffnen.
- Tote Links (Ziel gelöscht): rot, durchgestrichen.
- Rückverweise: „Erwähnt in: …“ unter der gerenderten Notiz.
- Keine Bilder in Notizen.

## Bearbeiten (globale Regel)

- Jedes Bearbeiten startet über einen expliziten **„Bearbeiten“-Button** (Objekte, Notizen, Geometrie, Ebenen-Namen, Karten-Metadaten). Kein Doppelklick-Editieren.

## Export / Import

- **Alles oder nichts:** „Daten exportieren“ lädt eine **ZIP mit allen Daten** herunter, Name `interactive-maps-export-JJJJ-MM-TT-HHMM.zip` (Ortszeit). Inhalt: Kartenbilder, `map.json`, Notizen als `.md`-Dateien. Das Manifest nennt Formatversion und App-Version.
- **Import ersetzt alle Daten.** Bei vorhandenen Daten Bestätigung („Alle vorhandenen Daten werden durch den Export vom … ersetzt. Nicht exportierte Änderungen gehen verloren.“, mit Inhalt und App-Version), bei leerer App ohne Rückfrage. Ältere Exporte (auch einzelner Karten) bleiben importierbar.

## Datensicherung

- **Exportstatus** bei „Daten exportieren“, ohne Klickfunktion; in der Übersicht stehen alle Hinweise zum Export (Status, Fehler) unter dem Button, in der Seitenleiste daneben: „✓ Exportiert vor …“ · „⚠ Nicht exportierte Änderungen“ · „⚠ Noch nie exportiert“; ohne Daten keine Anzeige und Export gesperrt.
- **Als Änderung zählt, was die Darstellung verändert:** Karten, Ebenen, Objekte, Notizen anlegen/bearbeiten/löschen sowie Augen von Objekten und Ebenen. Nicht: Ebenen-Reihenfolge, aktive Ebene.
- Nach einem Import gilt der Stand als exportiert, mit dem Zeitpunkt des eingespielten Exports.
- **Overlay bei Export und Import:** sperrt jede Interaktion, solange der Vorgang läuft, und zeigt eine Fortschrittsanzeige mit dem Datensatz, der gerade verarbeitet wird (z. B. „Westmark · Notiz „Rabenfels““). Beim Import erscheint es beim Lesen der Datei und beim Speichern; dazwischen steht gegebenenfalls die Rückfrage. Es bleibt mindestens 0,5 s sichtbar.
- **Warnung beim Schließen** (Standardtext des Browsers), sobald irgendeine Tabelle der App außer den Einstellungen Daten enthält.
- **Willkommens-Dialog** beim Start: wenn kein anderer Tab der App offen ist; Neuladen eines begrüßten Tabs zeigt ihn nicht erneut. Text erklärt die App, dass die Daten nur im Browser liegen und dass am Ende jeder Sitzung exportiert werden soll. Wechselnde Zeile: „Letzter Export: vor …“ · „⚠ Noch nie exportiert“ · „Keine Daten vorhanden. Neu hier oder Daten verloren? Dann importiere deinen letzten Export.“ Aktionen: „Mehr im Handbuch“ (→ Kapitel Datensicherung), „Importieren“, „Loslegen“.

## Handbuch

- Seite `/handbuch`, erzeugt aus `docs/benutzerhandbuch.md`; der Text steht als Spalte in der Mitte des Fensters. Erreichbar über den Footer der Übersicht und den Willkommens-Dialog.
- Immer sichtbar „← Zurück zur App“: zurück an die vorherige Stelle (Browser-Verlauf), bei direktem Aufruf zur Übersicht. Sprünge im Handbuch erzeugen keine Verlaufseinträge.

## Version

- Die Übersicht zeigt die App-Version (aus `package.json`) in einem Footer am unteren Seitenrand; bei viel Inhalt steht der Footer unter dem Inhalt.

## Nicht in v1

- Undo/Redo, Bilder in Notizen, Karten-Notizen, Links auf Karten per `[[…]]`, Spieler-Modus/Rechte, Tiling.

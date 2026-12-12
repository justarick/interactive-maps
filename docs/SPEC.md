# Interactive Maps – Spezifikation (v1)

Schmale lokale WebApp zur Verwaltung von Karten für Pen-&-Paper-Spielwelten.

## Betrieb & Technik

- Reine Browser-App, Daten in IndexedDB (Dexie), `navigator.storage.persist()` wird angefragt.
- Start über `npm start` (Build + Auslieferung auf festem Port `4711`). Auch der Dev-Server läuft auf diesem Port, da IndexedDB an den Origin gebunden ist.
- Ist die Datenbank leer, zeigt die App einen deutlichen Hinweis inkl. „Importieren?“ (damit ein falscher Origin nicht wie Datenverlust aussieht).
- Datensicherung als Prozess (siehe unten und ADR 0010): Willkommens-Dialog, Exportstatus, Warnung beim Schließen.
- Stack: Vite + React + TypeScript, Leaflet (`CRS.Simple`) + leaflet-geoman, react-markdown + remark-gfm (nur Handbuch), Dexie, JSZip.
- UI-Sprache Deutsch, Code und Bezeichner Englisch.
- Bilder bis ca. 8000 px, ganzes Bild ohne Tiling.

## Übersicht (Startseite)

- Kachelraster aller Karten: Vorschaubild, Name, Welt-Tag.
- Filter nach Welt-Tag.
- Globale Suche über Kartennamen, Welt-Tags und Objektnamen (nicht über Kurzbeschreibungen). Treffer als Liste (Name, Typ, Karte; bei Karten der Welt-Tag). Klick → Karte öffnen, auf Objekt zoomen, Objekt-Panel öffnen.
- Buttons: „Neue Karte“ (Bild, Name, Welt-Tag), „Daten exportieren“ mit Exportstatus, „Importieren“.
- Footer: Link „Handbuch“ und App-Version.

## Karte

- Felder: Name, Welt-Tag (Freitext), Bild. Keine eigene Kurzbeschreibung.
- Bild austauschbar. Positionen werden normiert (0–1) gespeichert; bei abweichendem Seitenverhältnis Warnung.
- Löschen mit Bestätigung; der Dialog nennt Marker anderer Karten, die diese Karte als verlinkte Karte haben (einklappbare Liste). Sie verlieren die Verknüpfung.
- Suche innerhalb der Karte: nur Objektnamen dieser Karte.
- „Daten exportieren“ mit Exportstatus in der Seitenleiste; kein Export einzelner Karten.

## Ebenen

- Pro Karte frei anlegbar: Name, Reihenfolge (Drag & Drop), Sichtbarkeits-Schalter. Keine Farbe. Keine Standard-Ebene.
- Neue Karte startet automatisch mit „Ebene 1“ (umbenennbar).
- Mindestens eine Ebene pro Karte; die letzte verbleibende Ebene kann nicht gelöscht werden.
- Es gibt immer genau eine **aktive Ebene** (in der Seitenleiste hervorgehoben, per Klick wechselbar). Beim Öffnen: zuletzt aktive, beim ersten Öffnen die oberste. Wird die aktive gelöscht, wird die oberste verbleibende aktiv.
- Löschen einer Ebene fragt immer nach:
  - **Inhalte löschen**: alle Objekte der Ebene werden gelöscht.
  - **Verschieben nach Ebene X**: alle Objekte der Ebene kommen auf X.
  - Dialog zeigt Anzahl und eine **einklappbare Liste** der betroffenen Objekte.

## Marker & Areas

- Gehören zu **genau einer** Ebene (ADR 0011). Im Objekt-Panel und beim Anlegen wählt eine Auswahlliste „Ebene“ sie aus.
- Sichtbarkeit: sichtbar, wenn die Ebene sichtbar ist **und** das eigene Auge an ist (UND). Sichtbarkeitszustand wird gespeichert.
- Standardfarbe grau, pro Objekt änderbar.
- **Marker**: Icon aus mitgebündeltem Offline-Icon-Set (Icon-Picker), Name erscheint beim Hover. Optional „verlinkte Karte“ – Klick öffnet diese Karte.
- **Areas**: Polygon; Rechteck und Kreis als Abkürzung. Füllfarbe, Deckkraft, optionales Namenslabel auf der Karte.
- **Anlegen**: Marker platzieren bzw. Polygon schließen → Dialog mit Pflicht-Name und Auswahlliste „Ebene“ (vorausgewählt: aktive Ebene). Namensvorschlag „Marker“ / „Area“, bei Vorhandensein „Marker 2“, „Marker 3“ … (nächste freie Zahl pro Karte). „Abbrechen“ verwirft das Objekt.
- Namen dürfen doppelt vorkommen; bei Duplikat auf derselben Karte nur Hinweis.
- Verschieben (Marker) und Eckpunkte bearbeiten (Areas) nur im expliziten Bearbeiten-Modus.
- Löschen mit Bestätigung.
- Kein Undo/Redo in v1.

## Seitenleiste

- Baum: Ebenen → zugehörige Marker/Areas, jeweils mit Augen-Icon.
- Jedes Objekt erscheint genau einmal, unter seiner Ebene; innerhalb einer Ebene alphabetisch sortiert.
- Objekte lassen sich am Griff ⠿ per Drag & Drop auf eine andere Ebene ziehen (Ziel: Ebenenzeile oder deren Objektbereich, beim Darüberziehen hervorgehoben). Das wirkt sofort, ohne „Bearbeiten“, und zählt als Änderung. Solange ein Objekt bearbeitet wird, ist es gesperrt.

## Kurzbeschreibung

- Jedes Marker/Area-Objekt hat eine Kurzbeschreibung: Klartext, Zeilenumbrüche erlaubt, kein Markdown, keine Längengrenze (ADR 0015).
- Nur für den Spielleiter. Sie erscheint nur im Objekt-Panel; der Hover auf der Karte zeigt nur den Namen.
- Ein gemeinsamer Bearbeiten-Modus für Eigenschaften, Geometrie und Kurzbeschreibung (mehrzeiliges Textfeld). „Speichern“/„Abbrechen“ gelten für alles; kein Autosave. Werden ungespeicherte Änderungen verworfen (Abbrechen, Wegnavigieren, Tab schließen), fragt die App nach.
- Keine Links zwischen Objekten, keine Rückverweise. Ausführliches Wissen liegt in Obsidian ([Vision](vision.md)).

## Bearbeiten (globale Regel)

- Jedes Bearbeiten startet über einen expliziten **„Bearbeiten“-Button** (Objekte, Kurzbeschreibungen, Geometrie, Ebenen-Namen, Karten-Metadaten). Kein Doppelklick-Editieren.

## Export / Import

- **Alles oder nichts:** „Daten exportieren“ lädt eine **ZIP mit allen Daten** herunter, Name `interactive-maps-export-JJJJ-MM-TT-HHMM.zip` (Ortszeit). Inhalt: Kartenbilder und je Karte eine `map.json` mit Ebenen und Objekten samt Kurzbeschreibung. Das Manifest nennt Formatversion (3) und App-Version.
- **Import ersetzt alle Daten.** Bei vorhandenen Daten Bestätigung („Alle vorhandenen Daten werden durch den Export vom … ersetzt. Nicht exportierte Änderungen gehen verloren.“, mit Inhalt und App-Version), bei leerer App ohne Rückfrage. Vor 1.0 lassen sich nur Exporte im aktuellen Format importieren; ältere Formate lehnt die App mit einer Meldung ab (ADR 0012).

## Datensicherung

- **Exportstatus** bei „Daten exportieren“, ohne Klickfunktion; in der Übersicht stehen alle Hinweise zum Export (Status, Fehler) unter dem Button, in der Seitenleiste daneben: „✓ Exportiert vor …“ · „⚠ Nicht exportierte Änderungen“ · „⚠ Noch nie exportiert“; ohne Daten keine Anzeige und Export gesperrt.
- **Als Änderung zählt, was die Darstellung verändert:** Karten, Ebenen, Objekte (samt Kurzbeschreibung) anlegen/bearbeiten/löschen, Objekte in eine andere Ebene verschieben sowie Augen von Objekten und Ebenen. Nicht: Ebenen-Reihenfolge, aktive Ebene.
- Nach einem Import gilt der Stand als exportiert, mit dem Zeitpunkt des eingespielten Exports.
- **Overlay bei Export und Import:** sperrt jede Interaktion, solange der Vorgang läuft, und zeigt eine Fortschrittsanzeige mit dem Datensatz, der gerade verarbeitet wird (z. B. „Westmark · Kartenbild“). Beim Import erscheint es beim Lesen der Datei und beim Speichern; dazwischen steht gegebenenfalls die Rückfrage. Es bleibt mindestens 0,5 s sichtbar.
- **Warnung beim Schließen** (Standardtext des Browsers), sobald irgendeine Tabelle der App außer den Einstellungen Daten enthält.
- **Willkommens-Dialog** beim Start: wenn kein anderer Tab der App offen ist; Neuladen eines begrüßten Tabs zeigt ihn nicht erneut. Text erklärt die App, dass die Daten nur im Browser liegen und dass am Ende jeder Sitzung exportiert werden soll. Wechselnde Zeile: „Letzter Export: vor …“ · „⚠ Noch nie exportiert“ · „Keine Daten vorhanden. Neu hier oder Daten verloren? Dann importiere deinen letzten Export.“ Aktionen: „Mehr im Handbuch“ (→ Kapitel Datensicherung), „Importieren“, „Loslegen“.

## Handbuch

- Seite `/handbuch`, erzeugt aus `docs/benutzerhandbuch.md`; der Text steht als Spalte in der Mitte des Fensters. Erreichbar über den Footer der Übersicht und den Willkommens-Dialog.
- Immer sichtbar „← Zurück zur App“: zurück an die vorherige Stelle (Browser-Verlauf), bei direktem Aufruf zur Übersicht. Sprünge im Handbuch erzeugen keine Verlaufseinträge.

## Version

- Die Übersicht zeigt die App-Version (aus `package.json`) in einem Footer am unteren Seitenrand; bei viel Inhalt steht der Footer unter dem Inhalt.

## Nicht in v1

- Undo/Redo, Kurzbeschreibungen an Karten, Spieler-Modus/Rechte, Tiling.

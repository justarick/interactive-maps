# Interactive Maps – Spezifikation (v1)

Schmale lokale WebApp zur Verwaltung von Karten für Pen-&-Paper-Spielwelten.

## Betrieb & Technik

- Reine Browser-App, Daten in IndexedDB (Dexie), `navigator.storage.persist()` wird angefragt.
- Auslieferung als GitHub Page unter `https://justarick.github.io/interactive-maps/` (ADR 0014), per GitHub Actions bei einem Tag `v*` nach grünen Tests (ADR 0016). Hash-Router (`#/…`), Build mit relativen Pfaden.
- Lokal: `npm start` (Build + Auslieferung auf festem Port `4711`). Auch der Dev-Server läuft auf diesem Port, da IndexedDB an den Origin gebunden ist. Page und lokale App haben getrennte Daten.
- Ist die Datenbank leer, zeigt die App einen deutlichen Hinweis inkl. „Importieren?“ (damit ein falscher Origin nicht wie Datenverlust aussieht).
- Datensicherung als Prozess (siehe unten und ADR 0010): Willkommens-Dialog, Exportstatus, Warnung beim Schließen.
- Stack: Vite + React + TypeScript, Leaflet (`CRS.Simple`) + leaflet-geoman, react-markdown + remark-gfm (nur Handbuch), Dexie, JSZip.
- UI-Sprache Deutsch, Code und Bezeichner Englisch.
- Bilder bis ca. 8000 px, ganzes Bild ohne Tiling.

## Übersicht (Startseite)

- Kachelraster aller Karten: Vorschaubild, Name, Welt-Tag.
- Filter nach Welt-Tag.
- Globale Suche über Kartennamen, Welt-Tags und Objektnamen (nicht über Kurzbeschreibungen). Treffer als Liste (Name, Typ, Karte; bei Karten der Welt-Tag). Klick → Karte öffnen, auf Objekt zoomen, Objekt-Panel öffnen.
- Buttons: „Neue Karte“ (Bild, Name, Welt-Tag), „Daten exportieren“ mit Exportstatus, „Importieren“. Sie zeigen nur ein Symbol (Plus, Download, Upload), die Bezeichnung steht im Tooltip; „Daten exportieren“ auch in der Seitenleiste der Karte.
- Footer: Link „Handbuch“ und App-Version.

## Karte

- Felder: Name, Welt-Tag (Freitext), Bild. Keine eigene Kurzbeschreibung.
- Bild austauschbar. Positionen werden normiert (0–1) gespeichert; bei abweichendem Seitenverhältnis Warnung. Die Warnung vergleicht die ungedrehten Bildmaße, die Drehung bleibt beim Austausch erhalten.
- **Drehen** in 90°-Schritten über die Präsentationsleiste (ADR 0022). Gespeichert wird nur der Winkel; Bild und Positionen bleiben ungedreht. Marker, Regionen und Gruppenposition bleiben an ihrer Bildstelle, Symbole und Namen stehen aufrecht. Die Drehung gilt auch in der Spieleransicht, im Vorschaubild der Übersicht und im Export.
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

## Marker & Regionen

- Gehören zu **genau einer** Ebene (ADR 0011). Im Objekt-Panel und beim Anlegen wählt eine Auswahlliste „Ebene“ sie aus.
- Sichtbarkeit: sichtbar, wenn die Ebene sichtbar ist **und** das eigene Auge an ist (UND). Sichtbarkeitszustand wird gespeichert.
- Standardfarbe grau, pro Objekt änderbar.
- **Marker**: Icon aus mitgebündeltem Offline-Icon-Set (Icon-Picker), Name erscheint beim Hover. Optional „verlinkte Karte“ – Klick öffnet diese Karte.
- **Regionen**: Polygon; Rechteck und Kreis als Abkürzung. Rechtecke werden als Polygon gespeichert (ADR 0019). Füllfarbe, Deckkraft, optionales Namenslabel auf der Karte.
- **Anlegen**: Marker platzieren bzw. Polygon schließen → Dialog mit Pflicht-Name und Auswahlliste „Ebene“ (vorausgewählt: aktive Ebene). Namensvorschlag „Marker“ / „Region“, bei Vorhandensein „Marker 2“, „Marker 3“ … (nächste freie Zahl pro Karte). „Abbrechen“ verwirft das Objekt.
- Namen dürfen doppelt vorkommen; bei Duplikat auf derselben Karte nur Hinweis.
- Verschieben (Marker) und Eckpunkte bearbeiten (Regionen) nur im expliziten Bearbeiten-Modus.
- Löschen mit Bestätigung.
- Kein Undo/Redo in v1.

### Gemeinsame Grenzen

([Issue #12](https://github.com/justarick/interactive-maps/issues/12), ADR 0019)

- Ecken zweier Polygone **derselben Ebene** sind gemeinsam, wenn ihre Koordinaten gleich sind. Kreise und Marker teilen keine Ecken und sind keine Einrast-Ziele.
- **Einrasten:** Beim Zeichnen und im Bearbeiten-Modus rastet ein Punkt im Abstand von 10 px (Bildschirm) an Ecken und Kanten **sichtbarer** Polygone derselben Ebene ein (beim Zeichnen: der aktiven Ebene). Rastet ein Punkt auf einer Kante ein, bekommt der Nachbar dort eine Ecke. Gilt beim Anlegen nur, wenn die gewählte Ebene die der Nachbarn ist.
- **Bearbeiten** weiter über „Bearbeiten“ einer Region:
  - Eine gezogene gemeinsame Ecke zieht die Nachbarn mit, auch ausgeblendete.
  - Ein neuer Punkt auf einer gemeinsamen Kante (beide Enden gemeinsam und beim Nachbarn nebeneinander) entsteht auch beim Nachbarn.
  - Eine gemeinsame Ecke löschen entfernt sie auch in allen Nachbarn, auch in ausgeblendeten. Ein Nachbar, der dabei unter drei Ecken fällt, verschwindet und wird beim Speichern gelöscht. Die bearbeitete Region selbst behält mindestens drei Ecken (löschen über „Löschen“).
  - Gemeinsame Ecken erscheinen gefüllt, einzelne als Ring.
  - Speichern speichert alle betroffenen Regionen in einem Schritt, Abbrechen setzt alle zurück; die Warnung bei ungespeicherten Änderungen gilt für alle.
- **Schalter „Einrasten“** in der Objektleiste (Magnet, Tooltip „Einrasten an“ / „Einrasten aus“, `aria-pressed`): anfangs an, vom Browser gemerkt (localStorage), für alle Karten gleich; kein Export, keine Änderung. Auch während einer Bearbeitung schaltbar. **Aus:** nichts rastet ein, eine gezogene gemeinsame Ecke löst sich und wandert allein, eine gelöschte verschwindet nur in der bearbeiteten Region.
- Wechselt eine Region die Ebene, ist sie dort nicht mehr gekoppelt; die Koordinaten bleiben.
- Vorhandene Lücken bleiben; nichts wird automatisch zusammengefügt. Die Spieleransicht ändert sich nicht.

## Aufbau der Kartenansicht

([Issue #11](https://github.com/justarick/interactive-maps/issues/11))

- Die Karte füllt das Fenster. Seitenleiste (links), Objekt-Panel (rechts), Objektleiste (oben mittig) und Präsentationsleiste (unten mittig, Statuszeile darunter) liegen darüber. Keine Zoom-Buttons; Zoomen per Mausrad, Doppelklick, + / −.
- **Seitenleiste und Objekt-Panel** lassen sich mit einem Doppelpfeil zu einem 32 px breiten Streifen einklappen. Hover klappt sie als Overlay auf (Verzögerung 150 ms beim Öffnen, 300 ms beim Schließen); Fokus darin oder ein laufendes Ziehen hält sie offen. Der Doppelpfeil im Streifen heftet sie wieder fest. Auch festgeheftet liegen sie über der Karte.
- Das Objekt-Panel gibt es nur mit ausgewähltem Objekt; eingeklappt zeigt der Streifen dessen Farbpunkt. Beim Bearbeiten ist es offen und nicht einklappbar.
- **Werkzeugleisten** stehen mittig im freien Bereich zwischen festgehefteten Leisten (Hover-Overlays verschieben nichts). Jede lässt sich auf ein Symbol einklappen (Objekte: Stecknadel, Präsentation: Monitor mit Statuspunkt hell / dunkel / keiner). Die Objektleiste zeigt nur Symbole und den Schalter „Einrasten“, der Zeichenhinweis steht darunter.
- Fokus auf ein Objekt und Einpassen des Bildes halten den Rand festgehefteter Leisten frei.
- Der Browser merkt sich pro Leiste, ob sie eingeklappt ist (localStorage, für alle Karten). Das zählt nicht als Änderung und steht nicht im Export.

## Seitenleiste

- Alle Knöpfe der Kartenansicht außerhalb von Dialogen und der Fußzeile des Objekt-Panels zeigen nur ein Lucide-Symbol, die Bezeichnung steht im Tooltip (z. B. „Karte bearbeiten“: Stift). Knöpfe in Dialogen und „Bearbeiten“ / „Löschen“ / „Speichern“ / „Abbrechen“ im Panel bleiben Text.

- Baum: Ebenen → zugehörige Marker/Regionen, jeweils mit Augen-Icon und Schalter „für Spieler“.
- Jedes Objekt erscheint genau einmal, unter seiner Ebene; innerhalb einer Ebene alphabetisch sortiert.
- Objekte lassen sich am Griff (Lucide GripVertical) per Drag & Drop auf eine andere Ebene ziehen (Ziel: Ebenenzeile oder deren Objektbereich, beim Darüberziehen hervorgehoben). Das wirkt sofort, ohne „Bearbeiten“, und zählt als Änderung. Solange ein Objekt bearbeitet wird, ist es gesperrt.

## Kurzbeschreibung

- Jedes Marker/Region-Objekt hat eine Kurzbeschreibung: Klartext, Zeilenumbrüche erlaubt, kein Markdown, keine Längengrenze (ADR 0015).
- Nur für den Spielleiter. Sie erscheint nur im Objekt-Panel; der Hover auf der Karte zeigt nur den Namen.
- Ein gemeinsamer Bearbeiten-Modus für Eigenschaften, Geometrie und Kurzbeschreibung (mehrzeiliges Textfeld). „Speichern“/„Abbrechen“ gelten für alles; kein Autosave. Werden ungespeicherte Änderungen verworfen (Abbrechen, Wegnavigieren, Tab schließen), fragt die App nach.
- Keine Links zwischen Objekten, keine Rückverweise. Ausführliches Wissen liegt in Obsidian ([Vision](vision.md)).

## Präsentation am Tisch

Spieleransicht für einen zweiten Bildschirm ([Issue #6](https://github.com/justarick/interactive-maps/issues/6), ADR 0013).

- **Präsentationsleiste** unten in der Mitte über der Karte, Knöpfe nur mit Symbol (Name im Tooltip und als `aria-label`): „Spieleransicht öffnen“ · „Hierhin springen“ · „Abdunkeln“ bzw. „Freigeben“ · „Alles zeigen“ · „Alles verdecken“ · „Gruppe versetzen“ · „Gruppe entfernen“ · „Nach links drehen“ · „Nach rechts drehen“. Alle Knöpfe gelten für die aktuell geöffnete Karte. Während ein Objekt bearbeitet oder angelegt wird oder ein Zeichenwerkzeug aktiv ist, sind „Gruppe versetzen“ und die Dreh-Knöpfe gesperrt; während „Gruppe versetzen“ auch die Dreh-Knöpfe.
- **Drehen** dreht die Karte sofort um 90° nach links bzw. rechts, ohne „Bearbeiten“ (Ausnahme von ADR 0006, siehe ADR 0022), und zählt als Änderung. Beim Spielleiter bleiben die Bildstelle in der Mitte und der Zoom erhalten. Eine offene Spieleransicht dreht sofort mit und passt den bisher sichtbaren Ausschnitt neu ein.
- **Hierhin springen** ist gesperrt, solange keine Spieleransicht offen ist und nach einem Sprung, bis der Spielleiter oder die Spieler schwenken oder zoomen (Größenänderungen zählen nicht). **Abdunkeln** und **Freigeben** teilen sich einen Platz: Sehen die Spieler eine Karte, steht dort „Abdunkeln“, sonst „Freigeben“ (gesperrt, solange keine Spieleransicht offen ist). „Freigeben“ zeigt das zuletzt Gezeigte wieder, samt Ausschnitt; wurde noch nichts gezeigt, die aktuelle Karte mit dem Ausschnitt des Spielleiters. **Alles zeigen** erscheint nur, wenn nicht alles freigegeben ist, **Alles verdecken** nur, wenn etwas freigegeben ist (Ebenen und Objekte der Karte).
- **Statuszeile** in der Leiste: „Spieler sehen: <Karte>“ · „Spieler sehen: dunkel“ · „Keine Spieleransicht offen“. Die Spieleransicht meldet ihren Zustand per `BroadcastChannel`.
- **Spieleransicht** (Route `#/spieler`, eigenes Fenster mit festem Namen; ein zweiter Klick holt es nach vorn): ohne Willkommens-Dialog, Warnung beim Schließen, Exportstatus, Bedienelemente, Zoom-Buttons und Kurzbeschreibungen. Mausrad und Ziehen schwenken und zoomen unabhängig vom Spielleiter. Bis zum ersten „Hierhin springen“ dunkel. Button „Vollbild“ unten rechts (nur Symbol, Bezeichnung im Tooltip); Button und Mauszeiger verschwinden nach 3 s ohne Mausbewegung.
- **Hierhin springen** schickt Karte und sichtbaren Ausschnitt des ganzen Kartenfensters (als normiertes Rechteck, auch was unter den Leisten liegt), **Abdunkeln** den dunklen Bildschirm. Ein Kartenwechsel beim Spielleiter ändert die Spieleransicht erst mit „Hierhin springen“.
- **Für Spieler:** Ebenen und Objekte haben einen eigenen Schalter (Personengruppe neben dem Auge, aus = blass und durchgestrichen; im Objekt-Panel im Lesemodus als „Für Spieler sichtbar“). Neue Ebenen und Objekte sind verborgen. Ein Objekt sehen die Spieler, wenn Ebene **und** Objekt freigegeben sind, unabhängig von den Augen. Die Schalter wirken sofort, ohne „Bearbeiten“ (Ausnahme von ADR 0006), auch in einer offenen Spieleransicht.
- **Alles zeigen** (mit Rückfrage) / **Alles verdecken** (ohne) setzen die Schalter aller Ebenen und Objekte der Karte.
- Auf der Karte des Spielleiters erscheinen Objekte, die die Spieler nicht sehen, blass, Regionen mit gestrichelter Kontur.
- **Beschriftungen** in der Spieleransicht: nur das dauerhafte Namenslabel („Namen auf der Karte anzeigen“), kein Hover, keine Klicks.
- **Gruppenposition:** eine pro Karte, optional, kein Objekt. „Gruppe versetzen“, dann Klick auf die Karte (Esc bricht ab); „Gruppe entfernen“ nimmt sie weg. Festes Symbol, immer für Spieler sichtbar.

## Bearbeiten (globale Regel)

- Jedes Bearbeiten startet über einen expliziten **„Bearbeiten“-Button** (Objekte, Kurzbeschreibungen, Geometrie, Ebenen-Namen, Karten-Metadaten). Kein Doppelklick-Editieren.

## Export / Import

- **Alles oder nichts:** „Daten exportieren“ lädt eine **ZIP mit allen Daten** herunter, Name `interactive-maps-export-JJJJ-MM-TT-HHMM.zip` (Ortszeit). Inhalt: Kartenbilder und je Karte eine `map.json` mit Ebenen und Objekten samt Kurzbeschreibung. Das Manifest nennt Formatversion (6) und App-Version.
- **Import ersetzt alle Daten.** Bei vorhandenen Daten Bestätigung („Alle vorhandenen Daten werden durch den Export vom … ersetzt. Nicht exportierte Änderungen gehen verloren.“, mit Inhalt und App-Version), bei leerer App ohne Rückfrage. Ist der Export älter als der Stand dieses Geräts (sein `exportedAt` liegt vor letztem Export bzw. letzter Änderung), zeigt der Dialog rot „Dieser Export (vom …) ist älter als der Stand auf diesem Gerät (vom …). Neuere Arbeit geht verloren.“ und der Knopf heißt „Trotzdem importieren“. Exporte jeder 1.x-Version (ab Format 4) lassen sich importieren und werden dabei umgewandelt, etwa Areas aus Format 4 in Regionen (ADR 0021); Karten aus Formaten vor 6 sind ungedreht (ADR 0022). Ältere Formate von vor 1.0 und neuere Formate lehnt die App mit einer Meldung ab (ADR 0012).

## Datensicherung

- **Exportstatus** bei „Daten exportieren“, ohne Klickfunktion; in der Übersicht stehen alle Hinweise zum Export (Status, Fehler) unter dem Button, in der Seitenleiste daneben: „✓ Exportiert vor …“ · „⚠ Nicht exportierte Änderungen“ · „⚠ Noch nie exportiert“; ohne Daten keine Anzeige und Export gesperrt.
- **Als Änderung zählt, was die Darstellung verändert:** Karten, Ebenen, Objekte (samt Kurzbeschreibung) anlegen/bearbeiten/löschen, Objekte in eine andere Ebene verschieben, Augen und Schalter „für Spieler“ von Objekten und Ebenen, die Gruppenposition sowie das Drehen einer Karte. Nicht: Ebenen-Reihenfolge, aktive Ebene.
- Nach einem Import gilt der Stand als exportiert, mit dem Zeitpunkt des eingespielten Exports.
- **Overlay bei Export und Import:** sperrt jede Interaktion, solange der Vorgang läuft, und zeigt eine Fortschrittsanzeige mit dem Datensatz, der gerade verarbeitet wird (z. B. „Westmark · Kartenbild“). Beim Import erscheint es beim Lesen der Datei und beim Speichern; dazwischen steht gegebenenfalls die Rückfrage. Es bleibt mindestens 0,5 s sichtbar.
- **Warnung beim Schließen** (Standardtext des Browsers), sobald irgendeine Tabelle der App außer den Einstellungen Daten enthält.
- **Willkommens-Dialog** beim Start: wenn kein anderer Tab der App offen ist; Neuladen eines begrüßten Tabs zeigt ihn nicht erneut. Text erklärt die App, dass die Daten nur im Browser liegen und dass am Ende jeder Sitzung exportiert werden soll. Wechselnde Zeile: „Stand auf diesem Gerät: Export vom 12.12., 21:40“ (bei späteren Änderungen mit „, danach geändert“) · „⚠ Noch nie exportiert“ · „Keine Daten vorhanden. Neu hier oder Daten verloren? Dann importiere deinen letzten Export.“ Mit Daten folgt fest: „Arbeitest du auf mehreren Geräten? Importiere zuerst deinen neuesten Export.“ Aktionen: „Mehr im Handbuch“ (→ Kapitel Datensicherung), „Importieren“, „Loslegen“.

## Handbuch

- Seite `/handbuch`, erzeugt aus `docs/benutzerhandbuch.md`; der Text steht als Spalte in der Mitte des Fensters. Erreichbar über den Footer der Übersicht und den Willkommens-Dialog.
- Immer sichtbar „Zurück zur App“ (nur Symbol Pfeil nach links, Bezeichnung im Tooltip): zurück an die vorherige Stelle (Browser-Verlauf), bei direktem Aufruf zur Übersicht. Sprünge im Handbuch erzeugen keine Verlaufseinträge.

## Version

- Die Übersicht zeigt die App-Version (aus `package.json`) in einem Footer am unteren Seitenrand; bei viel Inhalt steht der Footer unter dem Inhalt.

## Nicht in v1

- Undo/Redo, Kurzbeschreibungen an Karten, Benutzer und Rechte, Tiling.

# Changelog

Alle nennenswerten Änderungen an diesem Projekt. Format nach
[Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach
[Semantic Versioning](https://semver.org/lang/de/).

## [Unreleased]

## [1.3.0] - 2026-12-16

### Hinzugefügt

- **Karten drehen** ([Issue #20](https://github.com/justarick/interactive-maps/issues/20), ADR 0022):
  „Nach links drehen“ und „Nach rechts drehen“ in der Präsentationsleiste drehen
  die Karte sofort um 90°, auch in einer offenen Spieleransicht und im
  Vorschaubild der Übersicht. Marker, Regionen und Gruppe bleiben an ihrer
  Stelle, Symbole und Namen aufrecht. Datenbank-Schema 8 lässt vorhandene
  Karten ungedreht. Das Export-Format steigt auf 6; ältere Exporte lassen sich
  weiter importieren, Exporte im Format 6 aber nicht in 1.2 und älter.

### Geändert

- GitHub-Workflow: Actions auf Versionen mit Node.js 24 aktualisiert (checkout und
  setup-node v7, upload-artifact v7, configure-pages v6, upload-pages-artifact v5,
  deploy-pages v5); Node.js 20 läuft bei GitHub aus.

## [1.2.0] - 2026-12-13

### Geändert

- **Areas heißen jetzt Regionen**, in der Oberfläche, in der Doku und in den
  gespeicherten Daten (ADR 0021). Datenbank-Schema 7 wandelt vorhandene Areas
  um. Das Export-Format steigt auf 5; Exporte von 1.0 und 1.1 (Format 4) lassen
  sich weiter importieren und werden dabei umgewandelt. Exporte im Format 5
  lassen sich in 1.0 und 1.1 nicht importieren.
- Releases führt Claude nach Freigabe durch (ADR 0020).

## [1.1.0] - 2026-12-12

### Hinzugefügt

- **Gemeinsame Grenzen von Areas:** Beim Zeichnen und Bearbeiten rasten Punkte
  an Ecken und Kanten sichtbarer Polygone derselben Ebene ein. Gemeinsame Ecken
  erscheinen gefüllt; zieht man eine, wandern die Nachbarn mit. Ein neuer Punkt
  auf einer gemeinsamen Kante entsteht auch beim Nachbarn, eine gelöschte
  gemeinsame Ecke verschwindet auch dort (ein Nachbar mit weniger als drei
  Ecken wird gelöscht). Speichern und Abbrechen gelten für alle beteiligten
  Areas. Schalter **Einrasten** (Magnet) in der Objektleiste, vom Browser
  gemerkt (Issue #12, ADR 0019).

### Geändert

- Rechtecke werden als Polygon gespeichert; jede Ecke lässt sich einzeln ziehen.
  Datenbank-Schema 6 wandelt vorhandene Rechtecke um, der Import wandelt
  Rechtecke aus Exporten von 1.0 um. Das Export-Format bleibt 4.
- Der Backlog liegt jetzt in den GitHub Issues (Labels `idea`, `backlog`, `bug`)
  statt in `docs/backlog/` (ADR 0018). Verweise in Doku und Code zeigen auf
  die Issues.

## [1.0.0] - 2026-12-12

### Hinzugefügt

- **Veröffentlichung als GitHub Page** unter
  <https://justarick.github.io/interactive-maps/>, per GitHub Actions bei
  einem Release nach grünen Tests. Pull Requests werden ebenfalls geprüft.
- **Mehrere Geräte:** Der Willkommens-Dialog nennt den Stand auf diesem Gerät
  und erinnert daran, zuerst den neuesten Export zu importieren. Der Import
  eines Exports, der älter ist als dieser Stand, warnt vorher.
- MIT-Lizenz und README für Nutzer.

- **Präsentation am Tisch:** eine Spieleransicht als eigenes Fenster für
  einen zweiten Bildschirm, gesteuert über die neue Präsentationsleiste oben
  über der Karte: „Spieleransicht öffnen“, „Hierhin springen“ (Karte mit
  aktuellem Ausschnitt), „Abdunkeln“ und eine Statuszeile, was die Spieler
  gerade sehen. Die Spieleransicht hat einen Vollbild-Button und blendet
  Button und Mauszeiger aus, wenn die Maus ruht.
- Schalter **„für Spieler“** an Ebenen und Objekten (Seitenleiste und
  Objekt-Panel), dazu „Alles zeigen“ und „Alles verdecken“. Neue Ebenen und
  Objekte sind für Spieler verborgen; beim Spielleiter erscheinen sie blass.
  Die Schalter wirken sofort, ohne „Bearbeiten“.
- **Gruppenposition:** ein festes Symbol pro Karte, das auch die Spieler sehen,
  gesetzt mit „Gruppe versetzen“ und einem Klick auf die Karte.

- Objekte lassen sich in der Seitenleiste am Griff ⠿ auf eine andere Ebene
  ziehen. Das wirkt sofort, ohne „Bearbeiten“.

### Geändert

- Adressen der App enthalten jetzt ein `#` (z. B. `#/map/…`, `#/spieler`),
  damit sie auch auf GitHub Pages nach dem Neuladen funktionieren. Alte
  Lesezeichen auf Unterseiten führen zur Übersicht.

- Export-Format 4 und Datenbank-Schema 5 für die Präsentation. Vorhandene
  Ebenen und Objekte sind nach der Migration für Spieler verborgen.
- **Aufgeräumte Kartenansicht:** Die Karte füllt das Fenster. Seitenleiste
  und Objekt-Panel lassen sich zu einem Streifen einklappen und klappen beim
  Darüberfahren auf. Die Objektleiste (nur Symbole) steht oben, die
  Präsentationsleiste (ebenfalls nur Symbole, Statuszeile darunter) unten in der
  Mitte; beide lassen sich einklappen. Der Browser merkt sich, was
  eingeklappt ist.
- Knöpfe in Übersicht, Handbuch, Spieleransicht, Werkzeugleisten, Seitenleiste,
  Ebenenbaum und Kopf des Objekt-Panels zeigen nur noch ein Symbol; die
  Bezeichnung steht im Tooltip. Knöpfe in Dialogen bleiben Text.
- „Freigeben“ als Gegenknopf zu „Abdunkeln“: zeigt den Spielern wieder, was
  sie zuletzt gesehen haben. „Hierhin springen“ ist gesperrt, solange es
  nichts bewirkt; „Alles zeigen“ / „Alles verdecken“ erscheinen je nach Zustand.

- Notizen werden zur **Kurzbeschreibung**: Klartext mit Zeilenumbrüchen, nur im
  Objekt-Panel sichtbar, bearbeitet in einem einfachen Textfeld. Vorhandene
  Notizen werden übernommen, Links darin durch den Namen ersetzt.
- Die Suche (Übersicht und Karte) findet Objekte nur noch über den Namen.
  Karten findet die Übersicht weiter über Name und Welt.
- Export-Format 2: Die Kurzbeschreibung steht in `map.json`, `.md`-Dateien
  entfallen. Datenbank-Schema 3.
- Jedes Objekt liegt auf **genau einer Ebene**. Beim Anlegen und im
  Objekt-Panel wählt eine Auswahlliste die Ebene. Sichtbar ist ein Objekt,
  wenn seine Ebene und sein eigenes Auge an sind. Objekte auf mehreren Ebenen
  behalten die oberste. „Inhalte löschen“ beim Löschen einer Ebene löscht alle
  ihre Objekte. Export-Format 3, Datenbank-Schema 4.

### Entfernt

- Die Zoom-Buttons der Karte. Gezoomt wird mit Mausrad, Doppelklick oder
  + / −.

- Markdown-Notizen, Links zwischen Objekten (`[[…]]`), tote Links und „Erwähnt in“.
- Hinweise auf verlinkende Notizen in den Lösch-Dialogen.
- Import von Exporten im Format 1 und 2. Vor 1.0 lässt sich nur das aktuelle
  Format importieren (ADR 0012).

## [0.4.0] – 2026-12-12

### Hinzugefügt

- Export und Import sperren die App mit einem Overlay, das den Fortschritt und
  den gerade verarbeiteten Datensatz zeigt.

### Geändert

- In der Übersicht stehen alle Hinweise zum Export (Status, Fehler) unter dem
  Button „Daten exportieren“.
- Der Text des Handbuchs steht in der Mitte des Fensters.

## [0.3.0] – 2026-12-12

### Hinzugefügt

- Willkommens-Dialog beim Start der Arbeit: erklärt, dass die Daten nur im
  Browser liegen, mahnt zum Export, zeigt den Exportstand und bietet den
  Import an.
- Exportstatus neben „Daten exportieren“ in Übersicht und Kartenansicht:
  „Exportiert vor …“, „Nicht exportierte Änderungen“ oder „Noch nie exportiert“.
- Warnung beim Schließen des Tabs oder Browsers, solange die App Daten enthält.
- Das Benutzerhandbuch ist in der App erreichbar (`/handbuch`, Link im Footer),
  mit „Zurück zur App“ und neuem Kapitel „Datensicherung“.
- Backlog für Ideen, Features und Epics (`docs/backlog/`).

### Geändert

- **Ein Import ersetzt alle Daten** durch den Stand des Exports, bei vorhandenen
  Daten nach Rückfrage. Überschreiben einzelner Karten und Import als Kopie
  entfallen.
- „Alles exportieren“ heißt jetzt „Daten exportieren“; der Dateiname enthält
  Datum und Uhrzeit (`interactive-maps-export-2026-12-12-1430.zip`).
- Datenbank-Schema Version 2 (neue Tabelle `settings` für den Exportstatus).
  Das Export-Format bleibt Version 1.

### Entfernt

- Export einzelner Karten (Button „Exportieren“ in der Kartenansicht).

## [0.2.1] – 2026-12-12

### Geändert

- Die App-Version steht in einem Footer am unteren Rand der Übersicht statt
  direkt unter den Karten.

## [0.2.0] – 2026-12-12

### Hinzugefügt

- Die Übersicht zeigt die App-Version an.
- Exporte enthalten die App-Version (`appVersion` im Manifest); der
  Import-Dialog zeigt sie an. Das Export-Format bleibt Version 1, ältere
  Exporte ohne diese Angabe lassen sich weiterhin importieren.
- Automatisierte Tests: Unit- und Integrationstests mit Vitest
  (`npm test`), Browser-Tests mit Playwright (`npm run test:e2e`) und ein
  dauerhafter Beispiel-Export für die Import-Kompatibilität.
- Dokumentation: Architektur-Übersicht, Architecture Decision Records,
  Benutzerhandbuch, Test- und Release-Anleitung und Hinweise für
  KI-Assistenten (`CLAUDE.md`).

### Geändert

- Symbol-Buttons, Suchfelder und Dialoge haben Beschriftungen für
  Screenreader (`aria-label`).
- `SPEC.md` nach `docs/SPEC.md` verschoben.

## [0.1.0] – 2026-12-12

Erste Version.

### Hinzugefügt

- Karten auf Basis eines Bildes anlegen, Name und Welt bearbeiten, Bild
  austauschen (mit Warnung bei abweichendem Seitenverhältnis), Karten löschen.
- Übersicht mit Vorschaubildern und Welt-Filter.
- Ebenen pro Karte: anlegen, umbenennen, per Drag & Drop sortieren, ein- und
  ausblenden, löschen mit Rückfrage (Inhalte löschen oder verschieben).
- Marker und Areas (Polygon, Rechteck, Kreis) auf einer oder mehreren Ebenen,
  mit Farbe, Symbol (über 50 Lucide-Icons), optionalem Namenslabel und
  verlinkter Karte.
- Position und Form im Bearbeiten-Modus direkt auf der Karte ändern.
- Seitenleiste als Baum aus Ebenen und Objekten mit Sichtbarkeits-Schaltern.
- Markdown-Notizen (GFM) mit CodeMirror-Editor, `[[`-Links auf Objekte aller
  Karten, Rückverweisen und Anzeige toter Links.
- Rückfrage vor dem Verwerfen ungespeicherter Änderungen.
- Suche über alle Karten (Übersicht) und innerhalb einer Karte, mit
  Tastatursteuerung.
- Export als ZIP (pro Karte oder alles) mit Notizen als `.md`-Dateien; Import
  mit Wahl zwischen Überschreiben und Kopie.


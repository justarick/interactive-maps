# Changelog

Alle nennenswerten Änderungen an diesem Projekt. Format nach
[Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach
[Semantic Versioning](https://semver.org/lang/de/).

## [Unreleased]

### Hinzugefügt

- Backlog für Ideen, Features und Epics (`docs/backlog/`), mit dem geplanten
  Feature „Datensicherung als Prozess“.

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


# Architecture Decision Records (ADRs)

Jede Datei hält **eine** Architektur- oder Produktentscheidung fest: Kontext,
Entscheidung und Folgen. ADRs werden nicht nachträglich umgeschrieben. Ändert
sich eine Entscheidung, entsteht ein neuer ADR, und der alte wird auf
„Ersetzt durch …“ gesetzt.

| Nr. | Entscheidung | Status |
|---|---|---|
| [0001](0001-browser-app-mit-indexeddb.md) | Reine Browser-App mit IndexedDB statt lokalem Server | akzeptiert |
| [0002](0002-fester-port-4711.md) | Fester Port 4711 für Entwicklung und Betrieb | akzeptiert |
| [0003](0003-normierte-koordinaten-crs-simple.md) | Leaflet mit `CRS.Simple` und normierten Koordinaten | akzeptiert |
| [0004](0004-ebenen-mehrfachzugehoerigkeit.md) | Objekte auf mehreren Ebenen, ODER-Sichtbarkeit, keine Standard-Ebene | ersetzt durch 0011 |
| [0005](0005-notiz-links-als-id.md) | Notiz-Links als `[[ID\|Name]]` | ersetzt durch 0015 |
| [0006](0006-bearbeiten-modus-speichern-abbrechen.md) | Gemeinsamer Bearbeiten-Modus mit Speichern/Abbrechen statt Autosave | akzeptiert |
| [0007](0007-export-als-zip-mit-markdown.md) | Export als ZIP mit Notizen als Markdown-Dateien | teilweise ersetzt durch 0010, 0012, 0015 |
| [0008](0008-klick-auf-marker-waehlt-aus.md) | Klick auf einen Marker wählt aus, auch bei verlinkter Karte | akzeptiert |
| [0009](0009-teststrategie.md) | Teststrategie: Vitest für Logik und Daten, Playwright für Abläufe | akzeptiert |
| [0010](0010-datensicherung-als-prozess.md) | Datensicherung als Prozess statt neuer Speichertechnik | akzeptiert |
| [0011](0011-genau-eine-ebene-pro-objekt.md) | Genau eine Ebene pro Objekt, UND-Sichtbarkeit | akzeptiert |
| [0012](0012-formatstabilitaet-ab-1-0.md) | Formatstabilität erst ab 1.0 | akzeptiert |
| [0013](0013-spieler-ansicht.md) | Spieleransicht über BroadcastChannel, Spieler-Schalter ohne „Bearbeiten“ | akzeptiert, umgesetzt (1.0.0) |
| [0014](0014-github-pages-mit-hash-router.md) | Auslieferung über GitHub Pages mit Hash-Router | akzeptiert, umgesetzt (1.0.0) |
| [0015](0015-kurzbeschreibung-statt-notizen.md) | Kurzbeschreibung statt Markdown-Notizen mit Links | akzeptiert |
| [0016](0016-feature-branches-mit-pr-pruefung.md) | Feature-Branches mit Pull-Request-Prüfung ab 1.0, kein `test`-Branch | akzeptiert, gilt seit 1.0.0; geändert durch 0017 |
| [0017](0017-pull-requests-durch-claude.md) | Pull Requests öffnet und mergt Claude nach Freigabe | akzeptiert; geändert durch 0020 |
| [0018](0018-backlog-als-github-issues.md) | Backlog als GitHub Issues, Branch erst zur Umsetzung | akzeptiert |
| [0019](0019-gemeinsame-ecken-ueber-gleiche-koordinaten.md) | Gemeinsame Ecken über gleiche Koordinaten, Rechtecke werden Polygone | akzeptiert |
| [0020](0020-releases-durch-claude.md) | Releases führt Claude nach Freigabe durch | akzeptiert |
| [0021](0021-begriff-region.md) | „Region“ statt „Area“, auch im gespeicherten Objekttyp (Schema 7, Format 5) | akzeptiert |
| [0022](0022-karten-drehen.md) | Karten in 90°-Schritten drehen: gespeicherter Winkel statt gedrehter Bildpunkte (Schema 8, Format 6) | akzeptiert |

## Vorlage

```markdown
# NNNN – Titel

- **Status:** vorgeschlagen | akzeptiert | ersetzt durch NNNN
- **Datum:** JJJJ-MM-TT

## Kontext
Welches Problem, welche Rahmenbedingungen?

## Entscheidung
Was wurde entschieden?

## Folgen
Was wird dadurch leichter, was schwerer? Welche Alternativen wurden verworfen?
```

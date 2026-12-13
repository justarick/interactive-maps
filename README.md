# Interactive Maps

Spielweltkarten für Pen-&-Paper-Runden am Tisch zeigen: Der Spielleiter bereitet
auf seinem Laptop Karten vor und zeigt sie den Spielern stimmungsvoll auf einem
zweiten Bildschirm, etwa einem Fernseher oder Beamer. Er entscheidet, welche
Orte die Spieler sehen, und deckt sie während der Sitzung live auf.

**Direkt im Browser nutzen:** <https://justarick.github.io/interactive-maps/>

Keine Anmeldung, kein Server: Alles läuft in deinem Browser. Wie die App
bedient wird, steht im **[Benutzerhandbuch](docs/benutzerhandbuch.md)**.

## Was die App kann

- Karten aus eigenen Bildern anlegen, nach Welten sortiert.
- Marker und Regionen (Polygon, Rechteck, Kreis) auf Ebenen setzen, jeweils mit
  Name, Symbol, Farbe und einer kurzen Beschreibung nur für dich.
- Eine **Spieleransicht** in einem eigenen Fenster für den zweiten Bildschirm:
  Karte und Ausschnitt hinüberschicken, abdunkeln, Ebenen und Orte gezielt
  für die Spieler freigeben, die Position der Gruppe zeigen.
- Alle Daten als ZIP exportieren und wieder importieren.

## Was die App nicht ist

Sie ist bewusst klein. Sie ist **kein** Wiki und ersetzt keine Notiz-App wie
Obsidian, sie ist **kein** Battle-Map-Werkzeug mit Raster, Tokens und
Initiative (dafür gibt es Roll20), und sie hat **keine** Konten, keine
Synchronisation und keine Spieler auf eigenen Geräten. Die Gründe stehen in der
[Vision](docs/vision.md).

Die App steht unter der [MIT-Lizenz](LICENSE) und wird „as is“ angeboten,
ohne Anspruch auf Support oder neue Funktionen. Die Oberfläche gibt es nur auf
Deutsch.

## Wo liegen meine Daten?

**Nur in deinem Browser** (IndexedDB), nicht auf einem Server. Daraus folgt:

- **Exportiere am Ende jeder Sitzung.** „Daten exportieren“ lädt eine ZIP-Datei
  mit allen Karten, Bildern und Objekten herunter. Löscht der Browser seine
  Daten („Browserdaten löschen“, manche Browser beim Beenden), ist ohne Export
  alles weg.
- **Mehrere Rechner** laufen über Export und Import: Lege die Exporte z. B. in
  OneDrive ab und importiere auf dem anderen Rechner zuerst den neuesten. Die
  App warnt, wenn du einen Export einspielst, der älter ist als der Stand auf
  dem Gerät.
- **Jede Adresse hat eigene Daten.** Die Page und eine lokal gestartete App
  (`localhost:4711`) sehen sich gegenseitig nicht. Umziehen geht per Export und
  Import.

Mehr dazu im Handbuch unter [Datensicherung](docs/benutzerhandbuch.md#datensicherung).

## Lokal starten

Für die Entwicklung oder um ohne Internet zu arbeiten. Voraussetzung:
[Node.js](https://nodejs.org/) 20.19 oder neuer bzw. 22.12 oder neuer.

```sh
npm install
npm start
```

Das baut die App und öffnet sie unter **<http://localhost:4711>**. Beenden mit
`Strg + C`. Immer genau diese Adresse verwenden: Die Daten hängen an Adresse,
Port und Browser.

| Befehl              | Zweck                                      |
| ------------------- | ------------------------------------------ |
| `npm run dev`       | Entwicklungsserver mit automatischem Neuladen |
| `npm run build`     | Typprüfung und Produktions-Build nach `dist/` |
| `npm run typecheck` | Nur Typprüfung (App und Browser-Tests)     |
| `npm test`          | Unit- und Integrationstests (Watch-Modus)  |
| `npm run test:e2e`  | Browser-Tests (einmalig vorher: `npx playwright install chromium`) |

### Aufbau einer Export-Datei

```
manifest.json                         Format, App-Version, Exportdatum, Karten
maps/<kartenname>-<id>/map.json       Karte, Ebenen, Objekte samt Kurzbeschreibung
maps/<kartenname>-<id>/image.<ext>    Kartenbild im Original
```

## Technik

- [Vite](https://vite.dev/) + [React](https://react.dev/) + TypeScript
- [Leaflet](https://leafletjs.com/) (`CRS.Simple`) und
  [Leaflet-Geoman](https://geoman.io/) für Karte und Zeichnen
- [Dexie](https://dexie.org/) als IndexedDB-Wrapper
- [JSZip](https://stuk.github.io/jszip/) für Export und Import
- [react-markdown](https://github.com/remarkjs/react-markdown) + remark-gfm für
  das Handbuch in der App
- Symbole: [Lucide](https://lucide.dev/) (ISC-Lizenz), offline mitgeliefert
- [Vitest](https://vitest.dev/) und [Playwright](https://playwright.dev/) für Tests
- Auslieferung über GitHub Pages per GitHub Actions

Alle mitgelieferten Bibliotheken stehen unter freizügigen Lizenzen (MIT,
BSD-2-Clause, Apache-2.0, ISC).

## Dokumentation

| Dokument | Zielgruppe | Inhalt |
|---|---|---|
| [Benutzerhandbuch](docs/benutzerhandbuch.md) | Nutzer | Bedienung aller Funktionen, Tastenkürzel, häufige Fragen |
| [Vision](docs/vision.md) | alle | Wofür die App da ist, was sie bewusst nicht kann |
| [Spezifikation](docs/SPEC.md) | Entwickler | Fachliche Anforderungen: was die App können soll |
| [Architektur](docs/architecture.md) | Entwickler | Aufbau, Datenmodell, Datenfluss, Fallstricke |
| [Entscheidungen (ADRs)](docs/adr/README.md) | Entwickler | Warum etwas so gelöst ist |
| [Tests](docs/testing.md) | Entwickler | Befehle, Ablage und Regeln für Tests |
| [Versionen und Releases](docs/releases.md) | Entwickler | Versionsnummern, Release-Ablauf, Arbeitsweise ab 1.0 |
| [Backlog](https://github.com/justarick/interactive-maps/issues) | Entwickler | Ideen und geplante Änderungen als GitHub Issues (ADR 0018) |
| [Changelog](CHANGELOG.md) | alle | Änderungen pro Version |
| [CLAUDE.md](CLAUDE.md) | KI-Assistenten | Konventionen und Fallstricke für die Arbeit am Code |

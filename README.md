# Interactive Maps

Schlanke, lokale WebApp zur Verwaltung von Karten für Pen-&-Paper-Spielwelten.
Jede Karte basiert auf einem Bild. Darauf platzierst du Marker und Areas auf
selbst angelegten Ebenen und hinterlegst zu jedem Objekt eine Markdown-Notiz.

Wie die App bedient wird, steht im **[Benutzerhandbuch](docs/benutzerhandbuch.md)**.

## Voraussetzungen

- [Node.js](https://nodejs.org/) **20.19 oder neuer** bzw. **22.12 oder neuer** (inkl. npm)
- Ein aktueller Browser (Chrome, Edge, Firefox)

## Installation

Einmalig im Projektordner:

```sh
npm install
```

## Starten

```sh
npm start
```

Das baut die App und öffnet sie unter **<http://localhost:4711>** im Browser.
Beenden mit `Strg + C` im Terminal.

Für die Entwicklung (mit automatischem Neuladen bei Code-Änderungen):

```sh
npm run dev
```

Weitere Befehle:

| Befehl              | Zweck                                      |
| ------------------- | ------------------------------------------ |
| `npm run build`     | Typprüfung und Produktions-Build nach `dist/` |
| `npm run typecheck` | Nur Typprüfung (App und Browser-Tests)     |
| `npm test`          | Unit- und Integrationstests (Watch-Modus)  |
| `npm run test:e2e`  | Browser-Tests (einmalig vorher: `npx playwright install chromium`) |

Details zu den Tests: [docs/testing.md](docs/testing.md).

## Wo liegen meine Daten?

Die App hat keinen Server. Alle Karten, Bilder und Notizen liegen in der
**Browser-Datenbank (IndexedDB)**. Daraus folgt:

- **Immer dieselbe Adresse verwenden:** `http://localhost:4711`. Die Daten sind
  an Adresse, Port und Browser gebunden. Über eine andere Adresse
  (z. B. `127.0.0.1:4711`), einen anderen Port oder einen anderen Browser siehst
  du eine leere App. Die Daten sind dann nicht weg, sondern liegen woanders.
  Deshalb laufen `npm start` und `npm run dev` beide fest auf Port 4711.
- **Browserdaten löschen löscht auch die Karten.** Die App bittet den Browser
  zwar um dauerhafte Speicherung, aber „Websitedaten löschen“ entfernt sie
  trotzdem.
- **Am Ende jeder Sitzung exportieren:** **„Daten exportieren“** lädt eine
  ZIP-Datei mit allen Karten, Bildern und Notizen herunter. Über
  **„Importieren“** spielst du sie wieder ein (das ersetzt alle Daten), auch in einem anderen Browser
  oder auf einem anderen Rechner.

### Aufbau einer Export-Datei

```
manifest.json                         Format, App-Version, Exportdatum, Karten
maps/<kartenname>-<id>/map.json       Karte, Ebenen, Objekte
maps/<kartenname>-<id>/image.<ext>    Kartenbild im Original
maps/<kartenname>-<id>/notes/*.md     eine Markdown-Datei pro Marker/Area
```

Die Notizen sind normale Markdown-Dateien und auch ohne die App lesbar.
Ein Import ersetzt alle vorhandenen Daten durch den Stand des Exports. Mehr dazu,
auch zu Browsern, die beim Beenden ihre Daten löschen, im Handbuch unter
[Datensicherung](docs/benutzerhandbuch.md#datensicherung).

## Kurzanleitung

1. In der Übersicht **Neue Karte** anlegen: Bild wählen, Name und optional Welt eingeben.
2. In der linken Seitenleiste **Ebenen** anlegen (＋).
3. Über die Werkzeugleiste oben **Marker und Areas** setzen.
4. Ein Objekt anklicken und über **Bearbeiten** Eigenschaften und Notiz pflegen.
   Mit `[[` verlinkst du andere Objekte.
5. Am Ende jeder Sitzung **Daten exportieren**.

Alles Weitere steht im [Benutzerhandbuch](docs/benutzerhandbuch.md).

## Technik

- [Vite](https://vite.dev/) + [React](https://react.dev/) + TypeScript
- [Leaflet](https://leafletjs.com/) (`CRS.Simple`) und
  [Leaflet-Geoman](https://geoman.io/) für Karte und Zeichnen
- [Dexie](https://dexie.org/) als IndexedDB-Wrapper
- [CodeMirror](https://codemirror.net/) als Editor,
  [react-markdown](https://github.com/remarkjs/react-markdown) + remark-gfm zur
  Anzeige
- [JSZip](https://stuk.github.io/jszip/) für Export/Import
- [Vitest](https://vitest.dev/) und [Playwright](https://playwright.dev/) für Tests
- Marker-Symbole: [Lucide](https://lucide.dev/) (ISC-Lizenz), offline mitgeliefert

## Dokumentation

| Dokument | Zielgruppe | Inhalt |
|---|---|---|
| [Benutzerhandbuch](docs/benutzerhandbuch.md) | Nutzer | Bedienung aller Funktionen, Tastenkürzel, häufige Fragen |
| [Spezifikation](docs/SPEC.md) | Entwickler | Fachliche Anforderungen: was die App können soll |
| [Architektur](docs/architecture.md) | Entwickler | Aufbau, Datenmodell, Datenfluss, Fallstricke |
| [Entscheidungen (ADRs)](docs/adr/README.md) | Entwickler | Warum etwas so gelöst ist |
| [Tests](docs/testing.md) | Entwickler | Befehle, Ablage und Regeln für Tests |
| [Versionen und Releases](docs/releases.md) | Entwickler | Versionsnummern und Release-Ablauf |
| [Backlog](docs/backlog/README.md) | Entwickler | Geplante Features, Epics und Ideen |
| [Changelog](CHANGELOG.md) | alle | Änderungen pro Version |
| [CLAUDE.md](CLAUDE.md) | KI-Assistenten | Konventionen und Fallstricke für die Arbeit am Code |

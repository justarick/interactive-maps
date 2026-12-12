# Interactive Maps

Schlanke, lokale WebApp zur Verwaltung von Karten für Pen-&-Paper-Spielwelten.
Jede Karte basiert auf einem Bild. Darauf platzierst du Marker und Areas auf
selbst angelegten Ebenen und hinterlegst zu jedem Objekt eine Markdown-Notiz.

Die fachliche Spezifikation steht in [SPEC.md](SPEC.md).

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
| `npm run typecheck` | Nur Typprüfung                             |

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
- **Regelmäßig sichern:** In der Übersicht lädt **„Alles exportieren“** eine
  ZIP-Datei mit allen Karten, Bildern und Notizen herunter. Über
  **„Importieren“** spielst du sie wieder ein, auch in einem anderen Browser
  oder auf einem anderen Rechner.

### Aufbau einer Export-Datei

```
manifest.json                         Format, Version, Exportdatum, Karten
maps/<kartenname>-<id>/map.json       Karte, Ebenen, Objekte
maps/<kartenname>-<id>/image.<ext>    Kartenbild im Original
maps/<kartenname>-<id>/notes/*.md     eine Markdown-Datei pro Marker/Area
```

Die Notizen sind normale Markdown-Dateien und auch ohne die App lesbar.
Gibt es eine importierte Karte schon, fragt die App, ob sie überschrieben oder
als Kopie angelegt werden soll.

## Kurzanleitung

1. **Neue Karte:** In der Übersicht auf „Neue Karte“ klicken, Bild wählen,
   Name und optional eine Welt eingeben.
2. **Ebenen:** In der linken Seitenleiste mit ＋ anlegen. Fährst du mit der
   Maus über eine Ebene, erscheinen ✎ (umbenennen) und 🗑 (löschen). Am Griff ⠿
   lässt sich die Reihenfolge ändern. Ein Klick auf eine Ebene macht sie zur
   aktiven Ebene für neue Objekte.
3. **Marker und Areas:** Über die Werkzeugleiste oben auf der Karte setzen.
   - Marker: einmal klicken
   - Polygon: Punkte setzen, zum Schließen den ersten Punkt anklicken
   - Rechteck: erste Ecke klicken, dann die gegenüberliegende Ecke
   - Kreis: Mittelpunkt klicken, dann den Radius
   - `Esc` bricht ab.
4. **Bearbeiten:** Objekt anklicken, rechts öffnet sich das Panel. Über
   „Bearbeiten“ änderst du Name, Ebenen, Farbe, Symbol, Label, Position oder
   Form und die Notiz. „Speichern“ übernimmt alles, „Abbrechen“ verwirft alles.
5. **Notizen verlinken:** Im Notiz-Editor `[[` tippen und ein Objekt aus einer
   beliebigen Karte wählen. Im Lesemodus springt ein Klick auf den Link dorthin.
   Unter jeder Notiz steht, welche anderen Notizen auf sie verweisen.
6. **Ein- und ausblenden:** Mit dem Auge 👁 bei Ebenen und Objekten in der
   Seitenleiste. Ein Objekt ist sichtbar, wenn mindestens eine seiner Ebenen
   sichtbar ist und es nicht selbst ausgeblendet wurde.
7. **Suchen:** In der Übersicht durchsuchst du alle Karten, in einer Karte nur
   diese. `↑`/`↓` und `Enter` öffnen einen Treffer, `Esc` leert das Feld.

## Technik

- [Vite](https://vite.dev/) + [React](https://react.dev/) + TypeScript
- [Leaflet](https://leafletjs.com/) (`CRS.Simple`) und
  [Leaflet-Geoman](https://geoman.io/) für Karte und Zeichnen
- [Dexie](https://dexie.org/) als IndexedDB-Wrapper
- [CodeMirror](https://codemirror.net/) als Editor,
  [react-markdown](https://github.com/remarkjs/react-markdown) + remark-gfm zur
  Anzeige
- [JSZip](https://stuk.github.io/jszip/) für Export/Import
- Marker-Symbole: [Lucide](https://lucide.dev/) (ISC-Lizenz), offline mitgeliefert

### Projektstruktur

```
src/
  data/      Datenmodell, IndexedDB-Zugriff, Export/Import
  domain/    reine Logik (Sichtbarkeit, Ebenen löschen, Namen, Links, Suche)
  map/       Leaflet-Karte, Zeichnen, Objekte, Symbole
  notes/     Markdown-Anzeige, Editor, Objekt-Links
  pages/     Seiten, Panels und Dialoge
```

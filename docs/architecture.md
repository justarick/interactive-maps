# Architektur

Überblick für Entwickler: wie die App aufgebaut ist und wie die Teile
zusammenspielen. Das *Was* steht in der [Spezifikation](SPEC.md), das *Warum*
einzelner Entscheidungen in den [ADRs](adr/).

## Grundprinzip

Die App ist eine reine Single-Page-App ohne Server
([ADR 0001](adr/0001-browser-app-mit-indexeddb.md)). Alle Daten liegen in der
IndexedDB des Browsers. Die Oberfläche liest sie über **Live-Queries**
(`useLiveQuery` aus `dexie-react-hooks`) und rendert automatisch neu, sobald
sich die Datenbank ändert. Es gibt daher keinen globalen Store: **Die Datenbank
ist der Zustand.** React-State hält nur Flüchtiges, etwa einen Entwurf beim
Zeichnen oder ein Objekt während der Bearbeitung.

```
Benutzeraktion ──► src/data/* (schreibt in IndexedDB)
                          │
                          ▼
                   useLiveQuery ──► Seiten/Komponenten rendern neu
```

## Ordner und Zuständigkeiten

| Ordner | Zuständigkeit | Abhängigkeiten |
|---|---|---|
| `src/data/` | Datenmodell (`types.ts`), Datenbank (`db.ts`), Schreiboperationen pro Bereich (`maps.ts`, `layers.ts`, `objects.ts`), Export/Import (`transfer.ts`) | `domain/` |
| `src/domain/` | **Reine Funktionen** ohne React, Leaflet oder Datenbank: Sichtbarkeit und Ebenen-Löschplan (`layers.ts`), Namensvorschläge (`naming.ts`), Notiz-Links (`links.ts`), Suche (`search.ts`) | nur `data/types.ts` |
| `src/map/` | Alles mit Leaflet: Karte (`MapCanvas`), Objekte zeichnen und bearbeiten (`ObjectsOverlay`), Zeichenwerkzeuge (`DrawToolbar`), zu einem Objekt fliegen (`FocusController`), Koordinaten, Geometrie, Symbole | `data/`, `domain/` |
| `src/notes/` | Markdown-Anzeige (`NoteView`), Editor (`NoteEditor`), remark-Plugin für Links, kartenübergreifender Objekt-Index (`objectIndex.ts`) | `data/`, `domain/` |
| `src/pages/` | Seiten (`OverviewPage`, `MapPage`), Panels, Dialoge, Hooks für die Oberfläche | alles |
| `src/test/` | Setup und Testdaten-Bausteine für Vitest | `data/` |
| `e2e/` | Browser-Tests (Playwright), Hilfsfunktionen, Testbilder und Beispiel-Export | – |

Neue Fachlogik gehört bevorzugt nach `domain/`, weil sie sich dort ohne Browser
testen lässt.

## Datenmodell

Die Dexie-Datenbank `interactive-maps` (Schema-Version 2, siehe `src/data/db.ts`) hat fünf Tabellen:

| Tabelle | Inhalt | Indizes |
|---|---|---|
| `maps` | `MapRecord`: Name, Welt, Bildmaße, Verweise auf Bild und Vorschaubild, aktive Ebene | `id`, `world`, `updatedAt` |
| `images` | `{ id, blob }`: Kartenbilder und Vorschaubilder, getrennt, damit Kartenlisten leicht bleiben | `id` |
| `layers` | `Layer`: Name, Reihenfolge (`order`), Sichtbarkeit | `id`, `mapId` |
| `objects` | `Marker \| Area` (Feld `kind`), mit `layerIds[]`, Farbe, Sichtbarkeit, Markdown-Notiz | `id`, `mapId`, `kind`, `*layerIds` (Multi-Entry) |
| `settings` | `{ key, value }`: Einstellungen der App, z. B. `lastExportAt`, `lastChangeAt`. Keine Inhalte, wird nicht exportiert | `key` |

Wichtige Regeln:

- **Positionen sind normiert** (0–1, Ursprung oben links), Kreisradien relativ
  zur Bildbreite ([ADR 0003](adr/0003-normierte-koordinaten-crs-simple.md)).
  Die Umrechnung von und nach Leaflet steckt ausschließlich in `src/map/coords.ts`.
- **Jedes Objekt liegt auf mindestens einer Ebene**, jede Karte hat mindestens
  eine Ebene ([ADR 0004](adr/0004-ebenen-mehrfachzugehoerigkeit.md)). Die
  Schreibfunktionen in `src/data/` prüfen das.
- `showLabel` ist optional, weil ältere Marker das Feld nicht haben. Fehlt es, gilt „aus“.
- Wer das Schema ändert, braucht eine neue `db.version(n)` mit Migration
  **und** gegebenenfalls eine neue `FORMAT_VERSION` in `transfer.ts`.
- **„Inhalts-Tabellen“ sind alle außer `settings`** (`dataTables()` in `db.ts`).
  Neue Tabellen zählen damit automatisch für „Daten vorhanden“ und werden beim
  Import geleert.

## Exportstatus

([ADR 0010](adr/0010-datensicherung-als-prozess.md))

- Jede Schreibfunktion in `src/data/` ruft nach dem Schreiben
  `recordChange(kind)` auf (`data/exportState.ts`). Ob die Art zählt, entscheidet
  `countsAsChange` in `domain/exportState.ts`; zählende Änderungen setzen
  `lastChangeAt`.
- `useTransfer().runExport` setzt nach dem Download `lastExportAt` auf
  `exportedAt` aus dem Manifest; `applyImport` setzt es auf den Zeitpunkt des
  eingespielten Exports und löscht `lastChangeAt`.
- `exportAll`, `readImport` und `applyImport` melden über einen optionalen
  `onProgress`-Callback Prozent und Datensatz (`TransferProgress`).
  `useTransfer` rechnet das auf die Anzeige um (Import: Lesen 0–30 %,
  Speichern 30–100 %) und zeigt `TransferOverlay`: ein Portal über allem, das
  `#root` per `inert` sperrt, mindestens 500 ms lang.
- `useExportStatus` liest beides plus `hasAppData()` per `useLiveQuery` und
  leitet mit `exportStatus` den angezeigten Zustand ab. Weil Dexie Live-Queries
  auch über Tabs hinweg aktualisiert, stimmt der Status in allen offenen Tabs.

## App-Rahmen

`AppShell` (`pages/AppShell.tsx`) ist die Wurzel-Route um alle Seiten:

- `useUnloadWarning`: `beforeunload`-Warnung, solange `hasAppData()` wahr ist.
- `useStartOfWork`: fragt per `BroadcastChannel` andere Tabs der App ab
  (250 ms) und merkt sich in `sessionStorage`, dass der Tab begrüßt wurde.
  Ergebnis über `isStartOfWork` (`domain/session.ts`) → `WelcomeDialog`.
- Eigene `useTransfer`-Instanz für den Import aus dem Willkommens-Dialog.

`HandbookPage` (`/handbuch`) importiert `docs/benutzerhandbuch.md` per `?raw`
und rendert es mit react-markdown. Überschriften bekommen Anker wie bei GitHub
(`domain/headings.ts`); interne Sprünge ersetzen den Verlaufseintrag, damit
„Zurück zur App“ (`navigate(-1)`) ein Schritt bleibt.

## Kartenseite (`MapPage`)

`MapPage` koordiniert alles auf einer Karte. Die Route rendert sie mit
`key={mapId}`, sodass ein Kartenwechsel (z. B. über einen Notiz-Link) eine
frische Instanz erzeugt.

### Zustand

| Zustand | Wo | Bedeutung |
|---|---|---|
| ausgewähltes Objekt | URL-Parameter `?obj=<id>` | Deep-Links aus Suche und Notiz-Links öffnen direkt das richtige Objekt |
| `draft` | React-State | frisch gezeichnete Geometrie, die auf Name und Ebenen im `CreateObjectDialog` wartet |
| `editing` | React-State | vollständige, ungespeicherte Kopie des bearbeiteten Objekts ([ADR 0006](adr/0006-bearbeiten-modus-speichern-abbrechen.md)) |
| `focus` | React-State `{ id, nonce }` | Auftrag an den `FocusController`, zu einem Objekt zu fliegen; `nonce` erlaubt wiederholtes Fokussieren |

### Leaflet einbinden

`MapCanvas` erzeugt die Leaflet-Instanz einmalig und reicht sie per
Render-Prop an Kind-Komponenten weiter (`ObjectsOverlay`, `FocusController`,
`DrawToolbar`). Diese arbeiten imperativ in `useEffect` mit der Instanz.
Zu beachten:

- **Effekt-Reihenfolge:** Effekte von Kind-Komponenten laufen *vor* denen der
  Eltern. Deshalb setzt `MapCanvas` den Bildausschnitt sofort beim Erzeugen der
  Karte. Danach passt es den Ausschnitt nur noch neu ein, wenn sich die
  Bildmaße ändern, sonst würde ein laufender Fokus überschrieben.
- **Containergröße:** Ein `ResizeObserver` ruft `invalidateSize()` auf, wenn
  sich die Breite ändert, etwa weil das Objekt-Panel aufgeht.
- **Geoman im Opt-in-Modus:** `L.PM.setOptIn(true)` aktiviert Geoman nur, wo
  `pmIgnore: false` gesetzt ist. Das gilt **auch für die Karte selbst**, ohne
  diese Einstellung ist `map.pm` `undefined`.

### Objekte darstellen

`ObjectsOverlay` baut bei jeder Datenänderung eine `L.LayerGroup` mit allen
sichtbaren Objekten neu auf: zuerst Areas, dann Marker, damit Marker oben
liegen. Bei der zu erwartenden Datenmenge ist das unproblematisch und hält
den Code einfach. Das Objekt in Bearbeitung wird ausgenommen und von
`EditableObject` separat gerendert. Dessen Layer entsteht nur einmal pro
Bearbeitung, damit ein Ziehvorgang nicht durch Neuaufbau abbricht. Farbe und
Symbol werden auf den bestehenden Layer angewendet.

Sichtbarkeit: `isObjectVisible` in `domain/layers.ts` (eigenes Auge an **und**
mindestens eine Ebene sichtbar).

### Ungespeicherte Änderungen

Ist `editing` ungleich dem gespeicherten Objekt (das Auge zählt nicht), gilt
die Bearbeitung als *dirty*. Dann

- fragt „Abbrechen“ nach,
- blockiert `useBlocker` Navigation innerhalb der App (deshalb nutzt die App
  `createBrowserRouter` statt `<BrowserRouter>`),
- warnt `beforeunload` beim Schließen des Tabs.

## Notizen und Links

Links werden als `[[ID|Name]]` gespeichert
([ADR 0005](adr/0005-notiz-links-als-id.md)). Beteiligte Bausteine:

- `domain/links.ts`: Muster (`LINK_PATTERN`), Parsen, Rückverweise,
  Aktualisieren der Rückfall-Namen beim Speichern.
- `notes/objectIndex.ts`: `useObjectIndex()` liefert alle Objekte und Karten
  aller Karten als Maps für schnelle Auflösung.
- `notes/remarkObjectLinks.ts`: remark-Plugin, wandelt Links in Text-Knoten in
  `#obj:<id>`-Links um. Code bleibt unberührt.
- `notes/NoteView.tsx`: rendert Objekt-Links mit aktuellem Namen und tote Links.
- `notes/NoteEditor.tsx`: CodeMirror mit Autovervollständigung nach `[[` und
  Chips anstelle der rohen IDs (`Decoration.replace` + `atomicRanges`).

## Suche

`domain/search.ts` durchsucht Namen und Notizen. Notizen werden dafür in
Klartext umgewandelt, Links durch aktuelle Namen ersetzt. Alle Suchbegriffe
müssen vorkommen, Namens-Treffer werden höher gewichtet. Die Übersicht
durchsucht zusätzlich Kartennamen und Welten. `useSearchKeys` liefert die
Tastatursteuerung.

## Export und Import

`data/transfer.ts`, Formatbeschreibung in
[ADR 0007](adr/0007-export-als-zip-mit-markdown.md). Ablauf beim Import:

Exportiert wird immer alles (`exportAll`), ein Import ersetzt alle Daten
([ADR 0010](adr/0010-datensicherung-als-prozess.md)).

1. `readImport` liest und prüft die ZIP. Dabei wird noch nichts gespeichert.
2. Enthält die App Daten, fragt `ImportDialogs` nach, ob alles ersetzt werden
   soll. Bei leerer App geht es direkt weiter.
3. `applyImport` erzeugt Vorschaubilder neu, leert alle Inhalts-Tabellen und
   schreibt den Export in einer Transaktion, inklusive Exportstatus.

## Fehlerbehandlung

- `ErrorBoundary` (um den Router) und `RouteError` (`errorElement` der Routen)
  zeigen Fehler mit „Neu laden“ und „Zur Übersicht“ an, statt die Seite leer
  zu lassen.
- Schreibfunktionen werfen verständliche deutsche Fehlermeldungen, die
  Dialoge zeigen sie an.

## Qualitätssicherung

Unit-Tests für `domain/`, Integrationstests für `data/` (Vitest +
fake-indexeddb) und Browser-Tests für die Abläufe (Playwright, `e2e/`).
Befehle, Ablage und Regeln: [testing.md](testing.md); Begründung:
[ADR 0009](adr/0009-teststrategie.md).

Die App-Version kommt aus `package.json` und wird beim Build eingesetzt
(`src/version.ts`); zum Umgang mit App-, Schema- und Formatversion siehe
[releases.md](releases.md).

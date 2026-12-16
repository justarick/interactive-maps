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
| `src/data/` | Datenmodell (`types.ts`), Datenbank (`db.ts`), Schreiboperationen pro Bereich (`maps.ts`, `layers.ts`, `objects.ts`, `presentation.ts`), Export/Import (`transfer.ts`) | `domain/` |
| `src/domain/` | **Reine Funktionen** ohne React, Leaflet oder Datenbank: Sichtbarkeit und Ebenen-Löschplan (`layers.ts`), Namensvorschläge (`naming.ts`), Suche (`search.ts`), Umwandlung alter Notizen und Objekttypen für Migration und Import (`legacyNotes.ts`, `legacyKind.ts`), Sichtbarkeit für Spieler und Nachrichten der Spieleransicht (`presentation.ts`), gemeinsame Grenzen von Regionen (`sharedBorders.ts`) | nur `data/types.ts` |
| `src/map/` | Alles mit Leaflet: Karte (`MapCanvas`), Objekte zeichnen und bearbeiten (`ObjectsOverlay`), Zeichenwerkzeuge (`DrawToolbar`), zu einem Objekt fliegen (`FocusController`), Spieleransicht (`PlayerObjectsOverlay`, `PartyMarker`), gemeinsame Darstellung von Objekten (`objectLayer.ts`), Koordinaten, Geometrie, Symbole | `data/`, `domain/` |
| `src/presentation/` | `BroadcastChannel` zur Spieleransicht und Öffnen ihres Fensters (`channel.ts`) | `domain/` |
| `src/pages/` | Seiten (`OverviewPage`, `MapPage`, `PlayerPage`), Panels, Dialoge, Hooks für die Oberfläche, kartenübergreifender Objekt-Index (`useObjectIndex.ts`) | alles |
| `src/test/` | Setup und Testdaten-Bausteine für Vitest | `data/` |
| `e2e/` | Browser-Tests (Playwright), Hilfsfunktionen, Testbilder | – |

Neue Fachlogik gehört bevorzugt nach `domain/`, weil sie sich dort ohne Browser
testen lässt.

## Datenmodell

Die Dexie-Datenbank `interactive-maps` (Schema-Version 8, siehe `src/data/db.ts`) hat fünf Tabellen:

| Tabelle | Inhalt | Indizes |
|---|---|---|
| `maps` | `MapRecord`: Name, Welt, Bildmaße, Drehung (`rotation`: 0, 90, 180 oder 270), Verweise auf Bild und Vorschaubild, aktive Ebene, optionale Gruppenposition (`partyPosition`) | `id`, `world`, `updatedAt` |
| `images` | `{ id, blob }`: Kartenbilder und Vorschaubilder, getrennt, damit Kartenlisten leicht bleiben | `id` |
| `layers` | `Layer`: Name, Reihenfolge (`order`), Sichtbarkeit, `playerVisible` | `id`, `mapId` |
| `objects` | `Marker \| Region` (Feld `kind`: `"marker"` oder `"region"`, bis Schema 6 `"area"`), mit `layerId` (genau eine Ebene), Farbe, Sichtbarkeit, `playerVisible`, Kurzbeschreibung (`description`, Klartext) | `id`, `mapId`, `kind`, `layerId` |
| `settings` | `{ key, value }`: Einstellungen der App, z. B. `lastExportAt`, `lastChangeAt`. Keine Inhalte, wird nicht exportiert | `key` |

Wichtige Regeln:

- **Positionen sind normiert** (0–1, Ursprung oben links), Kreisradien relativ
  zur Bildbreite ([ADR 0003](adr/0003-normierte-koordinaten-crs-simple.md)).
  Die Umrechnung von und nach Leaflet steckt ausschließlich in `src/map/coords.ts`.
- **Drehung nur beim Anzeigen** ([ADR 0022](adr/0022-karten-drehen.md)): Bild
  und Positionen bleiben ungedreht gespeichert. Alles, was umrechnet, bekommt
  einen `ImageFrame` (Breite, Höhe, Drehung) statt nur der Bildmaße;
  `useImageFrame` (`map/MapCanvas.tsx`) hält ihn für Effekt-Abhängigkeiten
  stabil. Die Punkt-Drehung steht als reine Funktion in `domain/rotation.ts`.
  Kreisradien bleiben auf die Breite des Originals bezogen, die Drehung ändert
  den Maßstab nicht.
- **Jedes Objekt liegt auf genau einer Ebene**, jede Karte hat mindestens
  eine Ebene ([ADR 0011](adr/0011-genau-eine-ebene-pro-objekt.md)). Die
  Schreibfunktionen in `src/data/` prüfen das. `moveObjectToLayer` legt ein
  Objekt per Drag & Drop sofort auf eine andere Ebene derselben Karte.
- **Regionen** sind Polygone oder Kreise. Rechtecke gibt es seit Schema 6 nur noch
  als Zeichenwerkzeug; gespeichert wird ein Polygon (ADR 0019).
- `showLabel` ist optional, weil ältere Marker das Feld nicht haben. Fehlt es, gilt „aus“.
- Wer das Schema ändert, braucht eine neue `db.version(n)` mit Migration
  **und** gegebenenfalls eine neue `FORMAT_VERSION` in `transfer.ts`.
- **„Inhalts-Tabellen“ sind alle außer `settings`** (`dataTables()` in `db.ts`).
  Neue Tabellen zählen damit automatisch für „Daten vorhanden“ und werden beim
  Import geleert.

## Routing und Auslieferung

([ADR 0014](adr/0014-github-pages-mit-hash-router.md)) `createHashRouter`:
Adressen sehen aus wie `…/#/map/<id>`. GitHub Pages braucht so keinen
Fallback, ein Neuladen funktioniert auf jeder Seite und unter dem Unterpfad
`/interactive-maps/`. Vite baut mit `base: "./"`, derselbe Build läuft auch
lokal auf Port 4711. Sprünge im Handbuch sind ein zweiter `#` hinter der Route
(`#/handbuch#datensicherung`), der Router liefert ihn als `location.hash`.
Die Spieleransicht öffnet `playerUrl()` (`presentation/channel.ts`) relativ
zur aktuellen Adresse.

Der Workflow `.github/workflows/pages.yml` prüft Pull Requests und
veröffentlicht bei einem Tag `v*` ([ADR 0016](adr/0016-feature-branches-mit-pr-pruefung.md),
Ablauf in [releases.md](releases.md)).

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
- Mehrere Geräte ([Issue #8](https://github.com/justarick/interactive-maps/issues/8)): `deviceStandAt` ist der spätere Zeitpunkt
  aus `lastExportAt` und `lastChangeAt`. `isExportOlderThanDevice` vergleicht
  ihn mit `exportedAt` eines Exports, die Warnung im Import-Dialog hängt daran.
  Der Willkommens-Dialog zeigt den Stand mit `formatStandDate`.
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

## Präsentation am Tisch

([Issue #6](https://github.com/justarick/interactive-maps/issues/6), [ADR 0013](adr/0013-spieler-ansicht.md))

- `PlayerPage` hängt an der Route `#/spieler` **neben** `AppShell`: kein
  Willkommens-Dialog, keine Warnung beim Schließen. `openPlayerWindow` öffnet
  sie mit festem Fensternamen; ist das Fenster schon offen, wird es nur nach
  vorn geholt, nicht neu geladen.
- Beide Fenster sprechen über den `BroadcastChannel`
  `interactive-maps-presentation` (`presentation/channel.ts`). Nachrichten
  (`PresentationMessage` in `domain/presentation.ts`, geprüft mit
  `parseMessage`): `show` (Karte + normiertes Rechteck), `darken`,
  `reveal` („Freigeben“, mit der aktuellen Karte als Ersatz, falls noch nichts
  gezeigt wurde) und `ping` vom Spielleiter; `status` von der Spieleransicht, bei jedem Wechsel, als
  Antwort auf `ping` und mit `null` beim Schließen (`pagehide`).
- `PresentationToolbar` (in `MapPage`) nutzt `usePlayerStatus`: Es schickt beim
  Start ein `ping` und führt den gemeldeten Zustand für die Statuszeile.
  `jumpedTo` merkt sich die Karte des letzten „Hierhin springen“; ein
  `movestart` der eigenen Karte oder eine `moved`-Nachricht der Spieleransicht
  löscht es. Die Spieleransicht meldet `moved` nur bei echten Eingaben (Ziehen,
  Mausrad, Doppelklick, Tasten), nicht beim Einpassen nach einem Sprung.
- Ob „Alles zeigen“ und „Alles verdecken“ erscheinen, entscheidet
  `playerVisibilitySummary` (`domain/presentation.ts`).
- Die Spieleransicht liest Karte, Ebenen und Objekte selbst aus IndexedDB
  (`useLiveQuery`). Schalter „für Spieler“ und Gruppenposition erscheinen daher
  ohne eigene Nachricht. Den Ausschnitt setzt sie nur bei `show` neu
  (`nonce`), dazwischen bleibt Schwenken und Zoomen frei.
- `isVisibleToPlayers`: Ebene **und** Objekt `playerVisible`, unabhängig
  von den Augen. `createObjectLayer` (`map/objectLayer.ts`) baut Marker und
  Regionen für beide Ansichten; die Spieleransicht ist nicht klickbar und zeigt
  nur dauerhafte Labels, die Ansicht des Spielleiters zeichnet Verborgenes blass.
- Schreibfunktionen in `data/presentation.ts` wirken sofort (Ausnahme von
  ADR 0006) und zählen als Änderung. `saveObject` übernimmt `playerVisible`
  wie das Auge nicht aus dem Bearbeitungsstand.

## Kartenseite (`MapPage`)

`MapPage` koordiniert alles auf einer Karte. Die Route rendert sie mit
`key={mapId}`, sodass ein Kartenwechsel (z. B. über eine verlinkte Karte) eine
frische Instanz erzeugt.

### Zustand

| Zustand | Wo | Bedeutung |
|---|---|---|
| ausgewähltes Objekt | URL-Parameter `?obj=<id>` | Treffer der globalen Suche öffnen direkt das richtige Objekt |
| `draft` | React-State | frisch gezeichnete Geometrie, die auf Name und Ebenen im `CreateObjectDialog` wartet |
| `editing` | React-State | vollständige, ungespeicherte Kopie des bearbeiteten Objekts ([ADR 0006](adr/0006-bearbeiten-modus-speichern-abbrechen.md)) |
| `neighborEdits` | React-State | ungespeicherte Umrisse von Nachbar-Regionen, die beim Bearbeiten mitgezogen wurden (gemeinsame Grenzen); gehören zur Bearbeitung |
| `focus` | React-State `{ id, nonce }` | Auftrag an den `FocusController`, zu einem Objekt zu fliegen; `nonce` erlaubt wiederholtes Fokussieren |

### Aufbau und Leisten

([Issue #11](https://github.com/justarick/interactive-maps/issues/11)) Die Karte (`.map-main`) füllt die ganze Seite. `SidePanel`
legt Seitenleiste und Objekt-Panel darüber: festgeheftet oder als Streifen,
der beim Hovern verzögert aufklappt. Der Inhalt bleibt eingehängt (`hidden`),
damit z. B. eingeklappte Ebenen erhalten bleiben. Ob eine Leiste eingeklappt
ist, speichert `useStoredFlag` in localStorage, nicht in IndexedDB.

`MapPage` berechnet daraus `insets` (Breite festgehefteter Leisten, Hover zählt
nicht). Sie gehen als CSS-Variablen `--inset-left` / `--inset-right` an die
Werkzeugleisten (`.toolbar-slot`, mittig im freien Bereich) und als
Leaflet-`padding` an `MapCanvas` (Einpassen) und `FocusController`.

Stapelung: `.map-canvas` hat `z-index: 0`, damit die Leaflet-Ebenen unter
Leisten und Dialogen bleiben. `ConfirmDialog` rendert per Portal in
`document.body`, weil er auch aus Leisten mit eigenem Stapelkontext kommt.

### Leaflet einbinden

`MapCanvas` erzeugt die Leaflet-Instanz einmalig und reicht sie per
Render-Prop an Kind-Komponenten weiter (`ObjectsOverlay`, `FocusController`,
`DrawToolbar`, `PresentationToolbar`, `PartyMarker`). Diese arbeiten imperativ in `useEffect` mit der Instanz.
Zu beachten:

- **Kartenbild:** ungedreht als `L.imageOverlay`, gedreht als `L.svgOverlay`
  mit dem Originalbild als `<image>` und einer SVG-Transformation, damit
  kein Bild neu berechnet wird. Es liegt per `bringToBack` unter den Regionen
  (gleiches Pane). Ändert sich nur die Drehung, hält `MapCanvas` je nach
  `keepOnRotate` die Bildstelle in der Mitte samt Zoom (Spielleiter) oder passt
  den bisher sichtbaren Ausschnitt neu ein (Spieleransicht).
- **Effekt-Reihenfolge:** Effekte von Kind-Komponenten laufen *vor* denen der
  Eltern. Deshalb setzt `MapCanvas` den Bildausschnitt sofort beim Erzeugen der
  Karte. Danach passt es den Ausschnitt nur noch neu ein, wenn sich die
  Bildmaße ändern, sonst würde ein laufender Fokus überschrieben.
- **Containergröße:** Ein `ResizeObserver` ruft `invalidateSize()` auf, wenn
  sich die Fenstergröße ändert. Die Leisten ändern die Kartengröße nicht.
- **Geoman im Opt-in-Modus:** `L.PM.setOptIn(true)` aktiviert Geoman nur, wo
  `pmIgnore: false` gesetzt ist. Das gilt **auch für die Karte selbst**, ohne
  diese Einstellung ist `map.pm` `undefined`.

### Objekte darstellen

`ObjectsOverlay` baut bei jeder Datenänderung eine `L.LayerGroup` mit allen
sichtbaren Objekten neu auf: zuerst Regionen, dann Marker, damit Marker oben
liegen. Bei der zu erwartenden Datenmenge ist das unproblematisch und hält
den Code einfach. Das Objekt in Bearbeitung wird ausgenommen und von
`EditableObject` separat gerendert. Dessen Layer entsteht nur einmal pro
Bearbeitung, damit ein Ziehvorgang nicht durch Neuaufbau abbricht. Farbe und
Symbol werden auf den bestehenden Layer angewendet.

Sichtbarkeit: `isObjectVisible` in `domain/layers.ts` (eigenes Auge an **und**
Ebene sichtbar).

### Gemeinsame Grenzen

([Issue #12](https://github.com/justarick/interactive-maps/issues/12), [ADR 0019](adr/0019-gemeinsame-ecken-ueber-gleiche-koordinaten.md))
Gemeinsame Ecken sind gleiche Koordinaten; die Regeln stehen als reine
Funktionen in `domain/sharedBorders.ts` (`applyRingEdit`, `linkNewRing`).

- **Einrast-Ziele:** Geoman läuft im Opt-in-Modus, deshalb sind nur Layer mit
  `snapIgnore: false` Ziele. `ObjectsOverlay` setzt das für sichtbare Polygone
  der Einrast-Ebene (`snapLayerId`: Ebene des bearbeiteten Objekts, sonst die
  aktive Ebene) und merkt sich diese Layer (`snapTargets`).
- **Bearbeiten:** `EditableObject` hält eigenen Umriss und Nachbarn in Refs,
  weil Geoman mehrere Ereignisse schickt, bevor React neu rendert. Bei
  `pm:markerdragstart` werden die Nachbarn mit dieser Ecke bestimmt und als
  Einrast-Ziele ausgenommen (sonst bliebe die Ecke an sich selbst hängen); bei
  `pm:markerdrag` wandern ihre Layer live mit; `pm:edit` rechnet mit
  `applyRingEdit` das Ergebnis aus und meldet `{ shape, neighbors }`.
  `MapPage` sammelt die Nachbarn in `neighborEdits`, zeigt sie über die
  Objektliste an und speichert sie mit `saveObject(obj, neighbors)` in einer
  Transaktion. Ein Nachbar mit weniger als drei Ecken (`isDegenerate`)
  verschwindet aus der Anzeige und wird dabei gelöscht. Abbrechen leert `neighborEdits`.
- Gemeinsame Ecken bekommen die Klasse `shared-vertex`; dafür liest die App
  Geomans Eckpunkte (`pm._markers`, nicht öffentlich).
- Der Schalter „Einrasten“ ist ein `useStoredFlag` („snapping“). Im
  Bearbeiten-Modus baut ein Umschalten Geomans Eckpunkte neu auf; beim Zeichnen
  setzt `DrawToolbar` nur die Option, Geoman liest sie bei jeder Bewegung.
- **Anlegen:** `linkNewRing` verbindet ein gezeichnetes Polygon mit den
  sichtbaren Polygonen der gewählten Ebene; `createObject` schreibt die
  Nachbarn mit.

### Ungespeicherte Änderungen

Ist `editing` ungleich dem gespeicherten Objekt (das Auge zählt nicht), gilt
die Bearbeitung als *dirty*. Dann

- fragt „Abbrechen“ nach,
- blockiert `useBlocker` Navigation innerhalb der App (deshalb nutzt die App
  den Data-Router `createHashRouter` statt `<HashRouter>`),
- warnt `beforeunload` beim Schließen des Tabs.

## Kurzbeschreibung

Jedes Objekt hat ein Feld `description` mit Klartext
([ADR 0015](adr/0015-kurzbeschreibung-statt-notizen.md)). Das Objekt-Panel
zeigt es mit `white-space: pre-wrap` an und bearbeitet es in einem
`<textarea>`. Links zwischen Objekten gibt es nicht mehr. Die Migration auf
Schema 3 ersetzt alte Notiz-Links durch ihren Namen
(`domain/legacyNotes.ts`).

## Suche

`domain/search.ts` durchsucht nur Objektnamen, keine Kurzbeschreibungen. Alle
Suchbegriffe müssen vorkommen; exakte Treffer und Treffer am Namensanfang
stehen vorn. Die Übersicht
durchsucht zusätzlich Kartennamen und Welten. `useSearchKeys` liefert die
Tastatursteuerung.

## Export und Import

`data/transfer.ts`, Formatbeschreibung in
[ADR 0007](adr/0007-export-als-zip-mit-markdown.md); seit Format 2 steht die
Kurzbeschreibung in `map.json`, seit Format 3 hat jedes Objekt genau eine
Ebene (`layerId`), seit Format 4 tragen Ebenen und Objekte `playerVisible`
und Karten die optionale `partyPosition`, `.md`-Dateien gibt es nicht mehr
([ADR 0015](adr/0015-kurzbeschreibung-statt-notizen.md)). Rechtecke aus Exporten von 1.0 wandelt `readImport` in
Polygone um (`legacyShape`, ADR 0019); das Format blieb dabei 4. Seit Format 5
heißt der Objekttyp `"region"` statt `"area"`
([ADR 0021](adr/0021-begriff-region.md)), seit Format 6 haben Karten eine
`rotation` ([ADR 0022](adr/0022-karten-drehen.md)); ältere Exporte werden
ungedreht übernommen.

`readImport` liest jedes Format ab `OLDEST_FORMAT_VERSION` (4, das von 1.0)
([ADR 0012](adr/0012-formatstabilitaet-ab-1-0.md)). `upgradeMapFile` bringt
jede `map.json` vor der Prüfung auf das aktuelle Format; jede neue
Formatversion fügt dort ihren Schritt an. Ältere Formate von vor 1.0 und
neuere Formate lehnt `readImport` mit einer Meldung ab.

Ablauf beim Import:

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

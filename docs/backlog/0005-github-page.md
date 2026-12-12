# 0005 – Veröffentlichung als GitHub Page

- **Art:** Epic
- **Status:** Umgesetzt (1.0.0)
- **Zielversion:** 1.0.0

## Problem / Ziel

Die App soll ohne `npm start` über eine feste URL laufen, auf jedem Rechner
nutzbar sein und anderen Spielleitern offenstehen. Veröffentlicht wird erst
mit 1.0.0, wenn die [Vision](../vision.md) erfüllt ist.

Entscheidungen: [ADR 0014](../adr/0014-github-pages-mit-hash-router.md)
(Pages, Hash-Router), [ADR 0016](../adr/0016-feature-branches-mit-pr-pruefung.md)
(Auslöser, Prüfung, Arbeitsweise ab 1.0).

## Verhalten

### Auslieferung

- Adresse: `https://justarick.github.io/interactive-maps/`.
- **Hash-Router** (`createHashRouter`) statt `createBrowserRouter`, damit ein
  Reload auf jeder Seite funktioniert. `useBlocker` bleibt verfügbar.
- Vite-`base` auf `/interactive-maps/` für den Pages-Build.
- Die Spieleransicht öffnet sich unter `#/spieler` (relativ zur App, nicht über
  einen festen Pfad `/spieler`).
- `localhost:4711` bleibt für Entwicklung und für alle, die ohne Internet
  arbeiten wollen (`npm start`, ADR 0002 gilt dort weiter). Das Handbuch nennt
  die Page als Standard.

### Deployment

- Ein **Workflow** in `.github/workflows/` (GitHub Actions) baut und
  veröffentlicht die App.
- **Auslöser:** ein gepushter Tag `v*` (entsteht wie bisher mit `npm version …`
  und `git push --follow-tags`). Zusätzlich von Hand startbar
  (`workflow_dispatch`).
- Vorher laufen Typecheck, Unit- und E2E-Tests (Chromium). Schlägt etwas fehl,
  wird nichts veröffentlicht.
- Die erste Veröffentlichung ist `v1.0.0`.
- Keine Geheimnisse nötig: Das Deployment nutzt das eingebaute Token von
  GitHub Actions.

### Prüfung von Pull Requests (ab 1.0)

- Derselbe Testlauf startet bei jedem Pull Request nach `main` und prüft das
  **Merge-Ergebnis**.
- **Kein `test`-Branch:** Er würde einen Stand prüfen, der so nie auf `main`
  landet (siehe ADR 0016).
- Schutzregel für `main`: Merge nur per Pull Request und nur mit grünen Tests,
  keine Pflichtfreigabe (als Alleinentwickler nicht erfüllbar). Kein direktes
  Pushen auf `main`.

### Einstellungen auf GitHub (macht der Repo-Inhaber)

Als Klickliste in `docs/releases.md`:

1. Repo mit 1.0 **öffentlich** machen (kostenlose Pages und Schutzregeln gibt
   es nur für öffentliche Repos).
2. Settings → Pages → Source: **GitHub Actions**.
3. Settings → Branches: Schutzregel für `main` (Pull Request nötig, Testlauf
   muss grün sein, keine Freigabe nötig).

### Öffentlichkeit

- `LICENSE` mit MIT. Lizenzen mitgelieferter Teile prüfen (Lucide: ISC).
- **README nur auf Deutsch**, passend zur App: was die App ist, was sie nicht
  ist (Nicht-Ziele aus der Vision), Daten nur im Browser, Export als Sicherung,
  Mehrgeräte-Betrieb per Export/Import.
- **Keine Screenshots** in 1.0 (kein frei zeigbares Kartenbild, Pflegeaufwand).

### Mehrere Geräte

Die Daten bleiben pro Browser. Mehrere Rechner laufen über Export und Import,
die Exporte liegen z. B. in OneDrive. Damit dabei keine Arbeit verloren geht:

- **Erinnerung beim Arbeiten** nur im **Willkommens-Dialog**:
  - Die wechselnde Zeile nennt den Stand dieses Geräts („Stand auf diesem
    Gerät: Export vom 12.12., 21:40“).
  - Darunter fest: „Arbeitest du auf mehreren Geräten? Importiere zuerst
    deinen neuesten Export.“
  - Keine weiteren Hinweise in der Übersicht und keine zeitbasierte Erinnerung.
- **Warnung beim Import eines älteren Exports:**
  - Ein Export gilt als älter, wenn sein `exportedAt` vor `lastChangeAt` oder
    vor `lastExportAt` dieses Geräts liegt.
  - Die Warnung steht im bestehenden Dialog „Alle Daten ersetzen?“ als rote
    Zeile: „Dieser Export (vom …) ist älter als der Stand auf diesem Gerät
    (vom …). Neuere Arbeit geht verloren.“ Der Knopf heißt dann „Trotzdem
    importieren“.
  - Bei leerer App keine Warnung.

### Umzug der eigenen Daten

Der Origin wechselt von `localhost:4711` zur Page, die IndexedDB dort ist leer.
Einmalig: lokal exportieren, auf der Page importieren. Gehört ins Handbuch.

### Release-Ablauf

`docs/releases.md` beschreibt künftig: Tests, Changelog, `npm version`,
`git push --follow-tags`, Deployment unter „Actions“ prüfen, Page aufrufen.
Außerdem die Arbeitsweise ab 1.0 (ADR 0016). `CLAUDE.md` bekommt die Regel erst
mit 1.0, damit sie bis dahin nicht falsch ist.

## Features

In dieser Reihenfolge:

1. **Vorher, als Nachtrag zu [0008](0008-aufgeraeumte-kartenansicht.md):**
   Restliche Knöpfe der Kartenansicht (Seitenleiste, Kopf des Objekt-Panels,
   Ebenenbaum ✎ / 🗑 / ＋) bekommen Lucide-Symbole, Bezeichnung im Tooltip.
   Knöpfe in Dialogen („Anlegen“, „Abbrechen“, „Löschen“, „Speichern“) bleiben
   Text: Dort bestätigt man bewusst eine Aktion.
2. Mehrere Geräte: Erinnerung im Willkommens-Dialog und Warnung beim Import.
3. Hash-Router, `base`, Pfad der Spieleransicht.
4. Workflow für Tests und Deployment, `docs/releases.md`, ADR 0016.
5. `LICENSE`, README, Handbuch (Page als Standard, Umzug).
6. **Fixture-Export** (ADR 0012): aus Demodaten im Format 4 mit Karte,
   Ebenen, Objekten, Kurzbeschreibung, Schaltern „für Spieler“ und
   Gruppenposition, samt Test, dass er importierbar bleibt. Letzter Schritt
   vor dem Tag `v1.0.0`; danach nie ersetzen oder neu erzeugen.
7. Release `v1.0.0`; `CLAUDE.md` um die Arbeitsweise ab 1.0 ergänzen.

## Offene Fragen

Keine. Geklärt am 2026-12-12 (Fragen Q48–Q59): Erinnerung nur im
Willkommens-Dialog, Warnung im Import-Dialog, Auslöser Tag `v*`, Repo mit 1.0
öffentlich, README nur Deutsch, keine Screenshots, Fixture-Export als letzter
Schritt, Symbole der Kartenansicht vorher, `localhost:4711` bleibt, kein
`test`-Branch, Pull Requests öffnet und mergt der Repo-Inhaber selbst.

## Stand

Umgesetzt und als 1.0.0 veröffentlicht am 2026-12-12.

- [x] 1. Symbole der Kartenansicht
- [x] 2. Mehrere Geräte
- [x] 3. Hash-Router, `base`, Spieleransicht. Abweichung: `base: "./"`
  (relativ) statt `/interactive-maps/`; derselbe Build läuft so lokal und auf
  der Page. Unter einem Unterpfad per Skript geprüft.
- [x] 4. Workflow (`.github/workflows/pages.yml`), `docs/releases.md`
- [x] 5. `LICENSE`, README, Handbuch
- [x] 6. Fixture-Export `e2e/fixtures/export-format-4.zip` mit
  `e2e/fixture-export.spec.ts` (Manifest nennt App-Version 0.4.0, weil die
  Version erst beim Release steigt; maßgeblich ist das Format 4)
- [x] 7. Release `v1.0.0` durch den Repo-Inhaber. Nachgetragen: Die Umgebung
  `github-pages` braucht eine Regel für Tags `v*`, sonst scheitert das
  Deployment (jetzt in `docs/releases.md`). `CLAUDE.md` nennt die
  Arbeitsweise ab 1.0.

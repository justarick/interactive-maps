# 0009 – Teststrategie: Vitest für Logik und Daten, Playwright für Abläufe

- **Status:** akzeptiert
- **Datum:** 2026-12-12

## Kontext

Bis Version 0.1.0 wurde nur von Hand und mit Wegwerf-Skripten im Browser
geprüft. Mehrere Fehler (Absturz beim Zeichnen, Absturz beim Kartenwechsel,
zusammengefallener Notiz-Editor, verschluckte Zeichen in der Suche) wären mit
automatisierten Tests früh aufgefallen. Die Daten existieren nur im Browser und
in Exporten; ein Fehler beim Import oder bei einer Schema-Migration bedeutet
echten Datenverlust.

## Entscheidung

Drei Ebenen, nach der Testpyramide:

1. **Unit-Tests** mit [Vitest](https://vitest.dev/) für die reinen Funktionen in
   `src/domain/`. Die Testdatei liegt neben dem Code (`links.ts` →
   `links.test.ts`).
2. **Integrationstests** mit Vitest und
   [fake-indexeddb](https://github.com/dumbmatter/fakeIndexedDB) für
   `src/data/`: echte Dexie-Datenbank in Node, vor jedem Test geleert. Was nur
   im Browser existiert (`createImageBitmap`), wird per `vi.mock` ersetzt.
3. **End-to-End-Tests** mit [Playwright](https://playwright.dev/) in `e2e/`
   für die wichtigen Abläufe im echten Browser (Chromium), inklusive echter
   Downloads und Datei-Uploads.

Dazu kommt ein **Kompatibilitätstest**: `e2e/fixtures/export-v1.zip` ist ein
mit Version 0.1.0 erzeugter Export, der dauerhaft im Repository bleibt und sich
immer importieren lassen muss.

E2E-Tests laufen auf **Port 4712**, nicht auf 4711
([ADR 0002](0002-fester-port-4711.md)). So blockiert eine laufende App die Tests
nicht. Die Nutzerdaten sind ohnehin geschützt, weil jeder Test einen frischen
Browserkontext mit eigener, leerer IndexedDB bekommt.

E2E-Tests sprechen Elemente über Rolle und Beschriftung an
(`getByRole("button", { name: "Speichern" })`), nicht über CSS-Klassen. Dafür
haben Symbol-Buttons und Dialoge `aria-label`s bekommen.

## Folgen

- `npm test` (Watch-Modus) und `npm run test:e2e` gehören zum Prüfen jeder
  Änderung (siehe [testing.md](../testing.md)).
- Neue Fachlogik in `domain/` bekommt Unit-Tests; neue Schreibfunktionen in
  `data/` Integrationstests; neue sichtbare Abläufe einen E2E-Test.
- Fehler werden zuerst mit einem Test nachgestellt, der sie zeigt, dann
  behoben.
- Leaflet und CodeMirror werden nur per E2E getestet; Komponententests in
  einer simulierten DOM-Umgebung lohnen sich dafür nicht.
- Screenshot-Vergleiche gibt es bewusst nicht: Sie schlagen bei jeder
  gewollten Designänderung an.

## Verworfene Alternativen

- **Nur E2E-Tests:** langsam, und Fehler in der Logik sind schwer einzugrenzen.
- **jsdom + React Testing Library für die Kartenseite:** Leaflet, Geoman und
  CodeMirror brauchen Layout und echte Ereignisse, die jsdom nicht liefert.
- **Puppeteer** (wie in den Wegwerf-Skripten): Playwright bringt Test-Runner,
  automatisches Warten, Traces und rollenbasierte Locators mit.

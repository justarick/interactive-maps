# Tests

Teststrategie und Begründung: [ADR 0009](adr/0009-teststrategie.md).

## Befehle

| Befehl | Zweck |
|---|---|
| `npm test` | Unit- und Integrationstests im Watch-Modus (beim Entwickeln offen lassen) |
| `npm run test:run` | dieselben Tests einmal ausführen |
| `npm run test:e2e` | Browser-Tests mit Playwright; startet selbst einen Dev-Server auf Port 4712 |
| `npx playwright test links` | nur Dateien, deren Name `links` enthält |
| `npx playwright test --ui` | Browser-Tests interaktiv, mit Zeitreise durch jeden Schritt |
| `npx playwright show-report` | Bericht des letzten Laufs, bei Fehlern mit Trace |

Einmalig nach dem Klonen: `npx playwright install chromium`.

Vor jedem Commit: `npm run typecheck`, `npm run test:run`, `npm run test:e2e`.

## Wo liegt was?

| Ort | Art | Umgebung |
|---|---|---|
| `src/domain/*.test.ts` | Unit-Tests der reinen Funktionen | Node |
| `src/data/*.test.ts` | Integrationstests gegen eine echte Dexie-Datenbank | Node + fake-indexeddb |
| `src/test/` | `setup.ts` (leert die Datenbank vor jedem Test), `fixtures.ts` (Testdaten-Bausteine `makeMarker`, `seedMap` …) | |
| `e2e/*.spec.ts` | Abläufe im Browser, je Bereich eine Datei | Playwright, Chromium |
| `e2e/test.ts` | gemeinsame Ausgangslage: `test` und `expect` für alle Specs; der Tab gilt als begrüßt, `test.use({ greeted: false })` zeigt den Willkommens-Dialog | |
| `e2e/helpers.ts` | wiederkehrende Schritte: `createMap`, `addMarker`, `editObject`, `typeNote`, `readStore` … | |
| `e2e/fixtures/` | Testbilder und `export-v1.zip` | |

## Regeln

- **Verhalten prüfen, nicht die Umsetzung:** was der Nutzer sieht oder was in der
  Datenbank steht (`readStore` in E2E-Tests).
- **Elemente über Rolle und Beschriftung finden:** `getByRole`, `getByLabel`.
  Fehlt einem Symbol-Button eine Beschriftung, bekommt er ein `aria-label`;
  das hilft auch Screenreadern. CSS-Klassen nur, wo es keine Rolle gibt
  (Leaflet-Elemente, CodeMirror).
- **Auf Zustände warten, nicht auf Zeit:** `expect(...).toBeVisible()` statt
  `waitForTimeout`. Einzige Ausnahme: der `interactionDelay` der
  CodeMirror-Autovervollständigung, gekapselt in `typeNote`.
- **Jeder Test ist unabhängig:** Vitest leert die Datenbank vor jedem Test,
  Playwright gibt jedem Test einen eigenen Browserkontext.
- **Fehler zuerst nachstellen:** erst ein Test, der rot wird, dann die
  Korrektur. Regressionstests tragen den Fehler im Namen
  (`… (Regression: …)`).
- **Testnamen als deutsche Sätze**, die das erwartete Verhalten beschreiben.

## Wenn sich das Datenformat ändert

- **Neues Schema (`db.version(n)`):** Integrationstest, der eine Datenbank im
  alten Schema anlegt, die App-Datenbank öffnet und das migrierte Ergebnis prüft.
- **Neues Export-Format (`FORMAT_VERSION`):** `export-v1.zip` bleibt, ein
  `export-v2.zip` kommt dazu. Beide müssen sich importieren lassen.
  Einen neuen Beispiel-Export erzeugt man am besten mit der echten App
  (vorübergehender Playwright-Test, der Karten anlegt und „Daten exportieren“
  speichert).

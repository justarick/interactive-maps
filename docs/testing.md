# Tests

Teststrategie und Begründung: [ADR 0009](adr/0009-teststrategie.md).

## Befehle

| Befehl | Zweck |
|---|---|
| `npm test` | Unit- und Integrationstests im Watch-Modus (beim Entwickeln offen lassen) |
| `npm run test:run` | dieselben Tests einmal ausführen |
| `npm run test:e2e` | Browser-Tests mit Playwright; startet selbst einen Dev-Server auf Port 4712 |
| `npx playwright test search` | nur Dateien, deren Name `search` enthält |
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
| `e2e/helpers.ts` | wiederkehrende Schritte: `createMap`, `addMarker`, `editObject`, `fillDescription`, `readStore` … | |
| `e2e/fixtures/` | Testbilder | |

## Regeln

- **Verhalten prüfen, nicht die Umsetzung:** was der Nutzer sieht oder was in der
  Datenbank steht (`readStore` in E2E-Tests).
- **Elemente über Rolle und Beschriftung finden:** `getByRole`, `getByLabel`.
  Fehlt einem Symbol-Button eine Beschriftung, bekommt er ein `aria-label`;
  das hilft auch Screenreadern. CSS-Klassen nur, wo es keine Rolle gibt
  (Leaflet-Elemente).
- **Auf Zustände warten, nicht auf Zeit:** `expect(...).toBeVisible()` statt
  `waitForTimeout`.
- **Jeder Test ist unabhängig:** Vitest leert die Datenbank vor jedem Test,
  Playwright gibt jedem Test einen eigenen Browserkontext.
- **Fehler zuerst nachstellen:** erst ein Test, der rot wird, dann die
  Korrektur. Regressionstests tragen den Fehler im Namen
  (`… (Regression: …)`).
- **Testnamen als deutsche Sätze**, die das erwartete Verhalten beschreiben.

## Wenn sich das Datenformat ändert

- **Neues Schema (`db.version(n)`):** Integrationstest, der eine Datenbank im
  alten Schema anlegt, die App-Datenbank öffnet und das migrierte Ergebnis prüft.
- **Neues Export-Format (`FORMAT_VERSION`):** Ältere 1.x-Formate werden beim
  Import umgewandelt (`upgradeMapFile`), Formate von vor 1.0 abgelehnt
  ([ADR 0012](adr/0012-formatstabilitaet-ab-1-0.md)). Ein Integrationstest in
  `src/data/transfer.test.ts` baut einen Export im alten Format nach und prüft
  die Umwandlung; ein weiterer prüft die Meldung bei zu alten Formaten. E2E-Tests erzeugen ihre Exporte selbst mit
  „Daten exportieren“. Der dauerhafte Beispiel-Export im Format von 1.0 ist
  `e2e/fixtures/export-format-4.zip`; `e2e/fixture-export.spec.ts` prüft, dass er
  sich vollständig importieren lässt. Er wurde einmalig mit der echten App
  erzeugt (vorübergehender Playwright-Test). **Nie ersetzen oder neu
  erzeugen.** Ändert sich das Format, muss die App ihn weiter lesen können.

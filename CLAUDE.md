# Interactive Maps

Lokale Browser-App (kein Server) für Pen-&-Paper-Karten. Alle Daten liegen in IndexedDB.

## Dokumentation

- `docs/vision.md`: Kernsatz, Bloat-Filter und Nicht-Ziele. Jede neue Idee und jedes Feature daran prüfen; Nicht-Ziele nicht vorschlagen.
- `docs/SPEC.md`: vor jeder Änderung an Verhalten oder Oberfläche lesen. Fachliche Abweichungen dort nachtragen.
- `docs/architecture.md`: vor Änderungen am Datenfluss, an `MapPage` oder an Leaflet-Komponenten lesen.
- `docs/adr/`: vor dem Umstoßen einer bestehenden Entscheidung lesen. Für neue Entscheidungen einen neuen ADR mit der nächsten Nummer anlegen und in `docs/adr/README.md` eintragen.
- `docs/benutzerhandbuch.md`: bei jeder sichtbaren Änderung mitpflegen.
- `CHANGELOG.md`: jede nennenswerte Änderung unter `[Unreleased]` eintragen.
- `docs/testing.md`: vor dem Schreiben von Tests lesen.
- `docs/releases.md`: vor einem Release oder einer Änderung an Schema- oder Formatversion lesen.
- `docs/backlog/`: neue Ideen, Features und Epics dort festhalten. Vor der Umsetzung eines Eintrags ihn lesen; Status und Abschnitt „Stand“ bei jeder Unterbrechung aktualisieren.

## Konventionen

- Oberfläche, Fehlermeldungen, Doku und Commit-Nachrichten auf Deutsch. Code-Bezeichner auf Englisch.
- Fachlogik als reine Funktionen in `src/domain/`, Schreibzugriffe auf die Datenbank in `src/data/`.
- Jedes Bearbeiten startet über einen expliziten „Bearbeiten“-Button (ADR 0006).
- Jede Schreibfunktion in `src/data/` ruft danach `recordChange(kind)` auf, sonst stimmt der Exportstatus nicht (ADR 0010).
- E2E-Specs importieren `test` und `expect` aus `e2e/test.ts`, nicht aus `@playwright/test`.

## Fallstricke

- Port 4711 bleibt fest. IndexedDB hängt am Origin, ein anderer Port zeigt eine leere App (ADR 0002).
- Positionen sind normiert (0–1, oben links). Leaflet-Koordinaten nur über `src/map/coords.ts` umrechnen (ADR 0003).
- Geoman läuft im Opt-in-Modus: Jeder Layer, der mit Geoman arbeiten soll, auch die Karte selbst, braucht `pmIgnore: false`.
- Kind-Effekte laufen vor Eltern-Effekten. Was die Karten-Kinder brauchen (z. B. einen Bildausschnitt), setzt `MapCanvas` direkt beim Erzeugen der Karte.
- Ein Schema-Wechsel braucht `db.version(n)` mit Migration und eine Prüfung von `FORMAT_VERSION` in `src/data/transfer.ts`.
- Formularfelder im Objekt-Panel nicht schrumpfen lassen (`flex-shrink: 0`), sonst fällt der Notiz-Editor auf 0 px Höhe zusammen.

## Prüfen

Nach jeder Änderung `npm run typecheck`, `npm run test:run` und `npm run test:e2e` ausführen; alle müssen grün sein.

- Fehler zuerst mit einem Test nachstellen, der rot wird, dann beheben.
- Neue Logik in `src/domain/` bekommt Unit-Tests, neue Schreibfunktionen in `src/data/` Integrationstests, neue sichtbare Abläufe einen E2E-Test in `e2e/`.
- Neue Symbol-Buttons und Dialoge bekommen ein `aria-label`: Die E2E-Tests finden Elemente über Rolle und Beschriftung.
- Vor 1.0 bleiben alte Exporte nicht importierbar (ADR 0012): Bei einem Formatwechsel `FORMAT_VERSION` erhöhen, alte Formate mit klarer Meldung ablehnen, `e2e/fixtures/export-v1.zip` samt Tests entfernen. Ab 1.0 den dann angelegten Fixture-Export nie ersetzen oder neu erzeugen: Er stellt sicher, dass alte Exporte importierbar bleiben.

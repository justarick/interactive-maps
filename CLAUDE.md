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
- Backlog in den GitHub Issues (ADR 0018): Ideen im Gespräch durchdenken (Grilling), Ergebnis nach Freigabe als Issue `backlog` anlegen; geparkte Einfälle als `idea`, Fehler als `bug`. Verworfenes schließen als „not planned“. Branch erst zur Umsetzung; der PR schließt das Issue mit `Closes #n`. Bei einer Unterbrechung den Stand als Kommentar ins Issue schreiben. In Markdown-Dateien Issues mit vollem Link verlinken, `#n` verlinkt dort nicht.

## Konventionen

- Oberfläche, Fehlermeldungen, Doku und Commit-Nachrichten auf Deutsch. Code-Bezeichner auf Englisch.
- Fachlogik als reine Funktionen in `src/domain/`, Schreibzugriffe auf die Datenbank in `src/data/`.
- Jedes Bearbeiten startet über einen expliziten „Bearbeiten“-Button (ADR 0006).
- Jede Schreibfunktion in `src/data/` ruft danach `recordChange(kind)` auf, sonst stimmt der Exportstatus nicht (ADR 0010).
- E2E-Specs importieren `test` und `expect` aus `e2e/test.ts`, nicht aus `@playwright/test`.

## Arbeitsweise (seit 1.0, ADR 0016, 0017 und 0020)

- Nie direkt auf `main` arbeiten: Vor der ersten Änderung einen Branch `feature/<kurzname>` von einem aktuellen `main` anlegen.
- Den Ablauf erledige ich selbst und bitte nur um Freigabe, nicht der Nutzer klickt. Freigabe einzeln vor: Commit, Push samt Pull Request (`gh pr create`), Merge.
- Merge nur mit grünem Job „Tests“: `gh pr checks --watch`, dann `gh pr merge --squash --delete-branch`, danach `git switch main && git pull --prune` und den lokalen Branch löschen. Nie `main` pushen, nie Prüfungen umgehen (`--admin`).
- Releases führe ich durch (ADR 0020), aber nur auf Wunsch des Nutzers, der auch die Stufe bestimmt; Ablauf in `docs/releases.md`. Version und Changelog per Pull Request, danach den Tag `vx.y.z` auf `main` setzen und nur ihn pushen (eigene Freigabe), Workflow abwarten und die ausgelieferte Version prüfen.
- Die App läuft öffentlich unter https://justarick.github.io/interactive-maps/. Der Workflow `.github/workflows/pages.yml` prüft jeden Pull Request (Job „Tests“) und veröffentlicht bei einem Tag `v*`.

## Fallstricke

- Port 4711 bleibt fest. IndexedDB hängt am Origin, ein anderer Port zeigt eine leere App (ADR 0002).
- Positionen sind normiert (0–1, oben links). Leaflet-Koordinaten nur über `src/map/coords.ts` umrechnen (ADR 0003).
- Geoman läuft im Opt-in-Modus: Jeder Layer, der mit Geoman arbeiten soll, auch die Karte selbst, braucht `pmIgnore: false`.
- Kind-Effekte laufen vor Eltern-Effekten. Was die Karten-Kinder brauchen (z. B. einen Bildausschnitt), setzt `MapCanvas` direkt beim Erzeugen der Karte.
- Ein Schema-Wechsel braucht `db.version(n)` mit Migration und eine Prüfung von `FORMAT_VERSION` in `src/data/transfer.ts`.
- Formularfelder im Objekt-Panel nicht schrumpfen lassen (`flex-shrink: 0`), sonst fällt das Feld der Kurzbeschreibung auf 0 px Höhe zusammen.

## Prüfen

Nach jeder Änderung `npm run typecheck`, `npm run test:run` und `npm run test:e2e` ausführen; alle müssen grün sein.

- Fehler zuerst mit einem Test nachstellen, der rot wird, dann beheben.
- Neue Logik in `src/domain/` bekommt Unit-Tests, neue Schreibfunktionen in `src/data/` Integrationstests, neue sichtbare Abläufe einen E2E-Test in `e2e/`.
- Neue Symbol-Buttons und Dialoge bekommen ein `aria-label`: Die E2E-Tests finden Elemente über Rolle und Beschriftung.
- Exporte jeder 1.x-Version bleiben importierbar (ADR 0012): Bei einem Formatwechsel `FORMAT_VERSION` erhöhen und ältere 1.x-Formate beim Import umwandeln, nicht ablehnen. Den Fixture-Export `e2e/fixtures/export-format-4.zip` (Format von 1.0) nie ersetzen oder neu erzeugen: Er stellt sicher, dass alte Exporte importierbar bleiben.

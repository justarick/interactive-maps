# Interactive Maps

Lokale Browser-App (kein Server) für Pen-&-Paper-Karten. Alle Daten liegen in IndexedDB.

## Dokumentation

- `docs/SPEC.md`: vor jeder Änderung an Verhalten oder Oberfläche lesen. Fachliche Abweichungen dort nachtragen.
- `docs/architecture.md`: vor Änderungen am Datenfluss, an `MapPage` oder an Leaflet-Komponenten lesen.
- `docs/adr/`: vor dem Umstoßen einer bestehenden Entscheidung lesen. Für neue Entscheidungen einen neuen ADR mit der nächsten Nummer anlegen und in `docs/adr/README.md` eintragen.
- `docs/benutzerhandbuch.md`: bei jeder sichtbaren Änderung mitpflegen.
- `CHANGELOG.md`: jede nennenswerte Änderung unter `[Unreleased]` eintragen.

## Konventionen

- Oberfläche, Fehlermeldungen, Doku und Commit-Nachrichten auf Deutsch. Code-Bezeichner auf Englisch.
- Fachlogik als reine Funktionen in `src/domain/`, Schreibzugriffe auf die Datenbank in `src/data/`.
- Jedes Bearbeiten startet über einen expliziten „Bearbeiten“-Button (ADR 0006).

## Fallstricke

- Port 4711 bleibt fest. IndexedDB hängt am Origin, ein anderer Port zeigt eine leere App (ADR 0002).
- Positionen sind normiert (0–1, oben links). Leaflet-Koordinaten nur über `src/map/coords.ts` umrechnen (ADR 0003).
- Geoman läuft im Opt-in-Modus: Jeder Layer, der mit Geoman arbeiten soll, auch die Karte selbst, braucht `pmIgnore: false`.
- Kind-Effekte laufen vor Eltern-Effekten. Was die Karten-Kinder brauchen (z. B. einen Bildausschnitt), setzt `MapCanvas` direkt beim Erzeugen der Karte.
- Ein Schema-Wechsel braucht `db.version(n)` mit Migration und eine Prüfung von `FORMAT_VERSION` in `src/data/transfer.ts`.
- Formularfelder im Objekt-Panel nicht schrumpfen lassen (`flex-shrink: 0`), sonst fällt der Notiz-Editor auf 0 px Höhe zusammen.

## Prüfen

Automatisierte Tests gibt es nicht. Nach jeder Änderung `npm run build` (inklusive Typprüfung) ausführen und das betroffene Verhalten im Browser unter `http://localhost:4711` durchspielen.

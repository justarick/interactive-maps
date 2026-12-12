# 0014 – Auslieferung über GitHub Pages mit Hash-Router

- **Status:** akzeptiert (umgesetzt mit [Issue #8](https://github.com/justarick/interactive-maps/issues/8))
- **Datum:** 2026-12-12
- **Ergänzt:** [ADR 0002](0002-fester-port-4711.md) (Port 4711 bleibt für die Entwicklung)

## Kontext

Die App soll ohne `npm start` auf jedem Rechner laufen und für andere
Spielleiter offenstehen. GitHub Pages liefert nur statische Dateien aus und
kennt keinen Fallback für Single-Page-Apps: Ein Reload auf `/maps/…` liefert
404.

## Entscheidung

- Mit 1.0.0 wird die App unter
  `https://justarick.github.io/interactive-maps/` veröffentlicht, per GitHub
  Actions bei einem Release.
- Routing über `createHashRouter` (`…/#/maps/…`). Ein Data-Router bleibt es,
  `useBlocker` funktioniert weiter.
- Lizenz: MIT.
- Mehrere Geräte laufen über Export und Import. Die App warnt beim Import eines
  Exports, der älter ist als der eigene Stand, und erinnert daran, vor dem
  Arbeiten den neuesten Export zu importieren.

## Folgen

- Die Page ist ein eigener Origin mit eigener IndexedDB. Daten von
  `localhost:4711` ziehen einmalig per Export und Import um.
- URLs enthalten ein `#`. Für eine lokale Spielleiter-App ohne Bedeutung.
- Verworfen: Browser-Router mit `404.html`-Umleitung (Hack mit eigenen
  Fallstricken) und echte Synchronisation (bräuchte einen Server, siehe
  [Vision](../vision.md)).

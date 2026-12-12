# 0005 – Veröffentlichung als GitHub Page

- **Art:** Epic
- **Status:** Geplant
- **Zielversion:** 1.0.0

## Problem / Ziel

Die App soll ohne `npm start` über eine feste URL laufen, auf jedem Rechner
nutzbar sein und anderen Spielleitern offenstehen. Veröffentlicht wird erst
mit 1.0.0, wenn die [Vision](../vision.md) erfüllt ist.

Entscheidung: [ADR 0014](../adr/0014-github-pages-mit-hash-router.md).

## Verhalten

### Auslieferung

- Adresse: `https://justarick.github.io/interactive-maps/`.
- **Hash-Router** (`createHashRouter`) statt `createBrowserRouter`, damit ein
  Reload auf jeder Seite funktioniert. `useBlocker` bleibt verfügbar.
- Vite-`base` auf `/interactive-maps/` für den Pages-Build.
- Deployment per GitHub Actions bei einem Release (Tag). Vorher laufen
  Typecheck, Unit- und E2E-Tests.
- `localhost:4711` bleibt die Adresse für die Entwicklung (ADR 0002 gilt dort
  weiter).

### Öffentlichkeit

- `LICENSE` mit MIT. Lizenzen mitgelieferter Teile prüfen (Lucide: ISC).
- README für Fremde: was die App ist, was sie nicht ist (Nicht-Ziele aus der
  Vision), Daten nur im Browser, Export als Sicherung.
- Screenshots in README und Handbuch zeigen nur Demodaten.

### Mehrere Geräte

Die Daten bleiben pro Browser. Mehrere Rechner laufen über Export und Import,
die Exporte liegen z. B. in OneDrive. Damit dabei keine Arbeit verloren geht,
hilft die App:

- **Beim Import** warnt sie, wenn der Export **älter** ist als der eigene Stand
  (letzte Änderung auf diesem Gerät).
- **Beim Arbeiten** erinnert sie daran, zuerst den neuesten Export zu
  importieren, bevor auf diesem Gerät weitergearbeitet wird.

### Umzug der eigenen Daten

Der Origin wechselt von `localhost:4711` zur Page, die IndexedDB dort ist leer.
Einmalig: lokal exportieren, auf der Page importieren. Gehört ins Handbuch.

## Offene Fragen

- Genaue Regel der Erinnerung beim Arbeiten (z. B. im Willkommens-Dialog:
  „Auf diesem Gerät zuletzt importiert am …“)?
- Release-Ablauf in `docs/releases.md` ergänzen (Deployment, Tag).

## Stand

Geplant am 2026-12-12. Letzter Schritt vor 1.0.

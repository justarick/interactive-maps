# 0002 – Fester Port 4711 für Entwicklung und Betrieb

- **Status:** akzeptiert
- **Datum:** 2026-12-12

## Kontext

IndexedDB ist an den Origin gebunden ([ADR 0001](0001-browser-app-mit-indexeddb.md)).
Liefe die App mal auf `localhost:5173`, mal auf einem anderen Port oder
per `file://`, sähe der Nutzer jeweils eine andere, meist leere Datenbank.

## Entscheidung

Dev-Server (`npm run dev`) und Auslieferung des Builds (`npm start` →
`vite preview`) laufen beide fest auf **Port 4711** mit `strictPort: true`
(siehe `vite.config.ts`). Ist der Port belegt, startet Vite nicht, statt
still auf einen anderen Port auszuweichen.

## Folgen

- Entwicklung und Nutzung sehen dieselben Daten.
- Der Port darf nicht geändert werden, sonst sind die vorhandenen Daten unter
  der neuen Adresse nicht sichtbar. Falls ein Wechsel nötig ist: vorher alles
  exportieren, danach importieren.
- `127.0.0.1:4711` ist ein anderer Origin als `localhost:4711`. Die README
  weist darauf hin.

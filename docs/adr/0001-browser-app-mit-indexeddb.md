# 0001 – Reine Browser-App mit IndexedDB statt lokalem Server

- **Status:** akzeptiert
- **Datum:** 2026-12-12

## Kontext

Die App wird von einer Person lokal genutzt. Zur Wahl standen:

1. reine Browser-App, Daten in IndexedDB, mit Export-Funktion
2. kleiner lokaler Node-Server, Daten als Dateien (Bild, `map.json`, `.md`), z. B. in einem OneDrive-Ordner
3. lokaler Server mit SQLite

## Entscheidung

Option 1: Die App läuft vollständig im Browser, alle Daten liegen in
IndexedDB (über Dexie). Gesichert wird über einen Export als ZIP
([ADR 0007](0007-export-als-zip-mit-markdown.md)).

## Folgen

- Kein Server zu betreiben, keine Backend-Logik, sehr wenig Code.
- Die Daten hängen am Browserprofil und am **Origin** (Protokoll, Host,
  Port). Daraus folgt [ADR 0002](0002-fester-port-4711.md).
- Kein automatisches Backup. Der Nutzer muss regelmäßig exportieren. Die App
  fordert `navigator.storage.persist()` an, damit der Browser die Daten nicht
  von sich aus aufräumt.
- Bei leerer Datenbank erklärt die Übersicht mögliche Ursachen und bietet den
  Import an, damit ein falscher Origin nicht wie Datenverlust aussieht.
- Verworfen: Option 2 hätte lesbare Dateien und automatische Sicherung über
  OneDrive gebracht, aber einen Server und Dateizugriff erfordert.

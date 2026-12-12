# 0007 – Export als ZIP mit Notizen als Markdown-Dateien

- **Status:** teilweise ersetzt durch [0010](0010-datensicherung-als-prozess.md) (Export pro Karte und Kollisionsbehandlung entfallen; Format und zweiphasiger Import gelten weiter); teilweise ersetzt durch [0012](0012-formatstabilitaet-ab-1-0.md) (ältere Formate vor 1.0) und [0015](0015-kurzbeschreibung-statt-notizen.md) (Notizen als `.md`-Dateien)
- **Datum:** 2026-12-12

## Kontext

Da die Daten nur im Browser liegen ([ADR 0001](0001-browser-app-mit-indexeddb.md)),
ist der Export das einzige Backup und der Weg auf andere Rechner. Die Inhalte
sollen auch ohne App lesbar bleiben.

## Entscheidung

Export als ZIP, pro Karte oder für alles, erzeugt in `src/data/transfer.ts`:

```
manifest.json                         { format: "interactive-maps", version: 1, exportedAt, maps[] }
maps/<slug>-<id8>/map.json            Karte, Ebenen, Objekte (Notiz nur als Verweis "noteFile")
maps/<slug>-<id8>/image.<ext>         Kartenbild im Original
maps/<slug>-<id8>/notes/<slug>-<id8>.md
```

- Vorschaubilder werden nicht exportiert, sondern beim Import neu erzeugt.
- Import in zwei Phasen: zuerst lesen und prüfen (`readImport`, ohne
  Schreibzugriff), dann speichern (`applyImport`, eine Transaktion).
- Bei ID-Kollision fragt die App pro Karte nach (vorausgewählt ist „Kopie“, weil
  das nichts zerstört):
  - **Überschreiben:** Die vorhandene Karte wird samt Ebenen, Objekten und
    Bildern ersetzt, die IDs bleiben.
  - **Als Kopie:** Alle IDs werden neu vergeben, der Name bekommt „(Kopie)“.
    Verweise **innerhalb des Imports** (Ebenen, Notiz-Links, verlinkte Karte)
    werden auf die neuen IDs umgeschrieben. Verweise auf nicht kopierte Karten
    bleiben beim Original.
- `FORMAT_VERSION` wird erhöht, wenn sich das Format inkompatibel ändert.
  Neuere Exporte lehnt eine ältere App mit einer Meldung ab.

## Folgen

- Notizen sind als normale `.md`-Dateien lesbar und versionierbar.
- Eine einzelne JSON-Datei mit Base64-Bildern wurde verworfen: groß und unlesbar.
- Ändert sich das Datenmodell, muss auch der Import ältere Formatversionen
  verarbeiten können.

# Vision

Festgelegt am 2026-12-12. Dieses Dokument ist der Prüfstein für jede neue Idee.
Es beschreibt, **wofür** die App da ist. Was sie heute kann, steht in
[`SPEC.md`](SPEC.md), was als Nächstes kommt, im [Backlog](https://github.com/justarick/interactive-maps/issues).

## Kernsatz

> Spielweltkarten am Tisch stimmungsvoll auf einem zweiten Bildschirm zeigen.
> Der Spielleiter bereitet sie vor und steuert, was die Spieler sehen. Das
> Wissen über die Welt bleibt in Obsidian.

## Für wen

In erster Linie für mich als Spielleiter meiner eigenen Runden am physischen
Tisch: Laptop vor mir, Fernseher oder Beamer für die Spieler. Andere
Spielleiter dürfen die App nutzen (MIT-Lizenz, „as is“), haben aber keinen
Anspruch auf Support oder Features.

## Bloat-Filter

Ein Feature kommt nur in die App, wenn es

1. **das Zeigen** am Tisch besser macht, oder
2. **das Vorbereiten des Zeigens** erleichtert.

Alles andere gehört nach Obsidian, in ein anderes Werkzeug oder nirgendwohin.
Im Zweifel: weglassen.

## Rolle neben Obsidian

Obsidian ist das Gehirn: Wiki, Regelwerke, Stories, Vorbereitung,
Session-Logs. Die App ist die **Kartenschicht**. Sie hält an Orten nur eine
Kurzbeschreibung für den Spielleiter, keine Artikel, keine Verlinkung.

## Nicht-Ziele

Bewusst ausgeschlossen. Diese Ideen bekommen kein Issue und werden
nicht neu diskutiert, solange sich die Vision nicht ändert.

| Nicht-Ziel | Warum |
|---|---|
| Wiki, Artikel, Verlinkung zwischen Notizen | Macht Obsidian schlechter nach. Siehe [Issue #5](https://github.com/justarick/interactive-maps/issues/5). |
| Obsidian ablösen oder einen Vault einlesen | Obsidian bleibt das Gehirn. Dateizugriff widerspräche [ADR 0001](adr/0001-browser-app-mit-indexeddb.md). |
| Battle Maps mit Raster, Tokens, Initiative | Dafür gibt es Roll20. |
| Fog of War, Aufdecken einzelner Bereiche | Am Tisch nicht gebraucht. Aufdecken geht über die Schalter „für Spieler“ pro Ebene und Objekt. |
| Handouts, Hervorheben von Orten, Stimmungseffekte (Tag/Nacht, Wetter, Pergament) | Am Tisch nicht gebraucht. |
| Server, Konten, Synchronisation, Spieler auf eigenen Geräten | Bis 1.0 ausgeschlossen, danach neu bewerten. Mehrere Geräte laufen über Export und Import. |

## Meilenstein 1.0.0

1.0 heißt: Die Vision ist erfüllt und die App ist als GitHub Page
veröffentlicht. Reihenfolge der Umsetzung:

1. [Notizen werden Kurzbeschreibung](https://github.com/justarick/interactive-maps/issues/7) (Issue #7)
2. [Genau eine Ebene pro Objekt](https://github.com/justarick/interactive-maps/issues/10) (Issue #10)
3. [Präsentation am Tisch](https://github.com/justarick/interactive-maps/issues/6) (Issue #6)
4. [Aufgeräumte Kartenansicht](https://github.com/justarick/interactive-maps/issues/11) (Issue #11)
5. [Veröffentlichung als GitHub Page](https://github.com/justarick/interactive-maps/issues/8) (Issue #8)

Erst aufräumen, dann die Präsentation bauen, dann veröffentlichen. Bis 1.0
gibt es keine Abwärtskompatibilität für Exporte
([ADR 0012](adr/0012-formatstabilitaet-ab-1-0.md)).

# 0015 – Kurzbeschreibung statt Markdown-Notizen mit Links

- **Status:** akzeptiert (umgesetzt mit [Issue #7](https://github.com/justarick/interactive-maps/issues/7), Schema 3, Format 2)
- **Datum:** 2026-12-12
- **Ersetzt:** [ADR 0005](0005-notiz-links-als-id.md); [ADR 0007](0007-export-als-zip-mit-markdown.md) teilweise (Notizen als `.md`-Dateien im Export)

## Kontext

Alles Wissen über die Welt liegt in Obsidian. Die App ist nur die
Kartenschicht ([Vision](../vision.md)). Markdown-Notizen, `[[ID|Name]]`-Links,
Rückverweise und Volltextsuche bauen Obsidian schlechter nach und kosten Code
und Abhängigkeiten (CodeMirror; react-markdown und remark-gfm bleiben für
das Handbuch).

## Entscheidung

- Jedes Objekt hat eine **Kurzbeschreibung** als Klartext, nur für den
  Spielleiter sichtbar.
- Links zwischen Objekten, tote Links, Rückverweise und die Linklisten in den
  Lösch-Dialogen entfallen.
- Die Suche findet nur noch Objektnamen.
- Die verlinkte Karte an Markern bleibt.
- Die Kurzbeschreibung steht im Export in `map.json`. Eigene `.md`-Dateien
  entfallen.

## Folgen

- Deutlich weniger Code, Tests und Abhängigkeiten.
- Die Inhalte im Export sind weiterhin lesbar (JSON), aber nicht mehr als
  Markdown-Dateien.
- Wer Details zu einem Ort braucht, schaut in Obsidian.

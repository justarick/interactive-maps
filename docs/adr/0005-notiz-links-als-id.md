# 0005 – Notiz-Links als `[[ID|Name]]`

- **Status:** ersetzt durch [0015](0015-kurzbeschreibung-statt-notizen.md) (gilt im Code, bis Backlog 0004 umgesetzt ist)
- **Datum:** 2026-12-12

## Kontext

Notizen sollen auf andere Marker und Areas verlinken können, auch auf anderen
Karten. Objektnamen sind nicht eindeutig (doppelte Namen sind erlaubt) und
können sich ändern.

## Entscheidung

- Links werden als `[[<uuid>|<Name>]]` im Markdown gespeichert. **Maßgeblich
  ist die ID.** Der Name ist nur ein Rückfall-Wert.
- Angezeigt wird immer der **aktuelle** Name des Ziels: im Lesemodus als Link,
  im Editor als nicht editierbarer Chip.
- Beim Speichern einer Notiz werden die Rückfall-Namen auf den aktuellen Stand
  gebracht (`refreshLinkNames`).
- Eingefügt werden Links über eine Autovervollständigung nach `[[`, über
  Objekte **aller** Karten.
- Existiert das Ziel nicht mehr, erscheint der Link als toter Link (rot,
  durchgestrichen) mit dem Rückfall-Namen.
- Rückverweise („Erwähnt in“) werden zur Laufzeit aus allen Notizen berechnet,
  nicht gespeichert.

## Folgen

- Umbenennen bricht keine Links.
- Exportierte `.md`-Dateien bleiben dank des Namens lesbar.
- Beim Import als Kopie werden IDs in Links umgeschrieben
  ([ADR 0007](0007-export-als-zip-mit-markdown.md)).
- Verworfen: Links nur über den Namen (`[[Rabenfels]]`), weil Namen doppelt
  vorkommen und sich ändern können. Ebenfalls verworfen: nur die ID
  (`[[uuid]]`), weil das im Export unlesbar ist und tote Links keinen Namen
  mehr zeigen könnten.
- Links auf Karten (statt auf Objekte) gibt es bewusst nicht. Dafür hat ein
  Marker das Feld „verlinkte Karte“.

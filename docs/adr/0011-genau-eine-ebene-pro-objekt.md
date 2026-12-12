# 0011 – Genau eine Ebene pro Objekt, UND-Sichtbarkeit

- **Status:** akzeptiert (umgesetzt mit [Issue #10](https://github.com/justarick/interactive-maps/issues/10), Schema 4, Format 3)
- **Datum:** 2026-12-12
- **Ersetzt:** [ADR 0004](0004-ebenen-mehrfachzugehoerigkeit.md) (Mehrfachzugehörigkeit und ODER-Sichtbarkeit; aktive Ebene, keine Standard-Ebene und mindestens eine Ebene pro Karte gelten weiter)

## Kontext

Die App soll vor allem Karten am Tisch zeigen ([Vision](../vision.md)). Mit
der Spieleransicht bekommen Ebenen und Objekte einen zweiten
Sichtbarkeitsschalter „für Spieler“ ([ADR 0013](0013-spieler-ansicht.md)).
Mehrere Ebenen pro Objekt mit ODER-Regel machen beide Regeln schwer
durchschaubar: Ob ein Geheimnis für Spieler sichtbar ist, hinge von mehreren
Ebenen zugleich ab. Auch Seitenleiste und Lösch-Dialog werden dadurch
kompliziert.

## Entscheidung

- Jeder Marker und jede Area gehört zu **genau einer** Ebene (`layerId`).
- Sichtbarkeit für den Spielleiter: **Ebenen-Auge UND Objekt-Auge.**
- Migration: Objekte mit mehreren Ebenen behalten die oberste.
- Objekte lassen sich per Drag & Drop in der Seitenleiste oder über eine
  Auswahlliste im Bearbeiten-Modus in eine andere Ebene verschieben.
- **Ausnahme von [ADR 0006](0006-bearbeiten-modus-speichern-abbrechen.md):**
  Das Verschieben per Drag & Drop wirkt sofort, ohne „Bearbeiten“, wie das
  Umsortieren der Ebenen. Es ist eine Zuordnung, keine Bearbeitung von
  Inhalten, und hat einen eigenen Griff, damit kein Klick es versehentlich
  auslöst. Während ein Objekt bearbeitet wird, ist es gesperrt.
- Ebene löschen: „Inhalte löschen“ oder „Verschieben nach X“, ohne Sonderfälle.

## Folgen

- Einfaches Modell: Eine Ebene ist eine Gruppe, die man ein- und ausblendet
  und für Spieler freigibt.
- Ein Ort, der thematisch zu zwei Gruppen gehört, muss sich für eine
  entscheiden. Bewusst in Kauf genommen.
- Datenbank-Migration und neue Formatversion nötig. Vor 1.0 ohne
  Abwärtskompatibilität ([ADR 0012](0012-formatstabilitaet-ab-1-0.md)).

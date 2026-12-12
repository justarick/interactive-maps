# Backlog

Ideen, Features und Epics, die noch nicht (vollständig) umgesetzt sind. Eine
Datei pro Eintrag, damit jede Idee bis zur Spezifikation reifen kann.

## Einträge

| Nr. | Titel | Art | Status |
|---|---|---|---|
| [0001](0001-datensicherung-als-prozess.md) | Datensicherung als Prozess | Feature | Umgesetzt (0.3.0) |
| [0002](0002-wiki.md) | Wiki statt Notizen | Epic | Verworfen |
| [0003](0003-spieler-ansicht.md) | Präsentation am Tisch | Epic | Umgesetzt (1.0.0) |
| [0004](0004-kurzbeschreibung.md) | Notizen werden Kurzbeschreibung | Feature | Umgesetzt (1.0.0) |
| [0005](0005-github-page.md) | Veröffentlichung als GitHub Page | Epic | Umgesetzt (1.0.0) |
| [0006](0006-kampagnen-recap.md) | Kampagnen-Recap | Epic | Idee |
| [0007](0007-eine-ebene-pro-objekt.md) | Genau eine Ebene pro Objekt | Feature | Umgesetzt (1.0.0) |
| [0008](0008-aufgeraeumte-kartenansicht.md) | Aufgeräumte Kartenansicht | Feature | Umgesetzt (1.0.0) |
| [0009](0009-gemeinsame-grenzen-von-areas.md) | Gemeinsame Grenzen von Areas | Feature | Geplant |

Bis 1.0 umgesetzt in der Reihenfolge 0004 → 0007 → 0003 → 0008 → 0005. Vor jeder neuen Idee den
Bloat-Filter und die Nicht-Ziele in [`docs/vision.md`](../vision.md) prüfen:
Nicht-Ziele bekommen keinen Eintrag.

## Arten

- **Epic:** großes Thema, das in mehrere Features zerfällt. Features eines
  Epics verweisen mit `Epic: NNNN` auf ihren Epic.
- **Feature:** ein Stück Funktion, das sich in einem Release umsetzen lässt.

## Status

| Status | Bedeutung |
|---|---|
| **Idee** | festgehalten, nicht durchdacht, keine Zusage |
| **Geplant** | Verhalten geklärt und beschlossen, bereit zur Umsetzung |
| **In Arbeit** | wird gerade umgesetzt; Abschnitt „Stand“ ist aktuell |
| **Umgesetzt (x.y.z)** | in dieser Version erschienen; Regeln stehen in `docs/SPEC.md` |
| **Verworfen** | bewusst nicht umgesetzt, mit Begründung |

## Ablauf

1. Neue Idee: gegen [`docs/vision.md`](../vision.md) prüfen, dann Datei mit
   der nächsten Nummer anlegen, Status *Idee*, in die Tabelle oben eintragen.
2. Durchdenken (z. B. im Gespräch), Ergebnis in der Datei festhalten, Status
   *Geplant*.
3. Umsetzen: Status *In Arbeit*; den Abschnitt „Stand“ bei jeder Unterbrechung
   aktualisieren (erledigt, offen, nächster Schritt), damit die Arbeit in einem
   neuen Chat oder an einem anderen Tag nahtlos weitergeht.
4. Fertig: fachliche Regeln nach `docs/SPEC.md`, Entscheidungen als ADR,
   Status *Umgesetzt (Version)*. Die Datei bleibt als Verlauf.

Ziehen weitere Einträge ein und der Backlog wird unübersichtlich, zieht er zu
GitHub Issues um, sobald das Projekt auf GitHub liegt.

## Vorlage

```markdown
# NNNN – Titel

- **Art:** Feature | Epic
- **Status:** Idee
- **Epic:** NNNN (nur bei Features eines Epics)

## Problem / Ziel

## Verhalten

## Offene Fragen

## Stand
```

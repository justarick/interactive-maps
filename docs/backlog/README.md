# Backlog

Ideen, Features und Epics, die noch nicht (vollständig) umgesetzt sind. Eine
Datei pro Eintrag, damit jede Idee bis zur Spezifikation reifen kann.

## Einträge

| Nr. | Titel | Art | Status |
|---|---|---|---|
| [0001](0001-datensicherung-als-prozess.md) | Datensicherung als Prozess | Feature | Umgesetzt (0.3.0) |
| [0002](0002-wiki.md) | Wiki statt Notizen | Epic | Idee |
| [0003](0003-spieler-ansicht.md) | Spieler-Ansicht in zweitem Tab | Epic | Idee |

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

1. Neue Idee: Datei mit der nächsten Nummer anlegen, Status *Idee*, in die
   Tabelle oben eintragen.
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

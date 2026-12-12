# 0018 – Backlog als GitHub Issues

- **Status:** akzeptiert
- **Datum:** 2026-12-12
- **Ergänzt:** [ADR 0016](0016-feature-branches-mit-pr-pruefung.md), [ADR 0017](0017-pull-requests-durch-claude.md) (Branch erst zur Umsetzung)

## Kontext

Bis 1.0 lag der Backlog als eine Datei pro Eintrag in `docs/backlog/`. Seit
ADR 0016 kommt jede Änderung im Repo über Branch, Pull Request und Testlauf
nach `main`. Eine bloß formulierte Idee löste damit denselben Ablauf aus wie
ein Feature; das ist für Ideen ohne Code zu viel.

## Entscheidung

- Der Backlog liegt in den **GitHub Issues** des Repos. `docs/backlog/` entfällt;
  die Einträge 0001–0009 sind als Issues #4–#12 umgezogen (alte Nummer im
  Text: „früher Backlog NNNN“).
- **Labels:** `idea`, `backlog`, `bug`. Keine weiteren, auch keine für Epics,
  Features oder Tasks.
  - `idea`: ein Gespinst, noch nicht durchdacht, keine Zusage. Ein Einfall aus
    einer Sitzung darf so geparkt werden.
  - `backlog`: im Gespräch ausdiskutiert (Grilling), das Verhalten ist geklärt;
    wartet auf Umsetzung.
  - `bug`: ein Fehler; braucht kein Grilling und kommt direkt als Issue.
- **Ablauf:**
  1. Idee im Gespräch durchdenken, auch gegen den Bloat-Filter und die
     Nicht-Ziele in [`docs/vision.md`](../vision.md). Nicht-Ziele bekommen kein
     Issue, solange sich die Vision nicht ändert; eine Änderung der Vision ist
     eine eigene Doku-Änderung mit Pull Request.
  2. Ergebnis als Issue `backlog`. Wird aus einem `idea`-Issue eins, ersetzt das
     Ergebnis seinen Text und das Label wechselt auf `backlog`.
  3. Verworfen wird mit Begründung im Issue und Schließen als **„not planned“**;
     kein eigenes Label.
  4. Erst zur Umsetzung entsteht ein Branch. Der Pull Request schließt das Issue
     mit `Closes #n`. Bei einer Unterbrechung hält ein Kommentar im Issue den
     **Stand** fest (erledigt, offen, nächster Schritt).
  5. Fachliche Regeln landen wie bisher in `docs/SPEC.md`, Entscheidungen als ADR.
- **Gliederung** eines `backlog`-Issues: Problem / Ziel, Verhalten, Abgrenzung,
  offene Fragen. `idea`-Issues sind formlos. Keine Issue-Vorlage in `.github/`.
- **Freigabe:** Issues sind öffentlich. Claude legt sie über `gh` an oder ändert
  sie, jeweils nach Freigabe und mit dem Text vorab.
- **Verweise:** In Markdown-Dateien verlinkt GitHub `#n` nicht; dort steht der
  volle Link `[Issue #n](https://github.com/justarick/interactive-maps/issues/n)`.
  Code-Kommentare schreiben nur `Issue #n`.

## Folgen

- Eine Idee festzuhalten kostet keinen Commit, Pull Request oder Testlauf mehr.
- Der Backlog liegt außerhalb des Repos; ohne Netz oder `gh` ist er nicht lesbar.
  Was umgesetzt ist, steht weiter vollständig in `SPEC.md` und den ADRs.
- Ideen sind öffentlich sichtbar.
- Issue-Nummern teilen sich die Zählung mit Pull Requests.
- Verworfen: Ideen lokal sammeln und mit dem nächsten Feature-PR einchecken
  (nur durch OneDrive gesichert, mischt Themen); Status-Labels für Epics und
  Features; ein Label `verworfen` statt „not planned“.

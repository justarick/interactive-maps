# 0016 – Feature-Branches mit Pull-Request-Prüfung ab 1.0

- **Status:** akzeptiert; geändert durch [ADR 0017](0017-pull-requests-durch-claude.md) (Claude öffnet und mergt Pull Requests nach Freigabe)
- **Datum:** 2026-12-12
- **Ergänzt:** [ADR 0014](0014-github-pages-mit-hash-router.md) (Auslöser des Deployments)

## Kontext

Bis 1.0 entsteht alles direkt auf `main`. Ab der Veröffentlichung
([Issue #8](https://github.com/justarick/interactive-maps/issues/8)) läuft die App für andere unter
einer festen Adresse; ein fehlerhafter Stand auf `main` darf nicht
veröffentlicht werden. Vorgeschlagen war ein zusätzlicher `test`-Branch: erst
`feature → test`, bei grünen Tests `feature → main`.

## Entscheidung

- Ab dem ersten Commit nach `v1.0.0` entsteht jede Änderung auf einem eigenen
  Branch `feature/…` und kommt per **Pull Request** nach `main`.
- GitHub Actions führt bei jedem Pull Request Typecheck, Unit- und E2E-Tests
  auf dem **Merge-Ergebnis** aus. Eine Schutzregel für `main` erlaubt den Merge
  nur mit grünen Tests, ohne Pflichtfreigabe; direktes Pushen auf `main` ist
  gesperrt.
- **Kein `test`-Branch.**
- Claude legt Feature-Branches an, committet und pusht sie nach Freigabe. Pull
  Requests öffnet und mergt (Squash) der Repo-Inhaber selbst.
- **Deployment** bei einem gepushten Tag `v*` (zusätzlich von Hand startbar),
  nur nach grünem Testlauf. Tags entstehen nur auf `main`.

## Folgen

- Getestet wird genau der Stand, der auf `main` landet.
- Verworfen: der `test`-Branch. Er hätte die Summe aller dort gemergten
  Features geprüft, auch abgebrochener, und wäre von `main` weggedriftet;
  Konflikte wären zweimal zu lösen gewesen. Eine eigene Test-Page wäre damit
  auch nicht möglich, weil GitHub Pages pro Repo nur eine Seite kennt.
- Laufen Feature-Branches parallel, kollidieren ihre Einträge unter
  `[Unreleased]` im `CHANGELOG.md`; beim zweiten Merge kurz auflösen.
- Schutzregeln gibt es kostenlos nur für öffentliche Repos; das Repo wird mit
  1.0 öffentlich.

# 0020 – Releases führt Claude nach Freigabe durch

- **Status:** akzeptiert
- **Datum:** 2026-12-13
- **Ändert:** [ADR 0017](0017-pull-requests-durch-claude.md) (Releases blieben beim Repo-Inhaber)

## Kontext

Nach ADR 0017 erledigt Claude Branch, Commit, Pull Request und Merge nach
Freigabe, Releases (`npm version`, Tag pushen) blieben beim Repo-Inhaber. Beim
Release 1.1.0 hat Claude den Release auf Wunsch übernommen. Dabei zeigte sich:
Der bisherige Ablauf pushte den Versions-Commit direkt auf `main`, das lehnt die
Schutzregel ab.

## Entscheidung

- Claude führt Releases durch, mit einer Freigabe für jeden Schritt nach außen:
  Commit, Push samt Pull Request, Merge und **Tag pushen** (er veröffentlicht die
  Page).
- Ablauf ([releases.md](../releases.md)): Branch `feature/release-x.y.z`,
  Changelog datieren, `npm version … --no-git-tag-version`, Pull Request, nach
  grünem Job **Tests** mergen; dann auf `main` den annotierten Tag `vx.y.z`
  setzen und nur ihn pushen. Danach den Workflow abwarten und prüfen, dass die
  Page die neue Version ausliefert.
- Ob und wann ein Release erscheint und welche Stufe (patch, minor, major)
  es bekommt, entscheidet der Repo-Inhaber. Claude schlägt vor, startet aber
  keinen Release ungefragt.

## Folgen

- Der Repo-Inhaber gibt nur noch frei, auch bei Releases.
- `main` bleibt ohne direkte Pushes; nur Tags werden direkt gepusht.
- Was Claude auf GitHub tut, erscheint dort als Handlung des Repo-Inhabers.

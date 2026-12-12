# 0017 – Pull Requests öffnet und mergt Claude nach Freigabe

- **Status:** akzeptiert; geändert durch [ADR 0020](0020-releases-durch-claude.md) (Releases führt Claude nach Freigabe durch)
- **Datum:** 2026-12-12
- **Ändert:** [ADR 0016](0016-feature-branches-mit-pr-pruefung.md) (wer Pull Requests öffnet und mergt)

## Kontext

Nach ADR 0016 öffnet und mergt der Repo-Inhaber jeden Pull Request selbst.
Der erste Pull Request nach 1.0 zeigte: Das sind jedes Mal dieselben
Handgriffe auf GitHub. Der Repo-Inhaber will die Abläufe nicht selbst
ausführen, sondern nur freigeben.

## Entscheidung

- Claude erledigt den ganzen Ablauf über die GitHub-Kommandozeile `gh`, mit
  dem Konto des Repo-Inhabers: Branch anlegen, committen, pushen, Pull Request
  öffnen, auf den Job **Tests** warten, per Squash mergen, Branch löschen,
  `main` holen.
- **Jeder Schritt nach außen braucht eine Freigabe:** Commit, Push samt Pull
  Request, Merge. Ein Merge ist nur mit grünem Job **Tests** möglich.
- Die Schutzregel für `main` erlaubt keine Ausnahmen (leere Bypass-Liste),
  auch nicht für Admins. Weil Claude mit Admin-Rechten handelt, könnte ein
  Merge sonst die Tests übergehen.
- Releases (`npm version`, Tag pushen) bleiben beim Repo-Inhaber.

## Folgen

- Der Repo-Inhaber gibt nur noch frei, statt auf GitHub zu klicken.
- `gh` muss installiert und angemeldet sein (`gh auth login`, einmalig).
- Was Claude auf GitHub tut, erscheint dort als Handlung des Repo-Inhabers.
- Verworfen: Auto-Merge ohne Freigabe. Der Repo-Inhaber will jeden Merge
  selbst bestätigen.

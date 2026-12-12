# Versionen und Releases

## Drei Versionsnummern

| Nummer | Ort | Ändert sich, wenn … |
|---|---|---|
| **App-Version** | `package.json` → `version` | ein Release erscheint |
| **Datenbank-Schema** | `db.version(n)` in `src/data/db.ts` | sich die Struktur der gespeicherten Daten ändert (mit Migration) |
| **Export-Format** | `FORMAT_VERSION` in `src/data/transfer.ts` | sich die ZIP-Struktur inkompatibel ändert |

Die App-Version ist die einzige, die Nutzer sehen: im Footer der Übersicht
und im Import-Dialog. Vite setzt sie beim Build aus `package.json` ein
(`__APP_VERSION__` → `src/version.ts`). Jeder Export enthält sie als
`appVersion` im Manifest.

Hebt ein Release Schema oder Format an, steht das im Changelog.

## Semantic Versioning

| Teil | Erhöhen bei | Beispiel |
|---|---|---|
| MAJOR | Alte Exporte oder Datenbanken funktionieren nicht mehr ohne Weiteres, oder ein Grundkonzept ändert sich | Export-Format v2 ohne Import von v1 |
| MINOR | neuer Funktion | Undo/Redo |
| PATCH | Fehlerbehebung | Editor-Höhe korrigiert |

Solange die Version mit `0.` beginnt, gilt die App als im Aufbau. Bis 1.0
dürfen Schema und Export-Format auch in einer MINOR-Version inkompatibel
wechseln ([ADR 0012](adr/0012-formatstabilitaet-ab-1-0.md)).

## Ablauf eines Releases

Den Ablauf führt Claude nach Freigabe jedes Schritts durch
([ADR 0020](adr/0020-releases-durch-claude.md)); ob ein Release erscheint und
mit welcher Stufe, entscheidet der Repo-Inhaber.

Seit 1.0 schützt eine Regel `main` vor direkten Pushes. Version und Changelog
kommen deshalb wie jede Änderung per Pull Request nach `main`; gepusht wird
danach nur der Tag.

1. Branch `feature/release-x.y.z` von einem aktuellen `main`. Alle Tests grün:
   `npm run typecheck`, `npm run test:run`, `npm run test:e2e`.
2. Im `CHANGELOG.md` den Abschnitt `[Unreleased]` in
   `[x.y.z] – JJJJ-MM-TT` umbenennen und einen neuen, leeren
   `[Unreleased]`-Abschnitt darüber anlegen.
3. Version erhöhen, ohne Commit und Tag:
   ```sh
   npm version minor --no-git-tag-version   # oder patch / major
   ```
   Das setzt `package.json` und `package-lock.json` auf die neue Version.
   Committen (`Version x.y.z`), Pull Request, nach grünem Job **Tests** mergen.
4. Auf `main` (aktuell, mit dem gemergten Commit) den Tag setzen und nur ihn
   pushen:
   ```sh
   git tag -a vx.y.z -m "Version x.y.z"
   git push origin vx.y.z
   ```
5. Der Tag startet auf GitHub den Workflow **„Tests und Pages“**
   (`.github/workflows/pages.yml`): erst die Tests, dann das Deployment. Unter
   **Actions** im Repo sehen, ob beide Jobs grün sind.
6. Die Page aufrufen: <https://justarick.github.io/interactive-maps/>. Die
   Übersicht zeigt im Footer die neue Version.

Schlägt ein Test fehl, wird nichts veröffentlicht; die Page zeigt weiter die
vorige Version. Fehler beheben und eine neue PATCH-Version taggen. Den Workflow
lässt sich unter Actions → „Tests und Pages“ → **Run workflow** auch von Hand
starten (z. B. nach einem Ausfall bei GitHub); er veröffentlicht dann den
gewählten Stand.

Welche Version gerade installiert ist, zeigt die Übersicht. Alle Releases
listet `git tag`, die Änderungen je Version das Changelog.

## Auslieferung

- **GitHub Pages:** <https://justarick.github.io/interactive-maps/>, die
  Standardadresse für Nutzer ([ADR 0014](adr/0014-github-pages-mit-hash-router.md)).
- **Lokal:** `npm start` unter <http://localhost:4711>, für Entwicklung und
  ohne Internet ([ADR 0002](adr/0002-fester-port-4711.md)).
- Derselbe Build läuft an beiden Stellen: Vite baut mit relativen Pfaden
  (`base: "./"`), der Hash-Router braucht keine echten Unterpfade.
- Beide Adressen sind verschiedene Origins mit eigener IndexedDB. Daten ziehen
  per Export und Import um.

## Einmalige Einstellungen auf GitHub (vor `v1.0.0` erledigt)

Nur der Repo-Inhaber kann sie setzen:

1. **Settings → General → Danger Zone → Change visibility → Public.**
   Kostenlose Pages und Schutzregeln gibt es nur für öffentliche Repos.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
   Die vorgeschlagenen Workflows („Jekyll“, „Static HTML“) nicht anlegen: Der
   Workflow liegt schon in `.github/workflows/pages.yml`.
3. **Settings → Environments → github-pages → Deployment branches and tags →
   Add deployment branch or tag rule:** Ref type **Tag**, Muster `v*`. Die
   Umgebung erlaubt sonst nur `main`, und das Deployment eines Tags scheitert
   mit „not allowed to deploy to github-pages due to environment protection
   rules“. Gibt es die Umgebung noch nicht, legt GitHub sie beim ersten Lauf an;
   dann die Regel nachtragen und unter Actions **Re-run failed jobs** wählen.
4. **Settings → Branches → Add branch ruleset** (oder „Add classic branch
   protection rule“) für `main`:
   - Pull Request vor dem Merge verlangen, **0** Freigaben (als
     Alleinentwickler nicht erfüllbar).
   - Statusprüfung verlangen: **Tests** (der Job aus dem Workflow; er erscheint
     in der Auswahl, nachdem er einmal gelaufen ist).
   - Branch muss vor dem Merge aktuell sein.
   - Direktes Pushen und Force-Push verbieten.
   - Squash-Merge erlauben (Settings → General → Pull Requests).
   - Keine Ausnahmen: Bypass-Liste leer bzw. „Do not allow bypassing the
     above settings“ angehakt (ADR 0017).
5. **GitHub-Kommandozeile** auf dem Rechner: `winget install --id GitHub.cli`,
   dann einmalig `gh auth login` (GitHub.com, HTTPS, Anmeldung im Browser).

## Arbeitsweise ab 1.0

([ADR 0016](adr/0016-feature-branches-mit-pr-pruefung.md),
[ADR 0017](adr/0017-pull-requests-durch-claude.md),
[ADR 0020](adr/0020-releases-durch-claude.md)) Gilt seit `v1.0.0`.
Direkte Pushes auf `main` lehnt die Schutzregel ab. Die Schritte 3 bis 5
erledigt Claude über `gh`, jeweils nach Freigabe.

1. Jede Änderung auf einem eigenen Branch `feature/<kurzname>` von `main`.
2. Commits wie gewohnt, Tests lokal grün.
3. Branch pushen und Pull Request nach `main` öffnen
   (`git push -u origin feature/<kurzname>`, `gh pr create`). Der Job
   **Tests** prüft das Merge-Ergebnis.
4. Auf den Job warten (`gh pr checks --watch`).
5. Ist er grün: Squash-Merge und Branch löschen
   (`gh pr merge --squash --delete-branch`), dann lokal
   `git switch main && git pull --prune`.
6. Releases nur von `main` (siehe oben), ebenfalls durch Claude nach Freigabe.

Laufen zwei Feature-Branches parallel, kollidieren ihre Einträge unter
`[Unreleased]` im Changelog. Beim zweiten Merge beide Einträge behalten.

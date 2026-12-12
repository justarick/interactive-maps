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

1. Alle Tests grün: `npm run typecheck`, `npm run test:run`, `npm run test:e2e`.
2. Im `CHANGELOG.md` den Abschnitt `[Unreleased]` in
   `[x.y.z] – JJJJ-MM-TT` umbenennen und einen neuen, leeren
   `[Unreleased]`-Abschnitt darüber anlegen. Committen.
3. Version erhöhen, Commit und Git-Tag anlegen lassen:
   ```sh
   npm version minor -m "Version %s"   # oder patch / major
   ```
   Das setzt `package.json` und `package-lock.json` auf die neue Version,
   committet und erzeugt den Tag `vx.y.z`.
4. Falls ein Remote existiert: `git push --follow-tags`.

Welche Version gerade installiert ist, zeigt die Übersicht. Alle Releases
listet `git tag`, die Änderungen je Version das Changelog.

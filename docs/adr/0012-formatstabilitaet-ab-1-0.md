# 0012 – Formatstabilität erst ab 1.0

- **Status:** akzeptiert
- **Datum:** 2026-12-12
- **Ersetzt teilweise:** [ADR 0007](0007-export-als-zip-mit-markdown.md) (Pflicht, ältere Formatversionen zu importieren)

## Kontext

Bis 1.0 ändert sich das Datenmodell grundlegend: Notizen werden zur
Kurzbeschreibung ([ADR 0015](0015-kurzbeschreibung-statt-notizen.md)),
Objekte haben nur noch eine Ebene ([ADR 0011](0011-genau-eine-ebene-pro-objekt.md)).
Die App wird noch nicht produktiv genutzt. Ein Import für alte Formate wäre
Code, den niemand braucht.

## Entscheidung

- **Vor 1.0** gibt es keine Abwärtskompatibilität. Ändert sich das Format,
  steigt `FORMAT_VERSION`, und ältere Exporte werden mit einer klaren
  Fehlermeldung abgelehnt.
- `e2e/fixtures/export-v1.zip` und die Tests, die ihn importieren, entfallen
  mit der ersten inkompatiblen Änderung.
- **Ab 1.0** gilt wieder: Jeder Export einer 1.x-Version bleibt importierbar.
  Ein Fixture-Export im Format von 1.0 sichert das ab und wird nie ersetzt.

## Folgen

- Umbauten bis 1.0 bleiben billig.
- Wer vor 1.0 Daten anlegt, muss sie nach einem Formatwechsel neu erfassen.
  Für die einzige Nutzung (Entwicklung, Ausprobieren) akzeptabel.
- Verworfen: v1-Exporte beim Import umwandeln.

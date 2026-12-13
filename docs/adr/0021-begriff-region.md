# 0021 – „Region“ statt „Area“, auch im gespeicherten Objekttyp

- **Status:** akzeptiert
- **Datum:** 2026-12-13

## Kontext

Flächen auf der Karte hießen bisher „Area“: in der Oberfläche, in der Doku,
im Code (`Area`, `AreaShape`) und als gespeicherter Objekttyp
`kind: "area"` in IndexedDB und im Export. „Area“ ist im Deutschen ein
Fremdkörper; „Region“ ist verständlich und passt zu Reichen, Bezirken und
Gebieten, die damit gezeichnet werden.

Eine Umbenennung nur in der Oberfläche hätte Oberfläche und Daten
auseinanderlaufen lassen. Exporte jeder 1.x-Version müssen importierbar
bleiben ([ADR 0012](0012-formatstabilitaet-ab-1-0.md)).

## Entscheidung

- **Durchgängig „Region“**: Oberfläche („Neue Region“, Namensvorschlag
  „Region“), Doku, Code-Bezeichner (`Region`, `RegionShape`,
  `regionNeighbors`, `regionStyle`) und gespeicherter Objekttyp
  `kind: "region"`.
- **Datenbank-Schema 7** wandelt vorhandene Objekte mit `kind: "area"` um.
- **Export-Format 5** schreibt `kind: "region"`. `readImport` liest weiter
  Format 4 (1.0) und wandelt dabei `"area"` in `"region"` um
  (`upgradeMapFile`, `legacyKind`). Formate von vor 1.0 bleiben abgelehnt.
- Die Umwandlung steckt in der reinen Funktion `legacyKind`
  (`src/domain/legacyKind.ts`), die Migration und Import gemeinsam nutzen.

## Folgen

- Oberfläche, Doku, Code und Daten sprechen dieselbe Sprache.
- Erste Umwandlung eines älteren 1.x-Formats beim Import: `upgradeMapFile`
  ist die Stelle, an der künftige Formatwechsel ihren Schritt anfügen.
- Ein Export der neuen Version lässt sich in 1.0 und 1.1 nicht importieren;
  die ältere App meldet „Export-Format ist neuer als diese App“. ADR 0012
  verlangt nur Abwärtskompatibilität.
- Alte Exporte und Datenbanken funktionieren weiter, daher reicht ein
  MINOR-Release.
- Verworfen: Umbenennung nur in der Oberfläche, mit `kind: "area"` im Code
  und in den Daten. Billiger, aber ein dauerhafter Widerspruch zwischen
  Fachbegriff und Datenmodell.
- Ältere ADRs (0003, 0004, 0005, 0011, 0019) und Changelog-Einträge
  sprechen weiter von „Areas“; sie werden nicht umgeschrieben.

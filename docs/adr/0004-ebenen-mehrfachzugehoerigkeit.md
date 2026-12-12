# 0004 – Objekte auf mehreren Ebenen, ODER-Sichtbarkeit, keine Standard-Ebene

- **Status:** ersetzt durch [0011](0011-genau-eine-ebene-pro-objekt.md) (gilt im Code, bis Backlog 0007 umgesetzt ist)
- **Datum:** 2026-12-12

## Kontext

Ebenen dienen dazu, Inhalte einer Karte zu gruppieren und ein- und
auszublenden (z. B. „Städte“, „Questorte“, „Geheimnisse“). Ein Ort kann zu
mehreren solchen Gruppen gehören.

## Entscheidung

- Ein Marker oder eine Area gehört zu **mindestens einer, beliebig vielen**
  Ebenen (`layerIds[]`).
- **Sichtbarkeit:** Ein Objekt ist sichtbar, wenn sein eigenes Auge an ist
  **und mindestens eine** seiner Ebenen sichtbar ist (ODER), siehe
  `isObjectVisible` in `src/domain/layers.ts`.
- Ebenen haben keine Farbe. Farbe ist eine Eigenschaft der Objekte.
- Es gibt **keine Standard-Ebene**, aber immer genau eine **aktive Ebene**. Sie
  ist bei neuen Objekten vorausgewählt. Wird sie gelöscht, wird die oberste
  verbleibende aktiv.
- Jede Karte hat mindestens eine Ebene. Die letzte kann nicht gelöscht werden.
- Beim Löschen einer Ebene fragt die App immer nach (`planLayerDeletion`):
  - **Inhalte löschen:** Objekte, die *nur* auf dieser Ebene liegen, werden
    gelöscht. Die übrigen verlieren nur die Zuordnung.
  - **Verschieben nach X:** Die Ebene wird bei den betroffenen Objekten durch
    X ersetzt.

## Folgen

- Ein Objekt erscheint in der Seitenleiste unter jeder seiner Ebenen, hat aber
  nur einen Sichtbarkeitszustand.
- Mit UND-Logik wären Objekte schon verschwunden, sobald eine ihrer Ebenen
  ausgeblendet ist. Das hätte überrascht, deshalb ODER.
- Ebenen bestimmen keine Zeichenreihenfolge auf der Karte. Areas liegen immer
  unter Markern.

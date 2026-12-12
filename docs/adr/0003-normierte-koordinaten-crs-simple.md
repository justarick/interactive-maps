# 0003 – Leaflet mit `CRS.Simple` und normierten Koordinaten

- **Status:** akzeptiert
- **Datum:** 2026-12-12

## Kontext

Karten sind beliebige Bilder ohne geografischen Bezug. Das Bild einer Karte
soll austauschbar sein, etwa gegen eine höher aufgelöste Version, ohne dass
Marker und Areas neu gesetzt werden müssen.

## Entscheidung

- Leaflet mit `CRS.Simple`: Das Bild liegt auf den Bounds `[0,0]`–`[Höhe, Breite]`.
- Gespeichert werden **normierte Bildkoordinaten**: `x, y ∈ [0, 1]`, Ursprung
  oben links. Kreisradien werden relativ zur Bildbreite gespeichert.
- Die Umrechnung steckt ausschließlich in `src/map/coords.ts`
  (`toLatLng` / `fromLatLng`).
- Bilder werden ohne Kacheln als Ganzes geladen (ausgelegt auf bis ca. 8000 px).

## Folgen

- Bildtausch in höherer Auflösung bei gleichem Seitenverhältnis funktioniert
  ohne Anpassung. Weicht das Seitenverhältnis ab, warnt der Dialog, weil
  Objekte relativ zum Bild verrutschen.
- Leaflet-Koordinaten (`lat` = Zeile von unten) gelangen nie in die Datenbank.
- Sehr große Scans (10.000 px und mehr, 50 MB und mehr) würden Kacheln
  erfordern. Das ist bewusst nicht Teil von v1.

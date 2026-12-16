# 0022 – Karten drehen: gespeicherter Winkel statt gedrehter Bildpunkte

- **Status:** akzeptiert
- **Datum:** 2026-12-16

## Kontext

Kartenbilder liegen nicht immer so, wie man sie am Tisch zeigen will, etwa
ein quer eingescanntes Blatt oder eine Karte, auf der Norden nach rechts
zeigen soll ([Issue #20](https://github.com/justarick/interactive-maps/issues/20)).
Marker, Regionen und die Gruppenposition müssen dabei an ihrer Stelle auf dem
Bild bleiben.

Leaflet kann Karten von sich aus nicht drehen. Beliebige Winkel bräuchten ein
Plugin wie `leaflet-rotate`, das mit Geoman und dem normierten Ausschnitt der
Spieleransicht kollidieren kann. Alle Positionen sind normiert gespeichert
([ADR 0003](0003-normierte-koordinaten-crs-simple.md)), und die Umrechnung
nach Leaflet steckt nur in `src/map/coords.ts`.

## Entscheidung

- **Die Ausrichtung ist eine Eigenschaft der Karte.** Sie gilt beim
  Spielleiter, in der Spieleransicht, in der Übersicht und im Export.
- **Nur 90°-Schritte:** `MapRecord.rotation: 0 | 90 | 180 | 270`, im
  Uhrzeigersinn. Die Karte bleibt ein Rechteck, Geoman arbeitet unverändert.
- **Gespeichert wird nur der Winkel.** Bild und Positionen bleiben ungedreht.
  Gedreht wird beim Anzeigen: `coords.ts` rechnet über einen Bildrahmen
  (`ImageFrame`: Breite, Höhe, Drehung) und die reinen Funktionen in
  `src/domain/rotation.ts` um. Das Bild zeigt `MapCanvas` gedreht als SVG mit
  dem Originalbild darin, die Übersicht dreht das Vorschaubild per CSS.
- **Symbole und Beschriftungen bleiben aufrecht**, nur ihre Position dreht mit.
- **Die Knöpfe „Nach links drehen“ und „Nach rechts drehen“ stehen in der
  Präsentationsleiste und wirken sofort, ohne „Bearbeiten“.** Das ist eine
  Ausnahme von [ADR 0006](0006-bearbeiten-modus-speichern-abbrechen.md) wie die
  Schalter „für Spieler“: Ein Dreh ist mit dem Gegen-Dreh vollständig
  rückgängig zu machen, es gibt nichts abzubrechen. Gesperrt sind sie, solange
  ein Objekt bearbeitet oder angelegt wird, ein Zeichenwerkzeug aktiv ist oder
  „Gruppe versetzen“ läuft.
- Beim Spielleiter bleibt beim Drehen die Bildstelle in der Mitte, der Zoom
  bleibt gleich. Eine offene Spieleransicht dreht sofort mit und passt den
  bisher sichtbaren Ausschnitt neu ein.
- Beim Austauschen des Bildes bleibt die Drehung erhalten.
- **Datenbank-Schema 8** setzt vorhandene Karten auf 0°. **Export-Format 6**
  enthält `rotation`; ältere 1.x-Exporte werden beim Import ungedreht
  übernommen (`upgradeMapFile`, [ADR 0012](0012-formatstabilitaet-ab-1-0.md)).

## Folgen

- Verlustfrei und beliebig oft umkehrbar. Fachdaten (Marker, Regionen,
  Gruppenposition) werden nie umgerechnet.
- Jeder Code, der zwischen Leaflet und normierten Positionen umrechnet,
  braucht den Bildrahmen samt Drehung statt nur Breite und Höhe.
- Ein Export im Format 6 lässt sich in 1.2 und älter nicht importieren.
- Verworfen: **Bildpunkte wirklich drehen** und alle Positionen umrechnen.
  Kein Formatwechsel, aber ein JPEG verliert bei jedem Drehen Qualität, und
  jede Drehung schreibt in alle Objekte der Karte.
- Verworfen: **beliebige Winkel** über ein Rotations-Plugin, wegen der
  Konflikte mit Geoman und schräger Kartenränder.
- Verworfen: **Drehen nur im Dialog „Karte bearbeiten“**. Das wäre
  ADR-0006-konform gewesen, aber unbequemer am Tisch.

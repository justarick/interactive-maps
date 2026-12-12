# 0008 – Klick auf einen Marker wählt aus, auch bei verlinkter Karte

- **Status:** akzeptiert
- **Datum:** 2026-12-12

## Kontext

Ein Marker kann eine „verlinkte Karte“ haben (z. B. Stadtmarker auf der
Weltkarte → Stadtkarte). Die ursprüngliche Spezifikation sah vor, dass ein
Klick auf so einen Marker die verlinkte Karte öffnet. Ein Klick auf einen
Marker wählt ihn aber auch aus und zeigt seine Notiz. Beides auf demselben
Klick kollidiert.

## Entscheidung

Ein Klick wählt den Marker immer aus. Hat er eine verlinkte Karte, zeigt das
Objekt-Panel einen deutlichen Button „Karte öffnen: <Name>“.

## Folgen

- Die Notiz eines verlinkten Markers bleibt erreichbar.
- Ein Klick mehr, um die verlinkte Karte zu öffnen.
- Mögliche spätere Ergänzung: Strg+Klick öffnet die verlinkte Karte direkt.

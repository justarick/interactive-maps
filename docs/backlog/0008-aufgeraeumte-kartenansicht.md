# 0008 – Aufgeräumte Kartenansicht

- **Art:** Feature
- **Status:** Umgesetzt (noch nicht veröffentlicht)
- **Zielversion:** 1.0.0

## Problem / Ziel

Die Kartenansicht ist unübersichtlich: Seitenleiste, Objekt-Panel, zwei
Werkzeugleisten und die Zoom-Buttons nehmen der Karte Platz und überlappen
sich. Die Kartenansicht ist der Arbeitsplatz des Spielleiters am Tisch
([Vision](../vision.md)); sie soll die Karte in den Mittelpunkt stellen und
alles andere nur bei Bedarf zeigen.

## Verhalten

### Seitenleiste (links) und Objekt-Panel (rechts)

Beide verhalten sich gleich:

- **Einklappen** über einen Button « / » im Kopf. Eingeklappt bleibt ein
  schmaler Streifen (ca. 2 rem) am Rand mit dem Button zum Aufklappen.
- **Hover** über den Streifen klappt die Leiste als **Overlay** über der Karte
  auf und beim Verlassen wieder ein. Verzögerung ca. 150 ms beim Öffnen und
  300 ms beim Schließen, damit eine Mausbewegung über den Streifen sie nicht
  aufreißt.
- Solange der **Fokus** in der Leiste liegt (Suche, Umbenennen) oder ein
  Objekt gezogen wird, bleibt sie offen.
- **Festgeheftet** (aufgeklappt) liegen beide ebenfalls **über** der Karte.
  Die Karte behält immer die volle Breite; Ausschnitt und Leisten springen
  nicht, wenn eine Leiste auf- oder zugeht.
- Der Zustand (ein-/ausgeklappt) wird **pro Seite im Browser** gemerkt
  (localStorage), für alle Karten gleich. Er zählt nicht als Änderung und
  steht nicht im Export.

Nur für das Objekt-Panel:

- **Ohne ausgewähltes Objekt** ist es gar nicht da, auch kein Streifen.
- Ist es eingeklappt und ein Objekt wird ausgewählt, zeigt der Streifen den
  **Farbpunkt** des Objekts; Hover klappt das Panel auf.
- **Bearbeiten** klappt das Panel auf. Bis „Speichern“ oder „Abbrechen“ lässt
  es sich nicht einklappen und schließt beim Verlassen mit der Maus nicht.

### Karte

- Die **Zoom-Buttons** fallen weg. Zoomen mit Mausrad, Doppelklick und den
  Tasten + / − (Handbuch nennt sie).
- **Fokus und Einpassen** (Suche, Klick im Baum, Öffnen der Karte) rechnen die
  Breite festgehefteter Leisten als Rand ein (Leaflet-`padding`), damit das
  Ziel im freien Bereich landet.
- **„Hierhin springen“** schickt den ganzen Ausschnitt des Kartenfensters,
  auch den Teil unter den Leisten.

### Werkzeugleisten

- **Objektleiste** waagerecht **oben in der Mitte**, nur Symbole (Lucide) mit
  Tooltip und `aria-label`. Der Hinweis beim Zeichnen („Klicken, um den Marker
  zu setzen · Esc zum Abbrechen“) steht in einer Zeile darunter, nur während
  gezeichnet wird.
- **Präsentationsleiste** waagerecht **unten in der Mitte**, nur Symbole (Name im Tooltip),
  die Statuszeile darunter, wenn sie aufgeklappt ist. Der Hinweis „Auf die
  Karte klicken, um die Gruppe zu setzen“ erscheint in der Statuszeile.
- „Mitte“ heißt: Mitte des freien Bereichs zwischen **festgehefteten**
  Leisten. Hover-Overlays verschieben die Werkzeugleisten nicht.
- **Ein- und Ausblenden:** Jede Leiste hat einen eigenen Knopf zum Einklappen.
  Eingeklappt bleibt ein einzelnes Symbol (Objekte: Stecknadel, Präsentation:
  Monitor); ein Klick klappt sie wieder auf. Das Monitor-Symbol trägt einen
  **Statuspunkt**: hell = Spieler sehen eine Karte, dunkel = abgedunkelt, kein
  Punkt = keine Spieleransicht offen. Der Zustand wird im Browser gemerkt.

### Präsentationsleiste im Einzelnen

| Knopf | Symbol (Lucide) | Regel |
|---|---|---|
| Spieleransicht öffnen | Monitor | wie bisher |
| Hierhin springen | Navigation | bisher „Zeigen“ |
| Abdunkeln | MoonStar | wie bisher |
| Freigeben | Sun | Gegenknopf zu „Abdunkeln“ (siehe unten) |
| Alles zeigen | Eye | siehe unten |
| Alles verdecken | EyeOff | siehe unten |
| Gruppe versetzen | Users | wie bisher |
| Gruppe entfernen | UserX | wie bisher |

- **Hierhin springen** ist gesperrt,
  - solange keine Spieleransicht offen ist (Tooltip „Erst die Spieleransicht
    öffnen“),
  - nach einem Sprung, solange sich keines der beiden Fenster bewegt hat.
    Sobald der Spielleiter oder die Spieler schwenken oder zoomen, wird der
    Knopf frei; die Spieleransicht meldet ihre Bewegung über den Kanal. Reine
    Größenänderungen eines Fensters zählen nicht.
  - Frei ist er außerdem, wenn die Spieler dunkel sehen oder der Spielleiter
    eine andere Karte geöffnet hat.
- **Abdunkeln / Freigeben** teilen sich einen Platz: Sehen die Spieler eine
  Karte, steht dort „Abdunkeln“, sonst „Freigeben“. „Freigeben“ zeigt das
  zuletzt Gezeigte wieder, samt Ausschnitt; wurde noch nichts gezeigt, die
  aktuelle Karte mit dem Ausschnitt des Spielleiters. Ohne offene
  Spieleransicht ist es gesperrt. (Nachgetragen am 2026-12-12 nach dem
  ersten Ausprobieren; ersetzt das gesperrte „Abdunkeln“.)
- **Alles zeigen / Alles verdecken** („alles“ = alle Ebenen und Objekte der
  Karte): Ist alles freigegeben, steht nur „Alles verdecken“ da; ist nichts
  freigegeben, nur „Alles zeigen“; im Mischzustand beide. „Alles zeigen“ fragt
  weiter vorher nach.

### Spieleransicht

- Der Button **„Vollbild“** zeigt nur ein Symbol (Lucide Maximize, im Vollbild
  Minimize); die Bezeichnung steht im Tooltip. (Nachgetragen am 2026-12-12.)

### Übersicht und Handbuch

- Auch dort zeigen Knöpfe nur ein Symbol, die Bezeichnung steht im Tooltip und
  ist der zugängliche Name: „Neue Karte“ (Plus), „Daten exportieren“
  (Download, auch in der Seitenleiste der Karte), „Importieren“ (Upload),
  „Meldung schließen“ (X), „Zurück zur App“ (Pfeil nach links). Links (Kacheln,
  „Handbuch“ im Footer) bleiben Text. (Nachgetragen am 2026-12-12.)

### Schreibweise

Überall **„Spieleransicht“** statt „Spieleransicht“: Knöpfe, Fenstertitel,
`aria-label`, Handbuch, SPEC, ADR 0013 und Backlog. Die Route `/spieler`
bleibt.

## Bezüge

- [0003](0003-spieler-ansicht.md): Präsentationsleiste und Spieleransicht
  entstehen dort; 0008 ordnet sie neu.
- [ADR 0013](../adr/0013-spieler-ansicht.md): Spieleransicht und Kanal; die
  neue Bewegungsmeldung ergänzt die Nachrichten.

## Offene Fragen

Keine. Geklärt am 2026-12-12 im Gespräch (Fragen Q1–Q20).

## Stand

Umgesetzt am 2026-12-12. Noch nicht veröffentlicht; als Nächstes folgt 0005.

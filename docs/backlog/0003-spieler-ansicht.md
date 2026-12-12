# 0003 – Präsentation am Tisch

- **Art:** Epic
- **Status:** Umgesetzt (noch nicht veröffentlicht)
- **Zielversion:** 1.0.0

## Problem / Ziel

Karten sollen den Spielern am Tisch nicht mehr über die Fotoanzeige von Windows
gezeigt werden, sondern stimmungsvoll in einer eigenen Spieler-Ansicht auf
einem zweiten Bildschirm (Fernseher, Beamer). Der Spielleiter bereitet im
ersten Tab vor und steuert, was die Spieler sehen. Das ist der Kern der App,
siehe [Vision](../vision.md).

Durchdacht im Gespräch am 2026-12-12. Entscheidungen:
[ADR 0013](../adr/0013-spieler-ansicht.md).

## Verhalten

### Spieler-Ansicht

- Eigenes Fenster, gedacht zum Vollbild auf dem zweiten Bildschirm. Keine
  Bedienelemente, keine Seitenleiste, kein Objekt-Panel, keine
  Kurzbeschreibungen, **keine Zoom-Buttons**.
- **Öffnen** über den Button **„Spieler-Ansicht öffnen“** (`window.open` mit
  festem Fensternamen). Ein zweiter Klick holt dasselbe Fenster nach vorn,
  statt ein neues zu öffnen. „Zeigen“ öffnet kein Fenster: Der Spielleiter
  zieht es vor der Sitzung auf den Fernseher, solange es noch dunkel ist.
- Eigene Route `/spieler` **außerhalb von `AppShell`**: kein
  Willkommens-Dialog, keine Warnung beim Schließen, kein Exportstatus. Wird
  die Adresse von Hand mehrfach geöffnet, folgen alle Fenster.
- Kommunikation zwischen den Fenstern über `BroadcastChannel`, ohne Server.
- Vor dem ersten „Zeigen“ zeigt sie einen **neutralen, dunklen Bildschirm**.
- **Vollbild:** kleiner Button „Vollbild“ in einer Ecke. Button und Mauszeiger
  verschwinden nach ein paar Sekunden ohne Mausbewegung.
- Mit Mausrad und Ziehen lässt sich unabhängig schwenken und zoomen.

### Präsentationsleiste

- Zweite Werkzeugleiste **„Präsentation“** oben rechts über der Karte,
  gegenüber den Zeichenwerkzeugen: `Spieler-Ansicht öffnen · Zeigen ·
  Abdunkeln · Alles zeigen · Alles verdecken · Gruppe versetzen · Gruppe
  entfernen`.
- Alle Knöpfe gelten für die **aktuell geöffnete Karte**.
- Während ein Objekt bearbeitet wird, ist nur **„Gruppe versetzen“** gesperrt
  (der Klick auf die Karte würde sich mit dem Bearbeiten beißen).
- **Statuszeile** in der Leiste: „Spieler sehen: Westmark“, „Spieler sehen:
  dunkel“ oder „Keine Spieler-Ansicht offen“. Dafür meldet die
  Spieler-Ansicht ihren Zustand über den `BroadcastChannel`.

### Zeigen und Abdunkeln

- **„Zeigen“** in der Spielleiter-Ansicht überträgt Karte und **sichtbaren
  Ausschnitt** (Bounds, nicht die Zoomstufe), damit Laptop und Fernseher
  ungefähr dasselbe Rechteck zeigen.
- Ist in der Spieler-Ansicht eine andere Karte offen, wechselt „Zeigen“ die
  Karte. Wechselt der Spielleiter nur bei sich die Karte, passiert in der
  Spieler-Ansicht nichts: Er kann unbemerkt vorbereiten.
- Ein Klick auf einen Marker mit verlinkter Karte wechselt nur beim
  Spielleiter. Die Spieler sehen die neue Karte erst nach „Zeigen“.
- **„Abdunkeln“** schaltet die Spieler-Ansicht auf den dunklen Bildschirm,
  z. B. bevor der Spielleiter eine geheime Karte öffnet. „Zeigen“ hebt das auf.

### Für Spieler sichtbar

- Jede **Ebene** und jedes **Objekt** hat einen Schalter „für Spieler“.
- Ein Objekt erscheint in der Spieler-Ansicht, wenn **Ebene „für Spieler“ UND
  Objekt „für Spieler“** gilt.
- Unabhängig von den Augen des Spielleiters: Die Augen sind seine
  Arbeitsansicht.
- **Seitenleiste:** eigenes Symbol (Personengruppe) direkt neben dem Auge, an
  jeder Ebene und jedem Objekt. Aus: blass und durchgestrichen. Beschriftung
  „Für Spieler zeigen“ bzw. „Für Spieler verbergen“ (`aria-label`).
- **Objekt-Panel (Lesemodus):** derselbe Schalter mit dem Text „Für Spieler
  sichtbar“. Im Bearbeiten-Modus nicht, er gehört nicht zur Bearbeitung.
- **Karte des Spielleiters:** Objekte, die die Spieler nicht sehen, erscheinen
  blasser, Areas mit gestrichelter Kontur.
- Neue Ebenen und Objekte sind **für Spieler verborgen**.
- Die Schalter wirken **ohne „Bearbeiten“** (wie die Augen), damit der
  Spielleiter live aufdecken kann. Ausnahme von ADR 0006, siehe ADR 0013.
- Änderungen erscheinen **sofort** in der Spieler-Ansicht, ohne erneutes
  „Zeigen“.
- Sie zählen als Änderung für den Exportstatus (ADR 0010).
- **„Alles zeigen“ / „Alles verdecken“** setzen die Schalter aller Ebenen und
  Objekte der **aktuell geöffneten Karte**. „Alles zeigen“ fragt vorher nach,
  „Alles verdecken“ nicht. Beide wirken ohne „Bearbeiten“.

### Beschriftungen

- Marker und Areas haben bereits die Option **„Namen auf der Karte
  anzeigen“** (`showLabel`). Ist sie an, sehen Spielleiter und Spieler den
  Namen dauerhaft auf der Karte.
- In der Spieler-Ansicht erscheinen Marker und Areas **mit** Namenslabel, wenn
  die Option am Objekt an ist, sonst ohne. Hover gibt es dort nicht.

### Gruppenposition

- **Eine pro Karte**, optional. Feld an der Karte, kein Objekt: keine Ebene,
  kein Name, keine Kurzbeschreibung.
- Bewegen über den Button **„Gruppe versetzen“**, danach ein Klick auf die
  Karte (expliziter Start nach ADR 0006). Auch entfernbar.
- **Immer für Spieler sichtbar**, sobald gesetzt.
- Eigenes, festes Aussehen (eigenes Icon, Hervorhebung), nicht wählbar.
- Versetzen und Entfernen erscheinen sofort in der Spieler-Ansicht und zählen
  als **Änderung** für den Exportstatus.

## Features

Umgesetzt in drei Schritten:

1. Spieler-Ansicht mit Präsentationsleiste, „Zeigen“, „Abdunkeln“ und
   Statuszeile
2. Schalter „für Spieler“ mit „Alles zeigen“ / „Alles verdecken“ und
   blasser Darstellung beim Spielleiter
3. Gruppenposition

## Bezüge

- [0001](0001-datensicherung-als-prozess.md): Der Willkommens-Dialog erscheint
  nur im ersten Tab der App, ein zusätzlicher Tab stört also nicht.
- [0007](0007-eine-ebene-pro-objekt.md): Die UND-Regel für Spieler setzt
  voraus, dass jedes Objekt genau eine Ebene hat. 0007 kommt zuerst.
- Sichtbarkeit (Augen) zählt als Änderung, unter anderem weil sie zur
  Vorbereitung einer Spielsitzung dient.

## Offene Fragen

Keine. Geklärt am 2026-12-12: eigener Button zum Öffnen, Route `/spieler`
außerhalb von `AppShell`, Vollbild-Button, Präsentationsleiste über der
Karte mit Statuszeile, Schalter mit Personengruppen-Symbol neben dem Auge und
im Lesemodus des Panels, blasse Darstellung verborgener Objekte, Gruppenposition
zählt als Änderung. Das Namenslabel für Marker gibt es schon.

## Stand

Umgesetzt am 2026-12-12 mit allen drei Features. Datenbank-Schema 5, Export-Format 4.
Noch nicht veröffentlicht; als Nächstes folgt 0005.

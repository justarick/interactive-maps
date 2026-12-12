# 0003 – Präsentation am Tisch

- **Art:** Epic
- **Status:** Geplant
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

- Eigenes Fenster oder eigener Tab, gedacht zum Vollbild auf dem zweiten
  Bildschirm. Keine Bedienelemente, keine Seitenleiste, kein Objekt-Panel,
  keine Kurzbeschreibungen.
- Kommunikation zwischen den Tabs über `BroadcastChannel`, ohne Server.
- Vor dem ersten „Zeigen“ zeigt sie einen **neutralen, dunklen Bildschirm**.
- In der Spieler-Ansicht lässt sich unabhängig schwenken und zoomen.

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

- **Marker** bekommen wie Areas die Option **„Namenslabel auf der Karte
  anzeigen“**. Ist sie an, sehen Spielleiter und Spieler den Namen dauerhaft
  auf der Karte.
- In der Spieler-Ansicht erscheinen Marker und Areas **mit** Namenslabel, wenn
  die Option am Objekt an ist, sonst ohne. Hover gibt es dort nicht.

### Gruppenposition

- **Eine pro Karte**, optional. Feld an der Karte, kein Objekt: keine Ebene,
  kein Name, keine Kurzbeschreibung.
- Bewegen über den Button **„Gruppe versetzen“**, danach ein Klick auf die
  Karte (expliziter Start nach ADR 0006). Auch entfernbar.
- **Immer für Spieler sichtbar**, sobald gesetzt.
- Eigenes, festes Aussehen (eigenes Icon, Hervorhebung), nicht wählbar.

## Features

Beim Start der Umsetzung in einzelne Features zerlegen, z. B.:

1. Spieler-Ansicht mit „Zeigen“ und „Abdunkeln“
2. Schalter „für Spieler“ mit „Alles zeigen“ / „Alles verdecken“
3. Namenslabel für Marker
4. Gruppenposition

## Bezüge

- [0001](0001-datensicherung-als-prozess.md): Der Willkommens-Dialog erscheint
  nur im ersten Tab der App, ein zusätzlicher Tab stört also nicht.
- [0007](0007-eine-ebene-pro-objekt.md): Die UND-Regel für Spieler setzt
  voraus, dass jedes Objekt genau eine Ebene hat. 0007 kommt zuerst.
- Sichtbarkeit (Augen) zählt als Änderung, unter anderem weil sie zur
  Vorbereitung einer Spielsitzung dient.

## Offene Fragen

- Wie öffnet man die Spieler-Ansicht (Button, eigene Route)? Was passiert, wenn
  sie zweimal geöffnet wird?
- Wo liegen „Zeigen“, „Abdunkeln“, „Alles zeigen“ / „Alles verdecken“ und
  „Gruppe versetzen“ in der Oberfläche?
- Wie sieht der Schalter „für Spieler“ in Seitenleiste und Objekt-Panel aus
  (Icon neben dem Auge)?

## Stand

Geplant am 2026-12-12. Umsetzung nach 0004 und 0007.

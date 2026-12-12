# 0013 – Spieleransicht über BroadcastChannel, Spieler-Schalter ohne „Bearbeiten“

- **Status:** akzeptiert (umgesetzt mit [Issue #6](https://github.com/justarick/interactive-maps/issues/6))
- **Datum:** 2026-12-12

## Kontext

Der Spielleiter zeigt Karten auf einem zweiten Bildschirm am physischen Tisch
([Vision](../vision.md)). Er will vorbereiten, ohne dass die Spieler
zusehen, und während der Sitzung live Orte aufdecken. Einen Server gibt es
nicht ([ADR 0001](0001-browser-app-mit-indexeddb.md)).

## Entscheidung

- Die Spieleransicht ist ein **eigenes Fenster derselben App** auf der Route
  `/spieler`, außerhalb von `AppShell` (kein Willkommens-Dialog, keine Warnung
  beim Schließen). Die Fenster sprechen über `BroadcastChannel` miteinander.
  Die Daten liest die Spieleransicht aus derselben IndexedDB. Sie meldet
  ihren Zustand zurück, damit der Spielleiter sieht, was gezeigt wird.
- Der Spielleiter **schickt** Karte und Ausschnitt per „Zeigen“ (seit [Issue #11](https://github.com/justarick/interactive-maps/issues/11) „Hierhin springen“). Die
  Spieleransicht folgt nicht laufend. Übertragen wird der sichtbare
  Ausschnitt (Bounds), nicht die Zoomstufe.
- Ebenen und Objekte haben einen Schalter „für Spieler“, Standard verborgen.
  Sichtbar ist ein Objekt, wenn Ebene UND Objekt freigegeben sind, unabhängig
  von den Augen des Spielleiters.
- **Ausnahme von [ADR 0006](0006-bearbeiten-modus-speichern-abbrechen.md):**
  Die Schalter „für Spieler“, „Alles zeigen“ / „Alles verdecken“ wirken sofort
  ohne „Bearbeiten“, wie die Augen. Sie sind Steuerung am Tisch, keine
  Bearbeitung von Inhalten. „Alles zeigen“ fragt vorher nach.
- Die Gruppenposition ist ein Feld an der Karte, gesetzt über
  „Gruppe versetzen“ plus Klick (expliziter Start nach ADR 0006).

## Folgen

- Kein Server, funktioniert in jedem Browser, auch auf der GitHub Page.
- Beide Tabs müssen im selben Browser auf demselben Origin laufen.
- „Standard verborgen“ verhindert versehentliche Spoiler, kostet aber vor der
  ersten Sitzung Klicks. Dafür gibt es „Alles zeigen“.
- Verworfen: Spiegelung der Spielleiter-Ansicht (Geheimes müsste vor jedem
  Zeigen ausgeblendet werden) und laufendes Mitführen des Ausschnitts
  (unbeobachtetes Vorbereiten wäre unmöglich).

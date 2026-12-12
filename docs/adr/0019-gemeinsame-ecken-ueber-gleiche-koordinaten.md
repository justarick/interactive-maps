# 0019 – Gemeinsame Ecken über gleiche Koordinaten, Rechtecke werden Polygone

- **Status:** akzeptiert
- **Datum:** 2026-12-12
- **Umgesetzt mit:** [Issue #12](https://github.com/justarick/interactive-maps/issues/12) (Schema 6, Format 4 unverändert)

## Kontext

Benachbarte Areas (Reiche, Bezirke) sollen lückenlos aneinanderstoßen, und eine
gemeinsame Grenze soll sich einmal bearbeiten lassen. Bisher speichert jede Area
ihre Ecken unabhängig, und beim Zeichnen rastet nichts ein. Rechtecke werden als
eigener Typ gespeichert und beim Bearbeiten als Rechteck gehalten; eine Ecke kann
dort nicht einzeln wandern.

## Entscheidung

- **Gemeinsam heißt gleiche Koordinaten.** Zwei Ecken von Polygonen derselben
  Ebene sind gemeinsam, wenn ihre normierten Koordinaten exakt gleich sind. Es
  gibt kein neues Datenfeld, keine Topologie-Tabelle und keine Verweise zwischen
  Areas. Beim Einrasten (Geoman, 10 px) setzt die App die Koordinaten exakt
  gleich; kleine Rundungsfehler aus der Umrechnung (≤ 1e-9) werden dabei auf die
  bekannte Ecke gezogen, Punkte auf einer Kante (≤ 1e-7) werden beim Nachbarn
  als Ecke eingefügt.
- **Kopplung nur innerhalb einer Ebene.** Neue Verbindungen entstehen nur zu
  sichtbaren Areas; bestehende bleiben auch bei ausgeblendeten erhalten. Wechselt
  eine Area die Ebene, ist sie dort nicht mehr gekoppelt.
- **Rechtecke werden Polygone.** Das Rechteck bleibt ein Zeichenwerkzeug,
  gespeichert wird ein Polygon mit vier Ecken. Schema 6 wandelt vorhandene
  Rechtecke um; der Import wandelt `rectangle` aus Exporten von 1.0 beim Einlesen
  um. Das Exportformat bleibt 4: Exporte enthalten nur noch Polygone, die auch
  1.0 lesen kann.
- **Kreise** rasten nicht ein und teilen keine Ecken.
- **Löschen wirkt mit:** Eine gelöschte gemeinsame Ecke verschwindet auch in den
  Nachbarn. Fällt ein Nachbar dabei unter drei Ecken, wird er beim Speichern
  gelöscht, ohne eigene Rückfrage; Abbrechen holt ihn zurück.
- **Bearbeiten bleibt pro Area** (ADR 0006). Mitgezogene Nachbarn gehören zur
  Bearbeitung: Speichern schreibt alle in einer Transaktion, Abbrechen verwirft
  alle. Die Regeln stehen als reine Funktionen in `src/domain/sharedBorders.ts`.
- Ein Schalter „Einrasten“ in der Objektleiste schaltet Einrasten und Kopplung
  ab; dann löst sich eine gezogene oder gelöschte gemeinsame Ecke. Die Wahl merkt sich der
  Browser, sie gehört nicht zu den Daten.

## Folgen

- Datenbank und Export bleiben einfach; die Spieleransicht zeigt Polygone wie
  bisher.
- Gemeinsamkeit ist implizit: Wer Koordinaten außerhalb der App ändert, kann
  Verbindungen lösen. Zufällig gleiche Koordinaten gelten als gemeinsam.
- Vorhandene Lücken bleiben, bis man Ecken von Hand auf den Nachbarn zieht.
- Die App liest Geomans Eckpunkte (`pm._markers`, nicht öffentlich), um
  gemeinsame Ecken anders darzustellen. Ein Geoman-Update kann das brechen; der
  E2E-Test findet sie über die Klasse `shared-vertex`.
- Verworfen: eine eigene Tabelle für Grenzen oder Ecken mit Verweisen
  (Topologie). Sie hätte Schema, Export und jede Schreibfunktion verändert, für
  einen Nutzen, den gleiche Koordinaten bei der zu erwartenden Datenmenge auch
  bringen. Verworfen auch ein Modus zum Bearbeiten einer ganzen Ebene.

# 0009 – Gemeinsame Grenzen von Areas

- **Art:** Feature
- **Status:** Geplant
- **Zielversion:** 1.1.0

## Problem / Ziel

Benachbarte Areas, etwa Reiche oder Bezirke, sollen lückenlos aneinander
anschließen. Heute speichert jede Area ihre Ecken unabhängig, und beim
Zeichnen rastet nichts ein (`snappable: false`). Zwischen Areas, die
aneinanderstoßen sollen, bleiben deshalb Lücken oder Überlappungen. Verschiebt
man eine Grenze, muss man jede beteiligte Area einzeln nachziehen.

Ziel: Areas derselben Ebene teilen Ecken und Kanten. Eine gemeinsame Grenze
wird einmal bearbeitet und bleibt in allen beteiligten Areas lückenlos. Das
erleichtert das Vorbereiten des Zeigens ([Vision](../vision.md)).

## Verhalten

### Was „gemeinsam“ heißt

- Ecken zweier Areas sind **gemeinsam, wenn ihre Koordinaten gleich sind**.
  Es gibt kein neues Datenfeld; Datenbank-Inhalt und Exportformat 4 bleiben
  unverändert. Das Einrasten setzt die Koordinaten exakt gleich.
- Kopplung gilt **nur innerhalb einer Ebene**.
  - Neue Verbindungen entstehen nur zu **sichtbaren** Areas (Auge offen).
  - Bestehende Verbindungen bleiben immer erhalten: Eine ausgeblendete Area
    mit gemeinsamen Ecken wandert beim Bearbeiten trotzdem mit.
  - Wechselt eine Area die Ebene, ist sie dort nicht mehr gekoppelt. Ohne
    Rückfrage; die Koordinaten bleiben dieselben.
- Ein **Lösen** gemeinsamer Ecken geht über den Schalter „Einrasten“ (siehe
  unten), nicht über einen Ebenenwechsel.

### Formen

- **Rechtecke werden als Polygon gespeichert.** Das Rechteck bleibt ein
  Werkzeug zum schnellen Zeichnen. Eine Datenbank-Migration wandelt
  vorhandene Rechtecke um; ein Import wandelt `rectangle` aus Exporten von
  1.0 beim Einlesen um, damit sie importierbar bleiben (ADR 0012).
- **Kreise** rasten nicht ein und teilen keine Ecken.
- Marker rasten nicht ein, und Areas rasten nicht an Markern ein.

### Einrasten

- Beim Zeichnen und im Bearbeiten-Modus rastet ein Punkt an **Ecken und
  Kanten** sichtbarer Polygone derselben Ebene ein, im Abstand von etwa
  **10 px** auf dem Bildschirm (Geoman-Standard; beim Hineinzoomen feiner).
- Rastet ein Punkt auf einer **Kante** ein, bekommt der Nachbar an dieser
  Stelle eine Ecke, und der Punkt ist gemeinsam (z. B. T-förmige Grenzen).

### Bearbeiten

Weiter über den Knopf „Bearbeiten“ **einer** Area (ADR 0006); kein eigener
Modus für eine ganze Ebene.

- Ziehst du eine **gemeinsame Ecke**, wandern die Nachbarn mit.
- Ein **neuer Punkt auf einer gemeinsamen Kante** (Kante zwischen zwei
  gemeinsamen Ecken, die beim Nachbarn ebenfalls nebeneinanderliegen) wird
  auch beim Nachbarn eingefügt.
- Eine **gemeinsame Ecke löschen** entfernt sie **nur in der bearbeiteten
  Area**. Der Nachbar behält sie; die entstehende Lücke bereinigt man dort
  bei Bedarf selbst.
- Die Nachbarn zeigen dabei ihre gemeinsamen Ecken mit an. **Gemeinsame Ecken
  sehen anders aus** als einzelne (z. B. gefüllter Punkt statt Ring).
- **Speichern** speichert alle betroffenen Areas in einem Schritt,
  **Abbrechen** setzt alle zurück. Die Warnung bei ungespeicherten Änderungen
  gilt für alle.

### Schalter „Einrasten“

- Knopf in der **Objektleiste**, nur Symbol (Magnet), Tooltip „Einrasten an“
  bzw. „Einrasten aus“, erkennbar gedrückt (`aria-pressed`), wenn an.
- Wirkt beim Zeichnen und im Bearbeiten-Modus; lässt sich auch mitten in einer
  Bearbeitung umschalten.
- **Aus:** Nichts rastet ein, und eine gezogene gemeinsame Ecke **löst sich**
  und wandert allein.
- Anfangs **an**; die Wahl merkt sich der Browser (localStorage), für alle
  Karten gleich. Sie zählt nicht als Änderung und steht nicht im Export.

### Bestehende Daten

- Vorhandene Lücken bleiben. Nichts wird automatisch zusammengefügt; man zieht
  Ecken von Hand auf die Nachbarn, dort rasten sie ein und werden gemeinsam.
- Die Spieleransicht ändert sich nicht: Sie zeigt die Polygone wie bisher.

### Dokumentation

- Neuer ADR: „Gemeinsame Ecken über gleiche Koordinaten, Rechtecke werden
  Polygone“.
- SPEC (Marker & Areas), Handbuch (Areas zeichnen und bearbeiten, Schalter
  „Einrasten“), CHANGELOG.

## Offene Fragen

Keine. Geklärt im Gespräch am 2026-12-12 (Q1–Q18).

## Stand

Noch nicht begonnen.

# Benutzerhandbuch

Dieses Handbuch beschreibt, wie du mit Interactive Maps Karten für deine
Spielwelten verwaltest und sie am Tisch zeigst. Die App läuft direkt im Browser
unter <https://justarick.github.io/interactive-maps/>, ohne Installation. Wie du
sie stattdessen lokal startest, steht in der [README](../README.md).

- [Grundbegriffe](#grundbegriffe)
- [Der Willkommens-Dialog](#der-willkommens-dialog)
- [Die Übersicht](#die-übersicht)
- [Eine Karte anlegen](#eine-karte-anlegen)
- [Die Kartenansicht](#die-kartenansicht)
- [Ebenen](#ebenen)
- [Marker und Regionen anlegen](#marker-und-regionen-anlegen)
- [Objekte ansehen und bearbeiten](#objekte-ansehen-und-bearbeiten)
- [Kurzbeschreibungen](#kurzbeschreibungen)
- [Ein- und Ausblenden](#ein--und-ausblenden)
- [Präsentation am Tisch](#präsentation-am-tisch)
- [Suchen](#suchen)
- [Karte bearbeiten, Bild austauschen, Karte löschen](#karte-bearbeiten-bild-austauschen-karte-löschen)
- [Datensicherung](#datensicherung)
- [Tastenkürzel](#tastenkürzel)
- [Häufige Fragen](#häufige-fragen)

## Grundbegriffe

| Begriff | Bedeutung |
|---|---|
| **Karte** | Ein Bild (z. B. eine Welt- oder Stadtkarte) mit Name und optional einer **Welt** zum Gruppieren |
| **Ebene** | Eine Gruppe von Objekten auf einer Karte, z. B. „Städte“ oder „Questorte“. Ebenen lassen sich ein- und ausblenden. |
| **Marker** | Ein Punkt auf der Karte mit Symbol |
| **Region** | Eine Fläche: Polygon, Rechteck oder Kreis |
| **Objekt** | Oberbegriff für Marker und Regionen |
| **Kurzbeschreibung** | Ein kurzer Text zu einem Objekt, nur für dich als Spielleiter |

Jedes Objekt liegt auf **genau einer** Ebene.

## Der Willkommens-Dialog

Wenn du mit der App anfängst, begrüßt sie dich mit einem kurzen Dialog: was die
App macht, wo deine Daten liegen und dass du sie am Ende jeder Sitzung
exportieren solltest. Eine Zeile darunter zeigt den Stand auf diesem Gerät, z. B.
„Stand auf diesem Gerät: Export vom 12.12., 21:40“ oder „⚠ Noch nie exportiert“.
Darunter erinnert die App: „Arbeitest du auf mehreren Geräten? Importiere zuerst
deinen neuesten Export.“ Mehr dazu unter [Mehrere Geräte](#mehrere-geräte).

- **Mehr im Handbuch** öffnet das Kapitel [Datensicherung](#datensicherung).
- **Importieren** spielt einen Export ein, z. B. nach einem Datenverlust.
- **Loslegen** schließt den Dialog.

Der Dialog erscheint, wenn noch kein anderer Tab der App offen ist, also nach
jedem Browserstart. Neuladen der Seite oder ein weiterer Tab zeigen ihn nicht
erneut.

## Die Übersicht

Die Startseite zeigt alle Karten als Kacheln mit Vorschaubild.

- **Welt-Filter** (Auswahlfeld oben): zeigt nur Karten einer Welt.
- **Suchfeld:** durchsucht alle Karten, siehe [Suchen](#suchen).
- **Neue Karte** (Plus): siehe den folgenden Abschnitt.
- **Daten exportieren** (Pfeil nach unten) mit Statusanzeige und
  **Importieren** (Pfeil nach oben): siehe [Datensicherung](#datensicherung).

Die Knöpfe zeigen nur ein Symbol. Fährst du mit der Maus darüber, steht ihre
Bezeichnung im Tooltip.

Ein Klick auf eine Kachel öffnet die Karte. Im Footer ganz unten stehen links
der Link zu diesem **Handbuch** und rechts die Version der App. Aus dem Handbuch
kommst du mit dem Pfeil nach links oben (**Zurück zur App**) dorthin zurück, wo du warst.

## Eine Karte anlegen

1. In der Übersicht auf das Plus (**Neue Karte**) klicken.
2. Ein **Bild** wählen. Gängige Formate wie PNG, JPG und WebP funktionieren, sinnvoll sind Bilder bis etwa 8000 Pixel Kantenlänge.
3. **Name** eingeben (wird aus dem Dateinamen vorgeschlagen) und optional eine **Welt**.
4. **Anlegen**: Die Karte öffnet sich und hat bereits eine Ebene „Ebene 1“.

## Die Kartenansicht

```
┌────────────┬───────────────────────────────┬──────────────┐
│ Seitenleiste│      [ Objektleiste ]          │ Objekt-Panel │
│ - Name,     │                               │ (erscheint,  │
│   Bearbeiten│                               │  wenn ein    │
│ - Daten     │        Kartenbild             │  Objekt aus- │
│   exportieren│                              │  gewählt ist)│
│ - Suche     │                               │              │
│ - Ebenen    │   [ Präsentationsleiste ]      │              │
└────────────┴───────────────────────────────┴──────────────┘
```

Die Karte füllt das ganze Fenster, Seitenleiste, Objekt-Panel und die beiden
Werkzeugleisten liegen darüber.

- **Zoomen** mit dem Mausrad, per Doppelklick oder mit den Tasten **+** / **−**,
  **verschieben** durch Ziehen mit der Maus.
- **← Übersicht** führt zurück zur Startseite.

### Mehr Platz für die Karte

| Was | So geht's |
|---|---|
| Seitenleiste einklappen | Doppelpfeil nach links oben rechts in der Seitenleiste. Übrig bleibt ein schmaler Streifen am linken Rand. |
| Objekt-Panel einklappen | Doppelpfeil nach rechts oben links im Panel. Der Streifen am rechten Rand zeigt den Farbpunkt des ausgewählten Objekts. |
| Kurz hineinschauen | Mit der Maus über den Streifen fahren: Die Leiste klappt über der Karte auf und beim Verlassen wieder zu. Solange du darin tippst (z. B. in der Suche), bleibt sie offen. |
| Wieder festheften | Doppelpfeil im Streifen |
| Werkzeugleiste einklappen | Pfeil am rechten Ende der Leiste. Übrig bleibt ein einzelnes Symbol, ein Klick darauf klappt sie wieder auf. |

Die App merkt sich in diesem Browser, was eingeklappt ist, für alle Karten.
Während du ein Objekt bearbeitest, bleibt das Objekt-Panel offen.

## Ebenen

Die Ebenen stehen in der linken Seitenleiste. Darunter stehen eingerückt die
Objekte, die auf der jeweiligen Ebene liegen.

| Aktion | So geht's |
|---|---|
| Ebene anlegen | Plus neben „Ebenen“. Neue Ebenen heißen „Ebene 2“, „Ebene 3“ usw. |
| Aktive Ebene wählen | Auf die Ebene klicken. Sie ist dann golden markiert. Neue Objekte werden standardmäßig auf die aktive Ebene gelegt. |
| Umbenennen | Mit der Maus über die Ebene fahren, auf den Stift klicken. **Enter** übernimmt, **Esc** verwirft. |
| Reihenfolge ändern | Am Griff (sechs Punkte) ziehen und an der gewünschten Stelle loslassen |
| Auf- und zuklappen | Pfeil vor dem Namen |
| Ein- und ausblenden | Auge (durchgestrichen = ausgeblendet) |
| Für Spieler zeigen oder verbergen | Personengruppe neben dem Auge (siehe [Präsentation am Tisch](#präsentation-am-tisch)) |
| Löschen | Mit der Maus über die Ebene fahren, auf den Papierkorb klicken (siehe unten) |
| Objekt in eine andere Ebene legen | Am Griff (sechs Punkte) vor dem Objekt ziehen und auf der Ziel-Ebene loslassen (auf ihrem Namen oder bei ihren Objekten). Wirkt sofort, ohne **Bearbeiten**. |

Innerhalb einer Ebene stehen die Objekte alphabetisch. Während du ein Objekt
bearbeitest, lassen sich keine Objekte in eine andere Ebene ziehen; die Ebene
des bearbeiteten Objekts änderst du dann im Panel.

### Ebene löschen

Beim Löschen fragt die App, was mit den Objekten auf der Ebene passieren soll:

- **Inhalte löschen:** Alle Objekte der Ebene werden gelöscht.
- **Verschieben nach:** Alle Objekte der Ebene kommen auf die gewählte andere Ebene.

Der Dialog nennt die Anzahl der betroffenen Objekte. Unter **Betroffene
Objekte anzeigen** siehst du für jedes Objekt, was mit ihm passiert.

Die **letzte Ebene** einer Karte kann nicht gelöscht werden.

## Marker und Regionen anlegen

Die Objektleiste oben in der Mitte der Karte hat vier Werkzeuge und den
Schalter **Einrasten** (Magnet, siehe [Gemeinsame Grenzen](#gemeinsame-grenzen)).
Sie zeigt nur Symbole, der Name steht im Tooltip.

| Werkzeug | Bedienung |
|---|---|
| Stecknadel: **Marker** | Einmal auf die Karte klicken |
| Fünfeck: **Polygon** | Punkt für Punkt klicken, zum Schließen den **ersten Punkt** erneut anklicken |
| Quadrat: **Rechteck** | Erste Ecke klicken, dann die gegenüberliegende Ecke klicken. Gespeichert wird ein Polygon mit vier Ecken. |
| Kreis: **Kreis** | Mittelpunkt klicken, dann einen Punkt auf dem Rand klicken |

**Esc** bricht das Zeichnen ab. Während du zeichnest, steht unter den Werkzeugen ein Hinweis.

Danach öffnet sich ein Dialog:

- **Name** (Pflicht): Vorgeschlagen werden „Marker“ bzw. „Region“, bei Bedarf
  durchnummeriert („Marker 2“ …). Gibt es den Namen auf der Karte schon,
  erscheint ein Hinweis. Doppelte Namen sind aber erlaubt.
- **Ebene:** Die aktive Ebene ist vorausgewählt.
- **Anlegen** speichert das Objekt, **Abbrechen** verwirft es.

## Objekte ansehen und bearbeiten

Ein Klick auf ein Objekt, auf der Karte oder in der Seitenleiste, öffnet rechts
das **Objekt-Panel**. Ein Klick in der Seitenleiste fliegt die Karte zusätzlich
zum Objekt.

Das Panel zeigt im **Lesemodus** den Namen, die Ebenen und die
Kurzbeschreibung. Hat ein Marker eine verlinkte Karte, erscheint der Button
**Karte öffnen**.

### Bearbeiten

Ein Klick auf **Bearbeiten** öffnet alle Einstellungen:

| Einstellung | Marker | Region |
|---|:-:|:-:|
| Name | ✓ | ✓ |
| Ebene | ✓ | ✓ |
| Farbe (Standard: grau) | ✓ | ✓ |
| Namen auf der Karte anzeigen (sonst nur beim Darüberfahren mit der Maus) | ✓ | ✓ |
| Symbol (über 50 Symbole: Burg, Taverne, Höhle, Schatz …) | ✓ | |
| Verlinkte Karte | ✓ | |
| Deckkraft der Füllung | | ✓ |
| Kurzbeschreibung | ✓ | ✓ |

**Position und Form** änderst du direkt auf der Karte, solange der
Bearbeiten-Modus aktiv ist:

- **Marker:** an eine neue Stelle ziehen.
- **Regionen:** die Eckpunkte ziehen. Bei Polygonen fügt das Ziehen eines
  Zwischenpunkts eine neue Ecke hinzu, ein Rechtsklick auf eine Ecke entfernt
  sie. Rechtecke sind Polygone: Jede Ecke wandert einzeln. Teilt die Region Ecken
  mit Nachbarn, wandern diese mit (siehe [Gemeinsame Grenzen](#gemeinsame-grenzen)).

**Speichern** übernimmt alle Änderungen, **Abbrechen** verwirft alle,
einschließlich verschobener Positionen. Hast du etwas geändert, fragt die App
vor dem Verwerfen nach. Das gilt auch, wenn du die Seite verlässt oder den Tab
schließt.

Während du ein Objekt bearbeitest, kannst du kein anderes Objekt auswählen,
nichts Neues zeichnen und keine Ebenen löschen.

### Gemeinsame Grenzen

Benachbarte Regionen derselben Ebene, etwa Reiche oder Bezirke, können sich Ecken
und Kanten teilen. Eine gemeinsame Grenze bearbeitest du dann nur einmal, und
die Regionen schließen lückenlos aneinander an.

- **Einrasten:** Beim Zeichnen und Bearbeiten rastet ein Punkt an Ecken und
  Kanten sichtbarer Polygone derselben Ebene ein, sobald du ihm auf etwa 10 px
  nahe kommst. Hineinzoomen macht das feiner. Beim Zeichnen gilt die aktive
  Ebene. Rastet ein Punkt auf einer Kante ein, bekommt der Nachbar dort eine
  Ecke (z. B. für T-förmige Grenzen).
- **Gemeinsame Ecken** erscheinen im Bearbeiten-Modus gefüllt, einzelne als Ring.
  Ziehst du eine gemeinsame Ecke, wandern die Nachbarn mit, auch ausgeblendete.
  Ziehst du den Zwischenpunkt einer gemeinsamen Kante, entsteht die neue Ecke
  auch beim Nachbarn. Löschst du eine gemeinsame Ecke (Rechtsklick), verschwindet
  sie auch bei den Nachbarn. Bleiben einem Nachbarn dabei weniger als drei Ecken,
  verschwindet er ganz und wird beim Speichern gelöscht; **Abbrechen** holt ihn
  zurück.
- **Speichern** speichert alle mitgezogenen Nachbarn mit, **Abbrechen** setzt
  auch sie zurück.
- Der Schalter **Einrasten** (Magnet) in der Objektleiste schaltet das ab, auch
  mitten im Bearbeiten. Dann rastet nichts ein, und eine gezogene oder gelöschte
  gemeinsame Ecke löst sich vom Nachbarn. Die Wahl merkt sich der Browser.
- Kreise rasten nicht ein. Legst du eine Region auf eine andere Ebene, ist sie dort
  nicht mehr mit ihren alten Nachbarn verbunden.
- Bestehende Lücken bleiben. Zum Schließen ziehst du die Ecken auf den Nachbarn;
  dort rasten sie ein und sind danach gemeinsam.

### Löschen

**Löschen** im Lesemodus entfernt das Objekt samt Kurzbeschreibung.

## Kurzbeschreibungen

Die Kurzbeschreibung schreibst du im Bearbeiten-Modus im Feld
**Kurzbeschreibung**. Beim Marker liegt das Feld weiter unten, dafür im Panel
nach unten scrollen.

- Sie ist **Klartext**: Zeilenumbrüche bleiben erhalten, Markdown wird nicht
  umgesetzt.
- Sie ist **nur für dich**. Sie erscheint nur im Objekt-Panel, nie beim
  Darüberfahren mit der Maus.
- Eine Längengrenze gibt es nicht, aber der Name ist Programm: Ausführliches
  wie Geschichte, Bewohner oder Abenteuerhaken gehört in deine Notizen, etwa in
  Obsidian.

## Ein- und Ausblenden

Mit dem Auge in der Seitenleiste blendest du Ebenen und einzelne Objekte
ein und aus. Die Einstellung bleibt gespeichert.

Ein Objekt ist auf der Karte sichtbar, wenn

- sein eigenes Auge an ist **und**
- seine Ebene sichtbar ist.

Objekte, die gerade nicht sichtbar sind, erscheinen in der Seitenleiste grau
und kursiv.

## Präsentation am Tisch

Mit der Spieleransicht zeigst du deinen Spielern Karten auf einem zweiten
Bildschirm, etwa einem Fernseher oder Beamer. Du bereitest in deinem Fenster
vor und entscheidest, was die Spieler sehen.

Die Präsentationsleiste unten in der Mitte zeigt nur Symbole, der Name steht
im Tooltip:

| Symbol | Knopf |
|---|---|
| Monitor | Spieleransicht öffnen |
| Navigationspfeil | Hierhin springen |
| Mond | Abdunkeln |
| Sonne | Freigeben |
| Auge / durchgestrichenes Auge | Alles zeigen / Alles verdecken |
| Personengruppe | Gruppe versetzen |
| Person mit Kreuz | Gruppe entfernen |
| Pfeil gegen / im Uhrzeigersinn | Nach links drehen / Nach rechts drehen |

### Die Spieleransicht öffnen

1. Klicke in der Präsentationsleiste unten in der Mitte der Karte auf
   **Spieleransicht öffnen**. Es öffnet sich ein eigenes Fenster. Es bleibt
   dunkel, bis du etwas zeigst.
2. Zieh das Fenster auf den zweiten Bildschirm und klicke dort unten rechts auf
   das Symbol **Vollbild** (vier Ecken). Der Button und der Mauszeiger verschwinden, wenn die Maus ein
   paar Sekunden ruht.

Ein weiterer Klick auf **Spieleransicht öffnen** holt dasselbe Fenster nach
vorn, statt ein zweites zu öffnen. Die Zeile unter der Leiste zeigt, was die
Spieler gerade sehen: „Spieler sehen: Westmark“, „Spieler sehen: dunkel“ oder
„Keine Spieleransicht offen“. Ist die Leiste eingeklappt, zeigt ein Punkt am
Monitor-Symbol dasselbe: hell, wenn die Spieler eine Karte sehen, dunkel, wenn
abgedunkelt ist, kein Punkt, wenn keine Spieleransicht offen ist.

### Hierhin springen und Abdunkeln

- **Hierhin springen** schickt die geöffnete Karte mit deinem aktuellen
  Ausschnitt an die Spieleransicht. Danach können die Spieler dort selbst mit
  Mausrad und Ziehen zoomen und schwenken.
- Nach einem Sprung ist der Knopf gesperrt, solange beide dasselbe sehen.
  Sobald du oder die Spieler schwenken oder zoomen, ist er wieder frei. Ohne
  offene Spieleransicht ist er ebenfalls gesperrt.
- Öffnest du eine andere Karte, sehen die Spieler weiter die alte, bis du
  wieder **Hierhin springen** klickst. So kannst du in Ruhe vorbereiten.
- **Abdunkeln** schaltet die Spieleransicht dunkel, etwa bevor du eine geheime
  Karte öffnest. Dann steht an seiner Stelle **Freigeben**: Es zeigt den
  Spielern wieder, was sie zuletzt gesehen haben. In einer frischen
  Spieleransicht zeigt es deine aktuelle Karte mit deinem Ausschnitt.

### Was die Spieler sehen

Neue Ebenen und Objekte sind für die Spieler zunächst **verborgen**. Freigeben
kannst du sie mit dem Symbol **Personengruppe** neben dem Auge in der
Seitenleiste; durchgestrichen und blass heißt „verborgen“. Im Objekt-Panel gibt
es dafür den Haken **Für Spieler sichtbar**.

Ein Objekt sehen die Spieler, wenn **seine Ebene und das Objekt selbst**
freigegeben sind. Deine Augen spielen dafür keine Rolle: Sie steuern nur, was
du selbst siehst.

- Die Schalter wirken **sofort**, ohne **Bearbeiten**, auch in einer offenen
  Spieleransicht. So deckst du Orte live auf, wenn die Gruppe sie entdeckt.
- **Alles zeigen** gibt alle Ebenen und Objekte der Karte frei (mit
  Rückfrage), **Alles verdecken** verbirgt alle. Es erscheint nur der Knopf,
  der etwas bewirkt; ist nur manches freigegeben, stehen beide da.
- Auf deiner Karte erscheinen Objekte, die die Spieler nicht sehen, blass,
  Regionen mit gestrichelter Kontur.
- Kurzbeschreibungen sehen die Spieler nie. Namen sehen sie nur, wenn am
  Objekt **Namen auf der Karte anzeigen** an ist.

### Gruppenposition

Klicke auf **Gruppe versetzen** und dann auf die Karte: Dort erscheint das
Symbol der Gruppe, bei dir und bei den Spielern. **Esc** bricht ab,
**Gruppe entfernen** nimmt es wieder weg. Jede Karte hat höchstens eine
Gruppenposition. Während du ein Objekt bearbeitest oder zeichnest, lässt sich
die Gruppe nicht versetzen.

### Karte drehen

Liegt ein Kartenbild quer oder soll Norden in eine andere Richtung zeigen,
drehst du die Karte mit **Nach links drehen** oder **Nach rechts drehen** um
jeweils 90°. Das wirkt sofort, ohne „Bearbeiten“, und gilt auch für die
Spieleransicht und das Vorschaubild in der Übersicht.

- Marker, Regionen und die Gruppe bleiben an ihrer Stelle auf dem Bild,
  Symbole und Namen stehen weiter aufrecht.
- Die Stelle in der Mitte deines Fensters bleibt in der Mitte, der Zoom bleibt
  gleich. Eine offene Spieleransicht dreht sofort mit und zeigt denselben
  Ausschnitt, nur gedreht.
- Das Kartenbild selbst wird nicht verändert. Viermal in dieselbe Richtung
  drehen ergibt wieder die Ausgangslage.
- Während du ein Objekt bearbeitest oder anlegst, zeichnest oder die Gruppe
  versetzt, sind die beiden Knöpfe gesperrt.
- Tauschst du das Bild aus, bleibt die Drehung erhalten.

## Suchen

| Wo | Was wird durchsucht |
|---|---|
| **Übersicht** | Alle Karten: Namen aller Marker und Regionen sowie Kartennamen und Welten. Ist ein Welt-Filter gesetzt, nur diese Welt. |
| **Kartenansicht** (Seitenleiste) | Nur die Namen der Marker und Regionen dieser Karte |

- Groß- und Kleinschreibung spielen keine Rolle.
- Kurzbeschreibungen werden nicht durchsucht.
- Bei mehreren Wörtern müssen **alle** vorkommen, z. B. findet `hafen ost`
  nur Objekte, in deren Namen beide Wörter stehen.
- Namen, die mit dem Suchbegriff beginnen, stehen vorn. Die Suchbegriffe sind
  hervorgehoben.
- **↑ / ↓** wählt einen Treffer, **Enter** öffnet ihn (ohne Auswahl den
  ersten), **Esc** leert das Suchfeld.
- In der Kartenansicht ersetzt die Trefferliste den Ebenen-Baum, solange
  gesucht wird. Ausgeblendete Objekte werden trotzdem gefunden und als
  „ausgeblendet“ markiert.
- Öffnest du in der Übersicht einen Treffer und gehst im Browser **zurück**,
  ist die Trefferliste wieder da.

## Karte bearbeiten, Bild austauschen, Karte löschen

**Bearbeiten** neben dem Kartennamen in der Seitenleiste:

- **Name** und **Welt** ändern. Für die Welt werden die bisher verwendeten
  Welten vorgeschlagen.
- **Bild austauschen:** Ein neues Bild wählen. Marker und Regionen behalten ihre
  Position **relativ zum Bild**. Eine höher aufgelöste Version derselben Karte
  passt daher ohne Nacharbeit. Weicht das **Seitenverhältnis** ab, warnt der
  Dialog, weil Objekte dann gegenüber dem Bildinhalt verrutschen. Die Drehung
  der Karte bleibt erhalten; verglichen werden die Maße der ungedrehten Bilder.
- **Karte löschen:** Löscht die Karte mit Bild, Ebenen und Objekten. Der
  Dialog nennt Marker anderer Karten, die diese Karte als „verlinkte Karte“
  eingetragen haben. Diese Verknüpfung wird entfernt.

## Datensicherung

> **Wichtig:** Deine Daten liegen nur in diesem Browser. Löscht der Browser
> seine Daten, etwa beim Beenden oder über „Browserdaten löschen“, sind auch
> deine Inhalte weg. **Exportiere deshalb am Ende jeder Sitzung alle Daten.**

### Exportieren

**Daten exportieren** (in der Übersicht und in der Seitenleiste jeder Karte)
lädt eine ZIP-Datei mit allen Karten herunter, z. B.
`interactive-maps-export-2026-12-12-1430.zip`. Datum und Uhrzeit im Namen sorgen
dafür, dass kein Export einen älteren überschreibt. Einzelne Karten lassen sich
nicht exportieren, ein Export enthält immer alles.

Die ZIP-Datei enthält die Kartenbilder im Original und je Karte eine Datei
`map.json` mit Ebenen und Objekten samt Kurzbeschreibungen. Sie ist Text, du
kannst sie mit jedem Texteditor lesen.

Während des Exports ist die App gesperrt. Ein Fenster zeigt den Fortschritt und
den Datensatz, der gerade exportiert wird, z. B. „Westmark · Kartenbild“.

Bei dem Button zeigt die **Statusanzeige**, ob deine Daten exportiert sind (in
der Übersicht darunter, in der Seitenleiste daneben):

| Anzeige | Bedeutung |
|---|---|
| ✓ Exportiert vor 2 Std. | Seit dem letzten Export hat sich nichts geändert. |
| ⚠ Nicht exportierte Änderungen | Seit dem letzten Export hast du etwas geändert. |
| ⚠ Noch nie exportiert | Es gibt Daten, aber noch keinen Export. |

Als Änderung zählt alles, was die Darstellung der Karten verändert: Karten,
Ebenen und Objekte (samt Kurzbeschreibung) anlegen, bearbeiten, löschen oder in eine andere Ebene verschieben, Objekte oder
Ebenen ein- und ausblenden oder für Spieler freigeben, die
Gruppenposition versetzen sowie Karten drehen. Die Reihenfolge der Ebenen und die aktive Ebene
zählen nicht, sie stecken aber trotzdem in jedem Export.

### Warnung beim Schließen

Solange die App Daten enthält, fragt der Browser beim Schließen des Tabs oder
des Browsers nach, ob du die Seite wirklich verlassen willst. Den Text dieser
Nachfrage bestimmt der Browser, die App kann ihn nicht ändern. Hast du seit dem
letzten Export etwas geändert, brich ab und exportiere zuerst.

Die Nachfrage ist nur ein Stolperstein: Hast du auf der Seite noch nichts
angeklickt, beim Herunterfahren des Rechners oder bei einem Absturz erscheint
sie nicht. Verlass dich deshalb auf den Export, nicht auf die Warnung.

### Importieren

1. In der Übersicht oder im Willkommens-Dialog auf **Importieren** klicken und
   eine Export-ZIP wählen.
2. **Ein Import ersetzt alle Daten.** Gibt es schon Daten, fragt die App vorher
   nach und nennt Datum und Inhalt des Exports. Alles, was du seit diesem
   Export geändert hast, geht verloren. Ist der Export **älter** als der Stand
   auf diesem Gerät, warnt die App rot und der Knopf heißt **Trotzdem
   importieren**.
3. Während des Imports ist die App gesperrt, ein Fenster zeigt Fortschritt und
   aktuellen Datensatz.
4. Danach zeigt die Statusanzeige „Exportiert“ mit dem Zeitpunkt des
   eingespielten Exports.

Exporte aus jeder Version ab 1.0 lassen sich importieren. Die App wandelt sie
dabei ins aktuelle Format um; so werden etwa die früheren „Areas“ zu
Regionen. Exporte von vor 1.0, etwa mit Notizen als `.md`-Dateien, und
Exporte aus einer neueren Version der App lehnt sie mit einer Meldung ab.

### Mehrere Geräte

Deine Daten liegen in einem Browser auf einem Gerät. Arbeitest du an mehreren
Rechnern, trägst du den Stand per Export und Import hinüber:

1. Am Ende der Sitzung auf Gerät A **Daten exportieren** und die ZIP-Datei in
   einen gemeinsamen Ordner legen, z. B. in OneDrive.
2. Auf Gerät B **zuerst** den neuesten Export **importieren**, dann arbeiten.
3. Am Ende wieder exportieren.

Vergisst du Schritt 2, arbeitest du auf einem alten Stand weiter. Spielst du
später einen älteren Export ein als den Stand auf dem Gerät, warnt die App
vorher.

### Umzug von der lokalen App zur Page

Die Page (<https://justarick.github.io/interactive-maps/>) und eine lokal
gestartete App (<http://localhost:4711>) haben **getrennte Daten**: Jede
Adresse hat ihre eigene Browser-Datenbank. Einmalig umziehen:

1. In der lokalen App **Daten exportieren**.
2. Die Page öffnen und im Willkommens-Dialog **Importieren**.
3. Ab dann nur noch mit der Page arbeiten (oder nur noch lokal, aber nicht
   abwechselnd ohne Export und Import).

### Exporte gut aufbewahren

- **Speicherort wählen:** Stelle im Browser ein, dass er bei jedem Download
  fragt, wo die Datei gespeichert werden soll:
  - **Firefox:** Einstellungen → Allgemein → Dateien und Anwendungen →
    „Jedes Mal nachfragen, wo Dateien gespeichert werden sollen“.
  - **Edge:** Einstellungen → Downloads → „Vor dem Download fragen, wo die
    einzelnen Dateien gespeichert werden sollen“.
  - **Chrome:** Einstellungen → Downloads → „Vor dem Download von Dateien nach
    dem Speicherort fragen“.
- **Eigener Ordner:** Lege die Exporte in einem festen Ordner ab, z. B. in deinem
  OneDrive. Dann liegt eine Kopie auch in der Cloud, und du kommst von anderen
  Rechnern an die Daten.
- **Aufräumen:** Jeder Export ist eine eigene Datei. Lösche ab und zu alte
  Exporte von Hand und behalte z. B. die letzten zehn.

### Wenn der Browser beim Beenden Daten löscht

Manche Browser sind so eingestellt, dass sie beim Beenden alle Website-Daten
löschen. Dann ist die App nach jedem Neustart leer. Du kannst die App von dieser
Regel ausnehmen:

- **Firefox:** Einstellungen → Datenschutz & Sicherheit → Cookies und
  Website-Daten → **Ausnahmen verwalten …** → `http://localhost:4711` eintragen →
  **Erlauben** → Änderungen speichern.
- **Edge:** Einstellungen → Datenschutz, Suche und Dienste → „Wählen Sie aus,
  was bei jedem Schließen des Browsers gelöscht werden soll“ → bei „Cookies und
  andere Websitedaten“ unter **Nicht löschen** `http://localhost:4711` hinzufügen.
- **Chrome:** Einstellungen → Datenschutz und Sicherheit → Drittanbieter-Cookies
  → „Websites, die immer Cookies verwenden dürfen“ → `http://localhost:4711`
  hinzufügen.

Prüfe danach: eine Testkarte anlegen, den Browser ganz schließen, neu starten
und die App öffnen. Die Karte muss noch da sein. Exportieren solltest du
trotzdem: Die Ausnahme schützt nicht vor „Browserdaten löschen“.

## Tastenkürzel

| Taste | Wirkung |
|---|---|
| `Esc` | Zeichnen abbrechen · Gruppe versetzen abbrechen · Dialog schließen · Umbenennen verwerfen · Suchfeld leeren |
| `Enter` | Umbenennen übernehmen · Suchtreffer öffnen |
| `↑` / `↓` | Suchtreffer auswählen |
| `+` / `−` | Karte zoomen (wenn die Karte angeklickt wurde) |
| Rechtsklick auf Polygon-Ecke | Ecke entfernen (im Bearbeiten-Modus) |

## Häufige Fragen

**Die App ist leer, obwohl ich schon Karten angelegt hatte.**
Die Daten sind an Adresse und Browser gebunden. Öffne die App genau unter der
Adresse und im Browser wie zuvor: <https://justarick.github.io/interactive-maps/>
oder, wenn du sie lokal startest, `http://localhost:4711` (`127.0.0.1:4711` zählt
als andere Adresse). Page und lokale App haben getrennte Daten, siehe [Umzug von
der lokalen App zur Page](#umzug-von-der-lokalen-app-zur-page). Ist sie nach jedem Neustart leer, löscht der Browser beim
Beenden seine Daten, siehe [Wenn der Browser beim Beenden Daten
löscht](#wenn-der-browser-beim-beenden-daten-löscht). Deine Inhalte holst du
mit **Importieren** aus deinem letzten Export zurück.

**Warum fragt der Browser beim Schließen, ob ich die Seite verlassen will?**
Weil deine Daten nur im Browser liegen. Die Nachfrage erinnert dich ans
Exportieren, siehe [Warnung beim Schließen](#warnung-beim-schließen).

**`npm start` meldet, dass der Port belegt ist.** (nur bei lokalem Start)
Die App läuft vermutlich schon in einem anderen Terminal. Beende sie dort mit
`Strg + C` oder nutze die laufende Instanz. Der Port ist bewusst fest
eingestellt, damit deine Daten immer unter derselben Adresse liegen.

**Ich finde das Feld für die Kurzbeschreibung beim Marker nicht.**
Es liegt unter der Symbolauswahl. Scrolle im Panel nach unten.

**Kann ich etwas rückgängig machen?**
Während der Bearbeitung verwirft **Abbrechen** alle Änderungen. Gespeicherte
Änderungen und Löschungen lassen sich nicht rückgängig machen. Du kannst aber
einen älteren Export importieren. Er ersetzt alle Daten durch seinen Stand.

**Kann ich meine Karten an andere weitergeben?**
Ja, über einen Export. Bedenke: Er enthält immer alle Karten, und beim
Importieren ersetzt er alle Daten der anderen Person.

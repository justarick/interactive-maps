# Benutzerhandbuch

Dieses Handbuch beschreibt, wie du mit Interactive Maps Karten für deine
Spielwelten verwaltest. Wie du die App installierst und startest, steht in der
[README](../README.md).

- [Grundbegriffe](#grundbegriffe)
- [Der Willkommens-Dialog](#der-willkommens-dialog)
- [Die Übersicht](#die-übersicht)
- [Eine Karte anlegen](#eine-karte-anlegen)
- [Die Kartenansicht](#die-kartenansicht)
- [Ebenen](#ebenen)
- [Marker und Areas anlegen](#marker-und-areas-anlegen)
- [Objekte ansehen und bearbeiten](#objekte-ansehen-und-bearbeiten)
- [Notizen schreiben](#notizen-schreiben)
- [Ein- und Ausblenden](#ein--und-ausblenden)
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
| **Area** | Eine Fläche: Polygon, Rechteck oder Kreis |
| **Objekt** | Oberbegriff für Marker und Areas |
| **Notiz** | Ein Text in Markdown zu einem Objekt |

Ein Objekt kann auf **mehreren Ebenen** gleichzeitig liegen, mindestens auf einer.

## Der Willkommens-Dialog

Wenn du mit der App anfängst, begrüßt sie dich mit einem kurzen Dialog: was die
App macht, wo deine Daten liegen und dass du sie am Ende jeder Sitzung
exportieren solltest. Eine Zeile darunter zeigt den aktuellen Stand, z. B.
„Letzter Export: vor 3 Tagen“ oder „⚠ Noch nie exportiert“.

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
- **Neue Karte:** siehe den folgenden Abschnitt.
- **Daten exportieren** mit Statusanzeige und **Importieren**: siehe
  [Datensicherung](#datensicherung).

Ein Klick auf eine Kachel öffnet die Karte. Im Footer ganz unten stehen links
der Link zu diesem **Handbuch** und rechts die Version der App. Aus dem Handbuch
kommst du mit **← Zurück zur App** dorthin zurück, wo du warst.

## Eine Karte anlegen

1. In der Übersicht auf **Neue Karte** klicken.
2. Ein **Bild** wählen. Gängige Formate wie PNG, JPG und WebP funktionieren, sinnvoll sind Bilder bis etwa 8000 Pixel Kantenlänge.
3. **Name** eingeben (wird aus dem Dateinamen vorgeschlagen) und optional eine **Welt**.
4. **Anlegen**: Die Karte öffnet sich und hat bereits eine Ebene „Ebene 1“.

## Die Kartenansicht

```
┌────────────┬───────────────────────────────┬──────────────┐
│ Seitenleiste│   Werkzeugleiste (oben)        │ Objekt-Panel │
│ - Name,     │                               │ (erscheint,  │
│   Bearbeiten│        Kartenbild             │  wenn ein    │
│ - Daten     │                               │  Objekt aus- │
│   exportieren│                              │  gewählt ist)│
│ - Suche     │                               │              │
│ - Ebenen    │                               │              │
└────────────┴───────────────────────────────┴──────────────┘
```

- **Zoomen** mit dem Mausrad oder den Buttons + / −, **verschieben** durch Ziehen mit der Maus.
- **← Übersicht** führt zurück zur Startseite.

## Ebenen

Die Ebenen stehen in der linken Seitenleiste. Darunter stehen eingerückt die
Objekte, die auf der jeweiligen Ebene liegen.

| Aktion | So geht's |
|---|---|
| Ebene anlegen | **＋** neben „Ebenen“. Neue Ebenen heißen „Ebene 2“, „Ebene 3“ usw. |
| Aktive Ebene wählen | Auf die Ebene klicken. Sie ist dann golden markiert. Neue Objekte werden standardmäßig auf die aktive Ebene gelegt. |
| Umbenennen | Mit der Maus über die Ebene fahren, auf **✎** klicken. **Enter** übernimmt, **Esc** verwirft. |
| Reihenfolge ändern | Am Griff **⠿** ziehen und an der gewünschten Stelle loslassen |
| Auf- und zuklappen | **▾** / **▸** vor dem Namen |
| Ein- und ausblenden | Auge **👁** |
| Löschen | Mit der Maus über die Ebene fahren, auf **🗑** klicken (siehe unten) |

### Ebene löschen

Beim Löschen fragt die App, was mit den Objekten auf der Ebene passieren soll:

- **Inhalte löschen:** Objekte, die **nur** auf dieser Ebene liegen, werden
  gelöscht. Objekte, die zusätzlich auf anderen Ebenen liegen, bleiben dort.
- **Verschieben nach:** Alle Objekte der Ebene kommen auf die gewählte andere Ebene.

Der Dialog nennt die Anzahl der betroffenen Objekte. Unter **Betroffene
Objekte anzeigen** siehst du für jedes Objekt, was mit ihm passiert.

Die **letzte Ebene** einer Karte kann nicht gelöscht werden.

## Marker und Areas anlegen

Die Werkzeugleiste oben auf der Karte hat vier Werkzeuge:

| Werkzeug | Bedienung |
|---|---|
| 📍 **Marker** | Einmal auf die Karte klicken |
| ⬠ **Polygon** | Punkt für Punkt klicken, zum Schließen den **ersten Punkt** erneut anklicken |
| ▭ **Rechteck** | Erste Ecke klicken, dann die gegenüberliegende Ecke klicken |
| ◯ **Kreis** | Mittelpunkt klicken, dann einen Punkt auf dem Rand klicken |

**Esc** bricht das Zeichnen ab. Während du zeichnest, steht neben den Werkzeugen ein Hinweis.

Danach öffnet sich ein Dialog:

- **Name** (Pflicht): Vorgeschlagen werden „Marker“ bzw. „Area“, bei Bedarf
  durchnummeriert („Marker 2“ …). Gibt es den Namen auf der Karte schon,
  erscheint ein Hinweis. Doppelte Namen sind aber erlaubt.
- **Ebenen:** Die aktive Ebene ist vorausgewählt. Mindestens eine Ebene muss
  angehakt bleiben.
- **Anlegen** speichert das Objekt, **Abbrechen** verwirft es.

## Objekte ansehen und bearbeiten

Ein Klick auf ein Objekt, auf der Karte oder in der Seitenleiste, öffnet rechts
das **Objekt-Panel**. Ein Klick in der Seitenleiste fliegt die Karte zusätzlich
zum Objekt.

Das Panel zeigt im **Lesemodus** den Namen, die Ebenen, die gerenderte Notiz und
die Liste **Erwähnt in** (welche anderen Notizen hierher verlinken). Hat ein
Marker eine verlinkte Karte, erscheint der Button **Karte öffnen**.

### Bearbeiten

Ein Klick auf **Bearbeiten** öffnet alle Einstellungen:

| Einstellung | Marker | Area |
|---|:-:|:-:|
| Name | ✓ | ✓ |
| Ebenen | ✓ | ✓ |
| Farbe (Standard: grau) | ✓ | ✓ |
| Namen auf der Karte anzeigen (sonst nur beim Darüberfahren mit der Maus) | ✓ | ✓ |
| Symbol (über 50 Symbole: Burg, Taverne, Höhle, Schatz …) | ✓ | |
| Verlinkte Karte | ✓ | |
| Deckkraft der Füllung | | ✓ |
| Notiz | ✓ | ✓ |

**Position und Form** änderst du direkt auf der Karte, solange der
Bearbeiten-Modus aktiv ist:

- **Marker:** an eine neue Stelle ziehen.
- **Areas:** die Eckpunkte ziehen. Bei Polygonen fügt das Ziehen eines
  Zwischenpunkts eine neue Ecke hinzu, ein Rechtsklick auf eine Ecke entfernt
  sie. Rechtecke bleiben Rechtecke.

**Speichern** übernimmt alle Änderungen, **Abbrechen** verwirft alle,
einschließlich verschobener Positionen. Hast du etwas geändert, fragt die App
vor dem Verwerfen nach. Das gilt auch, wenn du die Seite verlässt oder den Tab
schließt.

Während du ein Objekt bearbeitest, kannst du kein anderes Objekt auswählen,
nichts Neues zeichnen und keine Ebenen löschen.

### Löschen

**Löschen** im Lesemodus entfernt das Objekt samt Notiz. Verlinken andere
Notizen auf das Objekt, nennt der Dialog sie. Diese Links werden danach als
tote Links angezeigt.

## Notizen schreiben

Notizen schreibst du im Bearbeiten-Modus im Feld **Notiz (Markdown)**. Beim
Marker liegt das Feld weiter unten, dafür im Panel nach unten scrollen.

### Markdown-Grundlagen

| Eingabe | Ergebnis |
|---|---|
| `# Überschrift`, `## Unterüberschrift` | Überschriften |
| `**fett**`, `*kursiv*` | **fett**, *kursiv* |
| `- Punkt` | Aufzählung |
| `1. Punkt` | nummerierte Liste |
| `- [ ] offen`, `- [x] erledigt` | Checkliste |
| `> Zitat` | Zitat, z. B. für Vorlesetexte |
| `\| A \| B \|` + `\|---\|---\|` | Tabelle |
| `` `Code` `` | Code |
| `[Text](https://…)` | Link auf eine Webseite |

### Andere Objekte verlinken

1. Im Notiz-Editor **`[[`** tippen.
2. Weitertippen, um die Vorschläge zu filtern. Vorgeschlagen werden Marker und
   Areas **aller** Karten, mit Typ und Kartenname.
3. Mit **Enter** oder per Klick auswählen.

Der Link erscheint im Editor als goldener Chip mit dem Namen des Ziels. Im
Lesemodus springt ein Klick auf den Link zum Ziel. Liegt das Ziel auf einer
anderen Karte, wechselt die App dorthin.

- **Umbenennen** eines Objekts bricht keine Links. Es wird immer der aktuelle Name angezeigt.
- **Tote Links** (das Ziel wurde gelöscht) erscheinen rot und durchgestrichen.
- Unter jeder Notiz listet **Erwähnt in** alle Notizen, die auf dieses Objekt verlinken.

## Ein- und Ausblenden

Mit dem Auge **👁** in der Seitenleiste blendest du Ebenen und einzelne Objekte
ein und aus. Die Einstellung bleibt gespeichert.

Ein Objekt ist auf der Karte sichtbar, wenn

- sein eigenes Auge an ist **und**
- **mindestens eine** seiner Ebenen sichtbar ist.

Beispiel: Ein Marker liegt auf „Städte“ und „Questorte“. Blendest du
„Questorte“ aus, bleibt er sichtbar, weil „Städte“ noch sichtbar ist. Erst wenn
beide Ebenen ausgeblendet sind, verschwindet er.

Objekte, die gerade nicht sichtbar sind, erscheinen in der Seitenleiste grau
und kursiv.

## Suchen

| Wo | Was wird durchsucht |
|---|---|
| **Übersicht** | Alle Karten: Namen und Notizen aller Marker und Areas sowie Kartennamen und Welten. Ist ein Welt-Filter gesetzt, nur diese Welt. |
| **Kartenansicht** (Seitenleiste) | Nur die Marker und Areas dieser Karte |

- Groß- und Kleinschreibung spielen keine Rolle.
- Bei mehreren Wörtern müssen **alle** vorkommen, z. B. findet `burg korvinen`
  nur Objekte, in denen beide Wörter stehen.
- Verlinkte Namen in Notizen werden mitgefunden.
- Treffer im Namen stehen vor Treffern, die nur in der Notiz vorkommen. Ein
  Textausschnitt zeigt die Fundstelle, die Suchbegriffe sind hervorgehoben.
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
- **Bild austauschen:** Ein neues Bild wählen. Marker und Areas behalten ihre
  Position **relativ zum Bild**. Eine höher aufgelöste Version derselben Karte
  passt daher ohne Nacharbeit. Weicht das **Seitenverhältnis** ab, warnt der
  Dialog, weil Objekte dann gegenüber dem Bildinhalt verrutschen.
- **Karte löschen:** Löscht die Karte mit Bild, Ebenen, Objekten und Notizen.
  Der Dialog nennt
  - Notizen auf **anderen** Karten, die auf Objekte dieser Karte verlinken.
    Sie werden zu toten Links.
  - Marker anderer Karten, die diese Karte als „verlinkte Karte“ eingetragen
    haben. Diese Verknüpfung wird entfernt.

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

Die ZIP-Datei enthält die Kartenbilder im Original, die Karten- und
Objektdaten sowie jede Notiz als eigene `.md`-Datei, die du mit jedem
Texteditor lesen kannst.

Während des Exports ist die App gesperrt. Ein Fenster zeigt den Fortschritt und
den Datensatz, der gerade exportiert wird, z. B. „Westmark · Notiz „Rabenfels““.

Bei dem Button zeigt die **Statusanzeige**, ob deine Daten exportiert sind (in
der Übersicht darunter, in der Seitenleiste daneben):

| Anzeige | Bedeutung |
|---|---|
| ✓ Exportiert vor 2 Std. | Seit dem letzten Export hat sich nichts geändert. |
| ⚠ Nicht exportierte Änderungen | Seit dem letzten Export hast du etwas geändert. |
| ⚠ Noch nie exportiert | Es gibt Daten, aber noch keinen Export. |

Als Änderung zählt alles, was die Darstellung der Karten verändert: Karten,
Ebenen, Objekte und Notizen anlegen, bearbeiten oder löschen sowie Objekte oder
Ebenen ein- und ausblenden. Die Reihenfolge der Ebenen und die aktive Ebene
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
   Export geändert hast, geht verloren.
3. Während des Imports ist die App gesperrt, ein Fenster zeigt Fortschritt und
   aktuellen Datensatz.
4. Danach zeigt die Statusanzeige „Exportiert“ mit dem Zeitpunkt des
   eingespielten Exports.

Auch ältere Exporte und Exporte einzelner Karten aus früheren Versionen lassen
sich importieren. Sie ersetzen dann ebenfalls alle Daten.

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
| `Esc` | Zeichnen abbrechen · Dialog schließen · Umbenennen verwerfen · Suchfeld leeren |
| `Enter` | Umbenennen übernehmen · Suchtreffer öffnen · Vorschlag im Notiz-Editor übernehmen |
| `↑` / `↓` | Suchtreffer bzw. Vorschläge im Notiz-Editor auswählen |
| `[[` | Im Notiz-Editor: Objekt verlinken |
| Rechtsklick auf Polygon-Ecke | Ecke entfernen (im Bearbeiten-Modus) |

## Häufige Fragen

**Die App ist leer, obwohl ich schon Karten angelegt hatte.**
Die Daten sind an Adresse und Browser gebunden. Öffne die App genau unter
`http://localhost:4711` im selben Browser wie zuvor. `127.0.0.1:4711` zählt als
andere Adresse. Ist sie nach jedem Neustart leer, löscht der Browser beim
Beenden seine Daten, siehe [Wenn der Browser beim Beenden Daten
löscht](#wenn-der-browser-beim-beenden-daten-löscht). Deine Inhalte holst du
mit **Importieren** aus deinem letzten Export zurück.

**Warum fragt der Browser beim Schließen, ob ich die Seite verlassen will?**
Weil deine Daten nur im Browser liegen. Die Nachfrage erinnert dich ans
Exportieren, siehe [Warnung beim Schließen](#warnung-beim-schließen).

**`npm start` meldet, dass der Port belegt ist.**
Die App läuft vermutlich schon in einem anderen Terminal. Beende sie dort mit
`Strg + C` oder nutze die laufende Instanz. Der Port ist bewusst fest
eingestellt, damit deine Daten immer unter derselben Adresse liegen.

**Ich finde das Notizfeld beim Marker nicht.**
Es liegt unter der Symbolauswahl. Scrolle im Panel nach unten.

**Kann ich etwas rückgängig machen?**
Während der Bearbeitung verwirft **Abbrechen** alle Änderungen. Gespeicherte
Änderungen und Löschungen lassen sich nicht rückgängig machen. Du kannst aber
einen älteren Export importieren. Er ersetzt alle Daten durch seinen Stand.

**Kann ich meine Karten an andere weitergeben?**
Ja, über einen Export. Bedenke: Er enthält immer alle Karten, und beim
Importieren ersetzt er alle Daten der anderen Person.

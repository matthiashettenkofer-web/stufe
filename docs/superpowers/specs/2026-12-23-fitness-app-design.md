# Entwurf: Ernährungs- und Fitness-App (Arbeitstitel „Stufe“)

Stand: 23.12.2026 · Status: vom Nutzer freigegeben, danach um Übungsbilder ergänzt

Kennzeichnung: **[Wunsch]** = vom Nutzer gesagt, **[Vorschlag]** = Entscheidung des Entwicklers, änderbar.

## 1. Ziel und Grund

Eine App ersetzt Yazio und ergänzt, was dort fehlt. **[Wunsch]**

- Kein Abo mehr (bisher 25 € im Jahr).
- Essen, Gewicht, Intervallfasten und Training an einem Ort.
- Eigene Übungen und eigene Trainingspläne.
- Professionell, schlicht, elegant, viel Inhalt, stark konfigurierbar.
- Läuft auf dem iPhone, ohne App Store und Entwicklerkonto.

**Erfolg heißt:** Yazio kann nach Etappe 1 gekündigt werden, ohne dass im Alltag etwas Wichtiges fehlt.

**Nicht im Umfang [Vorschlag]:** Mehrbenutzer, Anmeldung, soziale Funktionen, Cloud-Sync, Foto-Erkennung von Essen, Android-Optimierung.

**Darf nicht passieren:** Datenverlust; Eintragen dauert länger als in Yazio; laufende Kosten; Gesundheitsdaten auf GitHub.

## 2. Gewählter Weg

| Weg | Vorteil | Nachteil | Ergebnis |
|---|---|---|---|
| A: Web-App (PWA) auf GitHub Pages + Kurzbefehl | kostenlos, dauerhaft installiert | Health nur per Fingertipp | **vom Nutzer gewählt** |
| B: Native App über Xcode | direkter Health-Zugriff | Mac nötig, Ablauf nach 7 Tagen | verworfen |

## 3. Bereiche

Fünf Tabs unten: Heute, Essen, Fasten, Training, Verlauf. Einstellungen über ein Symbol oben rechts.

### 3.1 Heute
- Karten: Restkalorien, Makros, Fasten-Timer, Gewicht, heutiges Training, Wasser.
- Jede Karte ist verschiebbar und ausblendbar.
- Schnelleintrag für Essen, Gewicht und Wasser mit höchstens zwei Tipps bis zur Eingabe.

### 3.2 Essen
- Tagebuch mit frei benennbaren Mahlzeiten (Standard: Frühstück, Mittag, Abend, Snacks).
- Hinzufügen per Barcode, Suche, Favoriten, „Zuletzt“, eigenes Lebensmittel, Rezept oder reine Kalorienzahl.
- Mengen in g, ml, Portion oder Stück. Die letzte Menge je Lebensmittel wird vorgeschlagen.
- Mahlzeit oder ganzen Tag kopieren.
- Rezepte: Zutaten plus Portionszahl ergeben Nährwerte je Portion.
- Barcode unbekannt: Formular für ein eigenes Lebensmittel öffnet sich, der Code ist schon eingetragen.
- Tagebucheinträge speichern die Nährwerte als Kopie. Spätere Änderungen am Lebensmittel verändern alte Tage nicht.
- Nährwerte: kcal, Eiweiß, Kohlenhydrate, Fett; zusätzlich Zucker, gesättigte Fette, Ballaststoffe, Salz, falls vorhanden. Fehlende Werte erscheinen als „keine Angabe“, nie als 0.

**Datenquellen**
1. Eigene Lebensmittel und bereits genutzte Produkte (lokal, offline, stehen in der Suche oben).
2. Unverpacktes (Apfel, Reis, Hähnchen): Bundeslebensmittelschlüssel 4.0 mit über 7.100 Lebensmitteln, seit 15.12.2025 kostenlos. Vor dem Einbau sind die Nutzungsbedingungen zur Weitergabe zu prüfen. Erlauben sie es nicht, wird USDA FoodData Central mit deutschen Namen für eine Auswahl gängiger Lebensmittel genutzt.
3. Verpacktes: Open Food Facts, live abgefragt und danach lokal gespeichert. Limit: 15 Produktabfragen pro Minute. Die Textsuche startet deshalb erst beim Bestätigen, nicht bei jedem Buchstaben. Quellen- und Lizenzhinweis steht in den Einstellungen.

### 3.3 Gewicht und Kalorienziel
- Gewichtseintrag mit Datum, optional Körperfett und Umfänge (Bauch, Brust, Arm, Bein, eigene).
- Diagramm mit Einzelwerten und geglättetem Trend.
- Zielrechnung: Grundumsatz nach Mifflin-St Jeor × Aktivitätsfaktor − Defizit aus gewünschtem Tempo (7.700 kcal je kg).
- Tempo wählbar bis höchstens 1 % des Körpergewichts pro Woche.
- Liegt das Ergebnis unter dem Grundumsatz, zeigt die App einen deutlichen Hinweis und schlägt ein langsameres Tempo vor.
- Kalorien und Makros sind manuell überschreibbar, auch je Wochentag.
- Aktivkalorien aus Health erhöhen das Tagesbudget nur, wenn das eingeschaltet wird (Standard: aus).

### 3.4 Fasten
- Pläne: 14:10, 16:8, 18:6, 20:4, 5:2, eigener Plan mit freien Zeiten je Wochentag.
- Bei 5:2 gelten an Fastentagen eigene Kalorienziele.
- Start und Ende per Tipp, nachträglich korrigierbar. Der Timer rechnet mit gespeicherten Zeitpunkten und stimmt daher auch nach dem Schließen der App.
- Verlauf: Dauer, Serie, Erfolgsquote. Keine medizinischen Versprechen zu „Fastenphasen“.
- **Grenze:** Eine Web-App ohne eigenen Server kann bei geschlossener App keine Mitteilung auslösen. Ersatz: Ein Kurzbefehl stellt auf Tipp einen iPhone-Wecker auf das Fastenende.

### 3.5 Training
- **Übungsbibliothek** mit Kategorie, Muskelgruppe, Gerät und selbst geschriebener deutscher Anleitung.
- **Eigene Übungen [Wunsch]:** Name, Beschreibung, Kategorie, Messart (Wiederholungen, Wiederholungen + Gewicht, Zeit, Strecke), optional Foto und Link.
- **Eigene Progressionen [Vorschlag]:** Der Nutzer kann eigene Stufenleitern mit Zielwerten anlegen.
- **Eigene Trainingspläne [Wunsch]:** Einheiten mit Übungen, Sätzen, Zielwerten, Pausen, Supersätzen und Zirkeln, zugeordnet zu Wochentagen oder einer festen Reihenfolge.
- **Trainingsmodus:** große Bedienflächen, letzter Wert als Vorschlag, Pausentimer mit Ton, Bildschirm bleibt an, Abbruch und Fortsetzen ohne Datenverlust.
- **Kettlebell:** Swing (beidhändig, einarmig), Goblet Squat, Turkish Get-up, Clean, Press, Clean & Press, Snatch, Rudern, Kreuzheben, Front Squat, Windmill, Halo, Farmer's Walk, Suitcase Carry, Ausfallschritt, High Pull, Push Press, Floor Press, Thruster, Figure 8. Eigene Kugelgewichte einstellbar. Zeitmodi: EMOM (jede Minute ein Satz), AMRAP (so viele Runden wie möglich), Intervalle.
- **Mitgelieferte Pläne:** drei Kettlebell-Pläne und zwei Körpergewichtspläne, selbst zusammengestellt, kopierbar und änderbar.

**Stufen nach Convict Conditioning [Wunsch]**

| Stufe | Liegestütz | Kniebeuge | Klimmzug | Beinheben | Brücke | Handstand-Liegestütz |
|---|---|---|---|---|---|---|
| 1 | Wand | Schulterstand | Vertikal | Knie anziehen | Kurz | Kopfstand an der Wand |
| 2 | Erhöht | Klappmesser | Horizontal | Knieheben liegend | Gerade | Krähe |
| 3 | Auf Knien | Gestützt | Klappmesser | Gebeugt liegend | Schräg | Handstand an der Wand |
| 4 | Halb | Halb | Halb | Frosch liegend | Kopfbrücke | Halb |
| 5 | Voll | Voll | Voll | Gestreckt liegend | Halb | Voll |
| 6 | Eng | Eng | Eng | Knieheben hängend | Voll | Eng |
| 7 | Ungleich | Ungleich | Ungleich | Gebeugt hängend | Wand abwärts | Ungleich |
| 8 | Halb einarmig | Halb einbeinig | Halb einarmig | Frosch hängend | Wand aufwärts | Halb einarmig |
| 9 | Hebel | Einbeinig gestützt | Einarmig gestützt | Teilweise gestreckt hängend | Schließend | Hebel |
| 10 | Einarmig | Einbeinig | Einarmig | Gestreckt hängend | Stand zu Stand | Einarmig |

- Die Tabelle stammt aus Trainingswissen und wird vom Nutzer mit dem Buch abgeglichen.
- Jede Stufe hat drei Zielwerte (Einstieg, Mittel, Aufstieg), alle editierbar. Mitgeliefert werden eigene Startwerte, nicht die des Buchs.
- Wird das Aufstiegsziel in zwei Einheiten hintereinander erreicht, schlägt die App die nächste Stufe vor. Der Nutzer entscheidet, Rückstufung geht jederzeit.
- Keine Texte oder Bilder aus dem Buch.

**Bilder der Übungen [Wunsch]**

- Jede mitgelieferte Übung und jede der 60 Stufen bekommt ein Bild mit Start- und Endposition, in der Detailansicht als ruhige Bewegung zwischen beiden. Bei „Bewegung reduzieren“ in iOS stehen beide Positionen nebeneinander.
- **[Vorschlag]** Eigene Vektorzeichnungen in einheitlichem Stil. Jede Pose wird als Satz von Gelenkpunkten gespeichert und von einer gemeinsamen Zeichenfunktion dargestellt. Das passt zu hell und dunkel, funktioniert offline und braucht wenig Speicher.
- Verworfen: Fotos aus free-exercise-db. Das Projekt warnt selbst, die Bilder nicht als gemeinfrei anzusehen: https://github.com/yuhonas/free-exercise-db
- Zu jeder Übung, auch zu mitgelieferten, kann der Nutzer eigene Fotos hinterlegen. Sie bleiben auf dem iPhone und sind im Backup enthalten.
- In Etappe 0 gibt der Nutzer den Zeichenstil anhand von vier Beispielen frei, bevor alle Bilder entstehen.

### 3.6 Verlauf
- Gewichtstrend, Kalorien und Makros gegen Ziel, Fastenserie, Trainingsvolumen, Bestwerte, aktuelle Stufen.
- Zeiträume: Woche, Monat, 3 Monate, Jahr, alles.

## 4. Apple Health über Kurzbefehle

- **App → Health:** Ein Tipp startet den Kurzbefehl per Link und übergibt neue Kalorien-, Makro- und Gewichtswerte. Danach fragt die App „Hat es geklappt?“, weil sie keine Rückmeldung bekommt. Erst bei Ja gelten die Werte als gesendet. So entstehen keine Doppelzählungen.
- Werden bereits gesendete Einträge geändert, weist die App darauf hin, dass Health von Hand zu korrigieren ist.
- **Health → App:** Ein zweiter Kurzbefehl kopiert Gewicht und Aktivkalorien als Text. „Einfügen“ übernimmt sie nach einer Vorschau. Doppelte Werte (gleicher Tag, gleicher Wert) werden übersprungen.
- Der Nutzer legt die Kurzbefehle einmalig nach einer bebilderten Schritt-für-Schritt-Anleitung an.
- **Offen bis zum Test in Etappe 0:** ob alle Werte geschrieben werden können. Scheitert es, entfällt nur dieser Abschnitt.

## 5. Daten und Sicherheit

- Alle persönlichen Daten liegen nur auf dem iPhone (IndexedDB, die Datenbank des Browsers). Die App fordert dauerhaften Speicher an.
- Ins öffentliche Repository kommen nur Programmcode, Lebensmitteldaten und Übungstexte.
- Backup: vollständiger Export als Datei über das Teilen-Menü, etwa in iCloud Drive. Import mit Vorschau. Erinnerung standardmäßig alle 7 Tage.
- Zusätzlich CSV-Export für Gewicht, Essen und Training.
- Nach außen gehen nur Barcodes und Suchbegriffe an Open Food Facts. Kein Tracking.
- Jede Änderung der Datenstruktur erhält eine getestete Migration.

## 6. Gestaltung

- Ruhig und präzise: viel Weißraum, klare Zahlen, eine Akzentfarbe, hell und dunkel nach Systemeinstellung.
- Keine Farbverläufe, keine Emojis als Symbole, keine Werbung, keine Motivationssprüche.
- Bedienbar mit einer Hand, Tippflächen mindestens 44 px, ausreichende Kontraste.
- Vor dem Bau der Oberfläche sieht der Nutzer klickbare Muster von Heute, Essen und Trainingsmodus und gibt die Richtung frei.

**Konfigurierbar:** Tabs und Karten, Mahlzeiten, sichtbare Nährwerte, Ziele, Einheiten, Fastenplan, Pausenzeiten, Kugelgewichte, Akzentfarbe, Wochenstart, Backup-Erinnerung.

## 7. Technik [Vorschlag]

- TypeScript, React, Vite; Dexie für IndexedDB; ZXing (WebAssembly) für den Barcode-Scan, da er in Safari verlässlich funktionieren muss.
- Service Worker: App startet und funktioniert offline, außer bei neuen Produktabfragen.
- Rechenlogik (Ziele, Fasten, Progression, Nährwerte, Import) getrennt von der Oberfläche und testgetrieben entwickelt.
- Automatische Tests für die Hauptabläufe, danach automatische Veröffentlichung auf GitHub Pages.
- Fehlerfälle: kein Netz, kein Kamerazugriff, unbekannter Barcode, defekte Backup-Datei und voller Speicher haben jeweils eine verständliche Meldung und einen Ausweg.

## 8. Etappen

| Etappe | Inhalt | Fertig, wenn |
|---|---|---|
| 0 | Test auf dem iPhone: Installation, Barcode-Scan, beide Health-Kurzbefehle; klickbare Muster; vier Übungsbilder als Stilprobe | Nutzer bestätigt Funktion und Aussehen |
| 1 | Heute, Essen, Gewicht, Kalorienziel, Fasten, Backup, Einstellungen | Yazio ist ersetzbar |
| 2 | Training: Bibliothek, eigene Übungen und Pläne, Kettlebell, 6 × 10 Stufen, alle Übungsbilder, Trainingsmodus | Eine ganze Trainingswoche läuft über die App |
| 3 | Verlauf, Health-Abgleich, CSV-Export, Feinschliff | Alle Bereiche dieses Entwurfs sind nutzbar |

Jede Etappe bekommt einen eigenen Umsetzungsplan.

## 9. Quellen

- Kurzbefehle per Link: https://support.apple.com/guide/shortcuts/apd624386f42/ios
- Ablauf ohne Bezahlkonto: https://developer.apple.com/support/compare-memberships
- GitHub Pages: https://docs.github.com/en/get-started/learning-about-github/githubs-plans
- Bundeslebensmittelschlüssel 4.0: https://heise.de/-11123877
- Open Food Facts API: https://openfoodfacts.github.io/openfoodfacts-server/api
- Mitteilungen in Web-Apps: https://developer.apple.com/forums/thread/786844
- Übungsstufen, Mifflin-St Jeor, 7.700 kcal je kg: Trainingswissen, nicht per Websuche geprüft.

# Kurzbefehle für Apple Health

**Bitte zuerst lesen:** Diese Anleitung wurde noch **nicht auf einem iPhone geprüft**. Die Namen der Aktionen, Messarten und Knöpfe können je nach iOS-Version leicht abweichen. Wenn du eine Aktion nicht findest, suche unten in der App „Kurzbefehle“ nach einem Teil des Namens.

Eine Web-App darf nicht direkt auf Apple Health zugreifen. Deshalb legst du einmalig zwei Kurzbefehle an:

- **Stufe an Health** schreibt Kalorien, Eiweiß, Kohlenhydrate, Fett und Gewicht aus Stufe in Health.
- **Health an Stufe** kopiert Gewicht und Aktivkalorien aus Health, damit du sie in Stufe einfügen kannst.

Die Namen müssen genau so lauten, mit denselben Groß- und Kleinbuchstaben.

So legst du einen Kurzbefehl an: App „Kurzbefehle“ öffnen, oben rechts auf **+** tippen, den Namen oben antippen und über „Umbenennen“ ändern. Aktionen fügst du über das Suchfeld unten hinzu. Ein blau hinterlegtes Wort in einer Aktion kannst du antippen und ändern.

## Kurzbefehl 1: Stufe an Health

Stufe übergibt dem Kurzbefehl einen Text wie diesen. Er enthält nur die Werte, die du ausgefüllt hast. Die Zahlen haben hier einen Punkt, das ist richtig so.

```
{"date":"2026-01-02","kcal":640,"protein":32,"carbs":70,"fat":21,"weightKg":82.4}
```

### Anfang

1. Lege einen neuen Kurzbefehl an und nenne ihn `Stufe an Health`.
2. Füge die Aktion **Wörterbuch aus Eingabe abrufen** hinzu.
3. Tippe in der Aktion auf das Eingabefeld und wähle **Kurzbefehleingabe**.
4. Füge die Aktion **Wörterbuchwert abrufen** hinzu.
5. Stelle sie so ein: **Wert** für Schlüssel `date` in **Wörterbuch**.
6. Füge die Aktion **Daten aus Eingabe abrufen** hinzu. Sie macht aus dem Text ein Datum. Als Eingabe nimmt sie den Wörterbuchwert aus Schritt 5.

### Kalorien

Wichtig: Nicht jeder Wert ist immer dabei. Deshalb wird nur protokolliert, wenn der Wert vorhanden ist.

7. Füge die Aktion **Wörterbuchwert abrufen** hinzu.
8. Trage als Schlüssel `kcal` ein.
9. Tippe auf die Quelle der Aktion und wähle das **Wörterbuch** aus Schritt 2. Nimm nicht das Datum, das die App vielleicht vorschlägt.
10. Füge die Aktion **Wenn** hinzu.
11. Stelle sie so ein: Wenn **Wörterbuchwert** (aus Schritt 8) **hat einen beliebigen Wert**.
12. Füge die Aktion **Health-Messung protokollieren** hinzu und ziehe sie zwischen **Wenn** und **Sonst** (oder **Ende Wenn**).
13. Wähle als Art **Nahrungsenergie** und als Einheit **kcal**.
14. Tippe auf das Feld für den Wert und wähle den **Wörterbuchwert** aus Schritt 8.
15. Tippe auf das Datum (eventuell erst auf „Mehr anzeigen“) und wähle **Daten** aus Schritt 6.

Der Teil **Sonst** bleibt leer.

### Eiweiß, Kohlenhydrate, Fett und Gewicht

16. Wiederhole die Schritte 7 bis 15 unterhalb von **Ende Wenn** viermal, mit diesen Angaben:

| Schlüssel | Art in Health | Einheit |
|---|---|---|
| `protein` | Protein (oder Eiweiß) | g |
| `carbs` | Kohlenhydrate | g |
| `fat` | Gesamtfett (oder Fett) | g |
| `weightKg` | Gewicht | kg |

Die Schlüssel müssen genau so geschrieben sein, auch das große K in `weightKg`.

### Erster Test

17. Öffne Stufe, dann „Apple Health“.
18. Lass bei Kalorien die **1** stehen, lass die anderen Felder leer und tippe auf **An Health senden**.
19. Beim ersten Mal fragt das iPhone, ob der Kurzbefehl in Health schreiben darf. Erlaube es.
20. Sieh in der App „Health“ unter Nahrungsenergie nach, ob 1 kcal angekommen ist.
21. Wechsle zurück zu Stufe und beantworte „Hat es geklappt?“. Startet Stufe dabei mit der Übersicht, öffne „Apple Health“ noch einmal. Die Frage steht dann dort.
22. Leere danach das Feld Kalorien, damit nicht noch eine 1 geschrieben wird. Teste dann ein Gewicht mit Komma, zum Beispiel 82,4, und prüfe, ob in Health wirklich 82,4 steht und nicht 824 oder 82.

## Kurzbefehl 2: Health an Stufe

Der Kurzbefehl kopiert Text in dieser Form, eine Zeile je Wert:

```
gewicht;2026-01-02;82,4
aktiv;2026-01-02;512
```

Bei Gewicht und Aktivkalorien beginnt die Zeile mit `gewicht` oder `aktiv`, dann folgen Datum (Jahr-Monat-Tag) und Wert, getrennt durch Semikolon.

### Gewicht

1. Lege einen neuen Kurzbefehl an und nenne ihn `Health an Stufe`.
2. Füge die Aktion **Health-Messungen suchen** hinzu.
3. Stelle als Art **Gewicht** ein.
4. Füge den Filter **Startdatum ist in den letzten 7 Tagen** hinzu.
5. Füge die Aktion **Wiederholen mit jedem** hinzu. Sie wiederholt über die Health-Messungen.
6. Füge in die Wiederholung die Aktion **Datum formatieren** ein.
7. Wähle als Datum das **Wiederholungsobjekt**, dort die Eigenschaft **Startdatum**.
8. Stelle das Datumsformat auf **Eigenes** und trage `yyyy-MM-dd` ein (große M, kleine y und d).
9. Füge in die Wiederholung die Aktion **Zahl runden** ein.
10. Wähle als Zahl das **Wiederholungsobjekt**, dort die Eigenschaft **Wert**, und runde auf **Zehntel**.
11. Füge in die Wiederholung die Aktion **Text** ein.
12. Schreibe `gewicht;`, setze die Variable **Formatiertes Datum** ein, schreibe `;` und setze die Variable **Gerundete Zahl** ein.
13. Füge nach **Ende Wiederholen** die Aktion **Text kombinieren** hinzu.
14. Kombiniere die **Wiederholungsergebnisse** mit **Neue Zeilen**.

### Aktivkalorien

15. Füge die Aktion **Health-Messungen suchen** hinzu.
16. Stelle als Art **Aktivenergie** ein (eventuell „Aktivitätsenergie“).
17. Füge den Filter **Startdatum ist in den letzten 7 Tagen** hinzu.
18. Stelle **Gruppieren nach** auf **Tag**. Ohne diesen Schritt kommen viele kleine Einzelwerte statt einer Summe pro Tag.
19. Wiederhole die Schritte 5 bis 14 für diese Messungen. Schreibe dabei `aktiv;` statt `gewicht;` und runde auf die **Einerstelle**.

### Zusammenfügen und kopieren

20. Füge die Aktion **Text** hinzu.
21. Setze in die erste Zeile den **Kombinierten Text** vom Gewicht.
22. Setze in die zweite Zeile den **Kombinierten Text** von den Aktivkalorien. Achte darauf, die richtige der beiden Variablen zu wählen.
23. Füge die Aktion **Text ersetzen** hinzu.
24. Trage bei „Suchen nach“ genau `\.(?=\d{3}(?!\d))` ein.
25. Lass „Ersetzen durch“ leer.
26. Tippe in der Aktion auf den Pfeil und schalte **Regulärer Ausdruck** ein. So verschwinden Tausenderpunkte: aus `1.234` wird `1234`.
27. Als Eingabe nimmt die Aktion den **Text** aus Schritt 20.
28. Füge die Aktion **In die Zwischenablage kopieren** hinzu, mit dem **Aktualisierten Text** als Eingabe.

### Erster Test

29. Starte den Kurzbefehl mit dem Wiedergabe-Knopf und erlaube den Zugriff auf Health.
30. Öffne Stufe, dann „Apple Health“, und tippe auf **Aus Health einfügen**. Zeigt das iPhone „Einsetzen“ an, tippe darauf.
31. Prüfe die Vorschau, bevor du auf **Übernehmen** tippst. Bei Aktivkalorien darf je Tag nur eine Zeile stehen. Der heutige Tag ist noch nicht vollständig.

Zeigt Stufe „Nicht lesbare Zeilen“, vergleiche sie mit dem Beispiel oben. Das Gewicht muss in Health in Kilogramm angezeigt werden.

Wenn sich die Zwischenablage nicht lesen lässt, tippe lange in das Feld „Text aus dem Kurzbefehl“, wähle „Einsetzen“ und tippe auf **Text prüfen**.

## Testwerte in Health löschen

1. Öffne die App **Health**.
2. Suche die Messart, zum Beispiel **Nahrungsenergie** oder **Gewicht**.
3. Scrolle nach unten und tippe auf **Alle Daten anzeigen**.
4. Wische den Testeintrag nach links und tippe auf **Löschen**.
5. Wiederhole das für jede Messart, in die du Testwerte geschrieben hast.

## Noch auf dem iPhone zu prüfen

- Ob sich alle fünf Werte in Health schreiben lassen.
- Ob die Namen der Aktionen und Messarten so stimmen.
- Ob das Komma beim Gewicht in beide Richtungen erhalten bleibt.
- Ob „Gruppieren nach Tag“ eine Summe pro Tag liefert.

# Änderungsbericht Workshop W2 (Beispiel, simuliert)

> **Simuliert.** Alle Rückmeldungen in diesem Beispiel sind skriptgesteuert erzeugt (keine echten Kinder, keine echte Schule). Sie liefen trotzdem den echten Weg: über die Schnittstelle der App in die Datenbank, als CSV aus der Lehrkräfte-Ansicht, dann durch `tools/aenderungsbericht.js`. Der Bericht zeigt, wie ein echter aussieht.

**Stand der App:** W2 (Vergleich mit W1)  **Antworten:** 96 zu 12 Spielen  **Erstellt:** 09.12.2026  **Freigabe des Auftraggebers:** offen

Kurz: Teil A rechnet das Werkzeug aus den Rückmeldungen der App; Teil B ist ein Entwurf nach festen Regeln, den das Team prüft und um Beobachtungsbögen und Ideenkarten ergänzt. Der Auftraggeber gibt den Bericht frei, spätestens fünf Werktage nach dem Workshop.

## Teil A: Rückmeldungen aus der App

| Spiel | Antworten | verstanden | Spaß | zu schwer | zu leicht | verstanden zu W1 |
|---|---|---|---|---|---|---|
| bastei/1 Die Brücke im Nebel | 8 | 88 % | 63 % | 13 % | 13 % | = +0 (88 → 88) |
| bastei/2 Wie tief geht es hinunter? | 8 | 88 % | 63 % | 25 % | 0 % | ▲ +25 (63 → 88) |
| bastei/3 Eine Bahn auf die Bastei? | 8 | 75 % | 88 % | 13 % | 38 % | ▼ -25 (100 → 75) |
| bautzen/1 Zwei Namen für eine Stadt | 8 | 88 % | 88 % | 25 % | 0 % | ▲ +13 (75 → 88) |
| bautzen/2 Spurensuche am Reichenturm | 8 | 100 % | 88 % | 13 % | 25 % | ▲ +12 (88 → 100) |
| bautzen/3 Wie schief ist der Turm? | 8 | 100 % | 63 % | 0 % | 13 % | = +0 (100 → 100) |
| frauenkirche/1 Spurensuche an der Kuppel | 8 | 88 % | 88 % | 13 % | 0 % | = +0 (88 → 88) |
| frauenkirche/2 Die Geschichte der Kirche | 8 | 75 % | 88 % | 0 % | 63 % | = +0 (75 → 75) |
| frauenkirche/3 Ruine oder Wiederaufbau? | 8 | 88 % | 88 % | 13 % | 13 % | ▲ +13 (75 → 88) |
| goeltzschtal/1 Wie viele Ziegel? | 8 | 75 % | 75 % | 0 % | 38 % | ▼ -13 (88 → 75) |
| goeltzschtal/2 Die Brücke aus der Luft | 8 | 88 % | 63 % | 0 % | 0 % | = +0 (88 → 88) |
| goeltzschtal/3 Vom Lehm zum Ziegel | 8 | 63 % | 75 % | 13 % | 0 % | = +0 (63 → 63) |

## Teil B: Entscheidungen (Entwurf nach Regeln, vom Team zu prüfen)

| Nr. | Quelle | Spiel | Befund | Entscheidung | Grund | Priorität | Zielstand | Verknüpfung | Erledigt |
|---|---|---|---|---|---|---|---|---|---|
| W2-01 | App | goeltzschtal/3 Vom Lehm zum Ziegel | nur 63 % verstanden, zum vorigen Stand +0 Punkte: die Änderung hat nicht gewirkt | umsetzen | nicht besser als im vorigen Stand: neue Fassung des Spiels statt weiterer Korrektur (Teil D) | hoch | nächster Stand | (Commit) | ☐ |
| W2-02 | App | frauenkirche/2 Die Geschichte der Kirche | 63 % „zu leicht“ | später | Lernziel erreicht; schwerere Stufe für Klasse 7–8 nach den Spielen mit Verständnisproblemen | niedrig | nach Absprache | (Commit) | ☐ |
| W2-B… | Beobachtung | | (aus den Beobachtungsbögen, von Hand) | | | | | | ☐ |
| W2-K… | Ideenkarte | | (aus den Ideenkarten mit Klebepunkten, von Hand) | | | | | | ☐ |

Regeln des Entwurfs: unter 70 % „verstanden“ → umsetzen, hoch; dabei nicht besser als im vorigen Stand → neue Fassung; ab 40 % „zu schwer“ → umsetzen, mittel; ab 50 % „zu leicht“ → später, niedrig; ab 30 % „kein Spaß“ → umsetzen, mittel; Spiele mit weniger als 3 Antworten ohne Befund. Bei Widerspruch: verstanden und barrierefrei vor Lernziel vor Spaß vor Komfort.

## Teil D: Wirkt die Iteration?

„Verstanden“ über alle Spiele: 82 % (W1) → 84 % (W2); 4 Spiele besser, 2 schlechter, 6 gleich (± 2 Punkte).

---

Erzeugt mit `node tools/aenderungsbericht.js nachweis/2026-12-09-workshop/rueckmeldungen.csv --workshop W2 --simuliert`. Vorlage und Regeln: [AENDERUNGSBERICHT-VORLAGE.md](AENDERUNGSBERICHT-VORLAGE.md).

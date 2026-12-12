# Änderungsbericht Workshop W__ (Vorlage)

Kurz: Der Bericht führt **jede** Rückmeldung eines Workshops mit Entscheidung, Grund, Priorität und Zielstand. Er
ist spätestens **fünf Werktage** nach dem Workshop fertig; der Auftraggeber gibt ihn frei. Teil A füllt
das Werkzeug der vollen Fassung aus den Rückmeldungen (öffentlich bis Commit `04707d5`), oder man füllt ihn von Hand aus der CSV; Teil B und C trägt die Moderation ein.

**Workshop:** W__, __.__.____, vor Ort / online  **Stand der App:** ______  **Fokusgruppe:** __ Lernende, __ Lehrkräfte
**Erstellt:** __.__.____  **Freigegeben vom Auftraggeber:** __.__.____ (Name, Funktion)

## Regeln

- Jede Zeile bekommt eine Entscheidung: **umsetzen**, **später** oder **nicht**. „Später“ und „nicht“ immer mit Grund.
- Widersprechen sich Wünsche, gilt: **verstanden und barrierefrei** vor **Lernziel** vor **Spaß** vor **Komfort**. Bei
  Gleichstand stimmt die Fokusgruppe ab, der Auftraggeber entscheidet.
- Wünsche, die den Vertrag oder die Leistungsbeschreibung berühren: „nicht“ mit Grund oder „Ihre Entscheidung“; nichts
  wird stillschweigend erweitert.
- Jede umgesetzte Änderung verweist auf ihren Eintrag im Repository (Commit oder Merge Request).

## Teil A: Rückmeldungen aus der App (je Spiel, ohne Namen)

Aus `rueckmeldungen.csv` (Lehrkräfte-Ansicht, Knopf „Rückmeldungen als CSV“):

```
node tools/aenderungsbericht.js rueckmeldungen.csv --workshop W2 > AENDERUNGSBERICHT-W2.md
```

| Spiel | Antworten | verstanden | Spaß | zu schwer | zu leicht | verstanden zum vorigen Stand |
|---|---|---|---|---|---|---|
| (Ort/Aufgabe, Titel) | n | % ja | % ja | % | % | ▲ / ▼ / = (Prozentpunkte) |

Spiele mit „verstanden“ unter 70 % oder ohne Verbesserung zum vorigen Stand kommen in Teil B zuerst.

## Teil B: Entscheidungen

| Nr. | Quelle | Rückmeldung (Befund) | Entscheidung | Grund | Priorität | Zielstand | Verknüpfung | Erledigt |
|---|---|---|---|---|---|---|---|---|
| W__-01 | App / Beobachtung / Ideenkarte / Lehrkraft | | umsetzen / später / nicht | | hoch / mittel / niedrig | Stand ____ | Commit … | ☐ |

## Teil C: Ideenwand für den nächsten Workshop

| Karte | Idee | Punkte | Antwort | Grund |
|---|---|---|---|---|
| W__-__ | | | ja / später / nein | |

## Teil D: Wirkt die Iteration?

Je Spiel der Anteil „verstanden“ über alle bisherigen Stände (aus Teil A der Berichte). Spiele, die zweimal nicht
besser werden, bekommen im nächsten Stand eine neue Fassung statt einer weiteren Korrektur.

---

Begleitende Vorlagen: [Beobachtungsbogen](BEOBACHTUNGSBOGEN.md), [Ideenkarten](IDEENKARTEN.md). Ein ausgefülltes
Beispiel aus simulierten Rückmeldungen: [BEISPIEL-AENDERUNGSBERICHT.md](BEISPIEL-AENDERUNGSBERICHT.md).

# Workshops mit der Fokusgruppe: Vorlagen

Kurz: So wird aus jedem Workshop eine sichtbare Entscheidung. Rückmeldungen kommen aus drei Quellen: aus der App (drei
Fragen nach jedem Spiel, ohne Namen), aus dem Beobachtungsbogen und von den Ideenkarten. Alles landet im
Änderungsbericht, spätestens fünf Werktage nach dem Workshop; der Auftraggeber gibt ihn frei.

| Vorlage | Wofür | Wer füllt aus |
|---|---|---|
| [Beobachtungsbogen](BEOBACHTUNGSBOGEN.md) | eine Person je Kleingruppe schreibt auf, was beim Spielen passiert | Lehrkraft oder Moderation |
| [Ideenkarten](IDEENKARTEN.md) | neue Spielideen und Änderungswünsche, mit Bildsymbolen für die einfache Fassung; Klebepunkte zum Abstimmen | Lernende |
| [Änderungsbericht (Vorlage)](AENDERUNGSBERICHT-VORLAGE.md) | jede Rückmeldung mit Entscheidung, Grund, Priorität, Zielstand und Verknüpfung zum Repository | Entwicklung, Freigabe durch den Auftraggeber |
| [Beispiel-Änderungsbericht (simuliert)](BEISPIEL-AENDERUNGSBERICHT.md) | so sieht ein Bericht aus, den das Werkzeug aus der CSV der App erzeugt | – |

## Ablauf eines Workshops (4–6 Stunden)

1. **Ihr habt gesagt, wir haben geändert** (30 Minuten): die Antworten aus dem letzten Bericht an der Ideenwand.
2. **Spielen** (90 Minuten): Kleingruppen spielen den neuen Stand, eine Person beobachtet nach Bogen. In der
   Lehrkräfte-Ansicht ist dafür beim Freigeben der Quest der Schalter „Nach jeder Aufgabe kurz nach Rückmeldung
   fragen“ an.
3. **Gestalten und bewerten** (60 Minuten): Ideenkarten, dann Klebepunkte.
4. **Entscheiden** (30 Minuten): Prioritäten für den nächsten Stand.

## Vom Workshop zum Bericht

Das Werkzeug gehört zur vollen Fassung der App (öffentlich bis Commit `04707d5`); die Vorlagen hier gelten auch ohne
es: Teil A lässt sich aus der CSV auch von Hand oder in einer Tabellenkalkulation füllen.

```
# Lehrkräfte-Ansicht → Quest → „Rückmeldungen als CSV“ → rueckmeldungen.csv
node tools/aenderungsbericht.js rueckmeldungen.csv --workshop W2 > AENDERUNGSBERICHT-W2.md
```

Das Werkzeug rechnet Teil A (je Spiel: verstanden, Spaß, Schwierigkeit, Vergleich zum vorigen Stand) und schlägt
Teil B nach festen Regeln vor. Den Stand jeder Rückmeldung setzt der Server aus `SPUR_STAND_BEZEICHNUNG` (etwa „W2“),
darum lässt sich jeder Workshop mit dem vorigen vergleichen. Beobachtungen und Ideenkarten trägt das Team von Hand ein.

Die Probe dazu (simuliert): `node tools/workshop-probe.js <ordner>` startet die App zweimal mit den Ständen W1 und W2,
lässt 8 simulierte Gruppen je 12 Spiele bewerten (über dieselbe Schnittstelle wie die App) und lädt die CSV wie die
Lehrkraft herunter; Ergebnis und CSV im Ordner `nachweis/`.

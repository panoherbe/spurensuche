# Probe Änderungsbericht (09.12.2026, simuliert)

Kurz: Zeigt den Weg von den Rückmeldungen der App bis zum Änderungsbericht eines Workshops, mit der echten App, der
echten Schnittstelle und der echten CSV. **Simuliert** sind die Gruppen und ihre Antworten (Programm mit festem
Startwert), nicht die Technik.

| Was | Wert |
|---|---|
| Stand der App | `01730ec` (Messrechner, Container `node:24-alpine`) |
| Ablauf | `node tools/workshop-probe.js nachweis/2026-12-09-workshop`: Instanz mit den echten Inhalten (4 Orte, 12 Spiele) und `standBezeichnung` „W1“, Quest mit Rückmeldung, 8 Gruppen treten bei und senden je 12 Rückmeldungen über `/api/v1/sync`; dieselbe Datenbank mit „W2“, dieselben Gruppen antworten erneut; die Lehrkraft lädt `rueckmeldungen.csv` |
| Ergebnis ([`workshop-probe.json`](workshop-probe.json)) | W1: 96 von 96 angenommen, W2: 96 von 96 angenommen; CSV mit 192 Zeilen, 16.274 Byte; Rückgabe 0 |
| Bericht | `node tools/aenderungsbericht.js nachweis/2026-12-09-workshop/rueckmeldungen.csv --workshop W2 --simuliert` → [`docs/workshop/BEISPIEL-AENDERUNGSBERICHT.md`](../../docs/workshop/BEISPIEL-AENDERUNGSBERICHT.md) |

Die Antwortquoten sind vorgegeben (`PROFIL` in `tools/workshop-probe.js`): In W1 verstehen zwei Spiele nur etwa die
Hälfte der Gruppen, eins ist zu schwer, eins zu leicht; in W2 sind zwei davon verbessert, eins bleibt gleich. Mit 8
Gruppen je Spiel schwanken die Anteile stark (ein Kind mehr oder weniger sind 12,5 Punkte); der Bericht soll den Weg
zeigen, keine Aussage über Spiele treffen.

Dateien: [`rueckmeldungen.csv`](rueckmeldungen.csv) (genau so, wie die Lehrkräfte-Ansicht sie liefert),
[`workshop-probe.json`](workshop-probe.json), `rueckgaben.txt`.

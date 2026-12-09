# KI-Bild (Option): Baukasten, Bildmodell, Rückfall auf die Collage (09.12.2026, simuliert)

Kurz: Eine Gruppe baut den Auftrag an die KI nur aus Bausteinen (ein Sammelstück als Hauptmotiv und die
Farbstimmung), ohne Textfeld. Das offene Bildmodell FLUX.2 [klein] 4B malt auf einer Grafikkarte in rund 4 Sekunden;
die App zeigt das Bild mit „KI-generiert“ und den Auftrag daneben. Kommt die KI nicht innerhalb der Frist dran, ist sie
aus oder fehlt das Netz, zeigt die App die Collage. **Simuliert** sind die Familie und die Aufträge (Skript); Bildmodell,
Schnittstelle und Oberfläche sind echt.

| Was | Wert |
|---|---|
| Stand | `49f5157` (App-Code gleich `01730ec`; danach nur Prüflauf, Image und Doku) |
| Lauf | `tools/kimessung.sh nachweis/2026-12-09-ki` auf dem Messrechner, 09.12.2026 ≈ 23:35 (deutsche Zeit), Rückgabe 0 |
| Aufbau | `compose.ki.yaml`: Instanz mit den echten Inhalten, KI-Bilddienst (`tools/ki/Dockerfile`, `tools/ki-dienst.py`) mit einer Grafikkarte NVIDIA GeForce RTX 3060 (12 GB), Chrome ohne Oberfläche, Prüflauf `test/e2e/kibild.js`; eine Grafikkarte, ein Auftrag zur Zeit (`SPUR_KI_PARALLEL=1`) |
| Modell | `black-forest-labs/FLUX.2-klein-4B` (Apache-2.0), 4 Schritte, 768 × 768 Pixel, Textkodierer in 4 Bit |
| Ergebnis | [`kibild.json`](kibild.json) (die Protokolle bleiben auf dem Messrechner) |

## Ergebnisse

| Schritt | Ergebnis |
|---|---|
| Baukasten | 16 Hauptmotive (alle Sammelstücke), 0 Textfelder im KI-Bereich; der sichtbare Auftrag ist in 3 Proben Zeichen für Zeichen der aus `spiele/collage/prompt.js` |
| 5 Bilder über die Oberfläche (Klick bis Bild) | 5,8 / 4,9 / 4,2 / 4,2 / 4,1 Sekunden, Median 4,2 s; jedes mit „KI-generiert“ im Bild und daneben, der Auftrag neben dem Bild gleich dem gebauten |
| 10 Aufträge nacheinander über die Schnittstelle | Rechenzeit des Modells 4,04–4,08 s (Median 4,07 s), Antwort gesamt Median 4,12 s; WebP 768 × 768, 13–37 KB |
| Spitzenlast: 9 Aufträge gleichzeitig plus 1 über die Oberfläche | 7 Bilder (das letzte nach 28,9 s); 2 Aufträge und der über die Oberfläche kamen nicht innerhalb der Frist dran: nach 29,0 s die Collage, die Oberfläche zeigte sie nach 29,2 s (Grund „frist“) |
| Ohne Netz | Collage nach 0,23 s (Grund „netz“) |
| Barrierefreiheit | axe-core 4.10.2 (WCAG 2.1 AA) auf der Seite mit KI-Bild und mit Rückfall: 0 Verstöße |

Die Frist ist im Server 29 Sekunden (dann antwortet er mit „frist“) und in der App 30 Sekunden (dann bricht sie selbst
ab); so sieht die Gruppe nach spätestens 30 Sekunden ein Bild. Der Rückfall bei einem ausgefallenen oder fehlerhaften
Dienst ist im Servertest `test/ki.test.js` geprüft (Dienst hängt → „frist“ nach der Frist, Dienst kaputt oder nicht da →
„dienst“, volle Warteschlange, Freitext wird ignoriert).

**Grenzen:** Gemessen auf einer Grafikkarte für Endkunden; ein Server für den Betrieb hätte mehr Speicher und könnte
mehrere Aufträge gleichzeitig rechnen. Die zweite Moderationsstufe („jedes Bild vor der Anzeige geprüft“) ist im
Demonstrator nicht gebaut; die 80 Beispielbilder unten sind von Hand gesichtet.

## Beispielbilder für die Vorführung (simuliert)

Die öffentliche Vorführung läuft ohne Server und ohne Bildmodell. Damit sie trotzdem zeigt, was die KI aus den Bausteinen
macht, liegen in [`inhalte/ki-beispiele/`](../../inhalte/ki-beispiele/) 80 vorab erzeugte Bilder (16 Sammelstücke × 5
Farbstimmungen), jedes aus genau dem Auftrag, den die App für diese Wahl baut (`index.json`: Auftrag, Startwert,
Prüfsumme). Erzeugt am 09.12.2026 mit `tools/ki-dienst.py --stapel` auf derselben Grafikkarte: Rechenzeit je Bild
4,05–6,38 s, Median 4,07 s. Von Hand gesichtet: 80 von 80 ohne Menschen, Gesichter, Schrift oder Logos. Was die KI
falsch macht, ist Stoff für die KI-Reflexion: Der „schiefe Turm“ steht meist gerade, ein Nachthimmel hat zwei Monde,
aus „ein roter Ziegelstein“ wird oft eine Mauer. Die Beispielbilder gehören nicht ins Offline-Paket (das KI-Bild braucht
ohnehin Netz).

**Nach der Messung geändert (nur Text):** Der deutsche Ausschluss im sichtbaren Auftrag beginnt groß und nennt auch
Waffen („Ohne Menschen, ohne Gesichter, ohne Schrift, ohne Logos, ohne Waffen“), wie es der englische Auftrag an das
Modell schon immer tat; der englische Auftrag und damit die Bilder sind unverändert.

Bildschirmfotos (`bilder/`) bleiben auf dem Messrechner; ein Ausschnitt steht als `medien/5-ki-bild.png` in der README.

# Nachmessung nach QR-Decoder und KI-Bild (09.12.2026, simuliert)

Kurz: Die App hat am 09.12.2026 zwei Änderungen bekommen (QR-Decoder als Rückfall, KI-Bild aus Bausteinen). Darum
liefen der Rauchtest und der Prüflauf der Vorführung erneut, mit axe-core auf jeder Ansicht. Beide bestanden.

| Lauf | Ergebnis |
|---|---|
| Stand | `62a9431`, Messrechner, 09.12.2026 ≈ 23:31 (deutsche Zeit) |
| Rauchtest `test/e2e/rauchtest.js` ([`rauchtest.json`](rauchtest.json)) | Familie, Lehrkraft, Schulgruppe offline und wieder online („Alles übertragen“), Auswertung ohne Doppelzählung; 31 Ansichten, 0 von axe-core 4.10.2 gefundene Verstöße (WCAG 2.1 AA); 0 Fehler |
| Vorführung `test/e2e/vorfuehrung.js` ([`vorfuehrung.json`](vorfuehrung.json)) | statische Seite ohne Server wie auf panoherbe.com; neu: KI-Bild aus Bausteinen, vorab erzeugtes Beispielbild (simuliert) mit „KI-generiert“ und dem Auftrag daneben, in 151 ms; 15 Ansichten, 0 Verstöße; 0 Fehler |

Bildschirmfotos bleiben auf dem Messrechner (`.gitignore`). Simuliert sind Familie, Lehrkraft und Gruppen.

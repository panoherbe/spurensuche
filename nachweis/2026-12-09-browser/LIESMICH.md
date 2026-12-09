# Browser-Matrix: QR-Code und Offline-Abgleich in Chromium, Firefox und WebKit (09.12.2026, simuliert)

Kurz: Derselbe Prüflauf in drei Browser-Kernen. Der QR-Decoder liest alle 17 QR-Codes der App in allen drei
Browsern; offline gespielt und danach ohne Doppelzählung übertragen in allen drei. Den Kamera-Weg in der App konnte der
Prüflauf in Chromium und Firefox prüfen; in WebKit unter Linux spielt ein Bildstrom im Prüfcontainer nicht ab (unten).
Simuliert sind Gruppen, Lehrkraft und Kamerabild, nicht die App.

| Was | Wert |
|---|---|
| Stand | `62a9431` (App-Code gleich `01730ec`; danach nur Prüflauf und Doku) |
| Lauf | `tools/browsermatrix.sh nachweis/2026-12-09-browser` auf dem Messrechner, 09.12.2026 23:30 (deutsche Zeit), Rückgabe 0 |
| Browser | Playwright 1.65.2: Chromium 159.0.8154.6, Firefox 159.0, WebKit 27.2 (der Browser-Kern von Safari, hier unter Linux) |
| Inhalte | Testinhalte (`test/fixtures/inhalt`), Offline-Paket 80 Dateien, 866.819 Byte |
| Ergebnis | [`browsermatrix.json`](browsermatrix.json) (das Protokoll bleibt auf dem Messrechner) |

## 1. QR-Decoder (alle drei Browser)

Alle 17 QR-Codes aus `tools/qr-pngs.js` ([`qr/erwartet.json`](qr/erwartet.json)): die vier Ortsschilder der echten
Inhalte, Gruppencode, Beitrittslink und Codes der Versionen 1 bis 10. In keinem der drei Browser gibt es dort eine
eingebaute QR-Erkennung; es liest der mitgelieferte Decoder jsQR 1.4.0 (`app/js/fremd/jsQR.js`, Apache-2.0).

| Browser | gedruckt gelesen | als Kamerabild gelesen (mindestens 1 von 8 Einzelbildern) | Einzelbilder gelesen |
|---|---|---|---|
| Chromium 159 | 17 von 17 | 17 von 17 | 63 von 136 |
| Firefox 159 | 17 von 17 | 17 von 17 | 64 von 136 |
| WebKit 27.2 | 17 von 17 | 17 von 17 | 64 von 136 |

„Kamerabild“ ist nachgestellt: 640 × 480 Pixel, grauer Grund, je Einzelbild andere Drehung (−14° bis +14°) und Größe
(240–320 Pixel), Bildrauschen. Die App liest beim Scannen alle 200 ms ein neues Einzelbild; 8 Einzelbilder sind
1,6 Sekunden. Einzelne Einzelbilder bleiben ungelesen (besonders bei den kleinsten Codes, Version 1, mit starker
Drehung); jeder Code wurde in jedem Browser gelesen. Eine echte Kamera auf einem iPad ist damit nicht gemessen.

## 2. QR-Scan in der App

Die Familie tippt am Ort „QR-Code scannen“; statt der Kamera liefert ein Bildstrom aus einer Zeichenfläche das Schild
von „Testort Nord“ (simuliert). Chromium: bestätigt nach 59 ms, Firefox: nach 62 ms („vor Ort, QR-Code gescannt“).
**WebKit: nicht prüfbar.** Der Prüflauf testet vorher, ob der Browser einen Bildstrom im `video`-Element abspielt;
WebKit unter Linux im Playwright-Container tut das nicht (`play()` endet nicht), darum ist dieser Schritt dort als
„nicht prüfbar“ vermerkt und nicht als bestanden. Der Decoder selbst ist in WebKit in Schritt 1 geprüft.

## 3. Offline spielen und übertragen (alle drei Browser)

Je Browser eine Schulgruppe: Beitritt, zwei Aufgaben an „Testort Nord“; Offline-Paket vollständig im Gerät (80 von 80
Dateien); dann Netz weg (Browser offline **und** jede Verbindung zum Server gekappt, damit auch der Service Worker
nichts erreicht), Seite neu geladen, eine Aufgabe an „Testort Süd“ gespielt, Anzeige „Offline“, Server ohne diese
Aufgabe. Mit Netz: „Alles übertragen“, Server 2 + 1 gelöste Aufgaben; noch einmal geladen und abgeglichen: unverändert
(keine Doppelzählung). In allen drei Browsern bestanden.

Gegenprobe mit fremder Software (zbar, 17 von 17) stand schon im Messlauf vom 15.11.2026
(`nachweis/2026-11-15-gesamt`).

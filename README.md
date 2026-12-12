# Spurensuche Sachsen

**Schulklassen und Familien entdecken Orte in Sachsen mit kurzen Spielen, vor Ort oder im Klassenzimmer, auch ohne
Netz. Lehrkräfte sehen, wie ihre Gruppen zusammenarbeiten: ohne Noten und ohne Namen. Das läuft heute als Prototyp,
den Sie in der Vorführung selbst ausprobieren können.**

> **Demo-Version.** Dieses Repository zeigt seit Dezember 2026 nur noch Beschreibung, Inhalte, Bilder und
> Messprotokolle. Fassungen bis Commit `04707d5` stehen unter AGPL-3.0; ab der Fassung danach sind alle Rechte
> vorbehalten ([`LICENSE`](LICENSE)). Die volle Anwendung zeige ich in der
> [Vorführung](https://panoherbe.com/projekte/spurensuche/vorfuehrung/index.html); Vollzugang zum Code für Vergabestellen
> auf Anfrage.

![Rundgang durch die Spurensuche in sechs Szenen: die Karte mit den Orten, die Gruppe wählt einen Ort, ein Bildpuzzle im Team, ein Sammelstück als Belohnung, das Bild aus den Sammelstücken, die Übersicht der Lehrkraft; zum Schluss ein Abspann mit Name und Lizenzen](medien/rundgang.gif)

<sub>Rundgang aus Sicht einer Schülergruppe: 70 Sekunden, sechs kurze Sätze und ein Abspann, ohne Ton; aufgenommen am
16.11.2026 in der Vorführung (Spielstand teils vorbereitet, Gruppen simuliert).
[Video herunterladen (MP4, 3 MB)](https://github.com/panoherbe/spurensuche/raw/main/medien/rundgang.mp4)
· [Text des Rundgangs](#text-des-rundgangs) weiter unten.</sub>

**Selbst ausprobieren:** die [Vorführung](https://panoherbe.com/projekte/spurensuche/vorfuehrung/index.html) öffnen,
„Mit der Klasse“ wählen und mit dem Code `DEMO-2026` beitreten. In einem zweiten Fenster zeigt „Für Lehrkräfte“ →
„Vorführung ansehen“ die Gruppe live. Alles läuft im Browser; Spielstand und Gruppen bleiben in Ihrem Gerät. Video
und Vorführung auf einer Seite: [panoherbe.com/projekte/spurensuche](https://panoherbe.com/projekte/spurensuche).

<p align="center">
  <img src="medien/1-karte.png" width="24%" alt="Entdeckerkarte von Sachsen mit vier Orten als runde Bilder, einer davon geschafft">
  <img src="medien/2-spiel-einfach-vorlesen.png" width="24%" alt="Ein Spiel in einfacher Sprache, der vorgelesene Text ist gerahmt">
  <img src="medien/3-collage-regler.png" width="24%" alt="Das Bild der Gruppe aus ihren Sammelstücken, darunter die Auswahl">
  <img src="medien/4-kompetenzraster.png" width="24%" alt="Kompetenzraster der Lehrkraft mit Vorschlag und Belegen">
</p>

<sub>Bilder im Format iPad hochkant aus den Prüfläufen vom 16.11.2026; Spielstand und Gruppen simuliert.</sub>

<p align="center"><img src="medien/5-ki-bild.png" width="70%" alt="KI-Bild aus Bausteinen: links das Bild einer Dampflok im Abendrot mit der Marke KI-generiert, rechts der Auftrag an die KI und die Frage zur Reflexion"></p>

<sub>Option KI-Bild: Auftrag aus Bausteinen, Bild mit Kennzeichnung, Auftrag daneben. Ausschnitt aus der Messung vom
09.12.2026 mit dem Bildmodell auf einer Grafikkarte; Familie simuliert.</sub>

## Was Sie brauchen, läuft schon

Kurz: Jede Zeile läuft heute im Prototyp. Die Zahlen in der rechten Spalte sind gemessen und belegt; die Nutzerinnen
und Nutzer in den Messungen sind simuliert.

| Sie brauchen | Läuft im Prototyp | Gemessen vom 15.11. bis 09.12.2026 |
|---|---|---|
| Orte auf einer Karte, freie Reihenfolge | Sachsen-Karte aus offenen Daten, vier echte Orte, kein Ort gesperrt | – |
| Kurze Spiele, die sich wiederverwenden lassen | fünf Spielformate, zwölf Aufgaben, ein fester Bauplan für neue Spiele | alle 12 Aufgaben laden im Browser und halten den Bauplan ein, 0 Fehler |
| Spielen ohne Netz | die ganze App und alle Orte liegen im Gerät; Ergebnisse gehen später hinaus, nichts doppelt | 157 Dateien, 5,2 MB im Gerät (mit dem QR-Decoder am 09.12. neu gemessen; im Messlauf 147 Dateien, 4,7 MB); ohne Netz neu geladen und gespielt; in der Prüfinstanz danach ohne Doppelzählung übertragen; am 09.12. dasselbe in Chromium, Firefox und WebKit (Kern von Safari) |
| Vor Ort oder im Klassenzimmer | QR-Code, Code vom Schild oder Standort; je Ort eine Fassung für die Schule | QR-Codes von fremder Software (zbar) gelesen: 17 von 17; seit 09.12. liest die App sie selbst, auch wo der Browser keine QR-Erkennung hat: 17 von 17 in Chromium, Firefox und WebKit, gedruckt und als nachgestelltes Kamerabild |
| Sammeln und ein eigenes Bild | Sammelbuch zeigt, wo es was gibt (kein Zufall); Bild 2048 × 2048 aus den Sammelstücken, mit Reglern | Test: Schule wartet auf die Freigabe, die Ausstellung sieht nur Freigegebenes |
| Bild mit KI (Option) | Auftrag an die KI nur aus Bausteinen (ein Sammelstück, die Farbstimmung), kein Textfeld; der Auftrag steht neben dem Bild; jedes Bild trägt „KI-generiert“; offenes Bildmodell (FLUX.2 [klein] 4B, Apache-2.0) als eigener, austauschbarer Dienst; nach 30 Sekunden ohne Bild gilt die Collage | auf einer Grafikkarte (RTX 3060): Bild in 4,2 s (Median, Klick bis Bild); 9 Aufträge gleichzeitig plus einer: 7 Bilder, für die übrigen nach 29 s die Collage; ohne Netz die Collage sofort (09.12.2026, simuliert); in der Vorführung 80 vorab erzeugte Beispielbilder |
| Auswertung für Lehrkräfte | Gruppen, Freigabe, laufende Übersicht, Beobachtungen, Kompetenzraster, PDF-Bericht, Textentwürfe, Löschen | 33 von 33 automatischen Tests bestanden (am 16.11. erneut 33 von 33) |
| Workshops mit Kindern | Rückmeldung nach jedem Spiel (drei Fragen, ohne Namen), Vorlagen für [Beobachtungsbogen, Ideenkarten und Änderungsbericht](docs/workshop/LIESMICH.md); den Bericht erzeugt ein Werkzeug aus der CSV der App | 192 Rückmeldungen aus zwei Workshop-Ständen über die Schnittstelle der App, als CSV heruntergeladen, daraus der [Beispielbericht](docs/workshop/BEISPIEL-AENDERUNGSBERICHT.md) (09.12.2026, simuliert) |
| Datenschutz | keine Daten über einzelne Kinder; Familien ohne Konto; Gruppendaten nach zwölf Wochen gelöscht | Test: Name und E-Mail der Schulanmeldung werden nie gespeichert |
| Barrierefreiheit | Vorlesen, einfache Sprache, Tempo, hoher Kontrast, dunkel, große Schrift | 0 von axe-core 4.10.2 gefundene Verstöße (WCAG 2.1 AA) in 77 Ansichten; nach der Gestaltung für Kinder am 16.11. erneut 77 Ansichten, 0 Verstöße; dazu jedes Spiel nur mit der Tastatur in drei Browsern: 537 Zustände, 0 Verstöße (bis WCAG 2.2 AA) |
| Schulanmeldung | Standard OpenID Connect; fällt der Dienst aus, läuft die Stunde weiter | gegen Keycloak 26.0 geprüft: 5 von 5 Fällen ([Probelauf](nachweis/2026-11-15/keycloak/keycloak.json)); Ausfall und Schlüsselwechsel im Test |
| Bilder für die Ausstellung | Freigabe durch die Lehrkraft, offene Schnittstelle, Archiv im offenen Format BagIt | Archiv mit 48 freigegebenen Bildbeiträgen (je 2048 × 2048 mit Vorschau): exportiert, in eine leere Instanz übernommen, dort unter denselben Kennungen Byte für Byte gleich abrufbar, wieder exportiert, alle 195 Prüfsummen gleich; abgelehnte und wartende Bilder nicht im Paket (27.11.2026, simuliert) |
| Viele Klassen zugleich | ein kleiner Server (2 CPU-Kerne, 2 GB) | 400 simulierte Gruppen gleichzeitig, 45 Minuten: 105.566 Anfragen, 0 Fehler; 95 % der Übertragungen in 2 ms, 99 % in 17 ms; mit 600 Gruppen: 0 Fehler |
| Betrieb ohne uns | ein Container-Image für die App und die tägliche verschlüsselte Sicherung, ein kleiner Betriebsdienst am Server, Anleitung, Export im offenen Archivformat | frischer Klon der vollen Fassung → laufende Instanz in 2,3 s (Basis-Image lag vor); Sicherung zurückgespielt: alle 19 Tabellen mit gleicher Prüfsumme |
| Betrieb ohne Entwicklerwissen | Betriebsseite mit Ampel (jeder Punkt sagt „Was tun“) und vier Knöpfen: Neu starten, Sicherung zurückspielen, Inhalt tauschen, Letzte Version zurückspielen; Handbuch für den Telefondienst | Knöpfe im Prüflauf gedrückt: wieder erreichbar nach 1,0 s, Sicherung zurückgespielt (Meldung nach 1,1 s), letzte Version zurück in 31,1 s; mit dem Werkzeug am Server: Zurückspielen 12,2 s; eine absichtlich defekte Prüfversion wurde nach 114 s automatisch zurückgenommen (simuliert) |

Belege: das [Messprotokoll vom 15.11.2026](nachweis/2026-11-15-gesamt/PROTOKOLL.md), die
[Nachmessung vom 16.11.2026 nach der Gestaltung für Kinder](nachweis/2026-11-16-kinder/LIESMICH.md), die
[Nachmessung nach den letzten Korrekturen, ebenfalls 16.11.2026](nachweis/2026-11-16-kinder-2/LIESMICH.md),
die [Archivprobe mit Bildbeiträgen vom 27.11.2026](nachweis/2026-11-27-archiv/LIESMICH.md), vom 09.12.2026 die
[Browser-Matrix](nachweis/2026-12-09-browser/LIESMICH.md), das [KI-Bild](nachweis/2026-12-09-ki/LIESMICH.md), die
[Probe zum Änderungsbericht](nachweis/2026-12-09-workshop/LIESMICH.md) und die
[Nachmessung von Rauchtest und Vorführung](nachweis/2026-12-09-vorfuehrung/LIESMICH.md).
Simuliert heißt: Ein Programm spielt die Nutzerinnen und Nutzer nach, im Browser oder direkt am Server.

Ein MB sind hier 1.000.000 Byte: Das Paket mit 157 Dateien hat 5.201.662 Byte (letzte Nachmessung, 09.12.2026), das
mit 147 Dateien im Messlauf 4.721.242 Byte. Die Belege und die Info-Seite der App rechnen mit 1.048.576 Byte je MB und
zeigen deshalb 5,0 und 4,5 MB.

## Text des Rundgangs

Kurz: die Sätze im Video zum Nachlesen. Sechs Szenen, je ein Satz, danach der Abspann. Rechts unten steht die ganze
Zeit: Selbst ausprobieren, panoherbe.com/projekte/spurensuche.

| ab | Satz | Was man sieht |
|---|---|---|
| 0:00 | Die Karte zeigt eure Orte. | die Karte der Gruppe mit vier Orten |
| 0:06 | Ihr wählt einen Ort. | die Gruppe tippt auf die Bastei, der Ort mit Foto und kurzem Text |
| 0:15 | Ihr löst ein Rätsel im Team. | ein Bildpuzzle: zwei Teile antippen, sie tauschen die Plätze |
| 0:33 | Dafür gibt es ein Sammelstück. | Sterne, das Sammelstück, es klebt sich ins Sammelbuch |
| 0:46 | Am Ende baut ihr ein Bild. *(klein darunter: Spielstand für den Rundgang vorbereitet.)* | alle Orte geschafft, das Bild aus den Sammelstücken, eine andere Anordnung |
| 1:00 | Lehrkräfte sehen Gruppen, nie einzelne Kinder. *(klein darunter: Beispielklasse, Gruppen simuliert.)* | die laufende Übersicht der Lehrkraft |
| 1:07 | Abspann: Selbst ausprobieren. panoherbe.com/projekte/spurensuche. Im Browser, ohne Konto. | darunter: Panagiotis Herbe · Code AGPL-3.0-only (Abspann der Aufnahme vom 16.11.2026; gilt für die Fassungen bis `04707d5`, seither alle Rechte vorbehalten) · Texte und Zeichnungen CC BY-SA 4.0 · Fotos: Wikimedia Commons, Urheber und Lizenz je Bild im Repository |

## Was der Prototyp noch nicht ist

Kurz: ein Prototyp mit Beispielinhalten. Echte Inhalte, die Schulanmeldung des Betreibers, Prüfungen von außen und
eigene Illustrationen kommen in einem Projekt dazu.

- **Inhalte:** vier Beispielorte mit eigenen Texten und freien Fotos. Die Inhalte eines echten Projekts kommen von der
  Fachseite und werden über dasselbe Format eingespielt.
- **Schulanmeldung:** gegen einen Testanbieter (Keycloak) geprüft. Die Vorgaben des Betreibers werden im Projekt
  eingebaut.
- **QR-Code in der App:** nutzt die eingebaute Erkennung des Browsers, wo es sie gibt (Chrome auf Android, ChromeOS
  und macOS), sonst einen mitgelieferten QR-Decoder. Im Prüflauf mit nachgestellter Kamera gemessen, nicht
  mit einer echten Kamera auf einem iPad.
- **KI-Bild:** Die zweite Moderationsstufe (jedes Bild vor der Anzeige automatisch prüfen) ist hier nicht gebaut; die
  80 Beispielbilder sind von Hand gesichtet. Gemessen auf einer Grafikkarte für Endkunden, nicht auf einem Server. Das
  KI-Bild wird hier nicht als Bild für die Ausstellung gespeichert; im Projekt kann es nach Freigabe die Collage ersetzen.
- **Browser-Matrix:** In WebKit (Kern von Safari) sind der QR-Decoder und der Offline-Abgleich geprüft, der Kamera-Weg
  der App nicht: Im Prüfcontainer unter Linux spielt WebKit keinen Bildstrom ab.
- **Prüfungen von außen:** axe-core findet nur einen Teil der Barrierefreiheitsprobleme; ein Audit nach EN 301 549 und
  ein Penetrationstest gehören zu einem Projekt.
- **Lasttest:** Server und Netz liefen im selben Rechner; Funknetze an Schulen und echte Endgeräte waren nicht Teil der
  Messung.
- **Gestaltung:** Figuren und Grafiken des Prototyps; eigene Illustrationen entstehen im Projekt.

## Kontakt

Panagiotis Herbe · kontakt [at] panoherbe.com · [panoherbe.com](https://panoherbe.com)

---

## Für Ihre IT

Kurz: Progressive Web App und ein kleiner Server mit SQLite (Node.js 24, keine npm-Pakete zur Laufzeit), ein
Container-Image für App und Sicherung, ein kleiner Betriebsdienst, alle Daten exportierbar (BagIt). Code,
Installationsanleitung, Betriebshandbuch und Schnittstellen (OpenAPI 3.1) zeige ich Vergabestellen auf Anfrage.

Die Messprotokolle bleiben hier öffentlich unter [`nachweis/`](nachweis/): je Ordner ein `LIESMICH.md` mit Datum,
Code-Stand und Ergebnis. Pfade außerhalb von `nachweis/` darin (etwa `tools/…`, `test/…`, `spiele/…`) beziehen sich auf die
Fassungen bis `04707d5`. Die Vorlagen für Workshops mit Kindern stehen in [`docs/workshop/`](docs/workshop/LIESMICH.md).

**Lizenz:** © 2026 Panagiotis Herbe. Programmcode: Fassungen bis Commit `04707d5` GNU AGPL-3.0-only; ab der Fassung
danach alle Rechte vorbehalten ([`LICENSE`](LICENSE)). Texte, Aufgaben, eigene Zeichnungen und die 80 KI-Beispielbilder
(erzeugt mit FLUX.2 [klein] 4B, Apache-2.0) in `inhalte/` und `assets/`: CC BY-SA 4.0; Fotos der Orte aus Wikimedia
Commons unter freien Lizenzen, je Bild in [`inhalte/BILDNACHWEIS.md`](inhalte/BILDNACHWEIS.md); Karte nach Natural Earth
(gemeinfrei); Schriften Atkinson Hyperlegible Next (in `assets/`) und Grandstander (in der vollen Fassung) unter SIL Open Font
License 1.1. Auftraggeber
erhalten im Auftrag die vertraglich vereinbarten Rechte.

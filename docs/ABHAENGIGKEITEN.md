# Abhängigkeiten und Lizenzen

Kurz: Zur Laufzeit braucht die Anwendung nur Node.js (mit eingebautem SQLite) im Container und einen Browser auf
dem Gerät. Es gibt keine npm-Pakete, keine Cloud-Dienste und keine laufenden Lizenzkosten. Im Browser kommt eine
einzige fremde Datei mit: der QR-Decoder jsQR für Browser ohne eingebaute QR-Erkennung. Werkzeuge, die nur zum
Prüfen dienen, stehen getrennt.

## Laufzeit

| Komponente | Anbieter | Lizenz | Wofür | Alternative | Aufwand für einen Austausch |
|---|---|---|---|---|---|
| Node.js 24 (Image `node:24-alpine`) | OpenJS Foundation | MIT | Server | jede Node.js-Version ab 24 | keiner (Versionswechsel) |
| SQLite (in Node.js als `node:sqlite`) | SQLite-Projekt | gemeinfrei | Datenbank | PostgreSQL | gering: Datenzugriff liegt in `server/db.js` und `server/app.js` |
| Alpine Linux (Basis des Images) | Alpine Linux | verschiedene freie Lizenzen | Betriebssystem im Container | Debian (`node:24-bookworm-slim`) | keiner |
| Docker Engine / Compose | Docker, Moby-Projekt | Apache-2.0 | Bereitstellung | Podman, systemd mit Node.js | gering |
| Browser des Geräts | – | – | App, Service Worker, IndexedDB, Web Speech API (Vorlesen), BarcodeDetector (QR, wo vorhanden) | – | – |
| jsQR 1.4.0 (`app/js/fremd/jsQR.js`, unverändert aus dem npm-Paket, SHA-256 `bc40c8a1…0859`) | Cosmo Wolfe und Beitragende | Apache-2.0 (`app/js/fremd/LICENSE-jsQR.txt`) | QR-Scan per Kamera in Browsern ohne eingebaute Erkennung (Safari/iPadOS, Firefox, Chrome unter Windows und Linux); wird erst bei Bedarf geladen | jeder andere QR-Decoder in JavaScript oder WebAssembly | gering: eine Funktion in `app/js/ortspruefung.js` |

Keine Komponente wird über eine proprietäre Schnittstelle angesprochen. Vorlesen nutzt die Sprachausgabe des
Geräts; ohne deutsche Stimme bleibt der Knopf verborgen.

## Daten und Inhalte

| Bestandteil | Quelle | Lizenz |
|---|---|---|
| Kartengrundlage (Umriss Sachsens, Nachbarregionen, Flüsse) | Natural Earth 5.1.2 (`ne_10m_admin_1_states_provinces`, `ne_10m_rivers_lake_centerlines`, `ne_10m_rivers_europe`) | gemeinfrei |
| Lage der Städte auf der Karte | eigene Liste (Fakten) | – |
| Orte, Aufgaben, Sammelstücke, Figurenteile, Zeichnungen | eigene Werke (`inhalte/`, `assets/spiele/`) | CC BY-SA 4.0 |
| Fotos der Orte (13) | Wikimedia Commons, je Bild in `inhalte/BILDNACHWEIS.md` | je Bild: FAL 1.3, CC BY-SA 4.0, CC BY-SA 3.0 DE, CC BY-SA 3.0, CC BY 3.0 oder CC0 1.0 |
| Schrift Atkinson Hyperlegible Next (`assets/spiele/schrift/` für die Spiele, `app/schrift/` für die App) | The Atkinson Hyperlegible Next Project Authors | SIL OFL 1.1 (`OFL.txt` in beiden Ordnern) |
| Schrift Grandstander für Überschriften und Knöpfe (`app/schrift/`) | The Grandstander Project Authors | SIL OFL 1.1 (`app/schrift/OFL-Grandstander.txt`) |
| Wappen der Gruppen, Stern, Stempel, Konfetti, Schmuck der Karte (`app/js/zeichnungen.js`) | eigene Zeichnungen | CC BY-SA 4.0 (als Programmcode AGPL-3.0-only) |
| Programmcode | eigener Code | AGPL-3.0-only |

## Nur zum Prüfen (nicht im Betrieb)

| Werkzeug | Lizenz | Wofür |
|---|---|---|
| `chromedp/headless-shell` (Chrome ohne Oberfläche) | BSD-3-Clause (Chromium) | Browser-Prüfläufe in `test/e2e/` |
| axe-core 4.10.2 (zur Laufzeit des Prüflaufs von jsDelivr geladen) | MPL-2.0 | Barrierefreiheitsprüfung |
| Playwright 1.65.2 (Image `mcr.microsoft.com/playwright:v1.65.2-noble`, npm `playwright-core`) mit Chromium, Firefox und WebKit | Apache-2.0 | Browser-Matrix `test/e2e/browsermatrix.js` (`compose.browser.yaml`) |

## Nur für das optionale KI-Bild (getrennter Dienst)

| Komponente | Lizenz | Wofür |
|---|---|---|
| FLUX.2 [klein] 4B (`black-forest-labs/FLUX.2-klein-4B`) | Apache-2.0 | Bildmodell; die erzeugten Bilder sind frei nutzbar |
| PyTorch 2.11, diffusers 0.43, transformers 5.27, accelerate, bitsandbytes, Pillow (`tools/ki/Dockerfile`) | BSD-3-Clause, Apache-2.0, MIT, HPND | KI-Bilddienst `tools/ki-dienst.py`; nicht Teil der App, über `SPUR_KI_DIENST` austauschbar |

## Prüfen, dass es so bleibt

`package.json` hat keine `dependencies`; `node --test` läuft ohne Installation. Ein neues Laufzeitpaket ist eine
bewusste Entscheidung und gehört in diese Tabelle.

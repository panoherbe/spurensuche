// Browser-Matrix: derselbe Prüflauf in Chromium, Firefox und WebKit (der Browser-Kern von Safari), über Playwright.
// Nur zum Prüfen; die App selbst braucht kein Playwright (docs/ABHAENGIGKEITEN.md).
//
// Je Browser:
//  1. QR-Decoder: welcher Weg liest (eingebaute Erkennung oder der mitgelieferte Decoder jsQR), dann alle QR-Codes aus
//     tools/qr-pngs.js (17: Ortsschilder der echten Inhalte, Gruppencode, Beitrittslink, Versionen 1 bis 10) zweimal
//     gelesen: als gedrucktes Bild und als nachgestelltes Kamerabild (gedreht, verkleinert, grauer Hintergrund,
//     Rauschen). Erwartet: jeder Text genau wie erzeugt.
//  2. QR-Scan in der App: die Kamera ist durch einen Bildstrom aus einer Zeichenfläche ersetzt (simuliert), der das
//     Schild von „Testort Nord“ zeigt; die Familie tippt „QR-Code scannen“, die App bestätigt „per QR-Code“.
//  3. Offline-Abgleich: eine Schulgruppe tritt bei und spielt vor Ort; dann fällt das Netz weg (Browser offline UND
//     die Verbindung zum Server gekappt, damit auch der Service Worker nichts erreicht), die Seite wird neu geladen,
//     die Gruppe spielt weiter; mit Netz überträgt die App. Die Lehrkraft-Schnittstelle zeigt danach 2 + 1 gelöste
//     Aufgaben und nicht mehr; ein zweites Laden und Abgleichen ändert nichts (keine Doppelzählung).
// Alle Personen und Kamerabilder sind simuliert. Ergebnis: $AUSGABE/browsermatrix.json.

import net from 'node:net';
import { mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { klient } from '../hilfe.js';

const { chromium, firefox, webkit } = await import(process.env.PLAYWRIGHT ?? 'playwright-core');
const AUSGABE = process.env.AUSGABE ?? 'nachweis/tmp';
const APP = 'http://localhost:8080';            // so sieht es der Browser (über die Netz-Attrappe unten)
const DIREKT = 'http://127.0.0.1:8079';         // die Instanz selbst (für die Lehrkraft-Schnittstelle)
const VERWALTUNG = process.env.VERWALTUNG_SCHLUESSEL ?? 'TEST-VERWALTUNG';
const QR_ORDNER = join(AUSGABE, 'qr');
mkdirSync(join(AUSGABE, 'browsermatrix'), { recursive: true });

// --- Netz-Attrappe: leitet localhost:8080 an die Instanz weiter; „Netz aus“ kappt alle Verbindungen ---------------
let netzAus = false;
const offen = new Set();
const proxy = net.createServer((ein) => {
  if (netzAus) { ein.destroy(); return; }
  const aus = net.connect(8079, '127.0.0.1');
  offen.add(ein); offen.add(aus);
  const weg = () => { ein.destroy(); aus.destroy(); offen.delete(ein); offen.delete(aus); };
  for (const s of [ein, aus]) { s.on('error', weg); s.on('close', weg); }
  ein.pipe(aus).pipe(ein);
});
await new Promise((ok) => proxy.listen(8080, '127.0.0.1', ok));
function netz(an) { netzAus = !an; if (!an) for (const s of offen) s.destroy(); }

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const pruefe = (b, text) => { if (!b) throw new Error(text); };
const ergebnis = { simuliert: true, hinweis: 'Gruppen, Lehrkraft und Kamerabild sind simuliert (skriptgesteuert); die QR-Codes sind die der App.', browser: {} };

// Lehrkraft über die Schnittstelle: Lerngruppe, Quest über beide Testorte, eine Gruppe je Browser
const verw = klient(DIREKT);
const lk = klient(DIREKT);
pruefe((await verw.anfrage('/api/v1/anmeldung/verwaltung', { methode: 'POST', json: { schluessel: VERWALTUNG } })).status === 200, 'Verwaltung: Anmeldung');
const zs = await verw.anfrage('/api/v1/verwaltung/zugangsschluessel', { methode: 'POST', json: { bezeichnung: 'Browser-Matrix' } });
pruefe((await lk.anfrage('/api/v1/anmeldung/schluessel', { methode: 'POST', json: { schluessel: zs.daten.schluessel } })).status === 200, 'Lehrkraft: Anmeldung');
const lg = await lk.anfrage('/api/v1/lerngruppen', { methode: 'POST', json: { bezeichnung: 'Klasse 6b', klassenstufe: 6, einwilligung: true } });
const orte = JSON.parse((await lk.anfrage('/inhalte/orte.json')).text).orte;
const quest = await lk.anfrage(`/api/v1/lerngruppen/${lg.daten.id}/freigaben`, { methode: 'POST', json: { titel: 'Browser-Matrix', zeitrahmen: 'projekttag', orte: orte.map((ort) => ({ ort })) } });
pruefe(quest.status === 201, `Quest: ${quest.status} ${quest.text}`);

const qrListe = JSON.parse(readFileSync(join(QR_ORDNER, 'erwartet.json'), 'utf8'));
const qrBilder = Object.fromEntries(readdirSync(QR_ORDNER).filter((d) => d.endsWith('.png')).map((d) => [d, readFileSync(join(QR_ORDNER, d)).toString('base64')]));

async function warteText(seite, text, zeit = 15000) {
  await seite.waitForFunction((t) => document.body && document.body.innerText.includes(t), text, { timeout: zeit });
}
async function klick(seite, text, wahl = 'button, a, label, summary') {
  await seite.waitForFunction(({ t, w }) => [...document.querySelectorAll(w)].some((e) => e.getClientRects().length && e.textContent.replace(/\s+/g, ' ').trim().includes(t)), { t: text, w: wahl }, { timeout: 15000 });
  await seite.evaluate(({ t, w }) => { const e = [...document.querySelectorAll(w)].find((x) => x.getClientRects().length && x.textContent.replace(/\s+/g, ' ').trim().includes(t)); e.scrollIntoView({ block: 'center' }); e.click(); }, { t: text, w: wahl });
}
const springe = (seite, ziel) => seite.evaluate((z) => { location.hash = z; }, ziel);

/** Wartet, bis der Service Worker die Seite steuert und jede Datei der Offline-Liste im Speicher liegt. */
async function offlineBereit(seite) {
  const ende = Date.now() + 90000;
  for (;;) {
    const r = await seite.evaluate(async () => {
      if (!navigator.serviceWorker?.controller) return { gesteuert: false };
      const liste = await (await fetch('offline-liste.json', { cache: 'no-store' })).json();
      const namen = await caches.keys();
      const c = await caches.open(namen.find((n) => n.endsWith(liste.version)) ?? 'fehlt');
      const da = await Promise.all(liste.dateien.map((d) => c.match(new URL(d.pfad, document.baseURI).href)));
      return { gesteuert: true, dateien: liste.dateien.length, vorhanden: da.filter(Boolean).length, bytes: liste.gesamtBytes };
    }).catch((e) => ({ fehler: e.message }));
    if (r.gesteuert && r.dateien === r.vorhanden) return r;
    if (Date.now() > ende) throw new Error(`Offline-Paket unvollständig: ${JSON.stringify(r)}`);
    if (r.gesteuert === false) await seite.reload().catch(() => {});
    await pause(500);
  }
}

async function schritt(protokoll, name, fn) {
  const t = Date.now();
  try { const w = await fn(); protokoll.schritte.push({ name, ok: true, ms: Date.now() - t, ...(w ? { wert: w } : {}) }); console.log(`  ✓ ${name} (${Date.now() - t} ms)`); }
  catch (e) { protokoll.schritte.push({ name, ok: false, ms: Date.now() - t, fehler: e.message.split('\n')[0] }); protokoll.fehler.push(`${name}: ${e.message.split('\n')[0]}`); console.log(`  ✗ ${name}: ${e.message.split('\n')[0]}`); }
}

for (const [name, typ] of [['chromium', chromium], ['firefox', firefox], ['webkit', webkit]]) {
  console.log(`\n== ${name}`);
  const p = { schritte: [], fehler: [], konsole: [] };
  ergebnis.browser[name] = p;
  const browser = await typ.launch();
  p.version = browser.version();
  netz(true);

  // 1. Decoder auf allen QR-Codes
  const kontext1 = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const s1 = await kontext1.newPage();
  s1.on('pageerror', (e) => p.konsole.push(`Ausnahme: ${e.message}`));
  await schritt(p, 'QR-Decoder: alle Codes, gedruckt und als Kamerabild', async () => {
    await s1.goto(`${APP}/`);
    await warteText(s1, 'Wie spielt ihr?');
    const r = await s1.evaluate(async ({ liste, bilder }) => {
      const m = await import('/app/js/ortspruefung.js');
      const weg = await m.scanWeg();
      const zeilen = [];
      for (const { datei, text, version } of liste) {
        const img = new Image();
        img.src = `data:image/png;base64,${bilder[datei]}`;
        await img.decode();
        // gedruckt: das Bild so, wie es aus der App kommt
        const a = document.createElement('canvas'); a.width = img.width; a.height = img.height;
        const ga = a.getContext('2d', { willReadFrequently: true }); ga.drawImage(img, 0, 0);
        const t0 = performance.now();
        const gedruckt = await m.leseBild(ga.getImageData(0, 0, a.width, a.height));
        const msGedruckt = performance.now() - t0;
        // Kamerabild nachgestellt wie beim Scannen (die App liest alle 200 ms ein neues Einzelbild): 8 Einzelbilder je
        // Code, 640 × 480, grauer Grund, je Bild andere Drehung (−14° bis +14°) und Größe (240–320 px), Rauschen ±24.
        // „kamera“ = in mindestens einem der 8 Bilder gelesen (≈ 1,6 Sekunden Scan); dazu die Quote je Einzelbild.
        const b = document.createElement('canvas'); b.width = 640; b.height = 480;
        const gb = b.getContext('2d', { willReadFrequently: true });
        let saat = 7; const zufall = () => { saat = (saat * 48271) % 2147483647; return saat / 2147483647; };
        let kamera = null; let bilderGelesen = 0; let msKamera = 0;
        for (let k = 0; k < 8; k++) {
          const winkel = (-0.24 + 0.48 * (k / 7)); const kante = 240 + 80 * ((k * 3) % 8) / 7;
          gb.fillStyle = '#8a8a8a'; gb.fillRect(0, 0, 640, 480);
          gb.save(); gb.translate(320 + (k % 3) * 20 - 20, 240 + (k % 2) * 16 - 8); gb.rotate(winkel); gb.drawImage(img, -kante / 2, -kante / 2, kante, kante); gb.restore();
          const d = gb.getImageData(0, 0, 640, 480);
          for (let i = 0; i < d.data.length; i += 4) { const r = (zufall() - 0.5) * 48; for (let q = 0; q < 3; q++) d.data[i + q] = Math.max(0, Math.min(255, d.data[i + q] + r)); }
          const t1 = performance.now();
          const gelesen = await m.leseBild(d);
          msKamera += performance.now() - t1;
          if (gelesen === text) { bilderGelesen += 1; kamera ??= gelesen; }
        }
        msKamera /= 8;
        zeilen.push({ datei, version, gedruckt: gedruckt === text, kamera: kamera === text, kameraBilder: `${bilderGelesen} von 8`, msGedruckt: Math.round(msGedruckt), msKameraJeBild: Math.round(msKamera) });
      }
      return { weg, barcodeDetector: 'BarcodeDetector' in window, zeilen };
    }, { liste: qrListe, bilder: qrBilder });
    p.qr = r;
    const gut = r.zeilen.filter((z) => z.gedruckt && z.kamera).length;
    pruefe(gut === qrListe.length, `nur ${gut} von ${qrListe.length} gelesen: ${JSON.stringify(r.zeilen.filter((z) => !(z.gedruckt && z.kamera)))}`);
    return `${gut} von ${qrListe.length} Codes je zweimal gelesen (Weg: ${r.weg})`;
  });
  await kontext1.close();

  // 2. QR-Scan in der App mit nachgestellter Kamera
  const kontext2 = await browser.newContext({ viewport: { width: 820, height: 1180 } });
  await kontext2.addInitScript(() => {
    if (!window.MediaDevices) return;
    // am Prototyp ersetzen: WebKit liefert für navigator.mediaDevices nicht immer dasselbe Objekt
    Object.defineProperty(MediaDevices.prototype, 'getUserMedia', { configurable: true, writable: true, value: async () => {
      const { qrMatrix } = await import('/app/js/kern/qr.js');
      const { qrAdresse } = await import('/app/js/ortspruefung.js');
      const { matrix } = qrMatrix(qrAdresse(location.origin + '/', { id: 'testort-nord', qr: 'NORD-1234' }));
      const c = document.createElement('canvas'); c.width = 640; c.height = 480;
      const g = c.getContext('2d');
      const n = matrix.length + 8; const modul = Math.floor(300 / n);
      const male = () => {
        g.fillStyle = '#7d7d7d'; g.fillRect(0, 0, 640, 480);
        g.save(); g.translate(320, 240); g.rotate(-0.12);
        g.fillStyle = '#fff'; g.fillRect(-n * modul / 2, -n * modul / 2, n * modul, n * modul);
        g.fillStyle = '#000';
        for (let y = 0; y < matrix.length; y++) for (let x = 0; x < matrix.length; x++) if (matrix[y][x]) g.fillRect((x + 4) * modul - n * modul / 2, (y + 4) * modul - n * modul / 2, modul, modul);
        g.restore();
      };
      male();
      const strom = c.captureStream(10);
      const zeit = setInterval(male, 100);
      for (const spur of strom.getTracks()) spur.addEventListener('ended', () => clearInterval(zeit));
      window.__kameraAttrappe = true;
      return strom;
    } });
  });
  const s2 = await kontext2.newPage();
  s2.on('pageerror', (e) => p.konsole.push(`Ausnahme: ${e.message}`));
  // Kann dieser Browser im Prüfcontainer überhaupt einen Bildstrom abspielen? (WebKit unter Linux ohne Medienausgabe
  // spielt einen MediaStream im video-Element nicht ab; dann ist der Kamera-Weg hier nicht prüfbar, der Decoder schon.)
  await s2.goto(`${APP}/app/js/kern/qr.js`);
  p.bildstrom = await s2.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 48; c.getContext('2d').fillRect(0, 0, 8, 8);
    const v = document.createElement('video'); v.muted = true; v.srcObject = c.captureStream(10);
    try { await Promise.race([v.play(), new Promise((_, nein) => setTimeout(() => nein(new Error('spielt nicht ab')), 5000))]); return { spielt: true }; }
    catch (e) { return { spielt: false, grund: String(e.message ?? e) }; }
  }).catch((e) => ({ spielt: false, grund: e.message.split('\n')[0] }));
  if (!p.bildstrom.spielt) {
    p.schritte.push({ name: 'QR-Scan in der App (Kamera simuliert)', ok: null, nichtPruefbar: `Bildstrom im video-Element spielt in diesem Browser-Build nicht ab (${p.bildstrom.grund}); Kamera-Weg hier nicht prüfbar, Decoder in Schritt 1 geprüft` });
    console.log('  – QR-Scan in der App: hier nicht prüfbar (Bildstrom spielt nicht ab)');
  } else await schritt(p, 'QR-Scan in der App (Kamera simuliert)', async () => {
    await s2.goto(`${APP}/`);
    await warteText(s2, 'Wie spielt ihr?');
    await klick(s2, 'Als Familie oder Gruppe');
    await s2.fill('#teamname', `Matrix ${name}`);
    await klick(s2, 'Los geht');
    await warteText(s2, 'Alle Orte');
    await klick(s2, 'Testort Nord', 'button.ortskarte');
    await warteText(s2, 'Seid ihr vor Ort?');
    await klick(s2, 'QR-Code scannen');
    const t = Date.now();
    try { await warteText(s2, 'QR-Code gescannt', 20000); } catch (e) {
      const zustand = await s2.evaluate(() => { const v = document.querySelector('dialog video'); return { attrappe: window.__kameraAttrappe ?? false, mediaDevices: !!navigator.mediaDevices, captureStream: typeof HTMLCanvasElement.prototype.captureStream, status: document.querySelector('dialog [role=status]')?.textContent, video: v ? { breite: v.videoWidth, hoehe: v.videoHeight, bereit: v.readyState, pausiert: v.paused } : null }; }).catch((x) => ({ fehler: x.message }));
      throw new Error(`${e.message.split('\n')[0]} · Zustand: ${JSON.stringify(zustand)}`);
    }
    const ms = Date.now() - t;
    pruefe(await s2.evaluate(() => window.__kameraAttrappe === true), 'Kamera-Attrappe nicht benutzt');
    return `bestätigt nach ${ms} ms`;
  });
  await kontext2.close();

  // 3. Offline spielen, danach ohne Doppelzählung übertragen
  const g = await lk.anfrage(`/api/v1/freigaben/${quest.daten.id}/gruppen`, { methode: 'POST', json: { bezeichnung: { chromium: 'Biber', firefox: 'Fuchs', webkit: 'Luchs' }[name] } });
  pruefe(g.status === 201, `Gruppe: ${g.status} ${g.text}`);
  const kontext3 = await browser.newContext({ viewport: { width: 820, height: 1180 } });
  const s3 = await kontext3.newPage();
  s3.on('pageerror', (e) => p.konsole.push(`Ausnahme: ${e.message}`));
  const stand = async () => {
    const f = await lk.anfrage(`/api/v1/freigaben/${quest.daten.id}`);
    const gr = f.daten.gruppen.find((x) => x.id === g.daten.id);
    return Object.fromEntries(gr.stationen.map((st) => [st.ort, st.aufgabenFertig]));
  };
  await schritt(p, 'Schulgruppe: Beitritt, zwei Aufgaben vor Ort', async () => {
    await s3.goto(`${APP}/#/beitritt?code=${g.daten.code}`);
    await warteText(s3, 'Code der Gruppe');
    await klick(s3, 'Beitreten', 'button');
    await warteText(s3, 'Ihr seid Gruppe');
    await klick(s3, 'Zur Karte', 'a');
    await warteText(s3, 'Alle Orte');
    await springe(s3, '#/ort/testort-nord?code=NORD-1234');
    await warteText(s3, 'vor Ort, QR-Code gescannt');
    await klick(s3, 'Los geht');
    await warteText(s3, 'Welche Farbe');
    await klick(s3, 'Grün', 'button[data-antwort]');
    await klick(s3, 'Weiter', 'button');
    await warteText(s3, 'Nächste Aufgabe');
    await klick(s3, 'Nächste Aufgabe', 'a');
    await warteText(s3, 'zuerst schützen');
    await klick(s3, 'Den Wald', 'button[data-antwort]');
    await klick(s3, 'Alle sind einverstanden', 'button');
    await klick(s3, 'Weiter', 'button');
    await warteText(s3, 'geschafft');
    await springe(s3, '#/karte');
    await warteText(s3, 'Alles übertragen', 30000);
    return await stand();
  });
  await schritt(p, 'Offline-Paket vollständig im Gerät', async () => (p.offlinePaket = await offlineBereit(s3)));
  await schritt(p, 'Netz weg: neu laden, weiterspielen', async () => {
    await kontext3.setOffline(true);
    netz(false);
    await pause(500);
    await s3.reload();
    await warteText(s3, 'Alle Orte', 20000);
    await springe(s3, '#/ort/testort-sued');
    await klick(s3, 'Im Klassenzimmer spielen');
    await klick(s3, 'Los geht');
    await warteText(s3, 'Wie viele Testorte');
    await klick(s3, 'Einen', 'button[data-antwort]');
    await klick(s3, 'Zwei', 'button[data-antwort]');
    await klick(s3, 'Weiter', 'button');
    await warteText(s3, 'geschafft');
    await springe(s3, '#/karte');
    await warteText(s3, 'Offline', 15000);
    const anzeige = await s3.evaluate(() => document.getElementById('netz')?.textContent ?? '');
    const server = await stand();
    pruefe(!server['testort-sued'], `Server hat offline Gespieltes schon: ${JSON.stringify(server)}`);
    return { anzeige, server };
  });
  await schritt(p, 'Netz zurück: übertragen, ohne Doppelzählung', async () => {
    netz(true);
    await kontext3.setOffline(false);
    await warteText(s3, 'Alles übertragen', 60000);
    const nachher = await stand();
    pruefe(nachher['testort-nord'] === 2 && nachher['testort-sued'] === 1, `erwartet 2 + 1: ${JSON.stringify(nachher)}`);
    // noch einmal laden und abgleichen: nichts darf doppelt ankommen
    await s3.reload();
    await warteText(s3, 'Alles übertragen', 30000);
    await pause(2000);
    const zweimal = await stand();
    pruefe(JSON.stringify(zweimal) === JSON.stringify(nachher), `nach erneutem Abgleich anders: ${JSON.stringify(zweimal)}`);
    return { nachher, zweimal };
  });
  await kontext3.close();
  await browser.close();
  p.fehler.push(...p.konsole.filter((z) => !/Failed to fetch|NetworkError|Load failed|network connection was lost|Could not connect/i.test(z)));
}

proxy.close();
ergebnis.zeitpunkt = new Date().toISOString();
ergebnis.zusammenfassung = Object.fromEntries(Object.entries(ergebnis.browser).map(([n, p]) => [n, { version: p.version, schritte: `${p.schritte.filter((s) => s.ok).length} von ${p.schritte.filter((s) => s.ok !== null).length}`, nichtPruefbar: p.schritte.filter((s) => s.ok === null).map((s) => s.name), fehler: p.fehler.length, qrWeg: p.qr?.weg ?? null }]));
writeFileSync(join(AUSGABE, 'browsermatrix.json'), JSON.stringify(ergebnis, null, 2));
console.log('\n', JSON.stringify(ergebnis.zusammenfassung, null, 2));
const fehler = Object.values(ergebnis.browser).flatMap((p) => p.fehler);
console.log(fehler.length ? `${fehler.length} Fehler:\n${fehler.join('\n')}` : 'Keine Fehler.');
process.exit(fehler.length ? 1 : 0);

// Messung KI-Bild (Option 1) im echten Browser gegen die Instanz mit den echten Inhalten und dem KI-Bilddienst mit
// Grafikkarte (compose.ki.yaml): Eine Familie (simuliert) hat die Abschlussaufgabe geschafft und öffnet „Euer Bild“.
//  1. Baukasten: Der Auftrag an die KI steht sichtbar, entsteht nur aus Bausteinen (kein Textfeld), ändert sich mit
//     Hauptmotiv und Farbstimmung und ist gleich dem Auftrag aus spiele/collage/prompt.js.
//  2. Fünf KI-Bilder über die Oberfläche: Bild mit „KI-generiert“ (im Bild und daneben), Auftrag daneben; Zeit bis zum Bild.
//  3. Zehn Aufträge nacheinander über die Schnittstelle: Rechenzeit des Modells, Wartezeit, Gesamtzeit.
//  4. Spitzenlast: 9 Aufträge gleichzeitig (eine Grafikkarte, Warteschlange), dazu einer über die Oberfläche:
//     wer nicht innerhalb der Frist drankommt, bekommt die Collage; die Oberfläche zeigt sie nach höchstens 30 Sekunden.
//  5. Ohne Netz: die Collage sofort.
// axe-core auf der Seite mit KI-Bild und mit Rückfall. Alle Personen simuliert; Ergebnis: $AUSGABE/kibild.json.

import { seite, js, klick, klickWahl, tippe, warteText, springe, foto, schritt, axe, sammleProtokoll, abschluss, pause } from './werkzeug.js';
import { offline } from './offline.js';
import { baueKiPrompt } from '../../spiele/collage/prompt.js';
import { readFileSync } from 'node:fs';

const APP = process.env.APP_URL ?? 'http://localhost:8080';
const messung = { simuliert: true, hinweis: 'Familie und Aufträge sind simuliert (skriptgesteuert); Bildmodell, Schnittstelle und Oberfläche sind echt.' };
const bausteine = JSON.parse(readFileSync(new URL('../../inhalte/prompt-bausteine.json', import.meta.url), 'utf8'));
const pruefe = (b, t) => { if (!b) throw new Error(t); };

messung.dienst = await (await fetch(`${APP}/konfiguration.json`)).json().then((k) => k.ki).catch(() => null);

const s = await seite({ breite: 1280, hoehe: 1000 });
await schritt('Familie mit geschaffter Abschlussaufgabe (simuliert)', async () => {
  await s.gehe(`${APP}/`);
  await warteText(s, 'Wie spielt ihr?');
  await klick(s, 'Als Familie oder Gruppe');
  await tippe(s, '#teamname', 'Die Bildermacher');
  await klick(s, 'Los geht');
  await warteText(s, 'Alle Orte');
  await pause(500);
  await js(s, `(async () => {
    const sp = await import('./app/js/speicher.js');
    const m = await import('./app/js/inhalte.js');
    const i = await m.ladeInhalte();
    const t = await sp.lies('team');
    const f = i.ortNach.get(i.finale);
    t.stationen[f.id] = { status: 'abgeschlossen', verifikation: 'qr', begonnen: new Date().toISOString(), beendet: new Date().toISOString(), aktivSekunden: 900 };
    for (const nr of f.aufgaben) { const a = await m.aufgabe(f.id + '/' + nr); t.laeufe[a.kennung] = { id: crypto.randomUUID(), aufgabe: a.kennung, geloest: true, versuche: 1, dauerSekunden: 300, items: a.belohnung, beendet: new Date().toISOString() }; }
    t.items = i.items.map((x) => x.id);
    t.bild = null;
    await sp.schreibe('team', t);
    return true;
  })()`);
  await s.sende('Page.reload', {});
  await warteText(s, 'Alle Orte');
  await springe(s, '#/bild');
  await warteText(s, 'KI-Bild ausprobieren', 15000);
});

const auftragImBild = () => js(s, `document.getElementById('ki-auftrag')?.textContent ?? ''`);
await schritt('Baukasten: Auftrag nur aus Bausteinen, sichtbar, gleich prompt.js', async () => {
  const freitext = await js(s, `document.querySelectorAll('.ki-bereich textarea, .ki-bereich input:not([type=radio]):not([type=checkbox])').length`);
  pruefe(freitext === 0, `${freitext} Textfelder im KI-Bereich`);
  const motive = await js(s, `[...document.querySelectorAll('input[name=ki-motiv]')].map((e) => e.id.replace('ki-motiv-', ''))`);
  const proben = [];
  for (const [motiv, farbstimmung] of [[motive[0], 'sommer'], [motive[3], 'nacht'], [motive.at(-1), 'abend']]) {
    await klickWahl(s, `#ki-motiv-${motiv}`);
    await klickWahl(s, `#regler-farbstimmung-${farbstimmung}`);
    await pause(150);
    const sichtbar = await auftragImBild();
    const erwartet = baueKiPrompt(motiv, { farbstimmung }, bausteine).de;
    pruefe(sichtbar === erwartet, `Auftrag ${motiv}/${farbstimmung}: „${sichtbar}“ statt „${erwartet}“`);
    proben.push({ motiv, farbstimmung, auftrag: sichtbar });
  }
  messung.baukasten = { motive: motive.length, textfelder: freitext, proben };
});

async function malen() {
  await klick(s, 'KI-Bild malen lassen', 'button');
  await s.warte(`document.querySelector('.ki-bereich')?.dataset.kiErgebnis && document.querySelector('.ki-bereich').dataset.kiErgebnis !== 'laeuft'`, 45000);
  return js(s, `(() => { const e = document.querySelector('.ki-bereich'); const fig = e.querySelector('.ki-ergebnis figure'); return { ergebnis: e.dataset.kiErgebnis, grund: e.dataset.kiGrund ?? null, ms: Number(e.dataset.kiMs), marke: fig?.querySelector('.ki-marke')?.textContent ?? null, alt: fig?.querySelector('img')?.alt ?? null, auftragDaneben: e.querySelector('.ki-ergebnis .ki-auftrag')?.textContent ?? null, hinweis: e.querySelector('.ki-ergebnis .leise')?.textContent ?? null }; })()`);
}

await schritt('Fünf KI-Bilder über die Oberfläche', async () => {
  const motive = await js(s, `[...document.querySelectorAll('input[name=ki-motiv]')].map((e) => e.id.replace('ki-motiv-', ''))`);
  const reihe = [];
  for (const [k, farbstimmung] of ['morgen', 'sommer', 'abend', 'nacht', 'sandstein'].entries()) {
    const motiv = motive[(k * 3) % motive.length];
    await klickWahl(s, `#ki-motiv-${motiv}`);
    await klickWahl(s, `#regler-farbstimmung-${farbstimmung}`);
    const r = await malen();
    pruefe(r.ergebnis === 'bild', `${motiv}/${farbstimmung}: ${r.ergebnis} (${r.grund})`);
    pruefe(r.marke === 'KI-generiert', `Kennzeichnung fehlt: ${r.marke}`);
    pruefe(r.auftragDaneben === baueKiPrompt(motiv, { farbstimmung }, bausteine).de, 'Auftrag neben dem Bild anders');
    reihe.push({ motiv, farbstimmung, ms: r.ms, ergebnis: r.ergebnis });
    if (k === 2) { await foto(s, 'ki-bild'); await axe(s, 'ki-bild'); }
  }
  messung.oberflaeche = reihe;
});

await schritt('Zehn Aufträge nacheinander über die Schnittstelle', async () => {
  const ids = Object.keys(bausteine.items);
  const reihe = [];
  for (let k = 0; k < 10; k++) {
    const t = Date.now();
    const r = await fetch(`${APP}/api/v1/ki-bild`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ motiv: ids[(k * 5) % ids.length], farbstimmung: ['morgen', 'sommer', 'abend', 'nacht', 'sandstein'][k % 5] }) });
    const d = await r.json();
    pruefe(r.status === 200 && d.art === 'ki-generiert' && /^data:image\/webp;base64,/.test(d.bild), `Auftrag ${k}: ${r.status} ${d.fehler ?? ''}`);
    reihe.push({ motiv: d.motiv, farbstimmung: d.farbstimmung, status: r.status, rechenzeitMs: d.rechenzeitMs, wartezeitMs: d.wartezeitMs, gesamtMs: d.gesamtMs, clientMs: Date.now() - t, bytes: Math.round(d.bild.length * 0.75), modell: d.modell, simuliert: d.simuliert });
  }
  messung.schnittstelle = reihe;
});

await schritt('Spitzenlast: 9 gleichzeitig plus einer über die Oberfläche', async () => {
  const ids = Object.keys(bausteine.items);
  const start = Date.now();
  const last = Array.from({ length: 9 }, (_, k) => fetch(`${APP}/api/v1/ki-bild`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ motiv: ids[(k * 7 + 1) % ids.length], farbstimmung: 'abend' }) })
    .then(async (r) => { const d = await r.json(); return { status: r.status, grund: d.grund ?? null, wartezeitMs: d.wartezeitMs ?? null, ms: Date.now() - start }; }));
  await pause(300);
  const ui = await malen();
  const ergebnisse = await Promise.all(last);
  messung.spitzenlast = {
    gleichzeitig: 9,
    bilder: ergebnisse.filter((e) => e.status === 200).length,
    collageNachFrist: ergebnisse.filter((e) => e.status === 504).length,
    sonstige: ergebnisse.filter((e) => ![200, 504].includes(e.status)).map((e) => e.status),
    langsamstesBildMs: Math.max(...ergebnisse.filter((e) => e.status === 200).map((e) => e.ms)),
    rueckfallMs: ergebnisse.filter((e) => e.status === 504).map((e) => e.ms),
    oberflaeche: ui,
    einzeln: ergebnisse,
  };
  pruefe(ui.ergebnis === 'collage' && ui.ms <= 31000, `Oberfläche unter Last: ${JSON.stringify(ui)}`);
  pruefe(ergebnisse.every((e) => e.status === 200 || e.status === 504), 'unerwarteter Status unter Last');
  await foto(s, 'ki-rueckfall');
  await axe(s, 'ki-rueckfall');
});

await schritt('Ohne Netz: Collage sofort', async () => {
  await offline(s, true);
  const r = await malen();
  await offline(s, false);
  messung.ohneNetz = r;
  pruefe(r.ergebnis === 'collage' && r.ms < 5000, `ohne Netz: ${JSON.stringify(r)}`);
});

messung.zustand = await (await fetch(`${APP}/api/v1/status`)).json().catch(() => null);
sammleProtokoll('familie', s, [/ERR_INTERNET_DISCONNECTED/, /Failed to fetch/, /status of (502|503|504)/]);
abschluss('kibild.json', { messung });

// KI-Bild (Option 1), Server: Auftrag nur aus Bausteinen, Warteschlange, Frist und jeder Rückfallweg (die App zeigt
// dann die Collage). Der Bilddienst ist hier eine Attrappe (liefert ein kleines WebP, hängt oder ist nicht da).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, mkdirSync, writeFileSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { starteInstanz, freierPort, WURZEL } from './hilfe.js';
import { baueKiPrompt } from '../spiele/collage/prompt.js';
import bausteine from '../inhalte/prompt-bausteine.json' with { type: 'json' };

const WEBP = Buffer.from('UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==', 'base64'); // 1 × 1 Pixel
let attrappe; let attrappeUrl; let verhalten = 'gut'; const auftraege = [];

before(async () => {
  const port = await freierPort();
  attrappe = createServer((req, res) => {
    let roh = '';
    req.on('data', (d) => { roh += d; });
    req.on('end', () => {
      auftraege.push(JSON.parse(roh));
      if (verhalten === 'haengt') return; // antwortet nie
      if (verhalten === 'kaputt') { res.writeHead(500); res.end('{}'); return; }
      setTimeout(() => { res.writeHead(200, { 'Content-Type': 'image/webp', 'X-Modell': 'attrappe', 'X-Rechenzeit-Ms': '300' }); res.end(WEBP); }, 300);
    });
  });
  await new Promise((ok) => attrappe.listen(port, '127.0.0.1', ok));
  attrappeUrl = `http://127.0.0.1:${port}`;
});
after(() => attrappe.close());

const auftrag = (inst, daten) => fetch(`${inst.url}/api/v1/ki-bild`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten) }).then(async (r) => ({ status: r.status, daten: await r.json() }));

test('Auftrag nur aus Bausteinen: Dienst bekommt genau den englischen Auftrag aus prompt.js, Bild als data:-URL, „ki-generiert“', async () => {
  const inst = await starteInstanz({ inhaltsWurzel: WURZEL, ki: { dienst: attrappeUrl, fristMs: 5000 } });
  try {
    verhalten = 'gut'; auftraege.length = 0;
    const r = await auftrag(inst, { motiv: 'kuppel', farbstimmung: 'nacht', prompt: 'ein Freitext, der ignoriert wird' });
    assert.equal(r.status, 200);
    assert.equal(r.daten.art, 'ki-generiert');
    assert.equal(r.daten.simuliert, false);
    assert.equal(r.daten.prompt.de, baueKiPrompt('kuppel', { farbstimmung: 'nacht' }, bausteine).de);
    assert.equal(auftraege[0].prompt, baueKiPrompt('kuppel', { farbstimmung: 'nacht' }, bausteine).en);
    assert.doesNotMatch(JSON.stringify(auftraege), /Freitext/);
    assert.match(r.daten.bild, /^data:image\/webp;base64,/);
    assert.equal((await auftrag(inst, { motiv: '<script>' })).status, 400);
    assert.equal((await auftrag(inst, { motiv: 'kuppel', farbstimmung: 'unbekannt' })).daten.farbstimmung, 'sommer');
  } finally { await inst.stopp(); }
});

test('Rückfall: Dienst hängt → 504 „frist“ nach der Frist; Dienst kaputt → 502; Dienst fehlt → 502', async () => {
  const inst = await starteInstanz({ inhaltsWurzel: WURZEL, ki: { dienst: attrappeUrl, fristMs: 1200 } });
  try {
    verhalten = 'haengt';
    const t = Date.now();
    const r = await auftrag(inst, { motiv: 'dampflok', farbstimmung: 'abend' });
    assert.equal(r.status, 504); assert.equal(r.daten.grund, 'frist');
    assert.ok(Date.now() - t >= 1100 && Date.now() - t < 3000, `${Date.now() - t} ms`);
    verhalten = 'kaputt';
    const k = await auftrag(inst, { motiv: 'dampflok', farbstimmung: 'abend' });
    assert.equal(k.status, 502); assert.equal(k.daten.grund, 'dienst');
  } finally { await inst.stopp(); verhalten = 'gut'; }
  const ohne = await starteInstanz({ inhaltsWurzel: WURZEL, ki: { dienst: `http://127.0.0.1:${await freierPort()}`, fristMs: 2000 } });
  try { const r = await auftrag(ohne, { motiv: 'ziegel' }); assert.equal(r.status, 502); assert.equal(r.daten.grund, 'dienst'); } finally { await ohne.stopp(); }
});

test('Warteschlange: eine Grafikkarte, Aufträge nacheinander; wer nicht in der Frist drankommt, bekommt 504', async () => {
  const inst = await starteInstanz({ inhaltsWurzel: WURZEL, ki: { dienst: attrappeUrl, parallel: 1, fristMs: 1000 } });
  try {
    verhalten = 'gut';
    const r = await Promise.all(Array.from({ length: 6 }, (_, k) => auftrag(inst, { motiv: Object.keys(bausteine.items)[k], farbstimmung: 'morgen' })));
    const gut = r.filter((x) => x.status === 200);
    const frist = r.filter((x) => x.status === 504);
    assert.ok(gut.length >= 2 && gut.length <= 4, `${gut.length} fertig`);
    assert.equal(gut.length + frist.length, 6);
    assert.ok(gut.some((x) => x.daten.wartezeitMs >= 250), 'spätere Aufträge haben gewartet');
  } finally { await inst.stopp(); }
});

test('Ohne Dienst: vorab erzeugtes Beispielbild (simuliert) nur bei genau passendem Auftrag; sonst 404', async () => {
  const wurzel = mkdtempSync(join(tmpdir(), 'spur-ki-'));
  try {
    cpSync(join(WURZEL, 'inhalte'), join(wurzel, 'inhalte'), { recursive: true });
    cpSync(join(WURZEL, 'assets'), join(wurzel, 'assets'), { recursive: true });
    mkdirSync(join(wurzel, 'inhalte/ki-beispiele'), { recursive: true });
    const p = baueKiPrompt('ziegel', { farbstimmung: 'abend' }, bausteine);
    writeFileSync(join(wurzel, 'inhalte/ki-beispiele/ziegel--abend.webp'), WEBP);
    writeFileSync(join(wurzel, 'inhalte/ki-beispiele/index.json'), JSON.stringify({ simuliert: true, modell: 'black-forest-labs/FLUX.2-klein-4B', bilder: { [p.schluessel]: { datei: 'ziegel--abend.webp', de: p.de, en: p.en, seed: 1 } } }));
    const inst = await starteInstanz({ inhaltsWurzel: wurzel });
    try {
      const r = await auftrag(inst, { motiv: 'ziegel', farbstimmung: 'abend' });
      assert.equal(r.status, 200); assert.equal(r.daten.simuliert, true); assert.equal(r.daten.prompt.en, p.en);
      const k = await auftrag(inst, { motiv: 'ziegel', farbstimmung: 'nacht' });
      assert.equal(k.status, 404); assert.equal(k.daten.grund, 'kein-beispiel');
    } finally { await inst.stopp(); }
  } finally { rmSync(wurzel, { recursive: true, force: true }); }
});

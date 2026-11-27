// Archivprobe mit Bildbeiträgen (simuliert): Export, Migration und Archiv einschließlich freigegebener Bildbeiträge.
//
//  1. Eine Lehrkraft (Zugangsschlüssel) legt drei Lerngruppen mit je einer Quest und 16 Gruppen an; jede Gruppe tritt
//     mit ihrem Code bei (Gerätetoken wie in der App).
//  2. Im Browser entstehen echte Collagen mit dem Collage-Modul der App (spiele/collage, PNG 2048 × 2048 und Vorschau
//     höchstens 512 × 512), aus den echten Sammelstücken, mit wechselnden Reglern und 1 bis 12 Stücken.
//  3. Jede Schulgruppe überträgt ihr Bild wie die App (wartet auf die Lehrkraft); Familien übertragen mit eigener
//     Freigabe. Die Lehrkraft gibt frei, lehnt ab oder lässt warten.
//  4. Export über die Verwaltung (archiv.zip, Umfang „archiv“) und über die Ausstellungs-Schnittstelle; Prüfung nach
//     BagIt, Vollständigkeit (genau die freigegebenen Bilder, Byte für Byte wie übertragen), keine Gruppennamen.
//  5. Übernahme in eine leere Instanz, Abgleich über die Ausstellungs-Schnittstelle der neuen Instanz (gleiche
//     Kennungen, gleiche Adressen, gleiche Bytes, gleiche Metadaten), erneuter Export und Vergleich aller Prüfsummen.
//  6. Gegenprobe: ein verändertes Byte in einem Bild wird erkannt, die Übernahme verweigert.
//
// Alle Lehrkräfte, Gruppen, Familien und Bilder sind simuliert (skriptgesteuert). Ergebnis: $AUSGABE/archivprobe.json,
// dazu in $AUSGABE/archivprobe/ das Manifest und die Bildliste; die ZIP-Pakete selbst bleiben lokal (.gitignore).
// Läuft im Prüfcontainer neben Chrome und der Instanz mit echten Inhalten (tools/archivprobe.sh).

import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { seite, js, schritt, fehler, AUSGABE } from './werkzeug.js';
import { klient, starteInstanz } from '../hilfe.js';
import { pruefeArchiv, importiereArchiv, vergleicheManifeste } from '../../server/archiv.js';
import { oeffne } from '../../server/db.js';
import { bildInfo } from '../../server/bilder.js';
import { entpacke, zip } from '../../app/js/kern/zip.js';
import { VORSCHLAEGE } from '../../app/js/kern/namen.js';

const APP = process.env.APP_URL ?? 'http://localhost:8080';
const VERWALTUNG = process.env.VERWALTUNG_SCHLUESSEL ?? 'TEST-VERWALTUNG';
const AUSSTELLUNG = process.env.AUSSTELLUNG_TOKEN ?? 'test-ausstellung';
const KLASSEN = [4, 6, 8];
const FAMILIEN = 9;
// je Quest (16 Gruppen): 13 freigegeben, 2 abgelehnt, 1 wartet
const ENTSCHEIDUNG = (j) => (j < 13 ? 'freigegeben' : j < 15 ? 'abgelehnt' : 'wartet');
const ORDNER = join(AUSGABE, 'archivprobe');
mkdirSync(ORDNER, { recursive: true });

const sha = (b) => createHash('sha256').update(b).digest('hex');
const ms = (t) => Math.round(performance.now() - t);
const pruefe = (bedingung, text) => { if (!bedingung) throw new Error(text); };
const ergebnis = { simuliert: true, hinweis: 'Lehrkraft, Gruppen, Familien und Bilder sind simuliert (skriptgesteuert); die Bilder erzeugt das Collage-Modul der App aus den echten Sammelstücken.' };

// --- 1. Lehrkraft, Lerngruppen, Quests, Gruppen ------------------------------------------------------------------
const verw = klient(APP);
const lk = klient(APP);
const gruppen = [];   // { klasse, quest, name, token, geraet }
let items = [];
let orte = [];
await schritt('Lehrkraft, drei Lerngruppen, 48 Gruppen', async () => {
  pruefe((await verw.anfrage('/api/v1/anmeldung/verwaltung', { methode: 'POST', json: { schluessel: VERWALTUNG } })).status === 200, 'Verwaltung: Anmeldung');
  const z = await verw.anfrage('/api/v1/verwaltung/zugangsschluessel', { methode: 'POST', json: { bezeichnung: 'Probeschule, Lehrkraft 1' } });
  pruefe(z.status === 201, `Zugangsschlüssel: ${z.status}`);
  pruefe((await lk.anfrage('/api/v1/anmeldung/schluessel', { methode: 'POST', json: { schluessel: z.daten.schluessel } })).status === 200, 'Lehrkraft: Anmeldung');
  items = JSON.parse((await lk.anfrage('/inhalte/items.json')).text);
  orte = JSON.parse((await lk.anfrage('/inhalte/orte.json')).text).orte;
  for (const klasse of KLASSEN) {
    const lg = await lk.anfrage('/api/v1/lerngruppen', { methode: 'POST', json: { bezeichnung: `Klasse ${klasse}b`, klassenstufe: klasse, einwilligung: true } });
    pruefe(lg.status === 201, `Lerngruppe ${klasse}: ${lg.status} ${lg.text}`);
    const q = await lk.anfrage(`/api/v1/lerngruppen/${lg.daten.id}/freigaben`, { methode: 'POST', json: { titel: 'Sachsen entdecken', zeitrahmen: 'projekttag', orte: orte.map((ort) => ({ ort })) } });
    pruefe(q.status === 201, `Quest ${klasse}: ${q.status} ${q.text}`);
    for (const name of VORSCHLAEGE.Tiere) {
      const g = await lk.anfrage(`/api/v1/freigaben/${q.daten.id}/gruppen`, { methode: 'POST', json: { bezeichnung: name } });
      pruefe(g.status === 201, `Gruppe ${name}: ${g.status} ${g.text}`);
      const geraet = klient(APP);
      const b = await geraet.anfrage('/api/v1/beitritt', { methode: 'POST', json: { code: g.daten.code } });
      pruefe(b.status === 200, `Beitritt ${name}: ${b.status}`);
      gruppen.push({ klasse, quest: q.daten.id, name, token: b.daten.token, geraet });
    }
  }
  pruefe(gruppen.length === KLASSEN.length * 16, `${gruppen.length} Gruppen`);
});

// --- 2. Echte Collagen im Browser ----------------------------------------------------------------------------------
const bilder = [];   // { kennung, png (Buffer), vorschau (Buffer), vorschauTyp, metadaten, optionen, erzeugenMs, herkunft, gruppe? }
await schritt(`Collagen im Browser (${KLASSEN.length * 16 + FAMILIEN})`, async () => {
  const s = await seite({ breite: 820, hoehe: 1180, mobil: true });
  await s.gehe(`${APP}/werkstatt.html`);
  const regler = await js(s, `import('/spiele/collage/index.js').then((m) => m.regler.map((r) => ({ id: r.id, werte: r.werte.map((w) => w.id) })))`);
  const ids = items.map((i) => i.id);
  const anzahl = KLASSEN.length * 16 + FAMILIEN;
  for (let i = 0; i < anzahl; i++) {
    const n = 1 + (i % 12);
    const wahl = Array.from({ length: n }, (_, k) => ids[(i * 5 + k) % ids.length]);
    const optionen = Object.fromEntries(regler.map((r, k) => [r.id, r.werte[(i + k * i) % r.werte.length]]));
    const r = await js(s, `(async () => {
      const m = await import('/spiele/collage/index.js');
      const alle = await (await fetch('/inhalte/items.json')).json();
      const t = performance.now();
      const c = await m.erzeugeCollage(${JSON.stringify(wahl)}.map((id) => alle.find((x) => x.id === id)), ${JSON.stringify(optionen)});
      const dauer = Math.round(performance.now() - t);
      const b64 = async (blob) => { const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
      return { png: await b64(c.png), vorschau: await b64(c.vorschau), vorschauTyp: c.vorschau.type, metadaten: c.metadaten, dauer };
    })()`);
    bilder.push({ kennung: r.metadaten.kennung, png: Buffer.from(r.png, 'base64'), vorschau: Buffer.from(r.vorschau, 'base64'), vorschauTyp: r.vorschauTyp, metadaten: r.metadaten, optionen, erzeugenMs: r.dauer });
  }
  s.schliesse();
  pruefe(new Set(bilder.map((b) => b.kennung)).size === bilder.length, 'Kennungen nicht eindeutig');
  for (const b of bilder) {
    const pi = bildInfo(b.png);
    const vi = bildInfo(b.vorschau);
    pruefe(pi?.typ === 'image/png' && pi.breite === 2048 && pi.hoehe === 2048, `${b.kennung}: PNG ${JSON.stringify(pi)}`);
    pruefe(vi && vi.breite <= 512 && vi.hoehe <= 512 && vi.typ === b.vorschauTyp, `${b.kennung}: Vorschau ${JSON.stringify(vi)}`);
  }
});

// --- 3. Übertragen wie die App, Entscheidung der Lehrkraft -----------------------------------------------------------
const soll = new Map();   // kennung → erwarteter Status
await schritt('Übertragen und entscheiden', async () => {
  const daten = (b, extra = {}) => ({ metadaten: b.metadaten, png: b.png.toString('base64'), vorschau: b.vorschau.toString('base64'), ...extra });
  for (const [i, g] of gruppen.entries()) {
    const b = bilder[i];
    b.herkunft = 'schule';
    b.gruppe = g;
    const r = await g.geraet.anfrage('/api/v1/bildbeitraege', { methode: 'POST', token: g.token, json: daten(b) });
    pruefe(r.status === 201 && r.daten.status === 'wartet', `Schule ${g.name}: ${r.status} ${r.text}`);
  }
  // wiederholte Übertragung (wie nach einem Netzabbruch): kein zweiter Eintrag
  const w = await gruppen[0].geraet.anfrage('/api/v1/bildbeitraege', { methode: 'POST', token: gruppen[0].token, json: daten(bilder[0]) });
  pruefe(w.status === 200 && w.daten.neu === false, `Wiederholung: ${w.status} ${w.text}`);
  ergebnis.wiederholteUebertragung = { status: w.status, neu: w.daten.neu };
  const familie = klient(APP);
  for (const b of bilder.slice(gruppen.length)) {
    b.herkunft = 'familie';
    const r = await familie.anfrage('/api/v1/bildbeitraege', { methode: 'POST', json: daten(b, { freigabe: true }) });
    pruefe(r.status === 201 && r.daten.status === 'freigegeben', `Familie: ${r.status} ${r.text}`);
    soll.set(b.kennung, 'freigegeben');
  }
  for (const quest of new Set(gruppen.map((g) => g.quest))) {
    const liste = (await lk.anfrage(`/api/v1/freigaben/${quest}/bildbeitraege`)).daten;
    pruefe(liste.length === 16 && liste.every((e) => e.status === 'wartet'), `Quest ${quest}: ${liste.length} Bilder`);
    const jeGruppe = bilder.filter((b) => b.gruppe?.quest === quest);
    for (const art of ['freigegeben', 'abgelehnt']) {
      const kennungen = jeGruppe.filter((b, j) => ENTSCHEIDUNG(j) === art).map((b) => b.kennung);
      const r = await lk.anfrage('/api/v1/bildbeitraege/entscheidung', { methode: 'POST', json: { kennungen, freigeben: art === 'freigegeben' } });
      pruefe(r.daten?.geaendert === kennungen.length, `Entscheidung ${art}: ${r.text}`);
    }
    jeGruppe.forEach((b, j) => soll.set(b.kennung, ENTSCHEIDUNG(j)));
  }
  const zaehle = (art) => [...soll.values()].filter((s) => s === art).length;
  ergebnis.bildbeitraege = {
    erzeugt: bilder.length, schule: gruppen.length, familie: FAMILIEN,
    freigegeben: zaehle('freigegeben'), abgelehnt: zaehle('abgelehnt'), wartet: zaehle('wartet'),
    pngBytes: { min: Math.min(...bilder.map((b) => b.png.length)), max: Math.max(...bilder.map((b) => b.png.length)), summe: bilder.reduce((s, b) => s + b.png.length, 0) },
    vorschau: { typen: [...new Set(bilder.map((b) => b.vorschauTyp))], maxBytes: Math.max(...bilder.map((b) => b.vorschau.length)) },
    stueckeJeBild: { min: Math.min(...bilder.map((b) => b.metadaten.items.length)), max: Math.max(...bilder.map((b) => b.metadaten.items.length)) },
    erzeugenMs: { median: [...bilder.map((b) => b.erzeugenMs)].sort((a, b) => a - b)[Math.floor(bilder.length / 2)], max: Math.max(...bilder.map((b) => b.erzeugenMs)) },
  };
});

const freigegeben = bilder.filter((b) => soll.get(b.kennung) === 'freigegeben');
const nichtFrei = bilder.filter((b) => soll.get(b.kennung) !== 'freigegeben');
const nach = new Map(bilder.map((b) => [b.kennung, b]));

/** Alle Einträge der Ausstellungs-Schnittstelle, seitenweise (grenze 10, `seit`). */
async function ausstellungsListe(basis, token) {
  const k = klient(basis);
  const alle = [];
  let seit = '';
  let seiten = 0;
  for (;;) {
    const r = await k.anfrage(`/api/v1/ausstellung/bildbeitraege?grenze=10${seit ? `&seit=${encodeURIComponent(seit)}` : ''}`, { token });
    pruefe(r.status === 200, `Ausstellung ${basis}: ${r.status}`);
    alle.push(...r.daten.eintraege);
    seiten++;
    if (!r.daten.weitere) break;
    seit = r.daten.naechsteSeit;
  }
  return { k, alle, seiten };
}

/** Prüft ein Paket gegen das, was übertragen und freigegeben wurde. */
function pruefePaket(name, bytes, quelle) {
  const p = pruefeArchiv(bytes);
  pruefe(p.ok, `${name}: ${p.fehler.slice(0, 5).join('; ')}`);
  const datei = (pfad) => p.nutzlast.find((d) => d.pfad === pfad)?.inhalt;
  const index = JSON.parse(Buffer.from(datei('data/bildbeitraege/index.json')).toString('utf8'));
  const csvZeilen = Buffer.from(datei('data/bildbeitraege/index.csv')).toString('utf8').trim().split('\n').length - 1;
  const imIndex = new Set(index.map((e) => e.kennung));
  const fehlt = freigegeben.filter((b) => !imIndex.has(b.kennung)).map((b) => b.kennung);
  const zuviel = index.filter((e) => soll.get(e.kennung) !== 'freigegeben').map((e) => e.kennung);
  pruefe(!fehlt.length && !zuviel.length, `${name}: fehlt ${fehlt.length}, zu viel ${zuviel.length}`);
  pruefe(csvZeilen === freigegeben.length, `${name}: CSV ${csvZeilen} Zeilen`);
  let bytesGleich = 0;
  let metaGleich = 0;
  for (const e of index) {
    const b = nach.get(e.kennung);
    const png = Buffer.from(datei(`data/bildbeitraege/${e.datei}`));
    const vorschau = Buffer.from(datei(`data/bildbeitraege/${e.vorschau}`));
    const pi = bildInfo(png);
    pruefe(pi.breite === 2048 && pi.hoehe === 2048, `${name}: ${e.datei} ${pi.breite} × ${pi.hoehe}`);
    if (sha(png) === sha(b.png) && sha(png) === e.sha256 && vorschau.equals(b.vorschau)) bytesGleich++;
    const q = quelle.get(e.kennung);
    if (e.erstellt === b.metadaten.erstellt && e.art === b.metadaten.art && JSON.stringify(e.items) === JSON.stringify(b.metadaten.items) && e.freigegeben === q.freigegeben && e.herkunft === b.herkunft) metaGleich++;
  }
  pruefe(bytesGleich === index.length, `${name}: ${index.length - bytesGleich} Bilder mit anderen Bytes`);
  pruefe(metaGleich === index.length, `${name}: ${index.length - metaGleich} Bilder mit anderen Metadaten`);
  // keine Gruppennamen, keine nicht freigegebenen Bilder im Bildteil
  const bildteil = Buffer.concat(p.nutzlast.filter((d) => d.pfad.startsWith('data/bildbeitraege/') && !d.pfad.endsWith('.png') && !/vorschau\./.test(d.pfad)).map((d) => Buffer.from(d.inhalt))).toString('utf8');
  const namen = VORSCHLAEGE.Tiere.filter((n) => bildteil.includes(n));
  pruefe(!namen.length, `${name}: Gruppennamen im Bildteil: ${namen.join(', ')}`);
  const roh = Buffer.from(bytes).toString('latin1');
  const fremd = nichtFrei.filter((b) => roh.includes(b.kennung)).length;
  pruefe(fremd === 0, `${name}: ${fremd} nicht freigegebene Kennungen im Paket`);
  return {
    p, index,
    bericht: {
      zipBytes: bytes.length, dateien: p.nutzlast.length, nutzlastBytes: p.nutzlast.reduce((s, d) => s + d.inhalt.length, 0),
      inhaltsdateien: p.nutzlast.filter((d) => d.pfad.startsWith('data/inhaltspaket/')).length,
      bildbeitraege: index.length, bilddateien: p.nutzlast.filter((d) => /^data\/bildbeitraege\/[0-9a-f-]{36}(\.png|-vorschau\.)/.test(d.pfad)).length,
      csvZeilen, bagit: { ok: p.ok, fehler: p.fehler.length },
      vollstaendig: { fehlen: fehlt.length, zuViel: zuviel.length, nichtFreigegebeneKennungenImPaket: fremd, gruppennamenImBildteil: namen.length },
      bytesWieUebertragen: bytesGleich, metadatenGleich: metaGleich,
    },
  };
}

// --- 4. Export aus der Instanz -----------------------------------------------------------------------------------
let quelleListe;
let paket;
await schritt('Export: archiv.zip über Verwaltung und Ausstellung', async () => {
  const q = await ausstellungsListe(APP, AUSSTELLUNG);
  pruefe(q.alle.length === freigegeben.length, `Ausstellung vor dem Export: ${q.alle.length}`);
  quelleListe = new Map(q.alle.map((e) => [e.kennung, e]));
  let t = performance.now();
  const a = await verw.anfrage('/api/v1/verwaltung/archiv.zip?umfang=archiv');
  const exportMs = ms(t);
  pruefe(a.status === 200 && a.kopf.get('content-type') === 'application/zip', `Verwaltung: ${a.status}`);
  writeFileSync(join(ORDNER, 'spurensuche-archiv.zip'), a.roh);
  t = performance.now();
  paket = pruefePaket('Verwaltung', a.roh, quelleListe);
  const pruefMs = ms(t);
  t = performance.now();
  const aus = await q.k.anfrage('/api/v1/ausstellung/archiv.zip', { token: AUSSTELLUNG });
  const ausMs = ms(t);
  pruefe(aus.status === 200, `Ausstellung archiv.zip: ${aus.status}`);
  writeFileSync(join(ORDNER, 'ausstellung-archiv.zip'), aus.roh);
  const aP = pruefePaket('Ausstellung', aus.roh, quelleListe);
  pruefe(aP.bericht.inhaltsdateien === 0, 'Ausstellungspaket mit Inhaltsdateien');
  writeFileSync(join(ORDNER, 'manifest-sha256.txt'), paket.p.manifest);
  writeFileSync(join(ORDNER, 'bildbeitraege-index.json'), JSON.stringify(paket.index, null, 2));
  ergebnis.quelle = { ausstellungEintraege: q.alle.length, ausstellungSeiten: q.seiten };
  ergebnis.export = { ...paket.bericht, dauerMs: exportMs, pruefungMs: pruefMs };
  ergebnis.exportAusstellung = { ...aP.bericht, dauerMs: ausMs };
});

// --- 5. Übernahme in eine leere Instanz ----------------------------------------------------------------------------
await schritt('Übernahme in eine leere Instanz, Abgleich über die Ausstellung, zweiter Export', async () => {
  const ziel = mkdtempSync(join(tmpdir(), 'spur-archivprobe-'));
  let b;
  try {
    const db = oeffne(join(ziel, 'neu.db'));
    const t = performance.now();
    // wie bei einer echten Übergabe: das Paket kommt als Datei, nicht aus dem Speicher der alten Instanz
    const imp = await importiereArchiv({ db, zielWurzel: join(ziel, 'inhalt'), zipBytes: readFileSync(join(ORDNER, 'spurensuche-archiv.zip')) });
    const importMs = ms(t);
    db.close();
    b = await starteInstanz({ datenbank: join(ziel, 'neu.db'), inhaltsWurzel: join(ziel, 'inhalt') });
    const status = (await klient(b.url).anfrage('/api/v1/status')).daten;
    pruefe(status.ok && status.inhaltFehler === 0, `neue Instanz: ${JSON.stringify(status).slice(0, 200)}`);
    const n = await ausstellungsListe(b.url, b.cfg.ausstellungToken);
    const kennungenGleich = n.alle.length === quelleListe.size && n.alle.every((e) => quelleListe.has(e.kennung));
    pruefe(kennungenGleich, `neue Instanz: ${n.alle.length} Einträge`);
    let gleich = 0;
    let adressenGleich = 0;
    for (const e of n.alle) {
      const q = quelleListe.get(e.kennung);
      const o = nach.get(e.kennung);
      const bild = await n.k.anfrage(e.bild, { token: b.cfg.ausstellungToken });
      const vorschau = await n.k.anfrage(e.vorschau, { token: b.cfg.ausstellungToken });
      if (e.bild === q.bild && e.vorschau === q.vorschau) adressenGleich++;
      if (JSON.stringify(e) === JSON.stringify(q) && sha(bild.roh) === sha(o.png) && bild.kopf.get('etag') === `"${sha(o.png)}"` && vorschau.roh.equals(o.vorschau)) gleich++;
    }
    pruefe(gleich === n.alle.length, `neue Instanz: ${n.alle.length - gleich} Bilder abweichend`);
    const v = klient(b.url);
    pruefe((await v.anfrage('/api/v1/anmeldung/verwaltung', { methode: 'POST', json: { schluessel: b.cfg.verwaltungSchluessel } })).status === 200, 'neue Instanz: Verwaltung');
    const zweit = await v.anfrage('/api/v1/verwaltung/archiv.zip?umfang=archiv');
    const p2 = pruefeArchiv(zweit.roh);
    pruefe(p2.ok, `zweiter Export: ${p2.fehler.slice(0, 3).join('; ')}`);
    const vergleich = vergleicheManifeste(paket.p.manifest, p2.manifest);
    pruefe(vergleich.gleich, `zweiter Export: abweichend ${vergleich.abweichend.join(', ')}`);
    ergebnis.uebernahme = {
      dateien: imp.dateien, bildbeitraege: imp.bildbeitraege, dauerMs: importMs, inhaltFehler: status.inhaltFehler,
      ausstellung: { eintraege: n.alle.length, seiten: n.seiten, kennungenGleich, adressenGleich, bilderUndMetadatenGleich: gleich },
    };
    ergebnis.zweiterExport = { dateien: p2.nutzlast.length, bagitOk: p2.ok, alleDateienGleich: vergleich.gleich, verglichen: vergleich.dateien, abweichend: vergleich.abweichend };
  } finally {
    await b?.stopp();
    rmSync(ziel, { recursive: true, force: true });
  }
});

// --- 6. Gegenprobe: ein verändertes Byte -------------------------------------------------------------------------
await schritt('Gegenprobe: verändertes Bild wird erkannt, Übernahme verweigert', async () => {
  const eintraege = entpacke(readFileSync(join(ORDNER, 'spurensuche-archiv.zip')));
  const opfer = eintraege.find((e) => /bildbeitraege\/[0-9a-f-]{36}\.png$/.test(e.name));
  const kopie = Uint8Array.from(opfer.inhalt);
  kopie[kopie.length >> 1] ^= 0x01;
  const falsch = zip(eintraege.map((e) => (e === opfer ? { name: e.name, inhalt: kopie } : e)));
  const p = pruefeArchiv(falsch);
  const gemeldet = p.fehler.filter((f) => f.includes('Prüfsumme stimmt nicht'));
  pruefe(!p.ok && gemeldet.length === 1 && gemeldet[0].includes(opfer.name.replace(/^[^/]+\//, '')), `Gegenprobe: ${p.fehler.join('; ')}`);
  const ziel = mkdtempSync(join(tmpdir(), 'spur-gegenprobe-'));
  try {
    const db = oeffne(join(ziel, 'neu.db'));
    let verweigert = false;
    try { await importiereArchiv({ db, zielWurzel: join(ziel, 'inhalt'), zipBytes: falsch }); } catch (e) { verweigert = /Paket fehlerhaft/.test(e.message); }
    const danach = db.prepare('SELECT count(*) AS n FROM bildbeitrag').get().n;
    db.close();
    pruefe(verweigert && danach === 0, 'Gegenprobe: Übernahme nicht verweigert');
    ergebnis.gegenprobe = { veraendertesByte: 1, erkannt: true, meldungen: p.fehler.length, uebernahmeVerweigert: verweigert, bildbeitraegeDanach: danach };
  } finally { rmSync(ziel, { recursive: true, force: true }); }
});

ergebnis.zeitpunkt = new Date().toISOString();
ergebnis.format = 'BagIt 1.0 (RFC 8493) in ZIP, SHA-256 je Datei';
ergebnis.fehler = fehler;
writeFileSync(join(AUSGABE, 'archivprobe.json'), JSON.stringify(ergebnis, null, 2));
console.log(fehler.length ? `${fehler.length} Fehler:\n${fehler.join('\n')}` : `Keine Fehler. ${ergebnis.export?.bildbeitraege} Bildbeiträge im Archiv, Übernahme ${ergebnis.uebernahme?.ausstellung?.bilderUndMetadatenGleich} gleich.`);
process.exit(fehler.length ? 1 : 0);

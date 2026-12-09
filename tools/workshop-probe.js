#!/usr/bin/env node
// Probe für den Änderungsbericht (simuliert): zwei Workshop-Stände W1 und W2 mit den echten Inhalten. Eine Lehrkraft
// gibt eine Quest mit Rückmeldung frei; 8 Gruppen geben nach jedem der 12 Spiele die drei Antworten der App
// (verstanden, Spaß, Schwierigkeit) über dieselbe Schnittstelle wie die App (/api/v1/sync). Danach läuft die Instanz
// mit dem Stand „W2“ weiter (gleiche Datenbank), dieselben Gruppen antworten erneut, mit anderen Quoten. Am Ende lädt
// die Lehrkraft die CSV herunter wie über den Knopf „Rückmeldungen als CSV“.
// Alle Gruppen und Antworten sind simuliert (fester Startwert). Aufruf: node tools/workshop-probe.js <zielordner>
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { starteInstanz, klient, WURZEL } from '../test/hilfe.js';

const ziel = process.argv[2] ?? 'nachweis/tmp/workshop';
mkdirSync(ziel, { recursive: true });
const daten = mkdtempSync(join(tmpdir(), 'spur-workshop-'));
const gemeinsam = { datenbank: join(daten, 'workshop.db'), inhaltsWurzel: WURZEL };

// Quoten je Spiel (Anteil ja / teils bei „verstanden“; zu schwer / zu leicht; kein Spaß). Standard für alle übrigen.
const STANDARD = { v: [0.84, 0.12], d: [0.12, 0.18], n: 0.06 };
const PROFIL = {
  W1: { 'bastei/2': { v: [0.45, 0.35], d: [0.3, 0.1], n: 0.1 }, 'goeltzschtal/3': { v: [0.55, 0.3], d: [0.25, 0.1], n: 0.15 }, 'bautzen/1': { v: [0.8, 0.15], d: [0.5, 0.05], n: 0.2 }, 'frauenkirche/2': { v: [0.92, 0.08], d: [0.05, 0.6], n: 0.1 } },
  // nach den Änderungen: bastei/2 verständlicher, bautzen/1 leichter; goeltzschtal/3 ohne Wirkung
  W2: { 'bastei/2': { v: [0.86, 0.1], d: [0.15, 0.1], n: 0.05 }, 'goeltzschtal/3': { v: [0.56, 0.3], d: [0.25, 0.1], n: 0.15 }, 'bautzen/1': { v: [0.82, 0.14], d: [0.2, 0.1], n: 0.08 }, 'frauenkirche/2': { v: [0.92, 0.08], d: [0.05, 0.6], n: 0.1 } },
};
let saat = 20261210;
const zufall = () => { saat = (saat * 48271) % 2147483647; return saat / 2147483647; };
const wahl = (r, [a, b], werte) => (r < a ? werte[0] : r < a + b ? werte[1] : werte[2]);

const pruefe = (b, t) => { if (!b) throw new Error(t); };
const ergebnis = { simuliert: true, hinweis: 'Gruppen und Antworten sind simuliert (skriptgesteuert, fester Startwert); Inhalte, Schnittstelle, Datenbank und CSV sind die echten.', staende: {} };
let zugang = null; let quest = null; let gruppen = [];
const aufgaben = [];

for (const stand of ['W1', 'W2']) {
  const inst = await starteInstanz({ ...gemeinsam, standBezeichnung: stand });
  try {
    const verw = klient(inst.url);
    const lk = klient(inst.url);
    pruefe((await verw.anfrage('/api/v1/anmeldung/verwaltung', { methode: 'POST', json: { schluessel: inst.cfg.verwaltungSchluessel } })).status === 200, 'Verwaltung');
    if (!zugang) zugang = (await verw.anfrage('/api/v1/verwaltung/zugangsschluessel', { methode: 'POST', json: { bezeichnung: 'Workshop-Probe' } })).daten.schluessel;
    pruefe((await lk.anfrage('/api/v1/anmeldung/schluessel', { methode: 'POST', json: { schluessel: zugang } })).status === 200, 'Lehrkraft');
    if (!quest) {
      const orte = JSON.parse((await lk.anfrage('/inhalte/orte.json')).text).orte;
      for (const ort of orte) for (const nr of JSON.parse((await lk.anfrage(`/inhalte/${ort}/ort.json`)).text).aufgaben) aufgaben.push(`${ort}/${nr}`);
      const lg = await lk.anfrage('/api/v1/lerngruppen', { methode: 'POST', json: { bezeichnung: 'Fokusgruppe', klassenstufe: 6, einwilligung: true } });
      const q = await lk.anfrage(`/api/v1/lerngruppen/${lg.daten.id}/freigaben`, { methode: 'POST', json: { titel: 'Workshop', zeitrahmen: 'projekttag', orte: orte.map((ort) => ({ ort })), rueckmeldung: true } });
      pruefe(q.status === 201, `Quest ${q.status} ${q.text}`);
      quest = q.daten.id;
      for (const name of ['Biber', 'Falke', 'Fuchs', 'Luchs', 'Eule', 'Otter', 'Dachs', 'Igel']) {
        const g = await lk.anfrage(`/api/v1/freigaben/${quest}/gruppen`, { methode: 'POST', json: { bezeichnung: name } });
        const b = await klient(inst.url).anfrage('/api/v1/beitritt', { methode: 'POST', json: { code: g.daten.code } });
        pruefe(b.status === 200, `Beitritt ${name}`);
        gruppen.push({ name, token: b.daten.token });
      }
    }
    let angenommen = 0;
    for (const g of gruppen) {
      const rueckmeldungen = aufgaben.map((aufgabe) => {
        const p = PROFIL[stand][aufgabe] ?? STANDARD;
        return { id: randomUUID(), aufgabe, verstaendlich: wahl(zufall(), p.v, ['ja', 'teils', 'nein']), spass: zufall() < p.n ? 'nein' : zufall() < 0.2 ? 'teils' : 'ja', schwierigkeit: wahl(zufall(), [p.d[0], p.d[1]], ['zu-schwer', 'zu-leicht', 'passend']) };
      });
      const r = await klient(inst.url).anfrage('/api/v1/sync', { methode: 'POST', json: { schluessel: randomUUID(), rueckmeldungen }, token: g.token });
      pruefe(r.status === 200, `Sync ${g.name}: ${r.status} ${r.text}`);
      angenommen += r.daten.angenommen.rueckmeldungen;
    }
    ergebnis.staende[stand] = { gruppen: gruppen.length, spiele: aufgaben.length, angenommen };
    if (stand === 'W2') {
      const csv = await lk.anfrage(`/api/v1/freigaben/${quest}/rueckmeldungen.csv`);
      pruefe(csv.status === 200, `CSV ${csv.status}`);
      writeFileSync(join(ziel, 'rueckmeldungen.csv'), csv.text);
      ergebnis.csv = { zeilen: csv.text.trim().split('\n').length - 1, bytes: Buffer.byteLength(csv.text) };
    }
  } finally { await inst.stopp(); }
}
rmSync(daten, { recursive: true, force: true });
ergebnis.zeitpunkt = new Date().toISOString();
writeFileSync(join(ziel, 'workshop-probe.json'), JSON.stringify(ergebnis, null, 2));
console.log(JSON.stringify(ergebnis, null, 2));

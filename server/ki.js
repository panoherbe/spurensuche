// KI-Bild (optional): Auftrag nur aus geprüften Bausteinen (spiele/collage/prompt.js), Warteschlange vor dem
// Bildmodell, feste Frist. Die App wartet höchstens 30 Sekunden; antwortet der Dienst nicht rechtzeitig, ist voll oder
// fällt aus, bleibt es bei der Item-Collage. Das Bildmodell läuft getrennt (tools/ki-dienst.py oder ein anderer Dienst
// mit derselben Schnittstelle) und ist über SPUR_KI_DIENST austauschbar. Ohne Dienst liefert der Server vorab erzeugte
// Beispielbilder aus inhalte/ki-beispiele/ (simuliert), wenn es für die Wahl eines gibt.

import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { baueKiPrompt } from '../spiele/collage/prompt.js';
import { hash } from '../spiele/_gemeinsam/zufall.js';

export class KiFehler extends Error {
  constructor(status, grund, text) { super(text); this.status = status; this.grund = grund; }
}

/**
 * dienst: Adresse des Bilddienstes (POST <dienst>/bild) oder null; parallel: gleichzeitige Aufträge an den Dienst;
 * fristMs: Höchstdauer je Auftrag einschließlich Warten; maxWartend: längere Schlange wird sofort abgelehnt.
 */
export function erstelleKi({ dienst = null, parallel = 1, fristMs = 29_000, maxWartend = 40, kante = 768, wurzel }) {
  let laufend = 0;
  const schlange = [];
  const zaehler = { auftraege: 0, fertig: 0, frist: 0, voll: 0, fehler: 0, beispiele: 0 };

  const naechster = () => {
    while (laufend < parallel && schlange.length) {
      const w = schlange.shift();
      if (w.abgelaufen) continue;
      laufend += 1;
      w.los();
    }
  };
  async function platz(ende) {
    if (laufend < parallel && !schlange.length) { laufend += 1; return; }
    if (schlange.length >= maxWartend) { zaehler.voll += 1; throw new KiFehler(503, 'voll', 'Gerade malen sehr viele Gruppen. Euer Bild ist die Collage.'); }
    await new Promise((ok, nein) => {
      const w = { los: ok, abgelaufen: false };
      schlange.push(w);
      setTimeout(() => { if (!w.abgelaufen && schlange.includes(w)) { w.abgelaufen = true; schlange.splice(schlange.indexOf(w), 1); zaehler.frist += 1; nein(new KiFehler(504, 'frist', 'Die KI hat nicht rechtzeitig angefangen.')); } }, Math.max(0, ende - Date.now()));
    });
  }

  async function bausteine() {
    try { return JSON.parse(await readFile(resolve(wurzel(), 'inhalte/prompt-bausteine.json'), 'utf8')); }
    catch { throw new KiFehler(404, 'aus', 'Das KI-Bild ist hier nicht eingerichtet.'); }
  }

  async function beispiel(p) {
    let index;
    try { index = JSON.parse(await readFile(resolve(wurzel(), 'inhalte/ki-beispiele/index.json'), 'utf8')); }
    catch { throw new KiFehler(404, 'aus', 'Das KI-Bild ist hier nicht eingerichtet.'); }
    const b = index.bilder?.[p.schluessel];
    if (!b || b.en !== p.en) throw new KiFehler(404, 'kein-beispiel', 'Für diese Wahl gibt es im Demonstrator kein Beispielbild.');
    const daten = await readFile(resolve(wurzel(), 'inhalte/ki-beispiele', b.datei));
    zaehler.beispiele += 1;
    return { daten, typ: 'image/webp', modell: index.modell, simuliert: true, rechenzeitMs: b.rechenzeitMs ?? null };
  }

  /** Ein Auftrag: { motiv, farbstimmung } → { prompt, bild (data:-URL), modell, simuliert, wartezeitMs, rechenzeitMs } */
  async function erzeuge({ motiv, farbstimmung } = {}) {
    const start = Date.now();
    const ende = start + fristMs;
    zaehler.auftraege += 1;
    const p = baueKiPrompt(String(motiv ?? ''), { farbstimmung }, await bausteine());
    if (!p) throw new KiFehler(400, 'baustein', 'Dieses Sammelstück hat keinen geprüften Baustein.');
    let r;
    if (!dienst) r = await beispiel(p);
    else {
      await platz(ende);
      const wartezeitMs = Date.now() - start;
      try {
        const antwort = await fetch(new URL('bild', dienst.endsWith('/') ? dienst : `${dienst}/`), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: p.en, seed: hash(p.schluessel) % 1_000_000, kante }),
          signal: AbortSignal.timeout(Math.max(1, ende - Date.now())),
        });
        if (!antwort.ok) throw new KiFehler(502, 'dienst', 'Die KI ist gerade nicht erreichbar.');
        r = { daten: Buffer.from(await antwort.arrayBuffer()), typ: antwort.headers.get('content-type') ?? 'image/webp', modell: antwort.headers.get('x-modell'), simuliert: false, rechenzeitMs: Number(antwort.headers.get('x-rechenzeit-ms')) || null, wartezeitMs };
      } catch (f) {
        if (f instanceof KiFehler) { zaehler.fehler += 1; throw f; }
        if (f.name === 'TimeoutError' || f.name === 'AbortError') { zaehler.frist += 1; throw new KiFehler(504, 'frist', 'Die KI hat nicht rechtzeitig geantwortet.'); }
        zaehler.fehler += 1;
        throw new KiFehler(502, 'dienst', 'Die KI ist gerade nicht erreichbar.');
      } finally { laufend -= 1; naechster(); }
    }
    if (!/^image\/(webp|png|jpeg)$/.test(r.typ)) throw new KiFehler(502, 'dienst', 'Die KI hat kein Bild geliefert.');
    zaehler.fertig += 1;
    return {
      art: 'ki-generiert',
      prompt: { de: p.de, en: p.en },
      motiv: p.motiv,
      farbstimmung: p.farbstimmung,
      modell: r.modell ?? null,
      simuliert: r.simuliert,
      wartezeitMs: r.wartezeitMs ?? 0,
      rechenzeitMs: r.rechenzeitMs,
      gesamtMs: Date.now() - start,
      bild: `data:${r.typ};base64,${r.daten.toString('base64')}`,
    };
  }

  return { erzeuge, zustand: () => ({ dienst: !!dienst, parallel, fristMs, laufend, wartend: schlange.length, ...zaehler }) };
}

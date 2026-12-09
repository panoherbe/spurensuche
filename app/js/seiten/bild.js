// Bildbeitrag nach der Abschlussaufgabe: Sammelstücke wählen, Regler einstellen, Collage erzeugen (Modul
// spiele/collage), speichern, freigeben. Schulgruppen: Freigabe durch die Lehrkraft. Familien: durch sich selbst.

import { h, leere, knopf, symbol, melde, herunterladen, frage } from '../ui.js';
import { t } from '../einstellungen.js';
import { url } from '../inhalte.js';
import { aktuellesTeam, finaleGeschafft, setzeBild, istSchule } from '../spielstand.js';
import { speichereBild, bild as ladeBild, legeInAusgang } from '../speicher.js';
import { datumZeit } from '../kern/zeit.js';
import { bald } from '../sync.js';

const STATUS = {
  lokal: 'nur auf diesem Gerät',
  wartet: 'wird übertragen',
  gesendet: 'bei der Lehrkraft; sie entscheidet über die Ausstellung',
  freigegeben: 'für die Ausstellung freigegeben',
};

export async function zeige(ctx) {
  const { haupt, inhalte, neuZeichnen, api } = ctx;
  const team = aktuellesTeam();
  const finale = inhalte.ortNach.get(inhalte.finale);
  if (!finaleGeschafft(inhalte)) {
    leere(haupt, h('h1', { 'data-vorlesen': '' }, 'Euer Bild'),
      h('p', { 'data-vorlesen': '' }, t({
        standard: `Aus euren Sammelstücken entsteht am Ende ein eigenes Bild. Es öffnet sich, wenn ihr die Abschlussaufgabe am Ort „${finale?.name ?? 'Finale'}“ geschafft habt.`,
        einfach: `Am Ende macht ihr ein Bild aus euren Sammelstücken. Dafür spielt ihr zuerst die letzte Aufgabe bei „${finale?.name ?? 'Finale'}“.`,
      })),
      finale ? h('a', { class: 'knopf', href: `#/ort/${finale.id}` }, symbol('ort'), `Zu ${finale.name}`) : null);
    return 'Euer Bild';
  }

  if (team.bild) {
    const b = await ladeBild(team.bild.kennung);
    if (b) return zeigeFertig(ctx, b, team);
  }

  let modul;
  try { modul = await import(url('spiele/collage/index.js')); } catch { modul = null; }
  if (!modul?.erzeugeCollage) {
    leere(haupt, h('h1', {}, 'Euer Bild'), h('p', {}, 'Die Collage kommt mit dem nächsten Stand der Spiele.'));
    return 'Euer Bild';
  }

  const gesammelt = inhalte.items.filter((i) => team.items.includes(i.id));
  const gewaehlt = new Set(gesammelt.slice(0, 12).map((i) => i.id));
  const regler = Array.isArray(modul.regler) ? modul.regler : [];
  const optionen = Object.fromEntries(regler.map((r) => [r.id, r.werte?.[0]?.id]));
  const vorschau = h('div', { class: 'vorschau-rahmen', role: 'img', 'aria-label': 'Vorschau eures Bildes' });
  const status = h('p', { class: 'leise', role: 'status' });
  let laufendeVorschau = 0;
  let ki = null;

  async function aktualisiere() {
    ki?.aktualisiere();
    const nr = ++laufendeVorschau;
    const items = gesammelt.filter((i) => gewaehlt.has(i.id));
    if (!items.length) { leere(vorschau, h('p', { class: 'leise' }, 'Wählt mindestens ein Sammelstück.')); return; }
    status.textContent = 'Vorschau wird gezeichnet …';
    try {
      const r = await modul.erzeugeCollage(items, { ...optionen, kantenlaenge: 512 });
      if (nr !== laufendeVorschau) return;
      const blob = r.vorschau ?? r.png;
      const img = h('img', { src: URL.createObjectURL(blob), alt: `Vorschau: Collage aus ${items.map((i) => i.name).join(', ')}` });
      leere(vorschau, img);
      status.textContent = `${items.length} ${items.length === 1 ? 'Sammelstück' : 'Sammelstücke'} im Bild.`;
    } catch (e) {
      console.error(e);
      status.textContent = 'Die Vorschau ließ sich nicht zeichnen.';
    }
  }

  const auswahl = h('fieldset', {}, h('legend', {}, `Sammelstücke fürs Bild (höchstens 12)`), h('div', { class: 'itemwahl' }, gesammelt.map((i) => {
    const id = `item-${i.id}`;
    return [h('input', { type: 'checkbox', id, checked: gewaehlt.has(i.id), onchange: (ev) => {
      if (ev.target.checked && gewaehlt.size >= 12) { ev.target.checked = false; melde('Höchstens 12 Sammelstücke.'); return; }
      if (ev.target.checked) gewaehlt.add(i.id); else gewaehlt.delete(i.id);
      aktualisiere();
    } }), h('label', { for: id }, h('img', { src: url(i.bild), alt: '' }), i.name)];
  })));
  const reglerFelder = regler.map((r) => h('fieldset', {}, h('legend', {}, r.name), h('div', { class: 'wahl' }, (r.werte ?? []).map((w, k) => {
    const id = `regler-${r.id}-${w.id}`;
    return [h('input', { type: 'radio', name: `regler-${r.id}`, id, checked: k === 0, onchange: () => { optionen[r.id] = w.id; aktualisiere(); } }), h('label', { for: id }, w.name)];
  }))));

  const fertig = knopf('Bild fertigstellen', async (ev) => {
    const items = gesammelt.filter((i) => gewaehlt.has(i.id));
    if (!items.length) return;
    ev.currentTarget.disabled = true;
    status.textContent = 'Euer Bild wird in voller Größe gezeichnet …';
    try {
      const r = await modul.erzeugeCollage(items, { ...optionen });
      const eintrag = { kennung: r.metadaten.kennung, png: r.png, vorschau: r.vorschau, metadaten: r.metadaten };
      await speichereBild(eintrag);
      await setzeBild({ kennung: r.metadaten.kennung, erstellt: r.metadaten.erstellt, status: 'lokal' });
      if (istSchule()) {
        await legeInAusgang({ art: 'bild', kennung: r.metadaten.kennung, mitToken: true });
        await setzeBild({ ...aktuellesTeam().bild, status: 'wartet' });
        bald();
      }
      neuZeichnen();
    } catch (e) {
      console.error(e);
      status.textContent = 'Das Bild ließ sich nicht erzeugen. Bitte noch einmal versuchen.';
      ev.currentTarget.disabled = false;
    }
  }, { art: 'gross', sym: 'bild' });

  ki = await kiBereich({ api, gesammelt, optionen, regler, modul, gewaehlt });
  leere(haupt,
    h('h1', { 'data-vorlesen': '' }, 'Euer Bild für die Ausstellung'),
    h('p', { 'data-vorlesen': '' }, t({
      standard: 'Wählt Sammelstücke und stellt Anordnung, Größe und Farbstimmung ein. Das Bild enthält keine Namen.',
      einfach: 'Sucht Dinge aus. Stellt ein, wie das Bild aussehen soll. Im Bild stehen keine Namen.',
    })),
    h('div', { class: 'bild-bereich' },
      h('div', {}, vorschau, status),
      h('div', {}, auswahl, reglerFelder, h('div', { class: 'knopfreihe' }, fertig))),
    ki?.element);
  aktualisiere();
  return 'Euer Bild';
}

function zeigeFertig({ haupt, neuZeichnen }, b, team) {
  const bildUrl = URL.createObjectURL(b.png);
  const familie = !istSchule();
  const freigeben = familie && team.bild.status === 'lokal' ? h('form', { class: 'karte', onsubmit: async (ev) => {
    ev.preventDefault();
    if (!ev.target.querySelector('#zustimmung').checked) { melde('Bitte zuerst zustimmen.'); return; }
    await legeInAusgang({ art: 'bild', kennung: b.kennung, mitToken: false, freigabe: true });
    await setzeBild({ ...team.bild, status: 'wartet' });
    bald();
    melde('Danke! Euer Bild wird übertragen, sobald Netz da ist.');
    neuZeichnen();
  } },
  h('h2', {}, 'Für die Ausstellung freigeben?'),
  h('label', { class: 'schalter' }, h('input', { type: 'checkbox', id: 'zustimmung' }), 'Wir sind einverstanden, dass unser Bild in der Ausstellung gezeigt wird. Es enthält keinen Namen und keinen Teamnamen.'),
  h('div', { class: 'knopfreihe' }, knopf('Freigeben', null, { typ: 'submit', sym: 'haken' }))) : null;

  leere(haupt,
    h('h1', { 'data-vorlesen': '' }, 'Euer Bild'),
    h('div', { class: 'bild-bereich' },
      h('div', { class: 'vorschau-rahmen' }, h('img', { src: bildUrl, alt: `Collage aus ${b.metadaten.items.length} Sammelstücken` })),
      h('div', {},
        h('p', { class: `hinweisfeld${team.bild.status === 'freigegeben' ? ' gut' : ''}`, role: 'status' }, `Stand: ${STATUS[team.bild.status] ?? team.bild.status}.`),
        h('dl', {},
          h('dt', {}, 'Erstellt'), h('dd', {}, datumZeit(b.metadaten.erstellt)),
          h('dt', {}, 'Art'), h('dd', {}, 'Sammelbild (ohne KI, nach festen Regeln)'),
          h('dt', {}, 'Format'), h('dd', {}, 'PNG, 2048 × 2048 Pixel'),
          h('dt', {}, 'Kennung'), h('dd', { class: 'leise' }, b.metadaten.kennung)),
        h('div', { class: 'knopfreihe' },
          knopf('Bild speichern', () => herunterladen(b.png, `spurensuche-bild-${b.metadaten.erstellt.slice(0, 10)}.png`, 'image/png'), { art: 'zweit', sym: 'herunter' }),
          team.bild.status === 'lokal' ? knopf('Neu gestalten', async () => {
            if (await frage('Neu gestalten?', 'Das bisherige Bild wird ersetzt.', { ja: 'Neu gestalten' })) { await setzeBild(null); neuZeichnen(); }
          }, { art: 'leise' }) : null),
        freigeben)));
  return 'Euer Bild';
}

// --- KI-Bild (optional) ------------------------------------------------------------------------------------------
// Der Auftrag an die KI entsteht nur aus Bausteinen: ein Sammelstück als Hauptmotiv und die Farbstimmung der Collage.
// Kein Freitext. Der Auftrag steht neben dem Bild; jedes KI-Bild trägt „KI-generiert“ (im Bild und daneben). Antwortet
// die KI nicht innerhalb von 30 Sekunden, ist sie voll, aus oder ohne Netz, zeigt die App die Collage.
const KI_FRIST_MS = 30_000;
const MODELLNAME = (m) => (/FLUX\.2-klein-4B/i.test(m ?? '') ? 'FLUX.2 [klein] 4B' : (m ?? 'offenes Bildmodell'));
const KI_GRUND = {
  frist: 'Die KI hat nicht innerhalb von 30 Sekunden geantwortet.',
  'kein-beispiel': 'Für diese Wahl gibt es im Demonstrator kein vorab erzeugtes Beispielbild.',
  aus: 'Das KI-Bild ist hier nicht eingerichtet.',
};

async function kiBereich({ api, gesammelt, optionen, regler, modul, gewaehlt }) {
  if (!api?.kiBild || !gesammelt.length) return null;
  let bausteine = null; let baueKiPrompt = null;
  try {
    ({ baueKiPrompt } = await import(url('spiele/collage/prompt.js')));
    bausteine = await (await fetch(url('inhalte/prompt-bausteine.json'))).json();
  } catch { return null; }
  if (!baueKiPrompt) return null;
  const mitBaustein = gesammelt.filter((i) => bausteine.items?.[i.id]);
  if (!mitBaustein.length) return null;
  let motiv = mitBaustein[0].id;
  const stimmungName = () => regler.find((r) => r.id === 'farbstimmung')?.werte.find((w) => w.id === optionen.farbstimmung)?.name ?? optionen.farbstimmung;
  const auftrag = h('p', { id: 'ki-auftrag', class: 'ki-auftrag', 'data-vorlesen': '' });
  const stimmung = h('p', { class: 'leise' });
  const status = h('p', { role: 'status', class: 'leise' });
  const ergebnis = h('div', { class: 'ki-ergebnis', hidden: true });
  const motive = h('fieldset', {}, h('legend', {}, 'Baustein 1: Hauptmotiv'), h('div', { class: 'wahl' }, mitBaustein.map((i, k) => {
    const id = `ki-motiv-${i.id}`;
    return [h('input', { type: 'radio', name: 'ki-motiv', id, checked: k === 0, onchange: () => { motiv = i.id; aktualisiere(); } }), h('label', { for: id }, i.name)];
  })));
  const prompt = () => baueKiPrompt(motiv, { farbstimmung: optionen.farbstimmung }, bausteine);
  function aktualisiere() {
    auftrag.textContent = prompt()?.de ?? '';
    stimmung.textContent = `Baustein 2: Farbstimmung „${stimmungName()}“ (wie bei der Collage oben).`;
  }

  async function marke(datenUrl) {
    const img = new Image(); img.src = datenUrl; await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const s = Math.round(c.width / 28); g.font = `600 ${s}px "Atkinson Hyperlegible Next", sans-serif`;
    const text = 'KI-generiert'; const b = g.measureText(text).width + s; const x = c.width - b - s / 2; const y = c.height - s * 2.1;
    g.fillStyle = 'rgba(255,255,255,0.88)'; g.fillRect(x, y, b, s * 1.6); g.fillStyle = '#1d1d1b'; g.fillText(text, x + s / 2, y + s * 1.15);
    return new Promise((ok) => c.toBlob((blob) => ok(URL.createObjectURL(blob)), 'image/png'));
  }

  async function collageStattdessen(grund) {
    const items = gesammelt.filter((i) => gewaehlt.has(i.id));
    let bildUrl = null;
    try { const r = await modul.erzeugeCollage(items.length ? items : gesammelt.slice(0, 1), { ...optionen, kantenlaenge: 512 }); bildUrl = URL.createObjectURL(r.vorschau ?? r.png); } catch { /* ohne Vorschau */ }
    leere(ergebnis,
      h('figure', { class: 'vorschau-rahmen' }, bildUrl ? h('img', { src: bildUrl, alt: 'Collage aus euren Sammelstücken (ohne KI)' }) : null),
      h('div', {}, h('p', { class: 'hinweisfeld', role: 'alert' }, `${KI_GRUND[grund] ?? 'Die KI ist gerade nicht erreichbar.'} Euer Bild ist die Collage.`),
        h('p', { class: 'leise' }, 'Die Collage entsteht ohne KI, nach festen Regeln, auch ohne Netz.')));
  }

  const malen = knopf('KI-Bild malen lassen', async (ev) => {
    const p = prompt(); if (!p) return;
    const knopfEl = ev.currentTarget; knopfEl.disabled = true;
    element.dataset.kiErgebnis = 'laeuft'; delete element.dataset.kiMs; delete element.dataset.kiGrund;
    let ausgang = 'collage';
    const start = performance.now();
    const uhr = setInterval(() => { status.textContent = `Die KI malt … noch höchstens ${Math.max(0, Math.ceil((KI_FRIST_MS - (performance.now() - start)) / 1000))} Sekunden, sonst gilt die Collage.`; }, 1000);
    status.textContent = 'Die KI malt … höchstens 30 Sekunden, sonst gilt die Collage.';
    ergebnis.hidden = true;
    try {
      const r = await api.kiBild({ motiv: p.motiv, farbstimmung: p.farbstimmung }, AbortSignal.timeout(KI_FRIST_MS));
      const bildUrl = await marke(r.bild);
      leere(ergebnis,
        h('figure', { class: 'vorschau-rahmen ki-bild-rahmen' }, h('img', { src: bildUrl, alt: `KI-generiertes Bild: ${p.de}` }), h('span', { class: 'ki-marke' }, 'KI-generiert')),
        h('div', {},
          h('h3', {}, 'Euer Auftrag an die KI'), h('p', { class: 'ki-auftrag', 'data-vorlesen': '' }, r.prompt?.de ?? p.de), h('p', { class: 'erklaerung' }, 'An das Bildmodell geht derselbe Auftrag auf Englisch.'),
          h('p', { class: 'leise' }, r.simuliert
            ? `Beispielbild (simuliert): vorab mit dem offenen Bildmodell ${MODELLNAME(r.modell)} aus genau diesem Auftrag erzeugt. Im Projekt malt das Modell auf eigenem Server in Deutschland, wenn ihr es anfordert.`
            : `Gemalt vom offenen Bildmodell ${MODELLNAME(r.modell)} auf eigenem Server.`),
          h('p', { class: 'hinweisfeld' }, 'Sprecht darüber: Was hat die KI aus euren Bausteinen gemacht? Was fehlt, was ist dazugekommen, was stimmt nicht?')));
      ausgang = 'bild';
      status.textContent = 'Fertig: ein KI-generiertes Bild. Mit dem KI-Modul wird es euer Bildbeitrag (an die Galeriewand erst nach Freigabe); in dieser Vorführung bleibt die Collage oben euer Bild.';
    } catch (f) {
      await collageStattdessen(f?.daten?.grund);
      element.dataset.kiGrund = f?.daten?.grund ?? (f?.status === 0 ? 'netz' : 'dienst');
      status.textContent = 'Statt des KI-Bilds: die Collage.';
    } finally {
      clearInterval(uhr);
      element.dataset.kiMs = String(Math.round(performance.now() - start));
      element.dataset.kiErgebnis = ausgang;
      ergebnis.hidden = false;
      knopfEl.disabled = false;
    }
  }, { art: 'zweit', sym: 'bild' });

  const element = h('section', { class: 'karte ki-bereich', 'aria-labelledby': 'ki-titel' },
    h('h2', { id: 'ki-titel' }, 'KI-Bild ausprobieren'),
    h('p', { 'data-vorlesen': '' }, 'Die KI malt aus euren Bausteinen ein Bild. Ihr tippt nichts ein: Den Auftrag bauen ein Sammelstück und die Farbstimmung. Ihr seht ihn neben dem Bild.'),
    motive, stimmung, h('h3', {}, 'Auftrag an die KI'), auftrag, h('div', { class: 'knopfreihe' }, malen), status, ergebnis);
  aktualisiere();
  return { element, aktualisiere };
}

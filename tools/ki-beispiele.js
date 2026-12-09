#!/usr/bin/env node
// Beispielbilder für das KI-Bild (Option 1) im Demonstrator, in zwei Schritten:
//   node tools/ki-beispiele.js auftraege <datei>        schreibt je Sammelstück × Farbstimmung den Auftrag (wie die App)
//   node tools/ki-beispiele.js index <stapel-ordner>    übernimmt die erzeugten Bilder nach inhalte/ki-beispiele/
// Dazwischen erzeugt tools/ki-dienst.py --stapel die Bilder auf dem Rechner mit Grafikkarte. Die Bilder sind simuliert:
// vorab erzeugt, damit die öffentliche Vorführung ohne Bildmodell zeigen kann, was die KI aus den Bausteinen macht.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { baueKiPrompt } from '../spiele/collage/prompt.js';
import { REGLER } from '../spiele/collage/regeln.js';
import { hash } from '../spiele/_gemeinsam/zufall.js';

const [schritt, pfad] = process.argv.slice(2);
const bausteine = JSON.parse(readFileSync('inhalte/prompt-bausteine.json', 'utf8'));
const items = JSON.parse(readFileSync('inhalte/items.json', 'utf8'));
const stimmungen = REGLER.find((r) => r.id === 'farbstimmung').werte.map((w) => w.id);
const auftraege = items.flatMap((i) => stimmungen.map((farbstimmung) => {
  const p = baueKiPrompt(i.id, { farbstimmung }, bausteine);
  return { schluessel: p.schluessel, motiv: i.id, farbstimmung, de: p.de, en: p.en, seed: hash(p.schluessel) % 1_000_000 };
}));

if (schritt === 'auftraege') {
  writeFileSync(pfad, JSON.stringify(auftraege, null, 2));
  console.log(`${auftraege.length} Aufträge (${items.length} Sammelstücke × ${stimmungen.length} Farbstimmungen)`);
} else if (schritt === 'index') {
  const stapel = JSON.parse(readFileSync(join(pfad, 'stapel.json'), 'utf8'));
  const ziel = 'inhalte/ki-beispiele';
  mkdirSync(ziel, { recursive: true });
  const bilder = {};
  for (const a of auftraege) {
    const b = stapel.bilder.find((x) => x.schluessel === a.schluessel);
    if (!b) throw new Error(`Bild fehlt: ${a.schluessel}`);
    copyFileSync(join(pfad, `${a.schluessel}.webp`), join(ziel, `${a.schluessel}.webp`));
    bilder[a.schluessel] = { datei: `${a.schluessel}.webp`, de: a.de, en: a.en, seed: a.seed, rechenzeitMs: b.rechenzeitMs, sha256: b.sha256 };
  }
  writeFileSync(join(ziel, 'index.json'), JSON.stringify({
    simuliert: true,
    hinweis: 'Vorab erzeugte Beispielbilder (simuliert): Jedes Bild entstand aus genau dem Auftrag daneben, den die App aus geprüften Bausteinen baut. Im Projekt erzeugt ein Bildmodell auf eigenem Server das Bild in dem Moment, in dem die Gruppe es anfordert.',
    modell: stapel.modell, lizenzModell: stapel.lizenz, schritte: stapel.schritte, kante: stapel.kante, erzeugt: stapel.erzeugt, grafikkarte: stapel.grafikkarte,
    bilder,
  }, null, 2));
  console.log(`${Object.keys(bilder).length} Bilder nach ${ziel}/`);
} else {
  console.error('Aufruf: node tools/ki-beispiele.js auftraege <datei> | index <stapel-ordner>');
  process.exit(2);
}

#!/usr/bin/env node
// Änderungsbericht aus den Rückmeldungen der App (Lehrkräfte-Ansicht, „Rückmeldungen als CSV“): Teil A je Spiel mit
// Vergleich zum vorigen Stand, dazu ein Entwurf für Teil B nach festen Regeln. Die Entscheidungen bleiben ein Vorschlag:
// Das Team prüft sie, ergänzt Beobachtungsbögen und Ideenkarten, der Auftraggeber gibt frei (docs/workshop/).
//
// Aufruf: node tools/aenderungsbericht.js <rueckmeldungen.csv> --workshop W2 [--stand W2] [--vorher W1]
//           [--titel "…"] [--simuliert]
//   --stand   welche Zeilen (Spalte „stand“) zu diesem Workshop gehören; ohne Angabe: der jüngste Stand in der Datei
//   --vorher  Stand zum Vergleich; ohne Angabe: der Stand davor in der Datei (nach Zeit)
// Ausgabe: Markdown auf stdout.

import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const datei = args.find((a) => !a.startsWith('--') && !args[args.indexOf(a) - 1]?.startsWith('--'));
const opt = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : null; };
if (!datei) { console.error('Aufruf: node tools/aenderungsbericht.js <rueckmeldungen.csv> --workshop W2 [--stand …] [--vorher …] [--simuliert]'); process.exit(2); }

/** CSV nach RFC 4180 (Anführungszeichen, verdoppelte Anführungszeichen, Kommas im Feld). */
export function leseCsv(text) {
  const zeilen = []; let feld = ''; let zeile = []; let inZitat = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inZitat) {
      if (c === '"' && text[i + 1] === '"') { feld += '"'; i++; } else if (c === '"') inZitat = false; else feld += c;
    } else if (c === '"') inZitat = true;
    else if (c === ',') { zeile.push(feld); feld = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; zeile.push(feld); feld = ''; if (zeile.some((f) => f !== '')) zeilen.push(zeile); zeile = []; }
    else feld += c;
  }
  if (feld !== '' || zeile.length) { zeile.push(feld); zeilen.push(zeile); }
  const [kopf, ...rest] = zeilen;
  return rest.map((z) => Object.fromEntries(kopf.map((k, i) => [k, z[i] ?? ''])));
}

const roh = leseCsv(readFileSync(datei, 'utf8'));
const staende = [...new Map(roh.map((r) => [r.stand || '–', r.zeit])).entries()].sort((a, b) => (a[1] < b[1] ? -1 : 1)).map(([s]) => s);
const stand = opt('stand') ?? staende.at(-1);
const vorher = opt('vorher') ?? staende[staende.indexOf(stand) - 1] ?? null;
const workshop = opt('workshop') ?? stand;
const simuliert = args.includes('--simuliert');

const prozent = (teil, n) => (n ? Math.round((100 * teil) / n) : null);
function kennzahlen(zeilen) {
  const je = new Map();
  for (const r of zeilen) {
    const k = je.get(r.aufgabe) ?? { aufgabe: r.aufgabe, titel: r.titel || r.aufgabe, n: 0, v: { ja: 0, teils: 0, nein: 0, '': 0 }, s: { ja: 0, teils: 0, nein: 0, '': 0 }, d: { 'zu-leicht': 0, passend: 0, 'zu-schwer': 0, '': 0 } };
    k.n += 1; k.v[r.verstaendlich ?? ''] += 1; k.s[r.spass ?? ''] += 1; k.d[r.schwierigkeit ?? ''] += 1;
    je.set(r.aufgabe, k);
  }
  for (const k of je.values()) {
    const nv = k.n - k.v['']; const ns = k.n - k.s['']; const nd = k.n - k.d[''];
    Object.assign(k, { verstanden: prozent(k.v.ja, nv), spass: prozent(k.s.ja, ns), spassNein: prozent(k.s.nein, ns), zuSchwer: prozent(k.d['zu-schwer'], nd), zuLeicht: prozent(k.d['zu-leicht'], nd) });
  }
  return je;
}
const jetzt = kennzahlen(roh.filter((r) => (r.stand || '–') === stand));
const davor = vorher ? kennzahlen(roh.filter((r) => (r.stand || '–') === vorher)) : new Map();
const reihenfolge = [...jetzt.values()].sort((a, b) => a.aufgabe.localeCompare(b.aufgabe, 'de', { numeric: true }));

// Regeln für den Entwurf (Teil B). Reihenfolge der Priorität: verstanden und barrierefrei vor Lernziel vor Spaß vor Komfort.
const vorschlaege = [];
for (const k of reihenfolge) {
  const alt = davor.get(k.aufgabe);
  const delta = alt && k.verstanden !== null && alt.verstanden !== null ? k.verstanden - alt.verstanden : null;
  if (k.n < 3) continue; // zu wenige Antworten für einen Befund
  if (k.verstanden < 70 && alt && delta !== null && delta < 5) vorschlaege.push({ k, befund: `nur ${k.verstanden} % verstanden, zum vorigen Stand ${delta >= 0 ? '+' : ''}${delta} Punkte: die Änderung hat nicht gewirkt`, entscheidung: 'umsetzen', grund: 'nicht besser als im vorigen Stand: neue Fassung des Spiels statt weiterer Korrektur (Teil D)', prio: 'hoch' });
  else if (k.verstanden < 70) vorschlaege.push({ k, befund: `nur ${k.verstanden} % verstanden`, entscheidung: 'umsetzen', grund: 'verstanden geht vor: Anleitung kürzen, Beispiel zeigen, Vorlesen prüfen', prio: 'hoch' });
  if (k.zuSchwer >= 40) vorschlaege.push({ k, befund: `${k.zuSchwer} % „zu schwer“`, entscheidung: 'umsetzen', grund: 'Hinweis früher anbieten, eine Stufe leichter für Klasse 4–5', prio: 'mittel' });
  if (k.zuLeicht >= 50) vorschlaege.push({ k, befund: `${k.zuLeicht} % „zu leicht“`, entscheidung: 'später', grund: 'Lernziel erreicht; schwerere Stufe für Klasse 7–8 nach den Spielen mit Verständnisproblemen', prio: 'niedrig' });
  if (k.spassNein >= 30) vorschlaege.push({ k, befund: `${k.spassNein} % „kein Spaß“`, entscheidung: 'umsetzen', grund: 'nach den Punkten oben: mehr Handlung am Ort, kürzere Texte', prio: 'mittel' });
}

const pp = (x) => (x === null || x === undefined ? '–' : `${x} %`);
const trend = (k) => {
  const alt = davor.get(k.aufgabe);
  if (!alt || alt.verstanden === null || k.verstanden === null) return '–';
  const d = k.verstanden - alt.verstanden;
  return `${d > 2 ? '▲' : d < -2 ? '▼' : '='} ${d >= 0 ? '+' : ''}${d} (${alt.verstanden} → ${k.verstanden})`;
};
const heute = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' });
const n = reihenfolge.reduce((s, k) => s + k.n, 0);

const aus = [];
aus.push(`# Änderungsbericht Workshop ${workshop}${simuliert ? ' (Beispiel, simuliert)' : ''}`, '');
if (simuliert) aus.push('> **Simuliert.** Alle Rückmeldungen in diesem Beispiel sind skriptgesteuert erzeugt (keine echten Kinder, keine echte Schule). Sie liefen trotzdem den echten Weg: über die Schnittstelle der App in die Datenbank, als CSV aus der Lehrkräfte-Ansicht, dann durch `tools/aenderungsbericht.js`. Der Bericht zeigt, wie ein echter aussieht.', '');
aus.push(`**Stand der App:** ${stand}${vorher ? ` (Vergleich mit ${vorher})` : ''}  **Antworten:** ${n} zu ${reihenfolge.length} Spielen  **Erstellt:** ${heute}  **Freigabe des Auftraggebers:** offen`, '');
aus.push('Kurz: Teil A rechnet das Werkzeug aus den Rückmeldungen der App; Teil B ist ein Entwurf nach festen Regeln, den das Team prüft und um Beobachtungsbögen und Ideenkarten ergänzt. Der Auftraggeber gibt den Bericht frei, spätestens fünf Werktage nach dem Workshop.', '');
aus.push('## Teil A: Rückmeldungen aus der App', '');
aus.push(`| Spiel | Antworten | verstanden | Spaß | zu schwer | zu leicht | verstanden zu ${vorher ?? 'vorher'} |`, '|---|---|---|---|---|---|---|');
for (const k of reihenfolge) aus.push(`| ${k.aufgabe} ${k.titel.replace(/\|/g, '/')} | ${k.n} | ${pp(k.verstanden)} | ${pp(k.spass)} | ${pp(k.zuSchwer)} | ${pp(k.zuLeicht)} | ${trend(k)} |`);
aus.push('', '## Teil B: Entscheidungen (Entwurf nach Regeln, vom Team zu prüfen)', '');
aus.push('| Nr. | Quelle | Spiel | Befund | Entscheidung | Grund | Priorität | Zielstand | Verknüpfung | Erledigt |', '|---|---|---|---|---|---|---|---|---|---|');
const rang = { hoch: 0, mittel: 1, niedrig: 2 };
vorschlaege.sort((a, b) => rang[a.prio] - rang[b.prio]).forEach((v, i) => aus.push(`| ${workshop}-${String(i + 1).padStart(2, '0')} | App | ${v.k.aufgabe} ${v.k.titel.replace(/\|/g, '/')} | ${v.befund} | ${v.entscheidung} | ${v.grund} | ${v.prio} | ${v.entscheidung === 'umsetzen' ? 'nächster Stand' : 'nach Absprache'} | (Commit) | ☐ |`));
if (!vorschlaege.length) aus.push('| – | App | – | keine Auffälligkeit nach den Regeln | – | – | – | – | – | – |');
aus.push(`| ${workshop}-B… | Beobachtung | | (aus den Beobachtungsbögen, von Hand) | | | | | | ☐ |`);
aus.push(`| ${workshop}-K… | Ideenkarte | | (aus den Ideenkarten mit Klebepunkten, von Hand) | | | | | | ☐ |`);
aus.push('', 'Regeln des Entwurfs: unter 70 % „verstanden“ → umsetzen, hoch; dabei nicht besser als im vorigen Stand → neue Fassung; ab 40 % „zu schwer“ → umsetzen, mittel; ab 50 % „zu leicht“ → später, niedrig; ab 30 % „kein Spaß“ → umsetzen, mittel; Spiele mit weniger als 3 Antworten ohne Befund. Bei Widerspruch: verstanden und barrierefrei vor Lernziel vor Spaß vor Komfort.', '');
aus.push('## Teil D: Wirkt die Iteration?', '');
const besser = reihenfolge.filter((k) => davor.get(k.aufgabe) && k.verstanden - davor.get(k.aufgabe).verstanden > 2).length;
const schlechter = reihenfolge.filter((k) => davor.get(k.aufgabe) && k.verstanden - davor.get(k.aufgabe).verstanden < -2).length;
const gesamt = (m) => { const a = [...m.values()]; const ja = a.reduce((s, k) => s + k.v.ja, 0); const alle = a.reduce((s, k) => s + k.n - k.v[''], 0); return prozent(ja, alle); };
aus.push(vorher ? `„Verstanden“ über alle Spiele: ${gesamt(davor)} % (${vorher}) → ${gesamt(jetzt)} % (${stand}); ${besser} Spiele besser, ${schlechter} schlechter, ${reihenfolge.length - besser - schlechter} gleich (± 2 Punkte).` : `„Verstanden“ über alle Spiele: ${gesamt(jetzt)} % (${stand}); Vergleich ab dem zweiten Workshop.`, '');
aus.push('---', '', `Erzeugt mit \`node tools/aenderungsbericht.js ${datei.split('/').slice(-3).join('/')} --workshop ${workshop}${opt('stand') ? ` --stand ${stand}` : ''}${opt('vorher') ? ` --vorher ${vorher}` : ''}${simuliert ? ' --simuliert' : ''}\`. Vorlage und Regeln: [AENDERUNGSBERICHT-VORLAGE.md](AENDERUNGSBERICHT-VORLAGE.md).`);
console.log(aus.join('\n'));

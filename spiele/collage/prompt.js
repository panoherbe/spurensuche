// Prompt-Baukasten für das KI-Bild (optional): Der Auftrag an die KI entsteht nur aus geprüften Bausteinen der gewählten
// Sammelstücke und der Regler; es gibt kein Freitextfeld. So lassen sich unangemessene Bilder schon beim Auftrag
// vermeiden, und die Gruppe sieht in einfachen Worten, was die KI malen soll. Das Bild malt ein austauschbarer Dienst
// (server/ki.js, tools/ki-dienst.py); ohne ihn, bei Ausfall oder nach 30 Sekunden bleibt es beim Sammelbild, das nach
// festen Regeln ohne KI entsteht (collage/index.js).

import { einstellungen } from './regeln.js';

/**
 * bausteine: inhalte/prompt-bausteine.json. Liefert { de, en, items }: den Prompt auf Deutsch (zum Zeigen und Vorlesen)
 * und auf Englisch (für das Bildmodell) sowie die verwendeten Kennungen. Unbekannte Sammelstücke fallen weg.
 */
export function bauePrompt(itemIds, optionen, bausteine) {
  const o = einstellungen(optionen);
  const ids = itemIds.filter((id) => bausteine.items[id]);
  const liste = (sprache) => {
    const teile = ids.map((id) => bausteine.items[id][sprache]);
    if (teile.length <= 1) return teile.join('');
    return sprache === 'de' ? `${teile.slice(0, -1).join(', ')} und ${teile.at(-1)}` : `${teile.slice(0, -1).join(', ')} and ${teile.at(-1)}`;
  };
  const satz = (sprache) => [
    `${bausteine.stil[sprache]}: ${liste(sprache)}`,
    bausteine.anordnung[o.anordnung][sprache],
    bausteine.groesse[o.groesse][sprache],
    bausteine.farbstimmung[o.farbstimmung][sprache],
  ].join(', ');
  return {
    de: `${satz('de')}. ${bausteine.ausschluss.de}.`,
    en: `${satz('en')}. ${bausteine.ausschluss.en}.`,
    items: ids,
  };
}

/**
 * KI-Bild (optional): Auftrag aus genau einem Sammelstück als Hauptmotiv und der Farbstimmung, wieder nur aus geprüften
 * Bausteinen. Liefert { de, en, motiv, farbstimmung, schluessel } oder null, wenn das Motiv keinen Baustein hat.
 * Der Schlüssel benennt das Paar (motiv--farbstimmung), etwa für vorab erzeugte Beispielbilder.
 */
export function baueKiPrompt(motiv, optionen, bausteine) {
  if (!bausteine?.items?.[motiv]) return null;
  const o = einstellungen(optionen);
  const satz = (sprache) => `${bausteine.stil[sprache]}: ${bausteine.items[motiv][sprache]}, ${bausteine.farbstimmung[o.farbstimmung][sprache]}`;
  return {
    de: `${satz('de')}. ${bausteine.ausschluss.de}.`,
    en: `${satz('en')}. ${bausteine.ausschluss.en}.`,
    motiv,
    farbstimmung: o.farbstimmung,
    schluessel: `${motiv}--${o.farbstimmung}`,
  };
}

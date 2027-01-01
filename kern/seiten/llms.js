// Kurze, sachliche Beschreibung für Assistenten, aus denselben Quellen wie die Seiten.
import { projekt } from '../projekt.mjs';
import { betrieb } from '../betrieb.js';
import { pfad } from '../pfad.js';
import { lesbar } from '../adresse.js';
import { oeffentlich } from '../freigabe.js';

/** Baut llms.txt. «abschnitte» sind eigene Teile der Website: [[Titel, [Zeilen]], ...]. */
export function llms(abschnitte = []) {
  return ({ site }) => {
    const voll = (ziel) => lesbar(new URL(pfad(ziel), site).href);
    const anschrift = [betrieb.strasse, betrieb.zusatz, [betrieb.plz, betrieb.ort].filter(Boolean).join(' '), 'Schweiz'].filter(Boolean).join(', ');
    const teile = [
      ['Kontakt', [`Verantwortlich: ${betrieb.person}`, `Ort: ${anschrift}`, betrieb.telefon && `Telefon: ${betrieb.telefon}`, `E-Mail: ${betrieb.email}`].filter(Boolean)],
      ...abschnitte,
      ['Seiten', projekt.seiten.filter((s) => oeffentlich(s.pfad)).map((s) => `[${s.name}](${voll(s.pfad)}): ${s.kurz}`)],
    ];
    const text = [`# ${betrieb.name}`, `> ${betrieb.kurz}`, ...teile.map(([titel, zeilen]) => `## ${titel}\n\n${zeilen.map((z) => `- ${z}`).join('\n')}`)].join('\n\n');
    return new Response(`${text}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  };
}

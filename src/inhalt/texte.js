import { z } from 'astro/zod';
import roh from '../../inhalt/texte.json';
import { istLive } from '../../kern/stufe.js';

// Texte der Startseite und der Rechtsseiten. Jede Seite hat eigenen Titel und eigene Beschreibung.
const titel = z.string().min(1).max(60).refine((t) => !/\.\*?$/.test(t), 'Titel enden ohne Punkt.');
const kopf = { seitentitel: z.string().min(10).max(50), beschreibung: z.string().min(30).max(160) };
const teile = z.array(z.object({ titel, text: z.array(z.string().min(1)).min(1) })).min(1);

const schema = z.object({
  freigegeben: z.boolean(),
  // Mit false gibt es weder Impressum noch Datenschutz, und der Fuss verweist nicht darauf.
  rechtOeffentlich: z.boolean(),
  start: z.object({
    ...kopf,
    satz: titel,
    vorbereitung: z.string().min(10).max(60),
  }),
  // Die letzte Karte der Startseite zeigt die Person hinter den Projekten und führt zu LinkedIn.
  ich: z.object({
    frage: z.array(z.string().min(2).max(10)).length(3),
    name: z.string().min(2).max(30),
    was: z.string().min(60).max(240),
    titel,
    weiter: z.string().min(20).max(240),
    stand: z.string().min(3).max(30),
    adresse: z.url().startsWith('https://www.linkedin.com/in/'),
    verweis: z.string().min(5).max(26),
  }),
  impressum: z.object({ ...kopf, titel, teile }),
  datenschutz: z.object({ ...kopf, titel, stand: z.string().regex(/^\d{1,2}\. [A-Z][a-zä]{2}\. \d{2}$/, 'Datum als TT. Mon. JJ'), teile }),
});

export const texte = schema.parse(roh);

/** Die Rechtsseiten, die gebaut werden: beide oder keine. */
export const rechtsseiten = texte.rechtOeffentlich ? ['impressum', 'datenschutz'] : [];

if (istLive && !texte.freigegeben) {
  throw new Error('Die Texte sind noch nicht freigegeben (inhalt/texte.json).');
}

/** Zerlegt «Ein *betontes* Wort» in Stücke, damit die Seite die betonte Stelle kursiv setzen kann. */
export function betont(text) {
  return text.split('*').map((stueck, i) => ({ stueck, kursiv: i % 2 === 1 }));
}

// Angaben zum Betrieb aus inhalt/betrieb.json. Der Kern braucht nur diese Felder, weitere sind erlaubt.
import { z } from 'astro/zod';
import roh from '../inhalt/betrieb.json';
import { istLive } from './stufe.js';

export const betrieb = z
  .looseObject({
    name: z.string().min(1),
    kurz: z.string().min(20),
    person: z.string().min(1),
    email: z.email(),
    telefon: z.string().nullable(),
    strasse: z.string().nullable(),
    // Lage im Haus, etwa das Stockwerk.
    zusatz: z.string().nullish(),
    plz: z.string().nullable(),
    // Ohne Ort, wenn eine Person auftritt und keine Postadresse nennen will. Dann fehlt sie auch in den strukturierten Daten.
    ort: z.string().min(1).nullable(),
  })
  .refine((b) => b.ort || !(b.strasse || b.plz), 'Strasse und Postleitzahl brauchen einen Ort.')
  .parse(roh);

// Die Angaben der Vorlage enden auf .invalid. Damit geht keine Website live. Nur die Selbstprüfung der Basis darf das.
if (istLive && /\.invalid$/.test(betrieb.email) && process.env.SITE_PROBE !== '1') {
  throw new Error('inhalt/betrieb.json enthält noch die Angaben der Vorlage.');
}

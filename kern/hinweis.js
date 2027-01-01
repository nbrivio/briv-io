// Befristeter Hinweis aus inhalt/hinweis.json, etwa Betriebsferien. Der tägliche Neubau blendet ihn ein und aus.
import { z } from 'astro/zod';
import roh from '../inhalt/hinweis.json';

const tag = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Datum als JJJJ-MM-TT');

// Auf 320 Pixel passen rund 30 Zeichen je Zeile, das Band zeigt dort höchstens drei Zeilen.
// Darum eine harte Grenze: lieber ein fehlgeschlagener Bau als ein Hinweis, dessen Schluss auf dem Handy fehlt.
const MAX_ZEICHEN = 88;

const hinweis = z
  .object({
    text: z.string(),
    von: tag.nullable(),
    bis: tag.nullable(),
    // Freiwillig: interne Seite, auf die das Band verweist, etwa /gutscheine/.
    ziel: z.string().regex(/^\/([a-z0-9-]+\/)*$/, 'Interner Pfad mit Schrägstrich am Schluss').optional(),
  })
  .refine((h) => h.text === '' || (h.von && h.bis), 'Ein Hinweis braucht «von» und «bis».')
  .refine((h) => !h.von || !h.bis || h.von <= h.bis, '«von» liegt nach «bis».')
  .refine((h) => h.text.length <= MAX_ZEICHEN, `Der Hinweis ist zu lang: höchstens ${MAX_ZEICHEN} Zeichen.`)
  .parse(roh);

/** Heutiges Datum in der Schweiz als JJJJ-MM-TT. */
export const heute = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich' }).format(new Date());

/** Der heute gültige Hinweis als { text, ziel }, sonst null. */
export function gueltigerHinweis(stichtag = heute()) {
  if (!hinweis.text || stichtag < hinweis.von || stichtag > hinweis.bis) return null;
  return { text: hinweis.text, ziel: hinweis.ziel ?? null };
}

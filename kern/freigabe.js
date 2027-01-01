// Welche Seiten auf der richtigen Adresse erscheinen.
// Eine Seite ist ein Entwurf, solange in einer ihrer Textdateien (projekt.mjs, «quellen») «freigegeben» auf false steht.
// Auf der Testadresse erscheint alles. Auf der richtigen Adresse wird ein Entwurf zurückgehalten:
// nicht ausgeliefert, nicht in der Sitemap, nicht in llms.txt. Verweise darauf prüft die Website mit «oeffentlich».
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { projekt } from './projekt.mjs';

const live = process.env.SITE_STUFE === 'live';

function freigegeben(quelle) {
  if (!quelle.startsWith('inhalt/')) return true;
  // Ein Ordner als Quelle ist freigegeben, wenn es alle Dateien darin sind.
  if (statSync(quelle).isDirectory()) return readdirSync(quelle).every((name) => freigegeben(`${quelle}/${name}`));
  const text = readFileSync(quelle, 'utf8');
  if (quelle.endsWith('.json')) return JSON.parse(text).freigegeben !== false;
  if (quelle.endsWith('.md')) return !/^freigegeben:\s*false\s*$/m.test(text.split(/^---\s*$/m)[1] ?? '');
  return true;
}

/** Pfade (ohne Unterpfad) der Seiten, deren Texte noch nicht freigegeben sind. */
export const entwuerfe = new Set(projekt.seiten.filter((s) => !s.quellen.every(freigegeben)).map((s) => s.pfad));

/** Pfade, die in diesem Bau zurückgehalten werden: auf der richtigen Adresse die Entwürfe, sonst keine. */
export const zurueckgehalten = live ? entwuerfe : new Set();

/** Ob eine Seite (Pfad ohne Unterpfad, mit Schrägstrich am Schluss) in diesem Bau erscheint. */
export const oeffentlich = (ziel) => !zurueckgehalten.has(ziel);

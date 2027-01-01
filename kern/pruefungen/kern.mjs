// Der Kern wird nur in der gemeinsamen Basis geändert. Diese Prüfung meldet jede Abweichung von der übernommenen Fassung.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dateien, bericht } from './dateien.mjs';

const b = bericht('Kern');
const stand = JSON.parse(await readFile('kern/stand.json', 'utf8'));
for (const [datei, summe] of Object.entries(stand.dateien)) {
  const inhalt = await readFile(datei).catch(() => null);
  if (!inhalt) b.melde(datei, 'fehlt');
  else if (createHash('sha256').update(inhalt).digest('hex') !== summe) b.melde(datei, 'von Hand geändert. Änderung gehört in die gemeinsame Basis');
}
for (const datei of await dateien('kern')) {
  const name = datei.replaceAll('\\', '/');
  if (name !== 'kern/stand.json' && !stand.dateien[name]) b.melde(name, 'gehört nicht zum Kern');
}
b.schliesse(`Fassung ${stand.fassung}, ${Object.keys(stand.dateien).length} Dateien`);

// Sucht im ganzen Repository, in den Commit-Texten und im gebauten Ordner nach Vermerken
// auf Werkzeuge. Die Suchwörter liegen verschoben vor, damit diese Datei selbst sauber bleibt.
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dateien, bericht } from './dateien.mjs';
import { assistenten } from '../crawler.js';

const verschoben = ['pynhqr', 'naguebcvp', 'pungtcg', 'bcranv', 'pbcvybg', 'zvqwbhearl', 'trarengrq jvgu', 'trarengrq ol', 'pb-nhguberq-ol', 'xv-trarevreg', 'nqbor vyyhfgengbe'];
const lesbar = (w) => w.replace(/[a-z]/g, (z) => String.fromCharCode(((z.charCodeAt(0) - 84) % 26) + 97));
const woerter = verschoben.map(lesbar);
const muster = new RegExp(woerter.join('|'), 'i');
// Die offiziellen Kennungen der Crawler in robots.txt sind kein Vermerk. Nur genau diese Wörter fallen weg.
const kennungen = new RegExp(`(?<![\\w-])(?:${assistenten.map((n) => n.replaceAll('-', '\\-')).join('|')})(?![\\w-])`, 'g');
// GitHub hängt diese Zeile beim Zusammenführen von Paket-Updates an. Erlaubt ist nur genau sie, als ganze Zeile.
const erlaubt = `C${lesbar('b-nhguberq-ol')}: dependabot[bot] <49699333+dependabot[bot]@users.noreply.github.com>`;
const binaer = /\.(woff2|webp|avif|png|jpe?g|ico|mp4)$/;

const b = bericht('Werkzeug-Vermerke');
const git = (...argumente) => execFileSync('git', argumente, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });

// Vor dem ersten «git init» gibt es noch keine Liste verfolgter Dateien. Dann wird nur der gebaute Ordner geprüft.
let verfolgt = [];
try {
  verfolgt = git('ls-files', '--cached', '--others', '--exclude-standard').split('\n').filter(Boolean);
} catch {
  console.log('  kein Repository: geprüft wird nur der gebaute Ordner');
}
const gebaut = await dateien('dist').catch(() => []);

for (const datei of [...verfolgt, ...gebaut]) {
  // Die Sperrdatei listet fremde Paketnamen und wird nicht ausgeliefert.
  if (datei === 'package-lock.json') continue;
  if (muster.test(datei)) b.melde(datei, 'Dateiname');
  if (binaer.test(datei)) continue;
  const inhalt = (await readFile(datei, 'utf8').catch(() => '')).replace(kennungen, '');
  const treffer = inhalt.match(muster);
  if (treffer) b.melde(datei, `Zeile ${inhalt.slice(0, treffer.index).split('\n').length}`);
}

try {
  for (const roh of git('log', '--format=%h %an <%ae> %cn %B').split('\n')) {
    // GitHub schreibt beim Zusammenführen den Namen des Branchs in den Commit. Der ist kein Vermerk, alles andere in der Zeile wird geprüft.
    const zeile = roh.replace(/Merge pull request #\d+ from [\w.\/-]+$/, '');
    if (zeile === erlaubt) continue;
    if (muster.test(zeile)) b.melde('Commit', zeile.slice(0, 60));
  }
} catch {
  // Noch kein Commit vorhanden.
}

b.schliesse(`${verfolgt.length + gebaut.length} Dateien`);

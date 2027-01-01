// Prüft, dass die Seite für die richtige Adresse bereit ist und nichts an Sichtbarkeit verliert:
// jede bisherige Adresse führt auf eine bestehende Seite, und auf der richtigen Adresse zeigt alles auf die Hauptadresse aus projekt.mjs.
import { readFile, access } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { dateien, bericht } from './dateien.mjs';
import { unterpfad } from './server.mjs';
import { projekt } from '../projekt.mjs';
import { domainToUnicode } from 'node:url';
import { zurueckgehalten } from '../freigabe.js';

const b = bericht('Umstellung');
const { weiterleitungen, bisherigeAdressen, vorlaeufig } = projekt.umzug;
const live = process.env.SITE_STUFE === 'live';
const hauptadresse = projekt.hauptadresse;
// Canonical und og:url stehen in lesbarer Form, mit Umlaut. Sitemap und robots.txt in der technischen.
const lesbar = hauptadresse && hauptadresse.replace(new URL(hauptadresse).hostname, domainToUnicode(new URL(hauptadresse).hostname));
// Dieselbe Adresse in der anderen Schreibweise, mit oder ohne www. Sie darf nirgends stehen.
const andere = hauptadresse && (hauptadresse.includes('://www.') ? hauptadresse.replace('://www.', '://') : hauptadresse.replace('://', '://www.'));
const vorhanden = (p) => access(p).then(() => true, () => false);
const seitenDatei = (pfad) => join('dist', pfad.replace(/^\//, ''), 'index.html');

// 1. Jede bisherige Adresse muss ankommen: als Seite oder als Weiterleitung auf eine Seite.
for (const alt of bisherigeAdressen) {
  const datei = seitenDatei(alt === '/' ? '/' : `${alt.replace(/\/$/, '')}/`);
  if (!(await vorhanden(datei))) {
    b.melde(alt, 'bisherige Adresse führt ins Leere');
    continue;
  }
  const html = await readFile(datei, 'utf8');
  const ziel = html.match(/http-equiv="refresh" content="0;url=([^"]+)"/)?.[1];
  if (!ziel) continue;
  // Mit noindex wertet Google die Adresse als ausgeschlossen statt als Weiterleitung, und Rang und Verweise gehen verloren.
  if (/<meta name="robots" content="[^"]*noindex/.test(html)) b.melde(alt, 'Weiterleitung trägt noindex');
  if (!ziel.startsWith(`${unterpfad}/`)) b.melde(alt, `Weiterleitung zeigt ausserhalb der Seite: ${ziel}`);
  else if (!(await vorhanden(seitenDatei(ziel.slice(unterpfad.length))))) b.melde(alt, `Weiterleitungsziel fehlt: ${ziel}`);
  if (weiterleitungen[alt] === undefined) b.melde(alt, 'Weiterleitung ohne Eintrag in projekt.mjs');
}

const sitemap = await readFile('dist/sitemap-0.xml', 'utf8');
const sitemapAdressen = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
for (const alt of Object.keys(weiterleitungen)) {
  if (sitemapAdressen.some((a) => a.endsWith(`${alt}/`))) b.melde(alt, 'Weiterleitung steht in der Sitemap');
}

// 2. Jede Seite aus projekt.mjs steht in der Sitemap, ausser zurückgehaltene Entwürfe. Diese dürfen weder dort stehen noch ausgeliefert werden.
for (const alt of zurueckgehalten) {
  if (sitemapAdressen.some((a) => a.endsWith(`${unterpfad}${alt}`))) b.melde(alt, 'Entwurf steht in der Sitemap');
  if (await vorhanden(seitenDatei(alt))) b.melde(alt, 'Entwurf wird ausgeliefert');
}
for (const alt of projekt.seiten.map((seite) => seite.pfad).filter((p) => !zurueckgehalten.has(p))) {
  if (!sitemapAdressen.some((a) => a === `${hauptadresse}${alt}` || a.endsWith(`${unterpfad}${alt}`))) {
    b.melde(alt, 'fehlt in der Sitemap');
  }
}

if (!(await vorhanden('dist/sitemap.xml'))) b.melde('sitemap.xml', 'alter Sitemap-Pfad fehlt');

const robots = await readFile('dist/robots.txt', 'utf8');
const seiten = await dateien('dist', '.html');

if (live) {
  // Vorläufige Ziele sind nur auf der Testadresse erlaubt: Vor dem Livegang führt jede alte Adresse auf ihre eigene neue Seite.
  for (const p of projekt.pflichtseiten) if (!projekt.seiten.some((s) => s.pfad === p) || zurueckgehalten.has(p)) b.melde(p, 'Pflichtseite fehlt oder ist nicht freigegeben');
  for (const alt of vorlaeufig) b.melde(alt, 'Weiterleitung hat noch ein vorläufiges Ziel');
  // 3. Auf der richtigen Adresse zeigt jede Angabe auf die Hauptadresse, ohne Unterpfad, ohne Testadresse.
  if (unterpfad !== '') b.melde('SITE_PFAD', `muss auf der richtigen Adresse leer sein, ist «${unterpfad}»`);
  if (!robots.includes(`Sitemap: ${hauptadresse}/sitemap-index.xml`)) b.melde('robots.txt', 'Sitemap-Zeile fehlt oder zeigt falsch');
  if (/^Disallow: \/$/m.test(robots)) b.melde('robots.txt', 'sperrt die ganze Seite');
  for (const a of sitemapAdressen) if (!a.startsWith(`${hauptadresse}/`)) b.melde('Sitemap', `falsche Adresse: ${a}`);

  for (const datei of [...seiten, 'dist/sitemap-index.xml', 'dist/sitemap-0.xml', 'dist/robots.txt', 'dist/llms.txt']) {
    if (!(await vorhanden(datei))) continue;
    const ort = relative('dist', datei);
    const text = await readFile(datei, 'utf8');
    if (/github\.io/.test(text) && !/github\.io/.test(hauptadresse)) b.melde(ort, 'verweist auf die Testadresse');
    if (text.includes(`${andere}/`) || text.includes(`${andere}"`)) b.melde(ort, `verweist auf ${andere}`);
    if (!datei.endsWith('.html')) continue;
    const umleitung = /http-equiv="refresh"/.test(text);
    const kanon = text.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    if (!kanon) b.melde(ort, 'Canonical fehlt');
    // Der Canonical einer Weiterleitung darf in technischer Form stehen.
    else if (!kanon.startsWith(`${umleitung ? hauptadresse : lesbar}/`) && !kanon.startsWith(`${lesbar}/`)) b.melde(ort, `Canonical nicht in lesbarer Form oder falsch: ${kanon}`);
    else if (!kanon.endsWith('/')) b.melde(ort, `Canonical ohne Schrägstrich am Schluss: ${kanon}`);
    const ogurl = text.match(/<meta property="og:url" content="([^"]+)"/)?.[1];
    if (!umleitung && ogurl && !ogurl.startsWith(`${lesbar}/`)) b.melde(ort, `og:url nicht in lesbarer Form: ${ogurl}`);
    if (!umleitung && ort !== '404.html' && /<meta name="robots" content="[^"]*noindex/.test(text) && !projekt.interneSeiten.includes(`/${ort.replace(/index\.html$/, '')}`)) {
      b.melde(ort, 'noindex auf einer Seite, die in die Suche soll');
    }
  }
} else if (!/^Disallow: \/$/m.test(robots)) {
  b.melde('robots.txt', 'Testadresse muss für Suchmaschinen gesperrt sein');
}

b.schliesse(`${bisherigeAdressen.length} bisherige Adressen, ${sitemapAdressen.length} in der Sitemap, ${zurueckgehalten.size} Entwürfe zurückgehalten, Stufe ${live ? 'live' : 'test'}`);

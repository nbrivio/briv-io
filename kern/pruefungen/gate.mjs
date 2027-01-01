// Prüft jede gebaute Seite: Kopfangaben, Überschriften, Bilder, Verweise, Texte, strukturierte Daten.
import { readFile, access } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { dateien, bericht } from './dateien.mjs';
import { unterpfad } from './server.mjs';
import { projekt } from '../projekt.mjs';

const b = bericht('Seiten-Gate');
const seiten = await dateien('dist', '.html');

// Liefert den Wert eines Attributs, '' für ein leeres und undefined, wenn es fehlt.
const attribut = (tag, name) => {
  const treffer = tag.match(new RegExp(`\\s${name}(?:="([^"]*)")?(?=[\\s>])`));
  return treffer ? (treffer[1] ?? '') : undefined;
};
// Löst Zeichenreferenzen auf, damit Längen so gezählt werden, wie man sie liest.
const zeichen = (text) =>
  text
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const intern = (ort) => ort === '404.html' || projekt.interneSeiten.includes(`/${ort.replace(/index\.html$/, '')}`);
const vorhanden = (pfad) => access(pfad).then(() => true, () => false);

for (const datei of seiten) {
  const ort = relative('dist', datei);
  const html = await readFile(datei, 'utf8');
  // Weiterleitungen (projekt.mjs, «umzug») sind keine Seiten, die Umstellungsprüfung kontrolliert sie.
  if (/http-equiv="refresh"/.test(html)) continue;
  const kopf = html.slice(0, html.indexOf('</head>'));
  const rumpf = html.slice(html.indexOf('<body'));
  const metas = [...kopf.matchAll(/<meta\s[^>]*>/g)].map((m) => m[0]);
  const meta = (schluessel) => {
    const tag = metas.find((m) => attribut(m, 'name') === schluessel || attribut(m, 'property') === schluessel);
    return tag ? attribut(tag, 'content') : undefined;
  };

  // Kopfangaben
  const sprache = html.match(/<html lang="([^"]+)"/)?.[1];
  if (!projekt.sprachen.includes(sprache)) b.melde(ort, `lang ist «${sprache}», erlaubt: ${projekt.sprachen.join(', ')}`);
  // Grosse Zeichnungen gehören in eigene Dateien, die im Zwischenspeicher bleiben, nicht in jede Seite.
  const groesse = Buffer.byteLength(html);
  if (groesse > projekt.htmlGrenze) b.melde(ort, `HTML wiegt ${Math.round(groesse / 1000)} kB, erlaubt sind ${projekt.htmlGrenze / 1000} kB`);
  if (!/<title>[^<]{10,}<\/title>/.test(kopf)) b.melde(ort, 'Titel fehlt oder ist zu kurz');
  // Gezählt wird der fertige Titel, so wie ihn die Suche sieht, mit Marke. Intern zählt er nicht.
  const titel = zeichen(kopf.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  if (titel.length > 60 && !intern(ort)) b.melde(ort, `Titel hat ${titel.length} Zeichen, höchstens 60: «${titel}»`);
  const beschreibung = zeichen(meta('description') ?? '');
  if (!beschreibung) b.melde(ort, 'Beschreibung fehlt');
  else if (beschreibung.length > 160) b.melde(ort, `Beschreibung hat ${beschreibung.length} Zeichen`);
  if (!/<link rel="canonical" href="https:\/\/[^"]+">/.test(kopf)) b.melde(ort, 'kanonische Adresse fehlt');
  for (const pflicht of ['robots', 'theme-color', 'og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'og:locale', 'twitter:card']) {
    if (!meta(pflicht)) b.melde(ort, `Angabe ${pflicht} fehlt`);
  }
  const vorschau = meta('og:image');
  if (vorschau && !(await vorhanden(join('dist', decodeURI(new URL(vorschau).pathname).slice(unterpfad.length))))) b.melde(ort, `Vorschaubild fehlt: ${vorschau}`);
  if (meta('og:image:width') !== '1200' || meta('og:image:height') !== '630') b.melde(ort, 'Vorschaubild ist nicht 1200 auf 630');
  if (!metas.some((m) => attribut(m, 'http-equiv') === 'content-security-policy')) b.melde(ort, 'Content Security Policy fehlt');
  if (/unsafe-inline|unsafe-eval/.test(kopf)) b.melde(ort, 'Content Security Policy ist aufgeweicht');

  // Strukturierte Daten
  const daten = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (daten.length !== 1) b.melde(ort, `${daten.length} Blöcke mit strukturierten Daten, erwartet genau einer`);
  for (const block of daten) {
    try {
      if (!Array.isArray(JSON.parse(block[1])['@graph'])) b.melde(ort, 'strukturierte Daten ohne @graph');
    } catch {
      b.melde(ort, 'strukturierte Daten sind kein gültiges JSON');
    }
  }

  // Überschriften und Landmarken
  const ebenen = [...rumpf.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
  if (ebenen.filter((e) => e === 1).length !== 1) b.melde(ort, 'nicht genau eine h1');
  ebenen.forEach((e, i) => {
    if (i > 0 && e > ebenen[i - 1] + 1) b.melde(ort, `Überschrift springt von h${ebenen[i - 1]} auf h${e}`);
  });
  for (const landmarke of ['header', 'main', 'footer']) {
    if (!new RegExp(`<${landmarke}[\\s>]`).test(rumpf)) b.melde(ort, `<${landmarke}> fehlt`);
  }

  // Bilder
  for (const [bild] of rumpf.matchAll(/<img\s[^>]*>/g)) {
    if (attribut(bild, 'alt') === undefined) b.melde(ort, `Bild ohne Alt-Text: ${attribut(bild, 'src')}`);
    if (!attribut(bild, 'width') || !attribut(bild, 'height')) b.melde(ort, `Bild ohne feste Masse: ${attribut(bild, 'src')}`);
  }

  // Verweise und eingebundene Dateien
  const ziele = [...html.matchAll(/<(a|link|img|script|source)\s[^>]*>/g)].flatMap(([tag, art]) => {
    const einzeln = [attribut(tag, 'href'), attribut(tag, 'src')];
    const satz = (attribut(tag, 'srcset') ?? '').split(',').map((teil) => teil.trim().split(/\s+/)[0]);
    return [...einzeln, ...satz].filter(Boolean).map((ziel) => ({ tag, art, ziel }));
  });
  for (const { tag, art, ziel } of ziele) {
    if (/^(mailto:|tel:|#)/.test(ziel)) continue;
    if (/^https?:\/\//.test(ziel)) {
      if (art !== 'a' && !['canonical', 'alternate'].includes(attribut(tag, 'rel'))) b.melde(ort, `fremde Datei eingebunden: ${ziel}`);
      if (art === 'a' && !(attribut(tag, 'rel') ?? '').includes('noopener')) b.melde(ort, `externer Verweis ohne rel="noopener": ${ziel}`);
      continue;
    }
    if (!ziel.startsWith(`${unterpfad}/`)) {
      b.melde(ort, `Verweis ohne Unterpfad: ${ziel}`);
      continue;
    }
    const lokal = join('dist', ziel.slice(unterpfad.length).split(/[?#]/)[0]);
    if (!(await vorhanden(lokal.endsWith('/') ? join(lokal, 'index.html') : lokal))) b.melde(ort, `Ziel fehlt: ${ziel}`);
  }

  // Sichtbarer Text
  let text = zeichen(rumpf.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' '));
  for (const wort of projekt.erlaubteWoerter) text = text.replaceAll(wort, 'Marke');
  const verboten = [
    [/ß/, 'ß statt ss'],
    [/[—–]/, 'Gedankenstrich im Text'],
    [/\s-\s|\s--\s/, 'Bindestrich als Gedankenstrich im Text'],
    [/\bnicht nur\b[^.]*\bsondern\b/i, '«nicht nur, sondern» im Text'],
    [/in einer Welt, in der|nahtlos|mühelos|revolutionär|ganzheitlich|massgeschneidert|auf Augenhöhe|Herzensangelegenheit|die Zukunft von/i, 'Floskel im Text'],
    [/\b(Mehr erfahren|Jetzt starten|Entdecken|Jetzt entdecken|Hier klicken|Weiterlesen)\b/, 'austauschbare Knopfbeschriftung'],
    [/lorem ipsum|example\.(org|com)|platzhalter|todo/i, 'Platzhalter im Text'],
    ...projekt.schreibweisen.map(([muster, hinweis]) => [new RegExp(muster), hinweis]),
    [/"/, 'gerade Anführungszeichen statt «Guillemets»'],
  ];
  for (const [muster, hinweis] of verboten) {
    const treffer = text.match(muster);
    if (treffer) b.melde(ort, `${hinweis}: «${text.slice(Math.max(0, treffer.index - 20), treffer.index + 20).trim()}»`);
  }
}

// Titel der ersten und zweiten Ebene enden nicht mit einem Punkt.
for (const datei of seiten) {
  const html = await readFile(datei, 'utf8');
  for (const [, , inhalt] of html.matchAll(/<h([12])\b[^>]*>([\s\S]*?)<\/h\1>/g)) {
    const text = inhalt.replace(/<[^>]+>/g, '').trim();
    if (/\.$/.test(text)) b.melde(relative('dist', datei), `Titel endet mit Punkt: «${text}»`);
  }
}

// Sitemap und robots.txt
const sitemap = await readFile('dist/sitemap-0.xml', 'utf8').catch(() => '');
if (!sitemap) b.melde('sitemap', 'fehlt');
if (/<priority>|<changefreq>/.test(sitemap)) b.melde('sitemap', 'priority oder changefreq enthalten');
if (projekt.interneSeiten.some((p) => sitemap.includes(`${p}</loc>`)) || /404/.test(sitemap)) b.melde('sitemap', 'interne Seite enthalten');
const eintraege = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
for (const eintrag of eintraege) {
  if (!/<lastmod>\d{4}-\d{2}-\d{2}/.test(eintrag)) b.melde('sitemap', `Änderungsdatum fehlt: ${eintrag.match(/<loc>([^<]+)/)?.[1]}`);
}
// Jede echte Seite steht in der Sitemap, sonst findet die Suche sie nicht. Weiterleitungen, die Fehlerseite und die Arbeitsseite gehören nicht hinein.
for (const datei of seiten) {
  const ort = relative('dist', datei);
  if (intern(ort) || /http-equiv="refresh"/.test(await readFile(datei, 'utf8'))) continue;
  const adresse = `${unterpfad}/${ort.replace(/index\.html$/, '')}`;
  if (!eintraege.some((eintrag) => eintrag.includes(`${adresse}</loc>`))) b.melde(ort, 'fehlt in der Sitemap');
  if (!projekt.seiten.some((seite) => `${unterpfad}${seite.pfad}` === adresse)) b.melde(ort, 'fehlt in projekt.mjs unter «seiten»');
}

for (const datei of ['robots.txt', 'llms.txt', '404.html', 'apple-touch-icon.png', ...projekt.symbole.map(([name]) => name)]) {
  if (!(await vorhanden(join('dist', datei)))) b.melde(datei, 'fehlt');
}

// Jede Seite ist von der Startseite in höchstens drei Klicks erreichbar. Nur über die Sitemap findet die Suche sie zu spät.
const verweise = new Map();
for (const datei of seiten) {
  const html = await readFile(datei, 'utf8');
  const pfad = `/${relative('dist', datei).replace(/index\.html$/, '')}`;
  verweise.set(pfad, [...html.matchAll(/<a\s[^>]*href="([^"#?]+)/g)].map((m) => m[1]).filter((z) => z.startsWith(`${unterpfad}/`)).map((z) => z.slice(unterpfad.length)));
}
const erreicht = new Set(['/']);
for (let klick = 0, rand = ['/']; klick < 3; klick += 1) {
  rand = rand.flatMap((p) => verweise.get(p) ?? []).filter((p) => !erreicht.has(p));
  for (const p of rand) erreicht.add(p);
}
for (const { pfad } of projekt.seiten) {
  if (verweise.has(pfad) && !erreicht.has(pfad)) b.melde(pfad, 'von der Startseite aus nicht in drei Klicks erreichbar');
}

// security.txt liegt im versteckten Ordner .well-known. Die Übergabe an GitHub Pages lässt solche Ordner
// ohne include-hidden-files weg, dann liefert die Adresse live 404, obwohl die Datei gebaut wurde.
if (!(await vorhanden('dist/.well-known/security.txt'))) b.melde('.well-known/security.txt', 'fehlt im Bau');
const ablauf = await readFile('.github/workflows/seite.yml', 'utf8').catch(() => '');
if (/upload-pages-artifact@/.test(ablauf) && !/upload-pages-artifact@[\s\S]*?include-hidden-files:\s*true/.test(ablauf)) {
  b.melde('.github/workflows/seite.yml', 'Übergabe ohne include-hidden-files: true, security.txt fehlt dann live');
}

// Regeln, die nur für diese Website gelten.
const eigene = await import(pathToFileURL(resolve('pruefungen/eigene.mjs')).href);
await eigene.gate?.({ b, seiten, unterpfad });

b.schliesse(`${seiten.length} Seiten`);

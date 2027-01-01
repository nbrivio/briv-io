// Bau der Website: Adresse und Stufe, Sitemap, Weiterleitungen, zurückgehaltene Entwürfe, Content Security Policy.
// Die Website ruft «seitenbau» in astro.config.mjs auf und ergänzt nur, was sie zusätzlich braucht.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sitemap from '@astrojs/sitemap';
import { aufHauptadresse, projekt } from './projekt.mjs';
import { zurueckgehalten } from './freigabe.js';

const stufe = process.env.SITE_STUFE || 'test';
if (stufe === 'live' && !projekt.hauptadresse) throw new Error('Für «live» fehlt die Hauptadresse in projekt.mjs.');
if (zurueckgehalten.has('/')) throw new Error('Für «live» muss die Startseite freigegeben sein.');

// Auf der richtigen Adresse gelten immer die Hauptadresse aus projekt.mjs und kein Unterpfad.
// So reicht für den Umzug eine einzige Variable: SITE_STUFE = live.
const site = aufHauptadresse ? projekt.hauptadresse : process.env.SITE_ADRESSE || projekt.testadresse;
const base = aufHauptadresse ? '/' : process.env.SITE_PFAD || '/';
const wurzel = base.replace(/\/$/, '');
const { weiterleitungen } = projekt.umzug;
const innen = (adresse) => decodeURI(new URL(adresse).pathname).slice(wurzel.length) || '/';

// Letzte inhaltliche Änderung je Seite, aus der Versionsgeschichte ihrer Quellen.
// So steht in der Sitemap ein ehrliches Datum und nicht der Tag des täglichen Neubaus.
function geaendert(adresse) {
  const quellen = projekt.seiten.find((seite) => seite.pfad === innen(adresse))?.quellen;
  if (!quellen) return undefined;
  try {
    const datum = execFileSync('git', ['log', '-1', '--format=%cI', '--', ...quellen], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (datum) return datum;
  } catch {
    // Kein Repository: weiter mit dem Datum der Dateien.
  }
  return new Date(Math.max(...quellen.map((quelle) => statSync(quelle).mtimeMs))).toISOString();
}

// Bild-Sitemap aus der gebauten Seite, so stimmt sie immer mit dem überein, was wirklich dort steht.
// Bilder ohne Alt-Text sind Schmuck und bleiben weg.
function bilderInSitemap(ordner) {
  const karte = `${ordner}sitemap-0.xml`;
  const xml = readFileSync(karte, 'utf8').replace(/<url><loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g, (eintrag, adresse, rest) => {
    const datei = `${ordner}${innen(adresse).replace(/^\//, '')}index.html`;
    if (!existsSync(datei)) return eintrag;
    const html = readFileSync(datei, 'utf8');
    const bilder = new Set();
    for (const [tag] of html.slice(html.indexOf('<main'), html.indexOf('</main>')).matchAll(/<img\b[^>]*>/g)) {
      const quelle = tag.match(/\ssrc="([^"]+\.(?:webp|jpe?g|png|avif))"/)?.[1];
      if (quelle && /\salt="[^"]+"/.test(tag)) bilder.add(new URL(quelle, adresse).href);
    }
    return `<url><loc>${adresse}</loc>${rest}${[...bilder].map((b) => `<image:image><image:loc>${b}</image:loc></image:image>`).join('')}</url>`;
  });
  if (xml.includes('<image:') && !xml.includes('xmlns:image=')) throw new Error('Sitemap ohne Namensraum für Bilder.');
  writeFileSync(karte, xml);
}

// Statisches Hosting kann oft keine 301 senden. Eine sofortige Weiterleitung per Meta-Angabe wertet Google als dauerhaft,
// aber nur ohne noindex. Sonst gilt die alte Adresse als ausgeschlossen und gibt ihre Wirkung nicht weiter.
function weiterleitungenSchreiben(ordner) {
  for (const [von, nach] of Object.entries(weiterleitungen)) {
    const ziel = `${wurzel}${nach}`;
    writeFileSync(
      `${ordner}${von.replace(/^\/|\/$/g, '')}/index.html`,
      `<!doctype html><html lang="${projekt.sprachen[0]}"><head><meta charset="utf-8"><title>Weiterleitung</title><meta http-equiv="refresh" content="0;url=${ziel}"><link rel="canonical" href="${new URL(ziel, site).href}"></head><body><a href="${ziel}">Weiter zur neuen Adresse</a></body></html>\n`,
    );
  }
}

/**
 * Einstellungen für Astro.
 * @param {object} [mehr]
 * @param {Record<string, string>} [mehr.csp] Zusätzliche oder geänderte Direktiven, etwa { 'connect-src': "'self'" }.
 * @param {string[]} [mehr.skripte] Prüfsummen für Skripte, die als Text im Kopf stehen.
 * @param {object[]} [mehr.integrationen] Weitere Astro-Integrationen.
 */
export function seitenbau({ csp = {}, skripte = [], integrationen = [] } = {}) {
  const direktiven = {
    'default-src': "'none'",
    'img-src': "'self' data:",
    'font-src': "'self'",
    'manifest-src': "'self'",
    'base-uri': "'self'",
    'form-action': "'none'",
    ...csp,
  };
  return {
    site,
    base,
    output: 'static',
    trailingSlash: 'always',
    build: { format: 'directory' },
    redirects: Object.fromEntries(Object.entries(weiterleitungen).map(([von, nach]) => [von, `${wurzel}${nach}`])),
    markdown: { syntaxHighlight: false },
    integrations: [
      sitemap({
        filter: (seite) => ![...projekt.interneSeiten, ...zurueckgehalten].includes(innen(seite)),
        serialize: (eintrag) => ({ ...eintrag, lastmod: geaendert(eintrag.url) }),
      }),
      ...integrationen,
      {
        name: 'kern-abschluss',
        hooks: {
          'astro:build:done': ({ dir }) => {
            const ordner = fileURLToPath(dir);
            // Nur die Seite selbst, nicht den Ordner: Darunter können freigegebene Seiten liegen.
            for (const p of zurueckgehalten) rmSync(`${ordner}${p.replace(/^\//, '')}index.html`, { force: true });
            weiterleitungenSchreiben(ordner);
            bilderInSitemap(ordner);
            // Viele reichen die Sitemap unter /sitemap.xml ein. Dort liegt darum eine Kopie der Übersicht.
            copyFileSync(`${ordner}sitemap-index.xml`, `${ordner}sitemap.xml`);
          },
        },
      },
    ],
    security: {
      // Als Meta-Angabe, weil nicht jedes Hosting eigene Kopfzeilen erlaubt.
      // Stile und Skripte trägt der Bau mit Prüfsummen ein.
      csp: {
        directives: Object.entries(direktiven).map(([name, wert]) => `${name} ${wert}`),
        ...(skripte.length && { scriptDirective: { hashes: skripte } }),
      },
    },
  };
}

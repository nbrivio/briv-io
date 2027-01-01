import { projekt } from '../projekt.mjs';
import { istLive } from '../stufe.js';
import { pfad } from '../pfad.js';
import { assistenten } from '../crawler.js';

// Auf der Testadresse bleibt alles gesperrt, damit sie nicht neben der richtigen Seite in der Suche landet.
// Auf der richtigen Adresse sind Suchmaschinen und Assistenten willkommen, die Assistenten zusätzlich namentlich.
export function GET({ site }) {
  const regeln = ['Allow: /', ...projekt.interneSeiten.map((p) => `Disallow: ${pfad(p)}`)];
  const zeilen = istLive
    ? ['User-agent: *', ...regeln, '', ...assistenten.map((name) => `User-agent: ${name}`), ...regeln, '', `Sitemap: ${new URL(pfad('/sitemap-index.xml'), site).href}`]
    : ['User-agent: *', 'Disallow: /'];
  return new Response(`${zeilen.join('\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

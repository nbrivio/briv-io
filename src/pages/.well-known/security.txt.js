import { studio } from '../../inhalt/studio.js';
import { pfad } from '../../inhalt/pfad.js';

// Wo man eine Sicherheitslücke meldet (RFC 9116). «Expires» ist Pflicht und liegt ein Jahr nach dem Bau.
// Die Seite wird jede Nacht neu gebaut, das Datum läuft also nie ab.
export function GET({ site }) {
  if (!studio.email) throw new Error('security.txt braucht eine Mailadresse (inhalt/studio.json).');
  const ablauf = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
  ablauf.setUTCHours(0, 0, 0, 0);
  const zeilen = [`Contact: mailto:${studio.email}`, `Expires: ${ablauf.toISOString()}`, 'Preferred-Languages: de, en', `Canonical: ${new URL(pfad('/.well-known/security.txt'), site).href}`];
  return new Response(`${zeilen.join('\n')}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

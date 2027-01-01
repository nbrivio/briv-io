import { domainToUnicode } from 'node:url';

/**
 * Adresse in der Schreibweise, die Menschen lesen: «www.müller.ch» statt «www.xn--mller-kva.ch».
 * Canonical, og:url und strukturierte Daten tragen diese Form. Teilen-Menüs von Browsern und Vorschauen in
 * Messengern übernehmen sie von dort. Sitemap und robots.txt bleiben in der technischen Form.
 */
export function lesbar(adresse) {
  const url = new URL(adresse);
  const name = domainToUnicode(url.hostname);
  return name && name !== url.hostname ? adresse.replace(url.hostname, name) : adresse;
}

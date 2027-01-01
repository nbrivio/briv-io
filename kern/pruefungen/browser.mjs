// Durchlauf im echten Browser: jede Seite auf fünf Breiten, ohne Überlauf, ohne Fehler in der Konsole
// (dort melden sich auch Verstösse gegen die Content Security Policy), dazu die Prüfung nach WCAG 2.2 AA
// und ein Tastaturdurchlauf mit sichtbarem Fokus. Danach das Menü, jede Seite ohne JavaScript
// und die eigenen Prüfungen der Website.
import { availableParallelism } from 'node:os';
import { relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { AxeBuilder } from '@axe-core/playwright';
import { dateien, bericht } from './dateien.mjs';
import { starteServer } from './server.mjs';

const breiten = [
  ['kleines Handy', 320, 640],
  ['grosses Handy', 430, 932],
  ['Tablet', 820, 1180],
  ['Laptop', 1366, 768],
  ['grosser Bildschirm', 1920, 1080],
];
const regeln = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const b = bericht('Browser-Durchlauf');
const seiten = [];
for (const datei of await dateien('dist', '.html')) {
  // Weiterleitungen haben keinen Inhalt, ihr Ziel wird selbst geprüft.
  if (!/http-equiv="refresh"/.test(await readFile(datei, 'utf8'))) seiten.push(`/${relative('dist', datei)}`.replace(/index\.html$/, ''));
}
const { adresse, schliessen } = await starteServer();
const browser = await chromium.launch({ channel: 'chrome' });

// Mehrere Seiten gleichzeitig, jede in ihrem eigenen Kontext. Die Reihenfolge der Befunde spielt keine Rolle.
async function verteilt(aufgaben) {
  const offen = [...aufgaben];
  const arbeiter = Math.max(1, Math.min(4, availableParallelism() - 1));
  await Promise.all(Array.from({ length: arbeiter }, async () => {
    for (let aufgabe = offen.shift(); aufgabe; aufgabe = offen.shift()) await aufgabe();
  }));
}

async function oeffne(ort, seite, optionen) {
  const kontext = await browser.newContext(optionen);
  const fenster = await kontext.newPage();
  fenster.on('console', (meldung) => meldung.type() === 'error' && !/404 \(Not Found\)/.test(meldung.text()) && b.melde(ort, `Konsole: ${meldung.text()}`));
  fenster.on('pageerror', (fehler) => b.melde(ort, `Skriptfehler: ${fehler.message}`));
  fenster.on('requestfailed', (anfrage) => b.melde(ort, `Abruf gescheitert: ${anfrage.url()}`));
  fenster.on('request', (anfrage) => !anfrage.url().startsWith(adresse) && !anfrage.url().startsWith('data:') && b.melde(ort, `Abruf nach aussen: ${anfrage.url()}`));
  await fenster.goto(adresse + seite, { waitUntil: 'networkidle' });
  return { kontext, fenster };
}

const meldeAxe = (ort, violations) => {
  for (const v of violations) b.melde(ort, `${v.id}: ${v.help} (${v.nodes.length}x, ${v.nodes[0].target.join(' ')})`);
};

async function pruefeSeite(seite, [name, width, height]) {
  const ort = `${seite} (${name})`;
  const bewegung = name === 'Tablet' ? 'reduce' : 'no-preference';
  const { kontext, fenster } = await oeffne(ort, seite, { viewport: { width, height }, reducedMotion: bewegung });
  await fenster.evaluate(() => document.fonts.ready);

  const ueberlauf = await fenster.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (ueberlauf > 0) b.melde(ort, `horizontaler Überlauf um ${ueberlauf} Pixel`);

  // Abgeschnittener Text erzeugt keinen Überlauf. Darum wird der Hinweis im gezeichneten Zustand nachgemessen.
  const gekappt = await fenster.evaluate(() => [...document.querySelectorAll('[data-hinweis]')].some((p) => p.scrollHeight > p.clientHeight + 1));
  if (gekappt) b.melde(ort, 'der Hinweis im Band ist abgeschnitten');

  // Die Prüfung scrollt selbst durch die Seite und träfe sonst Text mitten im Einblenden.
  // Gemessen wird darum der ruhende Zustand, danach gilt wieder die Einstellung der Breite.
  await fenster.emulateMedia({ reducedMotion: 'reduce' });
  meldeAxe(ort, (await new AxeBuilder({ page: fenster }).withTags([...regeln, 'best-practice']).analyze()).violations);
  await fenster.emulateMedia({ reducedMotion: bewegung });

  // Stehende Titel dürfen beim Scrollen nie über Text ihres Abschnitts liegen. Der Weg lädt zugleich alle späten Bilder.
  const ueberlappt = await fenster.evaluate(async () => {
    const funde = new Set();
    const hoehe = document.documentElement.scrollHeight;
    for (let y = 0; y < hoehe; y += 160) {
      scrollTo({ top: y, behavior: 'instant' });
      await new Promise((weiter) => requestAnimationFrame(weiter));
      for (const titel of document.querySelectorAll('h1, h2')) {
        if (getComputedStyle(titel).position !== 'sticky') continue;
        const t = titel.getBoundingClientRect();
        if (t.width === 0 || t.bottom < 0 || t.top > innerHeight) continue;
        for (const e of titel.closest('section')?.querySelectorAll('p, dt, dd, li, summary, td, th, b, a') ?? []) {
          if (titel.contains(e) || e.contains(titel)) continue;
          const r = e.getBoundingClientRect();
          if (r.width > 0 && r.left < t.right - 2 && r.right > t.left + 2 && r.top < t.bottom - 2 && r.bottom > t.top + 2) funde.add(titel.textContent.trim().slice(0, 40));
        }
      }
    }
    return [...funde];
  });
  for (const titel of ueberlappt) b.melde(ort, `Titel liegt beim Scrollen über Text: ${titel}`);
  await fenster.waitForLoadState('networkidle');
  const kaputt = await fenster.evaluate(() => [...document.images].filter((bild) => bild.complete && bild.naturalWidth === 0).map((bild) => bild.currentSrc));
  for (const bild of kaputt) b.melde(ort, `Bild lädt nicht: ${bild}`);
  await fenster.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));

  // Tastatur: jedes Ziel erreichbar, Fokus sichtbar, im Bild und nicht verdeckt.
  const ziele = await fenster.locator('a[href], button, input, select, textarea, summary, [tabindex="0"]').count();
  for (let i = 0; i < ziele; i += 1) {
    await fenster.keyboard.press('Tab');
    const fokus = await fenster.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      const r = e.getBoundingClientRect();
      const stil = getComputedStyle(e);
      return {
        name: e.textContent.trim().slice(0, 30) || e.getAttribute('aria-label'),
        rahmen: stil.outlineStyle !== 'none' && parseFloat(stil.outlineWidth) >= 2,
        sichtbar: r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth,
        // Verdeckt heisst: An keiner Stelle des Ziels liegt das Ziel selbst zuoberst (WCAG 2.4.11).
        frei: [[0.5, 0.5], [0.1, 0.2], [0.9, 0.2], [0.1, 0.8], [0.9, 0.8]].some(([x, y]) => {
          const oben = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y);
          return oben && (e.contains(oben) || oben.contains(e));
        }),
        // Verweise im Fliesstext sind von der Mindestgrösse ausgenommen (WCAG 2.5.8).
        gross: stil.display === 'inline' || (r.width >= 24 && r.height >= 24),
      };
    });
    // Zurück am Seitenanfang: alle sichtbaren Ziele sind durchlaufen.
    if (!fokus) {
      if (i === 0) b.melde(ort, 'Tab erreicht kein Ziel');
      break;
    }
    if (!fokus.rahmen) b.melde(ort, `kein Fokusrahmen: ${fokus.name}`);
    if (!fokus.sichtbar) b.melde(ort, `Fokus ausserhalb des Bildes: ${fokus.name}`);
    else if (!fokus.frei) b.melde(ort, `Fokus vollständig verdeckt: ${fokus.name}`);
    if (!fokus.gross) b.melde(ort, `Ziel kleiner als 24 Pixel: ${fokus.name}`);
  }
  await kontext.close();
}

// Menü als Dialog (Knopf mit data-menue-auf): öffnet, besteht die Prüfung, läuft nicht über, schliesst mit Escape
// und gibt den Fokus zurück. Hat die Website kein solches Menü, entfällt die Prüfung.
async function pruefeMenue([name, width, height], bewegung) {
  const ort = `Menü (${name}${bewegung === 'reduce' ? ', ohne Bewegung' : ''})`;
  const { kontext, fenster } = await oeffne(ort, '/', { viewport: { width, height }, reducedMotion: bewegung });
  const knopf = fenster.locator('[data-menue-auf]:visible').first();
  if ((await knopf.count()) === 1) {
    await knopf.click();
    const dialog = fenster.locator('dialog[open]');
    if ((await dialog.count()) !== 1) b.melde(ort, 'das Menü öffnet sich nicht');
    else {
      await fenster.waitForTimeout(1200);
      const breiter = await dialog.evaluate((e) => e.scrollWidth - e.clientWidth);
      if (breiter > 0) b.melde(ort, `Menü läuft um ${breiter} Pixel über`);
      meldeAxe(ort, (await new AxeBuilder({ page: fenster }).include('dialog').withTags(regeln).analyze()).violations);
      await fenster.keyboard.press('Escape');
      const zu = await fenster.waitForFunction(() => !document.querySelector('dialog[open]'), null, { timeout: 2000 }).then(() => true, () => false);
      if (!zu) b.melde(ort, 'Escape schliesst das Menü nicht');
      else if (!(await fenster.evaluate(() => document.activeElement?.matches('[data-menue-auf]')))) b.melde(ort, 'nach dem Schliessen steht der Fokus nicht auf dem Menüknopf');
    }
  }
  await kontext.close();
}

// Ohne JavaScript: jede Überschrift ist zu sehen und nichts läuft über.
async function pruefeOhneSkript(seite) {
  const ort = `${seite} (ohne JavaScript)`;
  const kontext = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const fenster = await kontext.newPage();
  await fenster.goto(adresse + seite, { waitUntil: 'load' });
  for (const titel of await fenster.locator('h1, h2, h3').all()) {
    const sichtbar = await titel.evaluate((e) => {
      // Absichtlich nur für Vorlesehilfen, oder in einem geschlossenen Dialog.
      if (e.matches('.verborgen') || e.closest('dialog:not([open])')) return true;
      const r = e.getBoundingClientRect();
      let deckkraft = 1;
      for (let k = e; k; k = k.parentElement) deckkraft *= Number(getComputedStyle(k).opacity);
      return r.width > 0 && r.height > 0 && deckkraft > 0.9 && getComputedStyle(e).visibility === 'visible';
    });
    if (!sichtbar) b.melde(ort, `Überschrift nicht sichtbar: ${(await titel.textContent()).trim().slice(0, 40)}`);
  }
  const ueberlauf = await fenster.locator('html').evaluate((e) => e.scrollWidth - e.clientWidth);
  if (ueberlauf > 0) b.melde(ort, `horizontaler Überlauf um ${ueberlauf} Pixel`);
  await kontext.close();
}

await verteilt([
  ...seiten.flatMap((seite) => breiten.map((breite) => () => pruefeSeite(seite, breite))),
  () => pruefeMenue(breiten[0], 'no-preference'),
  () => pruefeMenue(breiten[3], 'no-preference'),
  () => pruefeMenue(breiten[1], 'reduce'),
  ...seiten.map((seite) => () => pruefeOhneSkript(seite)),
]);

const eigene = await import(pathToFileURL(resolve('pruefungen/eigene.mjs')).href);
await eigene.browser?.({ b, browser, adresse, breiten });

await browser.close();
await schliessen();
b.schliesse(`${seiten.length} Seiten auf ${breiten.length} Breiten`);

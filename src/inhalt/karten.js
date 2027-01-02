import { z } from 'astro/zod';
import roh from '../../inhalt/karten.json';
import { istLive } from '../../kern/stufe.js';

// Die Projektkarten der Startseite in ihrer Reihenfolge.
// «foto» beschreibt das Bild der Vorderseite. «rueckseite» erscheint beim Wenden: was das Projekt ist (zwei Sätze),
// was Nicolas daran gemacht hat und wie weit es ist. Mit «adresse» führt die Rückseite zur Website des Projekts.
// Mit «blicke» bekommt die Rückseite den Knopf «Ansehen»: zwei bis drei Bilder aus dem Projekt zum Wischen, je ein Satz als Bildbeschreibung.
// Foto und Logo liegen unter src/assets/karten/, die Pointe jeder Karte in src/components/Buehne.astro.
const rueckseite = z.object({ was: z.string().min(60).max(240), gemacht: z.string().min(20).max(240), stand: z.string().min(3).max(30) });

const schema = z.object({
  // Solange hier false steht, sind die Texte der Rückseiten Entwürfe. Für die Stufe «live» müssen sie freigegeben sein.
  freigegeben: z.boolean(),
  karten: z.array(z.object({ id: z.string().regex(/^[a-z0-9-]+$/), name: z.string().min(2).max(30), foto: z.string().min(10).max(120), adresse: z.url().startsWith('https://').optional(), rueckseite, blicke: z.array(z.string().min(20).max(160)).min(2).max(3).default([]) })).min(2),
});

const fotos = import.meta.glob('../assets/karten/*.webp', { eager: true, import: 'default' });

const daten = schema.parse(roh);
if (istLive && !daten.freigegeben) {
  throw new Error('Die Texte der Kartenrückseiten sind noch nicht freigegeben (inhalt/karten.json).');
}

export const karten = daten.karten.map((karte) => {
  const bild = fotos[`../assets/karten/${karte.id}.webp`];
  if (!bild) throw new Error(`Foto fehlt unter src/assets/karten/: ${karte.id}.webp`);
  const blicke = karte.blicke.map((alt, i) => {
    const blick = fotos[`../assets/karten/blick-${karte.id}-${i + 1}.webp`];
    if (!blick) throw new Error(`Bild fehlt unter src/assets/karten/: blick-${karte.id}-${i + 1}.webp`);
    return { alt, bild: blick };
  });
  return { ...karte, bild, blicke };
});

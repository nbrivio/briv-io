import { defineConfig } from 'astro/config';
import { seitenbau } from './kern/astro.mjs';

const bau = seitenbau({ csp: { 'media-src': "'self'" } });

export default defineConfig({
  ...bau,
  // Die Stile sind klein und stehen direkt in der Seite. Das spart beim ersten Aufruf einen Abruf.
  build: { ...bau.build, inlineStylesheets: 'always' },
  // Freigestellte Logos tragen eine Alphamaske. Verlustfrei gespeichert wiegt sie mehr als das Bild selbst.
  image: { service: { entrypoint: 'astro/assets/services/sharp', config: { webp: { alphaQuality: 60, effort: 6 } } } },
});

// Die eine Stelle für alles, was diese Website von einer anderen unterscheidet.
// Alle möglichen Angaben mit ihren Voreinstellungen stehen in kern/projekt.mjs.
export const projekt = {
  hauptadresse: 'https://www.nicolasbrivio.ch',
  // Die Website läuft unter der eigenen Domain, soll aber noch nicht in der Suche erscheinen (Entscheid Nicolas).
  vorab: true,
  // Vorsatz der Farbtoken in src/stile/tokens.css (--bi-papier).
  tokenVorsatz: 'bi',
  symbole: [['/favicon.png', '96x96', 'image/png']],
  // Die beiden Namen tragen ihren langen Strich zu Recht.
  erlaubteWoerter: ['briv—io', 'a—real'],
  schreibweisen: [['briv-io|Briv-io|Brivio Studio', 'Marke falsch geschrieben, richtig ist «briv—io»'], ['Website OS|Operation Center|Command Center|Prüfpunkt', 'interner Begriff, den Besucher nicht verstehen']],
  interneSeiten: [],
  // Neun Karten mit Text auf beiden Seiten statt sechs (Entscheid 47). Gepackt sind es 11 kB.
  // Dazu Bilder zum Ansehen auf den Rückseiten (Entscheid 48).
  htmlGrenze: 48_000,
  // Jede öffentliche Seite. Aus den Quellen entsteht das Änderungsdatum in der Sitemap.
  // Werden die Kapitel öffentlich (inhalt/projekte.json), gehört jede Kapitelseite hierher.
  seiten: [
    { pfad: '/', name: 'Startseite', kurz: 'Die Projekte als Karten: was sie sind, was Nicolas Brivio daran gemacht hat und wie weit sie sind.', quellen: ['inhalt/texte.json', 'inhalt/karten.json', 'src/pages/index.astro'] },
    { pfad: '/impressum/', name: 'Impressum', kurz: 'Anbieter und Kontakt.', quellen: ['inhalt/texte.json', 'inhalt/betrieb.json', 'src/pages/[recht].astro'] },
    { pfad: '/datenschutz/', name: 'Datenschutz', kurz: 'Welche Daten beim Besuch anfallen.', quellen: ['inhalt/texte.json', 'src/pages/[recht].astro'] },
  ],
};

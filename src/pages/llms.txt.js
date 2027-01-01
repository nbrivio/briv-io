import { llms } from '../../kern/seiten/llms.js';
import { karten } from '../inhalt/karten.js';

// Die Projekte mit denselben Angaben wie auf der Rückseite ihrer Karte.
export const GET = llms([['Projekte', karten.map(({ name, adresse, rueckseite: r }) => `${adresse ? `[${name}](${adresse})` : name}: ${r.was} Beitrag von Nicolas Brivio: ${r.gemacht} Stand: ${r.stand}.`)]]);

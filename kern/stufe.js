// «test» ist die Voreinstellung: keine Aufnahme in Suchmaschinen, Entwürfe erlaubt.
// «live» verlangt freigegebene Texte und vollständige Angaben.
const wert = process.env.SITE_STUFE || 'test';
if (wert !== 'test' && wert !== 'live') {
  throw new Error(`SITE_STUFE muss «test» oder «live» sein, erhalten: ${wert}`);
}
export const stufe = wert;
export const istLive = wert === 'live';

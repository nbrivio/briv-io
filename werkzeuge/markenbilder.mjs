// Zeichnet Vorschaubild, Favicon und Touch-Icon aus den Karten und dem Zeichen.
// Läuft nur bei Bedarf: npm run markenbilder.
import sharp from 'sharp';

// Vorschaubild 1200 auf 630: drei Projektkarten mit Logo auf dem dunklen Grund.
{
  const karte = async (id, logo, hoehe, grad) => {
    const breite = Math.round(hoehe * 0.8);
    const svg = (inhalt) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${breite}" height="${hoehe}">${inhalt}</svg>`);
    const schrift = await sharp(`src/assets/karten/${logo}`, { density: 200 }).resize({ width: Math.round(breite * 0.68) }).png().toBuffer({ resolveWithObject: true });
    const flach = await sharp(`src/assets/karten/${id}.webp`)
      .resize(breite, hoehe)
      .composite([
        { input: svg('<rect width="100%" height="100%" fill="#000" fill-opacity=".28"/>') },
        { input: schrift.data, left: Math.round(breite * 0.16), top: Math.round(hoehe * 0.46 - schrift.info.height / 2) },
        { input: svg(`<rect width="100%" height="100%" rx="${breite * 0.07}"/>`), blend: 'dest-in' },
      ])
      .png()
      .toBuffer();
    return sharp(flach).rotate(grad, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  };
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#111512' } })
    .composite([
      { input: await karte('ryse', 'logo-ryse.svg', 440, -7), top: 85, left: 36 },
      { input: await karte('sieunder', 'logo-sieunder.svg', 440, 7), top: 85, left: 760 },
      { input: await karte('gwunderfink', 'logo-gwunderfink.webp', 500, 0), top: 65, left: 400 },
    ])
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile('public/vorschau.jpg');
}

// Favicon und Touch-Icon: die obere Schwalbe aus dem Zeichen, angeschnitten auf dem dunklen Grund.
// Der Ausschnitt ist so gewählt, dass Kopf und Flügel auch in 16 Pixeln noch lesbar sind.
for (const [datei, kante] of [['favicon.png', 96], ['apple-touch-icon.png', 180]]) {
  const schwalbe = await sharp('src/assets/marke/briv-io-zeichen.png').extract({ left: 20, top: 0, width: 400, height: 400 }).resize(kante, kante).toBuffer();
  await sharp({ create: { width: kante, height: kante, channels: 4, background: '#111512' } })
    .composite([{ input: schwalbe }])
    .flatten({ background: '#111512' })
    .png()
    .toFile(`public/${datei}`);
}

console.log('✓ Markenbilder: vorschau.jpg, favicon.png, apple-touch-icon.png');

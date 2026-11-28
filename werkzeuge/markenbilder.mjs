// Zeichnet Vorschaubild, Favicon und Touch-Icon aus den Karten und dem Zeichen.
// Läuft nur bei Bedarf: npm run markenbilder.
import sharp from 'sharp';

// Vorschaubild 1200 auf 630: die Titelkarte auf dem grünen Tisch, daneben zwei Karten des Decks.
{
  const karte = (datei, hoehe) => sharp(`src/assets/bilder/karten/${datei}.webp`).resize({ height: hoehe }).toBuffer();
  const dreh = async (bild, grad) => sharp(bild).rotate(grad, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const mitte = await karte('00-master-card', 540);
  const links = await dreh(await karte('P01-ryse', 400), -9);
  const rechts = await dreh(await karte('S03-never-stop-playing', 400), 8);
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#103f32' } })
    .composite([
      { input: links, top: 110, left: 170 },
      { input: rechts, top: 105, left: 720 },
      { input: mitte, top: 45, left: 398 },
    ])
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile('public/vorschau.jpg');
}

// Favicon und Touch-Icon: die obere Schwalbe aus dem Zeichen, angeschnitten auf dem grünen Tisch.
// Der Ausschnitt ist so gewählt, dass Kopf und Flügel auch in 16 Pixeln noch lesbar sind.
for (const [datei, kante] of [['favicon.png', 96], ['apple-touch-icon.png', 180]]) {
  const schwalbe = await sharp('src/assets/marke/briv-io-zeichen.png').extract({ left: 20, top: 0, width: 400, height: 400 }).resize(kante, kante).toBuffer();
  await sharp({ create: { width: kante, height: kante, channels: 4, background: '#103f32' } })
    .composite([{ input: schwalbe }])
    .flatten({ background: '#103f32' })
    .png()
    .toFile(`public/${datei}`);
}

console.log('✓ Markenbilder: vorschau.jpg, favicon.png, apple-touch-icon.png');

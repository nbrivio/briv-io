// Prüfungen, die nur für diese Website gelten: die Projektkarten der Startseite.

/** Nach dem Browser-Durchlauf. */
export async function browser({ b, browser, adresse, breiten }) {
  // Ohne Maus: Die mittlere Karte spielt von selbst. Der Knopf hält alle an, auch nach dem Weiterscrollen, und startet sie wieder (WCAG 2.2.2).
  {
    const ort = 'Bewegung anhalten (Handy)';
    const kontext = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const fenster = await kontext.newPage();
    fenster.on('pageerror', (fehler) => b.melde(ort, `Skriptfehler: ${fehler.message}`));
    await fenster.goto(`${adresse}/`, { waitUntil: 'networkidle' });
    const zurMitte = (i) => fenster.evaluate((n) => document.querySelectorAll('.karte')[n].scrollIntoView({ block: 'center', behavior: 'instant' }), i);
    const spielt = (i) => fenster.waitForFunction((n) => document.querySelectorAll('.karte')[n].classList.contains('an'), i, { timeout: 5000 }).then(() => true, () => false);
    await zurMitte(2);
    if (!(await spielt(2))) b.melde(ort, 'die mittlere Karte spielt nicht von selbst');
    const knopf = (i) => fenster.locator('.karte').nth(i).locator('.ruhe');
    const mass = await knopf(2).boundingBox();
    if (!mass || mass.width < 44 || mass.height < 44) b.melde(ort, 'der Knopf fehlt oder ist kleiner als 44 Pixel');
    await knopf(2).tap();
    await zurMitte(4);
    await fenster.waitForTimeout(600);
    const laeuft = await fenster.evaluate(() => document.querySelectorAll('.karte.an').length + [...document.querySelectorAll('.buehne video')].filter((v) => !v.paused).length + document.getAnimations().filter((a) => a.effect.getTiming().iterations === Infinity && a.playState === 'running').length);
    if (laeuft > 0) b.melde(ort, 'nach dem Anhalten bewegt sich noch etwas');
    if ((await knopf(4).getAttribute('aria-label')) !== 'Bewegung starten') b.melde(ort, 'der Knopf sagt nicht, dass er wieder startet');
    await knopf(4).tap();
    if (!(await spielt(4))) b.melde(ort, 'die Karte startet nicht wieder');
    await kontext.close();
  }

  // Karten: Die Pointe spielt beim Darüberfahren, ein Klick wendet, Escape legt zurück, das Zeichen mischt.
  for (const [name, width, height] of [breiten[0], breiten[1], breiten[2], breiten[3]]) {
    const ort = `Karten (${name})`;
    const kontext = await browser.newContext({ viewport: { width, height } });
    const fenster = await kontext.newPage();
    fenster.on('pageerror', (fehler) => b.melde(ort, `Skriptfehler: ${fehler.message}`));
    fenster.on('console', (meldung) => meldung.type() === 'error' && b.melde(ort, `Konsole: ${meldung.text()}`));
    await fenster.goto(`${adresse}/`, { waitUntil: 'networkidle' });
    for (const karte of await fenster.locator('.karte').all()) {
      const wer = await karte.locator('h2').textContent();
      await karte.scrollIntoViewIfNeeded();
      await karte.hover({ position: { x: 60, y: 60 } });
      const spielt = await fenster.waitForFunction((k) => k.classList.contains('an') && [...k.querySelectorAll('.buehne img')].every((i) => i.naturalWidth > 0), await karte.elementHandle(), { timeout: 5000 }).catch(() => null);
      if (!spielt) b.melde(ort, `die Pointe startet nicht: ${wer}`);
      await karte.locator('.vorn').click({ position: { x: 60, y: 60 } });
      await fenster.waitForTimeout(800);
      const offen = await karte.evaluate((k) => {
        const h = k.querySelector('.hinten');
        const unten = h.querySelector('.zurueck').getBoundingClientRect().top;
        return { gewendet: k.classList.contains('gewendet'), fokus: h.contains(document.activeElement), voll: [...h.querySelectorAll(':scope > p:not(.verweis)')].at(-1).getBoundingClientRect().bottom > unten };
      });
      if (!offen.gewendet) b.melde(ort, `ein Klick wendet die Karte nicht: ${wer}`);
      if (!offen.fokus) b.melde(ort, `der Fokus liegt nach dem Wenden nicht auf der Rückseite: ${wer}`);
      if (offen.voll) b.melde(ort, `der Text der Rückseite läuft in die Knöpfe: ${wer}`);
      // Ansehen: Die Bilder laden, der Pfeil blättert, der runde Knopf führt zum Text zurück.
      if (await karte.locator('.ansehen').count()) {
        await karte.locator('.ansehen').click();
        // Mehrere Bilder lassen sich blättern, bei einem einzigen gibt es keine Pfeile.
        const mehrere = (await karte.locator('.blicke li').count()) > 1;
        if (mehrere) await karte.locator('.blaettern button').last().click();
        else if (await karte.locator('.blaettern').count()) b.melde(ort, `ein einzelnes Bild zeigt Pfeile zum Blättern: ${wer}`);
        const blaettert = await fenster.waitForFunction((k) => (k.querySelector('.blaettern span')?.textContent ?? '2/').startsWith('2/') && [...k.querySelectorAll('.blicke img')].every((i) => i.naturalWidth > 0), await karte.elementHandle(), { timeout: 5000 }).catch(() => null);
        if (!blaettert) b.melde(ort, `die Bilder lassen sich nicht blättern: ${wer}`);
        await karte.locator('.zurueck').click();
        if (!(await karte.locator('.stand').isVisible())) b.melde(ort, `der runde Knopf führt nicht zum Text zurück: ${wer}`);
      }
      await fenster.keyboard.press('Escape');
      if ((await fenster.locator('.karte.gewendet').count()) > 0) b.melde(ort, `Escape legt die Karte nicht zurück: ${wer}`);
    }
    // Zugabe: Wer am Ende dreimal weiterscrollt, bekommt noch eine Karte. Vorher ist sie nicht da.
    if (await fenster.locator('.zugabe').isVisible()) b.melde(ort, 'die Zugabe liegt schon vor dem Weiterscrollen da');
    await fenster.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    for (let i = 0; i < 4; i += 1) {
      await fenster.keyboard.press('End');
      await fenster.waitForTimeout(500);
    }
    if (!(await fenster.locator('.zugabe').isVisible())) b.melde(ort, 'die Zugabe kommt nach dreimal Weiterscrollen nicht');
    await fenster.keyboard.press('Escape');
    const folge = () => fenster.evaluate(() => [...document.querySelectorAll('.karte')].map((k) => k.className.match(/k-[a-z-]+/)[0]).join(' '));
    const davor = await folge();
    await fenster.locator('.kopf-marke').click();
    if (davor === (await folge())) b.melde(ort, 'ein Klick auf das Zeichen mischt die Karten nicht');
    await kontext.close();
  }
}

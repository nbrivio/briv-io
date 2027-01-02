// Die Projektkarten der Startseite: Pointe beim Darüberfahren, Wenden per Klick, Mischen über das Zeichen.
// Ohne dieses Skript stehen Bild und Text jeder Karte untereinander.

// Für alle, die nachschauen.
console.log('%cCurious? Good.', 'font: italic 20px Georgia, serif; color: #ffb319; background: #111512; padding: 10px 16px; border-radius: 4px');
console.log('Stay curious. Build things. Repeat.');

const raster = document.querySelector('.karten');

if (raster) {
  const karten = [...raster.children];
  const marke = document.querySelector('.kopf-marke');
  const zeichen = marke.querySelector('.zeichen');
  const zugabe = document.querySelector('.zugabe');
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
  const mitMaus = matchMedia('(hover: hover)');
  const ruheknoepfe = raster.querySelectorAll('.ruhe');
  const offen = (karte) => karte.classList.contains('gewendet');

  // Die Bühne einer Karte kommt aus dem Vorrat und gilt als bereit, sobald ihre Bilder da sind.
  const buehnen = new Map();
  function lade(karte) {
    if (!buehnen.has(karte)) {
      const vorrat = karte.querySelector('.vorrat');
      const buehne = document.importNode(vorrat.content, true).firstElementChild;
      vorrat.replaceWith(buehne);
      const film = buehne.querySelector('video');
      // Das Attribut allein genügt bei einer Kopie nicht. Nur ohne Ton darf der Film von selbst starten.
      if (film) film.muted = true;
      buehnen.set(karte, Promise.allSettled([...buehne.querySelectorAll('img')].map((bild) => bild.decode())));
    }
    return buehnen.get(karte);
  }

  // Pointe: Sie startet erst, wenn die Bilder da sind und der Zeiger noch auf der Karte liegt.
  const gewollt = new Set();
  async function spiele(karte) {
    if (ruhig.matches || offen(karte) || gewollt.has(karte)) return;
    gewollt.add(karte);
    await lade(karte);
    if (!gewollt.has(karte) || karte.classList.contains('an')) return;
    karte.classList.add('an');
    const film = karte.querySelector('.buehne video');
    if (film) {
      film.currentTime = 0;
      film.play().catch(() => {});
    }
  }
  function halte(karte) {
    gewollt.delete(karte);
    karte.classList.remove('an');
    karte.querySelector('.buehne video')?.pause();
  }

  // Wenden: Ein Klick dreht die Karte. Ein zweiter, Escape oder eine andere Karte legt sie zurück.
  function wende(karte, auf, fokus = false) {
    if (offen(karte) === auf) return;
    const vorn = karte.querySelector('.vorn');
    const hinten = karte.querySelector('.hinten');
    if (auf) halte(karte);
    else zeige(karte, false);
    karte.classList.toggle('gewendet', auf);
    vorn.setAttribute('aria-expanded', String(auf));
    hinten.inert = !auf;
    if (fokus) (auf ? hinten.querySelector('a, button') : vorn).focus({ preventScroll: true });
    vorn.inert = auf;
  }

  // Ansehen: Die Bilder kommen erst beim ersten Tippen aus dem Vorrat. Wischen, Pfeile und Pfeiltasten blättern.
  function zeige(karte, auf) {
    const hinten = karte.querySelector('.hinten');
    const vorrat = hinten.querySelector('.blicke-vorrat');
    if (vorrat) {
      if (!auf) return;
      const blicke = document.importNode(vorrat.content, true).firstElementChild;
      vorrat.replaceWith(blicke);
      const reihe = blicke.querySelector('ul');
      const [zurueck, weiter] = blicke.querySelectorAll('button');
      // Bei einem einzigen Bild gibt es nichts zu blättern.
      if (weiter) {
        const anzahl = reihe.children.length;
        const stelle = () => Math.round(reihe.scrollLeft / (reihe.clientWidth || 1));
        const melde = () => {
          const n = stelle();
          const text = `${n + 1}/${anzahl}`;
          const zahl = blicke.querySelector('span');
          if (zahl.textContent !== text) zahl.textContent = text;
          zurueck.setAttribute('aria-disabled', String(n === 0));
          weiter.setAttribute('aria-disabled', String(n === anzahl - 1));
        };
        const gehe = (schritt) => reihe.scrollTo({ left: (stelle() + schritt) * reihe.clientWidth, behavior: ruhig.matches ? 'instant' : 'smooth' });
        zurueck.addEventListener('click', () => gehe(-1));
        weiter.addEventListener('click', () => gehe(1));
        reihe.addEventListener('scroll', melde, { passive: true });
        melde();
      }
    }
    const blicke = hinten.querySelector('.blicke');
    if (!blicke) return;
    blicke.hidden = !auf;
    hinten.classList.toggle('zeigt', auf);
    hinten.querySelector('.zurueck').setAttribute('aria-label', auf ? 'Zurück zum Text' : 'Karte zurückwenden');
    if (auf) {
      blicke.querySelector('ul').scrollLeft = 0;
      blicke.querySelector('ul').focus({ preventScroll: true });
    }
  }

  karten.forEach((karte) => {
    const vorn = karte.querySelector('.vorn');
    const hinten = karte.querySelector('.hinten');
    hinten.inert = true;
    karte.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && spiele(karte));
    karte.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && halte(karte));
    vorn.addEventListener('focus', () => vorn.matches(':focus-visible') && spiele(karte));
    vorn.addEventListener('blur', () => mitMaus.matches && halte(karte));
    vorn.addEventListener('click', () => {
      karten.forEach((andere) => andere !== karte && wende(andere, false));
      wende(karte, true, true);
    });
    hinten.addEventListener('click', (e) => {
      if (e.target.closest('a, .blicke')) return;
      if (e.target.closest('.ansehen')) {
        zeige(karte, true);
        return;
      }
      if (hinten.classList.contains('zeigt')) {
        zeige(karte, false);
        hinten.querySelector('.ansehen').focus({ preventScroll: true });
        return;
      }
      vorn.inert = false;
      wende(karte, false, true);
    });
  });

  // Ohne Maus spielt die Karte, die gerade in der Mitte des Schirms steht, bis jemand die Bewegung anhält.
  let angehalten = false;
  let mittig = null;
  const mitte = new IntersectionObserver((eintraege) => {
    if (mitMaus.matches) return;
    eintraege.forEach((e) => {
      if (e.isIntersecting) {
        mittig = e.target;
        if (!angehalten) spiele(e.target);
      } else {
        if (mittig === e.target) mittig = null;
        halte(e.target);
      }
    });
  }, { rootMargin: '-46% 0px -46% 0px' });
  ruheknoepfe.forEach((knopf) => knopf.addEventListener('click', () => {
    angehalten = !angehalten;
    raster.classList.toggle('angehalten', angehalten);
    ruheknoepfe.forEach((k) => k.setAttribute('aria-label', angehalten ? 'Bewegung starten' : 'Bewegung anhalten'));
    if (angehalten) karten.forEach(halte);
    else if (mittig) spiele(mittig);
  }));

  // Beim ersten Lebenszeichen lädt der Rest, damit danach keine Karte warten lässt.
  const lebenszeichen = ['pointermove', 'touchstart', 'scroll', 'keydown'];
  const ladeAlle = () => {
    lebenszeichen.forEach((art) => removeEventListener(art, ladeAlle));
    if (!ruhig.matches) karten.forEach(lade);
  };
  lebenszeichen.forEach((art) => addEventListener(art, ladeAlle, { passive: true }));

  // Mischen: Alle Karten heben kurz ab und gleiten auf neue Plätze.
  let mischt = false;
  function mische() {
    if (mischt) return;
    const alt = new Map(karten.map((k) => [k, k.getBoundingClientRect()]));
    karten.forEach((k) => {
      wende(k, false);
      halte(k);
    });
    const vorher = [...raster.children];
    const neu = vorher.slice();
    do {
      for (let i = neu.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [neu[i], neu[j]] = [neu[j], neu[i]];
      }
    } while (neu.every((k, i) => k === vorher[i]));
    raster.append(...neu);
    if (ruhig.matches) return;
    mischt = true;
    zeichen.classList.remove('flattert');
    // Der erzwungene Neuaufbau lässt die Bewegung auch beim zweiten Klick von vorn beginnen.
    void zeichen.offsetWidth;
    zeichen.classList.add('flattert');
    const fluege = neu.map((k, i) => {
      const a = alt.get(k);
      const b = k.getBoundingClientRect();
      const x = a.left - b.left;
      const y = a.top - b.top;
      return k.animate(
        [
          { transform: `translate(${x}px, ${y}px)`, zIndex: i + 1 },
          { transform: `translate(${x / 2}px, ${y / 2 - 40}px) scale(0.86) rotate(${i % 2 ? 6 : -6}deg)`, zIndex: i + 1 },
          { transform: 'none', zIndex: i + 1 },
        ],
        { duration: 800, delay: i * 45, fill: 'backwards', easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
      ).finished;
    });
    Promise.allSettled(fluege).then(() => (mischt = false));
  }

  marke.setAttribute('role', 'button');
  marke.setAttribute('aria-label', 'briv—io, Karten neu mischen');
  marke.addEventListener('click', (e) => {
    e.preventDefault();
    mische();
  });
  marke.addEventListener('keydown', (e) => {
    if (e.key !== ' ') return;
    e.preventDefault();
    mische();
  });

  // Das Zeichen neigt sich dem Zeiger zu.
  let blick = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || ruhig.matches || blick) return;
    blick = requestAnimationFrame(() => {
      blick = 0;
      const r = marke.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / innerWidth;
      const dy = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      zeichen.style.setProperty('--blick-x', `${(dx * 9).toFixed(2)}px`);
      zeichen.style.setProperty('--blick-y', `${(dy * 7).toFixed(2)}px`);
      zeichen.style.setProperty('--blick-dreh', `${(dx * 7).toFixed(2)}deg`);
    });
  }, { passive: true });

  // Schütteln mischt auch. Wo das Gerät dafür erst um Erlaubnis fragen müsste, bleibt es beim Antippen.
  if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission !== 'function') {
    let zuletzt = 0;
    addEventListener('devicemotion', (e) => {
      const b = e.acceleration;
      if (!b || performance.now() - zuletzt < 1600) return;
      if (Math.hypot(b.x ?? 0, b.y ?? 0, b.z ?? 0) > 18) {
        zuletzt = performance.now();
        mische();
      }
    });
  }

  // Zugabe: Am Ende kommt nichts mehr. Wer trotzdem dreimal weiterscrollt, bekommt noch eine Karte.
  let versuche = 0;
  let letzter = 0;
  const raeume = () => {
    zugabe.hidden = true;
    versuche = 0;
  };
  function versuch() {
    if (!zugabe.hidden || scrollY + innerHeight < document.documentElement.scrollHeight - 2) return;
    const zeit = performance.now();
    // Ein Schwung am Trackpad sendet viele Ereignisse. Gezählt wird erst wieder nach einer Pause.
    const neu = zeit - letzter > 420;
    letzter = zeit;
    if (!neu) return;
    versuche += 1;
    if (versuche >= 3) zugabe.hidden = false;
  }
  zugabe.addEventListener('click', raeume);
  addEventListener('wheel', (e) => {
    if (e.deltaY > 0) versuch();
    else if (e.deltaY < 0) raeume();
  }, { passive: true });
  let start = 0;
  addEventListener('touchstart', (e) => (start = e.changedTouches[0].clientY), { passive: true });
  addEventListener('touchend', (e) => {
    const weg = start - e.changedTouches[0].clientY;
    if (weg > 40) versuch();
    else if (weg < -40) raeume();
  }, { passive: true });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      raeume();
      karten.filter(offen).forEach((k) => {
        k.querySelector('.vorn').inert = false;
        wende(k, false, true);
      });
    } else if (['ArrowDown', 'PageDown', 'End'].includes(e.key)) versuch();
  });

  // Erst die Seite, dann das Spiel: So wartet kein Foto auf eine Bühne.
  const beobachte = () => karten.forEach((k) => mitte.observe(k));
  if (document.readyState === 'complete') beobachte();
  else addEventListener('load', beobachte, { once: true });
}

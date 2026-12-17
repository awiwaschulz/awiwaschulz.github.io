/* Portfolio 2026 — liten, beroendefri JS */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Mobilmeny */
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');
  if (toggle && nav) {
    const setOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      nav.classList.toggle('is-open', open);
    };
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setOpen(false); toggle.focus(); }
    });
  }

  /* Hero: mono-texterna "skrivs fram" med slumpade tecken (bara när introt körs).
     Skärmläsare får den riktiga texten; den animerade kopian är aria-hidden. */
  const root = document.documentElement;
  const intro = !reduce && !root.classList.contains('no-intro');
  const GLYPHS = '01/_<>*#';
  const scramble = (el, delay) => {
    const text = el.textContent.trim();
    if (!text || !el.getClientRects().length) return;
    const real = document.createElement('span');
    real.className = 'visually-hidden';
    real.textContent = text;
    const fake = document.createElement('span');
    fake.className = 'scramble';
    fake.setAttribute('aria-hidden', 'true');
    fake.textContent = text;
    el.replaceChildren(real, fake);
    fake.style.width = fake.getBoundingClientRect().width + 'px';   /* lås bredden */
    const chars = [...text];
    const fixed = (c) => c === ' ' || c === '—' || c === '·';
    const dur = 700;
    let start = 0, last = 0;
    const tick = (now) => {
      if (!start) start = now + delay;
      if (now < start) return requestAnimationFrame(tick);
      if (now - last > 45 || now - start >= dur) {
        last = now;
        const landed = Math.floor(((now - start) / dur) * chars.length);
        fake.textContent = chars.map((c, i) => (i < landed || fixed(c)) ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]).join('');
      }
      if (now - start < dur) requestAnimationFrame(tick);
      else { fake.textContent = text; fake.style.width = ''; }
    };
    requestAnimationFrame(tick);
    setTimeout(() => { start = -Infinity; fake.textContent = text; fake.style.width = ''; }, delay + dur + 600);   /* säkerhetsnät om rAF pausas (t.ex. bakgrundsflik) */
  };
  /* Startsidan/About: bara när introt körs. Case-sidorna: vid varje sidladdning. */
  const isCase = !!document.querySelector('.case-hero');
  const runScramble = () => {
    document.querySelectorAll('.intro .topbar__index').forEach((el) => scramble(el, 100));
    document.querySelectorAll('.intro .hero__kicker').forEach((el) => scramble(el, 350));
  };
  if (!reduce && isCase) {
    /* Kommer man via en sidövergång: vänta tills den är klar, annars starta direkt */
    let started = false;
    const go = () => { if (!started) { started = true; runScramble(); } };
    addEventListener('pagereveal', (e) => { if (e.viewTransition) e.viewTransition.finished.then(go, go); else go(); }, { once: true });
    setTimeout(go, 'onpagereveal' in window ? 700 : 0);   /* reserv om pagereveal redan har passerat */
  } else if (intro) {
    runScramble();
  }

  /* Live-klocka i toppbaren på startsidan (Stockholmstid, uppdateras varje minut) */
  const index = document.body.hasAttribute('data-clock') && document.querySelector('.topbar__index');
  if (index && 'Intl' in window) {
    const clock = document.createElement('span');
    clock.className = 'topbar__clock';
    const fmt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit' });
    const set = () => { clock.textContent = ' · Sthlm ' + fmt.format(new Date()); };
    set();
    index.append(clock);
    setTimeout(() => { set(); setInterval(set, 60000); }, 60000 - (Date.now() % 60000) + 50);
  }

  /* Archive: diagonal kaskad, --d = rad + kolumn utifrån det faktiska antalet kolumner */
  const archive = document.querySelector('.archive-grid');
  if (archive) {
    const cascade = () => {
      const cols = getComputedStyle(archive).gridTemplateColumns.split(' ').filter(Boolean).length || 1;
      [...archive.children].filter((el) => el.getClientRects().length).forEach((el, n) => {
        if (!el.classList.contains('is-visible')) el.style.setProperty('--d', Math.floor(n / cols) + (n % cols));
      });
    };
    cascade();
    addEventListener('resize', cascade, { passive: true });
  }

  /* Räkna upp siffror (data-count) med samma ease-out som resten av sajten */
  const countUp = (el) => {
    const to = parseFloat(el.dataset.count);
    if (reduce || isNaN(to)) return;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 800);
      el.textContent = Math.round(to * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  /* Reveals: tona in när element kommer in i bild. Varianter styrs i CSS via data-reveal="…" */
  const items = document.querySelectorAll('[data-reveal], [data-count]');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        if (entry.target.dataset.count) countUp(entry.target);
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach((el) => io.observe(el));
  }

  /* Karusell: pilar (dator), prickar (mobil/surfplatta) och positionsindikator */
  document.querySelectorAll('[data-carousel]').forEach((root) => {
    const track = root.querySelector('.carousel__track');
    const slides = [...track.children];
    const prev = root.querySelector('.carousel__btn--prev');
    const next = root.querySelector('.carousel__btn--next');
    const dots = [...root.parentElement.querySelectorAll('.carousel__dots button')];
    const bar = root.parentElement.querySelector('.carousel__progress span');
    const behavior = reduce ? 'auto' : 'smooth';
    const step = () => slides[1].offsetLeft - slides[0].offsetLeft;

    const current = () => Math.round(track.scrollLeft / step());
    const goTo = (i) => track.scrollTo({ left: i * step(), behavior });

    prev?.addEventListener('click', () => goTo(Math.max(0, current() - 1)));
    next?.addEventListener('click', () => goTo(Math.min(slides.length - 1, current() + 1)));
    dots.forEach((dot, i) => dot.addEventListener('click', () => goTo(i)));

    let raf = 0;
    const update = () => {
      raf = 0;
      const max = track.scrollWidth - track.clientWidth - 2;
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max;
      const i = track.scrollLeft >= max ? slides.length - 1 : current();
      dots.forEach((d, n) => d.setAttribute('aria-current', String(n === i)));
      if (bar) {
        /* Den synliga andelen är alltid ifylld; resten fylls i takt med scrollen */
        const range = track.scrollWidth - track.clientWidth;
        const seen = track.clientWidth / track.scrollWidth;
        const p = range > 0 ? Math.min(1, track.scrollLeft / range) : 1;
        bar.style.transform = `scaleX(${seen + (1 - seen) * p})`;
      }
    };
    track.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    addEventListener('resize', update, { passive: true });
    update();
  });

  /* Prototyp-loopar: spela i bild, pausa utanför, alltid pausbar (WCAG 2.2.2) */
  document.querySelectorAll('.media-loop').forEach((fig) => {
    const video = fig.querySelector('video');
    const btn = fig.querySelector('.media-loop__toggle');
    if (!video || !btn) return;
    if (!video.querySelector('source')) { fig.classList.add('is-static'); return; }   /* ingen video än: bara postern */

    let userPaused = reduce;   /* reduced motion: ingen autoplay */
    let inView = false;
    const sync = () => {
      const playing = inView && !userPaused;
      if (playing) video.play().catch(() => {}); else video.pause();
      btn.setAttribute('aria-pressed', String(userPaused));
      btn.setAttribute('aria-label', userPaused ? 'Play animation' : 'Pause animation');
    };
    btn.addEventListener('click', () => { userPaused = !userPaused; sync(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }, { threshold: 0.25 }).observe(video);
    } else { inView = true; }
    sync();
  });
})();

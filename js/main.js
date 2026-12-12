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

  /* Tona in + glid upp när element kommer in i bild */
  const items = document.querySelectorAll('[data-reveal]');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach((el) => io.observe(el));
  }

  /* Karusell: pilar (dator) och prickar (mobil/surfplatta) */
  document.querySelectorAll('[data-carousel]').forEach((root) => {
    const track = root.querySelector('.carousel__track');
    const slides = [...track.children];
    const prev = root.querySelector('.carousel__btn--prev');
    const next = root.querySelector('.carousel__btn--next');
    const dots = [...root.parentElement.querySelectorAll('.carousel__dots button')];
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
    };
    track.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    addEventListener('resize', update, { passive: true });
    update();
  });
})();

(() => {
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const range = (v, a, b) => clamp((v - a) / (b - a));
  const smooth = (t) => t * t * (3 - 2 * t);

  /* ---------- Parallax sky ---------- */
  const sky = $('sky');
  const layers = [];

  function rng(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const layerSpecs = [
    { speed: 0.06, seed: 11, n: 4, kind: 'cloud', size: [260, 420], opacity: [0.5, 0.9] },
    { speed: 0.14, seed: 23, n: 16, kind: 'dot', size: [3, 5], opacity: [0.25, 0.5] },
    { speed: 0.3, seed: 37, n: 10, kind: 'star', size: [9, 16], opacity: [0.35, 0.7] },
    { speed: 0.65, seed: 51, n: 6, kind: 'star', size: [18, 30], opacity: [0.3, 0.55] },
  ];

  layerSpecs.forEach((spec) => {
    const layer = document.createElement('div');
    layer.className = 'layer';
    const rand = rng(spec.seed);
    for (let i = 0; i < spec.n; i++) {
      const size = spec.size[0] + rand() * (spec.size[1] - spec.size[0]);
      const left = rand() * 100;
      const top = rand() * 100;
      const opacity = spec.opacity[0] + rand() * (spec.opacity[1] - spec.opacity[0]);
      const delay = -rand() * 5;
      const dark = rand() > 0.7;
      // Duplicate one viewport lower so the layer can wrap seamlessly.
      [0, 100].forEach((offset) => {
        const el = document.createElement('i');
        el.className = spec.kind === 'cloud' ? 'cloud' : spec.kind + (dark ? ' dark' : '');
        el.style.cssText =
          `left:${left}%;top:${top + offset}vh;width:${size}px;height:${spec.kind === 'cloud' ? size * 0.6 : size}px;` +
          `--o:${opacity};opacity:${opacity};animation-delay:${delay}s`;
        layer.appendChild(el);
      });
    }
    sky.appendChild(layer);
    layers.push({ el: layer, speed: spec.speed });
  });

  /* ---------- Scroll unfolding ---------- */
  const stage = $('stage');
  const pin = $('pin');
  const parchment = $('parchment');
  const win = $('window');
  const content = $('content');
  const ribbon = $('ribbon');
  const seal = $('seal');
  const sealL = seal.querySelector('.l');
  const sealR = seal.querySelector('.r');
  const intro = $('intro');
  const hint = $('hint');
  const rollerH = 38;

  let vh = innerHeight, openH = 600, overflow = 0, dist = 0, stageTop = 0;
  const animated = !reduceMotion;
  if (animated) root.classList.add('anim');

  /* Progress rail: top, details, photos */
  const rail = $('rail');
  const railDots = [...rail.querySelectorAll('button')];
  const gallerySection = document.querySelector('.gallery');
  let stops = [0, 1, 2];
  const pageTop = (el) => el.getBoundingClientRect().top + scrollY;

  function measureRail() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const details = Math.max(1, animated ? pageTop(stage) + vh * 1.25 : pageTop(stage));
    const photos = Math.max(details + 1, Math.min(maxScroll, pageTop(gallerySection) - innerHeight * 0.15));
    stops = [0, details, photos];
  }

  function renderRail(y) {
    const [, details, photos] = stops;
    const f = y <= details
      ? 0.5 * clamp(y / details)
      : 0.5 + 0.5 * clamp((y - details) / (photos - details));
    rail.style.setProperty('--p', f);
    railDots.forEach((d, i) => {
      d.classList.toggle('on', f >= i * 0.5 - 0.001);
      if (f >= i * 0.5 - 0.001 && (i === 2 || f < (i + 1) * 0.5 - 0.001)) d.setAttribute('aria-current', 'true');
      else d.removeAttribute('aria-current');
    });
  }

  railDots.forEach((d, i) => d.addEventListener('click', () => {
    scrollTo({ top: stops[i], behavior: reduceMotion ? 'auto' : 'smooth' });
  }));

  /* Floating button: visible once the card is open, until the photos come into view */
  const cta = $('cta');
  cta.addEventListener('click', () => {
    gallerySection.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  function renderCta(y) {
    cta.classList.toggle('show', y >= stops[1] && y < stops[2]);
  }

  function measure() {
    vh = pin.clientHeight || innerHeight;
    if (animated) {
      // Room under the opened scroll so the button never covers its bottom roller
      const ctaSpace = vh < 600 ? 48 : 56;
      root.style.setProperty('--cta-space', ctaSpace + 'px');
      openH = Math.max(320, Math.min(vh - rollerH * 2 - 32 - ctaSpace, 820));
      root.style.setProperty('--open-h', openH + 'px');
      overflow = Math.max(0, content.offsetHeight - openH);
      dist = vh * 1.3 + overflow + vh * 0.25;
      stage.style.height = vh + dist + 'px';
      stageTop = stage.getBoundingClientRect().top + scrollY;
    }
    measureRail();
  }

  function render() {
    const y = scrollY;
    const vpx = innerHeight;

    if (!reduceMotion) {
      layers.forEach(({ el, speed }) => {
        el.style.transform = `translate3d(0,${-((y * speed) % vpx)}px,0)`;
      });
    }
    renderRail(y);
    renderCta(y);
    if (!animated) return;

    const s = clamp(y - stageTop, 0, dist);

    const fade = 1 - smooth(range(s, 0.02 * vh, 0.2 * vh));
    intro.style.opacity = fade;
    hint.style.opacity = fade;

    // Ribbon loosens, then the seal cracks and falls away
    const ribbonOut = smooth(range(s, 0.02 * vh, 0.22 * vh));
    ribbon.style.opacity = 1 - ribbonOut;
    ribbon.style.transform = `scaleX(${1 - ribbonOut * 0.6})`;

    const crack = smooth(range(s, 0.06 * vh, 0.34 * vh));
    const fall = crack * crack;
    const sealOpacity = 1 - range(crack, 0.55, 1);
    sealL.style.transform = `translate(${-crack * 22}px,${fall * 220}px) rotate(${-fall * 55}deg)`;
    sealR.style.transform = `translate(${crack * 22}px,${fall * 260}px) rotate(${fall * 65}deg)`;
    sealL.style.opacity = sealR.style.opacity = sealOpacity;
    seal.style.visibility = sealOpacity <= 0 ? 'hidden' : 'visible';

    // The parchment rolls open from the centre
    const unroll = smooth(range(s, 0.3 * vh, 1.25 * vh));
    parchment.style.height = unroll * openH + 'px';
    content.style.opacity = range(unroll, 0.1, 0.55);

    // Then the text glides upward so every detail can be read
    const read = clamp(s - 1.25 * vh, 0, overflow);
    content.style.transform = `translate3d(0,${-read}px,0)`;
  }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; render(); });
  }

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { measure(); render(); });
  addEventListener('load', () => { measure(); render(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); render(); });
  measure();
  render();

  /* ---------- Polaroid collage ---------- */
  const photos = Array.isArray(window.PHOTOS) ? window.PHOTOS : [];
  const wall = $('polaroids');

  if (!photos.length) {
    wall.closest('section').hidden = true;
    return;
  }

  const tilts = [-4, 3, -2, 4, -3, 2, 3, -4];
  const frames = photos.map((src, i) => {
    const fig = document.createElement('figure');
    fig.className = 'polaroid' + (i % 3 === 0 ? ' taped' : '');
    fig.style.setProperty('--tilt', tilts[i % tilts.length] + 'deg');
    const img = new Image();
    img.src = src;
    img.alt = `Devin, photo ${i + 1}`;
    img.loading = 'lazy';
    img.decoding = 'async';
    fig.appendChild(img);
    wall.appendChild(fig);
    return fig;
  });

  if (animated && 'IntersectionObserver' in window) {
    wall.classList.add('reveal');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    frames.forEach((f) => io.observe(f));
  }
})();

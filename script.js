/* Gloria Bifani · motion graphics e simulatori
   GSAP + ScrollTrigger per le animazioni, Lenis per lo scorrimento morbido.
   Se le librerie non arrivano o chi visita preferisce meno movimento,
   la pagina resta completa e ferma. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const G = window.gsap, ST = window.ScrollTrigger;
  const hasGsap = !!(G && ST);
  // Le animazioni restano attive anche con "riduci movimento": in quel caso
  // niente scorrimento morbido e apertura più rapida.
  const motion = hasGsap;
  if (!hasGsap) root.classList.remove('js');
  root.classList.add(motion ? 'motion' : 'static');
  if (hasGsap) G.registerPlugin(ST);

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeOut = t => 1 - Math.pow(1 - t, 4);
  const thousands = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const eur = n => thousands(n) + ' €';
  const pct = n => n.toFixed(2).replace('.', ',') + '%';
  const years = n => n + (n === 1 ? ' anno' : ' anni');
  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();

  /* =========================================================
     Strumenti: lettere, parole, contatore a rulli
     ========================================================= */
  function splitChars(el) {
    const out = [];
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        [...n.textContent].forEach(c => {
          const s = document.createElement('span');
          if (c === ' ') { s.className = 'sp'; s.textContent = ' '; }
          else { s.className = 'ch'; s.textContent = c; out.push(s); }
          f.appendChild(s);
        });
        n.replaceWith(f);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(el);
    return out;
  }
  function splitWords(el, cls) {
    const out = [];
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { f.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span');
          if (cls === 'mask') {
            w.className = 'wd';
            const inner = document.createElement('span');
            inner.textContent = part;
            w.appendChild(inner);
            out.push(inner);
          } else { w.className = cls; w.textContent = part; out.push(w); }
          f.appendChild(w);
        });
        n.replaceWith(f);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(el);
    return out;
  }
  // contatore a rulli: ogni cifra è una colonna 0-9 che scorre, gli zeri davanti restano tenui
  function makeOdo(el) {
    const digits = +el.dataset.digits || 3;
    el.textContent = '';
    const cols = [], seps = [];
    for (let p = digits - 1; p >= 0; p--) {
      const dg = document.createElement('span'); dg.className = 'dg';
      const inner = document.createElement('span');
      for (let k = 0; k <= 10; k++) { const b = document.createElement('b'); b.textContent = k % 10; inner.appendChild(b); }
      dg.appendChild(inner); el.appendChild(dg); cols.push({ dg, inner, p });
      if (p > 0 && p % 3 === 0) { const s = document.createElement('span'); s.className = 'sep'; s.textContent = '.'; el.appendChild(s); seps.push({ s, p }); }
    }
    const set = v => {
      v = Math.max(0, v);
      cols.forEach(c => {
        const p10 = Math.pow(10, c.p);
        let pos;
        if (c.p === 0) pos = v % 10;
        else {
          const base = Math.floor(v / p10) % 10, r = (v % p10) / p10;
          pos = base + (r > .9 ? (r - .9) * 10 : 0);
        }
        c.inner.style.transform = `translateY(${-pos}em)`;
        c.dg.classList.toggle('lz', c.p > 0 && v < p10);
      });
      seps.forEach(s => s.s.classList.toggle('lz', v < Math.pow(10, s.p)));
    };
    set(0);
    return set;
  }

  /* ---------- preparazione del testo ---------- */
  const heroChars = splitChars($('.kinetic .l1'));
  const introChars = $$('.intro-name > span').flatMap(splitChars);
  const dropChars = splitChars($('.drop [data-chars]'));
  const markChars = $$('.wordmark > span').flatMap(splitChars);
  const wordGroups = $$('[data-words]').map(h => ({ el: h, words: splitWords(h, 'mask') }));
  const quote = $('#quote');
  const quoteWords = splitWords(quote, 'w');
  const introOdo = makeOdo($('#introOdo'));
  const timeOdo = makeOdo($('#tVal'));

  /* =========================================================
     Scorrimento morbido
     ========================================================= */
  let lenis = null;
  if (motion && !reduce && window.Lenis) {
    lenis = new Lenis({ lerp: .1, smoothWheel: true });
    lenis.on('scroll', ST.update);
    G.ticker.add(t => lenis.raf(t * 1000));
    G.ticker.lagSmoothing(0);
  }
  const scrollToEl = (el, done) => {
    if (lenis) lenis.scrollTo(el, { offset: -70, duration: 1.6, onComplete: done });
    else { el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); if (done) setTimeout(done, reduce ? 0 : 700); }
  };
  $$('a[href^="#"]:not(.skip)').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const t = id.length > 1 && document.querySelector(id);
    if (!t || !lenis) return;
    e.preventDefault();
    scrollToEl(t);
    history.replaceState(null, '', id);
  }));

  /* =========================================================
     Effetti legati allo scorrimento, validi anche senza GSAP
     ========================================================= */
  const header = $('.site-header');
  const hero = $('.hero');
  const contact = $('#contatti');
  const mbar = $('#mbar');
  const scenes = $$('.scene');
  const darkScenes = scenes.filter(s => s.dataset.theme !== 'light').concat($('.site-footer'));
  const hudScene = $('#hud-scene'), hudTc = $('#hud-tc'), hudProg = $('#hud-prog');
  let currentScene = '';
  let lastY = 0;

  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  function scramble(el, text) {
    if (!motion) { el.textContent = text; return; }
    let f = 0;
    const total = 16;
    cancelAnimationFrame(el._raf);
    const step = () => {
      f++;
      el.textContent = [...text].map((c, i) => {
        if (c === ' ' || c === '—') return c;
        return i < (f / total) * text.length ? c : glyphs[(Math.random() * glyphs.length) | 0];
      }).join('');
      if (f < total) el._raf = requestAnimationFrame(step); else el.textContent = text;
    };
    step();
  }

  let ticking = false;
  function onScroll() {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    const max = Math.max(1, document.documentElement.scrollHeight - vh);
    header.classList.toggle('scrolled', y > 10);
    if (motion) header.classList.toggle('hide', y > lastY + 2 && y > 700);
    if (y < lastY - 2) header.classList.remove('hide');
    lastY = y;

    // testata chiara sopra le scene scure
    const dark = darkScenes.some(s => { const r = s.getBoundingClientRect(); return r.top <= 39 && r.bottom >= 39; });
    header.classList.toggle('dark', dark);

    // cornice: scena corrente, timecode e avanzamento
    const mid = vh * .5;
    const sc = scenes.find(s => { const r = s.getBoundingClientRect(); return r.top <= mid && r.bottom >= mid; });
    if (sc && sc.dataset.scene !== currentScene) { currentScene = sc.dataset.scene; scramble(hudScene, currentScene); }
    const p = y / max;
    const secs = p * 154;
    const pad = n => String(Math.floor(n)).padStart(2, '0');
    hudTc.textContent = `00:${pad(secs / 60)}:${pad(secs % 60)}:${pad((secs % 1) * 24)}`;
    hudProg.style.transform = `scaleX(${p.toFixed(4)})`;

    // la frase si accende parola per parola
    const qr = quote.getBoundingClientRect();
    const qp = motion ? clamp((vh * .85 - qr.top) / (qr.height + vh * .35)) : 1;
    const n = Math.round(qp * quoteWords.length);
    quoteWords.forEach((w, i) => w.classList.toggle('on', i < n));

    // barra "prenota" su telefono
    if (mbar) mbar.classList.toggle('show', hero.getBoundingClientRect().bottom < 0 && contact.getBoundingClientRect().top > vh * .9);
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* =========================================================
     Parola che ruota nel titolo
     ========================================================= */
  const rot = $('#rot');
  const rotWords = ['ai tuoi progetti.', 'alla tua casa.', 'ai tuoi risparmi.', 'al tuo futuro.', 'alla tua impresa.'];
  let rotI = 0;
  function fitRot() { const w = $('.rw:last-child', rot); rot.style.width = w.offsetWidth + 'px'; }
  function nextWord() {
    const cur = $('.rw:last-child', rot);
    rotI = (rotI + 1) % rotWords.length;
    const nw = document.createElement('span');
    nw.className = 'rw';
    nw.textContent = rotWords[rotI];
    if (rotI % 2) nw.style.color = 'var(--sea)';
    rot.appendChild(nw);
    G.to(rot, { width: nw.offsetWidth, duration: .9, ease: 'expo.inOut' });
    G.to(cur, { yPercent: -115, y: 0, rotationX: 50, opacity: 0, filter: 'blur(8px)', duration: .9, ease: 'expo.inOut', onComplete: () => cur.remove() });
    G.fromTo(nw, { yPercent: 115, y: 0, rotationX: -50, filter: 'blur(8px)' }, { yPercent: 0, rotationX: 0, filter: 'blur(0px)', duration: .9, ease: 'expo.inOut' });
  }

  /* =========================================================
     Campo di punti del hero: un'onda che parte dal sole
     ========================================================= */
  const dots = { amp: motion ? 0 : 1, on: true, mx: -999, my: -999 };
  const cv = $('#dots');
  const ctx = cv.getContext('2d');
  let cw = 0, chh = 0, ox = 0, oy = 0;
  function sizeDots() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    cw = cv.clientWidth; chh = cv.clientHeight;
    cv.width = cw * dpr; cv.height = chh * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const v = $('.visual').getBoundingClientRect(), h = hero.getBoundingClientRect();
    ox = v.left - h.left + v.width * (342 / 560);
    oy = v.top - h.top + v.width * (350 / 560);
  }
  function drawDots(t) {
    ctx.clearRect(0, 0, cw, chh);
    ctx.fillStyle = '#0F2536';
    const gap = cw < 600 ? 20 : 26, time = t / 1000, reach = Math.max(cw, chh);
    for (let y = gap / 2; y < chh; y += gap) {
      for (let x = gap / 2; x < cw; x += gap) {
        const d = Math.hypot(x - ox, y - oy);
        const fall = Math.max(0, 1 - d / reach);
        const wave = .5 + .5 * Math.sin(d / 34 - time * 2.4);
        let r = .8 + wave * 2.6 * fall * dots.amp;
        const md = Math.hypot(x - dots.mx, y - dots.my);
        if (md < 150) r += (1 - md / 150) * 3.2;
        ctx.globalAlpha = .1 + .34 * wave * fall * dots.amp + (md < 150 ? .3 * (1 - md / 150) : 0);
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  sizeDots();
  addEventListener('resize', sizeDots);
  if (motion) {
    G.ticker.add(() => { if (dots.on) drawDots(performance.now()); });
    hero.addEventListener('pointermove', e => { const r = hero.getBoundingClientRect(); dots.mx = e.clientX - r.left; dots.my = e.clientY - r.top; });
    hero.addEventListener('pointerleave', () => { dots.mx = dots.my = -999; });
  } else drawDots(1400);

  /* =========================================================
     Forma che cambia (chi sono) e anello di testo (glossario)
     ========================================================= */
  const morphEl = $('#morph');
  const shape = { star: 0, flower: 0, blob: .08, ph: 0, rot: 0 };
  function drawMorph() {
    const R = 104, N = 160;
    let d = '';
    for (let k = 0; k <= N; k++) {
      const a = k / N * Math.PI * 2;
      const spike = Math.pow((Math.cos(8 * (a + shape.rot)) + 1) / 2, 3) * 2 - .35;
      const r = R * (1 + shape.star * spike + shape.flower * Math.cos(5 * (a - shape.rot) + shape.ph) +
        shape.blob * (Math.sin(3 * a + shape.ph) + .6 * Math.cos(2 * a - shape.ph * 1.3)));
      d += (k ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1);
    }
    morphEl.setAttribute('d', d + 'Z');
  }
  const orbit = $('.morph .orbit');
  const NS = 'http://www.w3.org/2000/svg';
  [150, 128].forEach((r, i) => {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', r); c.setAttribute('class', 'ringd');
    c.dataset.spin = i ? -1 : 1;
    orbit.appendChild(c);
  });
  const orbitDots = [];
  for (let i = 0; i < 12; i++) {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', i % 3 ? 3 : 6);
    orbit.appendChild(c);
    orbitDots.push(c);
  }
  function drawOrbit(t) {
    orbitDots.forEach((c, i) => {
      const a = i / orbitDots.length * Math.PI * 2 + t * .35;
      const rr = 150 + Math.sin(t * 1.4 + i) * 6;
      c.setAttribute('cx', (Math.cos(a) * rr).toFixed(1));
      c.setAttribute('cy', (Math.sin(a) * rr).toFixed(1));
    });
  }
  drawMorph(); drawOrbit(0);

  const ring = $('.ring');
  const ringText = 'Le parole, spiegate semplici · TAEG · Spread · Euribor · PAC · ETF · ';
  [...ringText].forEach((c, i, arr) => {
    const s = document.createElement('span');
    s.textContent = c;
    s.style.transform = `rotate(${i / arr.length * 360}deg)`;
    ring.appendChild(s);
  });

  /* =========================================================
     Tessere che ruotano (contatti)
     ========================================================= */
  const tru = $('#truchet');
  let tiles = [];
  function buildTruchet() {
    const S = innerWidth < 600 ? 52 : 72;
    const w = contact.offsetWidth, h = contact.offsetHeight;
    const cols = Math.ceil(w / S), rows = Math.ceil(h / S);
    tru.setAttribute('viewBox', `0 0 ${w} ${h}`);
    tru.textContent = '';
    tiles = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('transform', `translate(${c * S} ${r * S})`);
      const inner = document.createElementNS(NS, 'g');
      const p = document.createElementNS(NS, 'path');
      const hS = S / 2;
      p.setAttribute('d', `M${hS} 0A${hS} ${hS} 0 0 1 0 ${hS}M${S} ${hS}A${hS} ${hS} 0 0 0 ${hS} ${S}`);
      inner.appendChild(p); g.appendChild(inner); tru.appendChild(g);
      const rotDeg = Math.random() < .5 ? 0 : 90;
      if (hasGsap) G.set(inner, { rotation: rotDeg, svgOrigin: `${hS} ${hS}` });
      else inner.setAttribute('transform', `rotate(${rotDeg} ${hS} ${hS})`);
      tiles.push({ inner, p, c, r });
    }
  }
  buildTruchet();
  function sweep() {
    if (!tiles.length) return;
    const o = tiles[(Math.random() * tiles.length) | 0];
    tiles.forEach(t => {
      const d = Math.hypot(t.c - o.c, t.r - o.r);
      if (Math.random() < .55 || d < 3) {
        const delay = d * .045;
        G.to(t.inner, { rotation: '+=90', duration: .9, ease: 'expo.inOut', delay });
        G.fromTo(t.p, { stroke: 'rgba(240,180,143,.8)' }, { stroke: 'rgba(255,255,255,.07)', duration: 1.4, ease: 'power2.out', delay: delay + .1 });
      }
    });
  }

  /* =========================================================
     Il tempo: grafico guidato dallo scorrimento
     ========================================================= */
  const TP = 250, Ti = .04 / 12;
  const fvM = m => TP * (Math.pow(1 + Ti, m) - 1) / Ti;
  const tMax = fvM(360) * 1.06;
  const TX = yr => 40 + yr / 30 * 740, TY = v => 380 - v / tMax * 350;
  const tLine = $('#tLine'), tArea = $('#tArea'), tPaid = $('#tPaidLine'), tDot = $('#tDot'), tRing = $('#tDotRing'), tTip = $('#tTip'), tTipTxt = $('#tTipTxt');
  const tYear = $('#tYear'), tPaidTxt = $('#tPaid');
  $('#tVal').setAttribute('role', 'img');
  $('#tVal').setAttribute('aria-label', eur(Math.round(fvM(360) / 100) * 100) + ' dopo 30 anni');
  $('#tTip rect').setAttribute('x', -105); $('#tTip rect').setAttribute('width', 210);
  function drawTime(p) {
    const yr = Math.max(.001, p * 30), steps = Math.max(2, Math.round(p * 120));
    let d = '';
    for (let k = 0; k <= steps; k++) { const y = yr * k / steps; d += (k ? 'L' : 'M') + TX(y).toFixed(1) + ' ' + TY(fvM(y * 12)).toFixed(1); }
    const ex = TX(yr), val = fvM(yr * 12), ey = TY(val), paid = TP * yr * 12;
    tLine.setAttribute('d', d);
    tArea.setAttribute('d', d + `L${ex.toFixed(1)} 380L40 380Z`);
    tPaid.setAttribute('d', `M40 380L${ex.toFixed(1)} ${TY(paid).toFixed(1)}`);
    tDot.setAttribute('cx', ex); tDot.setAttribute('cy', ey);
    tRing.setAttribute('cx', ex); tRing.setAttribute('cy', ey);
    tTip.setAttribute('transform', `translate(${clamp(ex, 145, 695).toFixed(1)} ${ey.toFixed(1)})`);
    tTip.style.opacity = p > .04 ? 1 : 0;
    tTipTxt.textContent = '+' + eur(Math.max(0, val - paid)) + ' di crescita';
    tYear.textContent = Math.floor(yr + .0001);
    tPaidTxt.textContent = eur(paid);
    timeOdo(p >= .999 ? Math.round(fvM(360) / 100) * 100 : val);
  }
  drawTime(motion ? 0 : 1);

  /* =========================================================
     Movimento (solo con GSAP e se chi visita lo accetta)
     ========================================================= */
  const intro = $('#intro');
  if (!motion) {
    if (intro) intro.remove();
    $('#planPct').textContent = '68%';
    quoteWords.forEach(w => w.classList.add('on'));
    fontsReady.then(fitRot);
  } else {
    /* ---------- apertura ---------- */
    let first = true;
    try { first = !sessionStorage.getItem('gb-intro'); sessionStorage.setItem('gb-intro', '1'); } catch (e) {}
    if (lenis) lenis.stop();
    const heroTL = G.timeline({ paused: true });
    const introTL = G.timeline({ delay: .15, onComplete: () => { intro.remove(); if (lenis) lenis.start(); } });
    const cnt = { v: 0 };
    introTL
      .fromTo(introChars, { yPercent: 115, rotation: 8 }, { yPercent: 0, rotation: 0, duration: 1.1, ease: 'expo.out', stagger: .035 }, 0)
      .to(cnt, { v: 100, duration: 1.5, ease: 'power3.inOut', onUpdate: () => { introOdo(cnt.v); G.set('#introBar', { scaleX: cnt.v / 100 }); } }, 0)
      .to(introChars, { yPercent: -115, duration: .7, ease: 'expo.in', stagger: .015 }, 1.55)
      .to(intro, { yPercent: -100, duration: 1, ease: 'expo.inOut' }, 1.75)
      .add(() => heroTL.play(), 2.05);
    if (!first || reduce) introTL.timeScale(2.6);

    /* ---------- hero ---------- */
    G.set('#revealC', { attr: { r: 0 } });
    G.set('#archLine', { strokeDasharray: 1, strokeDashoffset: 1 });
    G.set(['#sun', '#sunGlow'], { attr: { cy: 480 } });
    const spark = $('#sparkPath'), sparkLen = spark.getTotalLength();
    G.set(spark, { strokeDasharray: sparkLen, strokeDashoffset: sparkLen });
    G.set('#sparkDot', { scale: 0, transformOrigin: '50% 50%' });
    G.set('#planBar', { scaleX: 0 });
    $('#planPct').textContent = '0%';
    const plan = { v: 0 };
    const visTL = G.timeline({ paused: true });
    let introDone = false, visIn = false;
    const tryVis = () => { if (introDone && visIn && visTL.progress() === 0 && !visTL.isActive()) visTL.play(); };
    ST.create({ trigger: '.visual', start: 'top 92%', once: true, onEnter: () => { visIn = true; tryVis(); } });
    heroTL
      .fromTo('.hero .tag', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .9, ease: 'expo.out' }, 0)
      .fromTo(heroChars, { yPercent: 110, y: 0, rotation: 8, opacity: 0 }, { yPercent: 0, rotation: 0, opacity: 1, duration: 1.2, ease: 'expo.out', stagger: .04 }, .05)
      .fromTo('.rot .rw', { yPercent: 115, y: 0, rotationX: -50 }, { yPercent: 0, rotationX: 0, duration: 1.1, ease: 'expo.out' }, .4)
      .fromTo('.hero-copy > [data-in]:not(.tag)', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: .09 }, .55)
      .to(dots, { amp: 1, duration: 2.4, ease: 'power2.out' }, .3)
      .add(() => { introDone = true; tryVis(); }, .1)
      .add(() => setInterval(() => { if (!document.hidden) nextWord(); }, 2600), 2.2);
    visTL
      .to('#revealC', { attr: { r: 720 }, duration: 1.8, ease: 'expo.inOut' }, 0)
      .to('#archLine', { strokeDashoffset: 0, duration: 2, ease: 'power3.inOut' }, .1)
      .to(['#sun', '#sunGlow'], { attr: { cy: 330 }, duration: 2, ease: 'expo.out', stagger: .08 }, .5)
      .from('#conero', { y: 70, duration: 1.6, ease: 'expo.out' }, .4)
      .from('#boat', { x: -80, opacity: 0, duration: 1.6, ease: 'expo.out' }, .9)
      .fromTo('.f-meet', { opacity: 0, rotationY: -85, x: 60, transformPerspective: 900 }, { opacity: 1, rotationY: 0, x: 0, duration: 1.3, ease: 'back.out(1.5)' }, .95)
      .fromTo('.f-plan', { opacity: 0, rotationX: 75, y: 60, transformPerspective: 900 }, { opacity: 1, rotationX: 0, y: 0, duration: 1.3, ease: 'back.out(1.5)' }, 1.1)
      .to(plan, { v: 68, duration: 1.6, ease: 'expo.out', onUpdate: () => { $('#planPct').textContent = Math.round(plan.v) + '%'; } }, 1.5)
      .to('#planBar', { scaleX: 1, duration: 1.6, ease: 'expo.out' }, 1.5)
      .to(spark, { strokeDashoffset: 0, duration: 1.4, ease: 'power3.inOut' }, 1.45)
      .to('#sparkDot', { scale: 1, duration: .6, ease: 'back.out(3)' }, 2.65)
      .add(heroLoops, 2.1);

    function heroLoops() {
      $$('.wave').forEach((w, i) => G.fromTo(w, { x: -50 }, { x: 0, duration: 2.6 + i * 1.1, ease: 'none', repeat: -1 }));
      G.to('.refl line', { scaleX: .55, transformOrigin: '50% 50%', duration: 1.3, ease: 'sine.inOut', yoyo: true, repeat: -1, stagger: { each: .16 } });
      G.to('#boat', { y: -5, rotation: 4, transformOrigin: '50% 100%', duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      G.to('#boat', { x: 26, duration: 9, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      G.to('#sunGlow', { attr: { r: 136 }, opacity: .5, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      G.fromTo('#ping', { attr: { r: 76 }, opacity: .8 }, { attr: { r: 190 }, opacity: 0, duration: 2.6, ease: 'expo.out', repeat: -1, repeatDelay: .4 });
      G.to('.f-plan', { y: -12, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      G.to('.f-meet', { y: 14, rotation: 1.5, duration: 3.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      G.to('#sparkDot', { scale: 1.5, duration: .7, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: '50% 50%' });
    }

    // uscita del hero mentre scorri
    G.to('.hero .visual', { yPercent: -12, rotation: -4, scale: .9, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    G.to('.hero-copy', { y: -90, opacity: .15, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    ST.create({ trigger: hero, start: 'top bottom', end: 'bottom top', onToggle: s => { dots.on = s.isActive; } });

    /* ---------- fondi colorati che si aprono a pieno schermo ---------- */
    scenes.filter(s => s.dataset.theme !== 'light').forEach(s => {
      G.fromTo(s, { '--ci': '7%', '--cx': '5%', '--cr': '56px' }, { '--ci': '0%', '--cx': '0%', '--cr': '0px', ease: 'none',
        scrollTrigger: { trigger: s, start: 'top bottom', end: 'top 20%', scrub: true } });
    });

    /* ---------- titoli: parole che salgono da una maschera ---------- */
    wordGroups.forEach(g => {
      G.fromTo(g.words, { yPercent: 110, y: 0, rotation: 6 }, { yPercent: 0, rotation: 0, duration: 1.2, ease: 'expo.out', stagger: .07,
        scrollTrigger: { trigger: g.el, start: 'top 88%' } });
    });
    $$('[data-in]').filter(el => !hero.contains(el)).forEach(el => {
      G.fromTo(el, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%' } });
    });

    /* ---------- 02 parole in movimento: velocità e inclinazione seguono lo scorrimento ---------- */
    const rows = $$('.mrow').map((row, i) => ({ row, track: $('.mtrack', row), x: 0, w: 0, dir: i % 2 ? 1 : -1, speed: [1.3, .9, 1.7][i] || 1, skew: 0 }));
    let marqueeOn = false;
    function buildMarquee() {
      rows.forEach(r => {
        const unit = r.track.firstElementChild;
        $$(':scope > span:not(:first-child)', r.track).forEach(n => n.remove());
        r.w = unit.offsetWidth;
        let guard = 0;
        while (r.track.scrollWidth < innerWidth * 2 + r.w && guard++ < 12) {
          const c = unit.cloneNode(true); c.setAttribute('aria-hidden', 'true'); r.track.appendChild(c);
        }
        r.x = r.dir > 0 ? -r.w : 0;
      });
      G.killTweensOf('.star');
      G.to('.star', { rotation: 360, transformOrigin: '50% 50%', duration: 5, ease: 'none', repeat: -1 });
    }
    ST.create({ trigger: '.marquee', start: 'top bottom', end: 'bottom top', onToggle: s => { marqueeOn = s.isActive; } });
    G.ticker.add(() => {
      if (!marqueeOn) return;
      const v = lenis ? lenis.velocity : 0;
      const boost = 1 + Math.min(Math.abs(v), 60) * .16;
      const sign = v < -.5 ? -1 : 1;
      rows.forEach(r => {
        r.x += r.dir * r.speed * boost * sign;
        if (r.x <= -r.w) r.x += r.w;
        if (r.x > 0) r.x -= r.w;
        r.skew += (clamp(-v * .35, -14, 14) - r.skew) * .12;
        r.track.style.transform = `translate3d(${r.x.toFixed(1)}px,0,0) skewX(${r.skew.toFixed(2)}deg)`;
      });
    });
    G.fromTo('.mrow.r1', { xPercent: 8 }, { xPercent: -8, ease: 'none', scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: true } });
    G.fromTo('.mrow.r3', { xPercent: -8 }, { xPercent: 8, ease: 'none', scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: true } });

    /* ---------- 03 schede che arrivano in 3D e si inclinano sotto il mouse ---------- */
    G.fromTo('.moment', { opacity: 0, y: 160, rotationX: -55, z: -240 }, { opacity: 1, y: 0, rotationX: 0, z: 0, duration: 1.4, ease: 'expo.out', stagger: .12,
      scrollTrigger: { trigger: '.moments', start: 'top 88%' } });
    if (fine) $$('.moment').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', px * 100 + '%'); card.style.setProperty('--my', py * 100 + '%');
        G.to(card, { rotationX: (py - .5) * -12, rotationY: (px - .5) * 14, y: -8, duration: .6, ease: 'power3.out' });
      });
      card.addEventListener('pointerleave', () => G.to(card, { rotationX: 0, rotationY: 0, y: 0, duration: 1, ease: 'elastic.out(1,.5)' }));
    });

    /* ---------- 04 metodo: binario orizzontale e pallina che rimbalza ---------- */
    const track = $('.steps-track'), panels = $$('.panel');
    const ball = $('#ball'), ballShadow = $('#ballShadow'), trails = $$('.trail');
    const hist = [];
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    function drawBall(p) {
      const W = innerWidth, groundY = track.offsetTop - 15;
      const x = W * (.1 + .78 * p);
      const hops = 5, ph = Math.min(p * hops, hops - .0001), f = ph % 1, k = Math.floor(ph);
      const hgt = Math.min(220, innerHeight * .22) * (1 - k * .08);
      const y = groundY - 4 * hgt * f * (1 - f);
      const contact = f < .07 || f > .93;
      const sx = contact ? 1.28 : 1.1 - Math.abs(.5 - f) * .2, sy = contact ? .74 : 1 + Math.abs(.5 - f) * .25;
      ball.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${sx.toFixed(2)},${sy.toFixed(2)})`;
      const lift = clamp((groundY - y) / hgt);
      ballShadow.style.transform = `translate(${x.toFixed(1)}px,${(groundY + 15).toFixed(1)}px) scale(${(1 - lift * .6).toFixed(2)})`;
      ballShadow.style.opacity = (.8 - lift * .5).toFixed(2);
      hist.unshift([x, y]); hist.length = Math.min(hist.length, 24);
      trails.forEach((t, i) => {
        const h = hist[Math.min(hist.length - 1, (i + 1) * 4)];
        t.style.transform = `translate(${h[0].toFixed(1)}px,${h[1].toFixed(1)}px) scale(${(1 - (i + 1) * .15).toFixed(2)})`;
        t.style.opacity = (.32 - i * .06).toFixed(2);
      });
      panels.forEach(pn => pn.classList.toggle('lit', pn.getBoundingClientRect().left < x + 30));
    }
    G.to(track, { x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.steps-scene', start: 'top top', end: () => '+=' + (dist() + innerHeight * .5), pin: true, scrub: .6, invalidateOnRefresh: true,
        onUpdate: s => drawBall(s.progress), onRefresh: s => drawBall(s.progress) } });
    drawBall(0);

    /* ---------- 05 il tempo: 30 anni in uno scorrimento ---------- */
    const tp = { p: 0 };
    G.to(tp, { p: 1, ease: 'none', onUpdate: () => drawTime(tp.p),
      scrollTrigger: { trigger: '.time', start: 'top top', end: '+=200%', pin: true, scrub: .8 } });
    G.fromTo('#tDotRing', { attr: { r: 9 }, opacity: .9 }, { attr: { r: 34 }, opacity: 0, duration: 1.6, ease: 'expo.out', repeat: -1 });
    G.fromTo('.tchart', { opacity: 0, x: 80 }, { opacity: 1, x: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.time', start: 'top 60%' } });

    /* ---------- 06 il simulatore si raddrizza come una dashboard in 3D ---------- */
    G.fromTo('.sim', { rotationX: 32, scale: .84, y: 120 }, { rotationX: 0, scale: 1, y: 0, ease: 'none',
      scrollTrigger: { trigger: '.sim', start: 'top 100%', end: 'top 30%', scrub: true } });

    /* ---------- 07 forma che respira e cambia ---------- */
    let morphOn = false;
    ST.create({ trigger: '.about', start: 'top bottom', end: 'bottom top', onToggle: s => { morphOn = s.isActive; } });
    G.timeline({ repeat: -1, defaults: { duration: 1.3, ease: 'expo.inOut' } })
      .to(shape, { star: .32, blob: 0 }, '+=.5')
      .to(shape, { star: 0, flower: .16 }, '+=.7')
      .to(shape, { flower: 0, blob: .12 }, '+=.7')
      .to(shape, { blob: 0 }, '+=.7')
      .to(shape, { blob: .08 }, '+=.5');
    G.to(shape, { rot: Math.PI * 2, duration: 24, ease: 'none', repeat: -1 });
    G.to(shape, { ph: Math.PI * 2, duration: 6, ease: 'none', repeat: -1 });
    $$('.orbit .ringd').forEach(c => G.to(c, { rotation: 360 * c.dataset.spin, svgOrigin: '0 0', duration: 30, ease: 'none', repeat: -1 }));
    G.ticker.add(() => { if (morphOn) { drawMorph(); drawOrbit(performance.now() / 1000); } });
    G.fromTo('.morph-wrap', { scale: .6, rotation: -40, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.about', start: 'top 70%' } });

    /* ---------- 08 anello di testo che gira, più veloce se scorri ---------- */
    const ringTw = G.to(ring, { rotation: 360, duration: 22, ease: 'none', repeat: -1 });
    G.to('.ring-dot', { scale: 1.25, duration: 1.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    if (lenis) lenis.on('scroll', ({ velocity }) => { ringTw.timeScale(1 + Math.min(Math.abs(velocity), 50) * .25); });
    G.fromTo('.q', { opacity: 0, x: -50 }, { opacity: 1, x: 0, duration: 1, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.faq', start: 'top 88%' } });
    G.fromTo('.gloss', { opacity: 0, y: 100, rotation: 4 }, { opacity: 1, y: 0, rotation: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.gloss', start: 'top 90%' } });

    /* ---------- 09 contatti: lettere che cadono e rimbalzano, tessere che ruotano ---------- */
    G.fromTo(dropChars, { y: -260, opacity: 0, rotation: () => G.utils.random(-35, 35) }, { y: 0, opacity: 1, rotation: 0, duration: 1.4, ease: 'bounce.out', stagger: .06,
      scrollTrigger: { trigger: '.drop', start: 'top 85%' } });
    G.fromTo(dropChars, { scaleY: 1.35, scaleX: .8 }, { scaleY: 1, scaleX: 1, duration: 1.6, ease: 'elastic.out(1,.35)', stagger: .06,
      scrollTrigger: { trigger: '.drop', start: 'top 85%' } });
    G.fromTo('.form', { y: 120, rotation: -3, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.form', start: 'top 92%' } });
    let sweepTimer = null;
    ST.create({ trigger: contact, start: 'top 80%', end: 'bottom top',
      onToggle: s => { clearInterval(sweepTimer); if (s.isActive) { sweep(); sweepTimer = setInterval(sweep, 2800); } } });

    /* ---------- piè di pagina: il nome sale lettera per lettera ---------- */
    G.fromTo(markChars, { yPercent: 105, y: 0 }, { yPercent: 0, ease: 'none', stagger: .05,
      scrollTrigger: { trigger: '.site-footer', start: 'top 95%', end: 'bottom bottom', scrub: .6 } });

    /* ---------- cursore e pulsanti "magnetici" ---------- */
    if (fine) {
      const cur = $('.cursor');
      const qx = G.quickTo(cur, 'x', { duration: .35, ease: 'power3' }), qy = G.quickTo(cur, 'y', { duration: .35, ease: 'power3' });
      addEventListener('pointermove', e => { qx(e.clientX); qy(e.clientY); });
      document.addEventListener('pointerover', e => cur.classList.toggle('big', !!e.target.closest('a,button,label,input,textarea')));
      $$('.btn-primary, .btn-ghost').forEach(b => {
        b.addEventListener('pointermove', e => {
          const r = b.getBoundingClientRect();
          G.to(b, { x: (e.clientX - r.left - r.width / 2) * .25, y: (e.clientY - r.top - r.height / 2) * .4, duration: .5, ease: 'power3.out' });
        });
        b.addEventListener('pointerleave', () => G.to(b, { x: 0, y: 0, duration: .9, ease: 'elastic.out(1,.4)' }));
      });
    }

    fontsReady.then(() => { fitRot(); buildMarquee(); sizeDots(); ST.refresh(); });
    addEventListener('load', () => ST.refresh());
    let rz;
    addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { fitRot(); buildMarquee(); buildTruchet(); }, 200); });
  }

  /* =========================================================
     Simulatori
     ========================================================= */
  const running = new WeakMap();
  function tween(key, from, to, dur, draw) {
    if (!motion || from === to) { draw(to); return; }
    cancelAnimationFrame(running.get(key));
    const t0 = performance.now();
    const step = now => {
      const t = clamp((now - t0) / dur);
      draw(from + (to - from) * easeOut(t));
      if (t < 1) running.set(key, requestAnimationFrame(step));
    };
    running.set(key, requestAnimationFrame(step));
  }
  function setNumber(el, value, fmt, dur = 560) {
    const from = parseFloat(el.dataset.v ?? value);
    el.dataset.v = value;
    tween(el, from, value, dur, v => { el.textContent = fmt(v); });
  }
  const bump = el => { if (motion && el) G.fromTo(el, { scale: 1.07 }, { scale: 1, duration: .7, ease: 'elastic.out(1,.5)', overwrite: true }); };

  function paintRange(r) { r.style.setProperty('--f', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); }
  $$('input[type=range]').forEach(r => { paintRange(r); r.addEventListener('input', () => paintRange(r)); });

  const tabs = $$('[role=tab]');
  const pill = $('.tabs .pill');
  function placePill() {
    const on = tabs.find(t => t.getAttribute('aria-selected') === 'true');
    if (!on || !pill) return;
    pill.style.width = on.offsetWidth + 'px';
    pill.style.transform = `translateX(${on.offsetLeft - 5}px)`;
  }
  function selectTab(tab, focus) {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      const was = panel.hidden;
      panel.hidden = !on;
      if (on && was && motion) G.fromTo(panel.children, { opacity: 0, y: 40, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .9, ease: 'expo.out', stagger: .08, clearProps: 'filter' });
    });
    if (focus) tab.focus();
    placePill();
    if (tab.id === 'tab-risp') renderChart(true);
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      selectTab(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length], true);
    });
  });
  placePill();
  addEventListener('resize', placePill);
  fontsReady.then(placePill);

  const mImp = $('#m-imp'), mAnni = $('#m-anni'), mTasso = $('#m-tasso');
  function mutuo(e) {
    const P = +mImp.value, n = +mAnni.value * 12, r = +mTasso.value / 100 / 12;
    const rata = r ? P * r / (1 - Math.pow(1 + r, -n)) : P / n;
    const tot = rata * n, int = tot - P;
    $('#o-imp').textContent = eur(P);
    $('#o-anni').textContent = years(+mAnni.value);
    $('#o-tasso').textContent = pct(+mTasso.value);
    setNumber($('#r-rata'), rata, eur);
    setNumber($('#r-int'), int, eur);
    setNumber($('#r-tot'), tot, eur);
    $('#s-cap').style.flexGrow = P;
    $('#s-int').style.flexGrow = int;
    if (e) bump($('#p-mutuo .big'));
  }
  [mImp, mAnni, mTasso].forEach(el => el.addEventListener('input', mutuo));
  mutuo();

  const pMese = $('#p-mese'), pAnni = $('#p-anni');
  const N = 40;
  let shown = null;
  function plan() {
    const P = +pMese.value, Y = +pAnni.value;
    const rate = +($('input[name=scen]:checked') || { value: 4 }).value / 100;
    const i = rate / 12;
    const fv = m => i ? P * (Math.pow(1 + i, m) - 1) / i : P * m;
    const val = [], paid = [];
    for (let k = 0; k <= N; k++) { const m = Y * 12 * k / N; val.push(fv(m)); paid.push(P * m); }
    return { P, Y, val, paid, max: val[N] * 1.06 };
  }
  function drawChart(s) {
    const X = k => (k / N * 400).toFixed(1);
    const Yp = v => (150 - v / s.max * 138).toFixed(1);
    const line = arr => arr.map((v, k) => (k ? 'L' : 'M') + X(k) + ' ' + Yp(v)).join('');
    const l = line(s.val);
    $('#c-val').setAttribute('d', l);
    $('#c-area').setAttribute('d', l + 'L400 150L0 150Z');
    $('#c-paid').setAttribute('d', line(s.paid));
    $('#c-dot').setAttribute('cx', 400);
    $('#c-dot').setAttribute('cy', Yp(s.val[N]));
  }
  function renderChart(fromFlat) {
    const target = plan();
    const start = fromFlat || !shown ? { val: target.val.map(() => 0), paid: target.paid.map(() => 0), max: target.max } : shown;
    const lerp = (a, b, t) => a + (b - a) * t;
    tween(drawChart, 0, 1, fromFlat ? 1200 : 650, t => {
      shown = { val: target.val.map((v, k) => lerp(start.val[k], v, t)), paid: target.paid.map((v, k) => lerp(start.paid[k], v, t)), max: lerp(start.max, target.max, t) };
      drawChart(shown);
    });
  }
  function risparmio(e) {
    const s = plan();
    const final = Math.round(s.val[N] / 100) * 100;
    const paid = s.P * s.Y * 12;
    $('#o-mese').textContent = eur(s.P);
    $('#o-panni').textContent = years(s.Y);
    $('#r-plabel').textContent = 'Valore ipotetico dopo ' + years(s.Y);
    $('#c-end').textContent = years(s.Y);
    setNumber($('#r-val'), final, eur);
    setNumber($('#r-paid'), paid, eur);
    setNumber($('#r-gain'), Math.max(0, final - paid), eur);
    if (!$('#p-risp').hidden) renderChart(false);
    if (e) bump($('#p-risp .big'));
  }
  [pMese, pAnni, ...$$('input[name=scen]')].forEach(el => el.addEventListener('input', risparmio));
  risparmio();
  drawChart(plan()); shown = plan();

  /* ---------- domande frequenti ---------- */
  $$('.q button').forEach(b => b.addEventListener('click', () => {
    b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true');
  }));

  /* ---------- "Parliamone": porta al modulo con l'argomento già scelto ---------- */
  $$('[data-topic]').forEach(el => el.addEventListener('click', () => {
    const radio = $(`#topics input[value="${el.dataset.topic}"]`);
    if (!radio) return;
    radio.checked = true;
    const lab = radio.closest('label');
    lab.classList.remove('flash'); void lab.offsetWidth; lab.classList.add('flash');
    setTimeout(() => $('#form [name=nome]').focus({ preventScroll: true }), motion ? 1700 : 300);
  }));

  /* ---------- modulo: prepara l'email, nessun dato passa da server ---------- */
  const form = $('#form'), msg = $('#form-msg');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const nome = form.nome.value.trim(), contatto = form.contatto.value.trim();
    const okContact = /@/.test(contatto) || contatto.replace(/\D/g, '').length >= 6;
    form.nome.setAttribute('aria-invalid', !nome);
    form.contatto.setAttribute('aria-invalid', !okContact);
    if (!nome || !okContact) {
      msg.className = 'msg err';
      msg.textContent = !nome ? 'Scrivi il tuo nome, per favore.' : 'Lascia un\'email o un numero di telefono, così posso risponderti.';
      const bad = !nome ? form.nome : form.contatto;
      bad.focus();
      if (motion) G.fromTo(bad, { x: -10 }, { x: 0, duration: .6, ease: 'elastic.out(1,.3)' });
      return;
    }
    const tema = form.tema.value, modo = form.modo.value, testo = form.messaggio.value.trim();
    const body = `Ciao Gloria,\n\nmi chiamo ${nome} e vorrei parlarti di: ${tema}.\nPreferirei incontrarci: ${modo}.\n` +
      (testo ? `\n${testo}\n` : '') + `\nPuoi ricontattarmi qui: ${contatto}\n`;
    location.href = 'mailto:gbifani@pfcredem.it?subject=' + encodeURIComponent('Richiesta dal sito: ' + tema) + '&body=' + encodeURIComponent(body);
    msg.className = 'msg';
    msg.textContent = 'Fatto: controlla la tua app di posta e premi Invia.';
  });
})();

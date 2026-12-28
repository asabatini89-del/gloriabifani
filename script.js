/* Gloria Bifani · comportamento della pagina, senza librerie */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const thousands = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const eur = n => thousands(n) + ' €';
  const years = n => n + (n === 1 ? ' anno' : ' anni');
  const ease = t => 1 - Math.pow(1 - t, 3);

  /* intestazione: bordo quando si scorre */
  const hd = $('#hd');
  const onScroll = () => hd.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* numeri che contano fino al valore */
  function count(el) {
    const to = +el.dataset.count, t0 = performance.now(), dur = 1400;
    const step = now => {
      const t = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(to * ease(t));
      if (t < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  }

  /* ingresso dei blocchi nello schermo */
  const seen = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    $$('[data-count]', e.target).forEach(count);
    seen.unobserve(e.target);
  }), { threshold: .15, rootMargin: '0px 0px -6% 0px' });
  $$('.rv').forEach(el => seen.observe(el));

  /* simulatore di risparmio */
  const pMese = $('#p-mese'), pAnni = $('#p-anni'), N = 40;
  let shown = null, anim = 0;
  function plan() {
    const P = +pMese.value, Y = +pAnni.value;
    const i = +($('input[name=scen]:checked') || { value: 4 }).value / 100 / 12;
    const fv = m => i ? P * (Math.pow(1 + i, m) - 1) / i : P * m;
    const val = [], paid = [];
    for (let k = 0; k <= N; k++) { const m = Y * 12 * k / N; val.push(fv(m)); paid.push(P * m); }
    return { P, Y, val, paid, max: val[N] * 1.08 };
  }
  function draw(s) {
    const X = k => (k / N * 400).toFixed(1), Yp = v => (150 - v / s.max * 140).toFixed(1);
    const line = a => a.map((v, k) => (k ? 'L' : 'M') + X(k) + ' ' + Yp(v)).join('');
    const l = line(s.val);
    $('#c-val').setAttribute('d', l);
    $('#c-area').setAttribute('d', l + 'L400 150L0 150Z');
    $('#c-paid').setAttribute('d', line(s.paid));
  }
  function animateTo(target, dur) {
    const from = shown || { val: target.val.map(() => 0), paid: target.paid.map(() => 0), max: target.max };
    const t0 = performance.now(), id = ++anim;
    const lerp = (a, b, t) => a + (b - a) * t;
    const step = now => {
      if (id !== anim) return;
      const t = ease(Math.min(1, (now - t0) / dur));
      shown = { val: target.val.map((v, k) => lerp(from.val[k], v, t)), paid: target.paid.map((v, k) => lerp(from.paid[k], v, t)), max: lerp(from.max, target.max, t) };
      draw(shown);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function update(dur = 500) {
    const s = plan();
    const final = Math.round(s.val[N] / 100) * 100, paid = s.P * s.Y * 12;
    $('#o-mese').textContent = eur(s.P);
    $('#o-anni').textContent = years(s.Y);
    $('#r-lab').textContent = 'Valore ipotetico dopo ' + years(s.Y);
    $('#r-val').textContent = eur(final);
    $('#r-paid').textContent = eur(paid);
    $('#r-gain').textContent = eur(Math.max(0, final - paid));
    [pMese, pAnni].forEach(r => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%'));
    animateTo(s, dur);
  }
  [pMese, pAnni, ...$$('input[name=scen]')].forEach(el => el.addEventListener('input', () => update()));
  const start = plan();
  draw({ ...start, val: start.val.map(() => 0), paid: start.paid.map(() => 0) });
  [pMese, pAnni].forEach(r => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%'));
  const simSeen = new IntersectionObserver(es => { if (es[0].isIntersecting) { update(1200); simSeen.disconnect(); } }, { threshold: .3 });
  simSeen.observe($('.sim'));

  /* "Parliamone": sceglie il tema nel modulo */
  $$('[data-topic]').forEach(el => el.addEventListener('click', () => {
    const r = $(`#topics input[value="${el.dataset.topic}"]`);
    if (r) { r.checked = true; setTimeout(() => $('#f-nome').focus({ preventScroll: true }), 700); }
  }));

  /* modulo: prepara l'email, nessun dato passa da un server */
  const form = $('#form'), msg = $('#form-msg');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const nome = form.nome.value.trim(), contatto = form.contatto.value.trim();
    const okContact = /@/.test(contatto) || contatto.replace(/\D/g, '').length >= 6;
    const problem = !nome ? [form.nome, 'Scrivi il tuo nome, per favore.']
      : !okContact ? [form.contatto, 'Lascia un\'email o un numero di telefono, così posso risponderti.']
      : !form.ok.checked ? [form.ok, 'Serve il consenso per essere ricontattato.'] : null;
    [form.nome, form.contatto].forEach(f => f.removeAttribute('aria-invalid'));
    if (problem) {
      msg.className = 'msg err'; msg.textContent = problem[1];
      problem[0].setAttribute('aria-invalid', 'true'); problem[0].focus();
      return;
    }
    const tema = form.tema.value, testo = form.messaggio.value.trim();
    const body = `Ciao Gloria,\n\nmi chiamo ${nome} e vorrei parlarti di: ${tema}.\n` + (testo ? `\n${testo}\n` : '') + `\nPuoi ricontattarmi qui: ${contatto}\n`;
    location.href = 'mailto:gbifani@pfcredem.it?subject=' + encodeURIComponent('Richiesta dal sito: ' + tema) + '&body=' + encodeURIComponent(body);
    msg.className = 'msg'; msg.textContent = 'Si è aperta la tua app di posta: controlla il messaggio e premi Invia.';
  });
}

/* ===== scene di movimento (GSAP + ScrollTrigger, salvati in vendor/) ===== */
{
  const G = window.gsap, ST = window.ScrollTrigger;
  if (G && ST) {
    G.registerPlugin(ST);
    document.documentElement.classList.add('gs');
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const mm = G.matchMedia();

    /* titoli: le parole salgono da una maschera */
    const words = el => {
      const out = [];
      const walk = node => [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(t => {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.append(t); return; }
            const m = document.createElement('span'); m.className = 'wm';
            const i = document.createElement('span'); i.textContent = t;
            m.append(i); frag.append(m); out.push(i);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
      walk(el);
      return out;
    };
    G.from(words($('.hero h1')), { yPercent: 115, duration: 1.1, ease: 'power4.out', stagger: .06, delay: .1 });
    $$('.sec-hd h2, .gen-hd h2, .about-txt h2, .contact h2').forEach(h => {
      G.from(words(h), { yPercent: 115, duration: 1, ease: 'power4.out', stagger: .05,
        scrollTrigger: { trigger: h, start: 'top 88%' } });
    });

    /* 1 · il patrimonio che si divide nelle cinque aree */
    const bar = $('.bar'), segs = $$('.split .seg'), labs = $$('.split .seg b');
    const splitTl = () => {
      const tl = G.timeline({ defaults: { ease: 'none' } });
      tl.fromTo(bar, { scaleX: 0, transformOrigin: '0 50%' }, { scaleX: 1, duration: 1, ease: 'power2.out' })
        .fromTo(bar, { gap: 0 }, { gap: 10, duration: .8 }, '+=.15')
        .fromTo(segs, { backgroundColor: '#121A22', borderRadius: 0 }, {
          backgroundColor: i => getComputedStyle(segs[i]).getPropertyValue('--c').trim(), borderRadius: 12, duration: .8, stagger: .08 }, '<')
        .fromTo(labs, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .5, stagger: .1 }, '<.2')
        .to('.split-cap .c1', { opacity: 0, y: -14, duration: .4 }, '<')
        .fromTo('.split-cap .c2', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .4 }, '<.1')
        .to({}, { duration: .4 });
      return tl;
    };
    mm.add('(min-width: 701px)', () => {
      ST.create({ trigger: '.split', start: 'top 12%', end: '+=120%', pin: true, scrub: .6, animation: splitTl() });
    });
    mm.add('(max-width: 700px)', () => {
      ST.create({ trigger: '.split', start: 'top 80%', end: 'bottom 45%', scrub: .6, animation: splitTl() });
    });

    /* 2 · tre generazioni: la linea attraversa la famiglia */
    const lis = $$('.track li'), cols = lis.map(li => $$('.col i', li));
    const mark = p => lis.forEach((li, k) => li.classList.toggle('on', p >= [.01, .45, .88][k]));
    mm.add('(min-width: 1001px)', () => {
      const tl = G.timeline({ defaults: { ease: 'none' } });
      tl.fromTo('.line .fill', { scaleX: 0 }, { scaleX: 1, duration: 3 })
        .fromTo('.line .dot', { left: '0%' }, { left: '100%', duration: 3 }, 0)
        .from(cols[0], { scaleY: 0, duration: .5, ease: 'power2.out' }, .05)
        .from(cols[1], { scaleY: 0, duration: .6, ease: 'power2.out' }, 1.35)
        .from(cols[2], { scaleY: 0, duration: .6, ease: 'power2.out', stagger: .15 }, 2.6);
      ST.create({ trigger: '.gen', start: 'top top', end: '+=160%', pin: true, scrub: .6, animation: tl,
        onUpdate: s => mark(s.progress) });
    });
    mm.add('(max-width: 1000px)', () => {
      const tl = G.timeline({ defaults: { ease: 'none' } });
      tl.fromTo('.line .fill', { scaleY: 0 }, { scaleY: 1, duration: 1 })
        .fromTo('.line .dot', { top: '0%' }, { top: '100%', duration: 1 }, 0);
      ST.create({ trigger: '.track', start: 'top 70%', end: 'bottom 55%', scrub: .5, animation: tl, onUpdate: s => mark(s.progress) });
      cols.forEach(c => G.from(c, { scaleY: 0, duration: .8, ease: 'power2.out', stagger: .12, scrollTrigger: { trigger: c[0], start: 'top 80%' } }));
    });

    /* 3 · recensioni: le stelle si accendono una alla volta */
    const stars = $('.stars');
    if (stars) {
      stars.innerHTML = [...stars.textContent].map(c => `<i>${c}</i>`).join('');
      const score = $('.score b'), o = { v: 0 };
      G.timeline({ scrollTrigger: { trigger: '.score', start: 'top 85%' } })
        .from($$('i', stars), { scale: 0, rotate: -90, opacity: 0, duration: .5, ease: 'back.out(2.5)', stagger: .1 })
        .to(o, { v: 5, duration: 1, ease: 'power2.out', onUpdate: () => { score.textContent = o.v.toFixed(1).replace('.', ','); } }, 0);
    }

    /* 4 · come lavoro: una linea collega i tre passi */
    G.to('.steps-line i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 75%', end: 'bottom 70%', scrub: .5 } });
    $$('.steps li').forEach(li => ST.create({ trigger: li, start: 'top 72%', onEnter: () => li.classList.add('on'), onLeaveBack: () => li.classList.remove('on') }));

    /* 5 · chi sono: la foto si svela dal basso */
    G.timeline({ scrollTrigger: { trigger: '.photo', start: 'top 85%', end: 'center 50%', scrub: .6 } })
      .fromTo('.photo', { clipPath: 'inset(100% 0% 0% 0% round 14px)' }, { clipPath: 'inset(0% 0% 0% 0% round 14px)', ease: 'none' })
      .fromTo('.photo img', { scale: 1.18, yPercent: 8 }, { scale: 1, yPercent: 0, ease: 'none' }, 0);

    /* 6 · contatti: il fondo scuro si apre a tutta larghezza */
    G.fromTo('.contact', { clipPath: 'inset(0% 6% 0% 6% round 36px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
      scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'top 35%', scrub: .5 } });

    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => ST.refresh());
  }
}

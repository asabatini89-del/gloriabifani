/* Gloria Bifani · movimento e simulatori
   Nessuna libreria esterna. Se lo script non parte, la pagina resta leggibile. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeOut = t => 1 - Math.pow(1 - t, 4);

  // Formati italiani (con il punto anche sulle migliaia a 4 cifre)
  const thousands = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const eur = n => thousands(n) + ' €';
  const pct = n => n.toFixed(2).replace('.', ',') + '%';
  const years = n => n + (n === 1 ? ' anno' : ' anni');

  /* ---------- parole che entrano una alla volta ---------- */
  function splitWords(el) {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement('span');
            w.className = 'w';
            w.style.setProperty('--i', i++);
            w.textContent = part;
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
    return i;
  }
  $$('[data-split]').forEach(splitWords);
  const quote = $('#quote');
  if (quote) splitWords(quote);

  /* ---------- ritmo: i fratelli partono sfalsati, mai tutti insieme ---------- */
  $$('[data-stagger]').forEach(group => {
    $$(':scope > [data-reveal], :scope > [data-lift]', group).forEach((el, i) => {
      el.style.setProperty('--d', i * 90 + 'ms');
    });
  });

  /* ---------- comparsa quando entrano nello schermo ---------- */
  const targets = $$('[data-split], [data-reveal], [data-lift], .visual');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        io.unobserve(e.target);
        if (e.target.classList.contains('visual')) heroIn();
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    targets.forEach(t => io.observe(t));
  } else {
    targets.forEach(t => t.classList.add('in'));
    setTimeout(heroIn, 0);
  }

  const markReady = () => root.classList.add('ready');
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(markReady); else markReady();

  /* ---------- numeri che si "assestano" ---------- */
  const running = new WeakMap();
  function tween(key, from, to, dur, draw) {
    if (reduce || from === to) { draw(to); return; }
    cancelAnimationFrame(running.get(key));
    const t0 = performance.now();
    const step = now => {
      const t = clamp((now - t0) / dur);
      draw(from + (to - from) * easeOut(t));
      if (t < 1) running.set(key, requestAnimationFrame(step));
    };
    running.set(key, requestAnimationFrame(step));
  }
  function setNumber(el, value, fmt, dur = 520) {
    const from = parseFloat(el.dataset.v ?? value);
    el.dataset.v = value;
    tween(el, from, value, dur, v => { el.textContent = fmt(v); });
  }

  function heroIn() {
    $$('[data-count]').forEach(el => {
      const to = +el.dataset.count;
      el.textContent = '0%';
      setTimeout(() => tween(el, 0, to, 1400, v => { el.textContent = Math.round(v) + '%'; }), reduce ? 0 : 1150);
    });
    setTimeout(() => $$('.float').forEach(f => f.classList.add('settled')), reduce ? 0 : 2600);
  }

  /* ---------- effetti legati allo scorrimento ---------- */
  const header = $('.site-header');
  const floats = $$('.float');
  const visual = $('.visual');
  const steps = $('.steps');
  const stepEls = $$('.step');
  const hero = $('.hero');
  const contact = $('#contatti');
  const mbar = $('#mbar');
  const quoteWords = quote ? $$('.w', quote) : [];
  let ticking = false;

  function onScroll() {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    header.classList.toggle('scrolled', y > 8);

    // le schede del hero si staccano a velocità diverse
    if (!reduce && visual) {
      const r = visual.getBoundingClientRect();
      const d = clamp(r.top + r.height / 2 - vh / 2, -vh, vh);
      floats.forEach((f, i) => f.style.setProperty('--py', (d * (i ? 0.1 : 0.05)).toFixed(1) + 'px'));
    }

    // la linea dei tre passi si disegna mentre scorri
    if (steps) {
      const r = steps.getBoundingClientRect();
      const p = reduce ? 1 : clamp((vh * 0.78 - r.top) / (r.height * 0.9));
      steps.style.setProperty('--p', p.toFixed(3));
      stepEls.forEach((s, i) => s.classList.toggle('lit', p >= (i / Math.max(1, stepEls.length - 1)) - 0.02));
    }

    // la frase si accende parola per parola
    if (quoteWords.length) {
      const r = quote.getBoundingClientRect();
      const p = reduce ? 1 : clamp((vh * 0.88 - r.top) / (r.height + vh * 0.3));
      const n = Math.round(p * quoteWords.length);
      quoteWords.forEach((w, i) => w.classList.toggle('on', i < n));
    }

    // barra "prenota" su telefono: dopo il hero, nascosta vicino ai contatti
    if (mbar) {
      const pastHero = hero.getBoundingClientRect().bottom < 0;
      const atContact = contact.getBoundingClientRect().top < vh;
      mbar.classList.toggle('show', pastHero && !atContact);
    }
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- cursori: colore della parte già percorsa ---------- */
  function paintRange(r) {
    r.style.setProperty('--f', ((r.value - r.min) / (r.max - r.min) * 100) + '%');
  }
  $$('input[type=range]').forEach(r => { paintRange(r); r.addEventListener('input', () => paintRange(r)); });

  /* ---------- schede Mutuo / Risparmio ---------- */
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
      panel.hidden = !on;
      panel.classList.toggle('enter', on && !reduce);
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
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placePill);

  /* ---------- simulatore mutuo ---------- */
  const mImp = $('#m-imp'), mAnni = $('#m-anni'), mTasso = $('#m-tasso');
  function mutuo() {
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
  }
  [mImp, mAnni, mTasso].forEach(el => el.addEventListener('input', mutuo));
  mutuo();

  /* ---------- simulatore risparmio, con grafico che cambia forma ---------- */
  const pMese = $('#p-mese'), pAnni = $('#p-anni');
  const N = 40;                       // punti del grafico
  let shown = null;                   // forma attualmente disegnata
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
    const start = fromFlat || !shown
      ? { val: target.val.map(() => 0), paid: target.paid.map(() => 0), max: target.max }
      : shown;
    const lerp = (a, b, t) => a + (b - a) * t;
    tween(drawChart, 0, 1, fromFlat ? 1100 : 600, t => {
      shown = {
        val: target.val.map((v, k) => lerp(start.val[k], v, t)),
        paid: target.paid.map((v, k) => lerp(start.paid[k], v, t)),
        max: lerp(start.max, target.max, t)
      };
      drawChart(shown);
    });
  }
  function risparmio() {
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
  }
  [pMese, pAnni, ...$$('input[name=scen]')].forEach(el => el.addEventListener('input', risparmio));
  risparmio();
  drawChart(plan()); shown = plan();

  /* ---------- domande frequenti ---------- */
  $$('.q button').forEach(b => b.addEventListener('click', () => {
    b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true');
  }));

  /* ---------- "Parliamone": porta al modulo con l'argomento già scelto ---------- */
  function pickTopic(topic) {
    const radio = $(`#topics input[value="${topic}"]`);
    if (radio) radio.checked = true;
  }
  $$('[data-topic]').forEach(el => el.addEventListener('click', () => {
    pickTopic(el.dataset.topic);
    setTimeout(() => $('#form [name=nome]').focus({ preventScroll: true }), reduce ? 0 : 900);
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
      (!nome ? form.nome : form.contatto).focus();
      return;
    }
    const tema = form.tema.value, modo = form.modo.value, testo = form.messaggio.value.trim();
    const body = `Ciao Gloria,\n\nmi chiamo ${nome} e vorrei parlarti di: ${tema}.\nPreferirei incontrarci: ${modo}.\n` +
      (testo ? `\n${testo}\n` : '') + `\nPuoi ricontattarmi qui: ${contatto}\n`;
    location.href = 'mailto:gbifani@pfcredem.it?subject=' + encodeURIComponent('Richiesta dal sito: ' + tema) +
      '&body=' + encodeURIComponent(body);
    msg.className = 'msg';
    msg.textContent = 'Fatto: controlla la tua app di posta e premi Invia.';
  });
})();

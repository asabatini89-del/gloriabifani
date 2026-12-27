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

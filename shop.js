(async function () {
  const { $, $$, esc, boot, cardHTML, bindCards, skeletons, params, setMeta } = window.ODG;
  $('#grid').innerHTML = skeletons(8);
  const data = await boot();
  const PAGE = 12;
  const f = { q: '', cat: '', team: '', min: '', max: '', sort: 'new', isNew: false, best: false, shown: PAGE };
  const P = params();
  f.q = P.q || ''; f.cat = P.category || ''; f.team = P.team || ''; f.isNew = P.new === '1'; f.best = P.best === '1';
  if (P.sort) f.sort = P.sort;
  if (P.filters === '1') { $('#filters').classList.add('open'); $('#filterBtn').setAttribute('aria-expanded', 'true'); }
  if (location.hash === '#search') setTimeout(() => $('#q').focus(), 100);

  /* build controls from live data */
  const used = new Set(data.products.map((p) => p.team).filter(Boolean));
  const teams = data.teams.filter((t) => used.has(t.name));
  const opt = (t) => '<option value="' + esc(t.name) + '">' + esc(t.name) + '</option>';
  $('#team').innerHTML = '<option value="">All clubs &amp; countries</option>' +
    '<optgroup label="Clubs">' + teams.filter((t) => t.type === 'club').map(opt).join('') + '</optgroup>' +
    '<optgroup label="Countries">' + teams.filter((t) => t.type === 'country').map(opt).join('') + '</optgroup>';
  $('#catPills').innerHTML = '<button class="pill" data-cat="">All</button>' + data.categories.map((c) => '<button class="pill" data-cat="' + esc(c.slug) + '">' + esc(c.name) + '</button>').join('');
  $('#q').value = f.q; $('#team').value = f.team; $('#sort').value = f.sort;

  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function filtered() {
    const terms = norm(f.q).split(/\s+/).filter(Boolean);
    const min = f.min === '' ? 0 : Number(f.min), max = f.max === '' ? Infinity : Number(f.max);
    let list = data.products.filter((p) => {
      if (f.cat && p.category !== f.cat) return false;
      if (f.team && p.team !== f.team) return false;
      if (f.isNew && !p.is_new) return false;
      if (f.best && !p.is_best_seller) return false;
      if (p.price < min || p.price > max) return false;
      if (terms.length) { const hay = norm([p.name, p.team, ODG.catName(p.category)].join(' ')); if (!terms.every((t) => hay.includes(t))) return false; }
      return true;
    });
    const out = (p) => (p.sold_out ? 1 : 0);
    const by = { new: (a, b) => new Date(b.created_at) - new Date(a.created_at), best: (a, b) => (b.is_best_seller - a.is_best_seller) || (new Date(b.created_at) - new Date(a.created_at)), low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price }[f.sort];
    return list.sort((a, b) => out(a) - out(b) || by(a, b));
  }
  function render() {
    const list = filtered();
    const grid = $('#grid');
    grid.innerHTML = list.length ? list.slice(0, f.shown).map(cardHTML).join('') : '<div class="empty" style="grid-column:1/-1"><p class="empty-t">No jerseys found</p><p class="muted">Try a different search or clear your filters.</p></div>';
    $('#count').textContent = list.length + ' jersey' + (list.length === 1 ? '' : 's');
    $('#more').hidden = list.length <= f.shown;
    $$('#catPills .pill').forEach((b) => b.classList.toggle('on', b.dataset.cat === f.cat));
    [['#fNew', f.isNew], ['#fBest', f.best]].forEach(([s, v]) => { $(s).classList.toggle('on', v); $(s).setAttribute('aria-pressed', v); });
    const active = f.q || f.cat || f.team || f.min !== '' || f.max !== '' || f.isNew || f.best;
    $('#reset').hidden = !active;
    const c = data.categories.find((x) => x.slug === f.cat);
    document.title = (c ? c.name : 'Shop Football Jerseys') + ' | ODG JERSEYS';
    const q = new URLSearchParams(); if (f.cat) q.set('category', f.cat); if (f.team) q.set('team', f.team); if (f.q) q.set('q', f.q); if (f.isNew) q.set('new', '1'); if (f.best) q.set('best', '1'); if (f.sort !== 'new') q.set('sort', f.sort);
    try { history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '')); } catch (e) { /* sandboxed */ }
  }
  const apply = () => { f.shown = PAGE; render(); };
  bindCards($('#grid'));
  let t0; $('#q').addEventListener('input', (e) => { clearTimeout(t0); t0 = setTimeout(() => { f.q = e.target.value; apply(); }, 160); });
  $('#catPills').addEventListener('click', (e) => { const b = e.target.closest('.pill'); if (b) { f.cat = b.dataset.cat; apply(); } });
  $('#team').addEventListener('change', (e) => { f.team = e.target.value; apply(); });
  $('#sort').addEventListener('change', (e) => { f.sort = e.target.value; apply(); });
  $('#min').addEventListener('input', (e) => { f.min = e.target.value; apply(); });
  $('#max').addEventListener('input', (e) => { f.max = e.target.value; apply(); });
  $('#fNew').addEventListener('click', () => { f.isNew = !f.isNew; apply(); });
  $('#fBest').addEventListener('click', () => { f.best = !f.best; apply(); });
  $('#more').addEventListener('click', () => { f.shown += PAGE; render(); });
  $('#reset').addEventListener('click', () => { Object.assign(f, { q: '', cat: '', team: '', min: '', max: '', isNew: false, best: false }); $('#q').value = ''; $('#team').value = ''; $('#min').value = ''; $('#max').value = ''; apply(); });
  $('#filterBtn').addEventListener('click', (e) => { const o = $('#filters').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); });
  render();
})();

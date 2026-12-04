/* ODG JERSEYS admin dashboard. All writes go through Store (Supabase + RLS in production). */
(async function () {
  const { $, $$, esc, naira, toast, modal, confirm: confirmDlg, imgUrl, productImages, ICONS } = window.ODG;
  const Store = window.Store;
  const app = $('#app');
  const slugify = window.ODG_SEED.slugify;
  const TABS = [['products', 'Products'], ['categories', 'Categories'], ['teams', 'Clubs & Countries'], ['testimonials', 'Testimonials'], ['site', 'Banners & Promos'], ['settings', 'Settings']];
  let data = null, tab = 'products', search = '';

  try { await Store.init(); } catch (e) { app.innerHTML = '<div class="adm-login"><div class="notice err">' + esc(e.message) + '</div></div>'; return; }

  /* ------------------------------------------------------------ auth */
  async function start() {
    const ok = await Store.isAdmin().catch(() => false);
    if (ok) { data = await Store.load(); shell(); } else loginView();
  }
  function loginView(msg) {
    const demo = Store.mode === 'demo';
    app.innerHTML = '<div class="adm-login"><form class="panel" id="lf"><a class="logo" href="index.html"><span class="logo-mark">ODG</span><span class="logo-word">ADMIN</span></a>' +
      '<h2>Sign in</h2>' + (demo ? '<div class="notice ok sm" style="margin:0">Demo mode (no database connected). Use <b>' + esc(Store.demo.email) + '</b> / <b>' + esc(Store.demo.password) + '</b>. This login only works in demo mode.</div>' : '') +
      '<label class="field"><span>Email</span><input id="em" type="email" required autocomplete="username"></label>' +
      '<label class="field"><span>Password</span><input id="pw" type="password" required autocomplete="current-password"></label>' +
      '<p class="err-msg" id="le" role="alert">' + esc(msg || '') + '</p><button class="btn btn-lg" id="lb">Sign in</button><a class="link center" href="index.html">&larr; Back to store</a></form></div>';
    $('#lf').addEventListener('submit', async (e) => {
      e.preventDefault(); const b = $('#lb'); b.disabled = true; b.textContent = 'Signing in…'; $('#le').textContent = '';
      try {
        await Store.signIn($('#em').value, $('#pw').value);
        if (!(await Store.isAdmin())) { await Store.signOut(); throw new Error('This account is not an administrator.'); }
        data = await Store.load(); shell();
      } catch (err) { $('#le').textContent = err.message; b.disabled = false; b.textContent = 'Sign in'; }
    });
  }

  /* ------------------------------------------------------------ shell */
  function shell() {
    app.innerHTML = (Store.mode === 'demo' ? '<div class="demo-banner">Demo mode: changes are saved in this browser only. Connect Supabase (see README) for a live database.</div>' : '') +
      '<div class="adm-top"><div class="container"><div class="row"><a class="logo" href="index.html"><span class="logo-mark">ODG</span><span class="logo-word">ADMIN</span></a><div class="r"><a class="btn btn-ghost btn-xs" href="index.html" target="_blank" rel="noopener">View site</a><button class="btn btn-ghost btn-xs" id="so">Sign out</button></div></div>' +
      '<div class="adm-tabs" role="tablist">' + TABS.map((t) => '<button class="pill" role="tab" data-tab="' + t[0] + '">' + t[1] + '</button>').join('') + '</div></div></div><main class="container adm-main" id="panel"></main>';
    $('.adm-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; search = ''; render(); } });
    $('#so').addEventListener('click', async () => { await Store.signOut(); loginView(); });
    render();
  }
  async function reload() { data = await Store.load(); render(); }
  function render() {
    const old = $('#panel'); const fresh = old.cloneNode(false); old.replaceWith(fresh); // drop listeners from the previous tab
    $$('.adm-tabs .pill').forEach((b) => { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-selected', b.dataset.tab === tab); });
    ({ products: viewProducts, categories: viewCategories, teams: viewTeams, testimonials: viewTestimonials, site: viewSite, settings: viewSettings })[tab]();
  }
  const guard = async (fn, okMsg) => { try { await fn(); if (okMsg) toast(okMsg); return true; } catch (e) { toast(e.message || String(e), 'err'); return false; } };
  const catName = (s) => (data.categories.find((c) => c.slug === s) || { name: s }).name;

  /* ------------------------------------------------------------ generic form modal */
  function formModal({ title, fields, values, submit, onSubmit }) {
    values = values || {};
    const imgState = {};
    fields.filter((f) => f.type === 'image').forEach((f) => { imgState[f.name] = values[f.name] || ''; });
    const input = (f) => {
      const v = values[f.name] == null ? '' : values[f.name];
      const id = 'f_' + f.name;
      if (f.type === 'textarea') return '<textarea id="' + id + '" ' + (f.required ? 'required' : '') + ' maxlength="' + (f.max || 600) + '">' + esc(v) + '</textarea>';
      if (f.type === 'select') return '<select id="' + id + '">' + f.options.map((o) => '<option value="' + esc(o.value) + '"' + (String(o.value) === String(v) ? ' selected' : '') + '>' + esc(o.label) + '</option>').join('') + '</select>';
      return '<input id="' + id + '" type="' + (f.type || 'text') + '" ' + (f.required ? 'required' : '') + ' value="' + esc(v) + '" ' + (f.min != null ? 'min="' + f.min + '" max="' + f.max + '"' : 'maxlength="' + (f.max || 120) + '"') + (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : '') + '>';
    };
    const m = modal('<h3>' + esc(title) + '</h3><form id="gf" class="form-grid">' + fields.map((f) => f.type === 'image'
      ? '<div class="field"><span>' + esc(f.label) + '</span><div class="imgs" id="im_' + f.name + '"></div>' + (f.help ? '<span class="hint">' + esc(f.help) + '</span>' : '') + '</div>'
      : '<label class="field"><span>' + esc(f.label) + '</span>' + input(f) + (f.help ? '<span class="hint">' + esc(f.help) + '</span>' : '') + '</label>').join('') +
      '<p class="err-msg full" id="ge" role="alert"></p><div class="modal-actions full"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button class="btn" id="gs">' + esc(submit || 'Save') + '</button></div></form>', { label: title });
    let busy = 0;
    const drawImg = (f) => {
      const box = m.$('#im_' + f.name), u = imgState[f.name];
      box.innerHTML = (u ? '<div class="im"><img src="' + esc(u) + '" alt=""><button type="button" class="x" data-rm aria-label="Remove photo">' + ICONS.x.replace(/width="22" height="22"/, 'width="14" height="14"') + '</button></div>' : '') +
        (busy ? '<div class="im busy"></div>' : '') + (!u && !busy ? '<label class="up"><input type="file" accept="image/jpeg,image/png,image/webp" hidden>+ Add photo</label>' : '');
      const inp = box.querySelector('input[type=file]');
      if (inp) inp.addEventListener('change', async () => {
        if (!inp.files[0]) return; busy = 1; drawImg(f);
        try { imgState[f.name] = await Store.uploadImage(inp.files[0], { max: 1200 }); } catch (err) { m.$('#ge').textContent = err.message; }
        busy = 0; drawImg(f);
      });
      const rm = box.querySelector('[data-rm]'); if (rm) rm.addEventListener('click', () => { imgState[f.name] = ''; drawImg(f); });
    };
    fields.filter((f) => f.type === 'image').forEach(drawImg);
    m.$('#gf').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) { m.$('#ge').textContent = 'Please wait for the photo to finish uploading.'; return; }
      const out = {}; fields.forEach((f) => { out[f.name] = f.type === 'image' ? imgState[f.name] : m.$('#f_' + f.name).value.trim(); });
      const b = m.$('#gs'); b.disabled = true;
      try { await onSubmit(out); m.close(); await reload(); } catch (err) { m.$('#ge').textContent = err.message || String(err); b.disabled = false; }
    });
    return m;
  }

  /* ------------------------------------------------------------ products */
  function viewProducts() {
    const q = search.toLowerCase();
    const list = data.products.filter((p) => !q || (p.name + ' ' + (p.team || '') + ' ' + catName(p.category)).toLowerCase().includes(q));
    $('#panel').innerHTML = '<div class="adm-bar"><h2>Products (' + data.products.length + ')</h2><label class="search"><span class="sr">Search products</span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg><input id="ps" type="search" placeholder="Search products" value="' + esc(search) + '"></label><button class="btn" id="addP">+ Add jersey</button></div>' +
      '<div class="rows">' + (list.length ? list.map((p) => '<div class="arow" data-id="' + esc(p.id) + '"><div class="th"><img src="' + esc(productImages(p)[0]) + '" alt="" width="56" height="70" loading="lazy"></div><div><div class="t">' + esc(p.name) + '</div><div class="s">' + naira(p.price) + ' · ' + esc(catName(p.category)) + (p.team ? ' · ' + esc(p.team) : '') + '</div><div class="s">' + (p.sizes || []).map((s) => '<span class="sizes-pill">' + esc(s) + '</span>').join('') + '</div></div>' +
        '<div class="acts"><label class="switch"><input type="checkbox" data-f="sold_out"' + (p.sold_out ? ' checked' : '') + '> Sold out</label><label class="switch"><input type="checkbox" data-f="is_best_seller"' + (p.is_best_seller ? ' checked' : '') + '> Best seller</label><label class="switch"><input type="checkbox" data-f="is_new"' + (p.is_new ? ' checked' : '') + '> New</label><span class="sp"></span><button class="btn btn-ghost btn-xs" data-edit>Edit</button><button class="btn btn-ghost btn-xs" data-del style="color:var(--danger)">Delete</button></div></div>').join('') : '<div class="empty"><p class="empty-t">No products yet</p></div>') + '</div>';
    $('#addP').addEventListener('click', () => productForm());
    $('#ps').addEventListener('input', (e) => { search = e.target.value; viewProducts(); const i = $('#ps'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); });
    $('#panel .rows').addEventListener('click', async (e) => {
      const row = e.target.closest('.arow'); if (!row) return; const p = data.products.find((x) => x.id === row.dataset.id);
      if (e.target.closest('[data-edit]')) productForm(p);
      if (e.target.closest('[data-del]') && await confirmDlg('Delete this jersey?', '"' + p.name + '" will be removed from the store permanently.')) { if (await guard(() => Store.deleteProduct(p.id), 'Jersey deleted')) reload(); }
    });
    $('#panel .rows').addEventListener('change', async (e) => {
      const c = e.target.closest('input[data-f]'); if (!c) return; const row = c.closest('.arow'); const p = data.products.find((x) => x.id === row.dataset.id);
      if (await guard(() => Store.saveProduct({ ...p, [c.dataset.f]: c.checked }), 'Saved')) p[c.dataset.f] = c.checked; else c.checked = !c.checked;
    });
  }
  function productForm(p) {
    const isNew = !p; p = p || { name: '', price: '', category: (data.categories[0] || {}).slug, team: '', sizes: [...data.settings.sizes], images: [], description: '', sold_out: false, is_new: true, is_best_seller: false };
    let images = [...(p.images || [])];
    const allSizes = Array.from(new Set([...(data.settings.sizes || []), ...(p.sizes || [])]));
    const clubs = data.teams.filter((t) => t.type === 'club'), countries = data.teams.filter((t) => t.type === 'country');
    const to = (t) => '<option value="' + esc(t.name) + '"' + (t.name === p.team ? ' selected' : '') + '>' + esc(t.name) + '</option>';
    const m = modal('<h3>' + (isNew ? 'Add jersey' : 'Edit jersey') + '</h3><form id="pf" class="form-grid two">' +
      '<label class="field full"><span>Jersey name</span><input id="pn" required maxlength="100" value="' + esc(p.name) + '" placeholder="e.g. Arsenal Home 24/25"></label>' +
      '<label class="field"><span>Price (₦)</span><input id="pp" type="number" required min="0" step="1" inputmode="numeric" value="' + esc(p.price) + '"></label>' +
      '<label class="field"><span>Category</span><select id="pc" required>' + data.categories.map((c) => '<option value="' + esc(c.slug) + '"' + (c.slug === p.category ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select></label>' +
      '<label class="field full"><span>Club or country</span><select id="pt"><option value="">None</option><optgroup label="Clubs">' + clubs.map(to).join('') + '</optgroup><optgroup label="Countries">' + countries.map(to).join('') + '</optgroup></select></label>' +
      '<div class="field full"><span>Available sizes</span><div class="checks" id="psz">' + allSizes.map((s) => '<label><input type="checkbox" value="' + esc(s) + '"' + ((p.sizes || []).includes(s) ? ' checked' : '') + '> ' + esc(s) + '</label>').join('') + '</div></div>' +
      '<label class="field full"><span>Description (shown small on the jersey card and product page)</span><textarea id="pd" maxlength="800">' + esc(p.description) + '</textarea></label>' +
      '<div class="field full"><span>Images (first image is the main photo)</span><div class="imgs" id="pim"></div><span class="hint">JPG, PNG or WebP. Photos are compressed automatically. If you add none, a placeholder is shown.</span></div>' +
      '<div class="checks full"><label><input type="checkbox" id="fs"' + (p.sold_out ? ' checked' : '') + '> Sold out</label><label><input type="checkbox" id="fb"' + (p.is_best_seller ? ' checked' : '') + '> Best seller</label><label><input type="checkbox" id="fn"' + (p.is_new ? ' checked' : '') + '> New arrival</label></div>' +
      '<p class="err-msg full" id="pe" role="alert"></p><div class="modal-actions full"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button class="btn" id="psv">' + (isNew ? 'Add jersey' : 'Save changes') + '</button></div></form>', { wide: true, label: 'Jersey editor' });
    let busy = 0;
    const drawImgs = () => {
      m.$('#pim').innerHTML = images.map((u, i) => '<div class="im"><img src="' + esc(u) + '" alt="">' + (i === 0 ? '<span class="tag">Main</span>' : '<button type="button" class="mk" data-main="' + i + '">Make main</button>') + '<button type="button" class="x" data-rm="' + i + '" aria-label="Remove image">' + ICONS.x.replace(/width="22" height="22"/, 'width="14" height="14"') + '</button></div>').join('') +
        '<div class="im busy" ' + (busy ? '' : 'hidden') + '></div>' + (images.length + busy < 6 ? '<label class="up"><input type="file" id="pfile" accept="image/jpeg,image/png,image/webp" multiple hidden>+ Add photo</label>' : '');
      const f = m.$('#pfile'); if (f) f.addEventListener('change', async () => {
        const files = Array.from(f.files).slice(0, 6 - images.length); busy += files.length; drawImgs();
        for (const file of files) { try { images.push(await Store.uploadImage(file)); } catch (err) { m.$('#pe').textContent = err.message; } busy--; drawImgs(); }
      });
    };
    drawImgs();
    m.$('#pim').addEventListener('click', (e) => {
      const r = e.target.closest('[data-rm]'), k = e.target.closest('[data-main]');
      if (r) { images.splice(+r.dataset.rm, 1); drawImgs(); }
      if (k) { const [x] = images.splice(+k.dataset.main, 1); images.unshift(x); drawImgs(); }
    });
    m.$('#pf').addEventListener('submit', async (e) => {
      e.preventDefault(); const err = m.$('#pe'); err.textContent = '';
      if (busy) { err.textContent = 'Please wait for images to finish uploading.'; return; }
      const sizes = $$('#psz input:checked', m.el).map((c) => c.value);
      if (!sizes.length) { err.textContent = 'Select at least one size.'; return; }
      const name = m.$('#pn').value.trim(); const price = Number(m.$('#pp').value);
      if (!name || !(price >= 0)) { err.textContent = 'Enter a name and a valid price.'; return; }
      let slug = p.slug || slugify(name); if (isNew && data.products.some((x) => x.slug === slug)) slug += '-' + Math.random().toString(36).slice(2, 6);
      const b = m.$('#psv'); b.disabled = true;
      try {
        await Store.saveProduct({ ...p, id: p.id, name, slug, price, category: m.$('#pc').value, team: m.$('#pt').value || null, sizes, images, description: m.$('#pd').value.trim(), sold_out: m.$('#fs').checked, is_best_seller: m.$('#fb').checked, is_new: m.$('#fn').checked });
        m.close(); toast(isNew ? 'Jersey added' : 'Changes saved'); await reload();
      } catch (ex) { err.textContent = ex.message; b.disabled = false; }
    });
  }

  /* ------------------------------------------------------------ categories */
  function viewCategories() {
    $('#panel').innerHTML = '<div class="adm-bar"><h2>Categories</h2><button class="btn" id="add">+ Add category</button></div><div class="rows">' +
      data.categories.map((c) => '<div class="arow simple"><div><div class="t">' + esc(c.name) + '</div><div class="s">' + data.products.filter((p) => p.category === c.slug).length + ' products · order ' + c.sort_order + '</div></div><div class="acts" style="border:0;padding:0"><button class="btn btn-ghost btn-xs" data-e="' + esc(c.slug) + '">Edit</button><button class="btn btn-ghost btn-xs" data-d="' + esc(c.slug) + '" style="color:var(--danger)">Delete</button></div></div>').join('') + '</div>';
    $('#add').addEventListener('click', () => formModal({ title: 'Add category', fields: [{ name: 'name', label: 'Category name', required: true, max: 60 }, { name: 'sort_order', label: 'Display order', type: 'number', min: 0, max: 99 }], values: { sort_order: data.categories.length + 1 },
      onSubmit: async (v) => { const slug = slugify(v.name); if (!slug) throw new Error('Enter a valid name.'); await Store.saveCategory({ slug, name: v.name, sort_order: v.sort_order }, true); toast('Category added'); } }));
    $('#panel .rows').addEventListener('click', async (e) => {
      const ed = e.target.closest('[data-e]'), dl = e.target.closest('[data-d]');
      if (ed) { const c = data.categories.find((x) => x.slug === ed.dataset.e); formModal({ title: 'Edit category', fields: [{ name: 'name', label: 'Category name', required: true, max: 60 }, { name: 'sort_order', label: 'Display order', type: 'number', min: 0, max: 99 }], values: c, onSubmit: async (v) => { await Store.saveCategory({ slug: c.slug, name: v.name, sort_order: v.sort_order }, false); toast('Saved'); } }); }
      if (dl && await confirmDlg('Delete category?', 'This only works if no products use it.')) { if (await guard(() => Store.deleteCategory(dl.dataset.d), 'Category deleted')) reload(); }
    });
  }

  /* ------------------------------------------------------------ clubs & countries */
  function viewTeams() {
    const group = (title, type) => '<h3 style="font-size:1.4rem;color:var(--green);margin-top:.5rem">' + title + '</h3><div class="rows">' + data.teams.filter((t) => t.type === type).map((t) => '<div class="arow simple"><div class="t">' + esc(t.name) + ' <span class="s">· ' + data.products.filter((p) => p.team === t.name).length + ' products</span></div><div class="acts" style="border:0;padding:0"><button class="btn btn-ghost btn-xs" data-e="' + esc(t.name) + '">Edit</button><button class="btn btn-ghost btn-xs" data-d="' + esc(t.name) + '" style="color:var(--danger)">Delete</button></div></div>').join('') + '</div>';
    $('#panel').innerHTML = '<div class="adm-bar"><h2>Clubs &amp; Countries</h2><button class="btn" id="add">+ Add club or country</button></div>' + group('Clubs', 'club') + group('Countries', 'country');
    const fields = [{ name: 'name', label: 'Name', required: true, max: 60 }, { name: 'type', label: 'Type', type: 'select', options: [{ value: 'club', label: 'Club' }, { value: 'country', label: 'Country' }] }];
    $('#add').addEventListener('click', () => formModal({ title: 'Add club or country', fields, values: { type: 'club' }, onSubmit: async (v) => { await Store.saveTeam(v); toast('Added'); } }));
    $('#panel').addEventListener('click', async (e) => {
      const ed = e.target.closest('[data-e]'), dl = e.target.closest('[data-d]');
      if (ed) { const t = data.teams.find((x) => x.name === ed.dataset.e); formModal({ title: 'Edit', fields, values: t, onSubmit: async (v) => { await Store.saveTeam(v, t.name); toast('Saved'); } }); }
      if (dl && await confirmDlg('Delete "' + dl.dataset.d + '"?', 'Products using it will simply have no club or country.')) { if (await guard(() => Store.deleteTeam(dl.dataset.d), 'Deleted')) reload(); }
    });
  }

  /* ------------------------------------------------------------ testimonials */
  function viewTestimonials() {
    const fields = [{ name: 'customer_name', label: 'Customer name', required: true, max: 60 }, { name: 'handle', label: 'Handle (optional)', max: 40, placeholder: '@username' }, { name: 'quote', label: 'Testimonial', type: 'textarea', required: true, max: 400 }, { name: 'image_url', label: 'Customer photo (optional)', type: 'image', help: 'Shown on the homepage Customer Spotlight. Use a photo you have permission to share.' }, { name: 'rating', label: 'Rating (1 to 5)', type: 'number', min: 1, max: 5 }, { name: 'sort_order', label: 'Display order', type: 'number', min: 0, max: 99 }];
    $('#panel').innerHTML = '<div class="adm-bar"><h2>Testimonials</h2><button class="btn" id="add">+ Add testimonial</button></div><p class="muted sm">Only publish real feedback from real customers.</p><div class="rows">' +
      data.testimonials.map((t) => '<div class="arow simple"><div><div class="t">' + esc(t.customer_name) + ' <span class="s">' + esc(t.handle || '') + ' · ' + t.rating + '/5</span></div><div class="s">' + esc(t.quote) + '</div></div><div class="acts" style="border:0;padding:0"><button class="btn btn-ghost btn-xs" data-e="' + esc(t.id) + '">Edit</button><button class="btn btn-ghost btn-xs" data-d="' + esc(t.id) + '" style="color:var(--danger)">Delete</button></div></div>').join('') + '</div>';
    $('#add').addEventListener('click', () => formModal({ title: 'Add testimonial', fields, values: { rating: 5, sort_order: data.testimonials.length + 1 }, onSubmit: async (v) => { if (!v.image_url) delete v.image_url; await Store.saveTestimonial(v); toast('Added'); } }));
    $('#panel').addEventListener('click', async (e) => {
      const ed = e.target.closest('[data-e]'), dl = e.target.closest('[data-d]');
      if (ed) { const t = data.testimonials.find((x) => x.id === ed.dataset.e); formModal({ title: 'Edit testimonial', fields, values: t, onSubmit: async (v) => { if (!v.image_url && !t.image_url) delete v.image_url; await Store.saveTestimonial({ ...v, id: t.id }); toast('Saved'); } }); }
      if (dl && await confirmDlg('Delete testimonial?', 'It will disappear from the homepage.')) { if (await guard(() => Store.deleteTestimonial(dl.dataset.d), 'Deleted')) reload(); }
    });
  }

  /* ------------------------------------------------------------ banners & promos */
  function settingsForm(html, onSave) {
    $('#panel').innerHTML = html;
    $('#sf').addEventListener('submit', async (e) => { e.preventDefault(); const b = $('#ss'); b.disabled = true; try { await onSave(); toast('Saved. Changes are live on the website.'); data = await Store.load(); } catch (err) { toast(err.message || String(err), 'err'); } b.disabled = false; });
  }
  const fld = (id, label, v, extra) => '<label class="field"><span>' + label + '</span><input id="' + id + '" value="' + esc(v) + '" ' + (extra || '') + '></label>';
  function viewSite() {
    const s = data.settings; let heroImg = s.hero_image || '', aboutImg = s.about_image || '', vipImg = s.vip_card_image || '';
    settingsForm('<div class="adm-bar"><h2>Banners &amp; Promos</h2></div><form id="sf" class="rows">' +
      '<div class="section-box"><h3>Announcement bar</h3><label class="switch"><input type="checkbox" id="an_on"' + (s.announcement_enabled ? ' checked' : '') + '> Show announcement bar</label>' + fld('an_t', 'Text', s.announcement_text, 'maxlength="140"') + '</div>' +
      '<div class="section-box"><h3>Homepage hero</h3>' + fld('h_e', 'Small line above headline', s.hero_eyebrow, 'maxlength="40"') + fld('h_h', 'Headline', s.hero_headline, 'maxlength="80"') + fld('h_s', 'Supporting text', s.hero_subtext, 'maxlength="160"') + fld('h_c', 'Button label', s.hero_cta, 'maxlength="24"') +
      '<div class="field"><span>Background image (optional)</span><div class="hero-prev" id="hp"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn btn-ghost btn-xs" style="cursor:pointer">Upload image<input type="file" id="hf" accept="image/jpeg,image/png,image/webp" hidden></label><button type="button" class="btn btn-ghost btn-xs" id="hr">Remove image</button></div><span class="hint">Use a wide, high-quality photo. Dark photos work best with the white headline.</span></div></div>' +
      '<div class="section-box"><h3>About ODG picture</h3><div class="field"><div class="hero-prev" id="abp" style="max-width:260px;aspect-ratio:1/1"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn btn-ghost btn-xs" style="cursor:pointer">Upload image<input type="file" id="abf" accept="image/jpeg,image/png,image/webp" hidden></label><button type="button" class="btn btn-ghost btn-xs" id="abr">Remove image</button></div><span class="hint">Square photo shown under the About ODG text on the homepage.</span></div></div>' +
      '<div class="section-box"><h3>VIP card photo</h3><div class="field"><div class="hero-prev" id="vcp" style="max-width:200px;aspect-ratio:3/4"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn btn-ghost btn-xs" style="cursor:pointer">Upload image<input type="file" id="vcf" accept="image/jpeg,image/png,image/webp" hidden></label><button type="button" class="btn btn-ghost btn-xs" id="vcr">Remove image</button></div><span class="hint">Standing (portrait) photo of your VIP thank-you card, shown in the VIP section.</span></div></div>' +
      '<div class="section-box"><h3>Promotion banner</h3><label class="switch"><input type="checkbox" id="pr_on"' + (s.promo_enabled ? ' checked' : '') + '> Show promotion banner</label>' + fld('pr_t', 'Title', s.promo_title, 'maxlength="60"') + fld('pr_x', 'Text', s.promo_text, 'maxlength="160"') + fld('pr_b', 'Button label', s.promo_button, 'maxlength="24"') + fld('pr_l', 'Button link', s.promo_link, 'maxlength="300" placeholder="shop.html?category=retro"') + '</div>' +
      '<button class="btn btn-lg" id="ss">Save banners</button></form>', async () => {
      await Store.saveSettings({ announcement_enabled: $('#an_on').checked, announcement_text: $('#an_t').value.trim(), hero_eyebrow: $('#h_e').value.trim(), hero_headline: $('#h_h').value.trim(), hero_subtext: $('#h_s').value.trim(), hero_cta: $('#h_c').value.trim(), hero_image: heroImg, about_image: aboutImg, vip_card_image: vipImg, promo_enabled: $('#pr_on').checked, promo_title: $('#pr_t').value.trim(), promo_text: $('#pr_x').value.trim(), promo_button: $('#pr_b').value.trim(), promo_link: $('#pr_l').value.trim() });
    });
    const paint = () => { $('#hp').style.backgroundImage = imgUrl(heroImg) ? 'url("' + heroImg.replace(/"/g, '%22') + '")' : 'none'; $('#hp').textContent = imgUrl(heroImg) ? '' : ' Using the default ODG artwork'; $('#hp').style.cssText += ';display:grid;place-items:center;color:#777;font-size:.85rem'; };
    paint();
    $('#hf').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; toast('Uploading…'); try { heroImg = await Store.uploadImage(f, { max: 1800, quality: 0.8 }); paint(); toast('Image ready. Press Save banners.'); } catch (err) { toast(err.message, 'err'); } });
    $('#hr').addEventListener('click', () => { heroImg = ''; paint(); });
    const slot = (id, get, set) => {
      const pv = () => { const u = imgUrl(get()); const el = $('#' + id + 'p'); el.style.backgroundImage = u ? 'url("' + u.replace(/"/g, '%22') + '")' : 'none'; el.style.display = 'grid'; el.style.placeItems = 'center'; el.style.color = '#777'; el.style.fontSize = '.85rem'; el.textContent = u ? '' : 'No picture yet'; };
      pv();
      $('#' + id + 'f').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; toast('Uploading…'); try { set(await Store.uploadImage(f, { max: 1200, quality: 0.82 })); pv(); toast('Image ready. Press Save banners.'); } catch (err) { toast(err.message, 'err'); } });
      $('#' + id + 'r').addEventListener('click', () => { set(''); pv(); });
    };
    slot('ab', () => aboutImg, (v) => { aboutImg = v; });
    slot('vc', () => vipImg, (v) => { vipImg = v; });
  }

  /* ------------------------------------------------------------ settings */
  function normWa(v) { let d = String(v || '').replace(/\D/g, ''); if (/^0\d{10}$/.test(d)) d = '234' + d.slice(1); return d; }
  function viewSettings() {
    const s = data.settings;
    settingsForm('<div class="adm-bar"><h2>Settings</h2></div><form id="sf" class="rows">' +
      '<div class="section-box"><h3>WhatsApp orders</h3><label class="field"><span>Store WhatsApp number</span><input id="wa" inputmode="tel" value="' + esc(s.whatsapp_number) + '" placeholder="2348012345678"><span class="hint">Use the international format without + or spaces (e.g. 2348012345678). A Nigerian number starting with 0 is converted automatically. Orders from the cart and product pages are sent to this number.</span></label><p class="muted sm" id="wap"></p><button type="button" class="btn btn-ghost btn-xs" id="wat" style="justify-self:start">Test WhatsApp link</button></div>' +
      '<div class="section-box"><h3>Social links</h3>' + fld('ig', 'Instagram URL', s.instagram_url, 'type="url" placeholder="https://instagram.com/yourpage"') + fld('tt', 'TikTok URL', s.tiktok_url, 'type="url" placeholder="https://tiktok.com/@yourpage"') + fld('xx', 'X (Twitter) URL', s.x_url, 'type="url"') + fld('fb', 'Facebook URL', s.facebook_url, 'type="url"') + fld('em', 'Contact email', s.email, 'type="email"') + '</div>' +
      '<div class="section-box"><h3>Sizes &amp; VIP card</h3>' + fld('sz', 'Available sizes (comma separated)', (s.sizes || []).join(', '), 'maxlength="80"') + '<span class="hint">These appear as options when adding or editing jerseys.</span>' + fld('vp', 'VIP card discount (%)', s.vip_discount, 'type="number" min="1" max="90"') + '</div>' +
      '<button class="btn btn-lg" id="ss">Save settings</button></form>' +
      '<form class="section-box" id="pwf" style="margin-top:1rem"><h3>Change admin password</h3><label class="field"><span>New password (min 8 characters)</span><input id="np" type="password" minlength="8" autocomplete="new-password"></label><button class="btn btn-ghost" style="justify-self:start">Update password</button></form>', async () => {
      const wa = normWa($('#wa').value); if (wa && (wa.length < 8 || wa.length > 15)) throw new Error('That WhatsApp number does not look right.');
      const sizes = $('#sz').value.split(',').map((x) => x.trim().toUpperCase()).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i);
      if (!sizes.length) throw new Error('Add at least one size.');
      const url = (id) => { const v = $('#' + id).value.trim(); if (v && !/^https?:\/\//i.test(v)) throw new Error('Links must start with https://'); return v; };
      await Store.saveSettings({ whatsapp_number: wa, instagram_url: url('ig'), tiktok_url: url('tt'), x_url: url('xx'), facebook_url: url('fb'), email: $('#em').value.trim(), sizes, vip_discount: Math.min(90, Math.max(1, Number($('#vp').value) || 10)) });
      $('#wa').value = wa; $('#wap').textContent = wa ? 'Customers will be sent to wa.me/' + wa : '';
    });
    const prev = () => { const w = normWa($('#wa').value); $('#wap').textContent = w ? 'Customers will be sent to wa.me/' + w : 'No number set yet: WhatsApp checkout is disabled until you add one.'; };
    $('#wa').addEventListener('input', prev); prev();
    $('#wat').addEventListener('click', () => { const w = normWa($('#wa').value); if (!w) return toast('Enter a number first', 'err'); window.open('https://wa.me/' + w + '?text=' + encodeURIComponent('Test message from ODG JERSEYS admin'), '_blank', 'noopener'); });
    $('#pwf').addEventListener('submit', async (e) => { e.preventDefault(); const v = $('#np').value; if (v.length < 8) return toast('Use at least 8 characters', 'err'); if (await guard(() => Store.updatePassword(v), 'Password updated')) $('#np').value = ''; });
  }

  start();
})();

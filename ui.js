/*
  Shared UI: helpers, placeholder jersey artwork, header/footer, cart, WhatsApp checkout.
  Exposes everything on window.ODG.
*/
(function () {
  const Store = window.Store;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const naira = (n) => '₦' + Number(n || 0).toLocaleString('en-NG');
  // Only allow http(s) / relative links coming from the database (blocks javascript: URLs)
  const safeUrl = (u) => {
    if (!u) return '#';
    try { const x = new URL(u, location.href); return /^https?:$/.test(x.protocol) ? (/^https?:/i.test(u) ? x.href : u) : '#'; } catch (e) { return '#'; }
  };
  const imgUrl = (u) => (/^(https?:\/\/|data:image\/)/i.test(u || '') ? u : '');
  const enc = encodeURIComponent;
  const hash = (str) => { let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return Math.abs(h); };
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };
  function params() {
    const out = {};
    const read = (s) => { new URLSearchParams(s).forEach((v, k) => { out[k] = v; }); };
    read(location.search);
    const h = location.hash.replace(/^#\??/, '');
    if (h.includes('=')) read(h);
    return out;
  }

  /* ------------------------------------------------------------------ placeholder (shown until a real photo is uploaded) */
  const svgUrl = (svg) => 'data:image/svg+xml;charset=utf-8,' + enc(svg);
  const WATERMARK = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 375"><defs><radialGradient id="g" cx="50%" cy="48%" r="60%"><stop offset="0" stop-color="#22d566" stop-opacity=".2"/><stop offset="1" stop-color="#070d09" stop-opacity="0"/></radialGradient></defs><rect width="300" height="375" fill="#070d09"/><rect width="300" height="375" fill="url(#g)"/><text x="150" y="176" text-anchor="middle" font-family="Verdana,Arial Black,sans-serif" font-weight="700" font-size="34" letter-spacing="6" fill="#fff" fill-opacity=".13">ODG</text><text x="150" y="214" text-anchor="middle" font-family="Verdana,Arial Black,sans-serif" font-weight="700" font-size="34" letter-spacing="6" fill="#fff" fill-opacity=".13">JERSEYS</text></svg>');
  function productImages(p) {
    const real = (p.images || []).map(imgUrl).filter(Boolean);
    return real.length ? real : [WATERMARK];
  }

  /* ------------------------------------------------------------------ toasts & modals */
  function toast(msg, type) {
    let box = $('#toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const t = document.createElement('div');
    t.className = 'toast' + (type ? ' ' + type : '');
    t.textContent = msg; box.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3200);
  }
  function modal(html, opts) {
    const o = opts || {};
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML = '<div class="modal-back"></div><div class="modal' + (o.wide ? ' wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.label || 'Dialog') + '">' + html + '</div>';
    document.body.appendChild(wrap);
    document.body.classList.add('no-scroll');
    const prev = document.activeElement;
    const api = {
      el: wrap, $: (s) => $(s, wrap), $$: (s) => $$(s, wrap),
      close() { wrap.remove(); if (!$('.modal-wrap')) document.body.classList.remove('no-scroll'); document.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); if (o.onClose) o.onClose(); }
    };
    function onKey(e) { if (e.key === 'Escape' && wrap === $$('.modal-wrap').pop()) api.close(); }
    document.addEventListener('keydown', onKey);
    wrap.querySelector('.modal-back').addEventListener('click', () => api.close());
    wrap.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) api.close(); });
    const first = wrap.querySelector('input,select,textarea,button:not([data-close])');
    if (first) setTimeout(() => first.focus(), 30);
    return api;
  }
  function confirmDialog(title, text, okLabel) {
    return new Promise((resolve) => {
      let done = false;
      const m = modal('<h3>' + esc(title) + '</h3><p class="muted">' + esc(text) + '</p><div class="modal-actions"><button class="btn btn-ghost" data-close>Cancel</button><button class="btn btn-danger" id="cfOk">' + esc(okLabel || 'Delete') + '</button></div>', { label: title, onClose: () => { if (!done) resolve(false); } });
      m.$('#cfOk').addEventListener('click', () => { done = true; resolve(true); m.close(); });
    });
  }
  function askName() {
    return new Promise((resolve) => {
      let done = false;
      const m = modal('<h3>Who is this order for?</h3><p class="muted">We’ll include your name in the WhatsApp message.</p><form id="nameForm"><label class="field"><span>Your name</span><input id="nameIn" required maxlength="60" autocomplete="name" value="' + esc(store.get('odg_name', '')) + '"></label><div class="modal-actions"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button class="btn" type="submit">Continue to WhatsApp</button></div></form>', { label: 'Your name', onClose: () => { if (!done) resolve(null); } });
      m.$('#nameForm').addEventListener('submit', (e) => {
        e.preventDefault(); const v = m.$('#nameIn').value.trim(); if (!v) return;
        store.set('odg_name', v); done = true; resolve(v); m.close();
      });
    });
  }

  /* ------------------------------------------------------------------ state */
  const state = { data: null, byId: {}, bySlug: {} };
  const catName = (slug) => { const c = (state.data.categories || []).find((x) => x.slug === slug); return c ? c.name : slug; };
  const productUrl = (p) => 'product.html?slug=' + enc(p.slug);
  const waNumber = () => String((state.data && state.data.settings.whatsapp_number) || '').replace(/\D/g, '');
  const waLink = (text) => 'https://wa.me/' + waNumber() + '?text=' + enc(text);
  function openWhatsApp(text) {
    if (!waNumber()) { toast('The store WhatsApp number has not been set yet.', 'err'); return false; }
    const url = waLink(text);
    const w = window.open(url, '_blank');
    if (w) { try { w.opener = null; } catch (e) { /* ignore */ } } else location.href = url; // popup blocked: continue in this tab
    return true;
  }

  /* ------------------------------------------------------------------ cart */
  const CART_KEY = 'odg_cart_v1';
  const Cart = {
    items: store.get(CART_KEY, []).filter((i) => i && i.id && i.size && i.qty > 0),
    save() { store.set(CART_KEY, this.items); this.render(); },
    key(i) { return i.id + '|' + i.size; },
    add(id, size, qty) {
      const ex = this.items.find((i) => i.id === id && i.size === size);
      if (ex) ex.qty = Math.min(20, ex.qty + qty); else this.items.push({ id, size, qty: Math.min(20, qty) });
      this.save();
    },
    setQty(key, qty) { const it = this.items.find((i) => this.key(i) === key); if (!it) return; it.qty = Math.max(1, Math.min(20, qty)); this.save(); },
    setSize(key, size) {
      const it = this.items.find((i) => this.key(i) === key); if (!it) return;
      const other = this.items.find((i) => i.id === it.id && i.size === size && i !== it);
      if (other) { other.qty = Math.min(20, other.qty + it.qty); this.items = this.items.filter((i) => i !== it); } else it.size = size;
      this.save();
    },
    remove(key) { this.items = this.items.filter((i) => this.key(i) !== key); this.save(); },
    clear() { this.items = []; this.save(); },
    lines() {
      return this.items.map((i) => {
        const p = state.byId[i.id];
        return { ...i, key: this.key(i), product: p, ok: !!p && !p.sold_out && (p.sizes || []).includes(i.size) };
      });
    },
    totals() {
      const ls = this.lines().filter((l) => l.ok);
      return { count: this.items.reduce((n, i) => n + i.qty, 0), subtotal: ls.reduce((n, l) => n + l.product.price * l.qty, 0), valid: ls };
    },
    message(name) {
      const t = this.totals();
      const lines = t.valid.map((l, n) => (n + 1) + '. ' + l.product.name + '\n   Size: ' + l.size + ' | Qty: ' + l.qty + ' | ' + naira(l.product.price) + ' each = ' + naira(l.product.price * l.qty));
      return 'Hello ODG JERSEYS! 👋 I’d like to place an order.\n\n*Name:* ' + name + '\n\n*Order:*\n' + lines.join('\n') + '\n\n*Total:* ' + naira(t.subtotal) + '\n\nPlease confirm availability, delivery and payment details. Thank you!';
    },
    open() { $('#drawer').classList.add('open'); $('#drawerBack').classList.add('open'); $('#drawer').setAttribute('aria-hidden', 'false'); document.body.classList.add('no-scroll'); },
    close() { $('#drawer').classList.remove('open'); $('#drawerBack').classList.remove('open'); $('#drawer').setAttribute('aria-hidden', 'true'); if (!$('.modal-wrap')) document.body.classList.remove('no-scroll'); },
    render() {
      const countEl = $('#cartCount');
      const t = this.totals();
      if (countEl) { countEl.textContent = t.count; }
      const body = $('#drawerBody'); if (!body) return;
      const ls = this.lines();
      $('#drawerTitle').textContent = 'Your Cart' + (t.count ? ' (' + t.count + ')' : '');
      if (!ls.length) {
        body.innerHTML = '<div class="empty"><p class="empty-t">Your cart is empty</p><p class="muted">Pick a jersey and a size to get started.</p><a class="btn" href="shop.html">Browse jerseys</a></div>';
        $('#drawerFoot').hidden = true; return;
      }
      $('#drawerFoot').hidden = false;
      body.innerHTML = ls.map((l) => {
        const p = l.product;
        if (!p) return '<div class="cart-line off"><div class="cl-info"><strong>Item no longer available</strong><button class="link" data-act="rm" data-key="' + esc(l.key) + '">Remove</button></div></div>';
        const sizes = (p.sizes || []).map((s) => '<option' + (s === l.size ? ' selected' : '') + '>' + esc(s) + '</option>').join('');
        const note = !l.ok ? '<p class="cl-note">' + (p.sold_out ? 'Sold out' : 'This size is no longer available') + ': not included in your total.</p>' : '';
        return '<div class="cart-line' + (l.ok ? '' : ' off') + '"><a href="' + productUrl(p) + '" class="cl-img"><img src="' + esc(productImages(p)[0]) + '" alt="" width="72" height="90"></a>' +
          '<div class="cl-info"><a class="cl-name" href="' + productUrl(p) + '">' + esc(p.name) + '</a><div class="cl-row"><label class="sr">Size</label><select class="mini-sel" data-act="size" data-key="' + esc(l.key) + '" aria-label="Size for ' + esc(p.name) + '">' + sizes + '</select>' +
          '<div class="qty" role="group" aria-label="Quantity"><button data-act="dec" data-key="' + esc(l.key) + '" aria-label="Decrease quantity">−</button><span>' + l.qty + '</span><button data-act="inc" data-key="' + esc(l.key) + '" aria-label="Increase quantity">+</button></div></div>' + note + '</div>' +
          '<div class="cl-side"><span class="price">' + naira(p.price * l.qty) + '</span>' + (l.qty > 1 ? '<span class="muted sm">' + naira(p.price) + ' each</span>' : '') + '<button class="link" data-act="rm" data-key="' + esc(l.key) + '">Remove</button></div></div>';
      }).join('');
      $('#bonusText').textContent = 'Your package will contain a VIP Thank You Card with a QR code for ' + (Number(state.data.settings.vip_discount) || 10) + '% OFF your next purchase.';
      $('#sumSub').textContent = naira(t.subtotal);
      $('#sumTotal').textContent = naira(t.subtotal);
      $('#checkoutBtn').disabled = t.valid.length === 0;
    }
  };

  function mountCart() {
    const back = document.createElement('div'); back.id = 'drawerBack'; back.className = 'drawer-back';
    const d = document.createElement('aside'); d.id = 'drawer'; d.className = 'drawer'; d.setAttribute('aria-hidden', 'true'); d.setAttribute('aria-label', 'Shopping cart');
    d.innerHTML = '<div class="drawer-head"><h2 id="drawerTitle">Your Cart</h2><button class="icon-btn" id="drawerClose" aria-label="Close cart">' + ICONS.x + '</button></div>' +
      '<div class="drawer-body" id="drawerBody"></div>' +
      '<form class="drawer-foot" id="drawerFoot" hidden><div class="bonus"><b>\uD83C\uDF81 Bonus Included</b><p id="bonusText"></p></div>' +
      '<div class="sum"><span>Subtotal</span><span id="sumSub"></span></div><div class="sum total"><span>Total</span><span id="sumTotal" class="price"></span></div>' +
      '<label class="field"><span>Your name</span><input id="coName" required maxlength="60" autocomplete="name" placeholder="e.g. Tunde Adeyemi"></label>' +
      '<button class="btn btn-wa btn-lg btn-block" id="checkoutBtn" type="submit"><span>Order via WhatsApp</span><span aria-hidden="true">\u2197</span></button>' +
      '<p class="muted sm">You\u2019ll be redirected to WhatsApp with your order details. Delivery and payment are confirmed with you in the chat. No payment is taken on this website.</p>' +
      '<button class="link center" type="button" id="clearCart">Clear cart</button></form>';
    document.body.append(back, d);
    $('#coName').value = store.get('odg_name', '');
    back.addEventListener('click', () => Cart.close());
    $('#drawerClose').addEventListener('click', () => Cart.close());
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#drawer').classList.contains('open') && !$('.modal-wrap')) Cart.close(); });
    $('#clearCart').addEventListener('click', () => Cart.clear());
    d.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const key = b.dataset.key; const it = Cart.items.find((i) => Cart.key(i) === key);
      if (b.dataset.act === 'inc' && it) Cart.setQty(key, it.qty + 1);
      if (b.dataset.act === 'dec' && it) { if (it.qty > 1) Cart.setQty(key, it.qty - 1); else Cart.remove(key); }
      if (b.dataset.act === 'rm') Cart.remove(key);
    });
    d.addEventListener('change', (e) => { const s = e.target.closest('[data-act="size"]'); if (s) Cart.setSize(s.dataset.key, s.value); });
    $('#drawerFoot').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('#coName').value.trim();
      if (!name) { $('#coName').focus(); return; }
      if (!Cart.totals().valid.length) return;
      store.set('odg_name', name);
      openWhatsApp(Cart.message(name));
    });
  }

  /* ------------------------------------------------------------------ icons */
  const ICONS = {
    bag: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 016 0v2"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
    menu: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    wa: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 00-8.46 15.04L2 22l5.1-1.55A9.9 9.9 0 1012.04 2zm0 1.8a8.1 8.1 0 11-4.2 15.03l-.3-.18-3 .9.92-2.93-.2-.31A8.1 8.1 0 0112.04 3.8zm-3.1 3.9c-.2 0-.5.07-.75.35-.25.27-.97.95-.97 2.3s1 2.67 1.13 2.85c.14.18 1.93 3.07 4.77 4.18 2.36.93 2.84.75 3.35.7.52-.05 1.66-.68 1.9-1.33.23-.65.23-1.2.16-1.33-.07-.12-.25-.2-.52-.33-.28-.14-1.66-.82-1.9-.91-.26-.1-.45-.14-.63.14-.18.27-.72.9-.88 1.09-.16.18-.32.2-.6.07-.27-.14-1.17-.43-2.22-1.37-.82-.73-1.37-1.64-1.53-1.91-.16-.28-.02-.43.12-.56.12-.12.28-.32.41-.48.14-.16.18-.27.28-.46.09-.18.04-.34-.02-.48-.07-.14-.63-1.52-.86-2.08-.23-.55-.46-.47-.63-.48h-.54z"/></svg>',
    tag: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.5" cy="8.5" r="1.4"/></svg>',
    shield: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 4.5-3.2 7.6-8 9-4.8-1.4-8-4.5-8-9V6l8-3z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>',
    chat: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4V5z"/><path d="M8 9.5h8M8 12.5h5"/></svg>',
    star: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2 6.3 20.3l1.2-6.4L2.8 9.5l6.4-.8L12 2.8z"/></svg>'
  };

  /* ------------------------------------------------------------------ header / footer */
  function renderHeader() {
    const page = document.body.dataset.page || ((document.querySelector('[data-page]') || { dataset: {} }).dataset.page) || '';
    const link = (href, label, key) => '<a href="' + href + '"' + (page === key ? ' class="active" aria-current="page"' : '') + '>' + label + '</a>';
    const h = document.createElement('header');
    h.className = 'site-header';
    h.innerHTML = '<div class="announce" id="announce" hidden></div><div class="bar container">' +
      '<a class="logo" href="index.html" aria-label="ODG JERSEYS home"><span class="logo-mark">ODG</span><span class="logo-word">JERSEYS</span></a>' +
      '<nav class="nav" id="nav" aria-label="Main">' + link('index.html', 'Home', 'home') + link('shop.html', 'Shop', 'shop') + link('about.html', 'About', 'about') + link('contact.html', 'Contact', 'contact') + '</nav>' +
      '<div class="bar-actions"><button class="icon-btn menu-btn" id="menuBtn" aria-label="Open menu" aria-expanded="false">' + ICONS.menu + '</button>' +
      '<button class="cart-pill" id="cartBtn" aria-label="Open cart">Cart <span class="cart-count" id="cartCount">0</span></button></div></div>';
    document.body.prepend(h);
    $('#cartBtn').addEventListener('click', () => Cart.open());
    $('#menuBtn').addEventListener('click', (e) => {
      const open = h.classList.toggle('menu-open');
      e.currentTarget.setAttribute('aria-expanded', open); e.currentTarget.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    $('#nav').addEventListener('click', (e) => { if (e.target.closest('a')) h.classList.remove('menu-open'); });
  }
  function renderAnnounce(s) {
    const a = $('#announce'); if (!a) return;
    if (s.announcement_enabled && s.announcement_text) { a.textContent = s.announcement_text; a.hidden = false; } else a.hidden = true;
  }
  function renderFooter(s) {
    const socials = [['Instagram', s.instagram_url], ['TikTok', s.tiktok_url], ['X', s.x_url], ['Facebook', s.facebook_url]].filter((x) => x[1] && safeUrl(x[1]) !== '#');
    const f = document.createElement('footer');
    f.className = 'site-footer';
    f.innerHTML = '<div class="container foot-grid"><div class="foot-brand"><a class="logo" href="index.html" aria-label="ODG JERSEYS home"><span class="logo-mark">ODG</span><span class="logo-word">JERSEYS</span></a>' +
      '<p class="muted">Your Plug for Premium &amp; Affordable Jerseys.</p></div>' +
      '<div><h4>Shop</h4><ul><li><a href="shop.html?category=current">Current Jerseys</a></li><li><a href="shop.html?category=retro">Retro Jerseys</a></li><li><a href="shop.html?category=national">National Team Jerseys</a></li><li><a href="shop.html?category=training">Training Jerseys</a></li></ul></div>' +
      '<div><h4>ODG</h4><ul><li><a href="about.html">About</a></li><li><a href="contact.html">Contact</a></li><li><a href="index.html#vip">VIP Card</a></li></ul></div>' +
      '<div><h4>Connect</h4><ul>' + (waNumber() ? '<li><a href="' + waLink('Hi ODG JERSEYS!') + '" target="_blank" rel="noopener">WhatsApp</a></li>' : '') +
      socials.map((x) => '<li><a href="' + esc(safeUrl(x[1])) + '" target="_blank" rel="noopener me">' + x[0] + '</a></li>').join('') +
      (s.email ? '<li><a href="mailto:' + esc(s.email) + '">' + esc(s.email) + '</a></li>' : '') + '</ul></div></div>' +
      '<div class="container foot-base"><span>© ' + new Date().getFullYear() + ' ODG JERSEYS. All rights reserved.</span><a href="admin.html" class="muted">Admin</a></div>';
    document.body.appendChild(f);
    if (waNumber()) {
      const a = document.createElement('a');
      a.className = 'wa-float'; a.href = waLink('Hi ODG JERSEYS! I have a question.'); a.target = '_blank'; a.rel = 'noopener';
      a.setAttribute('aria-label', 'Chat with us on WhatsApp'); a.innerHTML = ICONS.wa.replace('width="20" height="20"', 'width="28" height="28"');
      document.body.appendChild(a);
    }
  }

  /* ------------------------------------------------------------------ product card + size picker */
  const catShort = (slug) => catName(slug).replace(/\s*jerseys?$/i, '');
  function cardHTML(p) {
    let tags = p.sold_out ? [] : [p.is_new && 'New', p.is_best_seller && 'Best Seller'].filter(Boolean);
    const badges = (p.sold_out ? '<span class="badge out">Sold Out</span>' : '') + tags.map((t) => '<span class="badge">' + esc(t) + '</span>').join('');
    const desc = String(p.description || '').trim();
    return '<article class="card' + (p.sold_out ? ' is-out' : '') + '" data-id="' + esc(p.id) + '">' +
      '<a class="card-img" href="' + productUrl(p) + '" aria-label="' + esc(p.name) + '"><img src="' + esc(productImages(p)[0]) + '" alt="' + esc(p.name) + ' jersey" width="480" height="528" loading="lazy" decoding="async">' + (badges ? '<div class="badges">' + badges + '</div>' : '') + '</a>' +
      '<div class="card-body"><p class="card-cat">' + esc(catShort(p.category)) + '</p>' +
      '<h3 class="card-name"><a href="' + productUrl(p) + '">' + esc(p.name) + '</a></h3>' +
      (desc ? '<p class="card-desc">' + esc(desc) + '</p>' : '') +
      '<p class="card-perk">\u2713 Free VIP discount card included</p>' +
      '<div class="card-foot"><span class="price">' + naira(p.price) + '</span><button class="plus" data-add aria-label="Choose a size for ' + esc(p.name) + '"' + (p.sold_out ? ' disabled' : '') + '>+</button></div></div></article>';
  }
  function orderOne(p, size, qty) {
    return askName().then((name) => {
      if (!name) return false;
      return openWhatsApp('Hello ODG JERSEYS! \uD83D\uDC4B I\u2019d like to order:\n\n*Name:* ' + name + '\n\n*Jersey:* ' + p.name + '\n*Size:* ' + size + '\n*Quantity:* ' + qty + '\n*Price:* ' + naira(p.price) + ' each\n*Total:* ' + naira(p.price * qty) + '\n\nPlease confirm availability, delivery and payment details. Thank you!');
    });
  }
  function openSizePicker(p) {
    let size = '', qty = 1;
    const m = modal('<button class="modal-x" data-close aria-label="Close">' + ICONS.x + '</button><div class="sizepick">' +
      '<div class="sp-top"><img src="' + esc(productImages(p)[0]) + '" alt="" width="72" height="80"><div><p class="sp-eyebrow">Select your size</p><h3>' + esc(p.name) + '</h3><p class="price">' + naira(p.price) + '</p></div></div>' +
      '<div class="sizes" id="spSizes" role="radiogroup" aria-label="Size">' + (p.sizes || []).map((s) => '<button type="button" class="size" role="radio" aria-checked="false" data-s="' + esc(s) + '">' + esc(s) + '</button>').join('') + '</div>' +
      '<div class="sp-qty"><span>Quantity</span><div class="qty" role="group" aria-label="Quantity"><button type="button" id="spDec" aria-label="Decrease quantity">\u2212</button><span id="spQ">1</span><button type="button" id="spInc" aria-label="Increase quantity">+</button></div></div>' +
      '<button class="btn btn-wa btn-block" id="spWa"><span>Order on WhatsApp</span><span aria-hidden="true">\u2197</span></button>' +
      '<button class="btn btn-ghost btn-block" id="spAdd" style="justify-content:center">Add to cart</button></div>', { label: 'Select your size' });
    const need = () => { if (size) return false; const b = m.$('#spSizes'); b.classList.remove('need'); void b.offsetWidth; b.classList.add('need'); toast('Pick a size first', 'err'); return true; };
    m.$('#spSizes').addEventListener('click', (e) => {
      const b = e.target.closest('.size'); if (!b) return; size = b.dataset.s;
      m.$$('.size').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
    });
    const setQ = (n) => { qty = Math.max(1, Math.min(20, n)); m.$('#spQ').textContent = qty; };
    m.$('#spDec').addEventListener('click', () => setQ(qty - 1));
    m.$('#spInc').addEventListener('click', () => setQ(qty + 1));
    m.$('#spAdd').addEventListener('click', () => { if (need()) return; Cart.add(p.id, size, qty); toast(p.name + ' (' + size + ') added to cart'); m.close(); });
    m.$('#spWa').addEventListener('click', () => { if (need()) return; const sz = size, q = qty; m.close(); orderOne(p, sz, q); });
  }
  function bindCards(root) {
    root.addEventListener('click', (e) => {
      const card = e.target.closest('.card'); if (!card) return;
      if (e.target.closest('[data-add]')) { const p = state.byId[card.dataset.id]; if (p && !p.sold_out) openSizePicker(p); }
    });
  }
  const skeletons = (n) => Array.from({ length: n }, () => '<div class="card sk"><div class="card-img"></div><div class="card-body"><i></i><i></i><i></i></div></div>').join('');

  /* ------------------------------------------------------------------ SEO helper */
  function setMeta(o) {
    if (o.title) document.title = o.title;
    const set = (sel, attr, val) => { let el = $(sel); if (!el) { el = document.createElement(sel.startsWith('link') ? 'link' : 'meta'); const m = /\[(\w+)="([^"]+)"\]/.exec(sel); el.setAttribute(m[1], m[2]); document.head.appendChild(el); } el.setAttribute(attr, val); };
    if (o.description) { set('meta[name="description"]', 'content', o.description); set('meta[property="og:description"]', 'content', o.description); }
    if (o.title) set('meta[property="og:title"]', 'content', o.title);
    if (o.image && /^https?:/.test(o.image)) set('meta[property="og:image"]', 'content', o.image);
    const base = (window.ODG_CONFIG && window.ODG_CONFIG.SITE_URL) || '';
    if (base && o.path) { set('link[rel="canonical"]', 'href', base + '/' + o.path); set('meta[property="og:url"]', 'content', base + '/' + o.path); }
    if (o.jsonld) { let s = $('#jsonld'); if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'jsonld'; document.head.appendChild(s); } s.textContent = JSON.stringify(o.jsonld); }
  }

  /* ------------------------------------------------------------------ boot */
  async function boot() {
    renderHeader();
    mountCart();
    try {
      await Store.init();
      state.data = await Store.load();
    } catch (e) {
      const m = $('main') || document.body;
      m.insertAdjacentHTML('afterbegin', '<div class="container"><div class="notice err"><strong>We couldn’t load the store.</strong> ' + esc(e.message || e) + '</div></div>');
      throw e;
    }
    state.byId = {}; state.bySlug = {};
    state.data.products.forEach((p) => { state.byId[p.id] = p; state.bySlug[p.slug] = p; });
    renderAnnounce(state.data.settings);
    renderFooter(state.data.settings);
    Cart.render();
    return state.data;
  }

  const trustHTML = () => [
    [ICONS.tag, 'Affordable Prices', 'Premium-looking jerseys priced for real life.'],
    [ICONS.shield, 'Quality You Can Feel', 'Comfortable, breathable fabric and a clean finish.'],
    [ICONS.chat, 'Reliable Customer Service', 'Real people on WhatsApp, ready to help.']
  ].map((t) => '<div class="trust-item">' + t[0] + '<div><h3>' + t[1] + '</h3><p>' + t[2] + '</p></div></div>').join('');

  window.ODG = {
    trustHTML,
    $, $$, esc, naira, safeUrl, imgUrl, enc, hash, store, params, toast, modal, confirm: confirmDialog, askName,
    svgUrl, WATERMARK, orderOne, openSizePicker, productImages, productUrl, catName, cardHTML, bindCards, skeletons,
    Cart, boot, state, openWhatsApp, waLink, waNumber, setMeta, ICONS
  };
})();

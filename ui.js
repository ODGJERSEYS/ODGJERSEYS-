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

  /* ------------------------------------------------------------------ placeholder jersey art */
  const KITS = {
    'Arsenal': ['#d71920', '#ffffff', 'sleeves'], 'Chelsea': ['#034694', '#ffffff', 'solid'],
    'Manchester United': ['#da291c', '#111111', 'solid'], 'Manchester City': ['#6cabdd', '#ffffff', 'solid'],
    'Liverpool': ['#c8102e', '#f6eb61', 'solid'], 'Barcelona': ['#a50044', '#004d98', 'stripes'],
    'Real Madrid': ['#f2f2f2', '#c9b16a', 'solid'], 'PSG': ['#0a2a5c', '#da291c', 'sash'],
    'Bayern Munich': ['#dc052d', '#ffffff', 'solid'], 'Juventus': ['#f2f2f2', '#111111', 'stripes'],
    'AC Milan': ['#c8102e', '#111111', 'stripes'], 'Inter Milan': ['#0068a8', '#111111', 'stripes'],
    'Nigeria': ['#0b8a3c', '#e8fbef', 'sleeves'], 'Ghana': ['#f5d000', '#ce1126', 'solid'],
    'Senegal': ['#f2f2f2', '#00853f', 'sleeves'], 'Brazil': ['#f9dd16', '#009c3b', 'sleeves'],
    'Argentina': ['#75aadb', '#ffffff', 'stripes'], 'France': ['#0a2a6b', '#ffffff', 'solid'],
    'England': ['#f2f2f2', '#1b2a5e', 'solid'], 'Germany': ['#f2f2f2', '#111111', 'solid'],
    'Portugal': ['#a50f2d', '#0b6b3a', 'solid'], 'Spain': ['#c60b1e', '#f1bf00', 'solid'],
    'Netherlands': ['#f36c21', '#111111', 'solid'], 'Italy': ['#0b5db3', '#ffffff', 'solid']
  };
  function kitFor(p) {
    const name = (p.name || '').toLowerCase();
    let k = KITS[p.team];
    if (!k) { const h = hash(p.team || p.name || 'odg') % 360; k = ['hsl(' + h + ',55%,38%)', '#f2f2f2', 'solid']; }
    let [main, sec, pat] = k;
    let retro = p.category === 'retro';
    if (p.category === 'training' || /training|pre-match/.test(name)) return { main: '#17191a', sec: main, pat: 'trim', retro: false };
    if (/\baway\b/.test(name)) { [main, sec] = [sec, main]; if (pat === 'sleeves') pat = 'solid'; }
    if (/\bthird\b/.test(name)) { main = '#141a2e'; sec = '#00C853'; pat = 'sash'; }
    if (retro && pat === 'solid') pat = 'hoops';
    return { main, sec, pat, retro };
  }
  const lum = (c) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(c);
    if (!m) return 0.2;
    const n = parseInt(m[1], 16); return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  };
  function jerseySVG(o) {
    const { main, sec, pat, retro } = o;
    const P = 'M110 30 L72 42 L26 82 L54 116 L84 98 L84 266 Q84 276 94 276 L206 276 Q216 276 216 266 L216 98 L246 116 L274 82 L228 42 L190 30 Q150 70 110 30 Z';
    let fill = '';
    if (pat === 'stripes') for (let i = 0; i < 7; i += 2) fill += '<rect x="' + (26 + i * 35.43) + '" y="20" width="35.43" height="270" fill="' + sec + '"/>';
    if (pat === 'hoops') for (let i = 1; i < 8; i += 2) fill += '<rect x="20" y="' + (30 + i * 32) + '" width="260" height="16" fill="' + sec + '"/>';
    if (pat === 'sleeves') fill += '<rect x="0" y="20" width="84" height="270" fill="' + sec + '"/><rect x="216" y="20" width="90" height="270" fill="' + sec + '"/>';
    if (pat === 'sash') fill += '<polygon points="84,150 84,200 216,120 216,70" fill="' + sec + '"/>';
    if (pat === 'trim') fill += '<rect x="0" y="20" width="84" height="270" fill="' + sec + '" opacity=".9"/><rect x="216" y="20" width="90" height="270" fill="' + sec + '" opacity=".9"/><rect x="84" y="236" width="132" height="10" fill="' + sec + '"/>';
    const inkColor = lum(main) > 0.6 ? '#111' : '#fff';
    const collar = retro
      ? '<path d="M110 30 L150 62 L190 30 L180 26 L150 48 L120 26 Z" fill="' + sec + '"/><path d="M150 62 L150 100" stroke="' + sec + '" stroke-width="3"/>'
      : '<path d="M110 30 Q150 70 190 30" fill="none" stroke="' + sec + '" stroke-width="7" stroke-linecap="round"/><path d="M110 30 Q150 70 190 30 Q150 52 110 30Z" fill="rgba(0,0,0,.28)"/>';
    let body = '';
    if (o.view === 'back') {
      body = '<text x="150" y="124" text-anchor="middle" font-family="Impact,\'Arial Narrow\',sans-serif" font-size="22" letter-spacing="4" fill="' + inkColor + '" opacity=".92">' + esc(o.name || 'ODG') + '</text>' +
        '<text x="150" y="214" text-anchor="middle" font-family="Impact,\'Arial Narrow\',sans-serif" font-size="96" fill="' + inkColor + '">' + esc(o.num) + '</text>';
    } else {
      body = '<circle cx="192" cy="82" r="8" fill="' + (lum(main) > 0.6 ? sec : '#fff') + '" opacity=".95"/>' +
        '<text x="120" y="86" text-anchor="middle" font-family="Impact,\'Arial Narrow\',sans-serif" font-size="9" letter-spacing="2" fill="' + inkColor + '" opacity=".7">ODG</text>';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 375">' +
      '<defs><radialGradient id="g" cx="50%" cy="46%" r="62%"><stop offset="0" stop-color="#00C853" stop-opacity=".22"/><stop offset="1" stop-color="#121212" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="s" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".25" stop-color="#000" stop-opacity="0"/><stop offset=".75" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>' +
      '<clipPath id="c"><path d="' + P + '"/></clipPath></defs>' +
      '<rect width="300" height="375" fill="#121212"/><rect width="300" height="375" fill="url(#g)"/>' +
      '<circle cx="150" cy="190" r="120" fill="none" stroke="#fff" stroke-opacity=".05" stroke-width="2"/>' +
      '<g transform="translate(0,34)"><ellipse cx="150" cy="292" rx="96" ry="9" fill="#000" opacity=".5"/>' +
      '<path d="' + P + '" fill="' + main + '"/><g clip-path="url(#c)">' + fill + '<rect x="20" y="20" width="266" height="270" fill="url(#s)"/>' +
      (retro ? '<rect x="20" y="20" width="266" height="270" fill="#7a5c2e" opacity=".10"/>' : '') + '</g>' +
      '<path d="' + P + '" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.5"/>' + collar + body + '</g></svg>';
  }
  const svgUrl = (svg) => 'data:image/svg+xml;charset=utf-8,' + enc(svg);
  function jerseyArt(p, view) {
    const k = kitFor(p);
    return svgUrl(jerseySVG({ ...k, view: view || 'front', num: [7, 9, 10, 11, 8, 4][hash(p.name || '') % 6], name: 'ODG' }));
  }
  function productImages(p) {
    const real = (p.images || []).map(imgUrl).filter(Boolean);
    return real.length ? real : [jerseyArt(p, 'front'), jerseyArt(p, 'back')];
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
    const w = window.open(url, '_blank', 'noopener');
    if (!w) location.href = url;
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
      if (countEl) { countEl.textContent = t.count; countEl.hidden = t.count === 0; }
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
      '<form class="drawer-foot" id="drawerFoot" hidden><div class="sum"><span>Subtotal</span><span id="sumSub"></span></div><div class="sum total"><span>Total</span><span id="sumTotal" class="price"></span></div>' +
      '<p class="muted sm">Delivery is confirmed with you on WhatsApp. No payment is taken on this website.</p>' +
      '<label class="field"><span>Your name</span><input id="coName" required maxlength="60" autocomplete="name" placeholder="e.g. Tunde Adeyemi"></label>' +
      '<button class="btn btn-lg btn-block" id="checkoutBtn" type="submit">' + ICONS.wa + ' Checkout on WhatsApp</button>' +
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
      '<div class="bar-actions"><a class="icon-btn" href="shop.html#search" aria-label="Search jerseys">' + ICONS.search + '</a>' +
      '<button class="icon-btn cart-btn" id="cartBtn" aria-label="Open cart">' + ICONS.bag + '<span class="cart-count" id="cartCount" hidden>0</span></button>' +
      '<button class="icon-btn menu-btn" id="menuBtn" aria-label="Open menu" aria-expanded="false">' + ICONS.menu + '</button></div></div>';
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

  /* ------------------------------------------------------------------ product card */
  function cardHTML(p) {
    const sizes = (p.sizes || []).map((s) => '<button type="button" class="chip" data-size="' + esc(s) + '"' + (p.sold_out ? ' disabled' : '') + ' aria-pressed="false">' + esc(s) + '</button>').join('');
    const badges = (p.sold_out ? '<span class="badge out">Sold Out</span>' : '') + (!p.sold_out && p.is_new ? '<span class="badge new">New Arrival</span>' : '') + (!p.sold_out && p.is_best_seller ? '<span class="badge best">Best Seller</span>' : '');
    return '<article class="card' + (p.sold_out ? ' is-out' : '') + '" data-id="' + esc(p.id) + '">' +
      '<a class="card-img" href="' + productUrl(p) + '" aria-label="' + esc(p.name) + '"><img src="' + esc(productImages(p)[0]) + '" alt="' + esc(p.name) + ' jersey" width="480" height="600" loading="lazy" decoding="async"><div class="badges">' + badges + '</div></a>' +
      '<div class="card-body"><p class="card-meta">' + esc(catName(p.category)) + (p.team ? ' · ' + esc(p.team) : '') + '</p>' +
      '<h3 class="card-name"><a href="' + productUrl(p) + '">' + esc(p.name) + '</a></h3>' +
      '<div class="chips" role="group" aria-label="Select size">' + sizes + '</div>' +
      '<div class="card-foot"><span class="price">' + naira(p.price) + '</span><button class="btn btn-sm" data-add' + (p.sold_out ? ' disabled' : '') + '>' + (p.sold_out ? 'Sold Out' : 'Add to Cart') + '</button></div></div></article>';
  }
  function bindCards(root) {
    root.addEventListener('click', (e) => {
      const card = e.target.closest('.card'); if (!card) return;
      const chip = e.target.closest('.chip');
      if (chip && !chip.disabled) {
        $$('.chip', card).forEach((c) => { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); });
        chip.classList.add('on'); chip.setAttribute('aria-pressed', 'true'); card.querySelector('.chips').classList.remove('need');
        return;
      }
      if (e.target.closest('[data-add]')) {
        const p = state.byId[card.dataset.id]; if (!p || p.sold_out) return;
        const on = card.querySelector('.chip.on');
        if (!on) {
          const box = card.querySelector('.chips'); box.classList.remove('need'); void box.offsetWidth; box.classList.add('need');
          toast('Pick a size first', 'err'); return;
        }
        Cart.add(p.id, on.dataset.size, 1);
        toast(p.name + ' (' + on.dataset.size + ') added to cart');
        const btn = e.target.closest('[data-add]'); btn.textContent = 'Added ✓'; setTimeout(() => { btn.textContent = 'Add to Cart'; }, 1200);
      }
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
    jerseyArt, jerseySVG, kitFor, svgUrl, productImages, productUrl, catName, cardHTML, bindCards, skeletons,
    Cart, boot, state, openWhatsApp, waLink, waNumber, setMeta, ICONS
  };
})();

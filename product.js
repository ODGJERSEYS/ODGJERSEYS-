(async function () {
  const { $, $$, esc, naira, boot, params, setMeta, productImages, productUrl, catName, cardHTML, bindCards, Cart, toast, askName, openWhatsApp, imgUrl, store } = window.ODG;
  const data = await boot();
  const P = params();
  const p = data.products.find((x) => x.slug === P.slug) || data.products.find((x) => x.id === P.id);
  const root = $('#pd');
  if (!p) { root.innerHTML = '<div class="empty" style="min-height:50vh;align-content:center"><p class="empty-t">Jersey not found</p><p class="muted">It may have been removed.</p><a class="btn" href="shop.html">Back to shop</a></div>'; return; }

  const imgs = productImages(p);
  let size = '', qty = 1, cur = 0;
  const badges = (p.sold_out ? '<span class="badge out">Sold Out</span>' : '') + (!p.sold_out && p.is_new ? '<span class="badge new">New Arrival</span>' : '') + (!p.sold_out && p.is_best_seller ? '<span class="badge best">Best Seller</span>' : '');
  root.innerHTML = '<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> / <a href="shop.html">Shop</a> / <a href="shop.html?category=' + esc(p.category) + '">' + esc(catName(p.category)) + '</a> / ' + esc(p.name) + '</nav>' +
    '<div class="pd"><div><div class="gal-main"><img id="gMain" src="' + esc(imgs[0]) + '" alt="' + esc(p.name) + ' jersey" width="800" height="1000" fetchpriority="high"></div>' +
    (imgs.length > 1 ? '<div class="thumbs">' + imgs.map((u, i) => '<button class="thumb' + (i ? '' : ' on') + '" data-i="' + i + '" aria-label="View image ' + (i + 1) + '"><img src="' + esc(u) + '" alt="" width="72" height="90" loading="lazy"></button>').join('') + '</div>' : '') + '</div>' +
    '<div class="pd-info"><div class="pd-meta"><span class="muted">' + esc(catName(p.category)) + (p.team ? ' · ' + esc(p.team) : '') + '</span>' + badges + '</div>' +
    '<h1>' + esc(p.name) + '</h1><div class="price pd-price">' + naira(p.price) + '</div>' +
    '<p class="pd-desc">' + esc(p.description || '') + '</p>' +
    '<div class="pd-block"><div class="pd-label">Select size <small>Not sure? Ask us on WhatsApp.</small></div><div class="sizes" id="sizes" role="radiogroup" aria-label="Size">' +
    (p.sizes || []).map((s) => '<button class="size" role="radio" aria-checked="false" data-s="' + esc(s) + '"' + (p.sold_out ? ' disabled' : '') + '>' + esc(s) + '</button>').join('') + '</div></div>' +
    '<div class="pd-block"><div class="pd-label">Quantity</div><div class="qty"><button id="qm" aria-label="Decrease quantity">−</button><span id="qv" aria-live="polite">1</span><button id="qp" aria-label="Increase quantity">+</button></div></div>' +
    '<div class="pd-actions"><button class="btn btn-lg" id="addBtn"' + (p.sold_out ? ' disabled' : '') + '>' + (p.sold_out ? 'Sold Out' : 'Add to Cart') + '</button>' +
    '<button class="btn btn-lg btn-outline" id="waBtn"' + (p.sold_out ? ' disabled' : '') + '>' + ODG.ICONS.wa + ' Order via WhatsApp</button></div>' +
    '<p class="pd-note">Payment and delivery are arranged with us on WhatsApp. We never ask for payment through this website.</p></div></div>';

  $('.thumbs') && $('.thumbs').addEventListener('click', (e) => { const b = e.target.closest('.thumb'); if (!b) return; cur = +b.dataset.i; $('#gMain').src = imgs[cur]; $$('.thumb').forEach((t) => t.classList.toggle('on', t === b)); });
  $('#sizes').addEventListener('click', (e) => { const b = e.target.closest('.size'); if (!b || b.disabled) return; size = b.dataset.s; $$('.size').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); });
  $('#qm').addEventListener('click', () => { qty = Math.max(1, qty - 1); $('#qv').textContent = qty; });
  $('#qp').addEventListener('click', () => { qty = Math.min(20, qty + 1); $('#qv').textContent = qty; });
  const needSize = () => { if (size) return false; const b = $('#sizes'); b.classList.remove('need'); void b.offsetWidth; b.classList.add('need'); toast('Please select a size', 'err'); return true; };
  $('#addBtn').addEventListener('click', () => { if (needSize()) return; Cart.add(p.id, size, qty); toast(p.name + ' (' + size + ') added to cart'); Cart.open(); });
  $('#waBtn').addEventListener('click', async () => {
    if (needSize()) return;
    const name = await askName(); if (!name) return;
    openWhatsApp('Hello ODG JERSEYS! 👋 I’d like to order:\n\n*Name:* ' + name + '\n\n*Jersey:* ' + p.name + '\n*Size:* ' + size + '\n*Quantity:* ' + qty + '\n*Price:* ' + naira(p.price) + ' each\n*Total:* ' + naira(p.price * qty) + '\n\nPlease confirm availability, delivery and payment details. Thank you!');
  });

  /* SEO */
  const first = imgs[0];
  setMeta({
    title: p.name + ' | ODG JERSEYS', description: (p.description || p.name).slice(0, 155), image: imgUrl(first) && /^https?:/.test(first) ? first : '', path: 'product.html?slug=' + ODG.enc(p.slug),
    jsonld: { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description || p.name, category: catName(p.category), brand: { '@type': 'Brand', name: p.team || 'ODG JERSEYS' }, image: /^https?:/.test(first) ? [first] : undefined, offers: { '@type': 'Offer', priceCurrency: 'NGN', price: p.price, availability: p.sold_out ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock' } }
  });

  /* related */
  const rel = data.products.filter((x) => x.id !== p.id && (x.team === p.team || x.category === p.category)).sort((a, b) => ((b.team === p.team) - (a.team === p.team)) || (b.is_best_seller - a.is_best_seller)).slice(0, 4);
  if (rel.length) { $('#related').innerHTML = rel.map(cardHTML).join(''); bindCards($('#related')); $('#relWrap').hidden = false; }
})();

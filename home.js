(async function () {
  const { $, esc, safeUrl, imgUrl, boot, cardHTML, bindCards, skeletons, ICONS, WATERMARK, productImages } = window.ODG;
  $('#dropsGrid').innerHTML = skeletons(4);
  const data = await boot();
  const s = data.settings;

  /* hero */
  if (s.hero_eyebrow) $('#heroEyebrow').textContent = s.hero_eyebrow;
  const words = String(s.hero_headline || '').trim().split(/\s+/);
  if (words.length > 2) $('#heroH1').innerHTML = esc(words.slice(0, -2).join(' ')) + ' <span>' + esc(words.slice(-2).join(' ')) + '</span>';
  else if (words[0]) $('#heroH1').textContent = words.join(' ');
  if (s.hero_subtext) $('#heroSub').innerHTML = esc(s.hero_subtext).replace(/(premium and affordable)/i, '<b>$1</b>');
  if (s.hero_cta) $('#heroCta span').textContent = s.hero_cta;
  const hi = imgUrl(s.hero_image);
  if (hi) { $('#heroBg').style.backgroundImage = 'url("' + hi.replace(/"/g, '%22') + '")'; $('#heroBg').classList.add('on'); $('#hero').classList.add('has-img'); }

  /* ticker */
  const items = ['ODG_JERSEYS', 'Premium Football', 'New Season', 'Affordable Prices', 'WhatsApp Ordering', 'Nationwide Delivery'];
  const row = items.map((t, i) => (i % 2 ? '<span><b>' + esc(t) + '</b></span>' : '<span>' + esc(t) + '</span>')).join('');
  $('#tickerTrack').innerHTML = row + row + row + row;

  /* customer spotlight */
  const t = data.testimonials;
  if (t.length) {
    $('#spotGrid').innerHTML = t.map((x) => {
      const photo = imgUrl(x.image_url);
      return '<figure class="spot" style="margin:0"><span class="tag">Customer Spotlight</span>' +
        (photo ? '<div class="spot-photo"><img src="' + esc(photo) + '" alt="' + esc(x.customer_name) + '" loading="lazy" decoding="async"></div>' : '') +
        '<blockquote>&ldquo;' + esc(x.quote) + '&rdquo;</blockquote>' +
        '<div class="stars" aria-label="' + x.rating + ' out of 5">' + ICONS.star.repeat(Math.min(5, x.rating || 5)) + '</div>' +
        '<figcaption class="spot-foot"><span>' + esc(x.customer_name) + (x.handle ? ' <b>' + esc(x.handle) + '</b>' : '') + '</span><b>ODG</b></figcaption></figure>';
    }).join('');
  } else $('#spotlight').hidden = true;

  /* latest drops */
  const live = data.products.filter((p) => !p.sold_out);
  let drops = live.filter((p) => p.is_new).slice(0, 8);
  if (drops.length < 4) drops = drops.concat(live.filter((p) => !p.is_new)).slice(0, 8);
  const grid = $('#dropsGrid');
  grid.innerHTML = drops.length ? drops.map(cardHTML).join('') : '<div class="empty" style="grid-column:1/-1"><p class="empty-t">New drops coming soon</p></div>';
  bindCards(grid);

  /* categories */
  $('#catGrid').innerHTML = data.categories.map((c) => {
    const ps = data.products.filter((p) => p.category === c.slug);
    const withPhoto = ps.find((p) => (p.images || []).length);
    const cover = withPhoto ? productImages(withPhoto)[0] : WATERMARK;
    return '<a class="cat" href="shop.html?category=' + esc(c.slug) + '"><img src="' + esc(cover) + '" alt="" loading="lazy" width="480" height="640"><div><h3>' + esc(c.name) + '</h3><span>' + ps.length + ' jersey' + (ps.length === 1 ? '' : 's') + ' &rarr;</span></div></a>';
  }).join('');

  /* promo banner */
  if (s.promo_enabled && s.promo_title) {
    $('#promoTitle').textContent = s.promo_title; $('#promoText').textContent = s.promo_text || '';
    $('#promoBtn').textContent = s.promo_button || 'Shop'; $('#promoBtn').href = safeUrl(s.promo_link || 'shop.html');
    $('#promo').hidden = false;
  }

  /* VIP */
  const ai = imgUrl(s.about_image);
  if (ai) { const el = $('#aboutPhoto'); el.className = 'photo-slot sq'; el.innerHTML = '<img src="' + esc(ai) + '" alt="ODG JERSEYS" loading="lazy" decoding="async">'; }
  const vi = imgUrl(s.vip_card_image);
  if (vi) { const el = $('#vipPhoto'); el.className = 'vip-photo'; el.innerHTML = '<img src="' + esc(vi) + '" alt="ODG VIP thank-you card" loading="lazy" decoding="async">'; }
  const pct = Number(s.vip_discount) || 10;
  ['vipPct2', 'vipPct3'].forEach((id) => { $('#' + id).textContent = pct; });
})();

(async function () {
  const { $, esc, naira, safeUrl, imgUrl, boot, cardHTML, bindCards, skeletons, state, ICONS, jerseyArt, productUrl } = window.ODG;
  $('#trustGrid').innerHTML = ODG.trustHTML();
  $('#dropsGrid').innerHTML = skeletons(4);
  const data = await boot();
  const s = data.settings;

  /* hero */
  const words = String(s.hero_headline || '').trim().split(/\s+/);
  if (words.length > 2) $('#heroH1').innerHTML = esc(words.slice(0, -2).join(' ')) + ' <span>' + esc(words.slice(-2).join(' ')) + '</span>';
  else if (words[0]) $('#heroH1').textContent = words.join(' ');
  if (s.hero_subtext) $('#heroSub').textContent = s.hero_subtext;
  if (s.hero_cta) $('#heroCta').textContent = s.hero_cta;
  const hi = imgUrl(s.hero_image);
  if (hi) { $('#heroBg').style.backgroundImage = 'url("' + hi.replace(/"/g, '%22') + '")'; $('#heroBg').classList.add('on'); $('#hero').classList.add('has-img'); }
  else {
    const art = (name, team, category) => jerseyArt({ name, team, category }, 'front');
    $('#heroArt').innerHTML = [art('ODG Third', 'Nigeria', 'current'), art('Nigeria Home', 'Nigeria', 'national'), art('ODG Third kit', 'ODG', 'current')]
      .map((u, i) => '<img src="' + (i === 2 ? jerseyArt({ name: 'ODG Third', team: 'ODG' }, 'front') : u) + '" alt="" width="300" height="375">').join('');
  }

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
    const cover = ps[0] ? ODG.productImages(ps[0])[0] : jerseyArt({ name: c.name, team: '', category: c.slug }, 'front');
    return '<a class="cat" href="shop.html?category=' + esc(c.slug) + '"><img src="' + esc(cover) + '" alt="" loading="lazy" width="480" height="640"><div><h3>' + esc(c.name) + '</h3><span>' + ps.length + ' jersey' + (ps.length === 1 ? '' : 's') + ' &rarr;</span></div></a>';
  }).join('');

  /* promo banner */
  if (s.promo_enabled && s.promo_title) {
    $('#promoTitle').textContent = s.promo_title; $('#promoText').textContent = s.promo_text || '';
    $('#promoBtn').textContent = s.promo_button || 'Shop'; $('#promoBtn').href = safeUrl(s.promo_link || 'shop.html');
    $('#promo').hidden = false;
  }

  /* testimonials */
  const t = data.testimonials;
  if (t.length) {
    $('#spotGrid').innerHTML = t.map((x) => '<figure class="quote" style="margin:0"><div class="stars" aria-label="' + x.rating + ' out of 5">' + ICONS.star.repeat(Math.min(5, x.rating || 5)) + '</div><blockquote>&ldquo;' + esc(x.quote) + '&rdquo;</blockquote><figcaption class="who"><span class="avatar">' + esc((x.customer_name || '?').trim().charAt(0).toUpperCase()) + '</span><span><b>' + esc(x.customer_name) + '</b><small>' + esc(x.handle || '') + '</small></span></figcaption></figure>').join('');
  } else $('#spotlight').hidden = true;

  /* VIP */
  const pct = Number(s.vip_discount) || 10;
  ['vipPct', 'vipPct2', 'vipPct3'].forEach((id) => { $('#' + id).textContent = pct; });
})();

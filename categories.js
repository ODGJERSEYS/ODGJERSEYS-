(async function () {
  const { $, esc, boot, WATERMARK, productImages } = window.ODG;
  const data = await boot();
  $('#catGrid').innerHTML = data.categories.map((c) => {
    const ps = data.products.filter((p) => p.category === c.slug);
    const withPhoto = ps.find((p) => (p.images || []).length);
    const cover = withPhoto ? productImages(withPhoto)[0] : WATERMARK;
    return '<a class="cat" href="shop.html?category=' + esc(c.slug) + '"><img src="' + esc(cover) + '" alt="" loading="lazy" width="480" height="640"><div><h3>' + esc(c.name) + '</h3><span>' + ps.length + ' jersey' + (ps.length === 1 ? '' : 's') + ' &rarr;</span></div></a>';
  }).join('');
  const chips = (type) => (data.teams || []).filter((t) => t.type === type).map((t) => {
    const n = data.products.filter((p) => p.team === t.name).length;
    return '<a class="chip" href="shop.html?team=' + encodeURIComponent(t.name) + '">' + esc(t.name) + (n ? ' <i>' + n + '</i>' : '') + '</a>';
  }).join('') || '<p class="muted">Nothing here yet.</p>';
  $('#clubChips').innerHTML = chips('club');
  $('#countryChips').innerHTML = chips('country');
  if (location.hash === '#clubs') setTimeout(() => $('#clubs').scrollIntoView(), 50);
})();

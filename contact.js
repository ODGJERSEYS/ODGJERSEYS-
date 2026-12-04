(async function () {
  const { $, esc, safeUrl, boot, openWhatsApp, waNumber, store } = window.ODG;
  const data = await boot(); const s = data.settings;
  $('#cName').value = store.get('odg_name', '');
  const links = [];
  if (waNumber()) links.push('<li><b style="color:var(--text)">WhatsApp</b><br>+' + esc(waNumber()) + '</li>');
  [['Instagram', s.instagram_url], ['TikTok', s.tiktok_url], ['X', s.x_url], ['Facebook', s.facebook_url]].forEach((x) => { if (x[1] && safeUrl(x[1]) !== '#') links.push('<li><b style="color:var(--text)">' + x[0] + '</b><br><a href="' + esc(safeUrl(x[1])) + '" target="_blank" rel="noopener me">' + esc(x[1].replace(/^https?:\/\/(www\.)?/, '')) + '</a></li>'); });
  if (s.email) links.push('<li><b style="color:var(--text)">Email</b><br><a href="mailto:' + esc(s.email) + '">' + esc(s.email) + '</a></li>');
  $('#cLinks').innerHTML = links.length ? links.join('') : '<li>Contact details will appear here soon.</li>';
  $('#cForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = $('#cName').value.trim(), m = $('#cMsg').value.trim(); if (!n || !m) return;
    store.set('odg_name', n);
    openWhatsApp('Hello ODG JERSEYS! 👋\n\n*Name:* ' + n + '\n\n' + m);
  });
})();

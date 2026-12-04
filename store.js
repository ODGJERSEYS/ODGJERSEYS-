/*
  Data layer. One API, two back-ends:
    • Supabase  – when js/config.js has a URL + anon key (production)
    • Demo mode – sample data kept in this browser's localStorage (for trying things out)
  The rest of the site only talks to `window.Store`.
*/
(function () {
  const CFG = window.ODG_CONFIG || {};
  const SEED = window.ODG_SEED;
  const SUPABASE_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
  const BUCKET = 'product-images';
  const mode = CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY ? 'supabase' : 'demo';
  let sb = null;

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2));
  const fail = (error) => { if (error) throw new Error(error.message || String(error)); };

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src; s.async = true; s.onload = resolve;
      s.onerror = () => reject(new Error('Could not load the Supabase library. Check your internet connection.'));
      document.head.appendChild(s);
    });
  }

  async function init() {
    if (mode === 'supabase' && !sb) {
      if (!window.supabase) await loadScript(SUPABASE_CDN);
      sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
      });
    }
  }

  /* ---------------------------------------------------------------- demo back-end */
  const DEMO_KEY = 'odg_demo_db_v1';
  const DEMO_AUTH = 'odg_demo_admin';
  const DEMO_EMAIL = 'admin@odgjerseys.com';
  const DEMO_PASSWORD = 'demo1234';
  let mem = null;

  function demoDb() {
    if (mem) return mem;
    try { const raw = localStorage.getItem(DEMO_KEY); if (raw) mem = JSON.parse(raw); } catch (e) { /* ignore */ }
    if (!mem) {
      mem = {
        products: clone(SEED.products), categories: clone(SEED.categories), teams: clone(SEED.teams),
        testimonials: clone(SEED.testimonials), settings: clone(SEED.DEFAULT_SETTINGS)
      };
      demoSave();
    }
    return mem;
  }
  function demoSave() {
    try { localStorage.setItem(DEMO_KEY, JSON.stringify(mem)); }
    catch (e) { throw new Error('This browser has run out of demo storage. Remove some images and try again.'); }
  }

  /* ---------------------------------------------------------------- image compression */
  function toBlob(canvas, type, q) { return new Promise((r) => canvas.toBlob(r, type, q)); }
  async function compress(file, max, quality) {
    if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(file.type)) throw new Error('Please choose a JPG, PNG or WebP image.');
    if (file.size > 25 * 1024 * 1024) throw new Error('That image is too large (max 25 MB).');
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('That file could not be read as an image.')); i.src = url; });
      const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * scale));
      c.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#121212'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      let blob = await toBlob(c, 'image/webp', quality);
      if (!blob || blob.type !== 'image/webp') blob = await toBlob(c, 'image/jpeg', quality);
      return blob;
    } finally { URL.revokeObjectURL(url); }
  }
  const blobToDataUrl = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('Could not read image.')); r.readAsDataURL(blob); });

  /* ---------------------------------------------------------------- public API */
  const Store = {
    mode,
    demo: { email: DEMO_EMAIL, password: DEMO_PASSWORD },
    init,

    async load() {
      if (mode === 'demo') {
        const d = demoDb();
        return clone({ ...d, settings: { ...SEED.DEFAULT_SETTINGS, ...d.settings } });
      }
      const [p, c, t, r, s] = await Promise.all([
        sb.from('products').select('*').order('created_at', { ascending: false }),
        sb.from('categories').select('*').order('sort_order', { ascending: true }),
        sb.from('teams').select('*').order('name', { ascending: true }),
        sb.from('testimonials').select('*').order('sort_order', { ascending: true }),
        sb.from('site_settings').select('*')
      ]);
      [p, c, t, r, s].forEach((x) => fail(x.error));
      const settings = { ...SEED.DEFAULT_SETTINGS };
      (s.data || []).forEach((row) => { settings[row.key] = row.value; });
      return { products: p.data || [], categories: c.data || [], teams: t.data || [], testimonials: r.data || [], settings };
    },

    /* ---- auth ---- */
    async getUser() {
      if (mode === 'demo') { try { return sessionStorage.getItem(DEMO_AUTH) ? { email: DEMO_EMAIL } : null; } catch (e) { return null; } }
      const { data } = await sb.auth.getSession();
      return data.session ? data.session.user : null;
    },
    async signIn(email, password) {
      if (mode === 'demo') {
        if (email.trim().toLowerCase() === DEMO_EMAIL && password === DEMO_PASSWORD) {
          try { sessionStorage.setItem(DEMO_AUTH, '1'); } catch (e) { /* ignore */ }
          return { email: DEMO_EMAIL };
        }
        throw new Error('Wrong email or password.');
      }
      const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Wrong email or password.' : error.message);
      return data.user;
    },
    async signOut() {
      if (mode === 'demo') { try { sessionStorage.removeItem(DEMO_AUTH); } catch (e) { /* ignore */ } return; }
      await sb.auth.signOut();
    },
    async isAdmin() {
      if (mode === 'demo') return !!(await this.getUser());
      const user = await this.getUser();
      if (!user) return false;
      const { data, error } = await sb.from('admins').select('user_id').eq('user_id', user.id).maybeSingle();
      if (error) return false;
      return !!data;
    },
    async updatePassword(password) {
      if (mode === 'demo') throw new Error('Password changes are only available once Supabase is connected.');
      const { error } = await sb.auth.updateUser({ password });
      fail(error);
    },

    /* ---- products ---- */
    async saveProduct(p) {
      const row = {
        name: p.name, slug: p.slug, description: p.description || '', price: Math.round(Number(p.price) || 0),
        category: p.category, team: p.team || null, sizes: p.sizes || [], images: p.images || [],
        sold_out: !!p.sold_out, is_new: !!p.is_new, is_best_seller: !!p.is_best_seller
      };
      if (mode === 'demo') {
        const d = demoDb();
        const i = p.id ? d.products.findIndex((x) => x.id === p.id) : -1;
        if (i >= 0) { d.products[i] = { ...d.products[i], ...row }; demoSave(); return d.products[i]; }
        const created = { id: uuid(), created_at: new Date().toISOString(), ...row };
        d.products.unshift(created); demoSave(); return created;
      }
      if (p.id) {
        const { data, error } = await sb.from('products').update(row).eq('id', p.id).select().single();
        fail(error); return data;
      }
      const { data, error } = await sb.from('products').insert(row).select().single();
      fail(error); return data;
    },
    async deleteProduct(id) {
      if (mode === 'demo') { const d = demoDb(); d.products = d.products.filter((x) => x.id !== id); demoSave(); return; }
      const { data: existing } = await sb.from('products').select('images').eq('id', id).maybeSingle();
      const { error } = await sb.from('products').delete().eq('id', id);
      fail(error);
      // best effort: remove the product's uploaded images from storage
      const paths = ((existing && existing.images) || []).map((u) => { const m = String(u).split('/' + BUCKET + '/')[1]; return m ? decodeURIComponent(m.split('?')[0]) : null; }).filter(Boolean);
      if (paths.length) { try { await sb.storage.from(BUCKET).remove(paths); } catch (e) { /* ignore */ } }
    },

    /* ---- categories ---- */
    async saveCategory(c, isNew) {
      const row = { slug: c.slug, name: c.name, sort_order: Number(c.sort_order) || 0 };
      if (mode === 'demo') {
        const d = demoDb(); const i = d.categories.findIndex((x) => x.slug === c.slug);
        if (isNew && i >= 0) throw new Error('A category with that name already exists.');
        if (i >= 0) d.categories[i] = row; else d.categories.push(row);
        d.categories.sort((a, b) => a.sort_order - b.sort_order); demoSave(); return;
      }
      const q = isNew ? sb.from('categories').insert(row) : sb.from('categories').update({ name: row.name, sort_order: row.sort_order }).eq('slug', row.slug);
      const { error } = await q;
      if (error && error.code === '23505') throw new Error('A category with that name already exists.');
      fail(error);
    },
    async deleteCategory(slug) {
      if (mode === 'demo') {
        const d = demoDb();
        if (d.products.some((p) => p.category === slug)) throw new Error('Move or delete the products in this category first.');
        d.categories = d.categories.filter((c) => c.slug !== slug); demoSave(); return;
      }
      const { error } = await sb.from('categories').delete().eq('slug', slug);
      if (error && error.code === '23503') throw new Error('Move or delete the products in this category first.');
      fail(error);
    },

    /* ---- clubs & countries ---- */
    async saveTeam(t, oldName) {
      const row = { name: t.name, type: t.type };
      if (mode === 'demo') {
        const d = demoDb();
        if (d.teams.some((x) => x.name.toLowerCase() === row.name.toLowerCase() && x.name !== oldName)) throw new Error('That club or country already exists.');
        if (oldName) {
          const i = d.teams.findIndex((x) => x.name === oldName);
          if (i >= 0) d.teams[i] = row;
          d.products.forEach((p) => { if (p.team === oldName) p.team = row.name; });
        } else d.teams.push(row);
        d.teams.sort((a, b) => a.name.localeCompare(b.name)); demoSave(); return;
      }
      const q = oldName ? sb.from('teams').update(row).eq('name', oldName) : sb.from('teams').insert(row);
      const { error } = await q;
      if (error && error.code === '23505') throw new Error('That club or country already exists.');
      fail(error);
    },
    async deleteTeam(name) {
      if (mode === 'demo') {
        const d = demoDb(); d.teams = d.teams.filter((t) => t.name !== name);
        d.products.forEach((p) => { if (p.team === name) p.team = null; }); demoSave(); return;
      }
      const { error } = await sb.from('teams').delete().eq('name', name);
      fail(error);
    },

    /* ---- testimonials ---- */
    async saveTestimonial(t) {
      const row = { customer_name: t.customer_name, handle: t.handle || '', quote: t.quote, rating: Math.min(5, Math.max(1, Number(t.rating) || 5)), sort_order: Number(t.sort_order) || 0 };
      // only send image_url when used, so older databases without the column keep working
      if (t.image_url) row.image_url = t.image_url; else if ('image_url' in t) row.image_url = '';
      if (mode === 'demo') {
        const d = demoDb(); const i = t.id ? d.testimonials.findIndex((x) => x.id === t.id) : -1;
        if (i >= 0) d.testimonials[i] = { ...d.testimonials[i], ...row }; else d.testimonials.push({ id: uuid(), ...row });
        d.testimonials.sort((a, b) => a.sort_order - b.sort_order); demoSave(); return;
      }
      const { error } = t.id ? await sb.from('testimonials').update(row).eq('id', t.id) : await sb.from('testimonials').insert(row);
      fail(error);
    },
    async deleteTestimonial(id) {
      if (mode === 'demo') { const d = demoDb(); d.testimonials = d.testimonials.filter((x) => x.id !== id); demoSave(); return; }
      const { error } = await sb.from('testimonials').delete().eq('id', id); fail(error);
    },

    /* ---- site settings (banners, promos, WhatsApp, socials, sizes) ---- */
    async saveSettings(obj) {
      if (mode === 'demo') { const d = demoDb(); d.settings = { ...d.settings, ...obj }; demoSave(); return; }
      const rows = Object.keys(obj).map((key) => ({ key, value: obj[key] }));
      const { error } = await sb.from('site_settings').upsert(rows, { onConflict: 'key' });
      fail(error);
    },

    /* ---- images: compressed in the browser, then uploaded to Supabase Storage ---- */
    async uploadImage(file, opts) {
      const o = Object.assign({ max: 1200, quality: 0.82 }, opts || {});
      if (mode === 'demo') {
        const blob = await compress(file, Math.min(o.max, 900), 0.72);
        return blobToDataUrl(blob);
      }
      const blob = await compress(file, o.max, o.quality);
      const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
      const path = 'uploads/' + uuid() + '.' + ext;
      const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, cacheControl: '31536000', upsert: false });
      if (error) throw new Error(error.message);
      return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    }
  };

  window.Store = Store;
})();

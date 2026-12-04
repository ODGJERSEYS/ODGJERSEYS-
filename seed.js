/*
  Sample data used by DEMO MODE (when Supabase is not configured).
  The same data is exported to supabase/sample_products.sql for optional import.
  All products, prices and testimonials here are placeholders – replace them from the admin dashboard.
*/
(function () {
  const slugify = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

  const DEFAULT_SETTINGS = {
    whatsapp_number: '',
    instagram_url: '',
    tiktok_url: '',
    x_url: '',
    facebook_url: '',
    email: '',
    announcement_enabled: true,
    announcement_text: 'Every order comes with a VIP card: 10% off your next purchase.',
    hero_eyebrow: 'New Season \u2022 2026',
    hero_headline: 'YOUR NEXT JERSEY STARTS HERE.',
    hero_subtext: 'Your plug for premium and affordable jerseys.',
    hero_cta: 'Explore Collection',
    hero_image: '',
    about_image: '',
    vip_card_image: '',
    promo_enabled: true,
    promo_title: 'Retro Season Is On',
    promo_text: 'Classic shirts from football’s golden eras, priced for everyday wear.',
    promo_button: 'Shop Retro',
    promo_link: 'shop.html?category=retro',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    vip_discount: 10
  };

  const categories = [
    { slug: 'current', name: 'Current Jerseys', sort_order: 1 },
    { slug: 'retro', name: 'Retro Jerseys', sort_order: 2 },
    { slug: 'national', name: 'National Team Jerseys', sort_order: 3 },
    { slug: 'training', name: 'Training Jerseys', sort_order: 4 }
  ];

  const clubs = ['Arsenal', 'Chelsea', 'Manchester United', 'Manchester City', 'Liverpool', 'Barcelona',
    'Real Madrid', 'PSG', 'Bayern Munich', 'Juventus', 'AC Milan', 'Inter Milan'];
  const countries = ['Nigeria', 'Ghana', 'Senegal', 'Brazil', 'Argentina', 'France', 'England', 'Germany',
    'Portugal', 'Spain', 'Netherlands', 'Italy'];
  const teams = clubs.map((n) => ({ name: n, type: 'club' })).concat(countries.map((n) => ({ name: n, type: 'country' })));

  // [name, price, category, team, flags(n=new,b=best,s=soldout)]
  const rows = [
    ['Arsenal Home 24/25', 22500, 'current', 'Arsenal', 'nb'],
    ['Chelsea Away 24/25', 21500, 'current', 'Chelsea', 'n'],
    ['Manchester United Home 24/25', 22000, 'current', 'Manchester United', 'b'],
    ['Liverpool Home 24/25', 22500, 'current', 'Liverpool', ''],
    ['Barcelona Home 24/25', 23500, 'current', 'Barcelona', 'n'],
    ['Real Madrid Home 24/25', 23500, 'current', 'Real Madrid', 'b'],
    ['PSG Third 24/25', 21000, 'current', 'PSG', ''],
    ['Bayern Munich Home 24/25', 22000, 'current', 'Bayern Munich', 's'],
    ['Manchester United 1999 Treble Home', 27500, 'retro', 'Manchester United', 'b'],
    ['AC Milan 2006/07 Home', 26500, 'retro', 'AC Milan', ''],
    ['Brazil 1998 Home', 25500, 'retro', 'Brazil', 'n'],
    ['Arsenal 2003/04 Home', 28000, 'retro', 'Arsenal', 'b'],
    ['Barcelona 2008/09 Home', 26500, 'retro', 'Barcelona', ''],
    ['Nigeria 1996 Home', 26000, 'retro', 'Nigeria', 'n'],
    ['Nigeria Home 2024', 20500, 'national', 'Nigeria', 'nb'],
    ['Nigeria Away 2024', 20500, 'national', 'Nigeria', ''],
    ['Brazil Home 2024', 19500, 'national', 'Brazil', ''],
    ['Argentina Home 2024', 19500, 'national', 'Argentina', 'b'],
    ['France Home 2024', 19500, 'national', 'France', ''],
    ['England Home 2024', 19500, 'national', 'England', ''],
    ['Ghana Home 2024', 19000, 'national', 'Ghana', 'n'],
    ['Arsenal Training Top', 16500, 'training', 'Arsenal', ''],
    ['Real Madrid Pre-Match Top', 16500, 'training', 'Real Madrid', 'n'],
    ['Nigeria Training Jersey', 15500, 'training', 'Nigeria', 'b'],
    ['Barcelona Training Jersey', 16000, 'training', 'Barcelona', '']
  ];

  const typeWord = { current: 'current-season', retro: 'retro', national: 'national team', training: 'training' };
  const now = Date.now();
  const products = rows.map((r, i) => {
    const [name, price, category, team, f] = r;
    return {
      id: 'demo-' + String(i + 1).padStart(2, '0'),
      name,
      slug: slugify(name),
      description: 'Premium-looking ' + team + ' ' + typeWord[category] + ' jersey in lightweight, breathable fabric with a clean finish and a comfortable everyday fit. Sample listing: edit this description in the admin dashboard.',
      price,
      category,
      team,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      images: [],
      sold_out: f.includes('s'),
      is_new: f.includes('n'),
      is_best_seller: f.includes('b'),
      created_at: new Date(now - i * 36e5 * 7).toISOString()
    };
  });

  const testimonials = [
    { id: 'demo-t1', customer_name: 'Sample Customer 1', handle: '@your_customer', quote: 'Sample review: the jersey looks premium and fits perfectly. Replace this with a real customer review in Admin → Testimonials.', rating: 5, sort_order: 1, image_url: '' },
    { id: 'demo-t2', customer_name: 'Sample Customer 2', handle: '@your_customer', quote: 'Sample review: fast replies on WhatsApp and a smooth order. Replace this with a real customer review in Admin → Testimonials.', rating: 5, sort_order: 2, image_url: '' },
    { id: 'demo-t3', customer_name: 'Sample Customer 3', handle: '@your_customer', quote: 'Sample review: great price for the quality. Replace this with a real customer review in Admin → Testimonials.', rating: 5, sort_order: 3, image_url: '' }
  ];

  window.ODG_SEED = { slugify, DEFAULT_SETTINGS, categories, teams, products, testimonials };
  if (typeof module !== 'undefined') module.exports = window.ODG_SEED;
})();

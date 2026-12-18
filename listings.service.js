// =========================================================================
// ILAN YONETIM SERVISI (OLUSTURMA, DUZENLEME, ARSIVLEME, SILME)
// =========================================================================
window.App = window.App || {};
window.App.services = window.App.services || {};

(function () {
  function sanitizePrice(val) {
    if (val === '' || val === null || typeof val === 'undefined') return null;
    var num = Number(val);
    if (isNaN(num) || num < 0) return null;
    return Math.round(num * 100) / 100;
  }

  window.App.services.listings = {
    createListing: async function (data) {
      var client = window.App.getSupabase();
      var userRes = await client.auth.getUser();
      if (userRes.error) throw userRes.error;
      var user = userRes.data ? userRes.data.user : null;
      if (!user) throw new Error('İlan yayınlamak için giriş yapmalısınız.');

      var row = {
        owner_id: user.id,
        title: (data.title || '').trim(),
        description: (data.description || '').trim(),
        condition: data.condition || 'Az kullanılmış',
        has_defect: Boolean(data.has_defect),
        listing_type: data.listing_type || 'kiralik',
        category: data.category || 'Diğer',
        brand: (data.brand || '').trim(),
        rent_price: sanitizePrice(data.rent_price),
        sale_price: sanitizePrice(data.sale_price),
        budget_price: sanitizePrice(data.budget_price),
        image_urls: Array.isArray(data.image_urls) ? data.image_urls : [],
        status: data.status || 'active'
      };

      var res = await client
        .from('listings')
        .insert(row)
        .select('*')
        .single();

      if (res.error) throw res.error;
      return res.data;
    },

    updateListing: async function (id, data) {
      var client = window.App.getSupabase();
      var userRes = await client.auth.getUser();
      if (userRes.error) throw userRes.error;
      var user = userRes.data ? userRes.data.user : null;
      if (!user) throw new Error('Oturum bulunamadı.');

      var patch = {
        title: (data.title || '').trim(),
        description: (data.description || '').trim(),
        condition: data.condition || 'Az kullanılmış',
        has_defect: Boolean(data.has_defect),
        listing_type: data.listing_type || 'kiralik',
        category: data.category || 'Diğer',
        brand: (data.brand || '').trim(),
        rent_price: sanitizePrice(data.rent_price),
        sale_price: sanitizePrice(data.sale_price),
        budget_price: sanitizePrice(data.budget_price),
        image_urls: Array.isArray(data.image_urls) ? data.image_urls : [],
        status: data.status || 'active'
      };

      var res = await client
        .from('listings')
        .update(patch)
        .eq('id', id)
        .eq('owner_id', user.id)
        .select('*')
        .single();

      if (res.error) throw res.error;
      return res.data;
    },

    setStatus: async function (id, status) {
      var client = window.App.getSupabase();
      var userRes = await client.auth.getUser();
      if (userRes.error) throw userRes.error;
      var user = userRes.data ? userRes.data.user : null;
      if (!user) throw new Error('Oturum bulunamadı.');

      var res = await client
        .from('listings')
        .update({ status: status })
        .eq('id', id)
        .eq('owner_id', user.id)
        .select('*')
        .single();

      if (res.error) throw res.error;
      return res.data;
    },

    deleteListing: async function (id, imageUrls) {
      var client = window.App.getSupabase();
      var userRes = await client.auth.getUser();
      if (userRes.error) throw userRes.error;
      var user = userRes.data ? userRes.data.user : null;
      if (!user) throw new Error('Oturum bulunamadı.');

      var res = await client
        .from('listings')
        .delete()
        .eq('id', id)
        .eq('owner_id', user.id);

      if (res.error) throw res.error;

      if (imageUrls && imageUrls.length && window.App.services.storage) {
        try {
          await window.App.services.storage.removeByUrls(imageUrls);
        } catch (_e) {
          // Depo temizligi basarisiz olsa bile veritabani kaydi silindi
        }
      }
      return true;
    },

    getFeedListings: async function (options) {
      var opts = options || {};
      var client = window.App.getSupabase();
      var query = client
        .from('listings')
        .select('*, owner:profiles!owner_id(id, full_name, username, rating, rating_count, handshake_count, is_verified)')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(opts.limit || 40);

      if (opts.listingTypes && opts.listingTypes.length) {
        query = query.in('listing_type', opts.listingTypes);
      }
      if (opts.category && opts.category !== 'all') {
        query = query.eq('category', opts.category);
      }
      if (opts.searchQuery && opts.searchQuery.trim()) {
        var q = opts.searchQuery.trim().replace(/[,%()]/g, ' ');
        query = query.or('title.ilike.%' + q + '%,description.ilike.%' + q + '%,brand.ilike.%' + q + '%');
      }

      var res = await query;
      if (res.error) throw res.error;
      return res.data || [];
    },

    getListingDetail: async function (id) {
      var client = window.App.getSupabase();
      var res = await client
        .from('listings')
        .select('*, owner:profiles!owner_id(id, full_name, username, rating, rating_count, handshake_count, is_verified)')
        .eq('id', id)
        .single();
      if (res.error) throw res.error;
      return res.data;
    },

    getMyListings: async function (tabKey) {
      var client = window.App.getSupabase();
      var userRes = await client.auth.getUser();
      if (userRes.error) throw userRes.error;
      var user = userRes.data ? userRes.data.user : null;
      if (!user) return [];

      var query = client
        .from('listings')
        .select('*')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false });

      if (tabKey === 'gecmis') {
        query = query.in('status', ['archived', 'sold', 'rented']);
      } else {
        query = query.in('status', ['active', 'draft']);
      }

      var res = await query;
      if (res.error) throw res.error;
      return res.data || [];
    }
  };
})();

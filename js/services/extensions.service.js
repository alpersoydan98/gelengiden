// =========================================================================
// SEPETIM, KUPONLAR, MUSTERI HIZMETLERI (TALEPLER) VE SIKAYET SERVISI
// =========================================================================
window.App = window.App || {};
window.App.services = window.App.services || {};

(function () {
  async function requireUserId(client) {
    var res = await client.auth.getUser();
    if (res.error) throw res.error;
    var user = res.data ? res.data.user : null;
    if (!user) throw new Error('Lütfen giriş yapın.');
    return user.id;
  }

  window.App.services.cart = {
    getMyCartItems: async function (filterTab) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      var query = client
        .from('cart_items')
        .select('*, listing:listings(id, title, status, listing_type, rent_price, sale_price, image_urls), seller:profiles!seller_id(id, username, full_name)')
        .eq('user_id', uid)
        .eq('status', 'in_cart')
        .order('created_at', { ascending: false });

      if (filterTab === 'satilik') query = query.eq('deal_type', 'satilik');
      else if (filterTab === 'kiralik') query = query.eq('deal_type', 'kiralik');

      var res = await query;
      if (res.error) throw res.error;
      return res.data || [];
    },

    getMyPurchases: async function () {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      var res = await client
        .from('cart_items')
        .select('*, listing:listings(id, title, listing_type, rent_price, sale_price, image_urls), seller:profiles!seller_id(id, username, full_name)')
        .eq('user_id', uid)
        .eq('status', 'checked_out')
        .order('updated_at', { ascending: false })
        .limit(30);
      if (res.error) throw res.error;
      return res.data || [];
    },

    addToCart: async function (listing, dealType, days) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      if (!listing || !listing.id) throw new Error('İlan bilgisi bulunamadı.');

      var sellerId = listing.owner_id || (listing.owner && listing.owner.id);
      if (!sellerId) throw new Error('Satıcı bilgisi eksik.');
      if (sellerId === uid) throw new Error('Kendi ürününüzü sepete ekleyemezsiniz.');

      var dType = dealType || (listing.listing_type === 'satilik' ? 'satilik' : 'kiralik');
      var rentalDays = dType === 'kiralik' ? Math.max(1, parseInt(days || 1, 10) || 1) : 1;
      var unitPrice = dType === 'satilik'
        ? Number(listing.sale_price || 0)
        : Number(listing.rent_price || listing.sale_price || 0);
      var totalPrice = Math.round(unitPrice * rentalDays * 100) / 100;

      var existing = await client
        .from('cart_items')
        .select('id')
        .eq('user_id', uid)
        .eq('listing_id', listing.id)
        .eq('status', 'in_cart')
        .maybeSingle();

      if (existing.data) {
        var upd = await client
          .from('cart_items')
          .update({
            deal_type: dType,
            rental_days: rentalDays,
            unit_price: unitPrice,
            total_price: totalPrice,
            selected: true
          })
          .eq('id', existing.data.id)
          .select('*')
          .single();
        if (upd.error) throw upd.error;
        return upd.data;
      }

      var ins = await client
        .from('cart_items')
        .insert({
          user_id: uid,
          listing_id: listing.id,
          seller_id: sellerId,
          deal_type: dType,
          rental_days: rentalDays,
          unit_price: unitPrice,
          total_price: totalPrice,
          selected: true,
          status: 'in_cart'
        })
        .select('*')
        .single();
      if (ins.error) throw ins.error;
      return ins.data;
    },

    toggleSelect: async function (id, selected) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      var res = await client
        .from('cart_items')
        .update({ selected: Boolean(selected) })
        .eq('id', id)
        .eq('user_id', uid);
      if (res.error) throw res.error;
    },

    removeItem: async function (id) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      var res = await client
        .from('cart_items')
        .delete()
        .eq('id', id)
        .eq('user_id', uid);
      if (res.error) throw res.error;
    },

    findCoupon: async function (code) {
      var client = window.App.getSupabase();
      await requireUserId(client);
      var clean = (code || '').trim().toUpperCase();
      if (!clean) throw new Error('Lütfen kupon kodu girin.');
      var res = await client
        .from('coupons')
        .select('*')
        .eq('code', clean)
        .eq('is_active', true)
        .maybeSingle();
      if (res.error && res.error.code !== 'PGRST116') throw res.error;
      if (!res.data) throw new Error('Geçersiz veya süresi dolmuş kupon kodu.');
      return res.data;
    },

    checkoutSelected: async function (selectedIds) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      if (!selectedIds || !selectedIds.length) {
        throw new Error('Lütfen tamamlamak için en az bir ürün seçin.');
      }
      var res = await client
        .from('cart_items')
        .update({ status: 'checked_out' })
        .eq('user_id', uid)
        .eq('status', 'in_cart')
        .in('id', selectedIds)
        .select('*');
      if (res.error) throw res.error;
      return res.data || [];
    }
  };

  window.App.services.support = {
    getMyTickets: async function () {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      var res = await client
        .from('support_tickets')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: false })
        .limit(20);
      if (res.error) throw res.error;
      return res.data || [];
    },

    createTicket: async function (subject, message, category) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      var cleanSubj = (subject || '').trim();
      var cleanMsg = (message || '').trim();
      if (cleanSubj.length < 3 || cleanMsg.length < 3) {
        throw new Error('Konu ve açıklama en az 3 karakter olmalıdır.');
      }
      var res = await client
        .from('support_tickets')
        .insert({
          user_id: uid,
          subject: cleanSubj,
          message: cleanMsg,
          category: category || 'genel',
          status: 'open'
        })
        .select('*')
        .single();
      if (res.error) throw res.error;
      return res.data;
    }
  };

  window.App.services.reports = {
    submitReport: async function (kind, message) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      var cleanMsg = (message || '').trim();
      if (cleanMsg.length < 3) {
        throw new Error('Lütfen en az 3 karakterlik bir mesaj yazın.');
      }
      var res = await client
        .from('reports')
        .insert({
          reporter_id: uid,
          kind: kind === 'feedback' ? 'feedback' : 'complaint',
          message: cleanMsg
        })
        .select('*')
        .single();
      if (res.error) throw res.error;
      return res.data;
    }
  };
})();

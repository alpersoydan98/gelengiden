// =========================================================================
// GERCEK ZAMANLI MESAJLASMA VE TEKLIF SERVISI (SUPABASE + REALTIME)
// =========================================================================
window.App = window.App || {};
window.App.services = window.App.services || {};

(function () {
  var activeChannel = null;

  async function requireUserId(client) {
    var res = await client.auth.getUser();
    if (res.error) throw res.error;
    var user = res.data ? res.data.user : null;
    if (!user) throw new Error('Lütfen giriş yapın.');
    return user.id;
  }

  function mapListingTypeToTab(listingType) {
    if (listingType === 'satilik') return 'satilik';
    if (listingType === 'ev_paylasimi') return 'ev';
    return 'kiralik';
  }

  window.App.services.chat = {
    getOrCreateConversation: async function (listing) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      if (!listing || !listing.id) throw new Error('İlan bilgisi eksik.');

      var sellerId = listing.owner_id || (listing.owner && listing.owner.id);
      if (!sellerId) throw new Error('Satıcı bilgisi bulunamadı.');
      if (sellerId === uid) {
        throw new Error('Kendi ilanınıza mesaj gönderemezsiniz.');
      }

      var existing = await client
        .from('conversations')
        .select('*, listing:listings(id, title, listing_type, rent_price, sale_price, budget_price, image_urls), buyer:profiles!buyer_id(id, username, full_name, rating, rating_count, handshake_count), seller:profiles!seller_id(id, username, full_name, rating, rating_count, handshake_count)')
        .eq('listing_id', listing.id)
        .eq('buyer_id', uid)
        .maybeSingle();

      if (existing.data) return existing.data;
      if (existing.error && existing.error.code !== 'PGRST116') throw existing.error;

      var created = await client
        .from('conversations')
        .insert({
          listing_id: listing.id,
          buyer_id: uid,
          seller_id: sellerId,
          category_tab: mapListingTypeToTab(listing.listing_type)
        })
        .select('*, listing:listings(id, title, listing_type, rent_price, sale_price, budget_price, image_urls), buyer:profiles!buyer_id(id, username, full_name, rating, rating_count, handshake_count), seller:profiles!seller_id(id, username, full_name, rating, rating_count, handshake_count)')
        .single();

      if (created.error) throw created.error;
      return created.data;
    },

    getMyConversations: async function (categoryTab) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);

      var query = client
        .from('conversations')
        .select('*, listing:listings(id, title, listing_type, rent_price, sale_price, budget_price, image_urls), buyer:profiles!buyer_id(id, username, full_name, rating, rating_count, handshake_count), seller:profiles!seller_id(id, username, full_name, rating, rating_count, handshake_count)')
        .or('buyer_id.eq.' + uid + ',seller_id.eq.' + uid)
        .order('last_message_at', { ascending: false });

      if (categoryTab) {
        query = query.eq('category_tab', categoryTab);
      }

      var res = await query;
      if (res.error) throw res.error;
      return res.data || [];
    },

    markAsRead: async function (conv) {
      if (!conv || !conv.id) return;
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);

      var patch = {};
      if (conv.buyer_id === uid && conv.buyer_unread > 0) {
        patch.buyer_unread = 0;
      } else if (conv.seller_id === uid && conv.seller_unread > 0) {
        patch.seller_unread = 0;
      } else {
        return;
      }

      await client.from('conversations').update(patch).eq('id', conv.id);
    },

    getMessages: async function (conversationId) {
      var client = window.App.getSupabase();
      var res = await client
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });
      if (res.error) throw res.error;
      return res.data || [];
    },

    sendMessage: async function (conversationId, body, messageType) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      var clean = (body || '').trim();
      if (!clean) throw new Error('Boş mesaj gönderilemez.');

      var res = await client
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: uid,
          body: clean,
          message_type: messageType || 'text'
        })
        .select('*')
        .single();
      if (res.error) throw res.error;
      return res.data;
    },

    getLatestOffer: async function (conversationId) {
      var client = window.App.getSupabase();
      var res = await client
        .from('offers')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (res.error && res.error.code !== 'PGRST116') throw res.error;
      return res.data || null;
    },

    sendOffer: async function (params) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      var amount = Number(params.amount);
      if (isNaN(amount) || amount <= 0) {
        throw new Error('Lütfen 0\'dan büyük geçerli bir teklif tutarı girin.');
      }

      // Bekleyen eski teklifleri countered yap
      await client
        .from('offers')
        .update({ status: 'countered' })
        .eq('conversation_id', params.conversationId)
        .eq('status', 'pending');

      var res = await client
        .from('offers')
        .insert({
          conversation_id: params.conversationId,
          listing_id: params.listingId,
          buyer_id: params.buyerId,
          seller_id: params.sellerId,
          proposed_by: uid,
          amount: Math.round(amount * 100) / 100,
          period: params.period || 'tek_sefer',
          status: 'pending'
        })
        .select('*')
        .single();
      if (res.error) throw res.error;

      var unitTxt = params.period === 'gunluk' ? ' / günlük' : (params.period === 'aylik' ? ' / aylık' : '');
      await this.sendMessage(
        params.conversationId,
        '💰 Yeni fiyat teklifi gönderildi: ' + amount + ' ₺' + unitTxt,
        'offer'
      );
      return res.data;
    },

    acceptOffer: async function (offerId, conversationId) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);

      var res = await client
        .from('offers')
        .update({ status: 'accepted' })
        .eq('id', offerId)
        .neq('proposed_by', uid)
        .select('*')
        .single();
      if (res.error) throw res.error;

      await this.sendMessage(
        conversationId,
        '🤝 Fiyat teklifi (' + res.data.amount + ' ₺) onaylandı!',
        'system'
      );
      return res.data;
    },

    getMyOffers: async function () {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      var res = await client
        .from('offers')
        .select('*, listing:listings(id, title, image_urls), buyer:profiles!buyer_id(username), seller:profiles!seller_id(username)')
        .or('buyer_id.eq.' + uid + ',seller_id.eq.' + uid)
        .order('created_at', { ascending: false })
        .limit(30);
      if (res.error) throw res.error;
      return res.data || [];
    },

    subscribeToConversation: function (conversationId, onNewMessage, onOfferChange) {
      this.unsubscribe();
      var client = window.App.getSupabase();
      activeChannel = client
        .channel('conv-' + conversationId)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages', filter: 'conversation_id=eq.' + conversationId },
          function (payload) {
            if (payload && payload.new && onNewMessage) onNewMessage(payload.new);
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'offers', filter: 'conversation_id=eq.' + conversationId },
          function (payload) {
            if (payload && payload.new && onOfferChange) onOfferChange(payload.new);
          }
        )
        .subscribe();
    },

    unsubscribe: function () {
      if (activeChannel) {
        try {
          window.App.getSupabase().removeChannel(activeChannel);
        } catch (_e) {}
        activeChannel = null;
      }
    }
  };
})();

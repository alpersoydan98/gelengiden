// =========================================================================
// FAVORILER, TAKIP VE ARAMA GECMISI SERVISI (SUPABASE)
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

  window.App.services.social = {
    getMyFavoriteIds: async function () {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      var res = await client
        .from('favorites')
        .select('listing_id')
        .eq('user_id', uid);
      if (res.error) throw res.error;
      return (res.data || []).map(function (r) { return r.listing_id; });
    },

    getMyFavoriteListings: async function () {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      var res = await client
        .from('favorites')
        .select('listing_id, created_at, listing:listings(*, owner:profiles!owner_id(id, full_name, username, rating, rating_count, is_verified))')
        .eq('user_id', uid)
        .order('created_at', { ascending: false });
      if (res.error) throw res.error;
      return (res.data || [])
        .map(function (r) { return r.listing; })
        .filter(Boolean);
    },

    toggleFavorite: async function (listingId, currentlyFavorited) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);

      if (currentlyFavorited) {
        var delRes = await client
          .from('favorites')
          .delete()
          .eq('user_id', uid)
          .eq('listing_id', listingId);
        if (delRes.error) throw delRes.error;
        return false;
      }

      var insRes = await client
        .from('favorites')
        .upsert(
          { user_id: uid, listing_id: listingId },
          { onConflict: 'user_id,listing_id' }
        );
      if (insRes.error) throw insRes.error;
      return true;
    },

    isFollowing: async function (targetUserId) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      if (!targetUserId || targetUserId === uid) return false;

      var res = await client
        .from('follows')
        .select('following_id')
        .eq('follower_id', uid)
        .eq('following_id', targetUserId)
        .maybeSingle();
      if (res.error) throw res.error;
      return Boolean(res.data);
    },

    toggleFollow: async function (targetUserId, currentlyFollowing) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      if (!targetUserId || targetUserId === uid) {
        throw new Error('Kendinizi takip edemezsiniz.');
      }

      if (currentlyFollowing) {
        var delRes = await client
          .from('follows')
          .delete()
          .eq('follower_id', uid)
          .eq('following_id', targetUserId);
        if (delRes.error) throw delRes.error;
        return false;
      }

      var insRes = await client
        .from('follows')
        .upsert(
          { follower_id: uid, following_id: targetUserId },
          { onConflict: 'follower_id,following_id' }
        );
      if (insRes.error) throw insRes.error;
      return true;
    },

    getSearchHistory: async function () {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      var res = await client
        .from('search_history')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: false })
        .limit(12);
      if (res.error) throw res.error;
      return res.data || [];
    },

    addSearchHistory: async function (query) {
      var clean = (query || '').trim();
      if (!clean) return;
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);

      await client
        .from('search_history')
        .delete()
        .eq('user_id', uid)
        .ilike('query', clean);

      var res = await client
        .from('search_history')
        .insert({ user_id: uid, query: clean });
      if (res.error) throw res.error;
    },

    removeSearchHistoryItem: async function (id) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      var res = await client
        .from('search_history')
        .delete()
        .eq('id', id)
        .eq('user_id', uid);
      if (res.error) throw res.error;
    },

    clearSearchHistory: async function () {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      var res = await client
        .from('search_history')
        .delete()
        .eq('user_id', uid);
      if (res.error) throw res.error;
    }
  };
})();

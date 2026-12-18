// =========================================================================
// KIRALAMA GUVENLIGI (TESLIM KANITI) VE BILDIRIM SERVISI
// =========================================================================
window.App = window.App || {};
window.App.services = window.App.services || {};

(function () {
  var INSPECTION_BUCKET = 'inspection-media';

  async function requireUserId(client) {
    var res = await client.auth.getUser();
    if (res.error) throw res.error;
    var user = res.data ? res.data.user : null;
    if (!user) throw new Error('Lütfen giriş yapın.');
    return user.id;
  }

  window.App.services.safety = {
    getOrCreateInspection: async function (conv) {
      var client = window.App.getSupabase();
      await requireUserId(client);
      if (!conv || !conv.id) throw new Error('Konuşma bilgisi bulunamadı.');

      var existing = await client
        .from('rental_inspections')
        .select('*')
        .eq('conversation_id', conv.id)
        .maybeSingle();

      if (existing.data) return existing.data;
      if (existing.error && existing.error.code !== 'PGRST116') throw existing.error;

      var created = await client
        .from('rental_inspections')
        .insert({
          conversation_id: conv.id,
          listing_id: conv.listing_id,
          owner_id: conv.seller_id,
          renter_id: conv.buyer_id,
          status: 'awaiting_handover'
        })
        .select('*')
        .single();

      if (created.error) throw created.error;
      return created.data;
    },

    uploadMediaFiles: async function (fileList) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      if (!fileList || !fileList.length) return [];

      var urls = [];
      for (var i = 0; i < fileList.length; i++) {
        var file = fileList[i];
        var ext = (file.name && file.name.indexOf('.') !== -1)
          ? file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '')
          : 'jpg';
        if (!ext) ext = 'jpg';
        var path = uid + '/' + Date.now() + '_' + i + '.' + ext;

        var up = await client.storage.from(INSPECTION_BUCKET).upload(path, file, {
          contentType: file.type || 'application/octet-stream',
          cacheControl: '3600',
          upsert: false
        });
        if (up.error) throw up.error;

        var pub = client.storage.from(INSPECTION_BUCKET).getPublicUrl(path);
        if (pub && pub.data && pub.data.publicUrl) {
          urls.push(pub.data.publicUrl);
        }
      }
      return urls;
    },

    updateInspection: async function (id, patch) {
      var client = window.App.getSupabase();
      await requireUserId(client);
      var res = await client
        .from('rental_inspections')
        .update(patch)
        .eq('id', id)
        .select('*')
        .single();
      if (res.error) throw res.error;
      return res.data;
    }
  };

  window.App.services.notifications = {
    getMyNotifications: async function (filterTab) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      var query = client
        .from('notifications')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: false })
        .limit(40);

      if (filterTab === 'teklif') {
        query = query.in('kind', ['offer', 'offer_accepted']);
      } else if (filterTab === 'yorum') {
        query = query.in('kind', ['message', 'comment', 'inspection']);
      }

      var res = await query;
      if (res.error) throw res.error;
      return res.data || [];
    },

    getUnreadCount: async function () {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      var res = await client
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', uid)
        .eq('is_read', false);
      if (res.error) return 0;
      return res.count || 0;
    },

    markAsRead: async function (id) {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      await client
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id)
        .eq('user_id', uid);
    },

    markAllRead: async function () {
      var client = window.App.getSupabase();
      var uid = await requireUserId(client);
      await client
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', uid)
        .eq('is_read', false);
    }
  };
})();

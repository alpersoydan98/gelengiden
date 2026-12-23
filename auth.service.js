// =========================================================================
// KIMLIK DOGRULAMA VE PROFIL SERVISI (SUPABASE AUTH + PROFILES)
// =========================================================================
window.App = window.App || {};
window.App.services = window.App.services || {};

(function () {
  function mapAuthError(err) {
    if (!err) return 'Bilinmeyen bir hata oluştu.';
    var msg = (err.message || String(err)).toLowerCase();

    if (msg.indexOf('invalid login credentials') !== -1) {
      return 'E-posta veya şifre hatalı.';
    }
    if (msg.indexOf('user already registered') !== -1) {
      return 'Bu e-posta adresi zaten kayıtlı. Giriş yapabilirsiniz.';
    }
    if (msg.indexOf('email not confirmed') !== -1) {
      return 'Lütfen e-posta adresinize gelen doğrulama bağlantısına tıklayın.';
    }
    if (msg.indexOf('password should be at least') !== -1) {
      return 'Şifreniz en az 6 karakter olmalıdır.';
    }
    if (msg.indexOf('unable to validate email address') !== -1 || msg.indexOf('invalid format') !== -1) {
      return 'Lütfen geçerli bir e-posta adresi girin.';
    }
    if (msg.indexOf('rate limit') !== -1 || msg.indexOf('security purposes') !== -1) {
      return 'Çok fazla deneme yaptınız. Lütfen biraz bekleyip tekrar deneyin.';
    }
    if (msg.indexOf('config.js') !== -1) {
      return err.message;
    }
    return err.message || 'İşlem sırasında bir hata oluştu.';
  }

  function buildUsernameFromInput(fullName, email) {
    var base = (email || '').split('@')[0] || fullName || 'ogrenci';
    base = base.toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (base.length < 3) base = 'ogrenci';
    return base;
  }

  async function ensureProfileRow(client, user, fullName) {
    if (!user || !user.id) return null;

    var existing = await client
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (existing.data) return existing.data;
    if (existing.error && existing.error.code !== 'PGRST116') {
      throw existing.error;
    }

    var fallbackUsername =
      buildUsernameFromInput(fullName, user.email) + '_' + user.id.slice(0, 4);

    var created = await client
      .from('profiles')
      .upsert(
        {
          id: user.id,
          full_name: fullName || (user.user_metadata && user.user_metadata.full_name) || '',
          username: fallbackUsername,
          is_verified: Boolean(user.email && user.email.toLowerCase().endsWith('.edu.tr'))
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (created.error) throw created.error;
    return created.data;
  }

  window.App.services.auth = {
    mapError: mapAuthError,

    register: async function (fullName, email, password) {
      var client = window.App.getSupabase();
      var cleanName = (fullName || '').trim();
      var cleanEmail = (email || '').trim().toLowerCase();

      if (!cleanName) throw new Error('Lütfen adınızı ve soyadınızı girin.');
      if (!cleanEmail) throw new Error('Lütfen e-posta adresinizi girin.');
      if (!password || password.length < 6) {
        throw new Error('Şifreniz en az 6 karakter olmalıdır.');
      }

      var usernameHint = buildUsernameFromInput(cleanName, cleanEmail);

      var res = await client.auth.signUp({
        email: cleanEmail,
        password: password,
        options: {
          data: {
            full_name: cleanName,
            username: usernameHint
          }
        }
      });

      if (res.error) throw res.error;

      var profile = null;
      if (res.data && res.data.session && res.data.user) {
        profile = await ensureProfileRow(client, res.data.user, cleanName);
      }

      return {
        user: res.data ? res.data.user : null,
        session: res.data ? res.data.session : null,
        profile: profile,
        needsEmailConfirmation: Boolean(res.data && res.data.user && !res.data.session)
      };
    },

    login: async function (email, password) {
      var client = window.App.getSupabase();
      var cleanEmail = (email || '').trim().toLowerCase();

      if (!cleanEmail) throw new Error('Lütfen e-posta adresinizi girin.');
      if (!password) throw new Error('Lütfen şifrenizi girin.');

      var res = await client.auth.signInWithPassword({
        email: cleanEmail,
        password: password
      });

      if (res.error) throw res.error;

      var profile = await ensureProfileRow(client, res.data.user, '');
      return {
        user: res.data.user,
        session: res.data.session,
        profile: profile
      };
    },

    resetPassword: async function (email) {
      var client = window.App.getSupabase();
      var cleanEmail = (email || '').trim().toLowerCase();
      if (!cleanEmail) throw new Error('Şifre sıfırlamak için e-posta adresinizi yazın.');

      var res = await client.auth.resetPasswordForEmail(cleanEmail);
      if (res.error) throw res.error;
      return true;
    },

    logout: async function () {
      var client = window.App.getSupabase();
      var res = await client.auth.signOut();
      if (res.error) throw res.error;
      return true;
    },

    getSessionAndProfile: async function () {
      if (!window.App.isSupabaseConfigured()) {
        return { session: null, user: null, profile: null, configured: false };
      }
      var client = window.App.getSupabase();
      var sessRes = await client.auth.getSession();
      if (sessRes.error) throw sessRes.error;

      var session = sessRes.data ? sessRes.data.session : null;
      if (!session || !session.user) {
        return { session: null, user: null, profile: null, configured: true };
      }

      var profile = await ensureProfileRow(client, session.user, '');
      return {
        session: session,
        user: session.user,
        profile: profile,
        configured: true
      };
    },

    updateProfile: async function (updates) {
      var client = window.App.getSupabase();
      var userRes = await client.auth.getUser();
      if (userRes.error) throw userRes.error;
      var user = userRes.data ? userRes.data.user : null;
      if (!user) throw new Error('Oturum bulunamadı. Lütfen tekrar giriş yapın.');

      var payload = {};
      if (typeof updates.full_name === 'string') {
        payload.full_name = updates.full_name.trim();
      }
      if (typeof updates.username === 'string') {
        var cleanUser = updates.username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
        if (cleanUser.length < 3) {
          throw new Error('Kullanıcı adı en az 3 karakter (harf, rakam veya _) olmalıdır.');
        }
        payload.username = cleanUser;
      }
      ['phone', 'country', 'city', 'university', 'department', 'preferred_language', 'location_text'].forEach(function (field) {
        if (typeof updates[field] === 'string') {
          payload[field] = updates[field].trim();
        }
      });
      if (typeof updates.notifications_enabled === 'boolean') {
        payload.notifications_enabled = updates.notifications_enabled;
      }

      var res = await client
        .from('profiles')
        .update(payload)
        .eq('id', user.id)
        .select('*')
        .single();

      if (res.error) {
        if (res.error.code === '23505') {
          throw new Error('Bu kullanıcı adı başka bir öğrenci tarafından kullanılıyor.');
        }
        throw res.error;
      }
      return res.data;
    },

    changePassword: async function (newPassword) {
      var client = window.App.getSupabase();
      if (!newPassword || newPassword.length < 6) {
        throw new Error('Yeni şifreniz en az 6 karakter olmalıdır.');
      }
      var res = await client.auth.updateUser({ password: newPassword });
      if (res.error) throw res.error;
      return true;
    },

    onAuthStateChange: function (handler) {
      if (!window.App.isSupabaseConfigured()) return null;
      var client = window.App.getSupabase();
      return client.auth.onAuthStateChange(handler);
    }
  };
})();

// Supabase Client Tekil Baslatma Modulu
window.App = window.App || {};

window.App.getSupabase = function () {
  if (window.App._supabaseClient) {
    return window.App._supabaseClient;
  }

  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    throw new Error('Supabase SDK yuklenemedi. Lutfen internet baglantinizi kontrol edin.');
  }

  if (!window.App.isSupabaseConfigured()) {
    throw new Error('Supabase baglanti bilgileri (URL ve Publishable Key) js/config.js dosyasina girilmemis.');
  }

  var cfg = window.App.CONFIG;
  window.App._supabaseClient = window.supabase.createClient(
    cfg.SUPABASE_URL.trim(),
    cfg.SUPABASE_PUBLISHABLE_KEY.trim(),
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    }
  );

  return window.App._supabaseClient;
};

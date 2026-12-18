// =========================================================================
// GELENGIDEN KAMPUSTE - SUPABASE YAPILANDIRMASI (ASAMA 1)
// =========================================================================
// ONEMLI GUVENLIK KURALI:
// Buraya YALNIZCA "Project URL" ve herkese acik "Publishable Key" yazilir.
// "service_role" veya "secret" anahtarlari ASLA buraya eklenmez.
// =========================================================================

window.App = window.App || {};

window.App.CONFIG = {
  SUPABASE_URL: 'https://opkxbcgudmjsrpxkhrst.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_Z2oTcgFrWLjBoxZcasjFyg_UpRJDDvz'
};

window.App.isSupabaseConfigured = function () {
  var cfg = window.App.CONFIG || {};
  return Boolean(
    cfg.SUPABASE_URL &&
    cfg.SUPABASE_PUBLISHABLE_KEY &&
    cfg.SUPABASE_URL.indexOf('https://') === 0 &&
    cfg.SUPABASE_URL.indexOf('BURAYA_') === -1 &&
    cfg.SUPABASE_PUBLISHABLE_KEY.indexOf('BURAYA_') === -1
  );
};

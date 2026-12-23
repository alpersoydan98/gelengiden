// =========================================================================
// ANA UYGULAMA BASLATICI (ASAMA 1: SUPABASE BAGLANTISI & UYELIK SISTEMI)
// =========================================================================
window.App = window.App || {};

(function () {
  // Sekme gecis yardimcilari (Asama 2+ modulleri geldikce icerikleri dolacak)
  window.switchS9Tab = function (tab) {
    if (window.App.ui && window.App.ui.chat) {
      window.App.ui.chat.switchTab(tab);
    }
  };

  window.switchS17Tab = function (tab) {
    ['urunlerim', 'gecmis', 'aldiklarim'].forEach(function (t) {
      var el = document.getElementById('s17-tab-' + t);
      if (el) el.className = t === tab ? 'py-2 bg-white rounded-t-2xl font-medium' : 'py-2 font-medium';
    });
    if (window.App.ui && window.App.ui.listings) {
      window.App.ui.listings.loadMyListings(tab);
    }
  };

  window.switchS18Tab = function (tab) {
    if (window.App.ui && window.App.ui.notifications) {
      window.App.ui.notifications.switchTab(tab);
    }
  };

  window.switchS20Tab = function (tab) {
    if (window.App.ui && window.App.ui.cart) {
      window.App.ui.cart.switchTab(tab);
    }
  };

  window.stageNotice = function (stageName) {
    window.App.ui.showToast(stageName + ' özelliği sıradaki aşamada aktif edilecektir.');
  };

  async function bootApp() {
    if (window.App.ASSETS) {
      window.App.ASSETS.mountAll();
    }

    try {
      var info = await window.App.services.auth.getSessionAndProfile();

      if (!info.configured) {
        window.App.ui.goScreen('s3');
        window.App.ui.showToast('Supabase bağlantısı için js/config.js dosyasını doldurun.', 'error');
        return;
      }

      if (info.session && info.user) {
        window.App.state.session = info.session;
        window.App.state.user = info.user;
        window.App.state.profile = info.profile;
        window.App.ui.auth.renderProfileViews();
        window.App.ui.goScreen('s4');
      } else {
        window.App.ui.goScreen('s1');
      }

      window.App.services.auth.onAuthStateChange(function (_event, session) {
        window.App.state.session = session || null;
        window.App.state.user = session ? session.user : null;
        if (!session) {
          window.App.state.profile = null;
        }
      });
    } catch (err) {
      window.App.ui.goScreen('s3');
      window.App.ui.showToast(window.App.services.auth.mapError(err), 'error');
    }
  }

  document.addEventListener('DOMContentLoaded', bootApp);
})();

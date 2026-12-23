// =========================================================================
// EKRAN NAVIGASYONU, GERI TUSU DESTEGI VE BILDIRIM YARDIMCILARI
// =========================================================================
window.App = window.App || {};
window.App.ui = window.App.ui || {};

(function () {
  var bottomNavVisibleScreens = ['s4', 's6', 's7', 's9', 's16', 's17', 's19'];
  var protectedScreens = ['s4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 's12', 's13', 's14', 's15', 's16', 's17', 's18', 's19', 's20', 's21', 's22', 's23'];
  var modalIds = [
    's4-filter-modal', 'profile-edit-modal', 'favorites-modal', 'offers-list-modal',
    's10-offer-modal', 's21-password-modal', 's21-kvkk-modal', 'report-modal', 's23-ticket-modal'
  ];
  var toastTimer = null;
  var screenHistory = [];
  var handlingPopState = false;

  window.App.state = window.App.state || {
    currentScreen: 's1',
    session: null,
    user: null,
    profile: null
  };

  window.App.ui.showToast = function (message, type) {
    var el = document.getElementById('app-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'app-toast';
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.className = 'app-toast' + (type === 'error' ? ' toast-error' : type === 'success' ? ' toast-success' : '');
    el.classList.remove('hidden');

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.add('hidden');
    }, 3400);
  };

  window.App.ui.setButtonLoading = function (btn, isLoading, loadingText, defaultText) {
    if (!btn) return;
    btn.disabled = Boolean(isLoading);
    if (isLoading) {
      btn.dataset.originalText = defaultText || btn.textContent;
      btn.textContent = loadingText || 'Bekleyin...';
      btn.style.opacity = '0.7';
    } else {
      btn.textContent = defaultText || btn.dataset.originalText || btn.textContent;
      btn.style.opacity = '1';
    }
  };

  function closeOpenModalIfAny() {
    for (var i = 0; i < modalIds.length; i++) {
      var m = document.getElementById(modalIds[i]);
      if (m && !m.classList.contains('hidden')) {
        m.classList.add('hidden');
        return true;
      }
    }
    return false;
  }

  function pushBrowserState(screenId) {
    if (handlingPopState) return;
    try {
      if (window.history && typeof window.history.pushState === 'function') {
        window.history.pushState({ screen: screenId }, '', '#/' + screenId);
      }
    } catch (_e) {}
  }

  window.App.ui.goScreen = function (id, options) {
    var opts = options || {};
    var hasSession = Boolean(window.App.state && window.App.state.session);
    if (protectedScreens.indexOf(id) !== -1 && !hasSession) {
      window.App.ui.showToast('Devam etmek için lütfen giriş yapın.', 'error');
      id = 's3';
    }

    var activeId = id;
    if (id === 's19') {
      var tabEl = document.getElementById('s17-tab-gecmis');
      if (tabEl) tabEl.innerText = 'Arşiv';
      activeId = 's17';
      window.App.state.currentScreen = 's19';
    } else {
      var tabElReset = document.getElementById('s17-tab-gecmis');
      if (tabElReset) tabElReset.innerText = 'Geçmiş';
      window.App.state.currentScreen = id;
    }

    if (!opts.skipHistory) {
      if (id === 's4' && screenHistory.length && ['s1', 's2', 's3'].indexOf(screenHistory[screenHistory.length - 1]) !== -1) {
        screenHistory = ['s4'];
      } else if (!screenHistory.length || screenHistory[screenHistory.length - 1] !== id) {
        screenHistory.push(id);
        if (screenHistory.length > 30) screenHistory.shift();
      }
      pushBrowserState(id);
    }

    document.querySelectorAll('.screen-node').forEach(function (node) {
      if (node.id === activeId) node.classList.remove('hidden');
      else node.classList.add('hidden');
    });

    var nav = document.getElementById('app-bottom-nav');
    if (nav) {
      if (bottomNavVisibleScreens.indexOf(window.App.state.currentScreen) !== -1) {
        nav.classList.remove('hidden');
      } else {
        nav.classList.add('hidden');
      }
    }

    if (activeId === 's4' && window.App.ui.feed) {
      window.App.ui.feed.loadFeed();
    }
    if (activeId === 's6' && window.App.ui.feed) {
      window.App.ui.feed.loadNeedsFeed();
    }
    if (activeId === 's7' && window.App.ui.feed) {
      window.App.ui.feed.loadHousingFeed();
    }
    if (activeId === 's18' && window.App.ui.notifications) {
      window.App.ui.notifications.load();
    }
    if (activeId === 's20' && window.App.ui.cart) {
      window.App.ui.cart.load();
    }
    if (activeId === 's21' && window.App.ui.settings) {
      window.App.ui.settings.render();
    }
    if (activeId === 's22' && window.App.ui.account) {
      window.App.ui.account.load();
    }
    if (activeId === 's23' && window.App.ui.support) {
      window.App.ui.support.load();
    }
    if (hasSession && window.App.ui.notifications) {
      window.App.ui.notifications.refreshBadge();
    }
    if (activeId === 's9' && window.App.ui.chat) {
      window.App.ui.chat.loadConversations();
    }
    if (activeId !== 's10' && window.App.services && window.App.services.chat) {
      window.App.services.chat.unsubscribe();
    }
    if ((activeId === 's16' || activeId === 's17') && window.App.ui.auth) {
      window.App.ui.auth.renderProfileViews();
    }
    if (activeId === 's17' && window.App.ui.listings) {
      var targetTab = id === 's19' ? 'gecmis' : (window.App.state.s17RequestedTab || 'urunlerim');
      window.App.state.s17RequestedTab = null;
      if (typeof window.switchS17Tab === 'function') {
        window.switchS17Tab(targetTab);
      } else {
        window.App.ui.listings.loadMyListings(targetTab);
      }
    }
  };

  window.App.ui.goBack = function () {
    if (closeOpenModalIfAny()) return true;

    if (screenHistory.length > 1) {
      screenHistory.pop();
      var prev = screenHistory[screenHistory.length - 1];
      window.App.ui.goScreen(prev, { skipHistory: true });
      return true;
    }

    var curr = window.App.state.currentScreen;
    var hasSession = Boolean(window.App.state && window.App.state.session);
    if (hasSession && curr !== 's4') {
      screenHistory = ['s4'];
      window.App.ui.goScreen('s4', { skipHistory: true });
      return true;
    }
    return false;
  };

  // Android / Tarayici geri tusu dinleyicileri
  window.addEventListener('popstate', function () {
    handlingPopState = true;
    try {
      var handled = window.App.ui.goBack();
      if (handled) pushBrowserState(window.App.state.currentScreen);
    } finally {
      handlingPopState = false;
    }
  });

  document.addEventListener('backbutton', function (ev) {
    if (window.App.ui.goBack()) {
      if (ev && ev.preventDefault) ev.preventDefault();
    }
  });

  document.addEventListener('DOMContentLoaded', function () {
    try {
      var capApp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
      if (capApp && typeof capApp.addListener === 'function') {
        capApp.addListener('backButton', function () {
          var wentBack = window.App.ui.goBack();
          if (!wentBack && typeof capApp.exitApp === 'function') {
            capApp.exitApp();
          }
        });
      }
    } catch (_e) {}
  });

  window.goScreen = window.App.ui.goScreen;
  window.goBack = window.App.ui.goBack;
})();

// =========================================================================
// KIMLIK DOGRULAMA VE PROFIL ARAYUZ YONETIMI (s1, s2, s3, s16, s17)
// =========================================================================
window.App = window.App || {};
window.App.ui = window.App.ui || {};

(function () {
  var authService = function () { return window.App.services.auth; };
  var ui = function () { return window.App.ui; };

  function renderStarsHtml(ratingValue) {
    var filled = Math.round(Number(ratingValue) || 0);
    var html = '';
    for (var i = 1; i <= 5; i++) {
      html += i <= filled
        ? '<span class="text-amber-400">★</span>'
        : '<span class="text-slate-300">★</span>';
    }
    return html;
  }

  window.App.ui.auth = {
    togglePasswordVisibility: function (inputId, btn) {
      var inp = document.getElementById(inputId);
      if (!inp) return;
      var show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      if (btn) {
        btn.setAttribute('aria-label', show ? 'Şifreyi gizle' : 'Şifreyi göster');
        btn.textContent = show ? '🙈' : '👁️';
      }
    },

    renderProfileViews: function () {
      var user = window.App.state.user;
      var profile = window.App.state.profile;
      var usernameText = profile && profile.username
        ? '@' + profile.username
        : (user && user.email ? '@' + user.email.split('@')[0] : '@kullanici');

      var rating = profile ? Number(profile.rating || 0).toFixed(1) : '0.0';
      var ratingCount = profile ? Number(profile.rating_count || 0) : 0;
      var handshakes = profile ? Number(profile.handshake_count || 0) : 0;

      // s16 & s17 kullanici adi, puan ve el sikisma alanlari
      ['s16-username', 's17-username'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.textContent = usernameText;
      });

      ['s16-stars', 's17-stars'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.innerHTML = renderStarsHtml(rating);
      });

      ['s16-rating-text', 's17-rating-text'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.textContent = rating + ' (' + ratingCount + ')';
      });

      ['s16-handshakes', 's17-handshakes'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.textContent = String(handshakes);
      });

      // s17 istatistik sayaclari
      var statsMap = {
        's17-stat-sales': profile ? (profile.sales_count || 0) : 0,
        's17-stat-rentals': profile ? (profile.rentals_count || 0) : 0,
        's17-stat-followers': profile ? (profile.followers_count || 0) : 0,
        's17-stat-following': profile ? (profile.following_count || 0) : 0
      };
      Object.keys(statsMap).forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.textContent = String(statsMap[id]);
      });
    },

    handleRegister: async function () {
      var nameEl = document.getElementById('reg-name');
      var emailEl = document.getElementById('reg-email');
      var passEl = document.getElementById('reg-password');
      var btn = document.getElementById('btn-register');

      ui().setButtonLoading(btn, true, 'Kayıt yapılıyor...', 'Üye ol');
      try {
        var result = await authService().register(
          nameEl ? nameEl.value : '',
          emailEl ? emailEl.value : '',
          passEl ? passEl.value : ''
        );

        if (result.needsEmailConfirmation) {
          ui().showToast('Kayıt oluşturuldu! Lütfen e-postanızı doğrulayıp giriş yapın.', 'success');
          if (emailEl && document.getElementById('login-email')) {
            document.getElementById('login-email').value = emailEl.value.trim();
          }
          ui().goScreen('s3');
        } else {
          window.App.state.session = result.session;
          window.App.state.user = result.user;
          window.App.state.profile = result.profile;
          ui().showToast('Hoş geldin! Hesabın oluşturuldu.', 'success');
          ui().goScreen('s4');
        }
      } catch (err) {
        ui().showToast(authService().mapError(err), 'error');
      } finally {
        ui().setButtonLoading(btn, false, null, 'Üye ol');
      }
    },

    handleLogin: async function () {
      var emailEl = document.getElementById('login-email');
      var passEl = document.getElementById('login-password');
      var btn = document.getElementById('btn-login');

      ui().setButtonLoading(btn, true, 'Giriş yapılıyor...', 'Giriş');
      try {
        var result = await authService().login(
          emailEl ? emailEl.value : '',
          passEl ? passEl.value : ''
        );
        window.App.state.session = result.session;
        window.App.state.user = result.user;
        window.App.state.profile = result.profile;
        ui().showToast('Giriş başarılı!', 'success');
        ui().goScreen('s4');
      } catch (err) {
        ui().showToast(authService().mapError(err), 'error');
      } finally {
        ui().setButtonLoading(btn, false, null, 'Giriş');
      }
    },

    handleForgotPassword: async function () {
      var emailEl = document.getElementById('login-email');
      var email = emailEl ? emailEl.value.trim() : '';
      if (!email) {
        email = prompt('Şifre sıfırlama bağlantısı gönderilecek e-posta adresinizi girin:') || '';
      }
      if (!email.trim()) return;

      try {
        await authService().resetPassword(email);
        ui().showToast('Şifre sıfırlama bağlantısı e-postanıza gönderildi.', 'success');
      } catch (err) {
        ui().showToast(authService().mapError(err), 'error');
      }
    },

    handleLogout: async function () {
      try {
        await authService().logout();
        window.App.state.session = null;
        window.App.state.user = null;
        window.App.state.profile = null;
        ui().showToast('Çıkış yapıldı.', 'success');
        ui().goScreen('s3');
      } catch (err) {
        ui().showToast(authService().mapError(err), 'error');
      }
    },

    openProfileEditModal: function () {
      var modal = document.getElementById('profile-edit-modal');
      var user = window.App.state.user;
      var profile = window.App.state.profile;
      if (!modal) return;

      document.getElementById('edit-full-name').value = profile ? (profile.full_name || '') : '';
      document.getElementById('edit-username').value = profile ? (profile.username || '') : '';
      document.getElementById('edit-email-readonly').textContent = user ? (user.email || '-') : '-';
      document.getElementById('edit-verified-badge').textContent =
        profile && profile.is_verified ? 'Onaylı Öğrenci (.edu.tr)' : 'Standart Üye';

      modal.classList.remove('hidden');
    },

    closeProfileEditModal: function () {
      var modal = document.getElementById('profile-edit-modal');
      if (modal) modal.classList.add('hidden');
    },

    saveProfileEdit: async function () {
      var fullName = document.getElementById('edit-full-name').value;
      var username = document.getElementById('edit-username').value;
      var btn = document.getElementById('btn-save-profile');

      ui().setButtonLoading(btn, true, 'Kaydediliyor...', 'Kaydet');
      try {
        var updated = await authService().updateProfile({
          full_name: fullName,
          username: username
        });
        window.App.state.profile = updated;
        window.App.ui.auth.renderProfileViews();
        window.App.ui.auth.closeProfileEditModal();
        ui().showToast('Profil bilgilerin güncellendi.', 'success');
      } catch (err) {
        ui().showToast(authService().mapError(err), 'error');
      } finally {
        ui().setButtonLoading(btn, false, null, 'Kaydet');
      }
    }
  };
})();

// =========================================================================
// KIRALAMA GUVENLIGI (s13, s14, s15) VE BILDIRIMLER (s18) ARAYUZU
// =========================================================================
window.App = window.App || {};
window.App.ui = window.App.ui || {};

(function () {
  var ui = function () { return window.App.ui; };
  var safetySvc = function () { return window.App.services.safety; };
  var notifSvc = function () { return window.App.services.notifications; };

  var safetyState = {
    conv: null,
    inspection: null,
    pendingHandoverFiles: [],
    pendingReturnFiles: []
  };

  var notifState = {
    tab: 'tum',
    items: []
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderMediaTiles(urls, localFiles) {
    var items = (urls || []).map(function (u) {
      var isVid = /\.(mp4|webm|mov)(\?|$)/i.test(u);
      return isVid
        ? '<video src="' + escapeHtml(u) + '" controls class="h-24 w-full object-cover bg-black"></video>'
        : '<img src="' + escapeHtml(u) + '" class="h-24 w-full object-cover">';
    });
    (localFiles || []).forEach(function (f) {
      var objUrl = URL.createObjectURL(f);
      var isVid = f.type && f.type.indexOf('video/') === 0;
      items.push(
        isVid
          ? '<video src="' + objUrl + '" class="h-24 w-full object-cover bg-black"></video>'
          : '<img src="' + objUrl + '" class="h-24 w-full object-cover">'
      );
    });
    return items.slice(0, 2).join('');
  }

  function renderSafetyViews() {
    var insp = safetyState.inspection;
    var conv = safetyState.conv;
    if (!insp || !conv) return;

    var uid = window.App.state.user ? window.App.state.user.id : null;
    var isOwner = uid === insp.owner_id;
    var isRenter = uid === insp.renter_id;

    // 1) Duruma gore uygun ekrani sec (s13 -> s14 -> s15)
    if (insp.status === 'awaiting_handover') {
      var s13Tiles = document.getElementById('s13-media-tiles');
      var s13Count = document.getElementById('s13-media-count');
      var totalS13 = (insp.handover_media_urls || []).length + safetyState.pendingHandoverFiles.length;
      if (s13Count) s13Count.textContent = totalS13 + '/20';
      if (s13Tiles) {
        s13Tiles.innerHTML = renderMediaTiles(insp.handover_media_urls, safetyState.pendingHandoverFiles);
      }
      var s13Btn = document.getElementById('btn-s13-submit');
      if (s13Btn) {
        s13Btn.classList.toggle('hidden', !isOwner);
      }
      ui().goScreen('s13');
    } else if (insp.status === 'pending_renter_approval') {
      var s14Tiles = document.getElementById('s14-media-tiles');
      var s14Count = document.getElementById('s14-media-count');
      if (s14Count) s14Count.textContent = (insp.handover_media_urls || []).length + '/20';
      if (s14Tiles) s14Tiles.innerHTML = renderMediaTiles(insp.handover_media_urls, []);

      var s14RenterBtn = document.getElementById('btn-s14-approve');
      var s14WaitLabel = document.getElementById('s14-wait-label');
      if (s14RenterBtn) s14RenterBtn.classList.toggle('hidden', !isRenter);
      if (s14WaitLabel) {
        s14WaitLabel.textContent = isRenter
          ? 'Ürün sahibinin yüklediği görselleri inceleyip onaylayın'
          : 'Kullanıcı onayladıktan sonra kiralama işlemi başlayacak';
      }
      ui().goScreen('s14');
    } else {
      // active_rental, pending_return_approval, completed -> s15
      var s15HandoverTiles = document.getElementById('s15-handover-tiles');
      var s15HandoverCount = document.getElementById('s15-handover-count');
      if (s15HandoverCount) s15HandoverCount.textContent = String((insp.handover_media_urls || []).length);
      if (s15HandoverTiles) s15HandoverTiles.innerHTML = renderMediaTiles(insp.handover_media_urls, []);

      var s15ReturnTiles = document.getElementById('s15-return-tiles');
      if (s15ReturnTiles) {
        s15ReturnTiles.innerHTML = renderMediaTiles(insp.return_media_urls, safetyState.pendingReturnFiles);
      }

      var returnBtn = document.getElementById('btn-s15-return');
      var ownerApproveBtn = document.getElementById('btn-s15-complete');
      var statusTxt = document.getElementById('s15-status-text');

      if (returnBtn) returnBtn.classList.toggle('hidden', !(isRenter && insp.status === 'active_rental'));
      if (ownerApproveBtn) ownerApproveBtn.classList.toggle('hidden', !(isOwner && insp.status === 'pending_return_approval'));

      if (statusTxt) {
        if (insp.status === 'active_rental') statusTxt.textContent = 'Kiralama aktif. İade ederken fotoğraf/video yükleyin.';
        else if (insp.status === 'pending_return_approval') statusTxt.textContent = 'İade kanıtı yüklendi. Ürün sahibinin onayı bekleniyor ...';
        else statusTxt.textContent = 'Teslim ve iade süreci tamamlandı ✓';
      }

      ui().goScreen('s15');
    }
  }

  window.App.ui.safety = {
    openFromActiveChat: async function () {
      var conv = window.App.ui.chat && window.App.ui.chat.getActiveConv
        ? window.App.ui.chat.getActiveConv()
        : null;
      if (!conv) {
        ui().showToast('Lütfen önce bir sohbete girin.', 'error');
        return;
      }
      safetyState.conv = conv;
      safetyState.pendingHandoverFiles = [];
      safetyState.pendingReturnFiles = [];

      try {
        safetyState.inspection = await safetySvc().getOrCreateInspection(conv);
        renderSafetyViews();
      } catch (err) {
        ui().showToast(err.message || 'Kiralama güvenliği açılamadı.', 'error');
      }
    },

    triggerHandoverCapture: function () {
      var inp = document.getElementById('s13-media-input');
      if (inp) { inp.value = ''; inp.click(); }
    },

    onHandoverFilesSelected: function (files) {
      if (!files || !files.length) return;
      for (var i = 0; i < files.length; i++) {
        safetyState.pendingHandoverFiles.push(files[i]);
      }
      renderSafetyViews();
    },

    submitHandoverProof: async function () {
      if (!safetyState.inspection) return;
      var existing = safetyState.inspection.handover_media_urls || [];
      if (!existing.length && !safetyState.pendingHandoverFiles.length) {
        ui().showToast('Lütfen en az 1 fotoğraf veya video yükleyin.', 'error');
        return;
      }

      var btn = document.getElementById('btn-s13-submit');
      ui().setButtonLoading(btn, true, 'Yükleniyor...', 'Onaya Gönder');
      try {
        var uploaded = await safetySvc().uploadMediaFiles(safetyState.pendingHandoverFiles);
        var allUrls = existing.concat(uploaded);
        safetyState.inspection = await safetySvc().updateInspection(safetyState.inspection.id, {
          handover_media_urls: allUrls,
          status: 'pending_renter_approval'
        });
        safetyState.pendingHandoverFiles = [];
        ui().showToast('Teslim kanıtları kiracının onayına gönderildi.', 'success');
        renderSafetyViews();
      } catch (err) {
        ui().showToast(err.message || 'Yükleme başarısız.', 'error');
      } finally {
        ui().setButtonLoading(btn, false, null, 'Onaya Gönder');
      }
    },

    approveHandoverAsRenter: async function () {
      if (!safetyState.inspection) return;
      var btn = document.getElementById('btn-s14-approve');
      ui().setButtonLoading(btn, true, 'Onaylanıyor...', 'Onayla');
      try {
        safetyState.inspection = await safetySvc().updateInspection(safetyState.inspection.id, {
          handover_approved_by_renter: true,
          status: 'active_rental'
        });
        ui().showToast('Teslim durumu onaylandı!', 'success');
        renderSafetyViews();
      } catch (err) {
        ui().showToast(err.message || 'Onaylanamadı.', 'error');
      } finally {
        ui().setButtonLoading(btn, false, null, 'Onayla');
      }
    },

    triggerReturnCapture: function () {
      var inp = document.getElementById('s15-media-input');
      if (inp) { inp.value = ''; inp.click(); }
    },

    onReturnFilesSelected: function (files) {
      if (!files || !files.length) return;
      for (var i = 0; i < files.length; i++) {
        safetyState.pendingReturnFiles.push(files[i]);
      }
      renderSafetyViews();
    },

    submitReturnProof: async function () {
      if (!safetyState.inspection) return;
      var existing = safetyState.inspection.return_media_urls || [];
      if (!existing.length && !safetyState.pendingReturnFiles.length) {
        ui().showToast('Lütfen iade fotoğrafı veya videosu seçin.', 'error');
        return;
      }

      var btn = document.getElementById('btn-s15-return');
      ui().setButtonLoading(btn, true, 'Gönderiliyor...', 'Teslim et');
      try {
        var uploaded = await safetySvc().uploadMediaFiles(safetyState.pendingReturnFiles);
        var allUrls = existing.concat(uploaded);
        safetyState.inspection = await safetySvc().updateInspection(safetyState.inspection.id, {
          return_media_urls: allUrls,
          status: 'pending_return_approval'
        });
        safetyState.pendingReturnFiles = [];
        ui().showToast('İade kanıtı ürün sahibine iletildi.', 'success');
        renderSafetyViews();
      } catch (err) {
        ui().showToast(err.message || 'İade gönderilemedi.', 'error');
      } finally {
        ui().setButtonLoading(btn, false, null, 'Teslim et');
      }
    },

    completeReturnAsOwner: async function () {
      if (!safetyState.inspection) return;
      var btn = document.getElementById('btn-s15-complete');
      ui().setButtonLoading(btn, true, 'Tamamlanıyor...', 'İadeyi Onayla');
      try {
        safetyState.inspection = await safetySvc().updateInspection(safetyState.inspection.id, {
          return_approved_by_owner: true,
          status: 'completed'
        });
        ui().showToast('İade onaylandı, kiralama tamamlandı ✓', 'success');
        renderSafetyViews();
      } catch (err) {
        ui().showToast(err.message || 'Onaylanamadı.', 'error');
      } finally {
        ui().setButtonLoading(btn, false, null, 'İadeyi Onayla');
      }
    }
  };

  window.App.ui.notifications = {
    refreshBadge: async function () {
      try {
        var count = await notifSvc().getUnreadCount();
        document.querySelectorAll('.js-bell-dot').forEach(function (dot) {
          dot.classList.toggle('hidden', count <= 0);
        });
      } catch (_e) {}
    },

    switchTab: function (tab) {
      notifState.tab = tab;
      ['tum', 'teklif', 'yorum'].forEach(function (t) {
        var el = document.getElementById('s18-tab-' + t);
        if (el) el.className = t === tab ? 'py-2 bg-white rounded-t-2xl font-medium' : 'py-2 font-medium';
      });
      this.load(tab);
    },

    load: async function (tab) {
      if (tab) notifState.tab = tab;
      var box = document.getElementById('s18-list');
      if (box) box.innerHTML = '<div class="p-6 text-center text-[13px] text-slate-500">Bildirimler yükleniyor...</div>';

      try {
        notifState.items = await notifSvc().getMyNotifications(notifState.tab);
        if (!box) return;

        if (!notifState.items.length) {
          box.innerHTML = '<div class="p-6 text-center text-[13px] text-slate-500">Henüz bildiriminiz bulunmuyor.</div>';
          return;
        }

        box.innerHTML = notifState.items.map(function (n) {
          var bg = n.is_read ? 'bg-[#F8F8FD]' : 'bg-[#EFEFFD]';
          var dot = n.is_read ? '' : '<span class="w-2.5 h-2.5 rounded-full bg-[#5550C4] shrink-0"></span>';
          return (
            '<div onclick="window.App.ui.notifications.openItem(\'' + n.id + '\', \'' + (n.conversation_id || '') + '\')" class="' + bg + ' px-4 py-3 flex items-center gap-3 cursor-pointer border-b border-white">' +
              '<div class="w-11 h-11 rounded-full border-2 border-red-500 flex items-center justify-center text-red-500 shrink-0">' +
                '<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5zm4.5 3.5a5 5 0 010 7"/></svg>' +
              '</div>' +
              '<div class="flex-1 text-[13.5px] text-slate-900 leading-snug">' + escapeHtml(n.title) + '</div>' +
              dot +
            '</div>'
          );
        }).join('');

        await this.refreshBadge();
      } catch (err) {
        if (box) box.innerHTML = '<div class="p-6 text-center text-[13px] text-rose-600">' + escapeHtml(err.message || 'Bildirimler alınamadı.') + '</div>';
      }
    },

    openItem: async function (notifId, conversationId) {
      try { await notifSvc().markAsRead(notifId); } catch (_e) {}
      await this.refreshBadge();
      if (conversationId && window.App.ui.chat && window.App.ui.chat.openConversationById) {
        await window.App.ui.chat.openConversationById(conversationId);
      } else {
        await this.load();
      }
    }
  };
})();

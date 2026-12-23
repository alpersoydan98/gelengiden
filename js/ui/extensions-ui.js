// =========================================================================
// SEPETIM (s20), AYARLAR (s21), KULLANICI BILGILERIM (s22), MUSTERI HIZMETLERI (s23)
// =========================================================================
window.App = window.App || {};
window.App.ui = window.App.ui || {};

(function () {
  var ui = function () { return window.App.ui; };
  var cartSvc = function () { return window.App.services.cart; };
  var supportSvc = function () { return window.App.services.support; };
  var reportsSvc = function () { return window.App.services.reports; };
  var authSvc = function () { return window.App.services.auth; };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // =========================================================================
  // 1) SEPETIM (SAYFA 22 / s20)
  // =========================================================================
  var cartState = {
    tab: 'tumu',
    items: [],
    appliedCoupon: null
  };

  function calcSelectedTotal() {
    var sum = 0;
    cartState.items.forEach(function (it) {
      if (it.selected) sum += Number(it.total_price || 0);
    });
    if (cartState.appliedCoupon && sum > 0) {
      if (cartState.appliedCoupon.discount_percent > 0) {
        sum = sum * (1 - cartState.appliedCoupon.discount_percent / 100);
      }
      if (cartState.appliedCoupon.discount_amount > 0) {
        sum = Math.max(0, sum - Number(cartState.appliedCoupon.discount_amount));
      }
    }
    return Math.round(sum * 100) / 100;
  }

  function renderCartView() {
    var listEl = document.getElementById('s20-list');
    var totalEl = document.getElementById('s20-total');
    var couponLabel = document.getElementById('s20-coupon-badge');

    if (couponLabel) {
      couponLabel.textContent = cartState.appliedCoupon
        ? ('Kupon: ' + cartState.appliedCoupon.code)
        : 'Kuponlarım';
    }

    var total = calcSelectedTotal();
    if (totalEl) totalEl.textContent = total.toLocaleString('tr-TR') + ' ₺';

    if (!listEl) return;
    if (!cartState.items.length) {
      listEl.innerHTML =
        '<div class="bg-[#F4F3FC] border border-indigo-100 rounded-2xl p-6 text-center text-[13px] text-slate-600 space-y-2">' +
          '<div>Sepetinizde henüz ürün bulunmuyor.</div>' +
          '<button type="button" onclick="goScreen(\'s4\')" class="btn-gelengi-navy px-4 py-1.5 rounded-full text-[12px] font-semibold">İlanlara Göz At</button>' +
        '</div>';
      return;
    }

    // Saticiya gore grupla
    var groups = {};
    var sellerOrder = [];
    cartState.items.forEach(function (it) {
      var sName = (it.seller && it.seller.username) ? ('@' + it.seller.username) : '@satici';
      if (!groups[sName]) {
        groups[sName] = [];
        sellerOrder.push(sName);
      }
      groups[sName].push(it);
    });

    listEl.innerHTML = sellerOrder.map(function (sellerHandle) {
      var rowsHtml = groups[sellerHandle].map(function (it) {
        var listing = it.listing || {};
        var cover = listing.image_urls && listing.image_urls.length ? listing.image_urls[0] : '';
        var thumbHtml = cover
          ? '<img src="' + escapeHtml(cover) + '" class="w-16 h-16 rounded-xl object-cover bg-white shrink-0 border border-slate-100">'
          : '<div class="w-16 h-16 rounded-xl bg-white flex items-center justify-center shrink-0 text-xl">📦</div>';
        var pillTxt = it.deal_type === 'satilik'
          ? 'Satın alma bedeli'
          : (it.rental_days + ' günlük kiralama bedeli');

        return (
          '<div class="flex items-center gap-3 py-2.5">' +
            '<button type="button" onclick="window.App.ui.cart.toggleItem(\'' + it.id + '\', ' + (!it.selected) + ')" class="w-6 h-6 rounded-full border-2 ' + (it.selected ? 'border-[#161365] flex items-center justify-center' : 'border-[#161365]/60') + ' shrink-0">' +
              (it.selected ? '<span class="w-3.5 h-3.5 rounded-full bg-[#161365]"></span>' : '') +
            '</button>' +
            thumbHtml +
            '<div class="flex-1 min-w-0">' +
              '<div class="text-[14px] font-medium text-slate-900 truncate">' + escapeHtml(listing.title || 'Ürün') + '</div>' +
              '<div class="flex items-center justify-between gap-2 mt-2">' +
                '<span class="px-2.5 py-0.5 rounded-full bg-[#E5E3FA] text-[#161365] text-[10px] font-medium">' + escapeHtml(pillTxt) + '</span>' +
                '<span class="btn-gelengi-navy px-3.5 py-1 rounded-full text-[11px] font-bold shrink-0">' + escapeHtml(Number(it.total_price).toLocaleString('tr-TR')) + ' ₺</span>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }).join('');

      var groupIds = groups[sellerHandle].map(function (x) { return x.id; }).join(',');
      return (
        '<div class="bg-gelengi-card rounded-2xl p-3 shadow-sm">' +
          '<div class="flex items-center justify-between pb-1.5 border-b border-indigo-200/60 text-[13px] text-slate-900 font-medium">' +
            '<span>' + escapeHtml(sellerHandle) + '</span>' +
            '<button type="button" onclick="window.App.ui.cart.removeGroup(\'' + groupIds + '\')" class="text-[#161365] text-base font-bold px-1">×</button>' +
          '</div>' +
          '<div class="divide-y divide-indigo-100/70">' + rowsHtml + '</div>' +
        '</div>'
      );
    }).join('');
  }

  window.App.ui.cart = {
    switchTab: function (tab) {
      cartState.tab = tab;
      ['tumu', 'satilik', 'kiralik'].forEach(function (t) {
        var el = document.getElementById('s20-tab-' + t);
        if (el) el.className = t === tab ? 'py-2 bg-white rounded-t-2xl font-medium' : 'py-2 font-medium';
      });
      this.load(tab);
    },

    load: async function (tab) {
      if (tab) cartState.tab = tab;
      var listEl = document.getElementById('s20-list');
      if (listEl) listEl.innerHTML = '<div class="p-6 text-center text-[13px] text-slate-500">Sepetiniz yükleniyor...</div>';
      try {
        cartState.items = await cartSvc().getMyCartItems(cartState.tab);
        renderCartView();
      } catch (err) {
        if (listEl) listEl.innerHTML = '<div class="p-6 text-center text-[13px] text-rose-600">' + escapeHtml(err.message || 'Sepet yüklenemedi.') + '</div>';
      }
    },

    toggleItem: async function (id, nextSelected) {
      try {
        await cartSvc().toggleSelect(id, nextSelected);
        cartState.items.forEach(function (x) {
          if (x.id === id) x.selected = nextSelected;
        });
        renderCartView();
      } catch (err) {
        ui().showToast(err.message || 'Seçim güncellenemedi.', 'error');
      }
    },

    removeGroup: async function (idsCsv) {
      var ids = String(idsCsv || '').split(',').filter(Boolean);
      try {
        for (var i = 0; i < ids.length; i++) {
          await cartSvc().removeItem(ids[i]);
        }
        await this.load();
      } catch (err) {
        ui().showToast(err.message || 'Sepetten kaldırılamadı.', 'error');
      }
    },

    promptCoupon: async function () {
      var code = prompt('Uygulamak istediğiniz kupon kodunu girin:');
      if (!code) return;
      try {
        cartState.appliedCoupon = await cartSvc().findCoupon(code);
        renderCartView();
        ui().showToast('Kupon uygulandı: ' + cartState.appliedCoupon.code, 'success');
      } catch (err) {
        ui().showToast(err.message || 'Kupon geçersiz.', 'error');
      }
    },

    checkoutSelected: async function () {
      var selectedItems = cartState.items.filter(function (x) { return x.selected; });
      if (!selectedItems.length) {
        ui().showToast('Lütfen tamamlamak için en az bir ürün seçin.', 'error');
        return;
      }

      var unavailable = selectedItems.filter(function (x) {
        return x.listing && x.listing.status && x.listing.status !== 'active';
      });
      if (unavailable.length) {
        ui().showToast('Sepetinizdeki bazı ürünler satıldığı veya kiralandığı için işleme devam edilemiyor.', 'error');
        await this.load();
        return;
      }

      var selectedIds = selectedItems.map(function (x) { return x.id; });
      try {
        await cartSvc().checkoutSelected(selectedIds);
        cartState.appliedCoupon = null;

        var firstConv = null;
        if (window.App.services.chat) {
          for (var i = 0; i < selectedItems.length; i++) {
            var it = selectedItems[i];
            var listingObj = it.listing
              ? Object.assign({}, it.listing, { owner_id: it.seller_id })
              : { id: it.listing_id, owner_id: it.seller_id, listing_type: it.deal_type };
            try {
              var conv = await window.App.services.chat.getOrCreateConversation(listingObj);
              if (!firstConv) firstConv = conv;
              var dealDesc = it.deal_type === 'satilik'
                ? 'Satın alma'
                : (it.rental_days + ' günlük kiralama');
              await window.App.services.chat.sendMessage(
                conv.id,
                '🛡️ Güvenli Ödeme seçildi (' + dealDesc + ' • ' + Number(it.total_price || 0).toLocaleString('tr-TR') + ' ₺). Ödeme ve teslimat noktasını buradan konuşarak belirleyebiliriz.',
                'text'
              );
            } catch (_convErr) {}
          }
        }

        ui().showToast('Güvenli ödeme talebi açıldı! Ödeme ve teslimat için mesajlaşabilirsiniz.', 'success');
        if (firstConv && window.App.ui.chat && window.App.ui.chat.enterConversation) {
          await window.App.ui.chat.enterConversation(firstConv);
        } else {
          ui().goScreen('s9');
        }
      } catch (err) {
        ui().showToast(err.message || 'İşlem tamamlanamadı.', 'error');
      }
    }
  };

  // =========================================================================
  // 2) AYARLAR VE GERI BILDIRIM / SIKAYET (SAYFA 23 / s21)
  // =========================================================================
  var activeReportKind = 'complaint';

  window.App.ui.settings = {
    render: function () {
      var p = window.App.state.profile || {};
      var locEl = document.getElementById('s21-loc-preview');
      var langEl = document.getElementById('s21-lang-preview');
      if (locEl) locEl.textContent = p.location_text || p.city || 'Belirtilmedi';
      if (langEl) langEl.textContent = p.preferred_language || 'Türkçe';
    },

    editLocation: async function () {
      var p = window.App.state.profile || {};
      var val = prompt('Konum / Kampüs bilgisi:', p.location_text || p.city || 'Kayseri - Erciyes');
      if (val === null) return;
      try {
        window.App.state.profile = await authSvc().updateProfile({ location_text: val });
        this.render();
        ui().showToast('Konum güncellendi.', 'success');
      } catch (err) {
        ui().showToast(err.message || 'Konum kaydedilemedi.', 'error');
      }
    },

    editLanguage: async function () {
      var p = window.App.state.profile || {};
      var next = (p.preferred_language === 'English') ? 'Türkçe' : 'English';
      try {
        window.App.state.profile = await authSvc().updateProfile({ preferred_language: next });
        this.render();
        ui().showToast('İletişim dili: ' + next, 'success');
      } catch (err) {
        ui().showToast(err.message || 'Dil güncellenemedi.', 'error');
      }
    },

    toggleNotifications: async function () {
      var p = window.App.state.profile || {};
      var next = !(p.notifications_enabled !== false);
      try {
        window.App.state.profile = await authSvc().updateProfile({ notifications_enabled: next });
        ui().showToast(next ? 'Bildirimler açıldı.' : 'Bildirimler sessize alındı.', 'success');
      } catch (err) {
        ui().showToast(err.message || 'Tercih güncellenemedi.', 'error');
      }
    },

    openPasswordModal: function () {
      var m = document.getElementById('s21-password-modal');
      var inp = document.getElementById('s21-new-password');
      if (inp) inp.value = '';
      if (m) m.classList.remove('hidden');
    },

    closePasswordModal: function () {
      var m = document.getElementById('s21-password-modal');
      if (m) m.classList.add('hidden');
    },

    submitPasswordChange: async function () {
      var inp = document.getElementById('s21-new-password');
      var btn = document.getElementById('btn-s21-pass-save');
      ui().setButtonLoading(btn, true, 'Kaydediliyor...', 'Güncelle');
      try {
        await authSvc().changePassword(inp ? inp.value : '');
        this.closePasswordModal();
        ui().showToast('Şifreniz güncellendi.', 'success');
      } catch (err) {
        ui().showToast(err.message || 'Şifre değiştirilemedi.', 'error');
      } finally {
        ui().setButtonLoading(btn, false, null, 'Güncelle');
      }
    },

    showKvkk: function () {
      var m = document.getElementById('s21-kvkk-modal');
      if (m) m.classList.remove('hidden');
    },

    closeKvkk: function () {
      var m = document.getElementById('s21-kvkk-modal');
      if (m) m.classList.add('hidden');
    },

    openReportModal: function (kind) {
      activeReportKind = kind === 'feedback' ? 'feedback' : 'complaint';
      var title = document.getElementById('report-modal-title');
      var txt = document.getElementById('report-modal-text');
      var m = document.getElementById('report-modal');
      if (title) title.textContent = activeReportKind === 'feedback' ? 'Geri Bildirim Ver' : 'Şikayet Bildir';
      if (txt) txt.value = '';
      if (m) m.classList.remove('hidden');
    },

    closeReportModal: function () {
      var m = document.getElementById('report-modal');
      if (m) m.classList.add('hidden');
    },

    submitReport: async function () {
      var txt = document.getElementById('report-modal-text');
      var btn = document.getElementById('btn-report-submit');
      ui().setButtonLoading(btn, true, 'Gönderiliyor...', 'Gönder');
      try {
        await reportsSvc().submitReport(activeReportKind, txt ? txt.value : '');
        this.closeReportModal();
        ui().showToast('Bildiriminiz iletildi, teşekkürler!', 'success');
      } catch (err) {
        ui().showToast(err.message || 'Gönderilemedi.', 'error');
      } finally {
        ui().setButtonLoading(btn, false, null, 'Gönder');
      }
    }
  };

  // =========================================================================
  // 3) KULLANICI BILGILERIM (SAYFA 24 / s22)
  // =========================================================================
  window.App.ui.account = {
    load: function () {
      var user = window.App.state.user;
      var p = window.App.state.profile || {};

      var nameHdr = document.getElementById('s22-card-name');
      var userHdr = document.getElementById('s22-card-username');
      var rentStat = document.getElementById('s22-stat-rentals');
      var saleStat = document.getElementById('s22-stat-sales');
      var ratStat = document.getElementById('s22-stat-rating');

      if (nameHdr) nameHdr.textContent = p.full_name || 'Öğrenci';
      if (userHdr) userHdr.textContent = '@' + (p.username || 'kullanici');
      if (rentStat) rentStat.textContent = String(p.rentals_count || 0);
      if (saleStat) saleStat.textContent = String(p.sales_count || 0);
      if (ratStat) ratStat.textContent = Number(p.rating || 0).toFixed(1).replace('.', ',');

      var map = {
        's22-full-name': p.full_name || '',
        's22-username': p.username || '',
        's22-email': user ? (user.email || '') : '',
        's22-phone': p.phone || '',
        's22-country': p.country || '',
        's22-city': p.city || '',
        's22-university': p.university || '',
        's22-department': p.department || ''
      };
      Object.keys(map).forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.value = map[id];
      });
    },

    save: async function () {
      var btn = document.getElementById('btn-s22-save');
      ui().setButtonLoading(btn, true, 'Kaydediliyor...', 'Bilgileri Kaydet');
      try {
        var updated = await authSvc().updateProfile({
          full_name: document.getElementById('s22-full-name').value,
          username: document.getElementById('s22-username').value,
          phone: document.getElementById('s22-phone').value,
          country: document.getElementById('s22-country').value,
          city: document.getElementById('s22-city').value,
          university: document.getElementById('s22-university').value,
          department: document.getElementById('s22-department').value
        });
        window.App.state.profile = updated;
        if (window.App.ui.auth) window.App.ui.auth.renderProfileViews();
        this.load();
        ui().showToast('Kullanıcı bilgileriniz kaydedildi ✓', 'success');
      } catch (err) {
        ui().showToast(authSvc().mapError(err), 'error');
      } finally {
        ui().setButtonLoading(btn, false, null, 'Bilgileri Kaydet');
      }
    }
  };

  // =========================================================================
  // 4) MUSTERI HIZMETLERI (SAYFA 25 / s23)
  // =========================================================================
  var faqs = [
    {
      q: 'Ürünü zamanında geri teslim edemedim',
      a: 'Sohbet ekranından ürün sahibine bilgi verip yeni teslim saati belirleyebilir veya Kiralama Güvenliği üzerinden durum bildirebilirsiniz.'
    },
    {
      q: 'Ürünüm hasarlı geri verildi',
      a: 'İlk teslim kanıtı ve iade görsellerini Kiralama Güvenliği ekranından karşılaştırarak İtiraz Et veya Destek Talebi oluşturabilirsiniz.'
    }
  ];

  window.App.ui.support = {
    load: async function () {
      this.renderFaqs('');
      var box = document.getElementById('s23-tickets-list');
      if (box) box.innerHTML = '<div class="py-3 text-[12px] text-slate-500">Talepler yükleniyor...</div>';
      try {
        var rows = await supportSvc().getMyTickets();
        if (!box) return;
        if (!rows.length) {
          box.innerHTML = '<div class="py-3 text-[12.5px] text-slate-500">Talebiniz bulunmamaktadır</div>';
          return;
        }
        box.innerHTML = rows.map(function (t) {
          var badge = t.status === 'resolved'
            ? '<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-semibold">Çözüldü</span>'
            : '<span class="px-2 py-0.5 rounded-full bg-[#EFEFFD] text-[#5550C4] text-[10px] font-semibold">Açık</span>';
          return (
            '<div class="py-2.5 border-b border-slate-100 flex items-center justify-between gap-2">' +
              '<div class="min-w-0">' +
                '<div class="text-[13px] font-semibold text-slate-900 truncate">' + escapeHtml(t.subject) + '</div>' +
                '<div class="text-[11px] text-slate-500 truncate">' + escapeHtml(t.message) + '</div>' +
              '</div>' +
              badge +
            '</div>'
          );
        }).join('');
      } catch (err) {
        if (box) box.innerHTML = '<div class="py-3 text-[12px] text-rose-600">' + escapeHtml(err.message || 'Talepler alınamadı.') + '</div>';
      }
    },

    renderFaqs: function (query) {
      var box = document.getElementById('s23-faq-list');
      if (!box) return;
      var q = (query || '').trim().toLowerCase();
      var list = faqs.filter(function (f) {
        return !q || f.q.toLowerCase().indexOf(q) !== -1 || f.a.toLowerCase().indexOf(q) !== -1;
      });
      if (!list.length) {
        box.innerHTML = '<div class="py-2 text-[12px] text-slate-400">Eşleşen konu bulunamadı.</div>';
        return;
      }
      box.innerHTML = list.map(function (f, i) {
        return (
          '<div onclick="document.getElementById(\'faq-ans-' + i + '\').classList.toggle(\'hidden\')" class="py-2.5 border-b border-slate-100 cursor-pointer">' +
            '<div class="text-[12.5px] text-slate-800">' + escapeHtml(f.q) + '</div>' +
            '<div id="faq-ans-' + i + '" class="hidden mt-1.5 text-[11.5px] text-[#5550C4] bg-[#F4F3FC] rounded-xl p-2.5">' + escapeHtml(f.a) + '</div>' +
          '</div>'
        );
      }).join('');
    },

    openTicketModal: function (category) {
      var m = document.getElementById('s23-ticket-modal');
      var catEl = document.getElementById('s23-ticket-cat');
      var subjEl = document.getElementById('s23-ticket-subj');
      var msgEl = document.getElementById('s23-ticket-msg');
      if (catEl) catEl.value = category || 'genel';
      if (subjEl) subjEl.value = category === 'canli_destek' ? 'Canlı Destek Talebi' : '';
      if (msgEl) msgEl.value = '';
      if (m) m.classList.remove('hidden');
    },

    closeTicketModal: function () {
      var m = document.getElementById('s23-ticket-modal');
      if (m) m.classList.add('hidden');
    },

    submitTicket: async function () {
      var cat = document.getElementById('s23-ticket-cat').value;
      var subj = document.getElementById('s23-ticket-subj').value;
      var msg = document.getElementById('s23-ticket-msg').value;
      var btn = document.getElementById('btn-s23-submit');
      ui().setButtonLoading(btn, true, 'Gönderiliyor...', 'Talep Gönder');
      try {
        await supportSvc().createTicket(subj, msg, cat);
        this.closeTicketModal();
        await this.load();
        ui().showToast('Destek talebiniz oluşturuldu.', 'success');
      } catch (err) {
        ui().showToast(err.message || 'Talep gönderilemedi.', 'error');
      } finally {
        ui().setButtonLoading(btn, false, null, 'Talep Gönder');
      }
    }
  };
})();

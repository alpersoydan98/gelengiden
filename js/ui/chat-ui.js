// =========================================================================
// GERCEK ZAMANLI SOHBET VE TEKLIF ARAYUZU (s9, s10, s16 Tekliflerim)
// =========================================================================
window.App = window.App || {};
window.App.ui = window.App.ui || {};

(function () {
  var ui = function () { return window.App.ui; };
  var chatSvc = function () { return window.App.services.chat; };

  var state = {
    currentTab: 'kiralik',
    conversations: [],
    activeConv: null,
    messages: [],
    latestOffer: null
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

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

  function getListingDisplayPrice(listing) {
    if (!listing) return '0 ₺';
    if (listing.listing_type === 'satilik' && listing.sale_price !== null) {
      return Number(listing.sale_price).toLocaleString('tr-TR') + ' ₺';
    }
    if (listing.listing_type === 'ihtiyac' && listing.budget_price !== null) {
      return Number(listing.budget_price).toLocaleString('tr-TR') + ' ₺';
    }
    if (listing.rent_price !== null) {
      return Number(listing.rent_price).toLocaleString('tr-TR') + ' ₺';
    }
    if (listing.sale_price !== null) {
      return Number(listing.sale_price).toLocaleString('tr-TR') + ' ₺';
    }
    return '0 ₺';
  }

  function getListingPeriod(listing) {
    if (!listing) return 'tek_sefer';
    if (listing.listing_type === 'kiralik') return 'gunluk';
    if (listing.listing_type === 'ev_paylasimi') return 'aylik';
    return 'tek_sefer';
  }

  function formatPeriodSuffix(period) {
    if (period === 'gunluk') return '/ günlük';
    if (period === 'aylik') return '/ aylık';
    return '';
  }

  function renderConversationList() {
    var listEl = document.getElementById('s9-list');
    if (!listEl) return;

    var uid = window.App.state.user ? window.App.state.user.id : null;

    if (!state.conversations.length) {
      listEl.innerHTML =
        '<div class="bg-[#F4F3FC] border border-indigo-100 rounded-2xl p-5 text-center text-[13px] text-slate-700">' +
        'Bu kategoride henüz sohbetiniz bulunmuyor.' +
        '</div>';
      return;
    }

    listEl.innerHTML = state.conversations.map(function (c) {
      var listing = c.listing || {};
      var isBuyer = c.buyer_id === uid;
      var other = isBuyer ? (c.seller || {}) : (c.buyer || {});
      var unread = isBuyer ? (c.buyer_unread || 0) : (c.seller_unread || 0);
      var coverUrl = listing.image_urls && listing.image_urls.length ? listing.image_urls[0] : '';
      var imgHtml = coverUrl
        ? '<img src="' + escapeHtml(coverUrl) + '" class="w-full h-full object-cover">'
        : '<div class="w-full h-full bg-[#EFEFFD] flex items-center justify-center text-xl">📦</div>';

      return (
        '<div onclick="window.App.ui.chat.openConversation(\'' + c.id + '\')" class="bg-gelengi-card rounded-2xl p-2.5 flex items-center gap-3 shadow-sm cursor-pointer relative">' +
          '<div class="w-16 h-16 rounded-xl overflow-hidden bg-white shrink-0 border border-slate-200">' + imgHtml + '</div>' +
          '<div class="flex-1 min-w-0">' +
            '<div class="text-[16px] font-medium text-slate-900 truncate pr-6">' + escapeHtml(listing.title || 'İlan') + '</div>' +
            '<div class="text-[12px] text-slate-700 mt-0.5">@' + escapeHtml(other.username || 'kullanici') + '</div>' +
            '<div class="flex items-center justify-between gap-2 mt-1.5">' +
              '<span class="text-[11px] text-slate-500 truncate">' + escapeHtml(c.last_message_text || 'Henüz mesaj yok') + '</span>' +
              '<span class="btn-gelengi-navy px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 shrink-0">' +
                '<span>' + escapeHtml(getListingDisplayPrice(listing)) + '</span><span>🤝</span>' +
              '</span>' +
            '</div>' +
          '</div>' +
          (unread > 0 ? '<span class="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center">' + unread + '</span>' : '') +
        '</div>'
      );
    }).join('');
  }

  function renderOfferHeader() {
    var offerEl = document.getElementById('s10-offer-price');
    var approveBtn = document.getElementById('s10-approve-btn');
    var uid = window.App.state.user ? window.App.state.user.id : null;
    var offer = state.latestOffer;

    if (!offer) {
      if (offerEl) offerEl.innerHTML = '<span class="text-[13px] font-semibold text-slate-500">Teklif yok</span>';
      if (approveBtn) {
        approveBtn.textContent = 'Teklif Bekleniyor';
        approveBtn.disabled = true;
        approveBtn.className = 'bg-slate-200 text-slate-500 px-4 py-1.5 rounded-full text-[12px] font-semibold';
      }
      return;
    }

    var suffix = formatPeriodSuffix(offer.period);
    if (offerEl) {
      offerEl.innerHTML =
        escapeHtml(Number(offer.amount).toLocaleString('tr-TR')) + '₺ ' +
        (suffix ? '<span class="text-[10px] font-normal">' + escapeHtml(suffix) + '</span>' : '');
    }

    if (!approveBtn) return;
    approveBtn.onclick = null;
    if (offer.status === 'accepted') {
      var isRental = state.activeConv && state.activeConv.listing && state.activeConv.listing.listing_type === 'kiralik';
      if (isRental) {
        approveBtn.textContent = '🛡️ Güvenlik Ekranı';
        approveBtn.disabled = false;
        approveBtn.className = 'bg-emerald-600 text-white px-3.5 py-1.5 rounded-full text-[12px] font-semibold active:scale-95';
        approveBtn.onclick = function () {
          if (window.App.ui.safety) window.App.ui.safety.openFromActiveChat();
        };
      } else {
        approveBtn.textContent = 'Onaylandı ✓';
        approveBtn.disabled = true;
        approveBtn.className = 'bg-emerald-600 text-white px-4 py-1.5 rounded-full text-[13px] font-semibold';
      }
    } else if (offer.proposed_by === uid) {
      approveBtn.textContent = 'Karşı Onay Bekliyor';
      approveBtn.disabled = true;
      approveBtn.className = 'bg-amber-100 text-amber-800 px-3.5 py-1.5 rounded-full text-[11px] font-semibold';
    } else {
      approveBtn.textContent = 'Onayla';
      approveBtn.disabled = false;
      approveBtn.className = 'btn-gelengi-navy px-5 py-1.5 rounded-full text-[13px] font-semibold active:scale-95';
      approveBtn.onclick = function () { window.App.ui.chat.acceptCurrentOffer(); };
    }
  }

  function renderMessagesStream() {
    var box = document.getElementById('s10-messages');
    if (!box) return;
    var uid = window.App.state.user ? window.App.state.user.id : null;

    if (!state.messages.length) {
      box.innerHTML =
        '<div class="text-center text-[12px] text-slate-400 py-8">' +
        'İlk mesajınızı göndererek sohbeti başlatabilirsiniz.' +
        '</div>';
      return;
    }

    box.innerHTML = state.messages.map(function (m) {
      if (m.message_type === 'system') {
        return (
          '<div class="flex justify-center">' +
            '<div class="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[12px] font-semibold px-4 py-1.5 rounded-full">' +
              escapeHtml(m.body) +
            '</div>' +
          '</div>'
        );
      }
      var isMine = m.sender_id === uid;
      var isOffer = m.message_type === 'offer';
      var bubbleClass = isOffer
        ? 'bg-[#EFEFFD] border border-[#6B65D3] text-[#161365] font-semibold'
        : (isMine ? 'bg-[#E5E3FA] text-slate-900 rounded-br-sm' : 'bg-[#E5E5EA] text-slate-900 rounded-bl-sm');

      return (
        '<div class="flex ' + (isMine ? 'justify-end' : 'justify-start') + '">' +
          '<div class="max-w-[78%] px-4 py-2.5 rounded-2xl text-[13px] leading-snug ' + bubbleClass + '">' +
            escapeHtml(m.body) +
          '</div>' +
        '</div>'
      );
    }).join('');

    box.scrollTop = box.scrollHeight;
  }

  function populateChatRoomHeader(conv) {
    var uid = window.App.state.user ? window.App.state.user.id : null;
    var isBuyer = conv.buyer_id === uid;
    var other = isBuyer ? (conv.seller || {}) : (conv.buyer || {});
    var listing = conv.listing || {};

    document.getElementById('s10-username').textContent = '@' + (other.username || 'kullanici');
    document.getElementById('s10-stars').innerHTML = renderStarsHtml(other.rating || 0);
    document.getElementById('s10-rating-text').textContent =
      Number(other.rating || 0).toFixed(1) + ' (' + (other.rating_count || 0) + ')';
    document.getElementById('s10-handshakes').textContent = String(other.handshake_count || 0);

    var coverUrl = listing.image_urls && listing.image_urls.length ? listing.image_urls[0] : '';
    document.getElementById('s10-thumb').innerHTML = coverUrl
      ? '<img src="' + escapeHtml(coverUrl) + '" class="w-full h-full object-cover">'
      : '<div class="w-full h-full bg-[#EFEFFD] flex items-center justify-center">📦</div>';

    var catLabel = listing.listing_type === 'satilik' ? 'Satılık'
      : (listing.listing_type === 'ev_paylasimi' ? 'Ev Paylaşımı' : 'Kiralık');
    document.getElementById('s10-cat').textContent = catLabel;
    document.getElementById('s10-item').textContent = listing.title || 'İlan';
    var unitLabel = listing.listing_type === 'kiralik' ? '/Günlük' : (listing.listing_type === 'ev_paylasimi' ? '/Aylık' : '');
    document.getElementById('s10-list-price').innerHTML =
      'Liste Fiyatı: <b class="text-[13px]">' + escapeHtml(getListingDisplayPrice(listing)) + '</b> ' + escapeHtml(unitLabel);
  }

  window.App.ui.chat = {
    getActiveConv: function () {
      return state.activeConv;
    },

    openConversationById: async function (conversationId) {
      try {
        var all = await chatSvc().getMyConversations(null);
        var found = all.find(function (c) { return c.id === conversationId; });
        if (found) {
          await this.enterConversation(found);
        } else {
          ui().goScreen('s9');
        }
      } catch (err) {
        ui().showToast(err.message || 'Konuşma açılamadı.', 'error');
      }
    },

    loadConversations: async function (tab) {
      if (tab) state.currentTab = tab;
      var listEl = document.getElementById('s9-list');
      if (listEl) {
        listEl.innerHTML = '<div class="p-4 text-center text-[13px] text-slate-500">Sohbetler yükleniyor...</div>';
      }
      try {
        state.conversations = await chatSvc().getMyConversations(state.currentTab);
        renderConversationList();
      } catch (err) {
        if (listEl) {
          listEl.innerHTML = '<div class="p-4 text-center text-[13px] text-rose-600">' + escapeHtml(err.message || 'Sohbetler yüklenemedi.') + '</div>';
        }
      }
    },

    switchTab: function (tab) {
      state.currentTab = tab;
      ['kiralik', 'satilik', 'ev'].forEach(function (t) {
        var el = document.getElementById('s9-tab-' + t);
        if (el) el.className = t === tab ? 'py-2 bg-white rounded-t-2xl font-medium' : 'py-2 font-medium';
      });
      this.loadConversations(tab);
    },

    openFromDetail: async function (mode) {
      var listing = window.App.ui.feed && window.App.ui.feed.getActiveDetail
        ? window.App.ui.feed.getActiveDetail()
        : null;
      if (!listing) {
        ui().showToast('İlan bilgisi yüklenemedi.', 'error');
        return;
      }

      try {
        var conv = await chatSvc().getOrCreateConversation(listing);
        await this.enterConversation(conv);
        if (mode === 'offer') {
          this.openOfferModal();
        } else if (mode === 'rent') {
          var inp = document.getElementById('s10-input');
          if (inp) inp.value = 'Merhaba, "' + listing.title + '" ürününü kiralamak istiyorum.';
        } else if (mode === 'buy') {
          var inp2 = document.getElementById('s10-input');
          if (inp2) inp2.value = 'Merhaba, "' + listing.title + '" ürününü satın almak istiyorum.';
        }
      } catch (err) {
        ui().showToast((err && err.message) || 'Sohbet başlatılamadı.', 'error');
      }
    },

    openConversation: async function (conversationId) {
      var conv = state.conversations.find(function (c) { return c.id === conversationId; });
      if (!conv) return;
      await this.enterConversation(conv);
    },

    enterConversation: async function (conv) {
      state.activeConv = conv;
      populateChatRoomHeader(conv);
      ui().goScreen('s10');

      var box = document.getElementById('s10-messages');
      if (box) box.innerHTML = '<div class="py-8 text-center text-[13px] text-slate-400">Mesajlar yükleniyor...</div>';

      try {
        var results = await Promise.all([
          chatSvc().getMessages(conv.id),
          chatSvc().getLatestOffer(conv.id),
          chatSvc().markAsRead(conv)
        ]);
        state.messages = results[0] || [];
        state.latestOffer = results[1] || null;
        renderMessagesStream();
        renderOfferHeader();

        chatSvc().subscribeToConversation(
          conv.id,
          function (newMsg) {
            if (!state.messages.some(function (m) { return m.id === newMsg.id; })) {
              state.messages.push(newMsg);
              renderMessagesStream();
            }
          },
          function (offerRow) {
            var prevStatus = state.latestOffer ? state.latestOffer.status : null;
            state.latestOffer = offerRow;
            renderOfferHeader();
            if (
              prevStatus !== 'accepted' &&
              offerRow && offerRow.status === 'accepted' &&
              state.activeConv && state.activeConv.listing &&
              state.activeConv.listing.listing_type === 'kiralik' &&
              window.App.ui.safety
            ) {
              ui().showToast('Kiralama teklifi onaylandı! Kiralama Güvenliği açılıyor...', 'success');
              window.App.ui.safety.openFromActiveChat();
            }
          }
        );
      } catch (err) {
        ui().showToast(err.message || 'Mesajlar alınamadı.', 'error');
      }
    },

    leaveRoom: function () {
      chatSvc().unsubscribe();
      goScreen('s9');
    },

    sendMessage: async function () {
      var inp = document.getElementById('s10-input');
      if (!inp || !inp.value.trim() || !state.activeConv) return;
      var body = inp.value.trim();
      inp.value = '';

      try {
        var sent = await chatSvc().sendMessage(state.activeConv.id, body, 'text');
        if (!state.messages.some(function (m) { return m.id === sent.id; })) {
          state.messages.push(sent);
          renderMessagesStream();
        }
      } catch (err) {
        inp.value = body;
        ui().showToast(err.message || 'Mesaj gönderilemedi.', 'error');
      }
    },

    sendQuick: function (txt) {
      var inp = document.getElementById('s10-input');
      if (inp) {
        inp.value = txt;
        this.sendMessage();
      }
    },

    openOfferModal: function () {
      var modal = document.getElementById('s10-offer-modal');
      var inp = document.getElementById('s10-offer-amount-input');
      if (!modal || !state.activeConv) return;
      var listing = state.activeConv.listing || {};
      var suggested = listing.rent_price || listing.sale_price || listing.budget_price || '';
      if (inp) inp.value = suggested;
      modal.classList.remove('hidden');
    },

    closeOfferModal: function () {
      var modal = document.getElementById('s10-offer-modal');
      if (modal) modal.classList.add('hidden');
    },

    submitOffer: async function () {
      if (!state.activeConv) return;
      var inp = document.getElementById('s10-offer-amount-input');
      var btn = document.getElementById('btn-s10-submit-offer');
      var amount = inp ? inp.value : '';

      ui().setButtonLoading(btn, true, 'Gönderiliyor...', 'Teklifi Gönder');
      try {
        var offer = await chatSvc().sendOffer({
          conversationId: state.activeConv.id,
          listingId: state.activeConv.listing_id,
          buyerId: state.activeConv.buyer_id,
          sellerId: state.activeConv.seller_id,
          amount: amount,
          period: getListingPeriod(state.activeConv.listing)
        });
        state.latestOffer = offer;
        renderOfferHeader();
        this.closeOfferModal();
        ui().showToast('Fiyat teklifiniz gönderildi!', 'success');
      } catch (err) {
        ui().showToast(err.message || 'Teklif gönderilemedi.', 'error');
      } finally {
        ui().setButtonLoading(btn, false, null, 'Teklifi Gönder');
      }
    },

    acceptCurrentOffer: async function () {
      if (!state.latestOffer || !state.activeConv) return;
      try {
        var accepted = await chatSvc().acceptOffer(state.latestOffer.id, state.activeConv.id);
        state.latestOffer = accepted;
        renderOfferHeader();
        var listing = state.activeConv.listing || {};
        if (listing.listing_type === 'kiralik' && window.App.ui.safety) {
          ui().showToast('Kiralama teklifi onaylandı! Kiralama Güvenliği açılıyor...', 'success');
          await window.App.ui.safety.openFromActiveChat();
        } else {
          ui().showToast('Satış onaylandı ve ilan listeden kaldırıldı ✓', 'success');
        }
      } catch (err) {
        ui().showToast(err.message || 'Teklif onaylanamadı.', 'error');
      }
    },

    openMyOffersModal: async function () {
      var modal = document.getElementById('offers-list-modal');
      var body = document.getElementById('offers-modal-list');
      if (!modal || !body) return;
      modal.classList.remove('hidden');
      body.innerHTML = '<div class="py-6 text-center text-[13px] text-slate-500">Teklifler yükleniyor...</div>';

      try {
        var rows = await chatSvc().getMyOffers();
        if (!rows.length) {
          body.innerHTML = '<div class="py-6 text-center text-[13px] text-slate-500">Henüz aktif bir fiyat teklifiniz yok.</div>';
          return;
        }
        body.innerHTML = rows.map(function (o) {
          var badge = o.status === 'accepted'
            ? '<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">Onaylandı</span>'
            : (o.status === 'pending'
              ? '<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">Bekliyor</span>'
              : '<span class="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold">Güncellendi</span>');

          return (
            '<div class="bg-gelengi-card rounded-2xl p-3 flex items-center justify-between gap-2">' +
              '<div class="min-w-0">' +
                '<div class="text-[13px] font-bold text-slate-900 truncate">' + escapeHtml((o.listing && o.listing.title) || 'İlan') + '</div>' +
                '<div class="text-[11px] text-slate-600">@' + escapeHtml((o.buyer && o.buyer.username) || '') + ' → @' + escapeHtml((o.seller && o.seller.username) || '') + '</div>' +
              '</div>' +
              '<div class="text-right shrink-0 space-y-1">' +
                '<div class="text-[13px] font-extrabold text-[#161365]">' + Number(o.amount).toLocaleString('tr-TR') + ' ₺</div>' +
                badge +
              '</div>' +
            '</div>'
          );
        }).join('');
      } catch (err) {
        body.innerHTML = '<div class="py-6 text-center text-[13px] text-rose-600">' + escapeHtml(err.message || 'Teklifler alınamadı.') + '</div>';
      }
    },

    closeMyOffersModal: function () {
      var modal = document.getElementById('offers-list-modal');
      if (modal) modal.classList.add('hidden');
    }
  };
})();

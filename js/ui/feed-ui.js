// =========================================================================
// ANA SAYFA AKISI, ARAMA, URUN DETAYI VE FAVORILER UI (s4, s5, s8, s16)
// =========================================================================
window.App = window.App || {};
window.App.ui = window.App.ui || {};

(function () {
  var ui = function () { return window.App.ui; };
  var listingsSvc = function () { return window.App.services.listings; };
  var socialSvc = function () { return window.App.services.social; };

  var feedState = {
    category: 'all',
    listingType: 'all',
    condition: 'all',
    brandQuery: '',
    minPrice: '',
    maxPrice: '',
    searchQuery: '',
    items: [],
    favoriteIds: {},
    activeDetail: null,
    activeDetailPhotoIdx: 0,
    isFollowingSeller: false
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatRelativeTime(iso) {
    if (!iso) return 'Az önce güncellendi';
    var diffMs = Date.now() - new Date(iso).getTime();
    var mins = Math.max(0, Math.floor(diffMs / 60000));
    if (mins < 2) return 'Az önce güncellendi';
    if (mins < 60) return mins + ' dakika önce güncellendi';
    var hours = Math.floor(mins / 60);
    if (hours < 24) return hours + ' saat önce güncellendi';
    var days = Math.floor(hours / 24);
    if (days < 30) return days + ' gün önce güncellendi';
    var months = Math.floor(days / 30);
    return months + ' ay önce güncellendi';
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

  function renderCategoryCirclesState() {
    var cats = ['Ev & Yaşam', 'Kitap', 'Kırtasiye', 'Teknoloji', 'Giyim', 'all'];
    cats.forEach(function (c) {
      var idSuffix = c === 'all' ? 'all' : c;
      var circle = document.getElementById('s4-cat-circle-' + idSuffix);
      if (!circle) return;
      if (feedState.category === c && c !== 'all') {
        circle.className = 'w-12 h-12 rounded-full bg-[#9D98EC] flex items-center justify-center text-[#161365] ring-2 ring-[#5550C4]';
      } else if (c === 'all') {
        circle.className = 'w-12 h-12 rounded-full bg-[#E3E1FA] flex items-center justify-center text-[#161365]' +
          (feedState.category === 'all' ? ' ring-2 ring-[#5550C4]' : '');
      } else {
        circle.className = 'w-12 h-12 rounded-full bg-[#E3E1FA] flex items-center justify-center text-[#5550C4]';
      }
    });
  }

  function renderSearchChip() {
    var wrap = document.getElementById('s4-active-filter-bar');
    var labelEl = document.getElementById('s4-search-bar-label');
    if (labelEl) {
      labelEl.textContent = feedState.searchQuery ? feedState.searchQuery : 'Search here ...';
      labelEl.className = feedState.searchQuery ? 'text-[13px] text-slate-900 font-medium truncate' : 'text-[13px] text-slate-400';
    }
    if (!wrap) return;
    var hasExtra =
      (feedState.listingType && feedState.listingType !== 'all') ||
      (feedState.condition && feedState.condition !== 'all') ||
      Boolean(feedState.brandQuery) ||
      Boolean(feedState.minPrice) ||
      Boolean(feedState.maxPrice);

    if (feedState.searchQuery || (feedState.category && feedState.category !== 'all') || hasExtra) {
      var parts = [];
      if (feedState.listingType !== 'all') parts.push(feedState.listingType === 'kiralik' ? 'Kiralık' : 'Satılık');
      if (feedState.category !== 'all') parts.push(feedState.category);
      if (feedState.condition !== 'all') parts.push(feedState.condition);
      if (feedState.brandQuery) parts.push('Marka: ' + feedState.brandQuery);
      if (feedState.minPrice || feedState.maxPrice) parts.push((feedState.minPrice || '0') + '-' + (feedState.maxPrice || '∞') + '₺');
      if (feedState.searchQuery) parts.push('"' + feedState.searchQuery + '"');
      wrap.innerHTML =
        '<div class="mx-2.5 mt-2 px-3 py-1.5 rounded-full bg-[#EFEFFD] flex items-center justify-between text-[12px] text-[#161365]">' +
        '<span class="font-medium truncate">' + escapeHtml(parts.join(' • ')) + '</span>' +
        '<button type="button" onclick="window.App.ui.feed.resetFilters()" class="font-bold text-[#5550C4] ml-2 shrink-0">Temizle ×</button>' +
        '</div>';
      wrap.classList.remove('hidden');
    } else {
      wrap.innerHTML = '';
      wrap.classList.add('hidden');
    }
  }

  function renderFeedGrid() {
    var grid = document.getElementById('s4-cards-grid');
    if (!grid) return;

    if (!feedState.items.length) {
      grid.className = 'px-3 pb-4';
      grid.innerHTML =
        '<div class="bg-[#F4F3FC] border border-indigo-100 rounded-2xl p-5 text-center text-[13px] text-slate-700 space-y-2">' +
        '<div>Bu kriterlere uygun aktif ilan bulunamadı.</div>' +
        ((feedState.category !== 'all' || feedState.searchQuery)
          ? '<button type="button" onclick="window.App.ui.feed.resetFilters()" class="btn-gelengi-purple px-4 py-1.5 rounded-full text-[12px] font-semibold">Tüm İlanları Göster</button>'
          : '<button type="button" onclick="window.App.ui.listings.startNew()" class="btn-gelengi-navy px-4 py-1.5 rounded-full text-[12px] font-semibold">+ İlk İlanı Sen Paylaş</button>') +
        '</div>';
      return;
    }

    grid.className = 'grid grid-cols-2 gap-2.5 px-2.5 pb-4';
    grid.innerHTML = feedState.items.map(function (item) {
      var coverUrl = item.image_urls && item.image_urls.length ? item.image_urls[0] : '';
      var imgHtml = coverUrl
        ? '<img src="' + escapeHtml(coverUrl) + '" alt="' + escapeHtml(item.title) + '" class="w-full h-full object-cover">'
        : '<div class="w-full h-full bg-[#EFEFFD] flex items-center justify-center text-3xl text-[#5550C4]">📦</div>';

      var isFav = Boolean(feedState.favoriteIds[item.id]);
      var heartClass = isFav ? 'text-rose-500' : 'text-[#161365]';
      var heartFill = isFav ? 'currentColor' : 'none';

      var pillsHtml = '';
      if (item.rent_price !== null) {
        pillsHtml +=
          '<div>' +
            '<div class="text-[8.5px] font-bold text-slate-900 mb-0.5">Kirala</div>' +
            '<div class="bg-[#6B65D3] text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1 whitespace-nowrap">' +
              '<span>' + escapeHtml(Number(item.rent_price).toLocaleString('tr-TR')) + ' ₺</span><span>🤝</span>' +
            '</div>' +
          '</div>';
      }
      if (item.sale_price !== null) {
        pillsHtml +=
          '<div>' +
            '<div class="text-[8.5px] font-bold text-slate-900 mb-0.5">Satın al</div>' +
            '<div class="bg-[#6B65D3] text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1 whitespace-nowrap">' +
              '<span>' + escapeHtml(Number(item.sale_price).toLocaleString('tr-TR')) + ' ₺</span><span>🛒</span>' +
            '</div>' +
          '</div>';
      }

      return (
        '<div onclick="window.App.ui.feed.openDetail(\'' + item.id + '\')" class="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden cursor-pointer flex flex-col justify-between">' +
          '<div class="h-44 w-full bg-slate-100 overflow-hidden">' + imgHtml + '</div>' +
          '<div class="p-2">' +
            '<div class="text-[14px] font-bold text-slate-900 truncate">' + escapeHtml(item.title) + '</div>' +
            '<div class="flex items-end justify-between gap-1 mt-1.5">' +
              '<div class="flex items-end gap-1 flex-1 overflow-hidden">' + pillsHtml + '</div>' +
              '<button type="button" onclick="event.stopPropagation(); window.App.ui.feed.toggleFavorite(\'' + item.id + '\')" class="' + heartClass + ' pb-0.5 shrink-0" aria-label="Favori">' +
                '<svg class="w-5 h-5" fill="' + heartFill + '" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderDetailView() {
    var item = feedState.activeDetail;
    if (!item) return;

    var photos = item.image_urls && item.image_urls.length ? item.image_urls : [];
    var photoWrap = document.getElementById('s8-photo-art');
    if (photoWrap) {
      if (photos.length) {
        var activeUrl = photos[feedState.activeDetailPhotoIdx] || photos[0];
        var dots = photos.length > 1
          ? '<div class="absolute bottom-3 right-3 flex gap-1 bg-black/45 px-2 py-1 rounded-full">' +
              photos.map(function (_u, idx) {
                return '<button type="button" onclick="window.App.ui.feed.setDetailPhoto(' + idx + ')" class="w-2 h-2 rounded-full ' + (idx === feedState.activeDetailPhotoIdx ? 'bg-white' : 'bg-white/45') + '"></button>';
              }).join('') +
            '</div>'
          : '';
        photoWrap.innerHTML =
          '<img src="' + escapeHtml(activeUrl) + '" alt="' + escapeHtml(item.title) + '" class="w-full h-full object-cover">' + dots;
      } else {
        photoWrap.innerHTML = '<div class="w-full h-full flex items-center justify-center text-5xl bg-[#EFEFFD]">📦</div>';
      }
    }

    document.getElementById('s8-condition-badge').textContent = item.condition || 'Az Kullanılmış';
    document.getElementById('s8-title').textContent = item.title;
    document.getElementById('s8-updated-at').textContent = formatRelativeTime(item.updated_at || item.created_at);
    document.getElementById('s8-desc').textContent = item.description || 'Açıklama eklenmemiş.';
    document.getElementById('s8-category-tag').textContent = item.category || 'Diğer';
    document.getElementById('s8-like-count').textContent = String(item.likes_count || 0);

    var heartBtn = document.getElementById('s8-fav-btn');
    if (heartBtn) {
      var isFav = Boolean(feedState.favoriteIds[item.id]);
      heartBtn.className = isFav ? 'text-rose-500' : 'text-[#161365]';
      var svg = heartBtn.querySelector('svg');
      if (svg) svg.setAttribute('fill', isFav ? 'currentColor' : 'none');
    }

    var owner = item.owner || {};
    document.getElementById('s8-seller').textContent = owner.username ? owner.username : 'kullanici';
    document.getElementById('s8-seller-verified').textContent = owner.is_verified ? 'Onaylı Kullanıcı' : 'Kampüs Üyesi';
    document.getElementById('s8-seller-stars').innerHTML = renderStarsHtml(owner.rating || 0);

    var followBtn = document.getElementById('s8-follow-btn');
    var currentUserId = window.App.state.user ? window.App.state.user.id : null;
    if (followBtn) {
      if (currentUserId && owner.id === currentUserId) {
        followBtn.classList.add('hidden');
      } else {
        followBtn.classList.remove('hidden');
        followBtn.textContent = feedState.isFollowingSeller ? 'Takip Ediliyor' : 'Takip Et';
        followBtn.className = feedState.isFollowingSeller
          ? 'bg-[#5550C4] text-white font-semibold text-[12px] px-4 py-1.5 rounded-full active:scale-95'
          : 'bg-[#ECEBFA] text-slate-900 font-semibold text-[13px] px-5 py-1.5 rounded-full active:scale-95';
      }
    }

    var rentCol = document.getElementById('s8-rent-col');
    var buyCol = document.getElementById('s8-buy-col');
    if (rentCol) {
      if (item.rent_price !== null) {
        rentCol.classList.remove('hidden');
        document.getElementById('s8-rent-btn').textContent = Number(item.rent_price).toLocaleString('tr-TR') + ' ₺';
      } else {
        rentCol.classList.add('hidden');
      }
    }
    if (buyCol) {
      if (item.sale_price !== null) {
        buyCol.classList.remove('hidden');
        document.getElementById('s8-buy-btn').textContent = Number(item.sale_price).toLocaleString('tr-TR') + ' ₺';
      } else {
        buyCol.classList.add('hidden');
      }
    }
  }

  window.App.ui.feed = {
    getActiveDetail: function () {
      return feedState.activeDetail;
    },

    loadFeed: async function () {
      var grid = document.getElementById('s4-cards-grid');
      if (grid && !feedState.items.length) {
        grid.className = 'px-3 pb-4';
        grid.innerHTML = '<div class="p-4 text-center text-[13px] text-slate-500">İlanlar yükleniyor...</div>';
      }

      renderCategoryCirclesState();
      renderSearchChip();

      try {
        var activeTypes = feedState.listingType === 'all' ? ['kiralik', 'satilik'] : [feedState.listingType];
        var results = await Promise.all([
          listingsSvc().getFeedListings({
            listingTypes: activeTypes,
            category: feedState.category,
            condition: feedState.condition,
            brandQuery: feedState.brandQuery,
            minPrice: feedState.minPrice,
            maxPrice: feedState.maxPrice,
            searchQuery: feedState.searchQuery
          }),
          socialSvc().getMyFavoriteIds()
        ]);
        feedState.items = results[0] || [];
        var favMap = {};
        (results[1] || []).forEach(function (fid) { favMap[fid] = true; });
        feedState.favoriteIds = favMap;
        renderFeedGrid();
      } catch (err) {
        if (grid) {
          grid.className = 'px-3 pb-4';
          grid.innerHTML =
            '<div class="p-4 text-center text-[13px] text-rose-600">' + escapeHtml(err.message || 'İlanlar yüklenemedi.') + '</div>';
        }
      }
    },

    filterCategory: function (cat) {
      feedState.category = feedState.category === cat && cat !== 'all' ? 'all' : cat;
      this.loadFeed();
    },

    resetFilters: function () {
      feedState.category = 'all';
      feedState.listingType = 'all';
      feedState.condition = 'all';
      feedState.brandQuery = '';
      feedState.minPrice = '';
      feedState.maxPrice = '';
      feedState.searchQuery = '';
      var inp = document.getElementById('s5-search-input');
      if (inp) inp.value = '';
      this.loadFeed();
    },

    openFilterModal: function () {
      var m = document.getElementById('s4-filter-modal');
      if (!m) return;
      document.getElementById('flt-type').value = feedState.listingType || 'all';
      document.getElementById('flt-category').value = feedState.category || 'all';
      document.getElementById('flt-condition').value = feedState.condition || 'all';
      document.getElementById('flt-brand').value = feedState.brandQuery || '';
      document.getElementById('flt-min-price').value = feedState.minPrice || '';
      document.getElementById('flt-max-price').value = feedState.maxPrice || '';
      m.classList.remove('hidden');
    },

    closeFilterModal: function () {
      var m = document.getElementById('s4-filter-modal');
      if (m) m.classList.add('hidden');
    },

    applyFilterModal: function () {
      feedState.listingType = document.getElementById('flt-type').value || 'all';
      feedState.category = document.getElementById('flt-category').value || 'all';
      feedState.condition = document.getElementById('flt-condition').value || 'all';
      feedState.brandQuery = (document.getElementById('flt-brand').value || '').trim();
      feedState.minPrice = document.getElementById('flt-min-price').value;
      feedState.maxPrice = document.getElementById('flt-max-price').value;
      this.closeFilterModal();
      this.loadFeed();
    },

    openSearch: async function () {
      ui().goScreen('s5');
      var inp = document.getElementById('s5-search-input');
      if (inp) {
        inp.value = feedState.searchQuery || '';
        setTimeout(function () { inp.focus(); }, 60);
      }
      await this.loadSearchHistory();
    },

    loadSearchHistory: async function () {
      var listEl = document.getElementById('search-history-list');
      if (!listEl) return;
      try {
        var rows = await socialSvc().getSearchHistory();
        if (!rows.length) {
          listEl.innerHTML = '<div class="py-5 text-center text-[13px] text-slate-400">Henüz arama geçmişiniz yok</div>';
          return;
        }
        listEl.innerHTML = rows.map(function (r) {
          return (
            '<div class="py-3 flex items-center justify-between">' +
              '<span onclick="window.App.ui.feed.submitSearch(\'' + escapeHtml(r.query).replace(/'/g, '&#39;') + '\')" class="cursor-pointer flex-1">' + escapeHtml(r.query) + '</span>' +
              '<button type="button" onclick="window.App.ui.feed.deleteSearchItem(\'' + r.id + '\')" class="w-5 h-5 rounded-full border border-slate-400 text-slate-500 text-[11px] flex items-center justify-center">×</button>' +
            '</div>'
          );
        }).join('');
      } catch (_e) {
        listEl.innerHTML = '<div class="py-5 text-center text-[13px] text-slate-400">Arama geçmişi yüklenemedi</div>';
      }
    },

    submitSearch: async function (overrideQuery) {
      var inp = document.getElementById('s5-search-input');
      var q = typeof overrideQuery === 'string' ? overrideQuery : (inp ? inp.value : '');
      q = (q || '').trim();
      feedState.searchQuery = q;
      if (q) {
        try { await socialSvc().addSearchHistory(q); } catch (_e) {}
      }
      ui().goScreen('s4');
    },

    deleteSearchItem: async function (id) {
      try {
        await socialSvc().removeSearchHistoryItem(id);
        await this.loadSearchHistory();
      } catch (err) {
        ui().showToast(err.message || 'Silinemedi.', 'error');
      }
    },

    clearAllSearchHistory: async function () {
      try {
        await socialSvc().clearSearchHistory();
        await this.loadSearchHistory();
      } catch (err) {
        ui().showToast(err.message || 'Temizlenemedi.', 'error');
      }
    },

    openDetail: async function (listingId) {
      ui().goScreen('s8');
      try {
        var detail = await listingsSvc().getListingDetail(listingId);
        feedState.activeDetail = detail;
        feedState.activeDetailPhotoIdx = 0;

        var favIds = await socialSvc().getMyFavoriteIds();
        var favMap = {};
        favIds.forEach(function (fid) { favMap[fid] = true; });
        feedState.favoriteIds = favMap;

        feedState.isFollowingSeller = detail.owner && detail.owner.id
          ? await socialSvc().isFollowing(detail.owner.id)
          : false;

        renderDetailView();
      } catch (err) {
        ui().showToast(err.message || 'İlan detayı yüklenemedi.', 'error');
        ui().goScreen('s4');
      }
    },

    setDetailPhoto: function (idx) {
      feedState.activeDetailPhotoIdx = idx;
      renderDetailView();
    },

    toggleFavorite: async function (listingId) {
      var currentlyFav = Boolean(feedState.favoriteIds[listingId]);
      try {
        var nowFav = await socialSvc().toggleFavorite(listingId, currentlyFav);
        if (nowFav) feedState.favoriteIds[listingId] = true;
        else delete feedState.favoriteIds[listingId];

        // Detay veya liste sayacini senkronize et
        feedState.items.forEach(function (it) {
          if (it.id === listingId) {
            it.likes_count = Math.max(0, (it.likes_count || 0) + (nowFav ? 1 : -1));
          }
        });
        if (feedState.activeDetail && feedState.activeDetail.id === listingId) {
          feedState.activeDetail.likes_count = Math.max(0, (feedState.activeDetail.likes_count || 0) + (nowFav ? 1 : -1));
          renderDetailView();
        }
        renderFeedGrid();
      } catch (err) {
        ui().showToast(err.message || 'Favori güncellenemedi.', 'error');
      }
    },

    toggleDetailFavorite: function () {
      if (!feedState.activeDetail) return;
      this.toggleFavorite(feedState.activeDetail.id);
    },

    toggleFollowSeller: async function () {
      var item = feedState.activeDetail;
      if (!item || !item.owner || !item.owner.id) return;
      try {
        feedState.isFollowingSeller = await socialSvc().toggleFollow(item.owner.id, feedState.isFollowingSeller);
        renderDetailView();
        ui().showToast(feedState.isFollowingSeller ? 'Satıcı takip edildi.' : 'Takipten çıkıldı.', 'success');
      } catch (err) {
        ui().showToast(err.message || 'Takip işlemi başarısız.', 'error');
      }
    },

    openFavoritesModal: async function () {
      var modal = document.getElementById('favorites-modal');
      var body = document.getElementById('favorites-modal-list');
      if (!modal || !body) return;
      modal.classList.remove('hidden');
      body.innerHTML = '<div class="py-6 text-center text-[13px] text-slate-500">Favoriler yükleniyor...</div>';

      try {
        var favs = await socialSvc().getMyFavoriteListings();
        if (!favs.length) {
          body.innerHTML = '<div class="py-6 text-center text-[13px] text-slate-500">Henüz favori ilanınız yok.</div>';
          return;
        }
        body.innerHTML = favs.map(function (item) {
          var cover = item.image_urls && item.image_urls.length ? item.image_urls[0] : '';
          var img = cover
            ? '<img src="' + escapeHtml(cover) + '" class="w-14 h-14 rounded-xl object-cover shrink-0">'
            : '<div class="w-14 h-14 rounded-xl bg-[#EFEFFD] flex items-center justify-center shrink-0">📦</div>';
          var priceTxt = item.rent_price !== null
            ? Number(item.rent_price).toLocaleString('tr-TR') + ' ₺ / Gün'
            : (item.sale_price !== null ? Number(item.sale_price).toLocaleString('tr-TR') + ' ₺' : '');
          return (
            '<div class="bg-gelengi-card rounded-2xl p-2.5 flex items-center gap-3">' +
              '<div onclick="window.App.ui.feed.closeFavoritesModal(); window.App.ui.feed.openDetail(\'' + item.id + '\')" class="flex items-center gap-3 flex-1 min-w-0 cursor-pointer">' +
                img +
                '<div class="min-w-0">' +
                  '<div class="text-[14px] font-bold text-slate-900 truncate">' + escapeHtml(item.title) + '</div>' +
                  '<div class="text-[12px] font-semibold text-[#5550C4]">' + escapeHtml(priceTxt) + '</div>' +
                '</div>' +
              '</div>' +
              '<button type="button" onclick="window.App.ui.feed.removeFavoriteFromModal(\'' + item.id + '\')" class="text-rose-500 text-lg font-bold px-2">♥</button>' +
            '</div>'
          );
        }).join('');
      } catch (err) {
        body.innerHTML = '<div class="py-6 text-center text-[13px] text-rose-600">' + escapeHtml(err.message || 'Favoriler alınamadı.') + '</div>';
      }
    },

    removeFavoriteFromModal: async function (listingId) {
      await this.toggleFavorite(listingId);
      await this.openFavoritesModal();
    },

    closeFavoritesModal: function () {
      var modal = document.getElementById('favorites-modal');
      if (modal) modal.classList.add('hidden');
    },

    loadNeedsFeed: async function (category) {
      var listEl = document.getElementById('s6-list');
      if (!listEl) return;
      listEl.innerHTML = '<div class="p-4 text-center text-[13px] text-slate-500">İhtiyaç ilanları yükleniyor...</div>';
      try {
        var rows = await listingsSvc().getFeedListings({ listingTypes: ['ihtiyac'], category: category || 'all' });
        if (!rows.length) {
          listEl.innerHTML =
            '<div class="bg-[#F4F3FC] border border-indigo-100 rounded-2xl p-4 text-center text-[13px] text-slate-700 space-y-2">' +
            '<div>Henüz ihtiyaç ilanı yok.</div>' +
            '<button type="button" onclick="window.App.ui.listings.startNew()" class="btn-gelengi-navy px-4 py-1.5 rounded-full text-[12px] font-semibold">+ İhtiyaç İlanı Ekle</button>' +
            '</div>';
          return;
        }
        listEl.innerHTML = rows.map(function (item) {
          var budgetTxt = item.budget_price !== null
            ? Number(item.budget_price).toLocaleString('tr-TR') + ' ₺'
            : 'Teklif';
          var iconSvg = '<svg class="w-10 h-10 text-[#161365]" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M4 11V8a2 2 0 012-2h12a2 2 0 012 2v3M2 11h20v5a2 2 0 01-2 2H4a2 2 0 01-2-2v-5zm4 7v2m12-2v2"/></svg>';
          if (item.category === 'Kitap') {
            iconSvg = '<svg class="w-10 h-10 text-[#161365]" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>';
          } else if (item.category === 'Teknoloji') {
            iconSvg = '<svg class="w-10 h-10 text-[#161365]" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 18h20"/></svg>';
          }
          return (
            '<div onclick="window.App.ui.feed.contactListingOwner(\'' + item.id + '\')" class="bg-gelengi-card rounded-2xl p-2.5 flex items-center gap-2.5 shadow-sm cursor-pointer">' +
              '<div class="w-16 h-16 bg-white rounded-xl flex items-center justify-center shrink-0">' + iconSvg + '</div>' +
              '<div class="flex-1 min-w-0">' +
                '<div class="text-[14.5px] font-bold text-slate-900 leading-tight truncate">' + escapeHtml(item.title) + '</div>' +
                '<div class="flex items-end justify-between gap-2 mt-1.5">' +
                  '<p class="text-[10.5px] text-slate-800 leading-snug line-clamp-2">' + escapeHtml(item.description || '') + '</p>' +
                  '<div class="text-center shrink-0">' +
                    '<div class="text-[9.5px] text-slate-800 font-medium mb-0.5">Tahmini Bütçe</div>' +
                    '<div class="btn-gelengi-navy px-3.5 py-1 rounded-full text-[11px] font-bold">' + escapeHtml(budgetTxt) + '</div>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('');
      } catch (err) {
        listEl.innerHTML = '<div class="p-4 text-center text-[13px] text-rose-600">' + escapeHtml(err.message || 'Yüklenemedi.') + '</div>';
      }
    },

    loadHousingFeed: async function (category) {
      var listEl = document.getElementById('s7-list');
      if (!listEl) return;
      listEl.innerHTML = '<div class="p-4 text-center text-[13px] text-slate-500">Ev paylaşımı ilanları yükleniyor...</div>';
      try {
        var rows = await listingsSvc().getFeedListings({ listingTypes: ['ev_paylasimi'], category: category || 'all' });
        if (!rows.length) {
          listEl.innerHTML =
            '<div class="bg-[#F4F3FC] border border-indigo-100 rounded-2xl p-4 text-center text-[13px] text-slate-700 space-y-2">' +
            '<div>Henüz ev paylaşımı ilanı yok.</div>' +
            '<button type="button" onclick="window.App.ui.listings.startNew()" class="btn-gelengi-navy px-4 py-1.5 rounded-full text-[12px] font-semibold">+ Ev İlanı Ekle</button>' +
            '</div>';
          return;
        }
        listEl.innerHTML = rows.map(function (item) {
          var rentTxt = item.rent_price !== null
            ? ' • ' + Number(item.rent_price).toLocaleString('tr-TR') + ' ₺/Ay'
            : '';
          return (
            '<div class="bg-gelengi-card rounded-2xl p-3.5 shadow-sm">' +
              '<div class="text-[15.5px] font-bold text-slate-900">' + escapeHtml(item.title) + '<span class="text-[12px] font-semibold text-[#5550C4]">' + escapeHtml(rentTxt) + '</span></div>' +
              '<div class="flex items-end justify-between gap-2 mt-1.5">' +
                '<p class="text-[11px] text-slate-800 leading-snug">' + escapeHtml(item.description || '') + '</p>' +
                '<button type="button" onclick="window.App.ui.feed.contactListingOwner(\'' + item.id + '\')" class="btn-gelengi-navy px-4 py-1.5 rounded-full text-[11px] font-semibold shrink-0 active:scale-95">İletişime geç</button>' +
              '</div>' +
            '</div>'
          );
        }).join('');
      } catch (err) {
        listEl.innerHTML = '<div class="p-4 text-center text-[13px] text-rose-600">' + escapeHtml(err.message || 'Yüklenemedi.') + '</div>';
      }
    },

    addToCartFromDetail: async function (dealType) {
      var item = feedState.activeDetail;
      if (!item || !window.App.services.cart) return;
      var days = 1;
      if (dealType === 'kiralik') {
        var inp = prompt('Kaç günlük kiralamak istersiniz?', '1');
        if (inp === null) return;
        days = Math.max(1, parseInt(inp, 10) || 1);
      }
      try {
        await window.App.services.cart.addToCart(item, dealType, days);
        ui().showToast('Ürün sepetinize eklendi ✓', 'success');
        ui().goScreen('s20');
      } catch (err) {
        ui().showToast(err.message || 'Sepete eklenemedi.', 'error');
      }
    },

    contactListingOwner: async function (listingId) {
      try {
        var detail = await listingsSvc().getListingDetail(listingId);
        var conv = await window.App.services.chat.getOrCreateConversation(detail);
        await window.App.ui.chat.enterConversation(conv);
      } catch (err) {
        ui().showToast(err.message || 'Sohbet başlatılamadı.', 'error');
      }
    }
  };
})();

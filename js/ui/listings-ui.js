// =========================================================================
// FOTOGRAF SECIMI, ILAN OLUSTURMA, DUZENLEME VE ILANLARIM UI (s11, s12, s17)
// =========================================================================
window.App = window.App || {};
window.App.ui = window.App.ui || {};

(function () {
  var MAX_PHOTOS = 20;
  var ui = function () { return window.App.ui; };
  var storageSvc = function () { return window.App.services.storage; };
  var listingsSvc = function () { return window.App.services.listings; };

  var state = {
    editingId: null,
    photos: [], // { file: File|null, previewUrl: string, remoteUrl: string|null }
    selectedIndex: 0,
    removedRemoteUrls: [],
    myTab: 'urunlerim',
    myItems: []
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function revokeLocalUrls(items) {
    (items || []).forEach(function (p) {
      if (p.previewUrl && p.previewUrl.indexOf('blob:') === 0) {
        try { URL.revokeObjectURL(p.previewUrl); } catch (_e) {}
      }
    });
  }

  function formatListingPriceBadge(item) {
    if (item.listing_type === 'satilik' && item.sale_price !== null) {
      return Number(item.sale_price).toLocaleString('tr-TR') + ' ₺ 🛒';
    }
    if (item.listing_type === 'ihtiyac' && item.budget_price !== null) {
      return Number(item.budget_price).toLocaleString('tr-TR') + ' ₺';
    }
    if (item.listing_type === 'ev_paylasimi' && item.rent_price !== null) {
      return Number(item.rent_price).toLocaleString('tr-TR') + ' ₺ / Ay';
    }
    if (item.rent_price !== null) {
      return Number(item.rent_price).toLocaleString('tr-TR') + ' ₺ 🤝';
    }
    if (item.sale_price !== null) {
      return Number(item.sale_price).toLocaleString('tr-TR') + ' ₺ 🛒';
    }
    return 'Fiyat Belirtilmedi';
  }

  function getSelectedRadio(name, fallback) {
    var checked = document.querySelector('input[name="' + name + '"]:checked');
    return checked ? checked.value : fallback;
  }

  function setRadioValue(name, val) {
    document.querySelectorAll('input[name="' + name + '"]').forEach(function (r) {
      r.checked = r.value === val;
    });
  }

  function renderPhotoUi() {
    // 1) s11 Ana Onizleme
    var mainPreview = document.getElementById('s11-main-preview');
    if (mainPreview) {
      var active = state.photos[state.selectedIndex] || state.photos[0];
      if (active) {
        mainPreview.innerHTML =
          '<img src="' + escapeHtml(active.previewUrl) + '" alt="Seçilen ürün fotoğrafı" class="w-full h-full object-contain bg-black">';
      } else {
        mainPreview.innerHTML =
          '<div class="w-full h-full flex flex-col items-center justify-center text-white/60 text-xs px-6 text-center gap-2">' +
          '<span class="text-4xl">📷</span>' +
          '<span>Aşağıdan <b>Fotoğraf Çek</b> veya <b>Galeriden Seç</b> butonuna dokunun</span>' +
          '</div>';
      }
    }

    // 2) s11 Grid (Fotoğraf Çek, Galeriden Seç + seçili ilk 2 kare)
    var s11Grid = document.getElementById('s11-preview-tiles');
    if (s11Grid) {
      var tilesHtml = '';
      for (var i = 0; i < 2; i++) {
        var ph = state.photos[i];
        if (ph) {
          tilesHtml +=
            '<div onclick="window.App.ui.listings.selectPhoto(' + i + ')" class="h-24 relative overflow-hidden bg-neutral-900 cursor-pointer">' +
            '<img src="' + escapeHtml(ph.previewUrl) + '" class="w-full h-full object-cover">' +
            '<span class="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#6B65D3] text-[10px] font-bold flex items-center justify-center">' + (i + 1) + '</span>' +
            '</div>';
        } else {
          tilesHtml +=
            '<div onclick="window.App.ui.listings.triggerGallery()" class="h-24 bg-[#141416] border border-white/10 flex items-center justify-center text-white/30 text-lg cursor-pointer">+</div>';
        }
      }
      s11Grid.innerHTML = tilesHtml;
    }

    // 3) s11 Alt Kapak ve Sira Seridi
    var s11Strip = document.getElementById('s11-thumb-strip');
    if (s11Strip) {
      var stripHtml = '';
      state.photos.forEach(function (p, idx) {
        var isCover = idx === 0;
        stripHtml +=
          '<div class="w-16 h-20 border ' + (idx === state.selectedIndex ? 'border-white' : 'border-white/50') + ' rounded flex flex-col overflow-hidden shrink-0 relative bg-neutral-900">' +
          '<img onclick="window.App.ui.listings.makeCover(' + idx + ')" src="' + escapeHtml(p.previewUrl) + '" class="flex-1 w-full h-full object-cover cursor-pointer">' +
          '<button type="button" onclick="window.App.ui.listings.removePhoto(' + idx + ')" class="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white text-[10px] leading-none flex items-center justify-center">×</button>' +
          (isCover ? '<div class="bg-white text-black text-[9px] font-semibold text-center py-0.5">Kapak</div>' : '') +
          '</div>';
      });
      var placeholders = Math.max(1, 5 - state.photos.length);
      for (var j = 0; j < placeholders; j++) {
        stripHtml +=
          '<button type="button" onclick="window.App.ui.listings.triggerGallery()" class="w-16 h-20 border border-white/50 rounded flex items-center justify-center text-white/60 text-xl shrink-0">📷</button>';
      }
      s11Strip.innerHTML = stripHtml;
    }

    // 4) s12 Fotoğraf Sayacı ve Şeridi
    var countEl = document.getElementById('s12-photo-count');
    if (countEl) {
      countEl.textContent = state.photos.length + '/' + MAX_PHOTOS;
    }
    var s12Tiles = document.getElementById('s12-photo-tiles');
    if (s12Tiles) {
      var s12Html = '';
      for (var k = 0; k < 2; k++) {
        var item = state.photos[k];
        if (item) {
          s12Html +=
            '<div onclick="goScreen(\'s11\')" class="h-20 overflow-hidden bg-slate-100 cursor-pointer relative">' +
            '<img src="' + escapeHtml(item.previewUrl) + '" class="w-full h-full object-cover">' +
            '</div>';
        } else {
          s12Html +=
            '<div onclick="goScreen(\'s11\')" class="h-20 bg-slate-100 flex items-center justify-center text-slate-400 text-xs cursor-pointer">Fotoğraf Yok</div>';
        }
      }
      s12Tiles.innerHTML = s12Html;
    }
  }

  function updatePriceInputsVisibility() {
    var type = getSelectedRadio('s12-type', 'kiralik');
    var rentWrap = document.getElementById('s12-rent-wrap');
    var saleWrap = document.getElementById('s12-sale-wrap');
    var budgetWrap = document.getElementById('s12-budget-wrap');
    var monthlyWrap = document.getElementById('s12-monthly-wrap');
    if (rentWrap) rentWrap.classList.toggle('hidden', type !== 'kiralik');
    if (saleWrap) saleWrap.classList.toggle('hidden', type !== 'satilik');
    if (budgetWrap) budgetWrap.classList.toggle('hidden', type !== 'ihtiyac');
    if (monthlyWrap) monthlyWrap.classList.toggle('hidden', type !== 'ev_paylasimi');
  }

  function renderMyListings() {
    var container = document.getElementById('s17-content');
    if (!container) return;

    if (state.myTab === 'aldiklarim') {
      if (!state.myItems.length) {
        container.innerHTML =
          '<div class="bg-[#F4F3FC] border border-indigo-100 rounded-2xl p-4 text-center text-[13px] text-slate-700">' +
          'Henüz tamamlanmış satın alma veya kiralama işleminiz bulunmuyor.' +
          '</div>';
        return;
      }
      container.innerHTML = state.myItems.map(function (ord) {
        var listing = ord.listing || {};
        var cover = listing.image_urls && listing.image_urls.length ? listing.image_urls[0] : '';
        var thumb = cover
          ? '<img src="' + escapeHtml(cover) + '" class="w-20 h-16 rounded-xl object-cover shrink-0 bg-white">'
          : '<div class="w-20 h-16 rounded-xl bg-white flex items-center justify-center shrink-0 text-lg">📦</div>';
        var label = ord.deal_type === 'satilik' ? 'Satın Alındı' : (ord.rental_days + ' Gün Kiralandı');
        return (
          '<div class="bg-gelengi-card rounded-2xl p-2.5 flex items-center gap-3 shadow-sm">' +
            thumb +
            '<div class="flex-1 min-w-0">' +
              '<div class="text-[14px] font-medium text-slate-900 truncate">' + escapeHtml(listing.title || 'Ürün') + '</div>' +
              '<div class="flex items-center justify-between gap-1.5 mt-2">' +
                '<span class="btn-gelengi-navy px-3 py-1 rounded-full text-[11px] font-bold">' + escapeHtml(Number(ord.total_price || 0).toLocaleString('tr-TR')) + ' ₺</span>' +
                '<span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-semibold">' + escapeHtml(label) + '</span>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }).join('');
      return;
    }

    if (!state.myItems.length) {
      container.innerHTML =
        '<div class="bg-[#F4F3FC] border border-indigo-100 rounded-2xl p-4 text-center text-[13px] text-slate-700 space-y-2">' +
        '<div>' + (state.myTab === 'gecmis' ? 'Arşivlenmiş veya tamamlanmış ilanınız yok.' : 'Henüz yayınladığınız bir ilan yok.') + '</div>' +
        (state.myTab === 'urunlerim'
          ? '<button onclick="window.App.ui.listings.startNew()" class="btn-gelengi-navy px-4 py-1.5 rounded-full text-[12px] font-semibold">+ İlk İlanını Oluştur</button>'
          : '') +
        '</div>';
      return;
    }

    container.innerHTML = state.myItems.map(function (item) {
      var coverUrl = item.image_urls && item.image_urls.length ? item.image_urls[0] : '';
      var thumbHtml = coverUrl
        ? '<img src="' + escapeHtml(coverUrl) + '" alt="' + escapeHtml(item.title) + '" class="w-full h-full object-cover">'
        : '<div class="w-full h-full bg-white flex items-center justify-center text-slate-400 text-lg">📦</div>';

      var statusTag = '';
      if (item.status === 'draft') {
        statusTag = '<span class="ml-1.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-semibold">Taslak</span>';
      } else if (item.status === 'archived') {
        statusTag = '<span class="ml-1.5 px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-semibold">Arşiv</span>';
      }

      var archiveActionLabel = item.status === 'archived' ? 'Yayınla' : 'Arşivle';
      var nextStatus = item.status === 'archived' ? 'active' : 'archived';

      return (
        '<div class="bg-gelengi-card rounded-2xl p-2.5 flex items-center gap-3 shadow-sm">' +
          '<div class="w-20 h-16 rounded-xl overflow-hidden shrink-0 bg-white">' + thumbHtml + '</div>' +
          '<div class="flex-1 min-w-0">' +
            '<div class="text-[14px] font-medium text-slate-900 truncate">' + escapeHtml(item.title) + statusTag + '</div>' +
            '<div class="flex items-center justify-between gap-1.5 mt-2.5">' +
              '<div class="btn-gelengi-navy px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap">' +
                escapeHtml(formatListingPriceBadge(item)) +
              '</div>' +
              '<div class="flex items-center gap-1">' +
                '<button onclick="window.App.ui.listings.startEdit(\'' + item.id + '\')" class="btn-gelengi-navy px-3 py-1 rounded-full text-[11px] font-semibold active:scale-95">Düzenle</button>' +
                '<button onclick="window.App.ui.listings.toggleArchive(\'' + item.id + '\', \'' + nextStatus + '\')" class="px-2.5 py-1 rounded-full border border-[#161365] text-[#161365] text-[10px] font-semibold active:scale-95">' + archiveActionLabel + '</button>' +
                '<button onclick="window.App.ui.listings.confirmDelete(\'' + item.id + '\')" class="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10px] font-semibold active:scale-95">Sil</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  window.App.ui.listings = {
    startNew: function () {
      revokeLocalUrls(state.photos);
      state.editingId = null;
      state.photos = [];
      state.selectedIndex = 0;
      state.removedRemoteUrls = [];

      var titleEl = document.getElementById('s12-title');
      var descEl = document.getElementById('s12-desc');
      var catEl = document.getElementById('s12-category');
      var brandEl = document.getElementById('s12-brand');
      var rentEl = document.getElementById('s12-rent-price');
      var monthlyEl = document.getElementById('s12-monthly-price');
      var saleEl = document.getElementById('s12-sale-price');
      var budgetEl = document.getElementById('s12-budget-price');

      if (titleEl) titleEl.value = '';
      if (descEl) descEl.value = '';
      if (catEl) catEl.value = 'Teknoloji';
      if (brandEl) brandEl.value = '';
      if (rentEl) rentEl.value = '';
      if (monthlyEl) monthlyEl.value = '';
      if (saleEl) saleEl.value = '';
      if (budgetEl) budgetEl.value = '';

      setRadioValue('s12-cond', 'Az kullanılmış');
      setRadioValue('s12-defect', 'false');
      setRadioValue('s12-type', 'kiralik');
      updatePriceInputsVisibility();
      renderPhotoUi();
      if (this.updateCharCounters) this.updateCharCounters();

      var formHeading = document.getElementById('s12-header-title');
      if (formHeading) formHeading.textContent = 'Ürün Bilgileri';

      ui().goScreen('s11');
    },

    startEdit: function (listingId) {
      var item = state.myItems.find(function (x) { return x.id === listingId; });
      if (!item) {
        ui().showToast('İlan bulunamadı.', 'error');
        return;
      }

      revokeLocalUrls(state.photos);
      state.editingId = item.id;
      state.selectedIndex = 0;
      state.removedRemoteUrls = [];
      state.photos = (item.image_urls || []).map(function (url) {
        return { file: null, previewUrl: url, remoteUrl: url };
      });

      document.getElementById('s12-title').value = item.title || '';
      document.getElementById('s12-desc').value = item.description || '';
      document.getElementById('s12-category').value = item.category || 'Diğer';
      document.getElementById('s12-brand').value = item.brand || '';
      document.getElementById('s12-rent-price').value = item.rent_price !== null ? item.rent_price : '';
      if (document.getElementById('s12-monthly-price')) {
        document.getElementById('s12-monthly-price').value = item.rent_price !== null ? item.rent_price : '';
      }
      document.getElementById('s12-sale-price').value = item.sale_price !== null ? item.sale_price : '';
      document.getElementById('s12-budget-price').value = item.budget_price !== null ? item.budget_price : '';

      setRadioValue('s12-cond', item.condition || 'Az kullanılmış');
      setRadioValue('s12-defect', item.has_defect ? 'true' : 'false');
      setRadioValue('s12-type', item.listing_type || 'kiralik');
      updatePriceInputsVisibility();
      renderPhotoUi();
      if (this.updateCharCounters) this.updateCharCounters();

      var formHeading = document.getElementById('s12-header-title');
      if (formHeading) formHeading.textContent = 'İlanı Düzenle';

      ui().goScreen('s12');
    },

    triggerCamera: function () {
      var inp = document.getElementById('s11-camera-input');
      if (inp) {
        inp.value = '';
        inp.click();
      }
    },

    triggerGallery: function () {
      var inp = document.getElementById('s11-gallery-input');
      if (inp) {
        inp.value = '';
        inp.click();
      }
    },

    handleFilesSelected: function (fileList) {
      if (!fileList || !fileList.length) return;
      var remaining = MAX_PHOTOS - state.photos.length;
      if (remaining <= 0) {
        ui().showToast('En fazla 20 fotoğraf ekleyebilirsiniz.', 'error');
        return;
      }

      var count = Math.min(remaining, fileList.length);
      for (var i = 0; i < count; i++) {
        var file = fileList[i];
        if (!file.type || file.type.indexOf('image/') !== 0) continue;
        state.photos.push({
          file: file,
          previewUrl: URL.createObjectURL(file),
          remoteUrl: null
        });
      }
      state.selectedIndex = Math.max(0, state.photos.length - 1);
      renderPhotoUi();
    },

    selectPhoto: function (idx) {
      if (idx >= 0 && idx < state.photos.length) {
        state.selectedIndex = idx;
        renderPhotoUi();
      }
    },

    makeCover: function (idx) {
      if (idx <= 0 || idx >= state.photos.length) {
        this.selectPhoto(idx);
        return;
      }
      var picked = state.photos.splice(idx, 1)[0];
      state.photos.unshift(picked);
      state.selectedIndex = 0;
      renderPhotoUi();
      ui().showToast('Kapak fotoğrafı güncellendi.', 'success');
    },

    removePhoto: function (idx) {
      var removed = state.photos.splice(idx, 1)[0];
      if (removed) {
        if (removed.remoteUrl) {
          state.removedRemoteUrls.push(removed.remoteUrl);
        }
        if (removed.previewUrl && removed.previewUrl.indexOf('blob:') === 0) {
          try { URL.revokeObjectURL(removed.previewUrl); } catch (_e) {}
        }
      }
      if (state.selectedIndex >= state.photos.length) {
        state.selectedIndex = Math.max(0, state.photos.length - 1);
      }
      renderPhotoUi();
    },

    onTypeChange: function () {
      updatePriceInputsVisibility();
    },

    updateCharCounters: function () {
      var tEl = document.getElementById('s12-title');
      var dEl = document.getElementById('s12-desc');
      var tCount = document.getElementById('s12-title-count');
      var dCount = document.getElementById('s12-desc-count');
      if (tEl && tCount) tCount.textContent = (tEl.value || '').length + '/60';
      if (dEl && dCount) dCount.textContent = (dEl.value || '').length + '/500';
    },

    saveListing: async function (targetStatus) {
      var title = (document.getElementById('s12-title').value || '').trim();
      var description = (document.getElementById('s12-desc').value || '').trim();
      var listingType = getSelectedRadio('s12-type', 'kiralik');
      var condition = getSelectedRadio('s12-cond', 'Az kullanılmış');
      var hasDefect = getSelectedRadio('s12-defect', 'false') === 'true';
      var category = document.getElementById('s12-category').value || 'Diğer';
      var brand = (document.getElementById('s12-brand').value || '').trim();
      var rentPrice = document.getElementById('s12-rent-price').value;
      var monthlyPrice = document.getElementById('s12-monthly-price') ? document.getElementById('s12-monthly-price').value : '';
      var salePrice = document.getElementById('s12-sale-price').value;
      var budgetPrice = document.getElementById('s12-budget-price').value;

      if (title.length < 3) {
        ui().showToast('Lütfen en az 3 karakterlik bir ürün başlığı girin.', 'error');
        return;
      }
      if (title.length > 60) {
        ui().showToast('Ürün başlığı en fazla 60 karakter olabilir.', 'error');
        return;
      }
      if (description.length > 500) {
        ui().showToast('Ürün açıklaması en fazla 500 karakter olabilir.', 'error');
        return;
      }

      if (targetStatus === 'active' && listingType !== 'ihtiyac' && listingType !== 'ev_paylasimi' && state.photos.length === 0) {
        ui().showToast('Lütfen ilanınız için en az 1 fotoğraf ekleyin.', 'error');
        ui().goScreen('s11');
        return;
      }

      if (targetStatus === 'active') {
        if (listingType === 'kiralik' && (!rentPrice || Number(rentPrice) <= 0)) {
          ui().showToast('Lütfen geçerli bir günlük kira fiyatı (₺) girin.', 'error');
          return;
        }
        if (listingType === 'ev_paylasimi' && (!monthlyPrice || Number(monthlyPrice) <= 0)) {
          ui().showToast('Lütfen geçerli bir aylık kira tutarı (₺) girin.', 'error');
          return;
        }
        if (listingType === 'satilik' && (!salePrice || Number(salePrice) <= 0)) {
          ui().showToast('Lütfen geçerli bir satış fiyatı (₺) girin.', 'error');
          return;
        }
      }

      var submitBtn = targetStatus === 'draft'
        ? document.getElementById('btn-s12-draft')
        : document.getElementById('btn-s12-publish');
      var defaultLabel = targetStatus === 'draft' ? 'Taslaklara Kaydet' : 'Onaya Gönder';

      ui().setButtonLoading(submitBtn, true, 'Yükleniyor...', defaultLabel);

      try {
        var uploadedUrls = await storageSvc().uploadListingPhotos(state.photos);

        var payload = {
          title: title,
          description: description,
          condition: condition,
          has_defect: hasDefect,
          listing_type: listingType,
          category: category,
          brand: brand,
          rent_price: listingType === 'kiralik' ? rentPrice : (listingType === 'ev_paylasimi' ? monthlyPrice : null),
          sale_price: listingType === 'satilik' ? salePrice : null,
          budget_price: listingType === 'ihtiyac' ? budgetPrice : null,
          image_urls: uploadedUrls,
          status: targetStatus
        };

        if (state.editingId) {
          await listingsSvc().updateListing(state.editingId, payload);
          if (state.removedRemoteUrls.length) {
            try { await storageSvc().removeByUrls(state.removedRemoteUrls); } catch (_e) {}
          }
          ui().showToast('İlanınız güncellendi.', 'success');
        } else {
          await listingsSvc().createListing(payload);
          ui().showToast(
            targetStatus === 'draft' ? 'İlan taslaklara kaydedildi.' : 'İlanınız yayınlandı!',
            'success'
          );
        }

        revokeLocalUrls(state.photos);
        state.photos = [];
        state.editingId = null;
        state.removedRemoteUrls = [];
        state.myTab = 'urunlerim';
        ui().goScreen('s17');
      } catch (err) {
        ui().showToast((err && err.message) || 'İlan kaydedilirken hata oluştu.', 'error');
      } finally {
        ui().setButtonLoading(submitBtn, false, null, defaultLabel);
      }
    },

    loadMyListings: async function (tabKey) {
      if (tabKey) state.myTab = tabKey;
      var container = document.getElementById('s17-content');
      if (container) {
        container.innerHTML =
          '<div class="p-4 text-center text-[13px] text-slate-500">Yükleniyor...</div>';
      }
      try {
        if (state.myTab === 'aldiklarim') {
          state.myItems = window.App.services.cart
            ? await window.App.services.cart.getMyPurchases()
            : [];
        } else {
          state.myItems = await listingsSvc().getMyListings(state.myTab);
        }
        renderMyListings();
      } catch (err) {
        if (container) {
          container.innerHTML =
            '<div class="p-4 text-center text-[13px] text-rose-600">' + escapeHtml(err.message || 'İlanlar yüklenemedi.') + '</div>';
        }
      }
    },

    toggleArchive: async function (id, nextStatus) {
      try {
        await listingsSvc().setStatus(id, nextStatus);
        ui().showToast(nextStatus === 'archived' ? 'İlan arşive taşındı.' : 'İlan yeniden yayınlandı.', 'success');
        await this.loadMyListings(state.myTab);
      } catch (err) {
        ui().showToast((err && err.message) || 'İşlem başarısız.', 'error');
      }
    },

    confirmDelete: async function (id) {
      if (!confirm('Bu ilanı kalıcı olarak silmek istediğinize emin misiniz?')) return;
      var item = state.myItems.find(function (x) { return x.id === id; });
      try {
        await listingsSvc().deleteListing(id, item ? item.image_urls : []);
        ui().showToast('İlan silindi.', 'success');
        await this.loadMyListings(state.myTab);
      } catch (err) {
        ui().showToast((err && err.message) || 'İlan silinemedi.', 'error');
      }
    }
  };
})();

// =========================================================================
// FOTOGRAF SIKISTIRMA VE SUPABASE STORAGE SERVISI (listing-images)
// =========================================================================
window.App = window.App || {};
window.App.services = window.App.services || {};

(function () {
  var BUCKET = 'listing-images';

  function compressImageFile(file, maxDimension, quality) {
    return new Promise(function (resolve, reject) {
      if (!file || !file.type || file.type.indexOf('image/') !== 0) {
        reject(new Error('Lütfen yalnızca geçerli bir resim dosyası seçin.'));
        return;
      }

      var reader = new FileReader();
      reader.onerror = function () {
        reject(new Error('Seçilen fotoğraf okunamadı.'));
      };
      reader.onload = function (ev) {
        var img = new Image();
        img.onerror = function () {
          // Tarayici dekode edemezse orijinal dosyayi yukle (orn. bazi HEIC dosyalari)
          resolve({ blob: file, ext: 'jpg', contentType: file.type || 'image/jpeg' });
        };
        img.onload = function () {
          var w = img.width;
          var h = img.height;
          var maxDim = maxDimension || 1280;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }

          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);

          canvas.toBlob(
            function (blob) {
              if (!blob) {
                resolve({ blob: file, ext: 'jpg', contentType: file.type || 'image/jpeg' });
                return;
              }
              resolve({ blob: blob, ext: 'jpg', contentType: 'image/jpeg' });
            },
            'image/jpeg',
            quality || 0.82
          );
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function extractObjectPath(publicUrl) {
    if (!publicUrl || typeof publicUrl !== 'string') return null;
    var marker = '/storage/v1/object/public/' + BUCKET + '/';
    var idx = publicUrl.indexOf(marker);
    if (idx === -1) return null;
    return decodeURIComponent(publicUrl.slice(idx + marker.length));
  }

  window.App.services.storage = {
    uploadListingPhotos: async function (photoEntries) {
      var client = window.App.getSupabase();
      var userRes = await client.auth.getUser();
      if (userRes.error) throw userRes.error;
      var user = userRes.data ? userRes.data.user : null;
      if (!user) throw new Error('Fotoğraf yüklemek için giriş yapmalısınız.');

      var finalUrls = [];
      for (var i = 0; i < photoEntries.length; i++) {
        var entry = photoEntries[i];
        // Zaten yuklenmis URL ise dogrudan koru
        if (entry.remoteUrl && !entry.file) {
          finalUrls.push(entry.remoteUrl);
          continue;
        }
        if (!entry.file) continue;

        var processed = await compressImageFile(entry.file, 1280, 0.82);
        var rand = Math.random().toString(36).slice(2, 7);
        var path = user.id + '/' + Date.now() + '_' + i + '_' + rand + '.' + processed.ext;

        var upRes = await client.storage.from(BUCKET).upload(path, processed.blob, {
          contentType: processed.contentType,
          cacheControl: '3600',
          upsert: false
        });
        if (upRes.error) {
          throw new Error('Fotoğraf yüklenemedi: ' + upRes.error.message);
        }

        var pub = client.storage.from(BUCKET).getPublicUrl(path);
        if (!pub || !pub.data || !pub.data.publicUrl) {
          throw new Error('Yüklenen fotoğraf adresi alınamadı.');
        }
        finalUrls.push(pub.data.publicUrl);
      }

      return finalUrls;
    },

    removeByUrls: async function (urls) {
      if (!urls || !urls.length) return;
      var paths = urls.map(extractObjectPath).filter(Boolean);
      if (!paths.length) return;

      var client = window.App.getSupabase();
      await client.storage.from(BUCKET).remove(paths);
    }
  };
})();

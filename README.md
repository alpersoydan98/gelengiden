# Kampüsümden - Öğrenci 2. El Satış & Kiralama Platformu

Bu proje, Erciyes Üniversitesi ve üniversite kampüslerinde öğrencilerin güvenli bir şekilde 2. el eşya alım-satımı ve kiralaması yapabilmesi için tasarlanan **"KAMPÜSÜMDEN"** (ve maskotuyla **"GELENGİDEN KAMPÜSTE"**) mobil uygulamasının **tam fonksiyonel prototipidir**.

---

## 📱 Ekran Tasarımları & İşlevsellik Matrisi (12 Ekran)

| No | Ekran Adı | Ekran Tipi | Fonksiyonlar & İşlevler |
|---|---|---|---|
| 1 | **Açılış (Splash 1)** | Karşılama | Vektörel Kep Takmış Gelengi maskotu, "KAMPÜSÜMDEN" marka logosu. |
| 2 | **Açılış (Splash 2)** | Slogan | "GELENGİDEN Kampüste" sloganı, Giriş Yap & Kayıt Ol yönlendirmeleri. |
| 3 | **Hesap Oluştur** | Doğrulama | Ad Soyad, `@erciyes.edu.tr` öğrenci e-posta kontrolü, şifre belirleme, üyelik oluşturma. |
| 4 | **Giriş Yap** | Kimlik Doğrulama | Öğrenci e-postası ve şifreyle giriş, "Şifremi unuttum" akışı. |
| 5 | **Ana Sayfa (Keşfet)** | Ana Akış | Canlı arama motoru, *Kirala & Satın al / İhtiyaç / Ev Paylaşımı* sekmeleri, kategori filtreleri (*Ev & Yaşam, Kitap, Kırtasiye, Teknoloji, Giyim, Diğer*), dinamik 2 sütunlu ürün gridi, favorileme, sepet ve bildirim sayaçları. |
| 6 | **Ürün Detay** | İlan Sayfası | Fotoğraf galerisi, "Az Kullanılmış" kondisyon rozeti, satıcı takip etme/bırakma, *Teklif Ver*, *Kirala* (günlük kiralama & depozito hesaplama modalı) ve *Satın Al* aksiyonları. |
| 7 | **Sohbetler Listesi** | Mesajlaşma | Kiralık / Satılık sekmeleri, okunmamış mesaj sayaçları, teklif/fiyat ve el sıkışma rozetleri. |
| 8 | **Canlı Pazarlık & Sohbet** | Pazarlık Motoru | Sabit ürün teklif çubuğu (*Liste Fiyatı vs. Verilen Teklif: 40 ₺ / günlük*), *Yeni Teklif Ver* karşı teklif mekanizması, *Onayla* anlaşma butonu, anlık mesaj gönderme, satıcı simülasyon yanıtı ve hızlı yanıt butonları. |
| 9 | **İlan Ekle (Adım 1)** | Medya Yükleme | Cihazdan gerçek fotoğraf yükleme / kamera seçimi, sürükle-bırak kapak fotoğrafı sıralama şeridi, en az 2 fotoğraf doğrulama kontrolü. |
| 10 | **İlan Ekle (Adım 2)** | Bilgi Formu | Ürün başlığı, açıklama, kullanım durumu (*Az kullanılmış / Yeni / Etiketli*), defo durumu (*Var / Yok*), ilan türü (*Kiralık / Satılık / İhtiyaç*), kategori, marka, fiyatlandırma, taslak kaydetme ve yayına alma. |
| 11 | **Profil Menüsü** | Hesap Yönetimi | Öğrenci puanı (⭐ 2.1), el sıkışma rozeti (🤝 114), *Aldıklarım, Favorilerim, Tekliflerim, Güvenlik, Müşteri Hizmetleri* ve *Çıkış Yap*. |
| 12 | **İlanlarım & İstatistikler** | İlan Yönetimi | **3 Satış \| 12 Kiralama \| 25 Takipçi \| 30 Takip** sayaçları, *Ürünlerim / Geçmiş / Aldıklarım* sekmeleri, canlı ilan düzenleme ve yayından kaldırma (silme). |

---

## 🛠️ Nasıl Çalıştırılır?

1. `index.html` dosyasını herhangi bir modern web tarayıcısında (Chrome, Edge, Firefox, Safari) doğrudan açın.
2. Üst menüdeki butonlarla:
   * **Mobil Telefon Modu:** Gerçek bir akıllı telefon çerçevesinde dokunarak/tıklayarak gezinme.
   * **12 Ekran Panosu:** Tüm ekranları Figma panosu gibi yan yana görerek tek tıkla inceleme.

---

## 🗄️ Veri Modelleri (Örnek Şema)

```typescript
// Ürün / İlan Veri Modeli
interface ProductListing {
  id: string;
  title: string;
  description: string;
  category: 'Kitap' | 'Teknoloji' | 'Ev & Yaşam' | 'Kırtasiye' | 'Giyim' | 'Diğer';
  type: 'rent' | 'sale' | 'both' | 'need';
  rentPrice?: number; // Günlük ₺
  salePrice?: number; // ₺
  condition: 'Az kullanılmış' | 'Yeni' | 'Yeni & Etiketli';
  defect: 'Var' | 'Yok';
  images: string[];
  seller: {
    username: string;
    studentId: string;
    rating: number;
    deals: number;
    verified: boolean;
  };
  meetingSpot: string; // Kampüs teslim noktası (Merkez Kütüphane, Yurtlar vb.)
}

// Pazarlık / Teklif Modeli
interface NegotiationOffer {
  productId: string;
  buyerUsername: string;
  sellerUsername: string;
  listPrice: number;
  offeredPrice: number;
  period: 'günlük' | 'haftalık';
  status: 'pending' | 'accepted' | 'countered' | 'rejected';
}
```

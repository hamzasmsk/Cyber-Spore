# Yapılacaklar — durum ve senin adımların

Son güncelleme: 5 Aralık 2026. Ayrıntılar yanında yazan belgede.

## Bitenler

- [x] 1.0.37 (reklamsız) kapalı testte yayında.
- [x] Mağaza: yeni çerçeveli ekran görüntüleri (İngilizce + Türkçe), Türkçe mağaza sayfası, telefon numarası
      kaldırıldı, yapay zeka etiketi kapatıldı, web sitesi `https://hamzasmsk.github.io`.
- [x] Uygulama içeriği beyanları `full`'a göre güncellendi: Reklamlar **Evet**, Reklam kimliği **Evet**
      (AD_ID olmayan sürümlerde hata kapalı), Veri güvenliği formu AdMob + satın alma cevaplarıyla.
- [x] AdMob: uygulama, **Ödüllü** (`odullu`) ve **Geçiş** (`gecis`) birimleri, GDPR rıza mesajı (TR + EN) yayında.
- [x] GitHub sırları: `ADMOB_APP_ID_ANDROID`, `ADMOB_REWARDED_ANDROID`, `ADMOB_INTERSTITIAL_ANDROID`.
- [x] app-ads.txt: `hamzasmsk.github.io` reposunda, <https://hamzasmsk.github.io/app-ads.txt> yayında.
- [x] 1.0.38 (`full`, reklamlı) derlendi: Actions → *Shuriken Squad Android* #45 → `shuriken-squad-1.0.38-1045`.

## Senin adımların (sırayla)

1. **1.0.38'i dahili teste yükle:** Play Console → Test → Dahili test → Yeni sürüm → `.aab`'yi sürükle →
   İleri → Kaydet ve yayınla. Telefonda dahili test bağlantısıyla kurup reklamları dene.
2. **Ödeme profili:** Play Console → Ayarlar → Ödeme profili **ve** AdMob → Ödemeler. Bu olmadan AdMob
   uygulamayı incelemez, ödeme yapmaz; Play'de ürün de açılmaz.
3. **İçerik derecelendirme anketi:** Uygulama içeriği → İçerik derecelendirmeleri → Tamamlanmamış anket →
   Düzenle → IARC şartları kutusu → cevaplar 25 Kasım'dakiyle aynı (şiddet: yalnızca insan olmayanlara,
   fantastik, piksel), tek fark **Dijital ürün satın alma: Evet** → Gönder.
4. **Yayın özeti → değişiklikleri incelemeye gönder** (açıklamalar, reklam ve veri güvenliği beyanları).
5. **Testçileri 12'nin üstünde tut**, GameAnalytics'e haftada bir bak (DAU, oturum süresi, en ileri bölüm).

## 14. gün (yaklaşık 12 Aralık) ve sonrası

6. **Üretim erişimine başvur** → `URETIM_BASVURUSU.md` (rakamları GameAnalytics ve Play Console'dan doldur).
7. Onay gelince **1.0.38'i üretime** yükle; kademeli dağıtım %20 → %50 → %100.
8. Oyun Play'de herkese açık olunca: AdMob → Uygulamalar → Shuriken Squad → **Mağaza ekle**
   (o zamana kadar AdMob "sınırlı reklam sunumu" yapar).
9. **Satın almalar** (ödeme profili onaylanınca): Play'de 17 ürünü oluştururum (`../MONETIZATION.md`);
   RevenueCat hesabını sen açarsın, `goog_…` anahtarını GitHub sırrı `REVENUECAT_ANDROID` olarak sen girersin,
   sonra yeni sürüm derlerim. Yapmazsan oyun yalnızca reklamla çalışır, mağaza düğmeleri gizlenir.

10. **Yeni özel silah ürünleri (1.0.40+):** Play Console → Para kazanma → Uygulama içi ürünler'de 3 ürün daha
    gerekir (yönetilen ürün, tek seferlik): `ss_w_ryujin` Altın Ejder Shuriken $2.99 · `ss_w_sakura` Kiraz
    Fırtınası $4.99 · `ss_w_scythe` Ruh Tırpanı $7.99. Ürünler açılmadan bu silahlar mağazada görünmez/satılmaz.

---

## Sürüm notları — 1.0.49 (kopyala-yapıştır)

```
<tr-TR>
• 8 yeni silah: Efsane Serisi (Zincir Orak, Kızıl Ejder, Raijin Mızrağı, Ay Çakramı, Boşluk Küresi)
• Mağazaya özel silahlar: Altın Ejder Shuriken, Kiraz Fırtınası, Ruh Tırpanı
• Yeni evrim saldırısı: Kara Delik
• Bölümler artık gücüne uyum sağlıyor: çok güçlüysen düşmanlar da güçlenir ve daha çok altın verir
• Çok daha kalabalık sürüler: her bölümün 1. aşamasından 5. aşamasına düşman sayısı katlanarak artıyor
• Her silaha özel mermi izleri ve havada kalan efektler: közler, buz kristalleri, sakura yaprakları, şimşek kırıkları, altın pırıltılar ve daha fazlası
• Tüm silah ve arayüz ikonları yeniden çizildi, nadirlik çerçeveleri eklendi
</tr-TR>
<en-US>
• 8 new weapons: Legend Series (Chain Sickle, Crimson Dragon, Raijin Spear, Moon Chakram, Void Orb)
• Store-exclusive weapons: Golden Dragon Shuriken, Cherry Storm, Soul Scythe
• New evolution attack: Black Hole
• Stages now adapt to your power: when you are far ahead, enemies grow tougher and pay more gold
• Much bigger hordes: enemy counts build up from step 1 to step 5 of every stage
• Trails and lingering effects for every weapon: embers, frost crystals, sakura petals, lightning shards, gold glitter and more
• All weapon and interface icons redrawn, rarity frames added
</en-US>
```

## Sürüm notları — 1.0.38 (kopyala-yapıştır)

```
<tr-TR>
• İsteğe bağlı ödüllü reklamlar: x2 ödül, ekstra elmas ve boost
• AB/İngiltere oyuncuları için reklam izni ekranı (Ayarlar → Reklam tercihleri)
• Küçük düzeltmeler
</tr-TR>
<en-US>
• Optional rewarded ads: x2 rewards, extra gems and boosts
• Ad consent screen for EU/UK players (Settings → Ad preferences)
• Small fixes
</en-US>
```

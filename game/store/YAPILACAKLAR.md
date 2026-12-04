# Yapılacaklar — senin adımların (sırayla)

Kodla ilgili her şey hazır. Aşağıdakiler yalnızca senin hesaplarınla yapılabilen işler. Her adımın ayrıntısı
yanında yazan belgede.

## A. Şimdi (bugün–yarın, ~30 dk)

1. **Yeni sürümü kapalı teste yükle.** GitHub → Actions → *Shuriken Squad Android* → en son çalıştırma →
   **Artifacts** → `shuriken-squad-1.0.37-…` → içindeki `app-release.aab`. Play Console → Test → Kapalı test →
   **Yeni sürüm oluştur** → `.aab`'yi yükle → sürüm notlarını aşağıdan kopyala → incelemeye gönder.
2. **Mağaza ekran görüntülerini değiştir.** Play Console → Mağazada bulunma → Ana mağaza girişi → telefon ekran
   görüntüleri: eskileri sil, `store/screenshots/tr/1–8.png` yükle; İngilizce çeviride `store/screenshots/en/1–8.png`.
3. **İlk 30 dakikayı kendin oyna** (yeni kurulum gibi: Ayarlar → Sıfırla). Özellikle 5. ve 10. bölüm
   **muhafız** bosslarında zorluk nasıl? Çok kolay/çok zor geldiyse bana bölüm numarasıyla yaz.

## B. Test süresince (14 gün dolana kadar, istediğin gün)

4. **Testçileri 12'nin üstünde tut.** Play Console → Kapalı test → Testçiler. Biri çıkarsa yenisini ekle.
5. **GameAnalytics'e haftada bir bak:** günlük aktif kullanıcı (DAU), ortalama oturum süresi, en ileri bölüm.
   Bu rakamlar üretim başvurusunda sorulacak (`URETIM_BASVURUSU.md`'deki `[X] [Y] [Z]` yerleri).
6. **AdMob hazırlığı** (gelir için, ~20 dk) → `PLAY_STORE.md` adım 6:
   uygulama ekle → **Ödüllü** + **Geçiş** reklam birimi → GDPR mesajını yayınla →
   3 GitHub sırrı: `ADMOB_APP_ID_ANDROID`, `ADMOB_REWARDED_ANDROID`, `ADMOB_INTERSTITIAL_ANDROID`.
7. **app-ads.txt** → `PLAY_STORE.md` adım 6.5: GitHub'da `<kullanıcı-adın>.github.io` adında herkese açık repo,
   içine AdMob'un verdiği satırla `app-ads.txt` ve `privacy-policy.html`; Play'de web sitesi alanına bu adres.
8. **Ödeme profili** (vergi/banka) — onayı günler sürebilir, erken başla. Play Console → Ayarlar → Ödeme profili.
9. *(İsteğe bağlı, satın alma için)* **RevenueCat** + Play'de uygulama içi ürünler → `PLAY_STORE.md` adım 7,
   ürün listesi `../MONETIZATION.md`. Sonunda GitHub sırrı: `REVENUECAT_ANDROID` (`goog_…`).
   Yapmazsan oyun yalnızca reklamla çıkar, mağaza düğmeleri kendiliğinden gizlenir.

## C. 14. gün (yaklaşık 11–12 Aralık)

10. **Üretim erişimine başvur** → `URETIM_BASVURUSU.md`: cevapları kopyala, köşeli parantezli rakamları
    GameAnalytics ve Play Console'dan doldur. Uydurma rakam yazma.

## D. Üretim onayı gelince

11. Play Console → **Uygulama içeriği**: Reklamlar **Evet**, Reklam kimliği **Evet**, Veri güvenliği formunu
    **`full` cevaplarıyla** güncelle (`PLAY_STORE.md` → Veri güvenliği → `full`). Satın alma açıksa içerik
    derecelendirme anketinde dijital satın alma **Evet**.
12. Mağaza açıklamasında "Reklam yok" satırını `full` metniyle değiştir (`PLAY_STORE.md` → Mağaza metinleri).
13. **Bana "full'a geç" yaz.** Reklamlı sürümü derlerim (sırlar eksikse derleme kendisi durur, yanlış sürüm çıkmaz).
14. O `.aab`'yi önce dahili teste, sorun yoksa **üretime** yükle; kademeli dağıtım %20 → %50 → %100.

---

## Sürüm notları — 1.0.37 (kopyala-yapıştır)

**Türkçe (tr-TR):**
```
• Atışlar yeniden çizildi: keskin izler, isabet kıvılcımları, saplanan bıçaklar
• Silahlar tek ya da çift atar; 5'li atış artık uzun bir hedef (Uyanış)
• Uyarlanabilir zorluk: bosslar senin gücüne göre ayarlanır
• Her bölgenin sonunda güçlü Muhafız boss ve daha büyük ödül
• Günlük ödül ve madende x2 seçeneği, daha akıllı hatırlatıcılar
• Küçük ekranlarda üst çubuk düzeltildi, gereksiz yazılar kaldırıldı
• Performans iyileştirmeleri
```

**English (en-US):**
```
• Throws redrawn: crisp trails, hit sparks, blades that stick
• Weapons throw one or two blades; five is now a long-term goal (Awakening)
• Adaptive difficulty: bosses scale to your power
• A strong Guardian boss ends every region, with a bigger reward
• x2 option for the daily reward and the mine, smarter reminders
• Top bar fixed on small screens, clutter text removed
• Performance improvements
```

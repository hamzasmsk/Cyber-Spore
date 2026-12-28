# Shuriken Squad — Para kazanma sistemi

Bu belge oyundaki gelir sistemlerini, neden böyle kurulduklarını ve mağazaya çıkmak için yapılması gerekenleri anlatır.
Tüm ayarlar `monetize.config.js` dosyasındadır; kodu değiştirmeden fiyat, sınır ve ürün kimlikleri değiştirilebilir.

## İlkeler

1. **Önce ödüllü reklam.** Gelirin bel kemiği oyuncunun kendi seçtiği *ödüllü* reklamlar (izle → ödül); oyuncu bir
   şeyi zaten istediği anda sunulur. Reklamlar önceden yüklenir, "İzle"ye basınca hemen başlar.
   **Geçiş reklamı yalnızca doğal molada ve çok sıkı sınırla** (aşağıda): yeni oyuncuya, ödeme yapana, Reklamsız
   sahibine, ilk dakikalara ve ödüllü reklamdan hemen sonrasına asla çıkmaz.
2. **Kumar yok.** Rastgele içerikli ücretli sandık/loot box satılmaz; her ürünün içeriği yazılıdır. (Apple/Google
   kurallarına ve bazı AB ülkelerindeki loot box düzenlemelerine takılmaz.)
3. **Oyun ücretsiz bitirilebilir.** Satın almalar hızlandırır; duvarlar elmas, Doğuş ve yıldızlarla da aşılır.
4. **Fiyatlar mağazadan gelir.** Ekranda yazan fiyat App Store / Google Play'in yerel fiyatıdır (config'deki fiyat
   yalnızca test modunda görünen yedek etikettir).
5. **Kalıcı ürünler geri yüklenebilir** (Mağaza → "Satın almaları geri yükle"; Apple bunu zorunlu tutar).

## Gelir kaynakları

### Uygulama içi satın almalar

Google Play Console'da her ürüne **ABD doları taban fiyatı** gir ve "yerel fiyatları otomatik ayarla"yı kullan: Play
satın alma gücüne göre her ülkenin fiyatını kendisi belirler. TL sütunu Play'in Türkiye şablonuna göre yaklaşık
değerdir (19,99 $ ≈ ₺453,49; TL fiyatları ,49 / ,89 ile biter); oyunda her zaman mağazanın gerçek yerel fiyatı görünür.

| Ürün kimliği | Tür | İçerik | ABD $ | TR (yaklaşık) | Değer* |
|---|---|---|---|---|---|
| `ss_gems_1` | tüketilebilir | 120 elmas (**ilk alım 240**) | 0,99 | ₺22,49 | x1,0 |
| `ss_gems_2` | tüketilebilir | 650 elmas (**ilk alım 1.300**) | 4,99 | ₺112,89 | x1,08 |
| `ss_gems_3` | tüketilebilir | 1.400 elmas (**ilk alım 2.800**) | 9,99 | ₺226,89 | x1,17 |
| `ss_gems_4` | tüketilebilir | 3.000 elmas (**ilk alım 6.000**) | 19,99 | ₺453,49 | x1,25 |
| `ss_gems_5` | tüketilebilir | 8.000 elmas (**ilk alım 16.000**) | 49,99 | ₺1.134,49 | x1,33 |
| `ss_starter` | kalıcı, tek sefer | 400 elmas + Altın Şövalye kostümü + 2 saat x2 güç | 1,99 | ₺44,89 | ~x4 |
| `ss_noads` | kalıcı | Geçiş reklamı yok + tüm reklam ödülleri izlemeden + kalıcı +%10 altın | 4,99 | ₺112,89 | — |
| `ss_monthly` | tüketilebilir (30 gün) | Hemen 300 + 30 gün her gün 60 elmas (toplam 2.100) | 2,99 | ₺67,89 | ~x5 |
| `ss_pass` | tüketilebilir (sezonluk) | Ninja Yolu premium | 4,99 | ₺112,89 | ~x3 |
| `ss_pass_plus` | tüketilebilir (sezonluk) | Premium yol + anında 10 seviye | 7,99 | ₺181,49 | — |
| `ss_piggy` | tüketilebilir | Kumbarayı kır (100–500 elmas) | 1,99 | ₺44,89 | x0,5–x2,5 |
| `ss_offer_power` | tüketilebilir | 500 elmas + 1 saat x2 güç (süreli teklif) | 2,99 | ₺67,89 | ~x1,6 |
| `ss_fx_dragon`, `ss_fx_lotus` | kalıcı | Efekt kaplaması (kozmetik) | 2,99 | ₺67,89 | — |
| `ss_neo_pack` | kalıcı | İki kaplama + Neo Devre + 800 elmas | 4,99 | ₺112,89 | — |
| `ss_rebirth_pack` | kalıcı, tek sefer | 600 elmas + 10 ruh + 2 saat x2 güç (ilk Doğuşa özel) | 1,99 | ₺44,89 | — |
| `ss_w_ryujin` | kalıcı | Özel silah Altın Ejder Shuriken (en iyi silah x1.5 hasar) | 2,99 | ₺67,89 | — |
| `ss_w_sakura` | kalıcı | Özel silah Kiraz Fırtınası (en iyi silah x1.8 hasar) | 4,99 | ₺112,89 | — |
| `ss_w_scythe` | kalıcı | Özel silah Ruh Tırpanı (en iyi silah x2.2 hasar) | 7,99 | ₺181,49 | — |

**İlk alım x2:** her elmas paketinin ilk satın alınışı iki kat elmas verir (mağazada üstü çizili eski miktar ve
"İLK ALIM x2" etiketiyle). İlk ödemeyi almanın en etkili yollarından biridir ve her paket için bir kez çalışır.

\* Değer: ₺0,25/elmas taban fiyata göre. Basamaklı yapı küçük alıcıyı kaybetmeden büyük paketi daha avantajlı yapar.
**İlk ödemeyi** almak için en yüksek değer başlangıç paketinde, **tekrar gelen gelir** için aylık kart ve sezon
biletinde; kumbara ise "zaten biriktirdiğim elması al" hissiyle düşük eşikli bir ikinci satın alma noktasıdır.

### Ödüllü reklamlar (günde toplam en fazla 25)

| Yer | Ne zaman | Ödül | Günlük sınır |
|---|---|---|---|
| `bossReward` | Boss yenilince, 7 sn görünen küçük kart (oyunu durdurmaz) | Boss elmasları x2 | 10 |
| `continue` | Boss süresi bitince, boss %60'ın altındaysa (dövüş başına 1 kez) | +15 saniye | 5 |
| `offline` | Uzun aradan sonra hoş geldin ekranı (*İZLE · x2 TOPLA*) | Çevrimdışı kazanç x2 | 3 |
| `boost` | x2 Güç butonu | 3 dk x2 hasar ve altın | 8 |
| `freeGems` | Mağaza → Ücretsiz | +3 elmas | 5 |
| `revive` | Nakavt olunca | Hemen kalk, ilerleme korunur | 5 |
| `daily` | Günlük ödül ekranı | Günün ödülü x2 | 1 |
| `mine` | Maden → topla | Toplanan elmas x2 | 2 |
| `reroll` | Yetenek kartı seçimi | Kartları ücretsiz yenile | 3 |
| `envelope` | Yılbaşı → Zarflar (26 Aralık - 10 Ocak), günün zarfı açıldıktan sonra | Bir zarf daha | 2 |

`offline`, `daily`, `mine`, `reroll`, `missions` ve `envelope` saf bonustur: reklam olmayan yerde (web sürümü, reklamsız test
sürümü) hiç görünmezler, yoksa her dokunuşta bedava olurlardı.

Reklam her zaman hemen hazır olmaz: hoş geldin ekranı oyunun ilk saniyelerinde açılır, reklam sistemi o sırada daha
başlıyordur. Düğme o zaman reklamı bekler (dönen yıldız, en çok 10 saniye). Hiç gelmezse *Reklam hazır değil* der ve ekran
açık kalır: oyuncu tekrar dener ya da düz ödülü alır. Ödül asla habersiz küçülmez, reklamsız da ikiye katlanmaz. İnternetsiz
açılan oyunda reklamlar bağlantı gelince kendiliğinden başlar; bir saatten uzun beklemiş reklam yenisiyle değişir. Sınaması
`tools/tests/adwait.js`.

### Geçiş reklamı (sistem gösterir, çok sıkı sınırlı)

Yalnızca oyuncu boss sonrası yetenek kartını kendi eliyle seçince, kart kapanır kapanmaz ve ekranda hiçbir menü yokken,
"Kısa bir reklam…" uyarısından ~1 saniye sonra oynar. Kartı süre dolunca oyun seçtiyse (telefonun başında kimse yoksa)
reklam çıkmaz. Hiçbir zaman:

- satın alma yapmış oyuncuya veya **Reklamsız** sahibine,
- **15. bölümden** önce veya kurulumdan sonraki **ilk 2 gün**,
- oturumun **ilk 3 dakikasında**,
- son **5 dakika** içinde ödüllü reklam izlemiş oyuncuya,
- bir öncekinden **5 dakika** geçmeden; günde en fazla **6** kez.

Tüm sınırlar `monetize.config.js` → `interstitial` içinde; yalnızca ödüllü reklam isteniyorsa `enabled: false`.

"Reklamsız" sahibi oyuncu bu ödülleri reklam izlemeden anında alır — en sık reklam izleyen oyuncuların seve seve
satın aldığı üründür.

### Bağlama göre teklifler (günde en fazla 1 açılır pencere)

- **Başlangıç Paketi:** 3. bölüme gelince bir kez gösterilir, sonra mağazanın en üstünde durur.
- **Güç Paketi:** 5. bölümden sonra aynı boss'a art arda 2 kez yenilince, 6 saat geçerli. Satın alındıysa 3 gün
  boyunca tekrar gösterilmez. Her pencerede "Belki sonra" vardır.

### Ninja Yolu (28 günlük sezon bileti)

30 seviye, seviye başına 450 XP. **XP kaynakları:** düşman (ortalama 0,15), elit +2 ve hazine +10 (üçü birlikte günde en
çok 80), boss +15 (günde en çok 8 kez), günün ilk girişi +60, günlük görevler (her gün 5 görevden 3'ü, 60–120 XP) ve
haftalık görevler (5 görev, 300–500 XP). Her gün hepsini yapan yolu 17. günde bitirir. 30. seviyeden sonra her 600 XP
bir bonus sandık.

**Elmasla seviye atlama:** ilk seviye 50 elmas, sonraki her seviye 10 elmas daha pahalı; 30. seviye 340, yolun tamamı
5.850 elmas. Her seviyenin fiyatı, o seviyenin iki yolda verdiği elmasın üstündedir. Sabit 25 elmasken yolun tamamı 750
elmas tutuyor, Premium ile 851 elmas geri veriyordu.

**Sezon temaları** (4 sezonda bir döner; her temanın kendi kostümleri ve atış izleri vardır, o sezon dışında
alınamaz — "Sezonu bekle"):

| Tema | Kostümler (15. / 30. seviye) | Atış izleri (5. / 20. seviye) |
|---|---|---|
| Kızıl Ay | Kara Büyücü · Usta | Alev · Büyü |
| Buz Fırtınası | Kar Ninjası · Tengu | Buz · Altın |
| Bambu Ruhu | Rakun Maske · Kızıl Samuray | Yaprak · Altın |
| Gölge Dansı | Gölge Ninja · Vampir | Gölge · Büyü |

**Ödüller** (her 5 seviyede bir sandık):

| | Ücretsiz yol | Premium yol |
|---|---|---|
| Elmas | 221 | 630 |
| Yıldız Taşı (elmas yerine silah yıldızı) | 3 | 9 |
| Boss Bileti (reklamsız +15 sn) | 5 | 5 |
| Takviye | 15 dk x2 güç, 20 dk hazine avcısı, 8 sa maden, altın | 4,5 sa x2 güç, 30 dk hızlı ateş, 30 dk hazine avcısı, 8 sa maden, altın |
| Kozmetik | — | 2 kostüm, 2 atış izi |

Premium'u sezonun ortasında alan oyuncu ulaştığı seviyelerin ödüllerini hemen alır (geç almak cezalandırılmaz).
Premium+ ayrıca anında 10 seviye verir — sezonun son haftalarında alan oyuncu için.

### Kumbara

Her 70 düşmanda kumbaraya 1 elmas düşer (en fazla 500; aktif oyunda ~10 saatte dolar). En az 100 elmasta, sabit fiyatla kırılır. Para kazanma
kapalı (`mode: 'off'`) bir yayında eski ücretsiz kurala döner.

### Bildirimler (yerel, izinle)

Günde en fazla 2, aralarında en az 3 saat, 22:00–09:00 arası hiç. Günlük hatırlatma sabit saatte değil, oyuncunun
son oturumlarına bakılarak **kendi oynadığı saatte** gelir. Sıra: günlük ödül → Aylık Kart elması → Ninja Yolu bitiyor
→ maden doldu → çevrimdışı kazanç sınırda → 2. ve 5. gün dönüş çağrısı. Dönüş çağrısındaki hediye gerçektir:
40 saatten uzun aradan sonra gelen oyuncu +20 elmas alır. Bildirime dokununca ilgili ekran açılır. İzin, ilk günlük
ödül alınınca kısa bir açıklamayla istenir (açılışta değil).

## Teknik yapı

- `monetize.config.js` — mod, ürünler, reklam birimleri, sınırlar.
- `features/monetize.js` — tek API: `SS.Ads.show(yer)`, `SS.IAP.buy(id)`, `SS.IAP.restore()`. Uygulamada gerçek
  SDK'lar, tarayıcıda açıkça "TEST MODU" yazan simülasyon (gerçek ödeme/reklam yok).
- `features/shop.js`, `features/pass.js`, `features/piggy.js` — mağaza, sezon bileti, kumbara arayüzü.
- `features/native.js` — uygulama içinde: kayıt yedeği (Preferences), Android geri tuşu, titreşim (Haptics).
- Satın alma doğrulaması **RevenueCat** üzerinden yapılır (makbuzları sunucu tarafında doğrular); ödüller
  cihazda verilir. İleride hile önemli hale gelirse elmas bakiyesi bir sunucuya taşınabilir.

Mod seçimi (`monetize.config.js`):
- `mode: 'auto', webMode: 'test'` — geliştirme: uygulamada gerçek SDK, tarayıcıda test modu (şu anki ayar).
- `webMode: 'off'` — herkese açık web sürümü: hiçbir şey satılmaz/simüle edilmez.

## Reklamları ve satın almaları açmak (Android)

Kod hazır; açmak için hesapları bağlamak yeter. Hiçbir kimlik koda yazılmaz, GitHub sırlarından gelir.

1. **AdMob** (admob.google.com): uygulama ekle (Android, Play'deki `com.shurikensquad.game`). İki reklam birimi oluştur:
   **Ödüllü** ve **Geçiş (Interstitial)**. Uygulama kimliğini (`ca-app-pub-…~…`) ve iki birim kimliğini (`ca-app-pub-…/…`) not al.
   AdMob → Gizlilik ve mesajlaşma → AB/İngiltere için GDPR rıza mesajını yayınla (oyun formu kendisi açar).
2. **app-ads.txt:** AdMob'un verdiği satırı, Play'deki geliştirici web sitenin **kök adresine** `app-ads.txt` olarak koy
   (ör. `https://alanadın.com/app-ads.txt`). Olmazsa reklam geliri ciddi düşer.
3. **Google Play Console → Ürünler → Uygulama içi ürünler:** yukarıdaki tablodaki kimliklerle ürünleri oluştur
   (kalıcı olanlar dahil hepsi "uygulama içi ürün"dür), ABD doları taban fiyatını gir, yerel fiyatları otomatik ayarlat, etkinleştir.
4. **RevenueCat** (revenuecat.com): proje → Android uygulaması → Play servis hesabını bağla → ürünleri içe aktar.
   "Google Play public API key"i (`goog_…`) al.
5. **GitHub → depo Settings → Secrets and variables → Actions** içine ekle:
   `ADMOB_APP_ID_ANDROID`, `ADMOB_REWARDED_ANDROID`, `ADMOB_INTERSTITIAL_ANDROID`, `REVENUECAT_ANDROID`.
   (`REVENUECAT_ANDROID` olmadan sürüm yalnızca reklamlı çıkar, mağaza satış yapmaz.)
6. **Play Console beyanları:** "Reklam içerir: Evet"; Veri güvenliği → *Cihaz veya diğer kimlikler* (reklam kimliği:
   toplanır ve paylaşılır, amaç reklam ve analiz), *Uygulama etkinliği* (analiz), *Satın alma geçmişi* (satın alma
   doğrulama); içerik derecelendirmesi anketinde "reklam" ve "dijital satın alma" işaretle. Gizlilik politikası
   (`docs/privacy-policy.html`) bunlara göre güncellendi.
7. **Yayın:** `game/release.json` içinde `"monetization": "full"` yap (ya da iş akışını elle çalıştırıp `full` seç).
   Derleme kimlikleri `tools/inject-ids.js` ile yerleştirir; bir kimlik eksik veya hâlâ Google'ın test kimliğiyse
   derleme açık bir hata ile durur, mağazaya test reklamlı sürüm çıkamaz.
8. **Deneme:** Test APK Google'ın test reklamlarıyla gelir; kendi cihazında gerçek reklama asla tıklama (hesap
   askıya alınabilir). Satın almaları Play Console → Lisans testi hesabıyla dene.

iOS için aynı adımlar `IOS.md` ve iOS iş akışıyla yapılır (App Store Connect ürünleri, AdMob iOS birimleri, ATT metni).

## İzlenecek metrikler ve ayar kolları

- **Dönüşüm oranı** (ödeme yapan / aktif oyuncu) → başlangıç paketinin ne zaman gösterildiği (`stage >= 3`).
- **ARPDAU** ve reklam izleme/gün → `ads.placements[*].cap`, `dailyCap`; geçiş reklamı → `interstitial` sınırları
  (1. ve 7. gün tutma düşerse önce `interstitial.dailyCap` ve `minGapSec`).
- **1/7/30. gün tutma** → reklam sıklığı arttıkça izle; düşerse sınırları azalt.
- **Ninja Yolu tamamlama oranı** → `XP_PER` (pass.js) ve XP kaynakları.
- **Kumbara kırma oranı** → kapasite ve elmas/düşman oranı (piggy.js).

## Denge (ekonomi simülasyonu)

`node tools/economy-sim.js` oyunun formüllerini (düşman canı, altın, geliştirme maliyetleri, silah/yıldız, takım,
Doğuş, elmas kaynakları) birebir çalıştırıp açgözlü bir oyuncunun ilerlemesini dakika dakika ölçer.

**Bulunan sorunlar ve çözümler**

| Sorun | Ölçüm (önce) | Çözüm | Sonra |
|---|---|---|---|
| Boss elması her geçişte, Doğuş sonrası tekrar tekrar | 8 saatte 5.837 elmas, tüm silahlar 5 saatte | Elmas yalnızca bölüm ilk kez geçilince (3 + bölüm/4) | 10 saatte ~2.200 elmas |
| Hazine canavarı çok sık (%16) ve 1–2 elmas | saatte ~100 elmas | %5, 1 elmas (25. bölümden sonra 2) | saatte ~20 |
| Maden 6 elmas/sa | günde 70–140 | 2 elmas/sa (+%15/seviye), 8 saat depo | günde ~16–40 |
| Doğuş puanı bölümle doğrusal | 4. Doğuştan sonra saatte 1–2 bölüm, oyun tıkanıyor | Puan bölüm başına x1,18 (8. bölümden itibaren) | Her Doğuş +10–17 bölüm |
| Takım 14 dakikada doluyor | uzun vadeli hedef yok | Maliyetler 800 / 5M / 500B / 5e17 | 3 / 8 / 15 / 28. dakika |
| Mağaza "altın paketi" gelir tahmini düşman canına bağlı | ileri bölümlerde gerçeğin binlerce katı altın | Ödül eğrisine bağlandı | tutarlı |

**Ücretsiz oyuncu, ilk 10 saat** (aktif oyun)

| Hedef | Dakika |
|---|---|
| Bölüm 10 / 20 / 30 | 9 / 18 / 34 |
| İlk duvar / ilk Doğuş | ~32 (bölüm 29) / ~41 |
| Kunai / Üçlü Ok / Büyük Kunai / Büyü Yıldızı | 2 / 8 / 16 / 48 |
| Buz Mızrağı / Ateş Topu | 140 / 333 |
| Doğuş başına duvar | 29 → 46 → 61 → 73 → 83 → 93 → 101 |

**Ödeme yapan oyuncu** (başlangıç paketi + 650 elmas, ~₺200): ilk 4 silah 3. dakikada, Ateş Topu 60. dakikada;
10. saatte ücretsiz oyuncudan ~%5 ileride. Para hızlandırır, oyunun sonunu satın almaz.

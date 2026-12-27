# Shuriken Squad — Google Play'e çıkış rehberi

Mac gerekmez. Uygulama paketi (.aab) GitHub'ın bulut sunucusunda derlenir; senin bilgisayarına Android Studio
kurman bile gerekmez. Aşağıdaki adımlar sırayla.

## 0. Hazır olanlar (bu klasörde)

| Dosya | Ne işe yarar |
|---|---|
| `../android/` | Android projesi (uygulama kimliği `com.shurikensquad.game`, dikey ekran, ikonlar, açılış ekranı, imzalama ayarı) |
| `/.github/workflows/android-release.yml` | Bulutta imzalı `.aab` üreten iş |
| `icon-512.png` | Mağaza ikonu (512×512) — `python3 tools/build_icon.py` ile üretilir (uygulama ikonları da) |
| `feature-graphic-1024x500.png` / `-<dil>.png` | Mağaza tanıtım görseli (Türkçe / öteki 7 dil) — `python3 tools/build_feature.py` |
| `screenshots/tr/*.png`, `screenshots/en/*.png` | 8'er telefon ekran görüntüsü (1080×1920, başlıklı) — `node tools/store_shots.js` ile oyunun kendisinden çekilir |
| `privacy-policy.html` | Gizlilik politikası (Türkçe + İngilizce) |
| Bu dosyanın sonu | Mağaza metinleri, Veri güvenliği ve içerik derecelendirme cevapları |
| `YAPILACAKLAR.md` | Senin yapacakların, sırayla + güncel sürüm notları |

> **Uygulama kimliği kalıcıdır.** `com.shurikensquad.game` ilk yüklemeden sonra değiştirilemez. Başka bir kimlik
> istiyorsan ilk yüklemeden önce `capacitor.config.json` içindeki `appId`'yi değiştirip `android/` klasörünü
> yeniden oluşturmak gerekir (`npx cap add android`).

## 1. Google Play geliştirici hesabı

1. <https://play.google.com/console> → hesap aç, **25 $** tek seferlik ücret, kimlik doğrulaması.
2. **Kişisel hesaplarda zorunlu test:** üretime (herkese açık yayın) geçmeden önce **en az 12 test kullanıcısı**
   uygulamayı **14 gün kesintisiz** kapalı testte tutmalı. Bu yüzden takvim: hesap → kapalı test → 14 gün →
   üretim başvurusu. 12 kişiyi (arkadaş, aile, topluluk) şimdiden ayarla; biri ayrılırsa süre baştan başlayabilir.
   (Şirket/kuruluş hesabı bu kuraldan muaf.)

## 2. İmza anahtarı ve GitHub sırları (bir kez)

Sana gönderdiğim dosyalar: `upload.jks` (yükleme anahtarı), `upload.jks.base64.txt`, `secrets.txt`.
**Bunları güvenli bir yerde sakla** (şifre yöneticisi / bulut sürücü). Anahtar repoya konmaz.

GitHub'da repo → **Settings → Secrets and variables → Actions → New repository secret**, dört sır:

| Ad | Değer |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | `upload.jks.base64.txt` dosyasının içeriği |
| `ANDROID_KEYSTORE_PASSWORD` | `secrets.txt`'teki şifre |
| `ANDROID_KEY_PASSWORD` | aynı şifre |
| `ANDROID_KEY_ALIAS` | `upload` |

Play Console ilk yüklemede **Play App Signing**'i önerir: kabul et. Google asıl imza anahtarını kendisi saklar;
yükleme anahtarını kaybedersen destekten sıfırlatabilirsin.

## 3. Paketi derle

`game/release.json` dosyasındaki sürüm adı (`version_name`) değişince derleme kendiliğinden başlar
(`monetization`: `free` = reklamsız ve satın almasız kapalı test sürümü, `full` = reklam + satın alma).
Ana dalda (`main`) ise GitHub → **Actions → Shuriken Squad Android → Run workflow** ile de başlatılabilir.
~10 dakika sonra çalıştırma sayfasında **Artifacts** altında `shuriken-squad-1.0.0-N` (içinde `app-release.aab`).
Her çalıştırmada sürüm kodu (versionCode) otomatik artar.

## 4. Play Console'da uygulamayı oluştur

1. **Uygulama oluştur:** ad `Shuriken Squad`, varsayılan dil Türkçe, **Oyun**, **Ücretsiz**.
2. **Uygulama içeriği** bölümünü doldur (cevaplar en altta): gizlilik politikası URL'si, uygulama erişimi (giriş
   gerekmiyor), içerik derecelendirmesi, hedef kitle (**13+**, çocuklara yönelik değil), veri güvenliği, devlet
   uygulaması değil, finansal özellik yok.
   - **`free` sürümü (kapalı test):** reklamlar **Hayır**, reklam kimliği **Hayır** (reklam kütüphanesi pakette yok).
   - **`full` sürümü (ileride):** reklamlar **Evet**, reklam kimliği **Evet, reklam için**.
3. **Mağaza girişi:** metinler, `icon-512.png`, `feature-graphic-1024x500.png`, `screenshots/tr/` (Türkçe giriş) ve `screenshots/en/` + `feature-graphic-1024x500-en.png` (İngilizce çeviri girişine) — en az 2, hepsini yükle,
   kategori **Oyun → Aksiyon** (ya da Strateji), iletişim e-postası.
4. **Test → Kapalı test:** yeni kanal, `.aab`'yi yükle, test kullanıcılarının e-postalarını ekle, katılım linkini
   paylaş. 14 gün dolunca **Üretime başvur**.

## 5. Gizlilik politikası için herkese açık adres

Play, giriş gerektirmeyen bir URL ister. En kolayı: GitHub'da ayrı, herkese açık küçük bir repo (ör.
`shuriken-squad-site`) aç, `privacy-policy.html`'i `index.html` olarak koy, **Settings → Pages**'i aç. Adres:
`https://<kullanıcı-adın>.github.io/shuriken-squad-site/`. Dosyadaki `[iletişim e-posta adresin]` kısmını doldur.
Aynı siteye AdMob'un istediği `app-ads.txt` dosyası da konur (adım 6).

## 6. Reklam (AdMob) — gerçek gelir için (üretim sürümü)

Kapalı test sürümü (`free`) reklamsızdır, bu adımlar onu etkilemez. Reklamlı sürüm (`full`) gerçek kimlikleri
**GitHub sırlarından** alır: kimlikler repoya hiç yazılmaz, eksik ya da Google'ın test kimliği olursa derleme açık bir
hata mesajıyla durur (yanlışlıkla test reklamlı sürüm çıkamaz).

1. <https://admob.google.com> → **Uygulamalar → Uygulama ekle** → Android. "Uygulama bir mağazada listeleniyor mu?"
   sorusunda oyun Play'de aranınca çıkmıyorsa **Hayır** de; üretime çıkınca **Uygulama ayarları → Uygulama mağazası**'ndan
   bağlarsın. Ad: `Shuriken Squad`.
2. **Reklam birimleri → Reklam birimi ekle**, iki tane (başka ayar gerekmez, sıklığı oyun kendisi sınırlar):
   - **Ödüllü (Rewarded)** — ad `odullu`. Ödül miktarını varsayılan bırak (ödülü oyun verir).
   - **Geçiş (Interstitial)** — ad `gecis`.
3. **Gizlilik ve mesajlaşma → GDPR → Mesaj oluştur**: gizlilik politikası adresini yaz, dilleri seç (Türkçe,
   İngilizce), **Yayınla**. (AB/İngiltere oyuncularına rıza formunu oyun kendisi açar; Ayarlar → *Reklam tercihleri*
   ile sonradan değiştirilebilir.) İstersen aynı yerden **ABD eyalet düzenlemeleri** mesajını da yayınla.
4. GitHub → repo → **Settings → Secrets and variables → Actions → New repository secret**:

   | Ad | Değer (AdMob'dan) |
   |---|---|
   | `ADMOB_APP_ID_ANDROID` | Uygulama kimliği `ca-app-pub-…~…` (Uygulama ayarları) |
   | `ADMOB_REWARDED_ANDROID` | Ödüllü birimin kimliği `ca-app-pub-…/…` |
   | `ADMOB_INTERSTITIAL_ANDROID` | Geçiş biriminin kimliği `ca-app-pub-…/…` |

5. **app-ads.txt** (reklam gelirinin tamamını almak için gerekli): AdMob → **Uygulamalar → app-ads.txt** sayfasındaki
   satırı kopyala; şu biçimdedir: `google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0`.
   Dosya, Play mağaza girişindeki **web sitesi alanının alan adının köküne** konmalı. GitHub Pages'te alt klasör
   (`kullanıcı-adın.github.io/Cyber-Spore/`) olmaz; kök için GitHub'da **`<kullanıcı-adın>.github.io`** adında herkese
   açık bir repo aç, içine `app-ads.txt` ve gizlilik politikasını (`privacy-policy.html`) koy, Settings → Pages'i aç.
   Sonra Play Console → **Mağaza ayarları → Web sitesi**: `https://<kullanıcı-adın>.github.io`. AdMob dosyayı 24 saat
   içinde tarar ("Doğrulandı" yazar). Kendi alan adın varsa aynısını onun köküne yap.

Oyundaki reklam kuralları (kod hazır, `monetize.config.js`): ödüllü reklamlar hep oyuncunun seçimi (günde en fazla 25);
geçiş reklamı yalnızca boss sonrası yetenek kartını oyuncu kendi eliyle seçince, hemen ardından (kimse dokunmuyorsa hiç); **ilk 15 bölümde, kurulumdan sonraki 2 günde, oturumun ilk 3
dakikasında ve ödüllü reklamdan sonraki 5 dakikada hiç çıkmaz**, iki geçiş arası en az 5 dakika, günde en fazla 6;
bir kez bile ödeme yapan ya da Reklamsız alan oyuncu hiç görmez. Ayrıntı: [../MONETIZATION.md](../MONETIZATION.md).

## 7. Satın almalar (reklamla aynı anda ya da sonra)

RevenueCat anahtarı yoksa `full` sürüm yalnızca reklamla çıkar, mağazada satın alma düğmeleri **otomatik gizlenir**.
Satın almayı açmak için:
1. Play Console → **Ayarlar → Ödeme profili** (vergi ve banka bilgileri; onay birkaç gün sürebilir, erken başla).
2. Play Console'a satın alma kütüphanesi içeren bir sürüm yüklenmiş olmalı (ürün sayfası ancak o zaman açılır):
   `full` sürümü önce **dahili teste** yükle.
3. **Para kazanma → Ürünler → Uygulama içi ürünler → Ürün oluştur**: kimlikler, türler ve dolar fiyatları
   [../MONETIZATION.md](../MONETIZATION.md) tablosunda (`ss_gems_1` … `ss_rebirth_pack`, 17 ürün). Her üründe ana
   fiyata dolar kademesini gir (ör. 2,99 $), **"Fiyatları diğer ülkelere uygula"** de; Play her ülkenin yerel fiyatını
   kendisi ayarlar. Ürünü **Etkinleştir**. (Play Console'da tek seferlik/tüketilebilir ayrımı yoktur; bunu kod yönetir.)
4. <https://www.revenuecat.com> → ücretsiz hesap → proje → **Play Store uygulaması**: paket adı
   `com.shurikensquad.game`, Play **hizmet hesabı JSON**'unu bağla (RevenueCat'in adım adım rehberi var) →
   **Products → Import** ile ürünleri içe aktar.
5. RevenueCat → **API keys** → Google Play'in `goog_…` ile başlayan herkese açık anahtarını GitHub sırrı olarak ekle:
   **`REVENUECAT_ANDROID`**.
6. Test: Play Console → **Ayarlar → Lisans testi**'ne kendi Gmail'ini ekle; dahili test sürümünde satın almalar
   gerçek para çekmeden denenir.

## 7b. Dünya sıralaması (Google Play Games) — isteğe bağlı, yayından sonra da olur
Oyunda **Görev → Sıralama** sekmesi hazır (rütbe, rekorlar, dönemler, yolculuk). "Dünya sıralaması" kartı, aşağıdaki
kimlikler girilene kadar "Yakında" yazar; oyun bunlar olmadan da sorunsuz çalışır.
1. Play Console → uygulaman → **Büyüme → Play Games Hizmetleri → Kurulum ve yönetim → Yapılandırma**.
   "Hayır, oyunum Google API'lerini kullanmıyor" → oyunun adını yaz → **Oluştur**.
2. **Kimlik bilgileri → Android kimlik bilgisi ekle**: paket adı `com.shurikensquad.game`, imza (SHA-1) olarak **Google
   Play'in anahtarları**: Play Console → **Google Play ile korunanlar → Uygulama imzalama** (`…/keymanagement`) →
   *Tüm sertifika parmak izlerini kopyala* → SHA-1. Üç tane çıkar, **üçü için de ayrı** OAuth istemcisi ve ayrı kimlik bilgisi
   gerekir: önceki anahtar (Android 16 ve altı; oyuncuların neredeyse hepsi), yeni klasik anahtar ve kuantum uyumlu anahtar
   (Android 17 ve üstü). Aynı sayfanın altındaki **yükleme anahtarı** işe yaramaz: Play oyunu kendi anahtarıyla imzalar. Aralık
   2026'ya kadar yalnızca yükleme anahtarı kayıtlıydı ve Play'den indiren hiç kimse giriş yapamıyordu (ne sıralama ne bulut
   kaydı); hiçbir yerde hata görünmedi. İmza anahtarı yükseltilirse yenisinin parmak izi de eklenir.
3. **Skor tabloları → Skor tablosu oluştur**: ad "En iyi bölüm", biçim **Sayısal**, sıralama **Yüksek puan daha iyi**,
   simge isteğe bağlı (store/icon-512.png kullanılabilir).
4. Sayfanın üstündeki **Proje kimliği** (yalnızca rakamlar) ile skor tablosunun kimliğini (`Cgk...`) bana gönder;
   ya da kendin `game/android/app/src/main/res/values/games-ids.xml` dosyasındaki iki boş satıra yaz.
5. Play Games projesini **Yayınla** (test kullanıcıları önce de görebilir: **Test kullanıcıları** listesine e-posta ekle).
   Değişiklik oyunculara 2 saate kadar ulaşır; oyunu güncellemek gerekmez.
Kimlikler girildikten sonra: oyuncu ilk açılışta Play Games'e otomatik giriş yapar; oyun en iyi bölümü her açılışta ve her
yükseldiğinde skor tablosuna gönderir. Google'ın listesi Sıralama sayfasının sonundaki satırdan açılır; oyunun içindeki sıralama ayrıdır (7c).
**Listede kimler görünür:** yalnızca Play Games profili herkese açık olan oyuncular; yeni profiller varsayılan olarak gizlidir, gizli profil
listeye girmez ve sıra numarası almaz. Oyuncu bunu kendisi açar: Google Play → profil simgesi → Ayarlar → Genel → Google Play Games
profili → Gizlilik ve Ayarlar → *Herkese açık profil* (support.google.com/googleplay/answer/16562063).
Çalıştığını görmek: GameAnalytics → Explore → `PlayGames:SignedIn`, `PlayGames:SignIn:ok / failed`, `PlayGames:Score:ok / failed`
(1.1.4'ten sonra); Play Console → Play Oyun Hizmetleri → Skor tabloları → *Puanlar*.

## 7c. Oyunun kendi dünya sıralaması (Cloud Firestore)
Google'ın listesine yalnızca profili herkese açık oyuncular girdiği için oyunun kendi sıralaması var: Android'de herkes takma adla
listededir, hesap ya da giriş gerekmez (`../features/worldrank.js`; görünüşü `../features/ranking.js`). Proje kimliği
`../worldrank.config.js`'dedir; boşken sayfada salon görünmez ve hiçbir yere bağlanılmaz. Yalnızca yayın sürümü yazar: deneme APK'sı,
testler ve tarayıcı sıralamaya satır eklemez. Aşağıdakilerin hepsi 25 Aralık 2026'da yapıldı, kurallar gerçek sunucuda denendi.
1. console.firebase.google.com → *Add Firebase to Google Cloud project* → **Shuriken Squad**. Firebase şartlarını hesap sahibi kendisi
   kabul eder. Google Analytics kapalı kalır, plan **Spark** (ücretsiz, ödeme bilgisi istemez). Eklenen Firebase projeden tam olarak
   çıkarılamaz.
2. **Firestore Database → Create database**: Standard, kimlik `(default)` (ücretsiz sınır yalnızca projenin ilk veritabanında geçerli),
   bölge `europe-west3` (Frankfurt: Türkiye'ye en yakın, çok bölgeli `eur3`'ten ucuz; sonradan değişmez), **production mode**.
3. **Rules**: `firestore.rules` dosyasının içeriği → Publish. Herkes okur; bir satırı yalnızca onun gizli anahtarını bilen telefon yazar.
4. **Indexes → Composite**: koleksiyon `board`, `s` azalan, `t` artan, kapsam *Collection*.
5. `worldrank.config.js` → `project: 'shuriken-squad'`. Öykünücü testi (*worldrank* adımı) listeyi telefonun içinden okur.
- **Ne saklanır:** `board/<kimlik>`: en iyi bölüm, takma adın üç sayısı, kostüm, o bölüme varış zamanı. `keys/<kimlik>`: telefonun
  ürettiği rastgele anahtar (kimse okuyamaz). Ad, e-posta, cihaz kimliği yoktur. Oyuncu *Takma adın → Sıralamada görün*'ü kapatınca ikisi de
  silinir.
- **Ücretsiz sınır:** günde 50.000 okuma, 20.000 yazma, 20.000 silme; Pasifik saatiyle gece yarısı yenilenir. Sayfayı bir açış en çok
  14 okumadır. Projede faturalandırma kapalı olduğu sürece ücret çıkmaz: sınır dolarsa liste yenilenene kadar yüklenmez. Projeye
  faturalandırma hesabı bağlanırsa plan kendiliğinden ücretli *Blaze*'e geçer.
- **Oyuncuya haber:** satırı ilk eklendiğinde bir kart takma adını, adını değiştirebileceğini ve listeden çıkabileceğini söyler.
- **Uydurma bir puan** görünürse: Firestore Database → Data → `board` → o satırı sil. Kural 999'dan büyük bölümü zaten almaz.

## 8. Reklamlı sürüme (`full`) geçiş sırası — üretim onayından sonra

Sıra önemli: Play, reklam kimliği izni (`AD_ID`) içeren bir paketi, beyanlar güncellenmeden kabul etmez.
- [ ] Adım 6'daki 3 AdMob sırrı (ve istersen adım 7'deki `REVENUECAT_ANDROID`) GitHub'da.
- [ ] app-ads.txt yayında, Play'de web sitesi alanı dolu.
- [ ] Play Console → **Uygulama içeriği**: Reklamlar **Evet**; Reklam kimliği **Evet** (amaç: Reklam veya pazarlama,
      Analiz); Veri güvenliği formu **`full` cevaplarıyla** (aşağıda); İçerik derecelendirmesi anketinde dijital satın
      alma **Evet** (satın alma açılacaksa).
- [ ] Mağaza açıklamasındaki "Reklam yok" satırı değişti (aşağıda `full` sürümü için hazır metin var).
- [ ] Bana "full'a geç" de: `release.json` → `"monetization": "full"` yapıp derlerim. Derleme sırlar eksikse kendisi durur.
- [ ] `.aab`'yi önce dahili teste, sorun yoksa üretime yükle; üretimde **kademeli dağıtım** (%20 → %50 → %100).
- [ ] İlk gün: AdMob'da gösterim geliyor mu, Android vitals'ta kilitlenme var mı, GameAnalytics'te `Interstitial` ve
      `Ads:*` olayları akıyor mu kontrol et.

Sonraki güncellemeler: kodu değiştir → Actions'ta workflow'u çalıştır (sürüm adı `1.0.1` gibi) → `.aab`'yi
Play Console'da yeni sürüme yükle. İstersen `PLAY_SERVICE_ACCOUNT_JSON` sırrını ekleyip workflow'da
`upload_track: internal` seçerek yüklemeyi de otomatik yapabilirsin.

---

## Mağaza metinleri

**Uygulama adı (en fazla 30):** Shuriken Squad: Ninja Takımı

**Kısa açıklama (en fazla 80):** Ninja takımını kur, dev sürüleri biç, bossları devir! Idle aksiyon RPG.

**Tam açıklama (Türkçe)** — 24 Aralık 2026'da mağazaya girilen metin (1.1.0); arama için anahtar
kelimeler (idle, ninja, aksiyon RPG, boss, piksel) doğal cümlelerin içinde:

```
Shuriken Squad, ninja takımının canavar sürülerine kendi kendine shuriken, kunai, ok ve büyü fırlattığı bir idle aksiyon RPG oyunu. Sen takımını güçlendir, silahlarını evrimleştir, dev bossları devir!

⚔️ OTOMATİK SAVAŞ — Takım kendi savaşır; istediğin an parmağınla yönlendir.
🌀 DEV SÜRÜLER — Her bölümde düşman sayısı aşama aşama artar; kalabalığı biç, kombo yap, altın topla.
🏮 ON DİYAR, BİR HİKÂYE — Kırılan Şafak Feneri'nin on parçasını topla; her diyarın manzarası, canavarları ve müziği ayrı.
👹 20 BOSS — Zıplama, ışın, hücum, yağmur: her bossun kendi saldırısı ve kendi yadigârı var.
🗡️ 21 SİLAH VE EVRİM — Shuriken'den Ejder ve Boşluk silahlarına; her silah evrimleşir, uyanır, kendi izini bırakır.
💪 GÜCÜNE GÖRE ZORLUK — Bölümler oyuncunun gücüne uyum sağlar: güçlendikçe düşmanlar da güçlenir, daha çok altın verir.
🃏 YETENEK KARTLARI — Her boss sonrası 3 karttan birini seç: delen, seken, donduran, yakan atışlar.
🌳 DOĞUŞ VE RUH AĞACI — Yeniden doğ, ruh topla, kalıcı güçler aç.
🏯 KULE VE ARENA — Her katta yeni kural, arenada hayatta kalma rekoru.
🧑‍🤝‍🧑 8 NİNJA, 3'Ü SAHADA — Her ninjanın kendi yeteneği var; tılsımlar, yoldaşlar, kostümler.
🎁 GÜNLÜK ÖDÜLLER — 7 günlük giriş takvimi, günlük görevler, hafta sonu festivali.
💤 ÇEVRİMDIŞI KAZANÇ — Sen yokken de takımın altın toplar, maden elmas çıkarır.

Piksel sanat, tek elle dikey oyun, internetsiz oynanır. Rastgele ücretli sandık yok. Ödüllü reklamlar isteğe bağlıdır; oyunun ilerisinde savaşların arasında ara sıra kısa bir reklam çıkabilir. Reklamsız paketi hepsini kaldırır.
```

**English — short (max 80):** Build your ninja squad, mow down hordes, topple giant bosses! Idle action RPG.

**English — full description:**

```
Shuriken Squad is an idle action RPG where your ninja squad throws shuriken, kunai, arrows and spells at monster hordes all by itself. Power up your squad, evolve your weapons and take down giant bosses!

⚔️ AUTO BATTLE — The squad fights on its own; steer it with your finger any time.
🌀 HUGE HORDES — Enemy counts grow step by step in every stage; mow down crowds, chain combos, earn gold.
🏮 TEN LANDS, ONE STORY — Gather the ten pieces of the broken Dawn Lantern; every land has its own scenery, monsters and music.
👹 20 BOSSES — Leaps, beams, charges, rain: every boss has its own attacks and its own relic.
🗡️ 21 WEAPONS AND EVOLUTIONS — From shuriken to dragon and void weapons; every weapon evolves, awakens and leaves its own trail.
💪 DIFFICULTY THAT FOLLOWS YOUR POWER — Stages adapt as you grow: tougher enemies, bigger gold.
🃏 SKILL CARDS — After every boss pick 1 of 3: piercing, bouncing, freezing, burning throws.
🌳 REBIRTH AND SOUL TREE — Be reborn, collect souls, unlock permanent powers.
🏯 TOWER AND ARENA — A new rule on every floor, and a survival record to beat.
🧑‍🤝‍🧑 8 NINJAS, 3 ON THE FIELD — Every ninja has a skill of its own; charms, companions and outfits.
🎁 DAILY REWARDS — A 7-day login calendar, daily missions and a weekend festival.
💤 OFFLINE EARNINGS — Your squad keeps collecting gold and the mine keeps digging gems while you are away.

Pixel art, one-handed portrait play, works offline. No paid random loot boxes. Reward ads are optional; later in the game a short ad may now and then appear between fights. The No Ads pack removes them all.
```

Not: Kapalı test sürümü (`monetization: free`) reklamsız ve satın almasızdır; o sürüm için "Reklam içeriyor: Hayır".

**Etiketler / kategori:** Oyun → Aksiyon (alternatif: Rol yapma). Etiketler: Idle, Aksiyon, Piksel, Tek oyunculu.

---

## Veri güvenliği (Data safety) formu

### `free` sürümü (şimdiki kapalı test ve ilk yayın)
- **Veri topluyor veya paylaşıyor mu?** Evet (GameAnalytics kullanım verisi; Play Games sıralaması).
- **Aktarım sırasında şifreleniyor mu?** Evet.
- **Kullanıcı veri silinmesini isteyebilir mi?** Evet: cihazdaki veri Ayarlar → Sıfırla ile silinir; gönderilmiş
  kullanım verisi için gizlilik politikasındaki e-posta adresine yazılır.
- Toplanan veri türleri:
  - *Uygulama etkinliği → Uygulama etkileşimleri* — **GameAnalytics**, toplanır, **paylaşılmaz**, amaç **Analiz**.
    "Toplama zorunlu mu?" → **Zorunlu** işaretle (varsayılan açık; Ayarlar'dan kapatılabilse de güvenli cevap bu).
  - *Cihaz veya diğer kimlikler* (rastgele kurulum kimliği) — GameAnalytics, aynı cevaplar.
  - *Uygulama etkinliği → Diğer kullanıcı tarafından oluşturulan içerik / Oyun içi skor*: Play Games'e giriş
    yapılırsa en iyi bölüm skor tablosuna gider — bunu Google Play Games hizmeti işler; *Uygulama etkinliği →
    Diğer işlemler* altında **Uygulama işlevselliği**, **isteğe bağlı** olarak beyan et.
- Reklam kimliği, konum, kişiler, fotoğraf, mesaj, e-posta, ad, finansal bilgi **toplanmaz**.
- Uygulama içeriği → **Reklamlar: Hayır**, **Reklam kimliği: Hayır**.

### `full` sürümü (reklam + satın alma)
`free` cevaplarının hepsi geçerli; üstüne şunlar eklenir (Google'ın AdMob veri beyanı rehberiyle uyumlu):

| Veri türü | Kim | Toplanır | Paylaşılır | Amaç | Zorunlu mu |
|---|---|---|---|---|---|
| Konum → **Yaklaşık konum** (IP adresinden) | AdMob | Evet | Evet | Reklam veya pazarlama, Analiz, Dolandırıcılığı önleme/güvenlik | Zorunlu |
| Uygulama etkinliği → **Uygulama etkileşimleri** (reklam gösterim/dokunma) | AdMob | Evet | Evet | Reklam veya pazarlama, Analiz, Dolandırıcılığı önleme | Zorunlu |
| Uygulama bilgileri ve performans → **Kilitlenme günlükleri**, **Tanılama** | AdMob | Evet | Hayır | Analiz, Dolandırıcılığı önleme | Zorunlu |
| **Cihaz veya diğer kimlikler** (reklam kimliği, uygulama grubu kimliği) | AdMob | Evet | Evet | Reklam veya pazarlama, Analiz, Dolandırıcılığı önleme | Zorunlu |
| Finansal bilgi → **Satın alma geçmişi** | Google Play / RevenueCat | Evet | Hayır | Uygulama işlevselliği | Zorunlu |

**1.1.5 ile gelen sıralama (7c) için eklenecekler.** Hepsi toplanır, paylaşılmaz (Google Cloud hizmet sağlayıcıdır), amaç
**Uygulama işlevselliği**, **isteğe bağlı** (oyuncu listeden çıkabilir), geçici işlenmez:

| Veri türü | Neden |
|---|---|
| Kişisel bilgiler → **Ad** | Google'ın tanımı takma adı da sayar; hazır sözcüklerden oluşur, gerçek ad değildir |
| Uygulama etkinliği → **Diğer işlemler** | en iyi bölüm, kostüm |
| **Cihaz veya diğer kimlikler** | telefonun ürettiği rastgele satır numarası; bu türe *Uygulama işlevselliği* amacı eklenir (reklam yüzünden **zorunlu** kalır) |

**Silme sorusu:** "Kullanıcılar verilerinin silinmesini isteyebilir mi?" → **Evet**. Form bu cevap için bir bağlantı ister: gizlilik
sayfasının `#delete-data` bölümü (Türkçesi `#veri-silme`). Bölüm oyunun adını, adımları, silinen ve kalan verileri yazmalı.

- Kişiselleştirilmiş reklam AB/İngiltere'de yalnızca GDPR rızasıyla (oyun rıza formunu açar, Ayarlar → Reklam tercihleri).
- **Uygulama içeriği → Reklamlar: Evet**, **Reklam kimliği: Evet** (Reklam veya pazarlama, Analiz).
- Gizlilik politikası reklam, satın alma ve sıralama bölümlerini içeriyor (25 Aralık 2026). Yayındaki dosya `docs/privacy-policy.html`:
  depoya gönderilince birkaç saniyede yayına girer; `store/privacy-policy.html` aynı metnin kopyası.

## İçerik derecelendirmesi (IARC anketi) — önerilen cevaplar

Şiddet: **çizgi film/fantastik şiddet, kan yok** (canavarlar piksel efektle kaybolur). Cinsellik, küfür,
uyuşturucu, kumar: **yok** (ücretli rastgele sandık yok). Kullanıcılar arası iletişim: **yok** (sıralamada yalnızca
hazır sözcüklerden takma ad görünür, mesajlaşma yok). Dijital satın alma: `free` sürümde **hayır**, `full` sürümde (RevenueCat anahtarı girildiyse) **evet** — mağazada "Uygulama içi satın alma" etiketi görünür; reklamlar ayrıca "Reklam içerir" etiketi getirir.
Beklenen sonuç: PEGI 7 / ESRB Everyone 10+ civarı.

## Hedef kitle

**13 ve üzeri** seç (13–15, 16–17, 18+). "Uygulama çocuklara hitap ediyor mu?" sorusuna: piksel çizgi film tarzı ama hedef kitle genç ve yetişkin idle oyuncular; mağaza metni ve görseller çocuklara yönelik dil kullanmıyor; analitik 13 yaş altını hedeflemiyor. 13 altını seçersen Aileler politikası devreye girer:
`monetize.config.js` → `admob.childDirected: true` yapılmalı ve kişiselleştirilmiş reklam kapanır.

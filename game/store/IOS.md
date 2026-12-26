# Shuriken Squad — iOS (App Store) rehberi

Mac gerekmez. Oyun GitHub'ın bulut Mac'inde derlenir ve doğrudan TestFlight'a yüklenir
(`.github/workflows/ios-release.yml`). Senin yapman gerekenler:

## 1. Apple Developer hesabı (yılda 99 $)
1. https://developer.apple.com/programs/enroll → Apple ID ile giriş → **Individual** (bireysel) seç.
2. Kimlik doğrulaması ve ödeme (genelde 1-2 gün sürer).
3. Onay gelince developer.apple.com → **Account → Membership details** → **Team ID** (10 karakter): not al.

## 2. App Store Connect'te uygulama kaydı
1. https://appstoreconnect.apple.com → **Apps → + → New App**.
2. Platform **iOS**, ad **Shuriken Squad** (alınmışsa "Shuriken Squad: Idle Ninja"), dil **Türkçe** ya da **English**.
3. **Bundle ID**: listede yoksa önce developer.apple.com → Certificates, IDs & Profiles → Identifiers → + →
   App IDs → App → açıklama "Shuriken Squad", Bundle ID **Explicit** `com.shurikensquad.game` → kaydet. Sonra
   App Store Connect'e dönüp seç.
4. SKU: `shurikensquad`.

## 3. API anahtarı (derlemenin senin adına imzalaması için)
1. App Store Connect → **Users and Access → Integrations → App Store Connect API → Team Keys → +**.
2. Ad: `GitHub`, rol: **App Manager** → oluştur → **Download** (`AuthKey_XXXX.p8`, sadece bir kez indirilebilir).
3. Sayfadaki **Issuer ID** ve anahtarın **Key ID** değerlerini not al.

## 4. GitHub'a 4 secret ekle
github.com/hamzasmsk/Cyber-Spore → **Settings → Secrets and variables → Actions → New repository secret**:

| Ad | Değer |
|---|---|
| `APPLE_TEAM_ID` | Team ID |
| `APPSTORE_KEY_ID` | Key ID |
| `APPSTORE_ISSUER_ID` | Issuer ID |
| `APPSTORE_KEY_P8` | `.p8` dosyasını Not Defteri ile aç, **tüm metni** yapıştır (BEGIN/END satırları dahil) |

Bundan sonra her yeni sürümde (game/release.json değişince) Android ile birlikte iOS da derlenir ve
TestFlight'a yüklenir. Secret'lar yokken iOS adımı sadece "atlandı" notu yazar.

## 5. TestFlight ve yayın
1. Yükleme bittikten 10-30 dk sonra App Store Connect → **TestFlight**'ta derleme görünür.
2. **Internal Testing**: kendini ekle, iPhone'a **TestFlight** uygulamasını kur, oyunu indir.
   (Google Play'deki gibi 12 kişi / 14 gün şartı yok.)
3. Yayın için App Store sekmesi: açıklama (PLAY_STORE.md'deki metinler kullanılabilir), anahtar kelimeler,
   ekran görüntüleri (6.9" iPhone: 1320x2868 veya 1290x2796; `node tools/store_shots.js` ile üretebiliriz),
   gizlilik politikası linki, yaş derecelendirmesi, **App Privacy** (reklamsız sürümde de "Data Not Collected" seçilmez, çünkü
   GameAnalytics anonim kullanım verisi → "Usage Data / Diagnostics, not linked to identity").
4. **Add for Review → Submit**. Apple incelemesi genelde 1-2 gün.

## Notlar
- Reklamsız ("free") sürümde reklam/satın alma SDK'sı uygulamaya hiç eklenmez.
- Google Play Games sıralaması iOS'ta yok (sıralama kartı orada görünmez); ileride Game Center eklenebilir.
- Ekran oyun açıkken kararmaz; iPhone'da dikey, iPad'de her yönde (oyun ortada dikey sütun olarak durur).

# Shuriken Squad — Denge Rehberi

Oyunun zorluğu ve ekonomisi birkaç ana sayıya bağlı. Bu sayılar **yeni sürüm çıkarmadan**, GameAnalytics
panelinden değiştirilebilir (Remote Configs). Oyuncu oyunu bir sonraki açışında yeni değerlerle oynar.

## 1. Sayıyı uzaktan değiştirmek (Remote Configs)
1. gameanalytics.com → oyunu seç → sol menü **Remote Configs** (bazen **Configure → Remote Configs**).
2. **Create config** → **Key**: aşağıdaki tablodan bir anahtar, örneğin `tune_earlyHp`.
3. **Value**: sayı, örneğin `2.2`. Ondalık ayırıcı nokta olmalı (`2.2`, virgül değil).
4. **Save / Publish**. Değer birkaç dakika içinde oyunculara gider.
5. Eski değere dönmek için config'i sil. Oyun kendi varsayılanına döner.

Güvenlik: Oyun her değeri bir güvenli aralıkta tutar; aralık dışındaki bir değer en yakın sınıra çekilir. Yanlış
yazılan anahtar veya sayı olmayan değer görmezden gelinir. Tek seferde **tek bir** sayıyı değiştir, bir hafta ölç.

## 2. Ayarlanabilir sayılar

| Anahtar | Varsayılan | Aralık | Ne yapar |
|---|---|---|---|
| `tune_hpGrowth` | 1.3 | 1.2–1.4 | Her aşamada düşman canı çarpanı (bölüm = 5 aşama). Uzun vadeli zorluk. **Çok hassas**: 0.01 bile büyük fark. |
| `tune_goldGrowth` | 1.28 | 1.2–1.4 | Her aşamada altın çarpanı. hpGrowth'tan küçük olmalı yoksa oyun hiç zorlaşmaz. |
| `tune_earlyHp` | 2.2 | 1–4 | İlk bölümlerde her bölüme eklenen düşman canı çarpanı. Erken oyun zorluğu. |
| `tune_earlyGold` | 1.605 | 1–3 | İlk bölümlerde ek altın çarpanı. earlyHp'den küçük olmalı. |
| `tune_earlyCap` | 8 | 0–15 | Erken zorluk kaç bölüm sürer. |
| `tune_bossMul` | 22 | 8–60 | Boss canı = son aşamadaki bir düşmanın bu katı. |
| `tune_bossTime` | 30 | 15–60 | Boss için süre (saniye). Boss kaybetme oranını doğrudan etkiler. |
| `tune_waveBase` | 10 | 4–30 | 1. bölümde dalgadaki düşman sayısı. |
| `tune_waveGrow` | 0.9 | 0–3 | Her bölümde dalgaya eklenen düşman. |
| `tune_waveMax` | 14 | 0–40 | Eklenen düşman üst sınırı. |
| `tune_hordeChance` | 0.25 | 0–0.6 | Dalgaların ne kadarı "SÜRÜ!" (0.25 = 4'te 1). |
| `tune_lungeDmg` | 0.1 | 0–0.3 | Saldıran düşmanın vuruşu (takım canının oranı). Nakavt sıklığı. |
| `tune_regen` | 0.025 | 0.005–0.08 | Savaş dışında (4 sn sonra) saniyede geri gelen can oranı. Düşükse dalgalar birikir. |
| `tune_eliteMax` | 0.2 | 0.05–0.4 | Elit düşman şansı bölümle artar (%10 → bu değer, 30. bölümde). |
| `tune_guardMul` | 1.5 | 1–3 | Bölge Muhafızı (her bölgenin 5. bossu) can çarpanı. Muhafız 1,5 kat elmas ve altın verir. |
| `tune_guardTime` | 5 | 0–15 | Bölge Muhafızına eklenen saniye. |
| `tune_ddaOn` | 1 | 0–1 | Uyarlanabilir zorluk açık (1) / kapalı (0). |
| `tune_ddaMax` | 5 | 1–8 | Uyarlanabilir zorluğun üst sınırı: çok güçlü oyuncuda boss en fazla bu kat. |
| `tune_ddaMin` | 0.9 | 0.5–1 | Alt sınır: zorlanan oyuncuya en fazla bu kadar yardım (duvar duvar kalsın). |
| `tune_ddaGain` | 1.3 | 0–3 | Ne kadar hızlı uyum sağlar (0 = hiç). |
| `tune_offEff` | 0.5 | 0.1–1 | Çevrimdışı kazanç = aktif kazancın bu oranı. |
| `tune_teamShare` | 0.6 | 0.3–1 | Yardımcı ninjaların hasarı, kaptanın oranı olarak. Takımın gücünü doğrudan belirler. |
| `tune_teamCost` | 1000 | 100–20000 | Ninja fiyatı = açıldığı bölümde bu kadar düşmandan gelen altın. |

## 2b. Uyarlanabilir zorluk (oyuncunun gidişatına göre)

Taban eğri (yukarıdaki sayılar) duvarların yerini belirler. Bunun üstünde, oyuncunun **ulaştığı en ileri bölümde**
(ve bir öncekinde) görünmez bir katsayı `k` çalışır:

- Her boss'tan sonra `k`, o bölümün bölgedeki yerine göre hedeflenen **kalan süreye** doğru kayar: bölgenin 1. bölümü
  %50, 2. %44, 3. %38, 4. %32, 5. (Muhafız) %22 süre kalacak şekilde. Boss çok kolay düştüyse `k` hızla artar,
  kıl payı kazanıldıysa azalır, kaybedildiyse sert düşer (yüksekken %45, normalde %25). Böylece güçlü oyuncu ezip
  geçmez, zorlanan oyuncu duvarda sonsuz denemeye takılmaz; taban duvarlar yerinde kalır.
- `k` boss canını tam, dalga düşmanlarının canını karekökü kadar, düşman vuruşlarını üçte biri kadar (en fazla +%60) büyütür.
- Doğuş sonrası tekrar oynanan bölümlere ve yeni oyuncunun ilk 2 bölümüne **dokunmaz**; Doğuş `k`'yı en az 1'e alır.
  Doğuş sonrası çok güçlüyken geçilen eski bölümler yarı öldürmeyle biter (zorluğa daha çabuk dönülür).
- Kule ve Arena kendi zorluklarıyla çalışır, `k`'dan etkilenmez.
- Test Paneli → İlerleme → "Zorluk katsayısı?" anlık değeri gösterir, "Zorluğu sıfırla" x1'e döndürür.

Ölçüm (tools/difficulty-audit.js, iyi aktif oyuncu, 60 dk): önce boss'ların çoğu 30 sn'lik sürenin %85–99'u
artarken 2–3 sn'de düşüyordu, takım canı hiç %80'in altına inmiyordu, duvar aniden geliyordu; sonra 7. bölümden
itibaren boss'lar ortalama %25–40 süre kalarak kazanılıyor, takım canı %26–75'e iniyor, duvar kademeli geliyor,
ilk Doğuş 13. dakikadan ~20. dakikaya kaydı.

## 3. Neye bakacağız (GameAnalytics)

| Soru | Nerede | Hedef |
|---|---|---|
| Oyuncular geri geliyor mu? | Overview → Retention | 1. gün %35+, 7. gün %12+ |
| Nerede bırakıyorlar? | Progression → `stage` funnel | Ani düşüş olan bölüm = sorunlu boss |
| Hangi boss çok zor? | Progression → Fail / Start oranı | Normal %10–20, duvar %40–60 |
| Boss süresi yetiyor mu? | Design → `Boss:Time:<bölüm>` | Ortalama 15–24 sn (30 sn'lik sürede) |
| Uyarlanabilir zorluk | Design → `Dda:K:<bölüm bandı>` (her boss sonrası katsayı) | Çoğu oyuncuda 1–3; hep 5'teyse taban eğri çok kolay (`tune_bossMul` ↑), hep 0.75'teyse çok zor |
| Bölüm ne kadar sürüyor? | Design → `Stage:Time:<bölüm>` (dakika) | İlk 5 bölüm 1–3 dk, sonra kademeli artış |
| İlk Doğuş ne zaman? | Design → `Rebirth:Done` | 30–45. dakika |
| Nakavt çok mu? | Design → `Squad:KO` | Oyuncu başına günde birkaç; her bölümde değil |
| Yükseltme dengesi | Design → `Upgrade:power/speed/money` | Üçü de kullanılıyor olmalı; biri hiç alınmıyorsa zayıf |
| Kart dengesi | Design → `Perk:<id>` ÷ `Perk:Offer:<id>` | Seçilme oranı %15–50; %70+ fazla güçlü, %5- işe yaramıyor |
| Silahlar | Design → `Weapon:Unlock:<n>` | 2. silah ilk 10 dk içinde |
| Yeni oyuncular nerede bırakıyor? | Design → `FTUE:01_start` … `FTUE:12_stage20` (değer = oynanan dakika) | Adımlar arası en büyük düşüş = düzeltilecek yer |
| Oyun hata veriyor mu? | Quality → Errors (mesaj, dosya:satır, sürüm) | Boş olmalı; bir hata varsa bana mesajı gönder |

## 4. Belirtiye göre ne değiştirilir

| Belirti | İlk denenecek |
|---|---|
| İlk 5 dakikada bırakıyorlar | `tune_earlyHp` ↓ (2.2 → 2.0) |
| İlk bölümler hâlâ çok kolay | `tune_earlyHp` ↑ (2.2 → 2.5) |
| Belli bir bölümde herkes takılıyor | `tune_bossTime` ↑ (30 → 35) |
| Herkes Muhafızda takılıyor | `tune_guardMul` ↓ (1.5 → 1.3) |
| Güçlü oyuncular hâlâ sıkılıyor | `tune_ddaMax` ↑ (5 → 6) veya `tune_ddaGain` ↑ |
| Zorluk dalgalanıyor (bir kolay bir zor) | `tune_ddaGain` ↓ (1.3 → 1.0) |
| Uzun vadede çok yavaş / sıkıcı | `tune_hpGrowth` ↓ (1.3 → 1.29) |
| Uzun vadede çok hızlı, duvar yok | `tune_hpGrowth` ↑ (1.3 → 1.31) |
| Sürü hissi yok | `tune_waveGrow` ↑ veya `tune_hordeChance` ↑ |
| Çok sık nakavt | `tune_lungeDmg` ↓ (0.08 → 0.06) |
| Takım çok güçlü / zayıf hissettiriyor | `tune_teamShare` (0.6 → 0.5 / 0.7) |
| Oyuncular geri gelmiyor | `tune_offEff` ↑ (0.5 → 0.6): dönüşte daha çok ödül |

Kartların, silahların ve maliyetlerin değişmesi yeni sürüm gerektirir (koddaki tablolar). Bir değişiklik yapmadan
önce `node tools/economy-sim.js '{"ex":2.1}'` ile 10 saatlik ilerlemeyi simüle edebiliriz.

## 5. Yan etki kontrolü (her denge değişikliğinden sonra)
`node tools/difficulty-audit.js . 60 8 out.json good` (ve `casual`) gerçek oyunu sıfır kayıttan 60 oyun dakikası
oynatıp her bölüm için süreyi, boss deneme/kayıp sayısını, kazanırken kalan süreyi, nakavtı ve en düşük takım canını yazar.

`node tools/rates-audit.js . 150` oyunu gerçekçi bir botla oynatıp saatlik oranları yazar: düşman, boss, hazine
canavarı, fener, elmas, kumbara, Ninja Yolu XP'si, parşömen. Değişiklikten önce ve sonra çalıştırılır; öldürme
sayısına ya da dalgalara bağlı bir sistem birden 5 kat hızlanıyor ya da duruyorsa düzeltilir.
Ölçülen referans (ilk 12 dakika, aktif oyuncu): ~8000 düşman/saat, hazine ~10–20/saat, kumbara ~30 elmas/saat,
Ninja Yolu ~1000 XP/saat (günlük sınırlı), fener ~400–550/saat.

## 6. Döngü
Haftada bir: verilere bak → en büyük sorunu seç → **tek** sayıyı değiştir → bir hafta ölç → tekrar.
Anlamlı sonuç için en az 15–20 aktif oyuncu ve birkaç gün veri gerekir.

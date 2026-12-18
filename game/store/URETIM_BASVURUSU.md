# Üretim erişimi başvurusu: hazır cevaplar

14 gün dolunca: Play Console → Ana sayfa → **Üretim erişimi için başvur**.

Cevapları **İngilizce** gir: inceleme İngilizce yapılıyor. Her cevabın altında Türkçe anlamı var.
`[köşeli parantez]` içindeki yerleri kendi rakamlarınla doldur:
- Testçi sayısı: Play Console → Test → Kapalı test → Testçiler.
- Günlük aktif kullanıcı ve ortalama oturum: GameAnalytics → Overview.
- Kilitlenme oranı: Play Console → Android vitals.

Uydurma rakam yazma. Google beyanı testçi verisiyle karşılaştırıyor.

---

## 1. Kapalı test hakkında

**How did you recruit users for your closed test?**
> I invited friends and family directly and recruited the rest through the Testers Community platform, where
> developers test each other's apps. In total [15] testers joined the closed test track.

*TR: Arkadaş ve aileyi doğrudan davet ettim, kalanı Testers Community üzerinden buldum; toplam [15] testçi.*

**How easy was it for you to recruit testers?**
> Moderately easy. Friends and family joined quickly. Reaching the required number for 14 continuous days took
> a community platform, and I kept a few extra testers in case someone dropped out.

*TR: Orta. Yakın çevre hızlı katıldı; 14 gün kesintisiz sayıyı tutturmak için topluluk platformu ve yedek testçi gerekti.*

**Describe the engagement you received from testers during your closed test.**
> Testers played on most days of the test. The game has a daily login calendar, daily missions and offline
> progress, so short daily sessions are its natural rhythm. Analytics (GameAnalytics) showed [X] daily active
> users on average, an average session of about [Y] minutes, and players reaching up to stage [Z]. Testers
> used the main loop (upgrades and boss fights) as well as the side modes: Tower, Arena, missions and the
> Soul Tree after Rebirth.

*TR: Testçiler çoğu gün oynadı. Günlük ortalama [X] aktif kullanıcı, ortalama [Y] dakikalık oturum, en ileri stage [Z]. Ana döngü ve yan modlar (Kule, Arena, görevler, Ruh Ağacı) kullanıldı.*

**Summarize the feedback you received and how you collected it.**
> Feedback came through direct messages from testers, my own daily play on several phones, and analytics
> (session data, a first-session funnel, and automatic error reports). The main points were:
> - Too many overlapping sounds during heavy combat.
> - The music stopped during boss fights on some Android phones.
> - Notifications covered too much of the screen.
> - The boss entrance was too busy.
> - It was unclear when a boss could be beaten.
> - New players did not know what each menu did.
> - The Testers Community report (8 Dec): no crashes or critical bugs on any device; suggested a "Rate the
>   game" option, a confirmation before the Back button leaves the game, and a store description with clearer
>   keywords.

*TR: Geri bildirim; mesajlar, kendi cihaz testlerim ve analitik (oturum, ilk oturum hunisi, hata raporları) ile toplandı. Başlıca konular: ses karmaşası, bazı telefonlarda boss müziğinin durması, bildirimlerin fazla kapatması, kalabalık boss girişi, bossun ne zaman yenilebileceğinin belirsizliği, menülerin anlaşılmaması.*

## 2. Uygulama hakkında

**Who is the intended audience of your app?**
> Casual mobile players aged 13 and up who like idle and incremental games with short sessions: one-handed,
> portrait, playable in a few minutes a day, with progress continuing offline.

*TR: Kısa oturum seven, idle/artımlı oyun oynayan 13+ yaş gündelik oyuncular; tek el, dikey ekran, çevrimdışı ilerleme.*

**Describe how your app provides value to users.**
> Shuriken Squad is a pixel-art idle action game. Players lead a growing ninja squad through five worlds, upgrade
> power, speed and gold, and defeat bosses. Rebirth, a Soul Tree, Tower floors, a survival Arena, weekly bosses,
> a collection and achievements give long-term goals. It works fully offline, needs no account, and the closed
> test build has no ads and no purchases.

*TR: Piksel sanat idle aksiyon oyunu: ninja takımı, beş dünya, yükseltmeler, bosslar; Doğuş, Ruh Ağacı, Kule, Arena, haftalık boss, koleksiyon ve başarımlarla uzun vadeli hedef. Çevrimdışı çalışır, hesap gerektirmez.*

**How many installs do you expect your app to have in its first year?**
> Pick the lowest realistic range (for example "0–10K"). For a first game without an ad budget, a low estimate
> is honest and does not affect approval.

*TR: En düşük gerçekçi aralığı seç (ör. 0–10B). Reklam bütçesi olmayan ilk oyun için düşük tahmin dürüsttür ve onayı etkilemez.*

## 3. Üretime hazırlık

**What changes did you make to your app based on what you learned during your closed test?**
> I published [several] updates during the test (up to version 1.0.51):
> - Rebuilt the audio mix. Only the squad leader's throws make a sound, each sound type has a voice limit,
>   there is a soft limiter, and a selectable hit sound. This fixed the clutter and the popping.
> - Fixed music stopping during bosses on Android: a media playback setting and a retry. Added a dedicated
>   boss track, and audio now resumes after the app returns from the background.
> - Made notifications translucent and fewer, and made the boss entrance simpler.
> - Added a "boss readiness" tag (Easy / Hard / Very hard) based on the squad's measured damage.
> - Added tips after a boss loss.
> - Added a "How to play" guide and bulk upgrade buying (x1 / x10 / MAX).
> - Showed only the next menu to unlock instead of many locked ones.
> - Rebuilt the throw and hit effects, limited multi-shots so weapons feel distinct, and tuned difficulty: bosses
>   now adapt to how easily the player wins, and each region ends with a stronger guardian boss.
> - Optimized rendering and memory for a steady frame rate on low-end phones, and fixed layouts on small screens.
> - Fixed every error found by automatic error reports and by automated stress tests.
> - From the Testers Community report (version 1.0.51): a "Rate the game" button in Settings, a confirmation
>   before the Back button leaves the game, and a rewritten store description.

*TR: Test boyunca [birkaç] güncelleme (1.0.51'e kadar):*
- *Ses miksi yeniden yapıldı: sadece liderin atış sesi, ses sınırları, yumuşak limitör, seçilebilir vuruş sesi.*
- *Android'de boss müziğinin durması düzeltildi; boss müziği eklendi; arka plandan dönünce ses devam ediyor.*
- *Bildirimler saydam ve daha az; boss girişi sadeleşti.*
- *"Boss hazır mı" etiketi ve yenilgi sonrası ipuçları eklendi.*
- *"Nasıl oynanır" rehberi ve toplu alım eklendi.*
- *Kilitli menü kalabalığı kaldırıldı.*
- *Atış ve isabet efektleri yenilendi, çoklu atış sınırlandı, zorluk ayarlandı: bosslar oyuncunun ne kadar rahat kazandığına göre uyum sağlıyor, her bölge güçlü bir muhafız bossla bitiyor.*
- *Düşük donanımlı telefonlarda akıcılık için çizim ve bellek optimize edildi, küçük ekran düzenleri düzeltildi.*
- *Hata raporları ve otomatik testlerde bulunan tüm hatalar giderildi.*
- *Testers Community raporundan (1.0.51): Ayarlar'da "Oyunu değerlendir", geri tuşunda çıkış onayı, yenilenen mağaza açıklaması.*

**How did you decide that your app is ready for production?**
> - Testers kept returning over the 14 days.
> - Android vitals shows [no / a low rate of] crashes and ANRs.
> - The automatic error reports are clean on the latest version.
> - An automated test suite (30 scenarios, including long random-input stress runs) passes.
> - The issues testers raised are fixed, and late-game content (Rebirth, Tower, Arena, high stages) was checked.
>   It runs at a stable 60 FPS.

*TR: 14 gün boyunca geri dönen testçiler, Android vitals'ta [hiç / düşük] kilitlenme, temiz hata raporları, geçen 30 senaryoluk otomatik test, düzeltilen geri bildirimler ve kontrol edilen ileri oyun (60 FPS).*

---

### Göndermeden önce
- [ ] Son sürüm (1.0.37 veya sonrası) kapalı testte yayında.
- [ ] Testçi sayısı 12'nin altına hiç düşmedi; 14 gün doldu (Play Console sayacı).
- [ ] Mağaza girişi, gizlilik politikası, içerik derecelendirmesi ve veri güvenliği formu tamam.
- [ ] Başvuruyu reklamsız (`free`) sürümle yap. Onaydan sonra reklamlı sürüme geçiş sırası: PLAY_STORE.md → adım 8.

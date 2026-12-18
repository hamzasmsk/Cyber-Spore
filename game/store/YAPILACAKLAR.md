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

## Sürüm notları — 1.0.52 (kopyala-yapıştır; 8 dil)

```
<tr-TR>
• 6 yeni dil: İspanyolca, Portekizce, Almanca, Fransızca, Endonezce, Rusça
• 8 yeni silah ve yeni evrim saldırısı: Kara Delik
• Bölümler gücüne uyum sağlıyor, sürüler çok daha kalabalık
• Her silaha özel mermi izleri
• Yeniden çizilmiş ikonlar ve nadirlik çerçeveleri
• Ayarlar'da "Oyunu değerlendir", geri tuşunda çıkış onayı
</tr-TR>
<en-US>
• 6 new languages: Spanish, Portuguese, German, French, Indonesian, Russian
• 8 new weapons and a new evolution attack: Black Hole
• Stages adapt to your power, hordes are much bigger
• Trails for every weapon
• Redrawn icons and rarity frames
• "Rate the game" in Settings, Back asks before leaving
</en-US>
<es-ES>
• ¡Ahora en español!
• 8 armas nuevas y un nuevo ataque de evolución: Agujero Negro
• Las fases se adaptan a tu poder y las hordas son mucho más grandes
• Estelas propias para cada arma
• Iconos redibujados y marcos de rareza
• «Valorar el juego» en Ajustes; el botón Atrás pregunta antes de salir
</es-ES>
<pt-BR>
• Agora em português!
• 8 armas novas e um novo ataque de evolução: Buraco Negro
• As fases se adaptam ao seu poder e as hordas estão muito maiores
• Rastros próprios para cada arma
• Ícones redesenhados e molduras de raridade
• "Avaliar o jogo" nas Configurações; o botão Voltar pergunta antes de sair
</pt-BR>
<de-DE>
• Jetzt auf Deutsch!
• 8 neue Waffen und ein neuer Evolutionsangriff: Schwarzes Loch
• Die Level passen sich deiner Kraft an, die Horden sind viel größer
• Eigene Spuren für jede Waffe
• Neu gezeichnete Symbole und Seltenheitsrahmen
• „Spiel bewerten“ in den Einstellungen; die Zurück-Taste fragt vor dem Beenden
</de-DE>
<fr-FR>
• Maintenant en français !
• 8 nouvelles armes et une nouvelle attaque d'évolution : Trou Noir
• Les niveaux s'adaptent à ta puissance, les hordes sont bien plus grandes
• Une traînée propre à chaque arme
• Icônes redessinées et cadres de rareté
• « Noter le jeu » dans les Réglages ; le bouton Retour demande avant de quitter
</fr-FR>
<id>
• Kini dalam Bahasa Indonesia!
• 8 senjata baru dan serangan evolusi baru: Lubang Hitam
• Tahap menyesuaikan kekuatanmu, gerombolan jauh lebih besar
• Jejak khusus untuk setiap senjata
• Ikon digambar ulang dan bingkai kelangkaan
• "Beri nilai game" di Pengaturan; tombol Kembali bertanya sebelum keluar
</id>
<ru-RU>
• Теперь на русском!
• 8 новых видов оружия и новая атака эволюции: Чёрная дыра
• Этапы подстраиваются под твою силу, орды стали гораздо больше
• Свой след у каждого оружия
• Перерисованные значки и рамки редкости
• «Оценить игру» в настройках; кнопка «Назад» спрашивает перед выходом
</ru-RU>
```

## Sürüm notları — 1.0.51 (kopyala-yapıştır)

```
<tr-TR>
• 8 yeni silah: Efsane Serisi ve mağazaya özel silahlar
• Yeni evrim saldırısı: Kara Delik
• Bölümler gücüne uyum sağlıyor: güçlüysen düşmanlar da güçlenir, daha çok altın verir
• Çok daha kalabalık sürüler: her bölümde düşman sayısı aşama aşama artıyor
• Her silaha özel mermi izleri: közler, buz kristalleri, sakura yaprakları, şimşekler
• Tüm ikonlar yeniden çizildi, nadirlik çerçeveleri eklendi
• Zorluk dengesi iyileştirildi
• Ayarlar'da "Oyunu değerlendir", geri tuşunda çıkış onayı
</tr-TR>
<en-US>
• 8 new weapons: Legend Series and store-exclusive weapons
• New evolution attack: Black Hole
• Stages adapt to your power: far ahead, enemies get tougher and pay more gold
• Much bigger hordes: enemy counts grow step by step in every stage
• Trails for every weapon: embers, frost crystals, sakura petals, lightning
• All icons redrawn, rarity frames added
• Difficulty balance improved
• "Rate the game" in Settings, Back asks before leaving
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

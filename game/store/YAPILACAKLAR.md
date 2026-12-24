# Yapılacaklar — durum ve senin adımların

Son güncelleme: 24 Aralık 2026. Ayrıntılar yanında yazan belgede.

## Durum

- [x] 12 Aralık: üretim erişimi onaylandı. 19 Aralık: oyun Google Play'de herkese açıldı.
- [x] 20 Aralık: AdMob'a mağaza bağlantısı eklendi, uygulama durumu "Hazır"; bulut kaydı (Play Oyun Hizmetleri) yayında.
- [x] 24 Aralık: **1.1.0 (sürüm kodu 1077) yayında**: bütün ülkeler, %100, 12 dilde sürüm notu.
- [x] 24 Aralık: yeni simge, kapak, 8 görsel (yapay zekâ etiketiyle) ve 1.1.0 açıklamaları 12 mağaza dilinde yayında.
- [x] 24 Aralık: 1.0.63'te kalanlar için Google'ın güncelleme istemi başlatıldı (ilerlemesi: o paketin *Kurtarma* sekmesinde).
- [ ] 24 Aralık: **1.1.1 (sürüm kodu 1078)** dahili testte yayında; üretim ve kapalı test için incelemede. Onaylanınca
      kendiliğinden yayına girer. Sonra: 1.0.61 için de güncelleme istemini başlat.
- [x] Herkese açık web sürümü 1.1.0'da.

## İsteğe bağlı

- Yeni görünümle tanıtım videosu; YouTube'a yüklemek senin hesabınla olur, bağlantısı mağaza girişine eklenir.
- GameAnalytics'te DAU, oturum süresi ve en ileri bölüme haftada bir bakmak (giriş senin hesabınla).

## Yeni sürüm nasıl çıkar

1. `../release.json` sürümünü yükselt, gönder: Actions → *Shuriken Squad Android* `.aab` üretir; *test APK* işi oyunu Android
   öykünücüsünde açıp ekranlarını ölçer. İkisi de yeşil olmalı.
2. Play Console → Üretim → Yeni sürüm → `.aab` → aşağıdaki sürüm notları → Kaydet → Yayın özeti → incelemeye gönder.
3. Aynı paketi kapalı ve dahili test kanallarına da koy: test kullanıcıları geride kalmasın, 4. adım da ancak o zaman açılır.
4. Eski sürümde kalanlar: Play Console → En yeni sürümler ve paketler → eski sürüm → Kurtarma araçları → *Kullanıcılardan
   güncellemelerini isteyin*. Oyunu açan oyuncu tam ekran güncelleme sayfasını görür. 1.1.0'dan sonraki sürümlerde oyun
   bunu kendisi de yapar (`../android/…/UpdatePlugin.java`, `../features/native.js`).

---

## Sürüm notları — 1.1.1 (kopyala-yapıştır; mağazanın bütün dilleri)

```
<tr-TR>
Yeni sürüm çıktığında oyun artık açılışta haber veriyor; tek dokunuşla güncelleyebilirsin.
</tr-TR>
<en-US>
The game now tells you when you open it that a new version is out; you can update with a single tap.
</en-US>
<es-ES>
Ahora el juego te avisa al abrirlo cuando hay una versión nueva; puedes actualizar con un solo toque.
</es-ES>
<es-419>
Ahora el juego te avisa al abrirlo cuando hay una versión nueva; puedes actualizar con un solo toque.
</es-419>
<es-US>
Ahora el juego te avisa al abrirlo cuando hay una versión nueva; puedes actualizar con un solo toque.
</es-US>
<pt-BR>
Agora o jogo avisa ao abrir quando há uma versão nova; dá para atualizar com um só toque.
</pt-BR>
<pt-PT>
Agora o jogo avisa ao abrir quando há uma versão nova; dá para atualizar com um só toque.
</pt-PT>
<de-DE>
Das Spiel sagt dir jetzt beim Öffnen, wenn eine neue Version da ist; mit einem Tipp ist sie aktualisiert.
</de-DE>
<fr-FR>
Le jeu te prévient maintenant à l'ouverture quand une nouvelle version est sortie ; une seule touche suffit pour mettre à jour.
</fr-FR>
<fr-CA>
Le jeu te prévient maintenant à l'ouverture quand une nouvelle version est sortie; une seule touche suffit pour mettre à jour.
</fr-CA>
<id>
Sekarang game memberi tahu saat dibuka jika ada versi baru; kamu bisa memperbaruinya dengan sekali ketuk.
</id>
<ru-RU>
Теперь игра при запуске сообщает о выходе новой версии: обновиться можно одним касанием.
</ru-RU>
```

## Sürüm notları — 1.1.0 (kopyala-yapıştır; mağazanın bütün dilleri)

```
<tr-TR>
YENİ GÖRÜNÜM, YENİ DÜNYA
• Bütün ekranlar baştan çizildi
• 5 yeni diyar, 10 yeni boss, 25 yeni canavar; her diyarın müziği ayrı
• Hikâye: kırılan Şafak Feneri'nin on parçasını topla
• 3 yeni ninja: Ayaz, Poyraz, Şifa
• 6 yeni yetenek kartı
• 10 yeni kostüm, 5 yeni yoldaş
• Bosslardan 20 yadigâr, yol kenarında 20 hayvan dostu
• Pek çok düzeltme ve iyileştirme
</tr-TR>
<en-US>
NEW LOOK, BIGGER WORLD
• Every screen redrawn from scratch
• 5 new lands, 10 new bosses, 25 new monsters; each land has its own music
• A story: gather the ten pieces of the broken Dawn Lantern
• 3 new ninjas
• 6 new skill cards
• 10 new outfits, 5 new companions
• 20 relics from the bosses, 20 animals to befriend by the road
• Many fixes and improvements
</en-US>
<es-ES>
NUEVO ASPECTO, MUNDO MÁS GRANDE
• Todas las pantallas, redibujadas desde cero
• 5 tierras nuevas, 10 jefes nuevos, 25 monstruos nuevos; cada tierra con su música
• Una historia: reúne los diez trozos del Farol del Alba
• 3 ninjas nuevos
• 6 cartas de habilidad nuevas
• 10 atuendos y 5 compañeros nuevos
• 20 reliquias de los jefes y 20 animales amigos en el camino
• Muchas correcciones y mejoras
</es-ES>
<es-419>
NUEVO ASPECTO, MUNDO MÁS GRANDE
• Todas las pantallas, redibujadas desde cero
• 5 tierras nuevas, 10 jefes nuevos, 25 monstruos nuevos; cada tierra con su música
• Una historia: reúne los diez trozos del Farol del Alba
• 3 ninjas nuevos
• 6 cartas de habilidad nuevas
• 10 atuendos y 5 compañeros nuevos
• 20 reliquias de los jefes y 20 animales amigos en el camino
• Muchas correcciones y mejoras
</es-419>
<pt-BR>
NOVO VISUAL, MUNDO MAIOR
• Todas as telas redesenhadas do zero
• 5 terras novas, 10 chefes novos, 25 monstros novos; cada terra com sua música
• Uma história: junte os dez pedaços da Lanterna da Aurora
• 3 ninjas novos
• 6 cartas de habilidade novas
• 10 visuais e 5 companheiros novos
• 20 relíquias dos chefes e 20 animais amigos no caminho
• Muitas correções e melhorias
</pt-BR>
<pt-PT>
NOVO VISUAL, MUNDO MAIOR
• Todas as telas redesenhadas do zero
• 5 terras novas, 10 chefes novos, 25 monstros novos; cada terra com sua música
• Uma história: junte os dez pedaços da Lanterna da Aurora
• 3 ninjas novos
• 6 cartas de habilidade novas
• 10 visuais e 5 companheiros novos
• 20 relíquias dos chefes e 20 animais amigos no caminho
• Muitas correções e melhorias
</pt-PT>
<de-DE>
NEUER LOOK, GRÖSSERE WELT
• Alle Bildschirme komplett neu gezeichnet
• 5 neue Länder, 10 neue Bosse, 25 neue Monster; jedes Land mit eigener Musik
• Eine Geschichte: Sammle die zehn Stücke der Morgenlaterne
• 3 neue Ninjas
• 6 neue Fähigkeitskarten
• 10 neue Outfits, 5 neue Begleiter
• 20 Relikte der Bosse, 20 Tierfreunde am Wegrand
• Viele Korrekturen und Verbesserungen
</de-DE>
<fr-FR>
NOUVEAU LOOK, MONDE PLUS GRAND
• Tous les écrans redessinés de zéro
• 5 nouvelles contrées, 10 nouveaux boss, 25 nouveaux monstres ; une musique par contrée
• Une histoire : réunis les dix morceaux de la Lanterne de l'Aube
• 3 nouveaux ninjas
• 6 nouvelles cartes de compétence
• 10 nouvelles tenues, 5 nouveaux compagnons
• 20 reliques de boss, 20 animaux amis au bord du chemin
• De nombreuses corrections et améliorations
</fr-FR>
<fr-CA>
NOUVEAU LOOK, MONDE PLUS GRAND
• Tous les écrans redessinés de zéro
• 5 nouvelles contrées, 10 nouveaux boss, 25 nouveaux monstres ; une musique par contrée
• Une histoire : réunis les dix morceaux de la Lanterne de l'Aube
• 3 nouveaux ninjas
• 6 nouvelles cartes de compétence
• 10 nouvelles tenues, 5 nouveaux compagnons
• 20 reliques de boss, 20 animaux amis au bord du chemin
• De nombreuses corrections et améliorations
</fr-CA>
<id>
TAMPILAN BARU, DUNIA LEBIH LUAS
• Semua layar digambar ulang dari awal
• 5 negeri baru, 10 bos baru, 25 monster baru; tiap negeri punya musik sendiri
• Cerita: kumpulkan sepuluh pecahan Lentera Fajar
• 3 ninja baru
• 6 kartu skill baru
• 10 kostum baru, 5 teman baru
• 20 relik dari bos, 20 hewan sahabat di tepi jalan
• Banyak perbaikan dan penyempurnaan
</id>
<ru-RU>
НОВЫЙ ВИД, МИР СТАЛ БОЛЬШЕ
• Все экраны нарисованы заново
• 5 новых краёв, 10 новых боссов, 25 новых монстров; у каждого края своя музыка
• История: собери десять частиц Фонаря рассвета
• 3 новых ниндзя
• 6 новых карт умений
• 10 новых обликов, 5 новых спутников
• 20 реликвий боссов и 20 зверей-друзей у дороги
• Много исправлений и улучшений
</ru-RU>
```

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

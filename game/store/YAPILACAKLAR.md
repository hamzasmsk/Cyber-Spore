# Yapılacaklar — durum ve senin adımların

Son güncelleme: 25 Aralık 2026. Ayrıntılar yanında yazan belgede.

## Durum

- [x] 12 Aralık: üretim erişimi onaylandı. 19 Aralık: oyun Google Play'de herkese açıldı.
- [x] 20 Aralık: AdMob'a mağaza bağlantısı eklendi, uygulama durumu "Hazır"; bulut kaydı (Play Oyun Hizmetleri) yayında.
- [x] 24 Aralık: 1.1.0 (sürüm kodu 1077) yayınlandı.
- [x] 24 Aralık: yeni simge, kapak, 8 görsel (yapay zekâ etiketiyle) ve 1.1.0 açıklamaları 12 mağaza dilinde yayında.
- [x] 24 Aralık: 1.1.1 (sürüm kodu 1078) yayınlandı; oyun yeni sürüm çıkınca Google'ın güncelleme sayfasını açıyor.
- [x] 24 Aralık: 1.0.61 ve 1.0.63'te kalanlar için Google'ın güncelleme istemi başlatıldı (ilerlemesi: o paketin *Kurtarma*
      sekmesinde).
- [x] 24 Aralık: 1.1.2 (sürüm kodu 1079, yılbaşı etkinliği) yayınlandı. Etkinlik 26 Aralık'ta kendiliğinden başlar, 10 Ocak'ta biter.
- [ ] 24 Aralık: Google Play duyurusu (*Önemli güncelleme - Yeni içerik*, Şafak Feneri) 12 dilde gönderildi: 29 Aralık - 26 Ocak,
      177 ülke, görsel yapay zekâ etiketiyle. Durumu: Kullanıcı sayısını artırın → Tanıtım amaçlı içerik. Gönderilen duyuru
      değiştirilemez, ancak kopyalanır. Metni `LISTINGS.md`'nin sonunda.
- [x] 24 Aralık: **1.1.3 (sürüm kodu 1080, Arena düzeltmesi) yayında**: üretim (bütün ülkeler, %100), kapalı ve dahili test; 12
      dilde sürüm notu.
- [x] 25 Aralık: **dünya sıralaması ve bulut kaydı**: Play'den indirilen oyunda giriş olmuyordu, çünkü yalnızca yükleme anahtarının
      imzası kayıtlıydı. Google Play'in üç imzası için Google Cloud'da istemci, Play Oyun Hizmetleri'nde kimlik bilgisi açıldı ve
      yayınlandı (`PLAY_STORE.md` 7b); oyunculara ulaşması birkaç saat sürebilir.
- [ ] Android telefonda 1.1.4 ile Görev → Sıralama → GİRİŞ'i denemek: giriş oluyor mu, bölüm listede görünüyor mu. Listeye yalnızca
      profili herkese açık olan oyuncular girer (`PLAY_STORE.md` 7b).
- [x] 25 Aralık: herkese açık web sürümü 1.1.6'da (kendi dünya sıralamamız orada yok: sayfa başka sunucuya bağlanamıyor). Orada reklam olmadığı için x2 yok; sıralama kartı da yalnızca listede en az iki
      kişi varsa görünür (sayfaya bağlantıyla gelen ziyaretçi oraya puan yazamaz).
- [x] 25 Aralık: **1.1.4 (sürüm kodu 1081) yayında** (10.44): üretim (bütün ülkeler, %100), kapalı ve dahili test; 12 dilde sürüm notu.
      Bölüm puanı sıralamaya ulaşıyor ve ilk 10 oyunun içinde görünüyor; hoş geldin ekranının x2'si reklamı bekliyor, reklam
      gelmezse ekran açık kalıyor.
- [x] 25 Aralık: **oyunun kendi dünya sıralaması** (takma adla, giriş gerekmeden): Firebase eklendi, veritabanı Frankfurt'ta açıldı,
      kuralları yayında ve gerçek sunucuda denendi (`PLAY_STORE.md` 7c); sayfası 8 dilde; gizlilik politikası yayında.
      Oyunculara 1.1.5 (versionCode 1082) ile geldi: 25 Aralık 13.20'de veri güvenliği formuyla birlikte gönderildi, bir saat
      içinde yayına girdi.
- [x] 28 Aralık: **1.1.7 (sürüm kodu 1084) yayında**: 21.32'de Türkiye, ABD ve Almanya mağaza sayfalarında görüldü
- [x] 25 Aralık: **1.1.6 (sürüm kodu 1083) yayında**: 20.22'de gönderildi, 20.53'te Türkiye, ABD ve Almanya mağaza sayfalarında
      görüldü. Üretim (bütün ülkeler, %100), kapalı ve dahili test; 12 dilde sürüm notu. Takım resmi paylaşılıyor, Ninja Yolu'nda seviye almak 50 elmastan başlayıp her seviyede
      10 elmas artıyor. Yeni izin ya da yeni beyan yok.

## Büyüme (25 Aralık'ta başladı; hiçbiri sahibin onayı olmadan yayınlanmaz)

- [ ] **Oyun siteleri.** `node tools/build-web.js itch|crazygames` yüklenecek zip dosyasını yazar (`dist/`), `claude` ise claude.ai
      kopyasını (zip değil, klasör). Kapaklar `store/covers/` (`py tools/covers.py`). CrazyGames kopyasında mağaza bağlantısı, reklam ve satın alma yoktur (`features/site.js`).
      Hesap açma, kurallar ve sitelerin içerik soruları sahibindir; sorulara doğru cevap verilir.
- [x] **Paylaş düğmesi** (`features/share.js`, `SharePlugin.java`): 8 dilde, 1.1.6 ile geliyor. claude.ai'deki web sürümü pencere açamaz ve
      dosya indiremez: orada Google Play gerçek bir bağlantıyla açılır, resim sayfanın kendi kaydetme izniyle kaydedilir.
- [ ] **Film** (`tools/film/`, 47,6 saniye, dik, Türkçe yazılı): hazır, yüklenmedi. Oyun sitelerinin sessiz ön izlemeleri:
      `node tools/clips.js wide tall --lang en` (dosyalar depoya girmez, `dist/clips/` içine yazılır).
- [ ] **Reddit yazısı** (r/incremental_games): önce topluluğun kendi kuralları okunur.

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

## Sürüm notları — 1.1.7 (kopyala-yapıştır; mağazanın bütün dilleri)

```
<en-US>
• The full-screen ad now only comes after you pick a skill card yourself. It no longer shows up while you are not touching the game
• A boss's shout no longer covers the New Year button
• New players no longer see the event buttons come and go at the start
• New Year event: until January 10
</en-US>
<de-DE>
• Die Vollbildwerbung kommt nur noch, wenn du selbst eine Fähigkeitskarte gewählt hast. Sie erscheint nicht mehr, während du das Spiel nicht berührst
• Der Ruf eines Bosses verdeckt den Neujahrsknopf nicht mehr
• Neue Spieler sehen am Anfang keine Event-Knöpfe mehr, die gleich wieder verschwinden
• Neujahrs-Event: bis 10. Januar
</de-DE>
<es-419>
• El anuncio a pantalla completa ahora solo sale después de que eliges una carta de habilidad. Ya no aparece mientras no tocas el juego
• El grito de un jefe ya no tapa el botón de Año Nuevo
• Los jugadores nuevos ya no ven botones de eventos que aparecen y desaparecen al empezar
• Evento de Año Nuevo: hasta el 10 de enero
</es-419>
<es-ES>
• El anuncio a pantalla completa ahora solo sale después de que eliges una carta de habilidad. Ya no aparece mientras no tocas el juego
• El grito de un jefe ya no tapa el botón de Año Nuevo
• Los jugadores nuevos ya no ven botones de eventos que aparecen y desaparecen al empezar
• Evento de Año Nuevo: hasta el 10 de enero
</es-ES>
<es-US>
• El anuncio a pantalla completa ahora solo sale después de que eliges una carta de habilidad. Ya no aparece mientras no tocas el juego
• El grito de un jefe ya no tapa el botón de Año Nuevo
• Los jugadores nuevos ya no ven botones de eventos que aparecen y desaparecen al empezar
• Evento de Año Nuevo: hasta el 10 de enero
</es-US>
<fr-CA>
• La pub plein écran ne vient plus qu'après que tu as choisi toi-même une carte de compétence. Elle n'apparaît plus quand tu ne touches pas au jeu
• Le cri d'un boss ne cache plus le bouton du Nouvel An
• Les nouveaux joueurs ne voient plus les boutons d'événement apparaître puis disparaître au début
• Événement du Nouvel An : jusqu'au 10 janvier
</fr-CA>
<fr-FR>
• La pub plein écran ne vient plus qu'après que tu as choisi toi-même une carte de compétence. Elle n'apparaît plus quand tu ne touches pas au jeu
• Le cri d'un boss ne cache plus le bouton du Nouvel An
• Les nouveaux joueurs ne voient plus les boutons d'événement apparaître puis disparaître au début
• Événement du Nouvel An : jusqu'au 10 janvier
</fr-FR>
<id>
• Iklan layar penuh kini hanya muncul setelah kamu sendiri memilih kartu keahlian. Iklan tidak lagi muncul saat kamu tidak menyentuh game
• Teriakan bos tidak lagi menutupi tombol Tahun Baru
• Pemain baru tidak lagi melihat tombol acara muncul lalu hilang di awal
• Acara Tahun Baru: sampai 10 Januari
</id>
<pt-BR>
• O anúncio em tela cheia agora só vem depois que você mesmo escolhe uma carta de habilidade. Ele não aparece mais enquanto você não toca no jogo
• O grito de um chefe não cobre mais o botão de Ano Novo
• Jogadores novos não veem mais os botões de evento aparecerem e sumirem no começo
• Evento de Ano Novo: até 10 de janeiro
</pt-BR>
<pt-PT>
• O anúncio em ecrã inteiro agora só surge depois de escolheres uma carta de habilidade. Já não aparece enquanto não tocas no jogo
• O grito de um chefe já não tapa o botão de Ano Novo
• Os novos jogadores já não veem os botões de evento a aparecer e desaparecer no início
• Evento de Ano Novo: até 10 de janeiro
</pt-PT>
<ru-RU>
• Полноэкранная реклама теперь появляется только после того, как ты сам выбрал карту навыка. Пока ты не касаешься игры, её больше не будет
• Крик босса больше не закрывает кнопку новогоднего события
• У новых игроков кнопки событий больше не мелькают в начале игры
• Новогоднее событие: до 10 января
</ru-RU>
<tr-TR>
• Tam ekran reklam artık yalnızca yetenek kartını kendin seçtikten sonra geliyor. Oyuna dokunmadığın sırada çıkmıyor
• Boss'un bağırışı artık Yılbaşı düğmesinin üstüne gelmiyor
• Yeni oyuncularda etkinlik düğmeleri başta görünüp kaybolmuyor
• Yılbaşı etkinliği: 10 Ocak'a kadar
</tr-TR>
```

## Sürüm notları — 1.1.6 (kopyala-yapıştır; mağazanın bütün dilleri)

```
<en-US>
• Send your friends a picture of your squad: Quests > Ranking > SHARE. It shows your stage and your rank
• You can also share it when you reach a new rank
• Ninja Path: buying a level now costs 50 gems at first and 10 more with every level
• New Year event: December 26 to January 10
</en-US>
<de-DE>
• Schick deinen Freunden ein Bild deines Teams: Aufgaben > Rangliste > TEILEN. Darauf stehen dein Level und dein Rang
• Auch wenn du einen neuen Rang erreichst, kannst du es gleich teilen
• Ninja-Pfad: Eine Stufe zu kaufen kostet jetzt anfangs 50 Edelsteine und mit jeder Stufe 10 mehr
• Neujahrs-Event: 26. Dezember bis 10. Januar
</de-DE>
<es-419>
• Envía a tus amigos una foto de tu equipo: Misiones > Ranking > COMPARTIR. Muestra tu fase y tu rango
• También puedes compartirla al llegar a un rango nuevo
• Camino Ninja: comprar un nivel cuesta ahora 50 gemas al principio y 10 más con cada nivel
• Evento de Año Nuevo: del 26 de diciembre al 10 de enero
</es-419>
<es-ES>
• Envía a tus amigos una foto de tu equipo: Misiones > Ranking > COMPARTIR. Muestra tu fase y tu rango
• También puedes compartirla al llegar a un rango nuevo
• Camino Ninja: comprar un nivel cuesta ahora 50 gemas al principio y 10 más con cada nivel
• Evento de Año Nuevo: del 26 de diciembre al 10 de enero
</es-ES>
<es-US>
• Envía a tus amigos una foto de tu equipo: Misiones > Ranking > COMPARTIR. Muestra tu fase y tu rango
• También puedes compartirla al llegar a un rango nuevo
• Camino Ninja: comprar un nivel cuesta ahora 50 gemas al principio y 10 más con cada nivel
• Evento de Año Nuevo: del 26 de diciembre al 10 de enero
</es-US>
<fr-CA>
• Envoie à tes amis une photo de ton équipe : Quêtes > Rang > PARTAGER. On y voit ton niveau et ton rang
• Tu peux aussi la partager quand tu atteins un nouveau rang
• Voie du Ninja : acheter un niveau coûte maintenant 50 gemmes au départ, puis 10 de plus à chaque niveau
• Événement du Nouvel An : du 26 décembre au 10 janvier
</fr-CA>
<fr-FR>
• Envoie à tes amis une photo de ton équipe : Quêtes > Rang > PARTAGER. On y voit ton niveau et ton rang
• Tu peux aussi la partager quand tu atteins un nouveau rang
• Voie du Ninja : acheter un niveau coûte maintenant 50 gemmes au départ, puis 10 de plus à chaque niveau
• Événement du Nouvel An : du 26 décembre au 10 janvier
</fr-FR>
<id>
• Kirim foto timmu ke teman: Misi > Peringkat > BAGIKAN. Di situ terlihat tahap dan peringkatmu
• Kamu juga bisa membagikannya saat naik peringkat
• Jalan Ninja: membeli level kini mulai dari 50 permata dan naik 10 di setiap level
• Acara Tahun Baru: 26 Desember sampai 10 Januari
</id>
<pt-BR>
• Mande aos amigos uma foto da sua equipe: Missões > Ranking > COMPARTILHAR. Ela mostra sua fase e seu posto
• Você também pode compartilhar quando chegar a um novo posto
• Caminho Ninja: comprar um nível agora custa 50 gemas no começo e 10 a mais a cada nível
• Evento de Ano Novo: de 26 de dezembro a 10 de janeiro
</pt-BR>
<pt-PT>
• Envia aos amigos uma foto da tua equipa: Missões > Ranking > COMPARTILHAR. Mostra a tua fase e o teu posto
• Também a podes partilhar quando chegares a um novo posto
• Caminho Ninja: comprar um nível custa agora 50 gemas no início e mais 10 a cada nível
• Evento de Ano Novo: de 26 de dezembro a 10 de janeiro
</pt-PT>
<ru-RU>
• Отправь друзьям фото своего отряда: Задания > Рейтинг > ПОДЕЛИТЬСЯ. На нём видны твой этап и ранг
• Им можно поделиться и сразу после нового ранга
• Путь ниндзя: покупка уровня теперь стоит сначала 50 кристаллов, а с каждым уровнем на 10 больше
• Новогоднее событие: с 26 декабря по 10 января
</ru-RU>
<tr-TR>
• Takımının resmini arkadaşlarına gönderebilirsin: Görev > Sıralama > PAYLAŞ. Resimde bölümün ve rütben yazıyor
• Yeni bir rütbeye çıkınca da aynı resmi paylaşabilirsin
• Ninja Yolu: elmasla seviye almak artık 50 elmastan başlıyor, her seviyede 10 elmas artıyor
• Yılbaşı etkinliği: 26 Aralık - 10 Ocak
</tr-TR>
```

## Sürüm notları — 1.1.3 (kopyala-yapıştır; mağazanın bütün dilleri)

```
<tr-TR>
ARENA YENİLENDİ
• Hayatta Kal koşusu boss dövüşü sürerken de tek dokunuşla başlıyor
• Takımının altında bir ring açılıyor, düşmanlar ilk saniyeden geliyor
• Kule, haftalık boss ve Yeniden Doğuş da dövüşün bitmesini beklemiyor
• Kapalı bir düğmeye basınca oyun nedenini söylüyor
• Yılbaşı etkinliği: 26 Aralık - 10 Ocak
</tr-TR>
<en-US>
THE ARENA, REWORKED
• A Survive run now starts with one tap, even in the middle of a boss fight
• A ring opens under your squad, and enemies come from the first second
• The Tower, the weekly boss and Rebirth no longer wait for the fight to end
• Tap a greyed-out button and the game tells you why
• New Year event: December 26 - January 10
</en-US>
<es-ES>
ARENA RENOVADA
• Sobrevive empieza con un toque, incluso en pleno combate contra un jefe
• Se abre un ring bajo tu equipo y los enemigos llegan desde el primer segundo
• La Torre, el jefe semanal y Renacer ya no esperan a que acabe el combate
• Toca un botón apagado y el juego te dice por qué
• Evento de Año Nuevo: del 26 de diciembre al 10 de enero
</es-ES>
<es-419>
ARENA RENOVADA
• Sobrevive empieza con un toque, incluso en pleno combate contra un jefe
• Se abre un ring bajo tu equipo y los enemigos llegan desde el primer segundo
• La Torre, el jefe semanal y Renacer ya no esperan a que acabe el combate
• Toca un botón apagado y el juego te dice por qué
• Evento de Año Nuevo: del 26 de diciembre al 10 de enero
</es-419>
<es-US>
ARENA RENOVADA
• Sobrevive empieza con un toque, incluso en pleno combate contra un jefe
• Se abre un ring bajo tu equipo y los enemigos llegan desde el primer segundo
• La Torre, el jefe semanal y Renacer ya no esperan a que acabe el combate
• Toca un botón apagado y el juego te dice por qué
• Evento de Año Nuevo: del 26 de diciembre al 10 de enero
</es-US>
<pt-BR>
ARENA RENOVADA
• Sobreviva começa com um toque, mesmo no meio de uma luta contra chefe
• Um ringue se abre sob a sua equipe, e os inimigos vêm desde o primeiro segundo
• A Torre, o chefe semanal e Renascer não esperam mais a luta acabar
• Toque em um botão apagado e o jogo diz o motivo
• Evento de Ano Novo: 26 de dezembro a 10 de janeiro
</pt-BR>
<pt-PT>
ARENA RENOVADA
• Sobreviva começa com um toque, mesmo a meio de uma luta contra um chefe
• Abre-se um ringue por baixo da tua equipa e os inimigos chegam desde o primeiro segundo
• A Torre, o chefe semanal e Renascer já não esperam pelo fim da luta
• Toca num botão apagado e o jogo diz-te porquê
• Evento de Ano Novo: 26 de dezembro a 10 de janeiro
</pt-PT>
<de-DE>
DIE ARENA, NEU GEMACHT
• Überleben startet mit einem Tipp, auch mitten in einem Bosskampf
• Unter deinem Team öffnet sich ein Ring, und die Gegner kommen ab der ersten Sekunde
• Turm, Wochenboss und Wiedergeburt warten nicht mehr auf das Ende des Kampfes
• Tippe auf einen grauen Knopf, und das Spiel sagt dir den Grund
• Neujahrs-Event: 26. Dezember - 10. Januar
</de-DE>
<fr-FR>
L'ARÈNE FAIT PEAU NEUVE
• Survivre se lance d'un seul toucher, même en plein combat de boss
• Un ring s'ouvre sous ton équipe et les ennemis arrivent dès la première seconde
• La Tour, le boss de la semaine et la Renaissance n'attendent plus la fin du combat
• Touche un bouton grisé et le jeu te dit pourquoi
• Événement du Nouvel An : du 26 décembre au 10 janvier
</fr-FR>
<fr-CA>
L'ARÈNE FAIT PEAU NEUVE
• Survivre se lance d'un seul toucher, même en plein combat de boss
• Un ring s'ouvre sous ton équipe et les ennemis arrivent dès la première seconde
• La Tour, le boss de la semaine et la Renaissance n'attendent plus la fin du combat
• Touche un bouton grisé et le jeu te dit pourquoi
• Événement du Nouvel An : du 26 décembre au 10 janvier
</fr-CA>
<id>
ARENA BARU
• Bertahan kini dimulai dengan satu ketukan, bahkan di tengah pertarungan bos
• Sebuah ring terbuka di bawah timmu, dan musuh datang sejak detik pertama
• Menara, bos mingguan, dan Lahir Ulang tidak lagi menunggu pertarungan selesai
• Ketuk tombol abu-abu dan game memberi tahu alasannya
• Acara Tahun Baru: 26 Desember - 10 Januari
</id>
<ru-RU>
АРЕНА ОБНОВЛЕНА
• Забег «Выжить» начинается одним касанием, даже посреди боя с боссом
• Под отрядом раскрывается ринг, а враги идут с первой секунды
• Башня, босс недели и Перерождение больше не ждут конца боя
• Нажми на серую кнопку, и игра скажет, в чём дело
• Новогоднее событие: 26 декабря - 10 января
</ru-RU>
```

## Sürüm notları — 1.1.2 (kopyala-yapıştır; mağazanın bütün dilleri)

```
<tr-TR>
YILBAŞI ETKİNLİĞİ (26 Aralık - 10 Ocak)
• Bütün diyarlara kar yağdı
• Büyük çanı 108 kez çal: beş ödül var, sonuncusu Yılın Koyunu kostümü
• Her gün bir hediye zarfı, toplam 16 zarf
• Yoldan geçen kardan ninjayı yakala
• 1 Ocak'ta takımınla havai fişekleri izle
</tr-TR>
<en-US>
NEW YEAR EVENT (December 26 - January 10)
• Snow has covered every land
• Ring the great bell 108 times: five prizes, the last one is the Sheep of the Year outfit
• A gift envelope every day, 16 in all
• Catch the snowman ninja running past
• On January 1, watch the fireworks with your squad
</en-US>
<es-ES>
EVENTO DE AÑO NUEVO (26 de diciembre - 10 de enero)
• La nieve cubre todas las tierras
• Toca la gran campana 108 veces: cinco premios, el último es el atuendo Oveja del Año
• Un sobre de regalo cada día, 16 en total
• Atrapa al ninja muñeco de nieve cuando pase
• El 1 de enero, mira los fuegos artificiales con tu equipo
</es-ES>
<es-419>
EVENTO DE AÑO NUEVO (26 de diciembre - 10 de enero)
• La nieve cubre todas las tierras
• Toca la gran campana 108 veces: cinco premios, el último es el atuendo Oveja del Año
• Un sobre de regalo cada día, 16 en total
• Atrapa al ninja muñeco de nieve cuando pase
• El 1 de enero, mira los fuegos artificiales con tu equipo
</es-419>
<es-US>
EVENTO DE AÑO NUEVO (26 de diciembre - 10 de enero)
• La nieve cubre todas las tierras
• Toca la gran campana 108 veces: cinco premios, el último es el atuendo Oveja del Año
• Un sobre de regalo cada día, 16 en total
• Atrapa al ninja muñeco de nieve cuando pase
• El 1 de enero, mira los fuegos artificiales con tu equipo
</es-US>
<pt-BR>
EVENTO DE ANO NOVO (26 de dezembro - 10 de janeiro)
• A neve cobriu todas as terras
• Toque o grande sino 108 vezes: cinco prêmios, o último é o visual Ovelha do Ano
• Um envelope de presente por dia, 16 no total
• Pegue o ninja boneco de neve que passa correndo
• No dia 1º de janeiro, veja os fogos com a sua equipe
</pt-BR>
<pt-PT>
EVENTO DE ANO NOVO (26 de dezembro - 10 de janeiro)
• A neve cobriu todas as terras
• Toca o grande sino 108 vezes: cinco prémios, o último é o visual Ovelha do Ano
• Um envelope de presente por dia, 16 no total
• Apanha o ninja boneco de neve que passa a correr
• No dia 1 de janeiro, vê o fogo de artifício com a tua equipa
</pt-PT>
<de-DE>
NEUJAHRS-EVENT (26. Dezember - 10. Januar)
• Schnee liegt über allen Ländern
• Läute die große Glocke 108 Mal: fünf Preise, der letzte ist das Outfit Schaf des Jahres
• Jeden Tag ein Geschenkumschlag, 16 insgesamt
• Fang den Schneemann-Ninja, wenn er vorbeiläuft
• Sieh dir am 1. Januar mit deinem Team das Feuerwerk an
</de-DE>
<fr-FR>
ÉVÉNEMENT DU NOUVEL AN (26 décembre - 10 janvier)
• La neige a recouvert toutes les contrées
• Sonne la grande cloche 108 fois : cinq prix, le dernier est la tenue Mouton de l'Année
• Une enveloppe cadeau par jour, 16 en tout
• Attrape le ninja bonhomme de neige quand il passe
• Le 1er janvier, regarde le feu d'artifice avec ton équipe
</fr-FR>
<fr-CA>
ÉVÉNEMENT DU NOUVEL AN (26 décembre - 10 janvier)
• La neige a recouvert toutes les contrées
• Sonne la grande cloche 108 fois : cinq prix, le dernier est la tenue Mouton de l'Année
• Une enveloppe cadeau par jour, 16 en tout
• Attrape le ninja bonhomme de neige quand il passe
• Le 1er janvier, regarde le feu d'artifice avec ton équipe
</fr-CA>
<id>
ACARA TAHUN BARU (26 Desember - 10 Januari)
• Salju menutupi semua negeri
• Bunyikan lonceng besar 108 kali: ada lima hadiah, yang terakhir kostum Domba Tahun Ini
• Satu amplop hadiah setiap hari, total 16
• Tangkap ninja boneka salju yang lewat
• Pada 1 Januari, nikmati kembang api bersama timmu
</id>
<ru-RU>
НОВОГОДНЕЕ СОБЫТИЕ (26 декабря - 10 января)
• Снег укрыл все края
• Ударь в большой колокол 108 раз: пять наград, последняя - облик «Овца года»
• Каждый день подарочный конверт, всего 16
• Поймай ниндзя-снеговика, пока он бежит мимо
• 1 января смотри фейерверк вместе с отрядом
</ru-RU>
```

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

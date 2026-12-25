---
name: Lake ve Altın
description: Shuriken Squad'ın arayüzü. Koyu lake tepsiler, önemli olanın kenarında altın, rengi resimler verir.
colors:
  ink: "#10111c"
  n0: "#171a27"
  n1: "#1e2232"
  n2: "#2a3046"
  n3: "#3b4462"
  n4: "#5b678f"
  n5: "#a4b3d8"
  cot: "#fdf3dc"
  kaki: "#f2702c"
  ukon: "#ffc53d"
  akane: "#e63e46"
  matcha: "#58b53a"
  asagi: "#35a6e0"
  fuji: "#8f63e6"
typography:
  family: Shinobi
  sizes: ["--t1", "--t2", "--t3", "--t4", "--t5"]
spacing:
  unit: "--u"
---

# Lake ve Altın

Bir ninjanın eşyası lake kutuda durur: dışı koyu ve sakin, kenarında ince altın. Menü yukarı çekilen bir tepsidir, kapağı
menünün rengindedir; satırlar tepsinin içindeki küçük tepsiler. Zemin nötr ve koyudur, **rengi resimler verir**. Boss
boynuzlu bir madalyadır, bossun gelişi kapanan iki kırmızı kapıdır, açılış ekranı da aynı kapılardır.

Önceki dil (çivit kumaş, sashiko dikişi, omamori kesesi) Aralık 2026'da oyunun sahibinin isteğiyle bırakıldı: her yer aynı
maviydi, her kartta kesik dikiş, parça resimli çerçevelerde ince siyah çizgiler vardı. Dikiş, kese, ip geri gelmez.
Ninjaların sallanan atkıları da kalktı (sahibi: "kötü duruyor baya"): karakterin arkasından sarkan bir şey çizilmez.

## Dünya

Savaş alanı ve menülerdeki sahneler bu oyun için çizildi: `tools/build_world.py` (on bölge) ve `tools/build_village.py`
(köy, mağara, kule katı, şans kedisi, ruh ağacı) → `assets/world/`. `features/scenes.js` bunları menülere taşır.

- Dünyadaki hiçbir şeyin mürekkep konturu yoktur; kontur yalnızca ninjalarda, canavarlarda ve arayüz parçalarındadır.
- Yolun ortası en sakin ve en aydınlık yer; renk kenara doğru derinleşir. Işık hep sol üstten gelir.
- Koyu zeminde (Kara Orman, Fener Şehri, Zehirli Bataklık, Kül Diyarı) mürekkep kontur canavarı ayırmaz, **gövdesinin rengi ayırır**:
  yolun renginden Lab'de en az 30 uzak olur (kedi 15'ti, sokakta görünmüyordu). Kenar ışığı eklenmez; kenar rengi çeşit canavarların dilidir.
- Bir menünün başı bir sahnedir: takım bulunduğu bölgede durur, köyde binalara dokunulur, yolculuk gerçek bir yoldur.

## Dolap

Sahip olunan, kazanılan ve satılan her şey gül ağacından, pirinç köşeli bir dolapta durur (`features/cabinet.js`,
`ui/pages.css`, resimleri `tools/cabinet.py`): silahlar, takım, kostümler, yoldaşlar, izler, yadigârlar, tılsımlar,
başarımlar, güçlendirmeler, paketler, günlük ödül, sandıktan çıkanlar.

- `SS.cabinet.rows(host, items, pick, per, o)` dolabı kurar. Üstte **kiriş** (`o.title`, `o.note`: adı ve kaçı sende; başlık
  sayfada ayrı durmaz, kirişe yazılır), dikmelerin arasında oymalı kemeriyle bir **göz**, altta **tahta**. Bir göz boş kalmaz:
  on şey 4 + 3 + 3 dizilir. Beş silah dar telefonda (412 pikselin altında) 3 + 2 durur, uçları dikmeye değmesin diye.
- Her şey lake bir **ayaklığa** basar, hiçbiri tahtaya ya da kemere değmez. 24'lük simge plaket olur, pirinç çerçeve alır.
- Arkasındaki yuvarlak **ışık** değeri söyler: gri sıradan, mavi nadir, mor destansı, altın efsane, kızıl özel, sönük = henüz
  yok. Kademelidir, bulanık ya da çizgili desen konmaz.
- **Etiket** tahtaya asılır (`SS.cabinet.label`): kâğıt = fiyat ya da seviye, yeşil = takılı, sarı = şu an, kırmızı = dolu.
  Henüz açılmayanda etiket yoktur, demir **kilit** (`kit/lock_i.png`) asılıdır. Büyük resim tahtanın üstüne konmaz. Etiketin
  boyunu harf belirler (`--l1`, `--l2`, `features/nav.js`): yazının üstünde ve altında birer harf pikseli kalır, her ekranda.
- Seçilen şey üstteki tek gözlük dolapta büyük durur (`.cab-stage`), düğmeleri yanındadır; rafta altın çerçeveyle belli olur.
- Bulunmamış yadigâr karanlıkta siluet (`.no`), henüz alınmayan ay ışığında (`.far`) durur: ne aradığını görürsün.
- Bir sahne de aynı dolapta asılıdır: kiriş, sahne, tahta (`.cab-win`: Maden, Kumbara, Festival, teklif, Sıralama).

## Tiyatro

Hikâye ahşap bir resimli tiyatroda anlatılır (`features/story.js`, parçaları `tools/theatre.py`): kiremit çatı, lake kapılar,
çubukta kâğıt kuklalar, kâğıtta söz, altta takımın gölgesi. Bir sahne dört sözdür, her söz iki satır; dokununca ilerler,
"Geç" kapatır, dokunmayan için kendi yürür. Savaş o sırada durur. Bosslar kısa bir söz söyler (`SAYS`: gelirken, kaçarken,
düşerken); o sırada bilgi notları bekler (`SS.holdNotes`).

## Bossun yeri

Boss başı üst çubuğun altında kalacak şekilde durur (`bossFoot`, `game.js`). Kamera deliği çubuğu aşağı iter; yer sabit
sayı olunca uzun boylu bossların yüzü çubuğun arkasında kalmıştı. Takım, kartların arkasına girmeden biraz geri çekilir.
Alanın iki kenarı da ölçülür (`lidNow`): üstte çubuk, altta yükseltme kartları. Parmakla aşağı çekilen takım kartların
üstünde kalır; sabit `H - 165` payı alt çubuklu telefonlarda ninjaları tamamen gizliyordu.
Savaşın yazıları bossun yüzüne değil ayak ucuna gelir (`feet`) ve tek tek görünür: bossun sözü, haber satırı, öfke ve
özel güç yazısı. Üstte yer varsa söz başının üstünde durur; yenilen bossun son sözü hep üsttedir, çünkü ödüller aşağıda
sıralanır. Hasar sayıları üst çubuğun arkasına çıkmaz. Yeni bir boss eklersen başının üstündeki boş satırları `BOSS_AIR`
listesine yaz; hepsini `node tools/tests/bossroom.js` altı ekran boyunda ölçer.

## Pano, diyorama, tezgâh

Bir sayfa nerede geçiyorsa oraya benzer; satır satır kart listesi son çaredir (`ui/pages.css`).

- **İlan panosu** (Görevler, Ninja Yolu görevleri): çatının altında tahta (`.ms-board`), her görev raptiyeli bir kâğıt
  (`.ms-note`), yanında onu isteyen (`ASK`: portre ve tek cümle), bitende kızıl mühür.
- **Diyorama** (Koleksiyon): her diyar kendi zemininden bir sahne (`SS.scene.region`), orada yaşayanlar tahtanın üstünde canlı
  durur; görülmeyen karanlık gölgedir. Dokununca altında kâğıt açılır (`.dx-note`): adı, bir cümle, ilerleme.
- **Tezgâh** (Mağaza): çizgili tente, altında malların dolabı, her malın fiyatı tahtanın altındaki düğmede (`.sh-shelf`); tek
  başına satılanlar üst üste tek dolapta durur (`.sh-good`), vitrindeki paket de onun bir gözüdür (`.mz-show`). Her paketin resmi adının söylediği şeydir (`tools/goods.py`).
- **Kule** (`features/tower.js`): sayfa kulenin kendisidir. Üstteki üç katın her birinde çatı (`kit/tw_eave.png`; muhafız katında
  altın çatı), pencerede o katın boss'u, altta sıradaki oda ve savaş düğmesi. Boss odaya tam cihaz pikseliyle sığdırılır.
- **Dojo salonu** (Sıralama, `tools/hall.py`): sayfa dünya sıralamasıyla başlar. İlk üç, mehtaplı yuvarlak pencerenin önünde lake
  kürsüde canlı durur (kızıl ve altın, siyah ve gümüş, siyah ve bronz; adı ve bölümü basamağın yüzünde), dokununca sevinir;
  4–10 altında ahşap isimlikte (`kit/plate.png`: sıra, yüz, ad, bölüm), kendin kırmızı, sıran daha aşağıdaysa üç noktanın
  altında; sıran kirişte de yazar. Boş basamakta "Boş yer" yazar, uydurma oyuncu konmaz. Basamakların yeri `STEP`'tedir, CSS'teki
  `--st` aynı sayıdır.
- **Takma ad** yazılmaz, seçilir: iki sözcük ve bir sayı, kasa kilidi gibi üç makarada (`.nk`); sözcükler her dilde aynıdır,
  anlamı altında çevrilir. Çevrilmemesi gereken ada `translate="no"` verilir (`features/i18n.js` ona dokunmaz).
- Rekorlar kirişe asılı kâğıttadır; her Doğuş bir bambu, en uzunu altın. Google Play Games satırı sayfanın sonundadır.
- **Maden ve Kumbara**: sayı resmin içinde de görünür. Araba depo doldukça elmasla, kedinin yanı kumbara doldukça koban'la dolar;
  maden seviyeyle değişir (3 seviyede bir fener, 4. seviyede ikinci madenci).
- **Arena**: ringin altında ilan duvarı; her dövüş bir afiştir (`.ar-post`: canlı resim, kural, ödül, düğme). Koşu başlayınca
  takımın altında kum ring açılır (`assets/world/ring.png`, `tools/build_village.py` `ring()`), bitince kapanır; sürü ilk
  saniyeden gelir. Koşu bitince kaptan sahnede, kazanılanlar rafta durur. BAŞLA her ekranda açıkta, madalyonun üstündedir.
- **Ölü düğme yoktur**: gri düğme de dokunuşu alır, sebebini hemen söyler ve titrer (`game.js` `nope`); dokunuşun cevabı
  sıradaki haberlerin önüne geçer (`toast`). Bölümün boss'u başka bir dövüşe engel değildir, kenara çekilip bekler
  (`bossAside`); hak harcanmış dövüş (Kule, haftalık) bitene kadar sürer ve düğme bunu söyler. Sınaması `tools/tests/taps.js`.
- **Nasıl oynanır**: parşömende dokuz adım; her adımın penceresinde anlattığı şeyin kendisi canlı durur (`picture()`).
- **Kâğıtta yazı koyudur** (`#2c1608`), ad kızıl (`#a3283a`); tahtadaki sayı mürekkep, büyükse kâğıt beyazı ve çizgilidir.
- Kâğıdın, konuşma balonunun kuyruğu çizilmiş resimdir (`kit/ks_tail*.png`); `clip-path` ile kesilen kuyruk ince çizgi bırakır.

## Hayvanlar

Yol kenarında her diyarın iki küçük hayvanı yaşar (`features/wildlife.js`, resimleri `tools/wildlife.py`). Mürekkep çizgisi
taşımazlar: canavardan böyle ayrılırlar. Dünyanın derinliğindedirler, önlerindeki ağaç onları örter (`coverThings`). Tanışılmamış
olanın üstünde boş bir kalp durur; dokununca sevinir, kendi sesiyle cevap verir ve Koleksiyon'a girer. Canavar yaklaşınca ya da
boss gelince kaçarlar. Düşük grafikte ve güç tasarrufunda yoktur.

## Yılbaşı

Her yıl 26 Aralık ile 10 Ocak arası (`features/newyear.js`). Dünya aynı kalır, **üstüne kar yağar**: her diyarın ve köyün iki
resminin üstüne aynı yerlere oturan saydam bir kar resmi serilir (`tools/build_winter.py` → `assets/world/*_snow.png`,
`*_fall.png`); kar çatıya, dala, kayaya birikir, yolun ortası ve kapılar açık kalır. Buz Geçidi ile Bulut Tapınağı zaten beyazdır.

- Yol kenarına kadomatsu, mochi, hasır şapkalı kardan adam, fener direği ve bohça gelir (`newyear.png`). Alın bantlı kardan adam
  yalnızca koşan **Kardan ninja**dır: yakalanacak olan süs sanılmasın.
- Sayfanın başı sahnedir: gece, tapınak çanı, tokmağı çeken kaptan. Çan yukarıdan asılıdır, alt satırları üsttekilerden çok
  sallanır; vuruşta saçaktan kar düşer, ses halkaları nokta nokta açılır. Sesi kayıt değil hesaptır (`toll`).
- Vuruşların parası küçük altın çandır (`kit/bell_s.png`): alandaki sayıda, düğmede ve dolap etiketinde aynı resim.
- On altı zarfın hiçbiri ötekine benzemez (dört kâğıt × dört resim); açılan zarfın yerinde içinden çıkan durur.
- Havai fişek her yerde tek motordur (`fireworks`): patlayınca karı kendi rengine boyar.

## Çerçeve

Bütün çerçeveler tek yöntemle çizilir (`ui/hud.css`, "frames"): düz bir dikdörtgen yüzdür, çevresindeki halka ve mürekkep
çizgisi **kutu gölgesidir**. Köşeler bu yüzden kendiliğinden basamaklıdır.

- `--f` yüz, `--h` üst kenar (ışık), `--r` yan kenarlar, `--l` alt kenar (gölge), `--lp` alt dudağın kalınlığı.
- Yeni bir çerçeveli parça için seçiciyi o listeye ekle ve bu değişkenleri ver; yeni `box-shadow` yazma.
- Çerçeve kutunun 2 sanat pikseli dışına taşar; `margin: calc(2*var(--u))` bu yeri tutar.
- Küçük parçalar (çip, çubuk, etiket) yalnızca mürekkep çizgisi taşır.
- `node tools/tests/frames.js` dokuz ekran ölçeğinde her kenarın tam bir sanat pikseli olduğunu ölçer.

Halkanın rengi durumu söyler: gri-mavi sıradan, **altın** alınabilir ya da öne çıkan, **beyaz** takılı/seçili, mor/mavi/altın
nadirlik.

## Renk

| Rol | Belirteç | Ne zaman |
|---|---|---|
| Zemin | `--n0` → `--n4` | Tepsi `n0`, çukur `n1`, satır `n2`, kenar `n3`, ışık `n4` |
| Yazı | `--cot`, `--fg2` | Kâğıt beyazı; sessiz yazı `--fg2` |
| Kazanç | `--ukon` | Ödül, satın alma, hazır, ilerleme |
| Yapılabilir | yeşil düğme | Parası yeten düğme, AL, TAK |
| Tehlike | `--akane` | Boss, kapat, sil, yenildin |
| Elmas | `--asagi` | Elmas fiyatı ve paketleri |
| Ruh, özel | `--fuji` | Doğuş, Ruh Ağacı, Arena |
| Kapak | `.t-blue` … `.t-grey` | Her menünün bir kapak rengi vardır (`openPanel` ikinci değişken) |

Dört yükseltme kartının kendi rengi vardır: Güç kızıl, Hız mavi, Altın kehribar, Doğuş mor.

## Yazı

Shinobi, bu oyunun kendi piksel yazı tipi: 291 karakter, sekiz dil (`tools/font/glyphs-*.txt`). Boyutlar yalnızca
`--t1 … --t5`; `features/nav.js` bunları ekrana göre öyle seçer ki çizilen her harf pikseli tam sayıda cihaz pikseli
olur. Elle `px` ya da `vw` yazma: harfler dişlenir (`node tools/tests/desktop.js` bütün menülerde ölçer). Renkli düğme ve
savaş alanı üstünde yazı beyazdır, `--o` konturu taşır: kontur harfin kendi bir pikselidir (`.1em`), daha kalını harfle
arasında boşluk bırakır.

Sığmayan yazı ara boya küçültülmez, sırayla: bir alt tam boy, düğmenin yan boşluğu, iki satır; yalnızca tek uzun kelime
ara boya iner (`features/polish.js`). Yükseltme kartlarında önce dört resim birlikte küçülür, sonra kalkar
(`features/i18n.js`); kartın değeri bir boy iner (`putV`), afiş başlığı tek satıra sığan en büyük tam boyu alır (`fitTitle`).

Bir satırdaki ad (`.row-card h4`) sütununa sığmazsa bir boy iner: "Reichtumstalisman" yandaki düğmenin altına giriyordu.
Resmi geç yüklenen düğme yeniden ölçülür. Bunların hepsi `features/polish.js` içindedir, elle ayar gerekmez.

Savaş alanına yazılan söz `SS.addText(x, y, 'ZAYIF NOKTA', 'word')` ile çizilir: çevrilir ve kendi yazı tipimizdedir. Bir
cümleyi `<b>` ile bölme: parçalar sözlükte bulunmaz, öteki dillerde Türkçe kalır.

Savaş alanındaki sayılar birbirini örtmez: `addText` boş bir yer arar, yoksa yan yana düşen altınları tek sayıda toplar.
Para biriminin resmi sayının önünde durur (`TICO`). Uzun bir söz (öfke, ikinci aşama) yan düğmelerin altına iner (`banner2`).

## Piksel boyu

Bir resmin pikseli yalnızca şu boylardan biridir; arada bir boy bulanık ya da eğri çizilir.

| Belirteç | Kullanım |
|---|---|
| `--u` | Çerçeveler, `kit/` çizimleri, 24'lük simgeler satırda (`.ico`) |
| `--s` | Küçük simgeler (24'lük simge yazının yanında): `calc(24*var(--s))` |
| `--e` | Arası: kartlardaki simgeler, küçük ödül simgeleri |
| `--b` | Büyük an: yetenek kartı, boss portresi |
| `--sf`, `--sw`, `--sm`, `--sp` | Çerçeve içindeki portre (38), silah (32), madalyadaki yüz ve sol üstteki kendi portren |

`kit/` resimleri `snapImg` ile kendiliğinden `--u` boyundadır; başka boy gerekiyorsa bulunduğu yere `--px` ver. Küçük
fiyat ve ödül için `kit/coin_s.png`, `kit/gem_s.png` kullanılır, büyük altın ve elmas resmi küçültülmez.

Menüdeki tuval (`canvas`) boyunu `SS.dpr()` ile seçer: ekranın yoğunluğu çarpı pencerenin büyütmesi. Savaş alanının `P`
ve `U` ölçüsü menüde kullanılmaz, pencere büyüyünce o da büyür (atış denemesinin zemini PC'de böyle kesilmişti).

## Bakılacak ekranlar

Bir sayfa şu ölçülerde bitmiş sayılır: 440×760 yoğunluk 3 (oyunun sahibinin telefonu), 390×844 (telefon), 390×664 (tarayıcı çubukları arasındaki iPhone), 360×640 (küçük
telefon), 2552×1216 yoğunluk 1 (PC; harfler bir boy büyük, sütun 1,5 kat).

- 740'ın altında üstteki savaş şeridi yerini sayfaya bırakır (`--low`, `ui/sheet.css`); 720'nin altında `html.low` sayfanın
  tepesindeki sahneyi kısaltır. Sayfanın **ana düğmesi** 390×664'te kaydırmadan görünür.
- Sayfa kendini kaydırıyorsa bir bloğun başında durur, sekmeyi ya da düğmeyi ortadan kesmez.
- Kutunun yüksekliği yazıya göre büyür (`min-height`); sabit yükseklik PC'de ve Almancada taşar.

## Parçalar

| Parça | Dosya | Kural |
|---|---|---|
| Yükleme kapıları | `features/boot.css`, `tools/doors.py` | Lake üstüne altın tek resim, ortası ekranın ortası; telefon içteki 200 sütunu, PC hepsini görür. Ölçüleri kendinindir (`#loading`), oyun yüklenirken değişmez |
| Olay karesi | `.side .sbtn` | Resim çerçeveyi doldurur, adı alt kenarda koyu plakada. Kenarda en fazla iki-üç tane |
| Boncuk | `badge.png`, `badge_play.png` | Kırmızı ünlem: bekleyen bir şey var. Kırmızı oynat: reklam izleyince alınır; yerine sözcük ("AD") yazılmaz. Süre, adın plakasında eriyen yeşildir |
| Yaşayan figür | `SS.sprites.alive`, `SS.wild.alive` | Kendi tuvalinde zıplar, atar, yürür; hiçbir karede tuvalin kenarına değmez (kesilir), boss gölgesine basar. `tools/tests/figures.js` denetler |
| Yükseltme kartı | `.ucard`, `.rcard` | Simge, ad, seviye, değer; fiyat kartın düğmesidir |
| Alt çubuk | `.nav` | Dört yer ve ortada madalya. Seçili yer çubuğun **içinde** aydınlanır, dışına taşmaz. Yeni özellik **Köy**'e eklenir |
| Boss madalyası | `.medal`, `medal.png` | 18 ışık bölümün ilerlemesi; menü açıkken boynuzsuz çizilir |
| Tepsi | `.panel`, `.rod`, `.ribbon` | Kapak rengi, iki altın pul arasında ad, sağda kapat |
| Satır, karo | `.row-card`, `.s-tile`, `.lg-day` | Solda resim, ortada ad + tek satır, sağda düğme |
| Sekme | `.dex-tabs` | Tek oluk; seçili olan menünün renginde |
| Pencere | `SS.ask()` | Tarayıcının `confirm`/`prompt` pencereleri kullanılmaz |
| Takım resmi | `features/share.js` | 216×270 sanat pikseli, tek ızgara; harfler tek tek tam piksele oturur. 5 kat büyür (1080×1350), ekranda her pikseli tam sayı cihaz pikselidir. Yeni harf ya da çerçeve de bu ızgarada çizilir |
| Bant, kapı, kart | `ui/moments.css` | Büyük an tek tek gelir; sıraya `SS.flow.request` ile girer. Oyuncunun açtığı sayfanın yerine hiçbir şey geçmez, sayfa kapandıktan 1,6 sn sonra sıra başlar |

## Hareket

- Giriş 0,2–0,45 sn, çıkış daha kısa; yalnızca `transform` ve `opacity`.
- Hazır olan bir şey ara sıra bir kez zıplar; sürekli dönen ya da sallanan bir şey yoktur.
- Kaptanın imzası kesiktir: boss ikiye ayrılır, 50 seride kalabalık beş darbede biçilir (`features/motion.js`).
- `prefers-reduced-motion` her zaman sayılır.
- Merminin izi solarak biter, kesik çizgi ya da nokta dizisi olmaz (`rLine`, `residueFor`).
- Menü açıkken savaş sürer: içindeki sayı, çubuk ve düğme onu izler (Maden, Kumbara, Festival, Ninja Yolu). Elmas fiyatı
  olan düğmeye `data-gem="25"` yaz; elmas yetmeyince soluklaşmasını `features/shop.js` yapar.

## Yapma

- **Ölçüyü pencereden almak.** PC'de oyun ortada bir sütundur: genişlik `var(--uiw)`, `100vw` değil. `getBoundingClientRect`
  büyütülmüş, `offsetTop`/`scrollTop` büyütülmemiş ölçüdür; ikisini toplarken `--uiz`'e böl.
- **Izgara sütununu içindekine bırakmak.** `grid-template-columns:minmax(0,1fr)` yaz: uzun iki düğme yazısı yetenek
  kartlarını beş dilde ekrandan taşırmıştı (`node tools/tests/cut.js`).
- **Ödülü gösterinin sonunda vermek.** Önce kayda yazılır, sandık ve bant yalnızca gösterir.
- **Sayfadan dışarı `window.open` ile çıkmak, `alert`/`confirm`/`prompt` ile sormak.** claude.ai'deki web sürümü ikisini de
  açmaz, düğme boş kalır. Dışarı çıkan düğme gerçek bağlantıdır (`SS.site.link`), soru `SS.ask` ile sorulur.
- **Çerçeveyi parça resimden (`border-image`) ya da `clip-path` ile kesmek.** İlki ölçekli ekranda parça aralarında ince
  çizgi bırakır, ikincisi kenarı yumuşatır.
- **Arayüzü `transform: scale` ile büyütmek.** Geniş pencerede `zoom: var(--uiz)` kullanılır (`html.uiz`).
- **Yuvarlak pencereye küçük kare resim koymak.** Yüz pencereyi doldurur, halka üstüne biner.
- **Büyük yüzeye küçük desen.** Bulanık görünür. Desen isteyen yere sahne koy.
- **`image-rendering: pixelated`'ı yalnızca `<img>`'e vermek.** Kural `html` üzerindedir, orada kalmalı.
- **Üç ya da daha çok basamaklı renk geçişi** (`linear-gradient(A 0 1px, B 0 2px, C 0)`, `transparent, A 14% 86%,
  transparent`, iki ucu da içeride başlayan geçiş). Emülatörün ekran kartı ilkinde donar: oyunsuz, boş bir sayfada bile
  oldu; iki basamaklılar sorunsuz. Keskin şeritleri her biri iki basamaklı katmanlarla kur (`linear-gradient(A 0 1px,
  transparent 0), linear-gradient(B 0 2px, C 0)`), ortada başlayan solmayı resim yap (`kit/fade_*`, `tools/build_ui.py`).
  `node tools/tests/styles.js` yakalar.
- **`background-blend-mode`, `mix-blend-mode`, kaydırılan alanda `mask`, saydam `radial-gradient`, büyük yüzeyde üst üste
  desen.** Eski ekran kartlarını yorar. Işığı resim olarak koy (`lamp*`).
- Türkçe metni genişliği sabit bir yere koyma: Almanca ve Rusça %40 uzar (`node tools/tests/cut.js`).
- Yan düğmelerin arasına sabit pikselli kenar payıyla yazı koyma. Düğmeler sanat pikseliyle büyür (2,75 ve 1,75 ölçekte
  %9-14), haber satırının ilk harfi çerçevenin üstüne binmişti: payı `--u` ile ver ya da düğmeyi ölç (`#toast`, `SS.uiRect`).
- Fiyatı kısa sanma. Google Play oyuncunun kendi parasını yazar: `COP 219.900,00`, `Rp 1.499.000,00`. Yazı ile fiyat
  düğmesi yan yanaysa ve yer kalmıyorsa düğme yazının altına iner (`roomy`, `features/shop.js`). Rafın üstündeki etiket
  tek satıra sığmazsa ikiye bölünür, komşusunun üstüne binmez. Hepsini `node tools/tests/words.js` ölçer.
- Rastgele seçilen bir metni (görev, kart, söz) ekranda görerek deneme; `node tools/tests/texts.js` koddaki her Türkçe
  metnin çevrildiğine bakar.
- Numarayı uzun bir adın arkasına takma; ad kısalır, numara kalır (`#stgName`, `#stgNo`).
- Yeni bir şeye mevcut bir simgeyi verme (`tools/tests/icons.js` yakalar). Para birimi kendi resmini taşır: elmas, altın,
  fener (`kit/lantern_s.png`, `ic_lantern`), Yıldız Taşı (`ic_starstone`), Boss Bileti.
- Değer etiketini (`+%15`) yuvarlak fiyattan hesaplama: mağazadaki fiyattan hesapla, aşağı yuvarla (`monetize.config.js`).
- Aynı `@keyframes` adını iki dosyada kullanma: sonuncusu ötekini ezer.
- Yükselen Güneş ışınları, askerî arma ya da hanedan damgası süs olarak kullanılmaz.

## Simge ve mağaza

- **Simge:** kırmızı lake, sağ üstte altın ay, önünde omuzlarıyla kaptan, turuncu atkısı boynunda (kuyruğu yok). Yuvarlak
  ikonlarda yıldız çizilmez: kesilirdi. Android'in ilk açılış resmi de aynı resimdir (`drawable-nodpi/start_icon.png`), piksel piksel büyük yazılır.
- **Kapak:** aynı lake ve ay, ayın önünde Gök Ejderi, onun önünde kaptan; söz, altın çizgili gece şeridinde.
- **Ekran görüntüleri:** hepsi oyunun kendisinden. Köşe figürleri kenar boşluğunda durur, oyunun çubuğundaki hiçbir yazıyı kapatmaz
  ("Silah"ın S'si kapanınca başka bir kelime okunuyordu). Zayıf nokta görselinde işaret mutlaka görünür.
- Bir kahramanın önüne gelen etki (kalkan, balon, halka) onu kapatmaz: kenarı parlar, içi boş kalır.

## Nereden değişir

`tools/build_world.py`, `tools/build_village.py`, sonra `tools/build_winter.py` (dünya ve kışı) · `tools/build_ui.py` (madalya, halka, küçük çizimler) ·
`tools/tailor.py`, `tools/build_creatures.py` (ninjalar, canavarlar, bosslar) · `tools/cabinet.py` (dolap,
ışıkları, kilit) · `tools/relics.py` (yadigârlar, keseler, dojo) ·
`tools/theatre.py` (tiyatro, Şafak Feneri, pano, tente) · `tools/goods.py` (mağaza paketleri) · `tools/wildlife.py` (hayvanlar) · `tools/music.py` (yeni bölgelerin şarkıları) ·
`tools/kit_icons.txt` (çubuk ve kart simgeleri) · `tools/font/` (harfler) · `ui/hud.css`, `ui/sheet.css`, `ui/moments.css`,
`ui/pages.css`, `features/boot.css` (çerçeve, renk, yerleşim) · `features/nav.js` (yerler, ölçüler) · `features/journey.js` (paylaşım kartı) ·
`tools/build_icon.py`, `tools/build_feature.py`, `tools/store_frame.js` (simge ve mağaza)

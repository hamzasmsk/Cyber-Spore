---
name: Çivit ve İplik
description: Shuriken Squad'ın arayüzü. Boyalı kumaş, sashiko dikişi, kapıda asılı noren.
colors:
  ink: "#0b1322"
  n1: "#14213a"
  n2: "#1d3155"
  n3: "#2a4874"
  n4: "#44709c"
  n5: "#86b7c9"
  cot: "#f7f0dd"
  cot2: "#e3d6b8"
  cot3: "#b9a98a"
  kaki: "#ee7a33"
  ukon: "#f6bd3f"
  akane: "#d5434d"
  matcha: "#7fae3f"
  asagi: "#3f9fb2"
  fuji: "#8f74c9"
typography:
  family: Shinobi
  sizes: ["--t1", "--t2", "--t3", "--t4", "--t5"]
spacing:
  unit: "--u"
---

# Çivit ve İplik

Ninjalar çivit boyalı kumaş giyerdi; menüler de o kumaştan. Panel yamalı bir ceket (boro), bölümün yolu bir iplik,
olay düğmeleri ipte sarkan omamori keseleri, açılış ekranı kapıda asılı iki kanatlı bir perde. Arayüz bir nesnedir:
kumaş, dikiş, ip, tahta çubuk. Cam, neon, parıltı yoktur.

## Dünya

Savaş alanı ve menülerdeki sahneler bu oyun için çizildi: `tools/build_world.py` (beş bölge: zemin şeridi, korular,
kayalıklar, sürpriz yapılar, hava) ve `tools/build_village.py` (köy binaları, meydan, mağara, kule katı, şans kedisi, ruh
ağacı) → `assets/world/`. `features/scenes.js` bunları menülere taşır.

- Dünyadaki hiçbir şeyin mürekkep konturu yoktur; kontur yalnızca ninjalarda ve canavarlardadır. Karakter böyle seçilir.
- Yolun ortası en sakin ve en aydınlık yer; renk kenara doğru derinleşir. Işık hep sol üstten gelir.
- Her sürpriz (fener, kapı, sancak, kar ninjası) kendi açıklığında durur, korunun arkasında kalmaz.
- Bir menünün başı bir sahnedir: takım bulunduğu bölgede durur, köyde binalara dokunulur, yolculuk gerçek bir yoldur.

## Renk

| Rol | Belirteç | Ne zaman |
|---|---|---|
| Zemin | `--ink` → `--n5` | Çividin kaptan kaçıncı kez geçtiği. Panel `n1`, yama `n2`/`n3`, kenar ışığı `n4` |
| Yazı | `--cot`, `--fg2` | Boyanmamış pamuk; sessiz yazı `--fg2` |
| Eylem | `--kaki` | Hurma turuncusu: seçili olan, ilerleyen iplik, kaptanın atkısı |
| Kazanç | `--ukon` | Zerdeçal sarısı: ödül, satın alma, hazır |
| Tehlike | `--akane` | Kökboya kırmızısı: boss, kapat, sil |
| Yapılabilir | `--matcha` | Parası yeten düğme, AL |
| Elmas | `--asagi` | Elmasla ilgili her şey |
| Ruh | `--fuji` | Doğuş, Ruh Ağacı |

Kumaş üstüne yazı için rengin `-t` hali kullanılır (`--akane-t` …). Bir renk tek anlam taşır.

## Yazı

Shinobi, bu oyunun kendi piksel yazı tipi: 289 karakter, sekiz dil (`tools/font/glyphs-*.txt`). Boyutlar yalnızca
`--t1 … --t5`; `features/nav.js` bunları ekrana göre öyle seçer ki çizilen her harf pikseli tam sayıda cihaz pikseli
olur. Elle `px` yazma: harfler dişlenir. Savaş alanındaki rakamlar aynı harflerden atlasa işlenir (`build_glyphs.py`).

## Ölçü

- `--u`: çerçevelerin bir sanat pikseli, `--e`: ince kontur. İkisi de tam cihaz pikseli.
- Kenarlar yuvarlatılmaz, bir piksel basamakla kesilir (`clip-path: var(--cut)`). Yuvarlak olan tek şey madalya ve arma.
- Gölge aşağı düşen tek bir `--ink` basamağıdır; bulanık gölge yoktur.
- Dokunma alanı en az 40 px; satın alma düğmesi satırın sağında, tek satır.

## Parçalar

| Parça | Dosya | Kural |
|---|---|---|
| Kese | `.side .sbtn`, `pouch_*.png` | Kenarda en fazla iki-üç tane. Boss savaşında fitil ipine asılır |
| Alt çubuk | `.nav`, `.medal` | Dört yer ve ortada boss madalyası. Yeni bir özellik çubuğa değil **Köy**'e eklenir (`nav.js` PLACES) |
| Panel | `.panel` | Alttan gelen düz çivit kumaş; tahta çubuk ve kurdele başlık. Bir özellik = bir kurdele rengi |
| Yama satırı, karo | `.row-card`, `.v-tile`, `.s-tile` | Solda resim, ortada ad + tek satır açıklama, sağda düğme |
| Lamba | `lamp*.png`, `spot_*.png` | Kahramanların ya da ürünün arkasındaki ışık havuzu |
| Pencere | `SS.ask()` | Tarayıcının `confirm`/`prompt` pencereleri kullanılmaz |
| Afiş, sandık, kart | `ui/moments.css` | Büyük an tek tek gelir; sıraya `SS.flow.request` ile girer |

## Hareket

- Giriş 0,2–0,45 sn, çıkış daha kısa; yalnızca `transform` ve `opacity`.
- Sallanan kese, fitil kıvılcımı ve iplik akışı dışında sürekli dönen bir şey yoktur.
- Kaptanın imzası kesiktir: boss ikiye ayrılır, 50 seride kalabalık beş darbede biçilir (`features/motion.js`).
- `prefers-reduced-motion` her zaman sayılır.

## Yapma

- **Büyük mavi yüzeye küçük desen.** Bulanık görünür. Panel, çubuk, perde düz renktir; desen isteyen yere sahne koy.
- **`image-rendering: pixelated`'ı yalnızca `<img>`'e vermek.** Zemin ve çerçeve resimleri (`background`, `border-image`) de
  büyütülür; kural `html` üzerindedir, orada kalmalı.
- **`background-blend-mode`, `mix-blend-mode`, kaydırılan alanda `mask`, saydam `radial-gradient`, büyük yüzeyde üst üste
  desen.** Eski ekran kartlarında ve emülatörde çizimi çökertti (Aralık 2026: açılış perdesi ve Takım ekranı). Perdeyi
  `tools/build_ui.py` içinde tek bir hazır karoya boya (`curtain`), ışığı resim olarak koy (`lamp*`).
- Türkçe metni genişliği sabit bir yere koyma: Almanca ve Rusça %40 uzar. `node tools/tests/audit.js sizes de ru` bak.
- Numarayı uzun bir adın arkasına takma; ad kısalır, numara kalır (`#stgName`, `#stgNo`).
- Yeni bir şeye mevcut bir simgeyi verme (`tools/tests/icons.js` yakalar).
- Yükselen Güneş ışınları, askerî arma ya da hanedan damgası süs olarak kullanılmaz.

## Nereden değişir

`tools/build_world.py`, `tools/build_village.py` (dünya) · `tools/build_ui.py` (parçalar) · `tools/kit_icons.txt` (çubuk simgeleri) · `tools/font/` (harfler) ·
`ui/hud.css`, `ui/sheet.css`, `ui/moments.css`, `features/boot.css` (yerleşim) · `features/nav.js` (yerler, ölçüler) ·
`tools/build_icon.py`, `tools/build_feature.py`, `tools/store_frame.js` (simge ve mağaza)

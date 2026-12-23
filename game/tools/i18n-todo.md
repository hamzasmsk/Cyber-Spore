# Çeviri bekleyenler (sahip onaylayınca eklenecek)

Yeni ya da eksik Türkçe metinler. `features/i18n.js` (EN) ve `features/lang/*.js` (es, pt, de, fr, id, ru) dosyalarına girer.

1. `{s} {0}. bölümde açılır` → "{s} opens at stage {0}" (kilitli menüye dokununca; yeni oyuncular görüyor, her dilde Türkçe çıkıyor)
2. `{s} açıldı!` → "{s} unlocked!" (kostüm / kaplama alınca)
3. `{s} açıldı · Kostüm panelinden tak` → "{s} unlocked · equip it in Outfits" (atış izi)
4. `Doğuş ruh verir ({0}. bölümden)` → "Rebirth gives souls (from stage {0})"
5. `Ninja Yolu Premium + {0} seviye` → "Ninja Path Premium + {0} levels" (teşekkür şeridi)
6. Yardım, 2. adım: Türkçesi düzeldi (`… Kartların altındaki x1 / x10 / MAKS ile toplu al.`, düğme artık kartların altında); cümle yeni anahtarla bütün dillere girecek, eski anahtar (`… üstündeki …`) silinecek
7. "Usta" (kostüm ve rütbe) ile "Genel" (ses) İngilizcede aynı kelimeye ("Master") bağlı; öteki dillerde kostümün adı "Gesamt / General / Общая…" oluyor.
   "Genel" için ayrı bir İngilizce anahtar ("Overall") gerekir, "Usta": Meister, Maestro, Maître, Mestre, Ahli, Мастер.
8. Yardım: Türkçesi düzeldi ("Her bölüm 5 aşama ve bir bosstur. …", eskiden yanlışlıkla 4 yazıyordu); cümle yeni anahtarla `features/i18n.js` ve bütün dillere girecek, eski anahtar silinecek

## Ten regions (names shown on the field, in Koleksiyon, on Yolculuk)
- Regions: `Kiraz Bahçesi` · `Mercan Kıyısı` · `Fener Şehri` · `Zehirli Bataklık` · `Bulut Tapınağı`
- Monsters: `Çiçek Perisi` `Minik Daruma` `Tilki Yavrusu` `Şemsiye Hortlağı` `Uçan Koi` · `Kızıl Yengeç` `Deniz Yıldızı` `Balon Balığı` `Denizanası` `Kaplumbağa` · `Kara Kedi` `Hırsız Fare` `Kâğıt Ruhu` `Canlı Çaydanlık` `Gece Kargası` · `Zehir Kurbağası` `Dev Sinek` `Isırgan Çiçek` `Çamur Canavarı` `Salyangoz` · `Fırtına Bulutu` `Rüzgâr Gelinciği` `Rüzgâr Çanı` `Ak Turna` `Taş Aslan Yavrusu`
- Bosses: `Dev Daruma` `Dokuz Kuyruk` `Yengeç Şogun` `Ahtapot Kral` `Gece Kedisi` `Fener Hortlağı` `Üç Başlı Yılan` `Zehir Lotusu` `Gök Ejderi` `Fırtına Efendisi`

## Store pictures
The headlines of the eight pictures changed (`TXT.tr` in tools/store_frame.js, picture 2 to 8: new lands, 24 cards, 25 costumes, the village). The other
seven languages still hold the words for the old set, in the old order: translate them there, then `node tools/store_shots.js` and
`py tools/build_feature.py` (the words of the cover did not change).

## Everything added with 1.1.0
The Turkish texts below live in lists that a script can walk, so the translation step does not have to look for them:

| What | Where |
|---|---|
| Story scenes (44 sentences), speakers | `SS.story.SCENES`, `SS.story.WHO` |
| Boss lines (3 for each of the 20 bosses) | `SS.story.SAYS` |
| Relics (20 names, 20 short tales) and the shelf names | `SS.relics.RELICS`, `SS.relics.SHELF` |
| Six skill cards (name, text): Zehirli Uç, Şans Kedisi, Yaprak Dansı, Köpük Kalkanı, Yıldırım Çağrısı, Yankı | `SS.perks.PERKS` |
| Three ninjas (name, skill): Ayaz, Poyraz, Şifa | `SS.TEAM`, `PERK_TXT` in game.js |
| Costumes, companions, trails | `SS.skins.SKINS`, `SS.journey.PETS` |
| Five award names: Yadigâr Avcısı, Gardırop, Yoldaşlar, Büyük Usta, Hayvan Dostu | `features/achievements.js` |
| 20 animals (name, what is told about it) | `SS.wild.KIND` |
| 51 lines about the monsters | `LORE` in features/collection.js |
| 13 kinds of task and who asks for them (26 sentences) | `TYPES`, `ASK` in features/missions.js |
| Names and texts of the packs | `monetize.config.js`, `PACKS` in features/shop.js |
| One new step of the help page: Yol kenarındaki dostlar | `HELP` in features/settings.js |
| Monsters, bosses, regions | the section above |

Everything else that is new stands on a page: `node tools/tests/i18nscan.js` prints every sentence it meets without a translation
(stages of the shelf pages, offers, boosts, charms, the lantern on Yolculuk). Notes it does not meet: `Fener parçası {0}/{1}`,
`Bu sahne diyarına varınca oynar`, `Geç` (skip a scene; not "late"), `Yeni dost: {s} · kalıcı +%1 altın`, `{s} ile dostluk {0} kalp · kalıcı +%1 altın`,
`Yol kenarındaki hayvanlara dokun: dost olursunuz`, `{0} selam`, `{0} zafer`, `{0} yenildi`, `{0} gün sonra`, `{0}. gün`, `Bu ödülü aldın`,
`Her zaman en iyi silahının x{0} hasarı`, `Bugün {0} hak`, `{0} sa gelir`, `{0} dk gelir`.

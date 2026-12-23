/* Shuriken Squad feature: Koleksiyon (bestiary). Every monster and boss gets a card with its pack portrait.
   Kill milestones give stars (monsters 20 / 500 / 5000 kills, bosses 1 / 5 / 20 wins); every star is a permanent
   +1% gold. Discovering a new monster gives a gem. Requires window.SS. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) { console.warn('collection: SS missing'); return; }
  const save = SS.save;
  if (!save.dex || typeof save.dex !== 'object') save.dex = {};
  const D = save.dex;
  for (const k of ['m', 'b']) if (!D[k] || typeof D[k] !== 'object') D[k] = {};
  if (!Array.isArray(D.unseen)) D.unseen = [];

  const NAMES = {
    Slime3: 'Mavi Balçık', Mushroom: 'Mantarcık', Snake2: 'Yeşil Yılan', Butterfly: 'Kızıl Kelebek',
    Bamboo: 'Bambu Ruhu', KappaGreen: 'Kappa', Racoon: 'Rakun', SpiderRed: 'Kızıl Örümcek', BlueBat: 'Mavi Yarasa',
    Lizard: 'Kertenkele', Mole: 'Köstebek', Reptile2: 'Sürüngen', YellowsBat: 'Sarı Yarasa', Skull: 'Kafatası',
    Slime: 'Buz Balçığı', AxolotBlue: 'Aksolotl', Octopus2: 'Buz Ahtapotu', Eye: 'Göz', SkullBlue: 'Mavi Kafatası',
    Flam: 'Alev', Spirit2: 'Kor Ruhu', Cyclope: 'Tepegöz', Beast2: 'Kara Canavar', LanternRed: 'Fener Ruhu',
    Cicek: 'Çiçek Perisi', Daru: 'Minik Daruma', Kitsu: 'Tilki Yavrusu', Kasa: 'Şemsiye Hortlağı', Koi: 'Uçan Koi',
    Yengec: 'Kızıl Yengeç', Yildiz: 'Deniz Yıldızı', Balon: 'Balon Balığı', Denizana: 'Denizanası', Kaplumba: 'Kaplumbağa',
    Kedi: 'Kara Kedi', Fare: 'Hırsız Fare', Kagit: 'Kâğıt Ruhu', Cayd: 'Canlı Çaydanlık', Karga: 'Gece Kargası',
    Zehirk: 'Zehir Kurbağası', Sinek: 'Dev Sinek', Isirgan: 'Isırgan Çiçek', Camur: 'Çamur Canavarı', Salya: 'Salyangoz',
    Bulutcuk: 'Fırtına Bulutu', Gelin: 'Rüzgâr Gelinciği', Can: 'Rüzgâr Çanı', Turna: 'Ak Turna', Aslan: 'Taş Aslan Yavrusu',
    GoldRacoon: 'Altın Rakun',
  };
  const M_STEPS = [20, 500, 5000], B_STEPS = [1, 5, 20];   // ~9000 kills an hour: monster stars over days, not hours
  const starsOf = (n, steps) => steps.filter(s => n >= s).length;
  const allMon = () => SS.BIOMES.flatMap(b => b.pool).concat(['GoldRacoon']);
  const allBoss = () => SS.BIOMES.flatMap(b => b.bosses);
  const totalStars = () => allMon().reduce((a, k) => a + starsOf(D.m[k] || 0, M_STEPS), 0) + allBoss().reduce((a, k) => a + starsOf(D.b[k] || 0, B_STEPS), 0);
  const maxStars = () => (allMon().length + allBoss().length) * 3;
  let bonusCache = 1, cacheT = 0;
  SS.MODS.money.push(() => { const now = performance.now(); if (now - cacheT > 1000) { cacheT = now; bonusCache = 1 + totalStars() * 0.01; } return bonusCache; });

  // quiet by design: a new monster drops its gem right where it fell and a star only lights the Koleksiyon dot;
  // a toast every few seconds about the album drowned out the messages that matter
  function bump(map, key, steps, label, e) {
    const before = map[key] || 0, after = before + 1; map[key] = after;
    if (before === 0) {
      if (map === D.m) { save.gems += 1; if (e && SS.addText) SS.addText(e.x, e.y - 24 * SS.P, '+1', 'gem'); SS.sfx('gem', 0); }
      if (!D.unseen.includes(key)) D.unseen.push(key);
    }
    if (starsOf(after, steps) > starsOf(before, steps)) { cacheT = 0; if (!D.unseen.includes(key)) D.unseen.push(key); if (map === D.b && !(SS.loot && SS.loot('ic_star', `${label} ★${starsOf(after, steps)}`))) SS.toast(`${label} ★${starsOf(after, steps)} · kalıcı +%1 altın`); }
    paintDot();
  }
  SS.HOOKS.kill.push(e => { if (e && e.type) bump(D.m, e.type, M_STEPS, NAMES[e.type] || e.type, e); });
  SS.HOOKS.bossWin.push(b => { if (b && b.key) bump(D.b, b.key, B_STEPS, (SS.BOSSES[b.key] || {}).name || b.key); });

  const btn = SS.addSideButton({ side: 'left', label: 'Koleksiyon', icon: 'assets/ui/ic_book.png', color: 'blue', id: 'dexBtn', onClick: () => open() });
  function paintDot() { btn.classList.toggle('notify', D.unseen.length > 0 || !!(SS.relics && SS.relics.unseen)); }

  // ---------------- the page: every land is a small stage of its own ground, and who lives there stands on its plank.
  // Whoever was not met is a dark shape. A tap opens a note about that one: what it is like, how many, the next star.
  const LORE = {
    Slime3: 'Her yağmurdan sonra iki tane olur.', Mushroom: 'Şapkasını kimseye ödünç vermez.', Snake2: 'Bambu taklidi yapar. Tıslamasa inanırsın.', Butterfly: 'Peşinden giden yolunu kaybeder.',
    Cicek: 'Koparılan her çiçeği tek tek sayar.', Daru: 'İtersen kalkar. Yine it, yine kalkar.', Kitsu: 'Ateş atmayı dün öğrendi, duramıyor.', Kasa: 'Yüz yıl unutulan şemsiye yürümeye başlar.', Koi: 'Şelaleyi tırmandı, durmayı unuttu.',
    Bamboo: 'Günde bir boğum uzar, her boğumda huysuzlaşır.', KappaGreen: 'Eğilip selam ver. O da eğilir, başındaki su dökülür.', Racoon: 'Cebinde üç anahtar var, hiçbiri onun değil.', SpiderRed: 'Ağını yola kurar, sonra yolu kapattın diye kızar.', BlueBat: 'Baş aşağı uyur, baş aşağı uyanır.',
    Yengec: 'Yan yan yaklaşır ki niyeti anlaşılmasın.', Yildiz: 'Beş kolu var, beşi de ayrı yöne gitmek ister.', Balon: 'Kızınca şişer. Hep kızgındır.', Denizana: 'Kemiği yok, beyni yok, acelesi de yok.', Kaplumba: 'Yarışı kazandığı günü hâlâ anlatıyor.',
    Lizard: 'Kuyruğunu bırakıp kaçar, sonra geri ister.', Mole: 'Gündüzü yalnızca duymuş.', Reptile2: 'Bir taşın üstünde üç gün kıpırdamadan durur.', YellowsBat: 'Güneşte uçan tek yarasa. Gözlük arıyor.', Skull: 'Gövdesini aramaya çıktı, buldu, beğenmedi.',
    Kedi: 'Dokuz canı var, yedisini balıkçıda harcadı.', Fare: 'Kilitli kapı ona davetiyedir.', Kagit: 'Yırtık bir kapıdan uçtu. Yağmuru hiç sevmez.', Cayd: 'Sinirlenince kaynar, sakinleşince çay ikram eder.', Karga: 'Parlayan her şeyi toplar, sonra yerini unutur.',
    Slime: 'Dokunan yapışır. Dilinle sakın deneme.', AxolotBlue: 'Kopan kolu bir haftada yenilenir, gülüşü hiç gitmez.', Octopus2: 'Eldivenlerini örmesi bütün kış sürer.', Eye: 'Göz kırpmama yarışını hiç kaybetmedi.', SkullBlue: 'Üşümez ama dişleri takırdar.',
    Zehirk: 'Öpersen prens olmaz, doktor gerekir.', Sinek: 'Kulağının dibinde vızıldamak için saatlerce bekler.', Isirgan: 'Koklamak isteyeni ısırır.', Camur: 'Çizmeni alır, geri vermez.', Salya: 'Dün yola çıktı, yarın burada olur.',
    Flam: 'Üflersen büyür. Üfleme.', Spirit2: 'Sönen ocakların sıcağını toplar.', Cyclope: 'Tek gözü var, onu da hep sana diker.', Beast2: 'Homurtusunu duyan gök gürlüyor sanır.', LanternRed: 'İçindeki mum yüz yıldır bitmedi.',
    Bulutcuk: 'Küçük bir bulut, büyük bir öfke.', Gelin: 'Rüzgârla yarışır, rüzgâr hile yapar.', Can: 'Yalnızca bela gelirken çalar.', Turna: 'Bin turna katlayan dilek tutar. Bu, bininci.', Aslan: 'Tapınak kapısını bekler, topunu kimseye vermez.',
    GoldRacoon: 'Çantası senden ağır. Yakalarsan paylaşır.',
  };
  let tab = 'm', look = null;
  const px = v => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(v)) || 2;
  const many = (k, boss) => (boss ? D.b : D.m)[k] || 0, starRow = (n, c) => `<span class="${c}">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
  function note(k, boss, met) {
    const n = many(k, boss), steps = boss ? B_STEPS : M_STEPS, st = starsOf(n, steps), to = steps[st];
    if (!n) return SS.el(`<div class="dx-note no"><b>???</b><p>${met ? 'Bu diyarda bir yerde saklanıyor.' : 'Bu diyara varınca karşına çıkar.'}</p></div>`);
    const say = boss && SS.story && SS.story.SAYS[k], L = boss && SS.relics && SS.relics.RELICS[k] ? SS.relics : null, has = L && L.lv(k) > 0;
    const e = SS.el(`<div class="dx-note"><div class="dx-who"><b>${(boss ? (SS.BOSSES[k] || {}).name : NAMES[k]) || k}</b>${starRow(st, 'stars')}</div>${boss ? (say ? `<p><q>${say[0]}</q></p>` : '') : `<p>${LORE[k] || ''}</p>`}
      <div class="dx-bar"><i style="width:${to ? Math.round(n / to * 100) : 100}%"></i><span>${SS.fmt(n)}${to ? ` / ${SS.fmt(to)}` : ''} ${boss ? 'zafer' : 'yenildi'}</span></div>
      ${L ? `<button class="dx-rl ${has ? '' : 'no'}"><img src="assets/ui/rl_${k}.png" alt=""><span>${has ? L.nameOf(k) : 'Yadigârı henüz bulunmadı'}</span></button>` : ''}</div>`);
    const r = e.querySelector('.dx-rl'); if (r) r.onclick = () => { SS.sfx('click'); L.show(k); };
    return e;
  }
  function land(body, keys, boss, bio, i, pick) {
    const met = !bio || i < SS.regionNo(save.best || 1), got = keys.reduce((a, k) => a + starsOf(many(k, boss), boss ? B_STEPS : M_STEPS), 0), sec = SS.el(`<section class="dx ${boss ? 'boss' : ''} ${met ? '' : 'far'}"></section>`); body.appendChild(sec);
    const fig = k => SS.sprites.alive((boss ? 'b:' : 'm:') + k, many(k, boss) ? 'wall' : 'shade', px(boss ? '--e' : '--b'));
    SS.cabinet.rows(sec, keys.map(k => ({ id: k, name: many(k, boss) ? (boss ? SS.BOSSES[k].name : NAMES[k]) : '???', light: 'dim', cls: D.unseen.includes(k) ? 'new' : '', put: b => b.appendChild(fig(k)), tag: starRow(starsOf(many(k, boss), boss ? B_STEPS : M_STEPS), 'dx-st') })), (k, e) => pick(k, e, sec, met), keys.length);
    const row = sec.querySelector('.cab-row'); row.appendChild(SS.el(`<b class="jm-sign dx-sign g-${bio ? bio.ground : 'rare'}">${bio ? bio.name : 'Nadir'}</b>`)); row.appendChild(SS.el(`<span class="dx-cnt"><i></i>${got} / ${keys.length * 3}</span>`));
    if (boss) row.querySelectorAll('.cab-n').forEach(e => { const f = SS.AF[`b_${e.dataset.id}_0`]; if (f) e.style.flexGrow = f[2]; });   // each as wide as it is
    const paint = () => SS.scene.region(row, { bi: bio ? i : SS.BIOMES.indexOf(SS.biome()), rare: met && !boss, rareX: 0, top: met ? 0.2 : 0.8, low: met ? 0.02 : 0.72, tint: bio ? '' : 'rgba(96,62,6,.42)' }); if (SS.scene) SS.cabinet.near(row, paint);
    return sec;
  }
  function open(at) {
    if (at) tab = at;
    SS.openPanel('Koleksiyon', 'blue', body => {
      const rn = SS.relics ? SS.relics.unseen : 0;
      const tabs = SS.el(`<div class="dex-tabs"><button class="btn ${tab === 'm' ? 'blue' : 'grey'}" data-t="m">Canavarlar</button><button class="btn ${tab === 'b' ? 'red' : 'grey'}" data-t="b">Bosslar</button>${SS.relics ? `<button class="btn ${tab === 'r' ? 'yellow' : 'grey'}" data-t="r">Yadigârlar${rn && tab !== 'r' ? `<i>${rn}</i>` : ''}</button>` : ''}</div>`);
      tabs.querySelectorAll('button').forEach(b => b.onclick = () => { if (tab === b.dataset.t) return; SS.sfx('tick', 0); tab = b.dataset.t; open(); });
      body.appendChild(tabs);
      if (tab === 'r' && SS.relics) { SS.relics.build(body); paintDot(); return; }
      const ts = totalStars(), ms = maxStars(), boss = tab === 'b', root = SS.el('<div class="dx-page"></div>'), all = boss ? allBoss() : allMon();
      body.appendChild(SS.el(`<div class="dx-sum"><i></i><b>${ts}</b><span>/ ${ms} yıldız</span><em>+%${ts} altın</em><div class="pbar"><i style="width:${Math.round(ts / ms * 100)}%"></i></div></div>`)); body.appendChild(root);
      let open1 = null; const pick = (k, e, sec, met, quiet) => {
        look = k; if (!quiet) SS.sfx('tick', 0); SS.cabinet.mark(root, k); e.classList.remove('new'); const n = note(k, boss, met); if (open1) open1.remove(); sec.appendChild(open1 = n); if (!quiet) n.classList.add('in');
        const a = e.getBoundingClientRect(), b = sec.getBoundingClientRect(), z = b.width / (sec.offsetWidth || 1) || 1; n.style.setProperty('--tail', Math.round((a.left + a.width / 2 - b.left) / z) + 'px');
        if (!quiet) { const pb = document.getElementById('pBody'), r = n.getBoundingClientRect(), c = pb.getBoundingClientRect(); if (r.bottom > c.bottom - 60) pb.scrollBy({ top: (r.bottom - c.bottom) / z + 90, behavior: 'smooth' }); }
      };
      const secs = SS.BIOMES.map((bio, i) => land(root, boss ? bio.bosses : bio.pool, boss, bio, i, pick)); if (!boss) secs.push(land(root, ['GoldRacoon'], false, null, 0, pick));
      root.appendChild(SS.el(`<p class="big-note">${boss ? 'Boss yıldızları: 1 · 5 · 20 zafer' : 'Canavar yıldızları: 20 · 500 · 5000 yenme'}. Her yıldız kalıcı +%1 altın.</p>`));
      // the note opens on the newest one, else on the one looked at last, else on the first that was met
      const fresh = D.unseen.filter(k => all.includes(k)), sel = fresh[fresh.length - 1] || (all.includes(look) && look) || all.find(k => many(k, boss)) || all[0], at0 = [...root.querySelectorAll('.cab-n')].find(e => e.dataset.id === sel);
      const settle = () => { if (!at0 || !at0.isConnected) return; const sec = at0.closest('.dx'); pick(sel, at0, sec, !sec.classList.contains('far'), true); if (fresh.length && sec !== secs[0]) { const pb = document.getElementById('pBody'); pb.scrollTop = Math.max(0, sec.offsetTop - 8); } }; requestAnimationFrame(settle);
      D.unseen = D.unseen.filter(k => !all.includes(k)); paintDot(); SS.persist();   // what this tab shows is no longer new
    });
  }
  paintDot();
  SS.collection = { open, totalStars, dot: paintDot };
})();

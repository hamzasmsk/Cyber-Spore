/* Shuriken Squad — Yadigârlar: what the twenty bosses leave behind (pictures: tools/relics.py).
   - A beaten boss of the road may drop its relic; the same relic again raises it, up to level 5. Every miss makes the
     next try likelier, and the very first relic is certain. They stay through a rebirth.
   - They stand in a cabinet of five shelves (Koleksiyon, third tab). A full shelf gives a lasting bonus and a costume
     for the captain, the whole cabinet the Shogun's. Nothing here is ever sold.
   SS.relics.build(body) draws the cabinet, SS.relics.open() shows it. Load after cabinet.js, collection.js and skins.js. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) return;
  const save = SS.save, MAX = 5;
  // what one level gives, and how it is said
  const KIND = {
    dmg: [0.04, l => `+%${4 * l} hasar`], money: [0.06, l => `+%${6 * l} altın`], rate: [0.02, l => `+%${2 * l} atış hızı`], hp: [0.05, l => `+%${5 * l} takım canı`],
    taken: [0.02, l => `-%${2 * l} alınan hasar`], boss: [0.05, l => `+%${5 * l} boss hasarı`], crit: [0.01, l => `+%${l} kritik şansı`], critDmg: [0.15, l => `+%${15 * l} kritik hasarı`],
    treasure: [0.01, l => `+%${l} hazine canavarı şansı`],
  };
  const RELICS = {
    GiantSlime2: ['Balçık Kavanozu', 'money', 'Kapağını açma. İçindeki hâlâ uyanık.'],
    GiantFrog: ['Nilüfer Tacı', 'hp', 'Bataklık Kralı uyurken bile çıkarmazdı.'],
    Daruma: ['Dilek Daruması', 'crit', 'Bir gözü boyalı. Dileğin olunca öbürünü de boya.'],
    Kyubi: ['Tilki Maskesi', 'rate', 'Takan herkes nedense gülümsemeye başlıyor.'],
    GiantBamboo: ['Yeşim Bambu', 'dmg', 'Taştan oyulmuş ama her bahar bir parmak uzuyor.'],
    GiantRacoon: ['Ayı Pençesi', 'boss', 'Kızıl Ayı yenilince kendi eliyle verdi.'],
    Heike: ['Şogun Miğferi', 'taken', 'Kulağına tutarsan içinden deniz sesi gelir.'],
    Kraken: ['Batık Taç', 'money', 'Üç krallık battı, taç her seferinde kıyıya vurdu.'],
    DemonCyclop: ['Kızıl Göz', 'critDmg', 'Rafta dururken bile seni izliyor.'],
    GiantRacoonGold: ['Altın Çan', 'treasure', 'Çaldığında yakındaki bütün keseler şıngırdar.'],
    Nekomata: ['Gümüş Çıngırak', 'rate', 'Sesini duyduysan kedi çoktan arkandadır.'],
    Hortlak: ['Sönmeyen Fener', 'dmg', 'Rüzgâr denedi, yağmur denedi. Hâlâ yanıyor.'],
    GiantSpirit: ['Buzdan Kalp', 'hp', 'Avucunda erimez, biraz üşütür.'],
    TenguBlue: ['Tüy Yelpazesi', 'rate', 'Bir sallarsan esinti, iki sallarsan fırtına.'],
    Orochi: ['Diş Hançer', 'boss', 'Yılanın üç başından biri onu hâlâ arıyor.'],
    Lotus: ['Kara Lotus', 'taken', 'Camı kaldırma, kokusu uyutur.'],
    GiantFlam: ['Sönmez Kor', 'dmg', 'Kül Diyarı\'nda yanan ilk ateşten kaldı.'],
    TenguRed: ['Tengu Yüzü', 'critDmg', 'Öfkesi maskenin içinde kalmış.'],
    Ryu: ['Ejder İncisi', 'crit', 'İçine bakınca küçük bir gökyüzü görünür.'],
    Raiden: ['Fırtına Davulu', 'dmg', 'Bir kez vur, gerisini gök tamamlar.'],
  };
  const SHELF = [
    { name: 'Vadi Rafı', set: ['GiantSlime2', 'GiantFrog', 'Daruma', 'Kyubi'], skin: 'FoxMask' },
    { name: 'Kıyı Rafı', set: ['GiantBamboo', 'GiantRacoon', 'Heike', 'Kraken'], skin: 'CoralSam' },
    { name: 'Fener Rafı', set: ['DemonCyclop', 'GiantRacoonGold', 'Nekomata', 'Hortlak'], skin: 'NightCat' },
    { name: 'Buz Rafı', set: ['GiantSpirit', 'TenguBlue', 'Orochi', 'Lotus'], skin: 'SnakeSha' },
    { name: 'Gök Rafı', set: ['GiantFlam', 'TenguRed', 'Ryu', 'Raiden'], skin: 'StormMonk' },
  ];
  const ALL = SHELF.flatMap(s => s.set), CROWN = 'Shogun';
  if (!save.relic || typeof save.relic !== 'object') save.relic = {};
  const D = save.relic;
  for (const k of ['lv', 'miss']) if (!D[k] || typeof D[k] !== 'object') D[k] = {};
  if (!Array.isArray(D.unseen)) D.unseen = [];
  const lv = k => Math.max(0, Math.min(MAX, D.lv[k] || 0)), count = () => ALL.filter(k => lv(k) > 0).length;
  const full = s => s.set.every(k => lv(k) > 0), shelves = () => SHELF.filter(full).length;
  const text = (k, l = lv(k)) => KIND[RELICS[k][1]][1](l);
  const nameOf = k => RELICS[k][0], bossOf = k => (SS.BOSSES[k] || {}).name || k;

  // ---------------- what they do
  const sum = kind => { let n = 0; for (const k of ALL) if (RELICS[k][1] === kind) n += lv(k); return n * KIND[kind][0]; };
  let S = {}; const count2 = () => { S = {}; for (const k of Object.keys(KIND)) S[k] = sum(k); S.full = shelves(); }; count2();
  const M = SS.MODS;
  M.dmg.push(() => (1 + S.dmg) * (1 + 0.1 * S.full)); M.money.push(() => (1 + S.money) * (1 + 0.1 * S.full));
  for (const k of ['rate', 'hp', 'boss']) M[k].push(() => 1 + S[k]);
  M.taken.push(() => 1 - S.taken); for (const k of ['crit', 'critDmg', 'treasure']) M[k].push(() => S[k]);

  // ---------------- finding one
  const ready = () => !SS.unlocked || SS.unlocked('dexBtn');
  const chance = k => { const l = lv(k); if (l >= MAX) return 0; if (!count()) return 1; return Math.min(1, (l ? 0.16 : 0.34) + (l ? 0.04 : 0.13) * (D.miss[k] || 0)); };
  function gain(k) {
    const l = Math.min(MAX, lv(k) + 1), before = SHELF.filter(full); D.lv[k] = l; D.miss[k] = 0; if (!D.unseen.includes(k)) D.unseen.push(k);
    count2(); prizes(); const shelf = SHELF.find(s => full(s) && !before.includes(s)); if (SS.squad) SS.squad.maxHp = SS.sqMaxHp();
    SS.persist(); SS.refreshUI(); if (SS.collection) SS.collection.dot(); return { l, shelf };
  }
  // the costumes a full shelf opens (also for a save from before a costume was added)
  function prizes() {
    count2(); const own = save.skins && save.skins.owned; if (!own) return;
    for (const s of SHELF) if (full(s)) own[s.skin] = true; if (count() === ALL.length) own[CROWN] = true;
  }
  SS.HOOKS.bossWin.push(b => {
    const k = b && b.key; if (!RELICS[k] || !ready()) return;
    if (Math.random() >= chance(k)) { if (lv(k) < MAX) D.miss[k] = (D.miss[k] || 0) + 1; return; }
    const { l, shelf } = gain(k);
    if (l > 1 && !shelf) { const say = `${SS.t(nameOf(k))} ${SS.t('Sv.' + l)}`; setTimeout(() => { if (!(SS.loot && SS.loot('rl_' + k, say))) SS.toast(say); }, 1150); return; }
    const show = () => found(k, shelf); if (SS.flow) SS.flow.request('relic_' + k, show, 0, false); else setTimeout(show, 3600);
  });
  // a new one: it rises out of the light on the band the game's announcements stand on; a tap goes to the cabinet
  function found(k, shelf) {
    const old = document.querySelector('.rl-found'); if (old) old.remove();
    const e = SS.el(`<button class="rl-found"><span class="rl-light"></span><img class="rl-pic" src="assets/ui/rl_${k}.png" alt=""><span class="rl-band"><small>${shelf ? `${shelf.name} tamamlandı` : 'Yadigâr bulundu'}</small><b>${nameOf(k)}</b><em>${text(k, 1)}${shelf ? ' · yeni kostüm!' : ''}</em></span></button>`);
    let off = 0; const out = () => { clearTimeout(off); e.classList.add('out'); setTimeout(() => e.remove(), 260); if (SS.flow) SS.flow.mark(); };
    e.onclick = () => { out(); look = k; SS.sfx('click'); open(); };
    document.getElementById('ui').appendChild(e); SS.sfx('win', 0); setTimeout(() => SS.sfx('bonus', 0), 260);
    const L = SS.leader; if (L) { SS.vfx('ring', 'gold', L.x, L.y - 8 * SS.P, 1.5, 0.5); }
    off = setTimeout(out, 5200);
  }

  // ---------------- the cabinet (features/cabinet.js)
  let look = null;
  const pips = l => `<span class="cab-pips">${[...Array(MAX)].map((_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span>`;
  function view(k) {
    const l = lv(k), got = l > 0;
    return SS.el(`<div class="cab-stage l-${got ? 'violet' : 'slate'} ${got ? '' : 'no'}"><div class="cab-big"><img src="assets/ui/rl_${k}.png" alt=""></div><div class="cab-info"><b>${got ? nameOf(k) : '???'}</b>${pips(l)}<p>${got ? RELICS[k][2] : `${bossOf(k)} saklıyor. Onu yendikçe düşme şansı artar.`}</p>
      ${got ? `<div class="cab-now"><span>${text(k)}</span>${l < MAX ? `<i></i><span class="next">${text(k, l + 1)}</span>` : '<span class="top">En üst seviye</span>'}</div>` : ''}</div></div>`);
  }
  function build(body) {
    const n = count(), last = D.unseen[D.unseen.length - 1], sel = RELICS[look] ? look : last || ALL.find(k => lv(k)) || ALL[0], root = SS.el('<div class="rl-page"></div>'); body.appendChild(root);
    const fresh = new Set(D.unseen); D.unseen = [];
    let stage = view(sel); root.appendChild(stage);
    const pick = (k, el) => { look = k; el.classList.remove('new'); SS.sfx('tick', 0); const v = view(k); stage.replaceWith(v); stage = v; SS.cabinet.mark(root, k); const pb = document.getElementById('pBody'); if (stage.offsetTop < pb.scrollTop) pb.scrollTo({ top: Math.max(0, stage.offsetTop - 6), behavior: 'smooth' }); };
    root.appendChild(SS.el(`<div class="rl-sum"><span><b>${n}</b> / ${ALL.length} yadigâr</span><span>Dolu raf: <b>${S.full}</b> / ${SHELF.length}</span></div>`));
    for (const s of SHELF) {
      const have = s.set.filter(k => lv(k)).length, done = have === s.set.length, sk = SS.skins && SS.skins.byId(s.skin), box = SS.el('<div></div>'); root.appendChild(box);
      SS.cabinet.rows(box, s.set.map(k => ({ id: k, name: lv(k) ? nameOf(k) : '???', img: 'rl_' + k, light: lv(k) ? 'violet' : 'slate', cls: (lv(k) ? '' : 'no') + (fresh.has(k) ? ' new' : ''), tag: pips(lv(k)) })), pick, 4, { title: s.name, note: `${have} / ${s.set.length}` });
      box.appendChild(SS.el(`<div class="rl-prize ${done ? 'done' : ''}"><span class="rl-face"><img src="assets/ui/face_${s.skin}.png" alt=""></span><p><b>${sk ? sk.name : ''}</b>${done ? 'Raf dolu: +%10 hasar ve altın' : 'Raf dolunca kostüm ve +%10 hasar, altın'}</p>${done ? '<button class="btn green">Giy</button>' : '<i class="rl-key"></i>'}</div>`));
      const w = box.querySelector('.btn'); if (w) w.onclick = () => { SS.sfx('click'); SS.skins.show(s.skin); };
    }
    const all = n === ALL.length, cs = SS.skins && SS.skins.byId(CROWN);
    root.appendChild(SS.el(`<div class="rl-prize crown ${all ? 'done' : ''}"><span class="rl-face"><img src="assets/ui/face_${CROWN}.png" alt=""></span><p><b>${cs ? cs.name : ''}</b>${all ? 'Bütün yadigârlar burada, kostüm senin.' : 'Yirmi yadigârın hepsini toplayana verilir'}</p>${all ? '' : '<i class="rl-key"></i>'}</div>`));
    SS.cabinet.mark(root, sel); SS.persist();
  }
  function open() { if (SS.collection) SS.collection.open('r'); }
  prizes();
  SS.relics = { RELICS, SHELF, ALL, MAX, CROWN, lv, count, shelves, full, chance, gain, found, build, open, text, nameOf, prizes, get unseen() { return D.unseen.length; }, show: k => { look = k; open(); } };
})();

/* Shuriken Squad feature: Fener Festivali — a weekend event (Friday 00:00 → Monday 00:00, local time).
   While it runs, enemies drop lanterns (Fener): a few % of kills, every elite, treasure monsters and bosses.
   Lanterns buy limited items in the festival shop, including the festival-only costume. Lanterns never expire,
   item stocks refill each festival. Opened from its own button at the right of the field (features/nav.js). */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) { console.warn('events: SS missing'); return; }
  const save = SS.save;
  if (!save.ev || typeof save.ev !== 'object') save.ev = { fen: 0, key: '', bought: {}, seen: '' };
  const E = save.ev;
  const ICON = 'assets/ui/ic_lantern.png', COIN = 'assets/ui/kit/lantern_s.png';   // its button and head, and the price of things
  const CK = SS.clock;
  for (const k of ['key', 'seen']) if (E[k] && !/^(\d|test)/.test(E[k])) { const t = Date.parse(E[k]); E[k] = t ? CK.dayStr(CK.dayNo(t)) : ''; }   // older saves kept "Fri Dec 18 2026"
  // festival window: this weekend (Fri-Sun) on the game's clock; key = the Friday's date
  function window_() {
    const n = CK.dayNo(), wd = n - CK.monday(n);   // 0 Mon ... 4 Fri 5 Sat 6 Sun
    if (wd < 4) return null;
    return { key: CK.dayStr(n - wd + 4), end: SS.now() + CK.midnight() + (6 - wd) * 864e5 };
  }
  const active = () => !!window_() || !!SS.forceEvent;
  const cur = () => window_() || { key: 'test', end: SS.now() + 864e5 };
  // the stock is refilled by a LATER festival only (another date is not enough: the date could be set back and forth)
  function sync() { if (!active()) return; const w = cur(); if (w.key === 'test' ? E.key !== 'test' : CK.ok && CK.dayOf(w.key) > CK.dayOf(E.key)) { E.key = w.key; E.bought = {}; } }
  const ITEMS = [
    { id: 'skin', light: 'red', name: 'Fener Prensesi', txt: 'Festivale özel kostüm · +%6 hasar · +%6 altın', img: 'face_Princess', cost: 400, stock: 1, give: () => { const K = save.skins; K.owned.Princess = true; SS.banner('YENİ KOSTÜM!', 'Fener Prensesi', 'win'); } },
    { id: 'moon', light: 'violet', name: 'Gece Hilali', txt: 'Festivale özel efekt kaplaması · her silahta', img: 'fxi_moon', cost: 300, stock: 1, give: () => SS.fxskins && SS.fxskins.give('moon') },
    { id: 'star', light: 'blue', name: 'Yıldız Taşı', txt: 'Silah yıldızı için', img: 'ic_starstone', cost: 60, stock: 3, give: () => { save.inv.star = (save.inv.star || 0) + 1; } },
    { id: 'scroll', light: 'amber', name: '2 Parşömen', txt: 'Rastgele bir ninjaya', img: 'ic_scroll', cost: 40, stock: 5, give: () => SS.giveScroll(2) },
    { id: 'rapid', light: 'blue', name: '30 dk Hızlı Ateş', txt: 'Takım daha hızlı atar', img: 'ic_rapid', cost: 30, stock: 5, give: () => { const b = save.boost = save.boost || {}; b.rateEnd = Math.max(SS.now(), b.rateEnd || 0) + 30 * 60000; } },
    { id: 'ticket', light: 'red', name: 'Boss Bileti', txt: '+15 sn ya da +1 Kule hakkı', img: 'ic_ticket', cost: 30, stock: 5, give: () => { save.inv.ticket = (save.inv.ticket || 0) + 1; } },
    { id: 'gems', light: 'blue', name: '40 Elmas', txt: '', img: 'gem_big', cost: 80, stock: 3, give: () => { save.gems += 40; } },
  ];
  if (SS.skins && !SS.skins.byId('Princess')) SS.skins.SKINS.push({ id: 'Princess', name: 'Fener Prensesi', cost: 0, event: 'Fener Festivali mağazası', bonus: { dmg: 1.06, money: 1.06 }, desc: '+%6 hasar · +%6 altın' });

  function drop(n, x, y) {
    if (!active()) return;
    E.fen += n; SS.addText(x, y, '+' + n, 'fen'); fresh();
  }
  SS.HOOKS.kill.push(e => {
    if (!active() || !e) return;
    const n = e.treasure ? 5 : e.elite ? (Math.random() < 0.3 ? 1 : 0) : Math.random() < 0.006 ? 1 : 0;   // ~550 an hour: the shop lasts the weekend
    if (n) drop(n, e.x, e.y - 30 * SS.P);
  });
  SS.HOOKS.bossWin.push(b => { if (b) drop(3, b.x, b.y - 60 * SS.P); });
  SS.HOOKS.tower.push(() => { const L = SS.leader; if (L) drop(5, L.x, L.y - 30 * SS.P); });

  const left = () => { const ms = cur().end - SS.now(), h = Math.floor(ms / 3.6e6); return h >= 24 ? `${Math.floor(h / 24)}g ${h % 24}sa` : `${h}sa ${Math.floor(ms % 3.6e6 / 6e4)}dk`; };
  const sold = it => (E.bought[it.id] || 0) >= it.stock || (it.id === 'skin' && save.skins && save.skins.owned && save.skins.owned.Princess) || (it.id === 'moon' && SS.fxskins && SS.fxskins.owned('moon'));
  const about = () => `Bitişe ${left()} · düşmanlar, elitler, hazine ve bosslar fener düşürür`;
  function buy(it) {
    if (!active()) { SS.sfx('no'); SS.closePanel(); SS.toast('Fener Festivali her hafta sonu gelir'); paint(); return; }   // it ended while its menu was open
    if (sold(it) || E.fen < it.cost) { SS.sfx('no'); return; }
    E.fen -= it.cost; E.bought[it.id] = (E.bought[it.id] || 0) + 1; save.inv = save.inv || {}; it.give();
    SS.sfx('buy', 0); SS.sfx('bonus', 0); SS.persist(); SS.refreshUI(); open(); paint();
  }
  // the fight goes on under the menu: the lanterns that fall meanwhile count at once
  let live = null;
  function fresh() {
    if (!live) return; if (!live.n.isConnected || document.getElementById('panel').classList.contains('hidden')) { live = null; return; }
    const t = about(); if (active() && live.t !== t) live.info.textContent = live.t = t;
    if (live.fen === E.fen) return; live.fen = E.fen; live.n.textContent = `${E.fen} fener`;
    const it = live.it, can = !sold(it) && E.fen >= it.cost, b = live.b; b.classList.toggle('red', can); b.classList.toggle('grey', !can); b.classList.toggle('off', !can);
  }
  // the stall: the chosen thing large under the lanterns' light with its price, everything there is on the shelves
  let look = 'skin';
  function open() {
    sync();
    const pb = document.getElementById('pBody'), sc = document.getElementById('pTitle').dataset.k === 'Fener Festivali' ? pb.scrollTop : 0;
    SS.openPanel('Fener Festivali', 'red', body => {
      const win = SS.el('<div class="cab cab-win"><i class="cab-h bare"></i><div class="fs-scene"></div><i class="cab-b"></i></div>'), sky = win.querySelector('.fs-scene'), root = SS.el('<div class="ev-stall"></div>'); body.appendChild(win); SS.scene.fest(sky);
      const head = SS.el(`<div class="ev-head"><img src="${ICON}" alt=""><div><b>${E.fen} fener</b><span>${about()}</span></div></div>`); body.appendChild(head); body.appendChild(root);
      const view = it => {
        const out = sold(it), can = !out && E.fen >= it.cost, v = SS.el(`<div class="cab-stage ev-row l-${it.light}"><div class="cab-big">${it.id === 'skin' ? '' : `<img src="assets/ui/${it.img}.png" alt="">`}</div><div class="cab-info"><b>${it.name}</b>${it.txt ? `<p>${it.txt}</p>` : ''}<p>${out ? 'Tükendi' : `Kalan ${it.stock - (E.bought[it.id] || 0)}`}</p><button class="btn ${can ? 'red' : 'grey off'}"><img src="${COIN}" alt="">${it.cost}</button></div></div>`);
        if (it.id === 'skin' && SS.sprites) v.querySelector('.cab-big').appendChild(SS.sprites.alive('Princess', 'dress', 5, 'cheer'));
        const b = v.querySelector('.btn'); b.onclick = () => buy(it); live = { n: head.querySelector('b'), info: head.querySelector('span'), t: about(), fen: E.fen, it, b }; return v;
      };
      const of = id => ITEMS.find(q => q.id === id) || ITEMS[0]; let stage = view(of(look)); root.appendChild(stage);
      const pick = id => { look = id; SS.sfx('tick', 0); const v = view(of(id)); stage.replaceWith(v); stage = v; SS.cabinet.mark(root, id); if (stage.offsetTop < pb.scrollTop) pb.scrollTo({ top: Math.max(0, stage.offsetTop - 6), behavior: 'smooth' }); };
      const place = it => ({ id: it.id, name: it.name, img: it.id === 'skin' ? '' : it.img, put: it.id === 'skin' && SS.sprites ? b => b.appendChild(SS.sprites.alive('Princess', 'wall', 3)) : null, light: it.light, cls: sold(it) ? 'far' : '', tag: sold(it) ? '<em class="cab-on"><img src="assets/ui/kit/i_check.png" alt=""></em>' : `<img src="${COIN}" alt="">${it.cost}` });
      SS.cabinet.rows(root, ITEMS.map(place), pick, [3, ITEMS.length - 3]); SS.cabinet.mark(root, look);
      root.appendChild(SS.el('<p class="big-note">Her hafta sonu (Cuma–Pazar) gelir. Fenerler kaybolmaz; mağaza stokları her festivalde yenilenir.</p>'));
    });
    if (sc) pb.scrollTop = sc;
  }
  // while a festival runs, its button stands at the right (a red mark: a lantern item is in reach); one banner when it starts
  const btn = SS.addSideButton({ side: 'right', label: 'Festival', icon: ICON, id: 'festBtn', onClick: () => open() }); btn.classList.add('hidden');
  const inReach = () => ITEMS.some(it => E.fen >= it.cost && !sold(it));
  function paint() { btn.classList.toggle('hidden', !(active() && (!SS.unlocked || SS.unlocked('dailyBtn')))); btn.classList.toggle('notify', inReach()); fresh(); }
  setInterval(paint, 5000); Promise.all([CK.ready, SS.allLoaded]).then(paint);   // after every file: a new player has no festival yet (unlock.js)
  setTimeout(() => { if (active() && (!SS.unlocked || SS.unlocked('dailyBtn'))) { sync(); if (E.seen !== E.key) { E.seen = E.key; SS.persist(); (SS.flow ? f => SS.flow.request('fest', f, 6) : f => f())(() => SS.banner('FESTİVAL!', 'Fener Festivali: hafta sonu fener topla')); } } }, 4000);
  SS.events = { open, active, ITEMS };
})();

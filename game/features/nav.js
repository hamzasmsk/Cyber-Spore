/* Shuriken Squad — the menus' places (replaces the two columns of twelve buttons).
   - Five menus along the bottom: Silah, Takım, the boss medal, Köy, Mağaza. Doğuş is the fourth upgrade card.
   - Köy (the village) is a page of places: quests, arena, tower, mine, piggy bank, collection, awards, ranking, map.
     What is opened from it has a way back.
   - Events stand at the sides as lacquer buttons: Ninja Yolu, the daily reward and the New Year on the left, the x2 boost,
     a running festival and a timed offer on the right.
   - An open menu is a sheet over the lower part of the screen: its menu stays marked in the bar (a second tap closes
     it), and the camera tilts up so the squad keeps fighting in sight above it.
   Also the sizes of the pixel art and the type: whole device pixels wherever they fit (--u, --t1 … --t5).
   Load after the features that add buttons (settings.js) and before unlock.js. */
'use strict';
(() => {
  const SS = window.SS; if (!SS) return;
  const $ = id => document.getElementById(id), root = document.documentElement, st = root.style, save = SS.save, R = SS.R;
  const panel = $('panel'), title = $('pTitle'), body = $('pBody'), nav = $('nav');
  const isOpen = () => !panel.classList.contains('hidden');

  // ---------------- sizes
  function scale() {
    const cb = SS.colBox ? SS.colBox() : { w: innerWidth, h: innerHeight }, z0 = Math.min(cb.w / 390, cb.h / 760);
    const dpr = window.devicePixelRatio || 1, q = 2 * dpr; let z = 1;   // q: device pixels per art pixel without enlargement
    if (cb.w < 310 || cb.h < 520) z = Math.max(0.45, Math.min(1, cb.w / 340, cb.h / 600));
    // a large window, or a screen whose own scale (Windows at 125 %) would draw an art pixel uneven: enlarged to a whole
    // number of device pixels per art pixel, as long as a small phone's room is left
    else if (z0 > 1.15 || Math.abs(Math.round(q) - q) / q > 0.15) {
      let n = Math.ceil(q * Math.max(1, Math.min(1.6, z0)) - 0.35); while (n > 1 && (cb.h * q / n < 600 || cb.w * q / n < 340)) n--; z = n / q;
    }
    root.classList.toggle('short', cb.h / z < 660); root.classList.toggle('low', cb.h / z < 720);   // low: the scenes on top of the pages get shorter, so what they lead to is in sight
    root.classList.toggle('uiz', z !== 1);   // tablets, wide windows, a phone on its side: drawn for a phone and scaled as a whole
    SS.uz = z; st.setProperty('--uiz', z.toFixed(3)); st.setProperty('--uiw', (cb.w / z).toFixed(1) + 'px'); st.setProperty('--uih', (cb.h / z).toFixed(1) + 'px');
    const d = dpr * z, tol = cb.x > 0 ? 0.25 : 0.15;   // a PC's column (cb.x: its left edge) has room for letters a size larger
    // k CSS px per drawn pixel, moved to a whole number of device pixels when that is close enough
    const whole = k => { const q = Math.max(1, Math.round(k * d)) / d; return Math.abs(q - k) / k <= tol ? q : k; };
    const dev = v => (Math.max(1, Math.round(v)) / d).toFixed(4) + 'px';
    st.setProperty('--u', whole(2).toFixed(4) + 'px');
    // finer and coarser pixels of the pictures: --s small icons (the small letters' pixel), --e in between, --b big pictures
    st.setProperty('--s', dev(1.1 * d)); st.setProperty('--e', dev(1.5 * d)); st.setProperty('--b', dev(3 * d));
    [1.1, 1.4, 1.9, 2.6, 3.8].forEach((k, i) => st.setProperty('--t' + (i + 1), (whole(k) * 10).toFixed(3) + 'px'));
    // the labels on the shelves (small and large letters): as many art pixels as the letters need with one of theirs to spare on
    // both sides, an odd number, so the label sits on the grid of its board
    [1.1, 1.4].forEach((k, i) => { const u = whole(2); let n = 5; while (n * u < whole(k) * 10 - 0.01) n += 2; st.setProperty('--l' + (i + 1), (n * u).toFixed(4) + 'px'); });
    st.setProperty('--tv', (Math.max(1, Math.round(whole(1.9) * d) - 1) * 10 / d).toFixed(3) + 'px');   // one step below --t3: wide values on the cards
    // the pictures' own pixels, whole device pixels too: a portrait (38) and a weapon (32) in a 24-pixel frame, and the face
    // that has to fill the medal's window
    const U = whole(2) * d, full = Math.ceil(23 * U / 38 - 0.08); st.setProperty('--sf', dev(24 * U / 38)); st.setProperty('--sw', dev(24 * U / 32)); st.setProperty('--sm', dev(full));
    st.setProperty('--sp', dev(full > 1 && full * 38 > 23 * U * 1.5 ? full - 1 : full));   // your own portrait: a coarse screen would cut half the head away to fill the frame, there it stands whole inside it
  }
  scale(); if (SS.resnapAll) SS.resnapAll(); addEventListener('resize', scale);
  const dockSize = () => { const h = document.querySelector('.dock').offsetHeight; if (h) st.setProperty('--dock', h + 'px'); };
  dockSize(); addEventListener('resize', dockSize); setTimeout(dockSize, 800);

  // ---------------- where each feature's button goes (they made them for the old columns)
  const L = document.querySelector('.side.left'), RS = document.querySelector('.side.right'), rest = $('menus');
  const EVENTS = { passBtn: L, dailyBtn: L, nyBtn: L, boostBtn: RS, festBtn: RS };
  function place() {
    document.querySelectorAll('.side .sbtn').forEach(b => { if (!EVENTS[b.id] && b.id !== 'offerBtn') rest.appendChild(b); });
    for (const id in EVENTS) { const b = $(id); if (b) EVENTS[id].appendChild(b); }
    const shop = $('shopBtn'); if (shop) { nav.appendChild(shop); shop.querySelector('img').src = 'assets/ui/kit/i_pouch.png'; }
  }
  place(); document.addEventListener('DOMContentLoaded', place);
  $('settingsTop').onclick = () => { SS.audioInit(); SS.sfx('click'); if (isOpen() && title.dataset.k === 'Ayarlar') SS.closePanel(); else SS.settings.open(); };
  $('gemChip').onclick = () => { if (SS.unlocked && !SS.unlocked('shopBtn')) return; SS.audioInit(); SS.sfx('click'); SS.shop.open('gems'); };

  // a timed offer that is running hangs at the right, its time under it (tap: the shop, where it is on top)
  const offer = SS.addSideButton({ side: 'right', label: '', icon: 'assets/ui/chest_open.png', id: 'offerBtn', onClick: () => SS.shop.open() });
  const offerEnd = () => { const M = SS.mon; if (!M || !SS.IAP || !SS.IAP.enabled || (SS.unlocked && !SS.unlocked('shopBtn'))) return 0; const a = M.activeOffer(); return a ? save.mon.offers[a].until : (SS.fxskins && SS.fxskins.rebirthOffer()) || 0; };
  function paintOffer() {
    const e = offerEnd(); offer.classList.toggle('hidden', !e); if (!e) return;
    const s = Math.max(0, Math.round((e - SS.now()) / 1000)), t = `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    offer.querySelector('span').textContent = t;
  }
  setInterval(paintOffer, 1000); paintOffer();

  // ---------------- the village
  const n = v => SS.fmt(Math.floor(v || 0)), mineCap = () => SS.mine.capOf(save.mine.lv);
  // [key, name, icon, how to open it, one line of news, something to take?, unlock key]
  const PLACES = [
    ['missions', 'Görevler', 'ic_missions', () => SS.missions.open(), () => `${SS.caps.used('mission')} / ${SS.caps.max('mission')}`, () => SS.missions.state().list.some(m => m.p >= m.goal), 'missionsBtn'],
    ['mine', 'Maden', 'ic_mine', () => $('mineBtn').click(), () => `${n(save.mine.stored)} / ${mineCap()} elmas`, () => save.mine.stored >= mineCap() - 0.01, 'mineBtn'],
    ['surv', 'Arena', 'ic_death', () => SS.survival.open(), () => SS.survival.free() ? 'Ücretsiz koşu' : 'Boss Bileti ile', () => SS.survival.free(), 'surv'],
    ['tower', 'Kule', 'ic_towerach', () => SS.tower.open(), () => `${SS.tower.attempts()} hak`, () => SS.tower.attempts() > 0, 'tower'],
    ['piggy', 'Kumbara', 'ic_piggy', () => $('piggyBtn').click(), () => `${n(save.piggy.gems)} elmas`, () => $('piggyBtn').classList.contains('full'), 'piggyBtn'],
    ['ach', 'Başarımlar', 'cup', () => SS.ach.open(), () => SS.ach.ready() ? `${SS.ach.ready()} ödül hazır` : 'Kalıcı hasar', () => SS.ach.ready() > 0, 'ach'],
    ['dex', 'Koleksiyon', 'ic_book', () => $('dexBtn').click(), () => `${SS.collection.totalStars()} yıldız`, () => $('dexBtn').classList.contains('notify'), 'dexBtn'],
    ['rank', 'Sıralama', 'ic_rank', () => SS.ranking.open(), () => `Rekor ${save.best || 1}`, () => false, 'rank'],
    ['map', 'Yolculuk', 'ic_explore', () => SS.journey.openMap(), () => `Bölüm ${save.stage}`, () => false, null],
  ];
  const stageOf = k => { const s = SS.unlock && SS.unlock.stageOf ? SS.unlock.stageOf(k) : 1; return s; };
  const has = p => !p[6] || !SS.unlocked || SS.unlocked(p[6]);
  let from = '';   // 'Köy' while what is open was reached through the village
  function village() {
    SS.openPanel('Köy', 'blue', body => {
      const g = SS.el('<div class="v-town"></div>'), tiles = [];
      for (const p of PLACES) {
        const on = has(p), t = SS.el(`<button class="v-tile ${on ? '' : 'lock'} ${on && p[5]() ? 'notify' : ''}" data-k="${p[0]}"><span class="v-tag"><b>${p[1]}</b><small>${on ? p[4]() : `Bölüm ${stageOf(p[6])}`}</small></span></button>`);
        t.onclick = () => { if (!on) { SS.sfx('no'); SS.toast(`${p[1]} ${stageOf(p[6])}. bölümde açılır`); return; } SS.sfx('click'); from = 'Köy'; p[3](); };
        tiles.push([p[0], t]);
      }
      body.appendChild(g); SS.scene.town(g, tiles);   // the square and its buildings (features/scenes.js)
    });
  }
  const vb = $('villageBtn');
  vb.onclick = () => { SS.audioInit(); SS.sfx('click'); from = ''; village(); };
  const paintVillage = () => { vb.classList.toggle('notify', PLACES.some(p => has(p) && p[5]())); vb.classList.toggle('m-lock', !PLACES.some(p => p[6] && has(p))); };

  // ---------------- the sheet
  const INSIDE = { Görevler: 1, 'Elmas Madeni': 1, Arena: 1, Kule: 1, Kumbara: 1, Başarımlar: 1, Koleksiyon: 1, Sıralama: 1, Yolculuk: 1, 'Paylaşım kartı': 1 };
  const HOME = { Silahlar: 'guns', Takım: 'team', Kostüm: 'team', Tılsımlar: 'team', Köy: 'village', Mağaza: 'shop' };
  // menus that are two pages of one thing share a row of tabs
  const PAIRS = [[['Takım', () => SS.PANELS.team()], ['Kostüm', () => $('skinBtn').click(), 'skinBtn'], ['Tılsımlar', () => SS.charms.open(), null, () => SS.charms.mergeable()]]];
  const key = () => title.dataset.k;
  function mark() {
    const k = isOpen() ? key() : '', home = HOME[k] || (INSIDE[k] && from ? 'village' : '');
    nav.querySelectorAll('.sbtn').forEach(b => b.classList.toggle('here', !!home && (b.dataset.open === home || (home === 'village' && b === vb) || (home === 'shop' && b.id === 'shopBtn'))));
    root.classList.toggle('sheet', isOpen());
    $('pBack').classList.toggle('hidden', !(INSIDE[k] && from));
  }
  let shown = '', freshT = 0;
  SS.HOOKS.panelOpen.push((k, body) => {
    if (!INSIDE[k]) from = '';
    // a page that has just been opened comes in row by row; the same page drawn again (a purchase, a tab) stands still
    if (k !== shown || !root.classList.contains('sheet')) { shown = k; body.classList.add('p-fresh'); clearTimeout(freshT); freshT = setTimeout(() => body.classList.remove('p-fresh'), 620); }
    for (const pair of PAIRS) if (pair.some(p => p[0] === k) && !body.querySelector('.pair-tabs')) {
      const list = pair.filter(p => !p[2] || !SS.unlocked || SS.unlocked(p[2])); if (list.length < 2) continue;
      const t = SS.el(`<div class="dex-tabs pair-tabs">${list.map(p => `<button class="btn ${p[0] === k ? 'purple' : 'grey'}">${p[0]}${p[3] && p[0] !== k && p[3]() ? '<i>!</i>' : ''}</button>`).join('')}</div>`);
      [...t.children].forEach((b, i) => { b.onclick = () => { if (list[i][0] === k) return; SS.sfx('tick', 0); list[i][1](); }; });
      body.insertBefore(t, body.firstChild);
    }
    mark(); requestAnimationFrame(tilt);
  });
  SS.HOOKS.panelClose.push(() => { from = ''; root.classList.remove('sheet'); setTimeout(mark, 0); });
  // the camera tilts up until the squad stands in the strip between the top of the screen and the sheet
  function tilt() {
    if (!isOpen()) return;
    panel.style.setProperty('--rb', (title.offsetHeight + title.offsetTop - 14) + 'px');   // where the page begins under the curtain (its upper fade)
    // offsetTop: where the sheet will rest, whatever its entrance is doing now
    const z = root.classList.contains('uiz') ? parseFloat(st.getPropertyValue('--uiz')) || 1 : 1, top = panel.querySelector('.panel').offsetTop * z, head = document.querySelector('.top').getBoundingClientRect().bottom;
    const sy = SS.leader ? SS.leader.y : SS.H * 0.62, want = head + (top - head) * 0.74;
    st.setProperty('--lift', Math.max(0, Math.round(Math.min(sy - want, SS.H * 0.5))) + 'px');
  }
  $('pBack').onclick = () => { SS.sfx('click'); from = ''; village(); };
  // the open menu's own button closes it; another one only changes the page
  nav.addEventListener('click', e => { const b = e.target.closest('.sbtn'); if (b && b.classList.contains('here') && !(INSIDE[key()] && b === vb)) { e.stopImmediatePropagation(); SS.closePanel(); } }, true);

  setInterval(() => { paintVillage(); if (isOpen() && key() === 'Köy') { body.querySelectorAll('.v-tile:not(.lock)').forEach(t => { const p = PLACES.find(x => x[0] === t.dataset.k), s = t.querySelector('small'), v = SS.t ? SS.t(p[4]()) : p[4](); if (s.textContent !== v) s.textContent = p[4](); t.classList.toggle('notify', !!p[5]()); }); } }, 1000);
  setTimeout(paintVillage, 0);
  // open any menu by its key (tests, reminders): village places too
  const go = k => { const p = PLACES.find(x => x[0] === k); if (p) { from = 'Köy'; p[3](); return; } const b = $(k) || document.querySelector(`[data-open="${k}"]`); if (b) b.click(); };
  SS.nav = { village, go, tilt, PLACES };
})();

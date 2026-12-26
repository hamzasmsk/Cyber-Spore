/* Shuriken Squad feature: "Mağaza".
   Real-money items (through SS.IAP, see features/monetize.js) + free rewards (daily gift, rewarded-ad gems,
   monthly-card daily claim) + in-game exchanges (gems -> gold packs, gold -> gems).
   A stall under a striped awning with three pages: Fırsatlar (the free gift, offers, packs), Elmas (gems and gold on
   shelves, the price as the button under each), Silahlar (a store weapon thrown live, the others and the effects on
   shelves). Pictures: tools/goods.py; shelves: features/cabinet.js; styles: ui/pages.css .sh-. */
(() => {
'use strict';
function boot() {
  const SS = window.SS; if (!SS || SS._shopB) return; SS._shopB = true;
  const save = SS.save;
  if (!save.shop || typeof save.shop !== 'object') save.shop = {};
  const S = save.shop;
  if (!(S.daily >= 0)) S.daily = 0;
  if (!(S.streak >= 0)) S.streak = 0;
  const DAY = 24 * 3600 * 1000;
  const IAP = SS.IAP, Ads = SS.Ads, mon = SS.mon;
  const paid = !!(IAP && IAP.enabled);

  const income = () => Math.max(Math.min(save.rate || 0, SS.reward() * 0.5 * SS.moneyMul() * 8), SS.reward() * 0.5 * SS.moneyMul() * 0.6, 1);   // ~gold per second, from the reward curve
  const PACKS = [
    { gems: 10, min: 30, name: 'Altın Kesesi', img: 'gd_c1' },
    { gems: 35, min: 120, name: 'Altın Sandığı', img: 'gd_c2', tag: '+%14' },
    { gems: 90, min: 360, name: 'Altın Hazinesi', img: 'gd_c3', tag: '+%33' },
  ];
  const EXCH = [{ gems: 1, min: 15, img: 'gem' }, { gems: 5, min: 70, img: 'gem_big' }];
  // the streak this gift will make: one more, or 1 after two days without it. The row shows the same number the tap gives
  const streakNext = () => S.daily > 0 && SS.now() - S.daily < 2 * DAY ? S.streak + 1 : 1;
  const dailyGems = () => 5 + Math.min(6, streakNext());
  const dailyMoney = () => income() * 15 * 60;
  const dailyReady = () => SS.clock.ok && SS.now() - S.daily >= DAY;
  const fmtT = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`; };

  const btn = SS.addSideButton({ side: 'right', label: 'Mağaza', icon: 'assets/ui/ic_shop.png', color: 'yellow', id: 'shopBtn', onClick: () => open() });
  const somethingFree = () => dailyReady() || (mon && mon.monthlyClaimable()) || (Ads && Ads.available('freeGems'));
  const refreshBtn = () => btn.classList.toggle('notify', !!(dailyReady() || (mon && mon.monthlyClaimable()) || (mon && mon.activeOffer())));

  const buyBtn = (id, cls = 'yellow') => `<button class="btn ${cls} mz-buy" data-sku="${id}">${IAP.price(id)}</button>`;
  function wireBuys(root) {
    root.querySelectorAll('.mz-buy').forEach(b => b.onclick = async () => { if (await IAP.buy(b.dataset.sku)) open(); });
  }
  // three pages: what is on offer (the free gift first), gems and gold as a shelf of tiles, weapons and effects
  const TABS = [['deals', 'Fırsatlar'], ['gems', 'Elmas'], ['arms', 'Silahlar']];
  let live = null, tab = 'deals';
  function open(to) {
    if (TABS.some(t => t[0] === to)) tab = to; else if (document.getElementById('panel').classList.contains('hidden')) tab = 'deals';
    SS.openPanel('Mağaza', 'yellow', body => {
      const paints = [], tabs = SS.el(`<div class="dex-tabs">${TABS.map(([k, n]) => `<button class="btn ${k === tab ? 'yellow' : 'grey'}" data-k="${k}">${n}</button>`).join('')}</div>`);
      tabs.querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.k === tab) return; SS.sfx('tick', 0); open(b.dataset.k); });
      body.appendChild(tabs);
      const root = SS.el('<div class="fb-shop"><i class="sh-awn"></i></div>'); body.appendChild(root);
      ({ deals, gems, arms })[tab](root, paints);
      if (paid) wireBuys(root);
      const paint = () => paints.forEach(f => f());
      paint(); live = { body, paint };
      requestAnimationFrame(() => roomy(root));
    });
  }
  // Google Play writes prices in the player's own money (COP 219.900,00, Rp 1.499.000,00): when such a price or a long word
  // leaves the words beside it no room, the buttons go under them, on all goods of the page alike
  function roomy(root) {
    const rows = [...root.querySelectorAll('.sh-good')].filter(r => r.querySelector('.mz-buy')), info = r => r.querySelector('.sh-info'); rows.forEach(r => r.classList.remove('low'));
    if (rows.some(r => info(r).clientWidth < 100 || [...info(r).children].some(e => e.scrollWidth > e.clientWidth + 1))) rows.forEach(r => r.classList.add('low'));
  }

  function deals(root, paints) {
    const gift = good({ cls: 'fb-gift', light: 'green', img: 'gd_gift', title: 'Günlük Hediye', text: '', pc: 'fb-gift-p', btn: '<button class="btn green">AL</button>' }), gBtn = gift.querySelector('.btn');
    root.appendChild(gift);
    gBtn.onclick = () => {
      if (!dailyReady()) { SS.sfx('no'); return; }
      const gm = dailyGems(), mo = dailyMoney();
      S.streak = streakNext(); S.daily = SS.now(); save.gems += gm; SS.addMoney(mo, SS.W / 2, SS.H / 2, 18);
      SS.sfx('win'); SS.toast(`Hediye: +${gm} elmas · +${SS.fmt(mo)} altın`);
      SS.persist(); SS.refreshUI(); paints.forEach(f => f()); refreshBtn();
    };
    paints.push(() => {
      const r = dailyReady(); gift.classList.toggle('off', !r);
      gBtn.className = 'btn ' + (r ? 'green' : 'grey off'); gBtn.textContent = r ? 'AL' : fmtT(S.daily + DAY - SS.now());
      gift.querySelector('.fb-gift-p').innerHTML = `${dailyGems()} elmas + ${SS.fmt(dailyMoney())} altın${streakNext() > 1 ? ` · seri ${S.streak}` : ''}`;
    });
    if (!paid) { cabinets(root); return; }
    if (mon.monthlyActive()) {
      const row = good({ cls: 'mz-month-on', light: 'violet', img: 'ic_moon', title: 'Aylık Kart', text: '', pc: 'mz-m-p', btn: `<button class="btn green"><img src="assets/ui/kit/gem_s.png" alt="">+${save.mon.monthly.daily || 60}</button>` });
      row.querySelector('.btn').onclick = () => { mon.claimMonthly(); paints.forEach(f => f()); refreshBtn(); }; root.appendChild(row);
      paints.push(() => { const can = mon.monthlyClaimable(), left = Math.ceil((save.mon.monthly.end - SS.now()) / DAY); row.querySelector('.mz-m-p').textContent = `${left} gün kaldı · ${can ? `Bugünkü ${save.mon.monthly.daily || 60} elmasın hazır.` : 'Yarın tekrar gel'}`; row.querySelector('.btn').className = 'btn ' + (can ? 'green' : 'grey off'); });
    }
    const LAMP = { ss_monthly: 'violet', ss_neo_pack: 'blue', ss_noads: 'red', ss_starter: 'gold' };
    const pack = (id, ico, tag, extra = '') => { const p = IAP.product(id); if (p) root.appendChild(good({ light: LAMP[id] || 'gold', img: ico.replace('.png', ''), title: p.title, tag, text: p.desc, extra, btn: buyBtn(id) })); };
    // the first thing worth buying gets a shop window: its costume or sign in the player's own region, what is inside as
    // pictures, the price as a wide button. The rest stay plain rows
    let shown = false;
    const windowed = (id, ico, tag, extra, cls) => {
      const p = IAP.product(id); if (!p) return; if (shown) { pack(id, ico, tag, extra); return; } shown = true;
      const in_ = [p.gems && ['gem.png', SS.fmt(p.gems)], p.skin && [`face_${p.skin}.png`, 'Kostüm'], p.boostMin && ['ic_boost.png', `${p.boostMin / 60} sa`], p.monthly && ['ic_daily.png', `${p.monthly.days} x ${p.monthly.daily}`], ...(p.fx || []).map(f => [`fxi_${f}.png`, ''])].filter(Boolean);
      const c = SS.el(`<div class="mz-show ${cls || ''}"><div class="mz-art"></div><div class="mz-side"><h4>${p.title}</h4>${tag ? `<em class="fb-tag">${tag}</em>` : ''}<div class="mz-in">${in_.map(([i, t]) => `<span><img src="assets/ui/${i}" alt="">${t ? `<b>${t}</b>` : ''}</span>`).join('')}</div>${extra || ''}</div>${buyBtn(id)}</div>`);
      const art = c.querySelector('.mz-art'); art.appendChild(p.skin && SS.sprites ? SS.sprites.alive(p.skin, 'stage', 5, 'cheer') : SS.el(`<img src="assets/ui/${ico}" alt="">`));
      root.appendChild(c); if (SS.scene) SS.scene.region(c, { road: -Math.round(root.clientWidth / 6) || -64, rare: false, top: 0.5, low: 0.34 });
    };
    const timer = t => `<p class="mz-timer"><b data-until="${t}"></b></p>`, once = '<p class="mz-once">Tek seferlik</p>';
    const off = mon.activeOffer(), rb = SS.fxskins && SS.fxskins.rebirthOffer();
    if (off) windowed(off, 'ic_boost.png', 'SÜRELİ', timer(save.mon.offers[off].until), 'mz-hero mz-offer-row');
    if (rb) windowed('ss_rebirth_pack', 'ic_rebirth.png', 'SÜRELİ', timer(rb), 'mz-hero mz-offer-row');
    if (!IAP.owns('ss_starter')) windowed('ss_starter', 'face_KnightGold.png', mon.TAG.ss_starter, once);
    if (!mon.monthlyActive()) windowed('ss_monthly', 'ic_moon.png', mon.TAG.ss_monthly, '', 'mz-hero');
    if (!IAP.owns('ss_neo_pack')) windowed('ss_neo_pack', 'ic_neo.png', mon.TAG.ss_neo_pack, once);
    if (!IAP.owns('ss_noads')) pack('ss_noads', 'ic_noads.png', '', '<p class="mz-once">Kalıcı</p>');
    else root.appendChild(good({ light: 'red', img: 'ic_noads', title: 'Reklamsız', text: 'ödüller anında · +%10 altın', pc: 'cap1', btn: '<span class="cab-worn"><img src="assets/ui/kit/i_check.png" alt=""></span>' }));
    cabinets(root);
    if (mon.mode !== 'preview') {
      const rs = SS.el('<button class="btn grey wide mz-restore">Satın almaları geri yükle</button>');
      rs.onclick = () => IAP.restore().then(() => open()); root.appendChild(rs);
    }
  }

  // one thing on a board of its own: the picture in its light, what it is, the button that belongs to it
  const good = o => SS.el(`<div class="sh-good l-${o.light} ${o.cls || ''}"><div class="sh-in"><span class="cab-n l-${o.light}"><span class="cab-p"><img src="assets/ui/${o.img}.png" alt=""></span></span><div class="sh-info"><h4>${o.title}${o.tag ? `<em class="fb-tag">${o.tag}</em>` : ''}</h4><p class="${o.pc || ''}">${o.text}</p>${o.extra || ''}</div>${o.btn}</div><i class="cab-b"></i></div>`);
  // goods that follow each other stand in one cabinet, board over board; the shop window is one of its places
  function cabinets(root) {
    let box = null;
    for (const e of [...root.children]) {
      const win = e.classList.contains('mz-show'); if (!win && !e.classList.contains('sh-good')) { box = null; continue; }
      if (!box) { box = SS.el('<div class="cab"></div>'); box.appendChild(SS.cabinet.head({})); root.insertBefore(box, e); }
      box.appendChild(e); if (win) box.appendChild(SS.el('<i class="cab-b"></i>'));
    }
  }
  // things side by side on a shelf (features/cabinet.js): how much stands on the board, the price is the button under it. A tap on the thing is a tap on its button
  function shelf(root, L, per = 3, o = {}) {
    for (let k = 0; k < L.length; k += per) {   // every board has the prices of its own things under it
      const part = L.slice(k, k + per), box = SS.el('<div class="sh-shelf"></div>'), bar = SS.el(`<div class="sh-bar" style="--per:${per}"></div>`);
      SS.cabinet.rows(box, part.map((g, i) => ({ id: i, name: g.name, img: g.img, light: g.light, tag: g.tag, mark: g.mark ? `<em class="fb-tag ${g.free ? 'free' : ''}">${g.mark}</em>` : '' })), i => { const b = part[i].btnEl; if (b) b.click(); }, per, k ? {} : o);
      part.forEach((g, i) => { g.cell = SS.el(`<div class="sh-cell ${g.cls || ''}">${g.btn}<small>${g.sub || ''}</small></div>`); g.tagEl = box.querySelectorAll('.cab-n')[i].querySelector('.cab-t>b'); g.btnEl = g.cell.querySelector('.btn'); bar.appendChild(g.cell); });
      box.appendChild(bar); root.appendChild(box);
    }
    return L;
  }
  function gems(root, paints) {
    const L = [];
    if (Ads && Ads.enabled) {
      const n = 3, free = mon && mon.adfree, g = { name: 'Ücretsiz elmas', img: 'gem', light: 'green', tag: `+${n}`, mark: 'ÜCRETSİZ', free: true, sub: '<i class="mz-ad-p"></i>', cls: 's-free', btn: `<button class="btn green">${free ? 'AL' : '<img src="assets/ui/play.png" alt="">İZLE'}</button>` }; L.push(g);
      g.go = async () => { if (await Ads.show('freeGems')) { save.gems += n; SS.sfx('gem', 0); SS.toast(`+${n} elmas`, true); SS.persist(); SS.refreshUI(); } paints.forEach(f => f()); };
      paints.push(() => { const left = Ads.remaining('freeGems'), e = g.cell.querySelector('.mz-ad-p'), v = `Bugün ${left} hak`; if (e.dataset.v !== v) { e.dataset.v = v; e.textContent = v; } g.btnEl.classList.toggle('off', left <= 0); });
    }
    if (paid) ['ss_gems_1', 'ss_gems_2', 'ss_gems_3', 'ss_gems_4', 'ss_gems_5'].forEach((id, i) => {
      const p = IAP.product(id); if (!p) return;
      const first = p.first2x && !(save.mon.owned || {})['x2_' + id];   // the first purchase of each pack doubles
      L.push({ name: p.title, img: p.img.replace('.png', ''), light: ['slate', 'blue', 'blue', 'violet', 'gold'][i], tag: SS.fmt(p.gems * (first ? 2 : 1)), mark: first ? 'İLK ALIM x2' : p.tag || '', sub: first ? `<s>${SS.fmt(p.gems)}</s> ${p.title}` : p.title, cls: i === 4 ? 's-best' : '', btn: buyBtn(id, i === 4 ? 'yellow' : 'blue') });
    });
    if (L.length) shelf(root, L).forEach(g => { if (g.go) g.btnEl.onclick = g.go; });

    const gold = shelf(root, PACKS.map(p => ({ name: p.name, img: p.img, light: 'amber', tag: '', mark: p.tag || '', sub: `${p.min >= 60 ? p.min / 60 + ' sa' : p.min + ' dk'} gelir`, btn: `<button class="btn blue"><img src="assets/ui/kit/gem_s.png" alt="">${p.gems}</button>` })), 3, { title: 'Altın Paketleri', img: 'kit/coin_s' });
    PACKS.forEach((p, i) => {
      gold[i].btnEl.onclick = () => {
        if (save.gems < p.gems) { need(p.gems - save.gems); return; }
        const v = income() * p.min * 60; save.gems -= p.gems; SS.addMoney(v, SS.W / 2, SS.H * 0.45, 24);
        SS.sfx('buy'); SS.toast(`+${SS.fmt(v)} altın!`); SS.persist(); SS.refreshUI(); paints.forEach(f => f());
      };
      paints.push(() => { const v = '+' + SS.fmt(income() * p.min * 60), e = gold[i].tagEl; if (e.textContent !== v) e.textContent = v; gold[i].btnEl.classList.toggle('cant', save.gems < p.gems); });
    });

    const back = shelf(root, EXCH.map(x => ({ name: `${x.gems} Elmas`, img: x.img, light: 'blue', tag: `+${x.gems}`, sub: `${x.min} dk gelir`, cls: 'fb-pack', btn: '<button class="btn yellow"><img src="assets/ui/kit/coin_s.png" alt=""><span></span></button>' })), 2, { title: 'Elmas Takası', img: 'kit/gem_s' });
    EXCH.forEach((x, i) => {
      back[i].btnEl.onclick = () => {
        const c = income() * x.min * 60;
        if (SS.caps.left('exchange') < x.gems) { SS.sfx('no'); SS.toast('Bugünlük takas hakkın bitti'); return; }
        if (save.money < c) { SS.sfx('no'); SS.toast('Yeterli altın yok'); return; }
        save.money -= c; save.gems += SS.caps.take('exchange', x.gems); SS.sfx('buy'); SS.toast(`+${x.gems} elmas!`); SS.persist(); SS.refreshUI(); paints.forEach(f => f());
      };
      paints.push(() => { const c = income() * x.min * 60; back[i].btnEl.querySelector('span').textContent = SS.fmt(c); back[i].btnEl.classList.toggle('cant', save.money < c || SS.caps.left('exchange') < x.gems); });
    });
    const note = SS.el('<p class="big-note fb-exnote"></p>'); root.appendChild(note);   // a daily amount, or gold would turn into gems without end
    paints.push(() => { const v = `Bugün ${SS.caps.left('exchange')} elmas daha takas edebilirsin`; if (note.dataset.v !== v) { note.dataset.v = v; note.textContent = v; } });
  }

  // store-exclusive weapons (game.js GUNS with excl): the chosen one thrown live as on the rack in Silahlar, and bought
  // there; below it the effects that go with every weapon
  let arm = null;
  function arms(root) {
    const L = paid ? SS.GUNS.map((g, i) => ({ g, i })).filter(({ g }) => g.excl && IAP.product(g.excl)) : [];
    if (L.length) {
      if (!L.some(q => q.i === arm)) arm = (L.find(q => !SS.gunOwned(q.i)) || L[0]).i;
      const slot = SS.el('<div class="gun-page"></div>'); root.appendChild(slot); SS.gunView(slot, arm);
      SS.cabinet.rows(root, L.map(({ g, i }) => ({ id: i, name: g.name, img: 'wb_' + g.spr, light: 'amber', cls: 'mz-wpn r-excl', tag: SS.gunTag(i, SS.gunOwned(i), false) })), i => { arm = +i; SS.sfx('tick', 0); SS.gunView(slot, arm); SS.cabinet.mark(root, i); }, 3);
      SS.cabinet.mark(root, arm);
    }
    const F = SS.fxskins; if (!F) return;
    SS.cabinet.rows(root, F.ORDER.map(id => ({ id, name: F.SK[id].name, img: 'fxi_' + id, light: F.LIGHT[id], cls: 'fx-n' + (F.owned(id) ? ' own' : ''), tag: F.priceTag(id) })), id => { SS.sfx('click'); if (SS.skins) { SS.skins.look.f = id; SS.skins.open('f'); } }, 4, { title: 'Efekt Kaplamaları' });
    root.appendChild(SS.el('<p class="big-note">Her silahta çalışır. Almadan önce 10 saniye deneyebilirsin.</p>'));
  }

  // not enough gems for something: how many are missing, and the way to them
  function need(miss) {
    SS.sfx('no');
    if (!(miss > 0) || (SS.unlocked && !SS.unlocked('shopBtn'))) { SS.toast('Yeterli elmas yok'); return; }
    SS.ask({ title: `${SS.fmt(miss)} elmas eksik`, text: 'Mağazadan alabilir ya da bosslardan, madenden ve görevlerden toplayabilirsin.', ok: 'ELMAS AL', no: 'Kapat', color: 'blue', icon: 'gem_big' }).then(y => { if (y) open('gems'); });
  }

  let acc = 0, had = -1;
  SS.HOOKS.update.push(dt => {
    acc += dt; if (acc < 0.5) return; acc = 0;
    refreshBtn();
    if (save.gems !== had) { had = save.gems; document.querySelectorAll('#pBody .btn[data-gem]').forEach(b => b.classList.toggle('cant', had < +b.dataset.gem)); }   // a price in gems follows the purse while its menu is open
    if (live) { if (!document.getElementById('panel').classList.contains('hidden') && live.body.querySelector('.fb-shop')) live.paint(); else live = null; }
  });
  refreshBtn();
  SS.shop = { open, need, income, somethingFree };
}
if (window.SS) boot(); else window.addEventListener('load', boot);
})();

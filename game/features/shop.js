/* Shuriken Squad feature: "Mağaza".
   Real-money items (through SS.IAP, see features/monetize.js) + free rewards (daily gift, rewarded-ad gems,
   monthly-card daily claim) + in-game exchanges (gems -> gold packs, gold -> gems).
   Three pages: Fırsatlar (the free gift, offers, packs), Elmas (gems and gold as a shelf), Silahlar (store weapons, effects). */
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
    { gems: 10, min: 30, name: 'Altın Kesesi', img: 'coin.png' },
    { gems: 35, min: 120, name: 'Altın Sandığı', img: 'chest.png', tag: '+%14' },
    { gems: 90, min: 360, name: 'Altın Hazinesi', img: 'chest_open.png', tag: '+%33' },
  ];
  const EXCH = [{ gems: 1, min: 15, img: 'gem.png' }, { gems: 5, min: 70, img: 'gem_big.png' }];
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

  const sec = (title, img) => SS.el(`<h3 class="fb-sec"><img src="assets/ui/${img}" alt="">${title}</h3>`);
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
      const root = SS.el('<div class="fb-shop"></div>'); body.appendChild(root);
      ({ deals, gems, arms })[tab](root, paints);
      if (paid) wireBuys(root);
      const paint = () => paints.forEach(f => f());
      paint(); live = { body, paint };
    });
  }

  function deals(root, paints) {
    const gift = SS.el(`<div class="row-card fb-gift"><div class="ico fb-gift-box"><img src="assets/ui/chest.png" alt=""></div>
      <div class="info"><h4>Günlük Hediye</h4><p class="fb-gift-p"></p></div><button class="btn green">AL</button></div>`), gBtn = gift.querySelector('.btn');
    root.appendChild(gift);
    gBtn.onclick = () => {
      if (!dailyReady()) { SS.sfx('no'); return; }
      const gm = dailyGems(), mo = dailyMoney();
      S.streak = streakNext(); S.daily = SS.now(); save.gems += gm; SS.addMoney(mo, SS.W / 2, SS.H / 2, 18);
      SS.sfx('win'); SS.toast(`Hediye: +${gm} elmas · +${SS.fmt(mo)} altın`);
      SS.persist(); SS.refreshUI(); paints.forEach(f => f()); refreshBtn();
    };
    paints.push(() => {
      const r = dailyReady(); gift.classList.toggle('cur', r);
      gift.querySelector('.fb-gift-box img').src = 'assets/ui/' + (r ? 'chest.png' : 'chest_open.png');
      gBtn.className = 'btn ' + (r ? 'green' : 'grey off'); gBtn.textContent = r ? 'AL' : fmtT(S.daily + DAY - SS.now());
      gift.querySelector('.fb-gift-p').innerHTML = `${dailyGems()} elmas + ${SS.fmt(dailyMoney())} altın${streakNext() > 1 ? ` · seri ${S.streak}` : ''}`;
    });
    if (!paid) return;
    if (mon.monthlyActive()) {
      const row = SS.el(`<div class="row-card mz-month-on"><div class="ico tile"><img src="assets/ui/ic_moon.png" alt=""></div>
        <div class="info"><h4>Aylık Kart</h4><p class="mz-m-p"></p></div><button class="btn green"><img src="assets/ui/kit/gem_s.png" alt="">+${save.mon.monthly.daily || 60}</button></div>`);
      row.querySelector('.btn').onclick = () => { mon.claimMonthly(); paints.forEach(f => f()); refreshBtn(); }; root.appendChild(row);
      paints.push(() => { const can = mon.monthlyClaimable(), left = Math.ceil((save.mon.monthly.end - SS.now()) / DAY); row.querySelector('.mz-m-p').textContent = `${left} gün kaldı · ${can ? `Bugünkü ${save.mon.monthly.daily || 60} elmasın hazır.` : 'Yarın tekrar gel'}`; row.querySelector('.btn').className = 'btn ' + (can ? 'green' : 'grey off'); });
    }
    const pack = (id, ico, tag, extra = '', cls = 'mz-hero') => { const p = IAP.product(id); if (p) root.appendChild(SS.el(`<div class="row-card ${cls}"><div class="ico ${/^face/.test(ico) ? 'face' : 'tile'}"><img src="assets/ui/${ico}" alt=""></div>
      <div class="info"><h4>${p.title}${tag ? `<em class="fb-tag">${tag}</em>` : ''}</h4><p>${p.desc}</p>${extra}</div>${buyBtn(id)}</div>`)); };
    // the first thing worth buying gets a shop window: its costume or sign in the player's own region, what is inside as
    // pictures, the price as a wide button. The rest stay plain rows
    let shown = false;
    const windowed = (id, ico, tag, extra, cls) => {
      const p = IAP.product(id); if (!p) return; if (shown) { pack(id, ico, tag, extra, cls); return; } shown = true;
      const in_ = [p.gems && ['gem.png', SS.fmt(p.gems)], p.skin && [`face_${p.skin}.png`, 'Kostüm'], p.boostMin && ['ic_boost.png', `${p.boostMin / 60} sa`], p.monthly && ['ic_daily.png', `${p.monthly.days} x ${p.monthly.daily}`], ...(p.fx || []).map(f => [`fxi_${f}.png`, ''])].filter(Boolean);
      const c = SS.el(`<div class="mz-show ${cls || ''}"><div class="mz-art"></div><div class="mz-side"><h4>${p.title}</h4>${tag ? `<em class="fb-tag">${tag}</em>` : ''}<div class="mz-in">${in_.map(([i, t]) => `<span><img src="assets/ui/${i}" alt="">${t ? `<b>${t}</b>` : ''}</span>`).join('')}</div>${extra || ''}</div>${buyBtn(id)}</div>`);
      const art = c.querySelector('.mz-art'); art.appendChild(p.skin && SS.sprites ? SS.sprites.alive(p.skin, 'stage', 5, 'cheer') : SS.el(`<img src="assets/ui/${ico}" alt="">`));
      root.appendChild(c); if (SS.scene) SS.scene.region(c, { road: -Math.round(root.clientWidth / 6) || -64, rare: false, top: 0.5, low: 0.34 });
    };
    const timer = t => `<p class="mz-timer"><b data-until="${t}"></b></p>`, once = '<p class="mz-once">Tek seferlik</p>';
    const off = mon.activeOffer(), rb = SS.fxskins && SS.fxskins.rebirthOffer();
    if (off) windowed(off, 'ic_boost.png', 'SÜRELİ', timer(save.mon.offers[off].until), 'mz-hero mz-offer-row');
    if (rb) windowed('ss_rebirth_pack', 'ic_rebirth.png', 'SÜRELİ', timer(rb), 'mz-hero mz-offer-row');
    if (!IAP.owns('ss_starter')) windowed('ss_starter', 'face_KnightGold.png', 'x4 DEĞER', once);
    if (!mon.monthlyActive()) windowed('ss_monthly', 'ic_moon.png', 'x5 DEĞER', '', 'mz-hero');
    if (!IAP.owns('ss_neo_pack')) windowed('ss_neo_pack', 'ic_neo.png', '-%45', once);
    if (!IAP.owns('ss_noads')) pack('ss_noads', 'ic_noads.png', '', '<p class="mz-once">Kalıcı</p>', 'p-card p-seen');
    else root.appendChild(SS.el('<div class="row-card cur"><div class="ico tile"><img src="assets/ui/ic_noads.png" alt=""></div><div class="info"><h4>Reklamsız</h4><p class="cap1">ödüller anında · +%10 altın</p></div></div>'));
    if (mon.mode !== 'preview') {
      const rs = SS.el('<button class="btn grey wide mz-restore">Satın almaları geri yükle</button>');
      rs.onclick = () => IAP.restore().then(() => open()); root.appendChild(rs);
    }
  }

  // a shelf: the picture, how much, and the price as the button
  const tile = (img, amount, sub, btn, tag, cls = '') => SS.el(`<div class="s-tile ${cls}">${tag ? `<em class="fb-tag">${tag}</em>` : ''}<span class="s-pic"><img src="assets/ui/${img}" alt=""></span><b>${amount}</b><small>${sub}</small>${btn}</div>`);
  function gems(root, paints) {
    const g1 = SS.el('<div class="s-grid"></div>');
    if (Ads && Ads.enabled) {
      const n = 3, free = mon && mon.adfree, t = tile(free ? 'gem_big.png' : 'gem.png', `+${n}`, '<i class="mz-ad-p"></i>', `<button class="btn green">${free ? 'AL' : '<img src="assets/ui/play.png" alt="">İZLE'}</button>`, 'ÜCRETSİZ', 's-free');
      t.querySelector('.btn').onclick = async () => { if (await Ads.show('freeGems')) { save.gems += n; SS.sfx('gem', 0); SS.toast(`+${n} elmas`); SS.persist(); SS.refreshUI(); } paints.forEach(f => f()); };
      paints.push(() => { const left = Ads.remaining('freeGems'), e = t.querySelector('.mz-ad-p'), v = `Bugün ${left} hak`; if (e.dataset.v !== v) { e.dataset.v = v; e.textContent = v; } t.querySelector('.btn').classList.toggle('off', left <= 0); });
      g1.appendChild(t);
    }
    if (paid) ['ss_gems_1', 'ss_gems_2', 'ss_gems_3', 'ss_gems_4', 'ss_gems_5'].forEach(id => {
      const p = IAP.product(id); if (!p) return;
      const first = p.first2x && !(save.mon.owned || {})['x2_' + id];   // the first purchase of each pack doubles
      g1.appendChild(tile(p.img, SS.fmt(p.gems * (first ? 2 : 1)), first ? `<s>${SS.fmt(p.gems)}</s> ${p.title}` : p.title, buyBtn(id, id === 'ss_gems_5' ? 'yellow' : 'blue'), first ? 'İLK ALIM x2' : p.tag || '', id === 'ss_gems_5' ? 's-best' : ''));
    });
    root.appendChild(g1);

    root.appendChild(sec('Altın Paketleri', 'coin.png'));
    const g2 = SS.el('<div class="s-grid"></div>'); root.appendChild(g2);
    PACKS.forEach(p => {
      const t = tile(p.img, '', `${p.min >= 60 ? p.min / 60 + ' sa' : p.min + ' dk'} gelir`, `<button class="btn blue"><img src="assets/ui/kit/gem_s.png" alt="">${p.gems}</button>`, p.tag || '');
      t.querySelector('.btn').onclick = () => {
        if (save.gems < p.gems) { need(p.gems - save.gems); return; }
        const v = income() * p.min * 60; save.gems -= p.gems; SS.addMoney(v, SS.W / 2, SS.H * 0.45, 24);
        SS.sfx('buy'); SS.toast(`+${SS.fmt(v)} altın!`); SS.persist(); SS.refreshUI(); paints.forEach(f => f());
      };
      paints.push(() => { const v = '+' + SS.fmt(income() * p.min * 60), e = t.querySelector('b'); if (e.textContent !== v) e.textContent = v; t.querySelector('.btn').classList.toggle('cant', save.gems < p.gems); });
      g2.appendChild(t);
    });

    root.appendChild(sec('Elmas Takası', 'gem.png'));
    const note = SS.el('<p class="big-note fb-exnote"></p>'); root.appendChild(note);   // a daily amount, or gold would turn into gems without end
    EXCH.forEach(x => {
      const row = SS.el(`<div class="row-card fb-pack"><div class="ico"><img src="assets/ui/${x.img}" alt=""></div>
        <div class="info"><h4>${x.gems} Elmas</h4><p>${x.min} dk gelir</p></div>
        <button class="btn yellow"><img src="assets/ui/kit/coin_s.png" alt=""><span></span></button></div>`);
      row.querySelector('.btn').onclick = () => {
        const c = income() * x.min * 60;
        if (SS.caps.left('exchange') < x.gems) { SS.sfx('no'); SS.toast('Bugünlük takas hakkın bitti'); return; }
        if (save.money < c) { SS.sfx('no'); SS.toast('Yeterli altın yok'); return; }
        save.money -= c; save.gems += SS.caps.take('exchange', x.gems); SS.sfx('buy'); SS.toast(`+${x.gems} elmas!`); SS.persist(); SS.refreshUI(); paints.forEach(f => f());
      };
      root.appendChild(row);
      paints.push(() => { const c = income() * x.min * 60; row.querySelector('.btn span').textContent = SS.fmt(c); row.querySelector('.btn').classList.toggle('cant', save.money < c || SS.caps.left('exchange') < x.gems); });
    });
    paints.push(() => { const v = `Bugün ${SS.caps.left('exchange')} elmas daha takas edebilirsin`; if (note.dataset.v !== v) { note.dataset.v = v; note.textContent = v; } });
  }

  // store-exclusive weapons (game.js GUNS with excl): bought here or in the Silahlar panel, equipped from here once owned
  function arms(root) {
    if (paid) SS.GUNS.map((g, i) => ({ g, i })).filter(({ g }) => g.excl && IAP.product(g.excl)).forEach(({ g, i }) => {
      const own = SS.gunOwned(i), on = save.gun === i;
      const row = SS.el(`<div class="row-card r-excl mz-wpn ${on ? 'cur' : ''}"><div class="ico tile wtile r-excl"><img src="assets/ui/wi_${g.spr}.png" alt=""></div>
        <div class="info"><h4>${g.name}<em class="rar r-excl">ÖZEL</em></h4><p>Her zaman en iyi silahının x${g.rel} hasarı · yıldız ve evrim kendi yolunda</p><p class="mz-once">${g.tags.join(' · ')}</p></div>
        ${own ? `<button class="btn ${on ? 'grey off' : 'green'} mz-eq">${on ? 'TAKILI' : 'TAK'}</button>` : buyBtn(g.excl, 'purple')}</div>`);
      const eq = row.querySelector('.mz-eq');
      if (eq && !on) eq.onclick = () => { save.gun = i; SS.persist(); SS.refreshUI(); SS.sfx('accept', 0); open(); };
      row.querySelector('.ico').onclick = () => { SS.sfx('tick', 0); SS.PANELS.guns(i); };
      root.appendChild(row);
    });
    if (SS.fxskins) {
      const fxr = SS.el(`<button class="row-card fx-link"><div class="ico tile"><img src="assets/ui/fxi_all.png" alt=""></div>
        <div class="info"><h4>Efekt Kaplamaları</h4><p>5 kaplama · her silahta çalışır · önce 10 sn dene</p></div><span class="btn purple">GÖR</span></button>`);
      fxr.onclick = () => { SS.sfx('click'); if (SS.skins) SS.skins.open(); setTimeout(() => { const h = document.querySelector('#pBody .fx-sec'); if (h) h.scrollIntoView({ block: 'start' }); }, 60); };
      root.appendChild(fxr);
    }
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

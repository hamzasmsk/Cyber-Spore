/* Shuriken Squad feature: timed boosts (simulated ad boost x2 damage + x2 money, gem-bought rapid fire). Requires window.SS. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) { console.warn('boosts: SS missing'); return; }
  const save = SS.save;

  const AD_DUR = 3 * 60 * 1000, AD_CD = 10 * 60 * 1000, AD_SIM = 2000;
  const RATE_DUR = 2 * 60 * 1000, RATE_COST = 5;

  const st = () => {
    if (!save.boost || typeof save.boost !== 'object') save.boost = {};
    const b = save.boost;
    for (const k of ['adEnd', 'adCd', 'rateEnd']) if (typeof b[k] !== 'number' || !isFinite(b[k])) b[k] = 0;
    return b;
  };
  const now = SS.now;
  const adOn = () => st().adEnd > now();
  const adCooling = () => !adOn() && st().adCd > now();
  const rateOn = () => st().rateEnd > now();
  const two = n => String(n).padStart(2, '0');
  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600); return h ? `${h}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${two(Math.floor(s / 60))}:${two(s % 60)}`; };

  SS.MODS.dmg.push(() => adOn() ? 2 : 1);
  SS.MODS.money.push(() => adOn() ? 2 : 1);
  SS.MODS.rate.push(() => rateOn() ? 1.5 : 1);
  const vib = ms => { if (SS.vibrate) SS.vibrate(ms); };   // the phone app vibrates through its own plugin (features/native.js)

  // ---------------- simulated ad
  let simulating = false;
  function fakeAd(done) {
    if (simulating) return;
    simulating = true;
    const ov = SS.el(`<div class="fa-ad"><div class="panel fa-adbox">
      <div class="ribbon yellow fa-adtag">REKLAM</div>
      <img src="assets/ui/play.png" alt="">
      <b>Reklam simülasyonu</b><small>Gerçek reklam gösterilmez</small>
      <div class="fa-bar"><i></i></div></div></div>`);
    document.body.appendChild(ov);
    const fill = ov.querySelector('.fa-bar i'), t0 = performance.now();
    const step = t => {
      const k = Math.min(1, (t - t0) / AD_SIM);
      fill.style.width = (Math.floor(k * 20) * 5) + '%'; // chunky pixel steps
      if (k < 1) requestAnimationFrame(step);
      else { ov.remove(); simulating = false; done(); }
    };
    requestAnimationFrame(step);
  }

  function startAd() {
    if (adOn() || adCooling() || simulating) { SS.sfx('no'); return; }
    SS.closePanel();
    const run = SS.Ads && SS.Ads.enabled ? cb => SS.Ads.show('boost').then(ok => { if (ok) cb(); }) : fakeAd;
    run(() => {
      const b = st(); b.adEnd = now() + AD_DUR; b.adCd = b.adEnd + AD_CD;
      SS.persist(); SS.refreshUI(); SS.sfx('win'); vib(60);
      SS.banner('x2 GÜÇ!', 'Hasar ve altın 3 dakika boyunca x2');
      paint();
    });
  }
  function buyRate() {
    if (rateOn()) return;
    if ((save.gems || 0) < RATE_COST) { SS.shop.need(RATE_COST - (save.gems || 0)); return; }
    save.gems -= RATE_COST;
    st().rateEnd = now() + RATE_DUR;
    SS.persist(); SS.refreshUI(); SS.sfx('buy'); vib(40);
    SS.toast('Hızlı Ateş aktif! x1.5 atış hızı');
    open(); paint();
  }

  // ---------------- side button
  const btn = SS.addSideButton({ side: 'left', label: 'x2', icon: 'assets/ui/ic_boost.png', color: 'red', id: 'boostBtn', onClick: () => open() });
  btn.classList.add('fa-boost-btn');
  const lbl = btn.querySelector('span');
  const badge = SS.el('<em class="fa-bbadge">x2</em>'); btn.appendChild(badge);

  let refs = null;
  function paint() {
    const b = st(), t = now();
    const a = adOn(), cd = adCooling(), r = rateOn();
    btn.classList.toggle('on', a);
    btn.classList.toggle('fa-cool', !a && cd);
    btn.classList.toggle('ready', !a && !cd);
    btn.classList.toggle('fa-rate', !a && r);
    // written only when the text or width changes: rewriting the same text a few times a second dirtied the page's
    // layout and styles during the fight for nothing
    const put = (e, v) => { if (e.textContent !== v) e.textContent = v; }, wid = v => { if (lbl.style.getPropertyValue('--w') !== v) lbl.style.setProperty('--w', v); };   // the time burns down inside the label
    if (a) { put(lbl, mmss(b.adEnd - t)); wid(((b.adEnd - t) / AD_DUR * 100).toFixed(0) + '%'); }
    else if (r) { put(lbl, mmss(b.rateEnd - t)); wid(((b.rateEnd - t) / RATE_DUR * 100).toFixed(0) + '%'); }
    else if (cd) { put(lbl, mmss(b.adCd - t)); wid('0%'); }
    else { put(lbl, 'Boost'); wid('0%'); }
    const free = SS.Ads && SS.Ads.noads();   // nothing to watch (a build without ads, a Reklamsız owner): no play sign
    const bd = !btn.classList.contains('m-lock') && (a || (!cd && !free)) ? '' : 'none'; if (badge.style.display !== bd) badge.style.display = bd;   // a locked menu shows only its lock
    put(badge, a ? 'x2' : ''); badge.classList.toggle('ad', !a);   // the play sign, the same mark in every language
    if (refs && refs.wrap.isConnected && !document.getElementById('panel').classList.contains('hidden')) {
      if (refs.state !== stateKey()) open();
      else burn();
    }
  }
  const stateKey = () => [adOn(), adCooling(), rateOn(), (save.gems || 0) >= RATE_COST].join();
  // [words, time]: the words are translated on their own, the time beside them counts
  const adText = () => adOn() ? ['Kalan süre:', mmss(st().adEnd - now())] : adCooling() ? [`Bekleme · ${mmss(st().adCd - now())}`] : ['Hasar ve altın x2 · 3 dakika'];
  const rateText = () => rateOn() ? ['Kalan süre:', mmss(st().rateEnd - now())] : ['Atış hızı x1.5 · 2 dakika'];
  const say = (p, [words, time]) => {
    if (p._w !== words) { p._w = words; p.innerHTML = `<span></span>${time ? ' <b></b>' : ''}`; p.firstChild.textContent = words; }
    const b = p.querySelector('b'); if (b && b.textContent !== time) b.textContent = time;
  };

  // two places on one shelf: what it multiplies, its button below; while it runs its light is on and the time burns down.
  // Under them what the squad's strength adds up to right now
  function open() {
    SS.openPanel('Güçlendirme', 'red', body => {
      const wrap = SS.el('<div class="fa-mwrap"></div>'), free = SS.mon && SS.mon.adfree, a = adOn(), cd = adCooling(), r = rateOn(), canBuy = (save.gems || 0) >= RATE_COST;
      const card = (on, name, btn) => `<div class="bo-card fa-boostrow ${on ? 'fa-active' : ''}"><b>${name}</b><p></p><div class="fa-bar"><i></i></div>${btn}</div>`;
      SS.cabinet.rows(wrap, [{ id: 0, name: 'Süper Güç', img: 'ic_boost', light: a ? 'red' : 'slate', tag: a ? '<em class="dl-now">x2</em>' : 'x2' }, { id: 1, name: 'Hızlı Ateş', img: 'ic_rapid', light: r ? 'blue' : 'slate', tag: r ? '<em class="dl-now">x1.5</em>' : 'x1.5' }], i => { const q = row.querySelectorAll('.btn')[i]; if (q) q.click(); }, 2);
      const row = SS.el(`<div class="bo-row">${card(a, 'Süper Güç', a ? '<button class="btn grey off">AKTİF</button>' : cd ? '<button class="btn grey off">BEKLE</button>' : `<button class="btn green">${free ? 'AL' : '<img src="assets/ui/play.png" alt="">İZLE'}</button>`)}${card(r, 'Hızlı Ateş', r ? '<button class="btn grey off">AKTİF</button>' : `<button class="btn yellow ${canBuy ? '' : 'fa-poor'}"><img src="assets/ui/kit/gem_s.png" alt="">${RATE_COST}</button>`)}</div>`);
      const [ad, rate] = row.querySelectorAll('.bo-card');
      if (!a && !cd) ad.querySelector('.btn').onclick = startAd;
      if (!r) rate.querySelector('.btn').onclick = buyRate;
      wrap.appendChild(row);
      const sum = [['ic_power', 'Hasar', SS.modMul('dmg')], ['ic_agile', 'Hız', SS.modMul('rate')], ['ic_money', 'Altın', SS.modMul('money')]];
      wrap.appendChild(SS.el(`<div class="bo-sum">${sum.map(([ic, n, v]) => `<span><img src="assets/ui/${ic}.png" alt=""><small>${n}</small><b>x${v < 100 ? v.toFixed(v < 10 ? 2 : 1) : SS.fmt(v)}</b></span>`).join('')}</div>`));
      wrap.appendChild(SS.el('<p class="big-note">Kostüm, yoldaş, yadigâr, tılsım ve başarımların toplam çarpanı. Güçlendirmeler bunun içinde.</p>'));
      body.appendChild(wrap);
      refs = { wrap, adTxt: ad.querySelector('p'), rateTxt: rate.querySelector('p'), adBar: ad.querySelector('.fa-bar i'), rateBar: rate.querySelector('.fa-bar i'), state: stateKey() };
      burn();
    });
  }
  const burn = () => { say(refs.adTxt, adText()); say(refs.rateTxt, rateText()); const t = now(); refs.adBar.style.width = (adOn() ? Math.max(0, st().adEnd - t) / AD_DUR * 100 : 0).toFixed(1) + '%'; refs.rateBar.style.width = (rateOn() ? Math.max(0, st().rateEnd - t) / RATE_DUR * 100 : 0).toFixed(1) + '%'; };

  // ---------------- boost expiry watcher (no screen glow: the side tile + timer show the active state)
  let tk = 0, wasA = adOn(), wasR = rateOn();
  SS.HOOKS.update.push(dt => {
    tk += dt; if (tk < 0.25) return; tk = 0;
    const a = adOn(), r = rateOn();
    if (wasA && !a) { SS.toast('Süper Güç bitti'); SS.refreshUI(); }
    if (wasR && !r) { SS.toast('Hızlı Ateş bitti'); SS.refreshUI(); }
    wasA = a; wasR = r;
    paint();
  });

  st(); paint();
  SS.boosts = { open, adOn, rateOn, startAd, buyRate };
})();

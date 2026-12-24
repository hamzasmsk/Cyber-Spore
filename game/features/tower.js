/* Shuriken Squad feature: Kule (tower) — an endless ladder of boss floors with a rule each.
   Floor difficulty is fixed (floor f ≈ stage 0.6·f), so the tower measures the squad's real strength and
   grows with every weapon, rebirth and Ruh Ağacı level. 3 attempts a day (a win costs nothing; a Boss Bileti
   buys one more). Every floor pays gems the first time; every 5th a Yıldız Taşı, every 10th is a guardian
   with a bigger chest. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) { console.warn('tower: SS missing'); return; }
  const save = SS.save, TRIES = 3;
  if (!save.tower || typeof save.tower !== 'object') save.tower = { best: 0, day: '', used: 0 };
  const T = save.tower;
  const attempts = () => { if (SS.newDay(T.day)) { T.day = SS.clock.dayStr(); T.used = 0; } return Math.max(0, TRIES - T.used); };
  const KEYS = Object.keys(SS.BOSSES);
  const RULES = [
    { id: 'normal', name: 'Sınav', txt: 'Kuralsız dövüş', icon: 'ic_trial' },
    { id: 'rage', name: 'Öfke', txt: 'Boss baştan öfkeli', icon: 'ic_angry', rage: 1 },
    { id: 'fast', name: 'Çeviklik', txt: 'Boss %40 hızlı saldırır · can -%20', icon: 'ic_ninjaku', spd: 1.4, hp: 0.8 },
    { id: 'horde', name: 'Kalabalık', txt: 'Boss sürekli asker çağırır', icon: 'ic_summon', sig: ['summon', 'rain'] },
    { id: 'clock', name: 'Zamana Karşı', txt: '20 saniye · can -%30', icon: 'ic_clock', time: 20, hp: 0.7 },
    { id: 'giant', name: 'Dev', txt: 'Can +%60 · 40 saniye', icon: 'ic_giant', time: 40, hp: 1.6 },
  ];
  const GUARD = { id: 'guard', name: 'Muhafız', txt: 'Can x2 · öfkeli · 45 saniye', icon: 'ic_helmet', time: 45, hp: 2, rage: 1, spd: 1.15 };
  const rule = f => f % 10 === 0 ? GUARD : RULES[(f - 1) % RULES.length];
  const keyOf = f => KEYS[(f * 7 + Math.floor(f / 10) * 3) % KEYS.length];
  const hpOf = f => 10 * Math.pow(1.3, 3 * (f - 1)) * 22 * (rule(f).hp || 1);
  const rewardOf = f => ({ gems: 2 + Math.floor(f / 5) + (f % 10 === 0 ? 10 : 0), star: f % 10 === 0 ? 2 : f % 5 === 0 ? 1 : 0, ticket: f % 20 === 0 ? 1 : 0 });
  const rewTxt = r => [r.gems && `<span><img src="assets/ui/kit/gem_s.png" alt="">${r.gems}</span>`, r.star && `<span><img src="assets/ui/ic_starstone.png" alt="">${r.star}</span>`,
r.ticket && `<span><img src="assets/ui/ic_ticket.png" alt="">${r.ticket}</span>`].filter(Boolean).join('');
  // rough difficulty from the squad's damage per second against the floor's HP and time limit
  const diff = f => { const dps = SS.dmgPerShot() * SS.fireRate() * (SS.teamPower ? SS.teamPower() : Math.max(1, save.team)) * SS.modMul('boss'), k = hpOf(f) / dps / (rule(f).time || 30);
    return k < 0.35 ? { t: 'Kolay', c: 'ez' } : k < 0.8 ? { t: 'Zorlu', c: 'md' } : k < 1.4 ? { t: 'Çok zor', c: 'hd' } : { t: 'İmkânsız gibi', c: 'no' }; };
  let inTower = false;
  const prevBusy = SS.busy; SS.busy = () => inTower || (prevBusy ? prevBusy() : false);

  function fight() {
    const f = T.best + 1, r = rule(f);
    if (SS.R.boss && SS.R.boss.ex) { SS.sfx('no'); SS.toast('Önce bu boss dövüşünü bitir'); return; }
    if (SS.R.mode || SS.R.reborn || (SS.busy && SS.busy())) { SS.sfx('no'); SS.toast('Önce bu dövüşü bitir'); return; }
    if (SS.squad && SS.squad.ko > 0) { SS.toast('Takım toparlanıyor…'); return; }
    const inv = save.inv || {}, ticket = attempts() <= 0;
    if (ticket && !(inv.ticket > 0)) { SS.sfx('no'); SS.toast('Bugünkü haklar bitti · yarın yenilenir'); return; }
    SS.bossAside(); SS.closePanel();   // the stage's own boss steps aside and waits
    inTower = true;
    const ok = SS.startBoss({ key: keyOf(f), hp: hpOf(f), time: r.time || 30, rage: !!r.rage, spd: r.spd || 1, sig: r.sig || null,
      sub: `Kule ${f}. kat · ${r.name}`, done: (won) => done(f, won) });
    if (!ok) { inTower = false; SS.sfx('no'); SS.toast('Önce bu dövüşü bitir'); return; }
    if (ticket) { inv.ticket--; T.used--; SS.persist(); SS.toast(`Boss Bileti kullanıldı · ${inv.ticket} kaldı`); }   // only once the fight has really started
    SS.banner(`KULE · ${f}. KAT`, `${r.name}: ${r.txt}`);
  }
  function done(f, won) {
    inTower = false;
    if (won) {
      T.best = Math.max(T.best, f);
      const r = rewardOf(f), inv = save.inv = save.inv || {};
      save.gems += r.gems; for (const k of ['star', 'ticket']) if (r[k]) inv[k] = (inv[k] || 0) + r[k];
      SS.addMoney(SS.reward() * 12 * SS.moneyMul(), SS.W / 2, SS.H * 0.4, 10); setTimeout(() => SS.giveScroll(2), 1800);
      SS.banner(`${f}. KAT GEÇİLDİ!`, `+${r.gems} elmas${r.star ? ' · Yıldız Taşı' : ''}`, 'win');
      SS.HOOKS.tower && SS.HOOKS.tower.forEach(h => { try { h(f); } catch (e) { /* ignore */ } });
      // back to the ladder for the next floor, once the floor's chest (every 5th) has been seen
      const again = n => { if (SS.R.boss || SS.R.mode || !document.getElementById('panel').classList.contains('hidden')) return; if (document.querySelector('.pk-ov,.ch-ov,.ks-ov')) { if (n < 40) setTimeout(() => again(n + 1), 400); return; } open(); };
      setTimeout(() => again(0), 2600);
    } else {
      T.used++;
      SS.banner('KULE: YENİLDİN', attempts() ? `${attempts()} hak kaldı · güçlen ve tekrar dene` : 'Haklar yarın yenilenir');
    }
    SS.persist(); SS.refreshUI();
  }
  const held = () => !!(SS.R.mode || SS.R.boss && SS.R.boss.ex);   // an Arena run or a fight that has cost a try is on
  function open() {
    const f = T.best + 1, r = rule(f), a = attempts(), tk = (save.inv && save.inv.ticket) || 0;
    SS.openPanel('Kule', 'purple', body => {
      if (SS.hub) SS.hub.tabs(body, 'tower');
      // the tower itself: the three floors ahead, each with its boss at the window, and the room that waits below them
      const box = SS.el('<div class="tw-tower"></div>'), busy = held(), d = diff(f), u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 2; body.appendChild(box);
      box.appendChild(SS.el(`<div class="tw-head"><div><small>En yüksek kat</small><b>${T.best}</b></div><div><small>Bugünkü hak</small><span class="tw-dots">${[0, 1, 2].map(i => `<i class="${i < a ? 'on' : ''}"></i>`).join('')}</span></div>${tk ? `<div><small>Boss Bileti</small><b>${tk}</b></div>` : ''}</div>`));
      for (let k = f + 3; k > f; k--) {
        const rk = rule(k);
        box.appendChild(SS.el(`<div class="tw-st ${k % 10 === 0 ? 'guard' : ''}" style="--in:${(k - f) * 4}%"><i class="tw-eave"></i><div class="tw-wall"><b class="tw-n">${k}</b><span class="tw-win"><img src="assets/ui/boss_${keyOf(k)}.png" alt=""></span><span class="tw-rl"><img src="assets/ui/${rk.icon}.png" alt=""><em>${rk.name}</em></span><div class="tw-rew">${rewTxt(rewardOf(k))}</div></div></div>`));
      }
      const room = SS.el(`<div class="tw-st tw-now ${f % 10 === 0 ? 'guard' : ''}"><i class="tw-eave"></i><div class="tw-room"><div class="tw-big"></div><b class="tw-n">${f}</b>
        <div class="tw-info"><b>${SS.BOSSES[keyOf(f)].name}</b><p class="tw-rule"><img src="assets/ui/${r.icon}.png" alt=""><span><b>${r.name}</b> · ${r.txt}</span></p>
          <p class="tw-hp">Can ${SS.fmt(hpOf(f))} · ${r.time || 30} sn <em class="${d.c}">${d.t}</em></p><div class="tw-rew">${rewTxt(rewardOf(f))}</div>
          <button class="btn ${a > 0 || tk ? 'purple' : 'grey off'} ${busy ? 'off' : ''}">${busy ? 'Boss dövüşü sürüyor' : a > 0 ? 'SAVAŞ' : tk ? 'Bilet ile SAVAŞ' : 'Haklar yarın yenilenir'}</button></div></div></div>`);
      box.appendChild(room); room.querySelector('.btn').onclick = fight; SS.hub.watch(room, () => held() + '/' + attempts() + '/' + T.best, open);
      if (SS.sprites) { const me = SS.sprites.alive(SS.heroId ? SS.heroId(0) : 'NinjaBlue', 'path', u, 'hop'); me.className = 'tw-me'; room.appendChild(me); }
      requestAnimationFrame(() => {
        // a low screen: fewer storeys ahead, so the tabs above and the button below are both in sight. Measured in the
        // layout: on the screen the blocks are still sliding into place
        const foot = e => SS.hub.foot(e, body), btn = room.querySelector('.btn'), low = () => foot(btn) + 22 - body.clientHeight;
        for (let n = 3; low() > 0; n--) { box.classList.add('tight'); if (n < 2 || low() <= 0) break; box.classList.remove('tight'); box.querySelector('.tw-st').remove(); }
        SS.scene.tower(box, f);
        const big = room.querySelector('.tw-big'), fr = SS.sprites && SS.sprites.box(keyOf(f)), dpr = SS.dpr ? SS.dpr() : 1;   // bosses are 34 to 132 pixels wide: as large as the room allows, in whole device pixels
        if (fr && big.clientWidth) big.appendChild(SS.sprites.alive('b:' + keyOf(f), 'wall', Math.min(u, Math.max(1, Math.floor(Math.min(big.clientWidth * 1.06 * dpr / fr[2], (big.clientHeight - 4) * dpr / fr[3]))) / dpr)));
        if (low() > 0) body.scrollTop = Math.max(low(), foot(box) - box.offsetHeight - 6);   // a very low window: past the tabs, never half of them
      });
      body.appendChild(SS.el('<p class="big-note">Galibiyet hak harcamaz. Kat zorluğu sabittir: silah, Doğuş ve Ruh Ağacı ile güçlendikçe daha yükseğe çıkarsın.</p>'));
    });
  }
  SS.tower = { open, attempts, best: () => T.best, fight };
})();

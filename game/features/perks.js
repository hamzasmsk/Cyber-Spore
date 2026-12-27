/* Shuriken Squad feature: Yetenek Kartları — after every boss win pick 1 of 3 cards.
   Cards last for the current run (until the next rebirth), stack up to a cap and change how the squad's
   throws behave (pierce, ricochet, extra blades, frost / fire / lightning / blast on hit, ...), so every run
   builds differently. The game pauses while the cards are shown; if nobody picks (idle play) the first card is
   taken automatically after a few seconds. One reroll per offer for a few gems. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) { console.warn('perks: SS missing'); return; }
  const save = SS.save, AUTO_S = 12, REROLL_GEMS = 5;
  // r: rarity (c common, r rare, e epic) · max stacks · glow: projectile glow colour while the perk is active
  // numbers are kept modest: a card is a build choice, not a free skip past the stage's difficulty (1.0.1 ramp)
  const PERKS = [
    { id: 'sharp', r: 'c', max: 5, name: 'Keskin Uç', icon: 'ic_spike', txt: '+%15 hasar' },
    { id: 'quick', r: 'c', max: 5, name: 'Seri Atış', icon: 'ic_wind', txt: '+%8 atış hızı' },
    { id: 'greed', r: 'c', max: 5, name: 'Altın Yağmuru', icon: 'ic_goldrain', txt: '+%20 altın' },
    { id: 'crit', r: 'c', max: 4, name: 'Zayıf Nokta', icon: 'ic_crit', txt: '+%4 kritik şansı' },
    { id: 'leech', r: 'c', max: 3, name: 'Can Çalma', icon: 'ic_lifesteal', txt: 'Her düşman takıma %1.5 can verir' },
    { id: 'slayer', r: 'c', max: 3, name: 'Boss Kırıcı', icon: 'ic_punch', txt: '+%15 boss hasarı' },
    { id: 'guard', r: 'c', max: 3, name: 'Kalkan', icon: 'ic_guard', txt: '-%12 alınan hasar' },
    { id: 'pierce', r: 'r', max: 2, name: 'Delici', icon: 'ic_pierce', txt: 'Atışlar +1 düşmanı deler' },
    { id: 'bounce', r: 'r', max: 2, name: 'Sekme', icon: 'ic_ring', txt: 'Atışlar +1 kez seker' },
    { id: 'frost', r: 'r', max: 3, name: 'Buz Dokunuşu', icon: 'ic_frost', txt: '%20 şansla dondurur', glow: 'ice' },
    { id: 'flame', r: 'r', max: 3, name: 'Alev Dokunuşu', icon: 'ic_flame', txt: 'Vurulan düşman yanar', glow: 'fire' },
    { id: 'reaper', r: 'r', max: 3, name: 'Biçici', icon: 'ic_scythe', txt: 'Ölen düşman %20 şansla patlar, yanındakilere vurur', glow: 'leaf' },
    { id: 'execute', r: 'r', max: 2, name: 'İnfaz', icon: 'ic_execute', txt: 'Canı %10 altına düşen düşman anında ölür' },
    { id: 'second', r: 'r', max: 1, name: 'İkinci Rüzgar', icon: 'heart', txt: 'Nakavt olacakken bir kez yarım canla kalkar (her boss sonrası yenilenir)' },
    { id: 'multi', r: 'l', max: 1, name: 'Çifte Bıçak', icon: 'ic_twin', txt: '+1 atış (%60 hasar)' },   // legendary: one of the three roads past 2 blades
    { id: 'chain', r: 'e', max: 3, name: 'Şimşek Zinciri', icon: 'ic_chain', txt: '%12 şansla zincir şimşek', glow: 'magic' },
    { id: 'blast', r: 'e', max: 3, name: 'Patlayan Uç', icon: 'ic_explosion', txt: '%12 şansla alan patlaması', glow: 'gold' },
    { id: 'venom', r: 'c', max: 4, name: 'Zehirli Uç', icon: 'ic_venom', txt: 'Vuruşlar zehir biriktirir, bossları da eritir' },
    { id: 'maneki', r: 'c', max: 3, name: 'Şans Kedisi', icon: 'ic_maneki', txt: 'Düşmanlar %5 şansla 5 kat altın bırakır' },
    { id: 'petals', r: 'r', max: 3, name: 'Yaprak Dansı', icon: 'ic_petals', txt: 'Her 6 saniyede keskin yapraklar çevreye savrulur' },
    { id: 'bubble', r: 'r', max: 3, name: 'Köpük Kalkanı', icon: 'ic_bubble', txt: 'Bir vuruşu yutar, 13 saniyede yenilenir' },
    { id: 'storm', r: 'e', max: 3, name: 'Yıldırım Çağrısı', icon: 'ic_storm', txt: 'Her 5 saniyede en güçlü düşmana yıldırım iner' },
    { id: 'echo', r: 'e', max: 3, name: 'Yankı', icon: 'ic_echo', txt: '%12 şansla atış kendini tekrarlar' },
    { id: 'orbit', r: 'e', max: 3, name: 'Dönen Bıçaklar', icon: 'ic_orbit', txt: 'Takımın etrafında 2 shuriken döner, yaklaşanı keser' },
  ];
  const W8 = { c: 6, r: 3, e: 1.5, l: 0.35 }, RNAME = { c: 'Sıradan', r: 'Nadir', e: 'Destansı', l: 'Efsanevi' };
  const legendOpen = () => (save.rebirths || 0) >= 1 || (save.best || 0) >= 30;   // legendary cards only for seasoned players
  const byId = id => PERKS.find(p => p.id === id);
  if (!save.perks || typeof save.perks !== 'object') save.perks = {};
  const n = id => save.perks[id] || 0;
  const total = () => Object.values(save.perks).reduce((a, b) => a + b, 0);

  // ---------------- effects
  const M = SS.MODS;
  M.dmg.push(() => 1 + 0.15 * n('sharp'));
  M.rate.push(() => 1 + 0.08 * n('quick'));
  M.money.push(() => 1 + 0.2 * n('greed'));
  M.crit.push(() => 0.04 * n('crit'));
  M.boss.push(() => 1 + 0.15 * n('slayer'));
  M.taken.push(() => 1 - 0.12 * n('guard'));
  M.pierce.push(() => n('pierce'));
  M.bounce.push(() => n('bounce'));
  M.shots.push(() => Math.min(1, n('multi')));   // the extra blade's 60% hit is applied where the throw is made (game.js)
  SS.HOOKS.kill.push(() => { const sq = SS.squad; if (n('leech') && sq && sq.ko <= 0) sq.hp = Math.min(sq.maxHp, sq.hp + sq.maxHp * 0.015 * n('leech')); });
  SS.HOOKS.shot.push(q => {   // tint the throw with the strongest elemental card so the build is visible
    if (!q) return; let best = null, bn = 0;
    for (const p of PERKS) if (p.glow && n(p.id) > bn) { bn = n(p.id); best = p.glow; }
    if (best) q.pg = best;
  });
  SS.HOOKS.hit.push((q, c, isB) => {
    if (q.special) return;
    const x = q.x, y = q.y;
    if (!isB && n('frost') && Math.random() < 0.1 + 0.1 * n('frost')) { c.slow = 2.5; SS.fx('fx_ice', c.x, SS.aimY(c), 0.5, 0.4); }
    if (!isB && n('flame')) { c.burn = 2; c.burnD = Math.max(c.burnD || 0, q.dmg * 0.1 * n('flame')); c.burnT = c.burnT || 0.4; }
    if (n('chain') && Math.random() < 0.12) SS.chainBolt(c, q.dmg * (0.4 + 0.2 * n('chain')), 1 + n('chain'));
    if (n('blast') && Math.random() < 0.12) {
      SS.boom(x, y, 0.5); SS.vfx('burst', 'gold', x, y, 0.5, 0.25);
      for (const e of SS.R.en) if (e !== c && !e.dead && Math.hypot(e.x - x, SS.aimY(e) - y) < 64 * SS.U) SS.damage(e, q.dmg * (0.4 + 0.2 * n('blast')), false, false);
    }
  });
  // İnfaz: a hit that leaves an enemy under 10% (5% per extra card) finishes it
  SS.HOOKS.hit.push((q, c, isB) => {
    if (isB || !n('execute') || !c || c.dead || c.treasure) return;
    if (c.hp > 0 && c.hp < c.maxHp * (0.05 + 0.05 * n('execute'))) { SS.damage(c, c.hp + 1, false, false); SS.addText && SS.addText(c.x, c.y - 14 * SS.P, 'İNFAZ', 'word'); }
  });
  // Biçici: kills can burst and take the neighbours with them (one level of chain, so hordes melt)
  let reapT = 0;
  SS.HOOKS.kill.push(e => {
    if (!n('reaper') || !e || e.reaped || SS.R.t - reapT < 0.03 || Math.random() > 0.2) return;
    reapT = SS.R.t;
    const dmg = SS.enemyHp() * 0.4 * (0.6 + 0.4 * n('reaper')), r = (52 + 8 * n('reaper')) * SS.U;
    SS.vfx('ring', 'leaf', e.x, e.y - 8 * SS.P, 0.8, 0.3); SS.vfx('burst', 'leaf', e.x, e.y - 8 * SS.P, 0.6, 0.25);
    for (const o of SS.R.en) if (o !== e && !o.dead && !o.treasure && Math.hypot(o.x - e.x, o.y - e.y) < r) { o.reaped = true; SS.damage(o, dmg, false, false); o.reaped = false; }
  });
  // İkinci Rüzgar: one save from a knockout per boss
  let winds = n('second');
  SS.HOOKS.bossWin.push(() => { winds = n('second'); });
  SS.HOOKS.perk.push(p => { if (p.id === 'second') winds = n('second'); });
  SS.HOOKS.hurt.push(() => {
    const sq = SS.squad; if (!sq || sq.hp > 0 || winds <= 0 || SS.R.mode) return;
    winds--; sq.hp = sq.maxHp * 0.5; sq.inv = 1.5;
    const L0 = SS.leader; if (L0) { SS.vfx('ring', 'leaf', L0.x, L0.y - 8 * SS.P, 1.6, 0.5); SS.vfx('burst', 'gold', L0.x, L0.y - 10 * SS.P, 1, 0.4); }
    SS.banner('İKİNCİ RÜZGAR!', 'Takım ayağa kalktı'); SS.sfx('skill', 0);
  });
  // Dönen Bıçaklar: 2 shuriken per card circle the squad and cut whatever comes close
  let orbA = 0, orbT = 0;
  SS.HOOKS.update.push(dt => {
    const k = n('orbit'), L0 = SS.leader; if (!k || !L0 || SS.R.paused) return;
    orbA += dt * 3.2; orbT -= dt; if (orbT > 0) return; orbT = 0.2;
    const N = 2 * k, rad = 54 * SS.U, dmg = SS.dmgPerShot() * 0.35 * (1 + 0.25 * (k - 1));
    for (let i = 0; i < N; i++) {
      const a = orbA + i * Math.PI * 2 / N, x = L0.x + Math.cos(a) * rad, y = L0.y - 10 * SS.P + Math.sin(a) * rad * 0.6;
      for (const e of SS.R.en) if (!e.dead && !e.treasure && Math.hypot(e.x - x, SS.aimY(e) - y) < 22 * SS.U) { SS.damage(e, dmg, false, false); break; }
    }
  });
  SS.HOOKS.render.push(() => {
    const k = n('orbit'), L0 = SS.leader; if (!k || !L0 || (SS.R.sq && SS.R.sq.ko > 0)) return;
    const N = 2 * k, rad = 54 * SS.U, f = Math.floor(SS.R.t * 20) % 8;
    for (let i = 0; i < N; i++) {
      const a = orbA + i * Math.PI * 2 / N;
      SS.spr(`pps_Shuriken_${f}`, L0.x + Math.cos(a) * rad, L0.y - 10 * SS.P + Math.sin(a) * rad * 0.6, 0.6, 0.5, 0.5);
    }
  });
  // Zehirli Uç: every hit adds a dose (ten at most, they wear off together); the poison bites twice a second, a boss too
  let venT = 0;
  SS.HOOKS.hit.push((q, c) => { const k = n('venom'); if (!k || q.special || !c || c.dead || c.treasure) return; c.ven = 4; c.venS = Math.min(10, (c.venS || 0) + 1); c.venD = Math.max(c.venD || 0, SS.dmgPerShot() * 0.06 * k); });
  function poison(e, isB, show) {
    if (!(e.ven > 0) || e.dead) return false; e.ven -= 0.5; if (e.ven <= 0) { e.venS = 0; e.venD = 0; return false; }
    if (show) { const y = SS.aimY(e); SS.vfx('burst', 'jade', e.x, y - 4 * SS.P, 0.35, 0.22); SS.part({ k: 'anim', a: 'fxp_bit', x: e.x, y, vx: 0, vy: -20 * SS.U, s: 1, life: 0.5, max: 0.5, ay: 0.5 }); }
    SS.damage(e, e.venD * e.venS * 0.5, false, isB); return true;
  }
  // Şans Kedisi: the kill hook runs before the gold is counted
  SS.HOOKS.kill.push(e => { const k = n('maneki'); if (!k || !e || e.treasure || Math.random() >= 0.05 * k) return; e.gold = (e.gold || 1) * 5; SS.addText(e.x, e.y - 24 * SS.P, 'x5', 'crit'); SS.vfx('burst', 'gold', e.x, e.y - 10 * SS.P, 0.6, 0.28); SS.sfx('gold', 0.2, e.x); });
  // Yaprak Dansı: a ring of petals leaves the captain on a widening spiral; each cuts three enemies at most
  const PET = []; let petT = 3;
  function scatter() {
    const k = n('petals'), L0 = SS.leader, N = 6 + 2 * k; SS.vfx('ring', 'sakura', L0.x, L0.y - 8 * SS.P, 1.3, 0.4); SS.sfx('throw2', 0, L0.x, 5);
    for (let i = 0; i < N; i++) PET.push({ a: i / N * 6.283, t: 0, x: L0.x, y: L0.y - 8 * SS.P, cx: L0.x, cy: L0.y - 8 * SS.P, hit: new Set(), dmg: SS.dmgPerShot() * (0.5 + 0.2 * k) });
  }
  // Köpük Kalkanı: the bubble round the captain takes one blow and bursts
  let bub = 0; const SKIN = [];
  // its skin, drawn once for each of three wobbles: a thin shining edge with a touch of rainbow; the captain stays in full view
  function skin(f) {
    if (SKIN[f]) return SKIN[f]; const cv = SKIN[f] = document.createElement('canvas'), g = cv.getContext('2d'), rx = 13 + [0, 0.6, -0.4][f], ry = 13 + [0, -0.6, 0.5][f]; cv.width = cv.height = 30;
    for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) {
      const dx = (x - 14.5) / rx, dy = (y - 14.5) / ry, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx); if (d > 1) continue;
      g.fillStyle = d > 0.915 ? (a < -1.1 && a > -2.9 ? '#fff' : a > -1.1 && a < 0.35 ? 'rgba(255,205,240,.92)' : a >= 0.35 && a < 1.5 ? 'rgba(190,214,255,.92)' : 'rgba(150,232,255,.92)')
        : d > 0.76 && d < 0.86 && a > -2.75 && a < -2 ? 'rgba(255,255,255,.95)' : d > 0.72 && d < 0.82 && a > 0.62 && a < 0.95 ? 'rgba(255,255,255,.75)' : d > 0.8 ? 'rgba(190,240,255,.26)' : 'rgba(190,240,255,.07)';
      g.fillRect(x, y, 1, 1);
    }
    return cv;
  }
  SS.HOOKS.block.push(() => {
    if (!n('bubble') || bub > 0) return false; const L0 = SS.leader; bub = 16 - 3 * n('bubble');
    if (L0) { SS.vfx('ring', 'ice', L0.x, L0.y - 8 * SS.P, 1.5, 0.35); SS.vfx('burst', 'ice', L0.x, L0.y - 8 * SS.P, 1, 0.3); SS.sfx('hit_ice', 0, L0.x, 7); } return true;
  });
  // Yankı: the same ninja throws once more, a breath later
  const ECHO = []; let echoing = false;
  SS.HOOKS.shot.push(q => { if (echoing) { q.pg = 'magic'; return; } const k = n('echo'), h = q && q.from; if (!k || !h || h.echoAt === SS.R.t) return; h.echoAt = SS.R.t; if (Math.random() < 0.12 * k) ECHO.push({ h, t: 0.14 }); });
  // Yıldırım Çağrısı: the sky picks the strongest enemy in sight
  let stormT = 4;
  function strike() {
    const R = SS.R, k = n('storm'); let e = R.boss && R.boss.arrive >= 1 ? R.boss : null; if (!e) for (const x of R.en) if (!x.dead && x.y > SS.H * 0.1 && (!e || x.hp > e.hp)) e = x;
    if (!e) return false; R.specs.push({ k: 'strike', tgt: e, t: 0, tele: 0.18, dmg: SS.dmgPerShot() * (5 + 3 * k), done: false }); return true;
  }
  SS.HOOKS.update.push(dt => {
    const R = SS.R, L0 = SS.leader; if (R.paused || !L0) return; const down = R.sq && R.sq.ko > 0, foes = !down && (R.boss ? R.boss.arrive >= 1 : R.en.length > 0);
    if (n('venom') && (venT -= dt) <= 0) { venT = 0.5; let m = 0; for (let i = R.en.length - 1; i >= 0; i--) if (R.en[i] && poison(R.en[i], false, m < 6)) m++; if (R.boss) poison(R.boss, true, true); }
    if (bub > 0) { bub -= dt; if (bub <= 0 && n('bubble')) SS.vfx('ring', 'ice', L0.x, L0.y - 8 * SS.P, 0.8, 0.3); }
    if (n('petals') && foes && (petT -= dt) <= 0) { petT = 6; scatter(); }
    if (n('storm') && foes && (stormT -= dt) <= 0) stormT = strike() ? 5 : 0.5;
    for (let i = ECHO.length - 1; i >= 0; i--) { const c = ECHO[i]; c.t -= dt; if (c.t > 0) continue; ECHO.splice(i, 1); if (down) continue; echoing = true; try { SS.throwNow(c.h); } finally { echoing = false; } SS.vfx('ring', 'magic', c.h.x, c.h.y - 10 * SS.P, 0.5, 0.2); }
    for (let i = PET.length - 1; i >= 0; i--) {
      const p = PET[i]; p.t += dt; if (p.t > 1.25) { PET.splice(i, 1); continue; }
      const r = (20 + 165 * p.t) * SS.U, a = p.a + p.t * 3.4; p.x = p.cx + Math.cos(a) * r; p.y = p.cy + Math.sin(a) * r * 0.85; if (p.hit.size > 2) continue;
      for (const e of R.en) if (!e.dead && !p.hit.has(e) && Math.abs(e.x - p.x) < 18 * SS.U && Math.abs(SS.aimY(e) - p.y) < 20 * SS.U) { p.hit.add(e); SS.damage(e, p.dmg, false, false); break; }
      const b = R.boss; if (b && b.arrive >= 1 && !p.hit.has(b) && Math.hypot(b.x - p.x, SS.aimY(b) - p.y) < 34 * SS.U) { p.hit.add(b); SS.damage(b, p.dmg, false, true); }
    }
  });
  SS.HOOKS.render.push(() => {
    const L0 = SS.leader; if (!L0) return; const c = SS.ctx, t = SS.R.t;
    if (PET.length) { const ga = c.globalAlpha; for (const p of PET) { c.globalAlpha = ga * Math.min(1, (1.25 - p.t) * 4); SS.spr(`p_Petal_${(Math.floor(t * 14) + Math.floor(p.a * 3)) % 4}`, p.x, p.y, 1, 0.5, 0.5); } c.globalAlpha = ga; }
    if (n('bubble') && bub <= 0 && !(SS.R.sq && SS.R.sq.ko > 0)) { const w = 30 * SS.P, b = Math.floor(t * 4) % 4; c.drawImage(skin(b === 3 ? 0 : b), Math.round(L0.x - w / 2), Math.round(L0.y - 9 * SS.P - w / 2), w, w); }
  });
  SS.HOOKS.rebirth.push(() => { save.perks = {}; winds = 0; PET.length = ECHO.length = 0; });

  // ---------------- the offer
  function roll(k) {
    const pool = PERKS.filter(p => n(p.id) < p.max && (p.r !== 'l' || legendOpen())), out = [];
    while (out.length < k && pool.length) {
      const w = p => W8[p.r] * (p.r === 'c' ? 1 : 1 + 0.08 * total());   // longer runs see more rare / epic cards
      const sum = pool.reduce((a, p) => a + w(p), 0); let r = Math.random() * sum, i = 0;
      while (i < pool.length - 1 && (r -= w(pool[i])) > 0) i++;
      out.push(pool.splice(i, 1)[0]);
    }
    return out;
  }
  let ov = null, timer = 0, due = 0;
  function offer() {
    if (ov) return; if (SS.R.boss || SS.R.mode || SS.R.reborn) { due = setTimeout(offer, 1000); return; }   // another fight has begun meanwhile (the tower, the Arena): the pick comes after it, it used to be lost
    const cards = roll(3);
    if (!cards.length) { const g = 3; save.gems += g; SS.toast(`Tüm kartlar dolu · +${g} elmas`); return; }
    show(cards, false);
  }
  function show(cards, rerolled) {
    close(true);
    SS.R.slowmo = true;   // slow motion, not a freeze: the squad keeps walking while you choose
    ov = SS.el(`<div class="pk-ov"><div class="pk-box"><div class="pk-title">YETENEK SEÇ<small>${(SS.save.best || 1) >= 8 ? 'Bu Doğuşun sonuna kadar geçerli' : 'Bu tur boyunca geçerli'} · ${total()} kart</small></div><div class="pk-row"></div>
      <div class="pk-foot"><button class="btn grey pk-rr ${rerolled || save.gems < REROLL_GEMS ? 'off' : ''}"><img src="assets/ui/kit/gem_s.png" alt="">${REROLL_GEMS} · Yenile</button>${!rerolled && SS.Ads && SS.Ads.offer('reroll') ? `<button class="btn green pk-ad"><img src="assets/ui/play.png" alt="">${SS.Ads.noads() ? 'Ücretsiz' : 'İzle'} · Yenile</button>` : ''}</div><div class="pk-t"><i></i></div></div></div>`);
    const row = ov.querySelector('.pk-row');
    cards.forEach((p, i) => {
      const have = n(p.id);
      const c = SS.el(`<button class="pk-card ${p.r}" data-id="${p.id}" style="animation-delay:${i * 0.07}s"><span class="pk-rar">${RNAME[p.r]}</span><div class="pk-ico"><img src="assets/ui/${p.icon}.png" alt=""></div>
        <b>${p.name}</b><p>${p.txt}</p><span class="pk-lv">${[...Array(p.max)].map((_, k) => `<i class="${k < have ? 'on' : k === have ? 'new' : ''}"></i>`).join('')}</span></button>`);
      c.onclick = () => pick(p, c, true);
      row.appendChild(c);
    });
    const adb = ov.querySelector('.pk-ad');
    if (adb) adb.onclick = async () => {   // the timer keeps running while the ad plays, so pause it
      if (rerolled || adb.classList.contains('off')) return; adb.classList.add('off'); clearInterval(timer);
      if (await SS.Ads.show('reroll')) { SS.sfx('tick', 0); show(roll(3), true); } else show(cards, false);
    };
    ov.querySelector('.pk-rr').onclick = e => {
      if (rerolled || save.gems < REROLL_GEMS) return;
      save.gems -= REROLL_GEMS; SS.sfx('tick', 0); SS.refreshUI(); show(roll(3), true);
    };
    document.getElementById('ui').appendChild(ov);
    SS.sfx('bonus', 0);
    const bar = ov.querySelector('.pk-t i'); let gone = 0, last = performance.now();
    clearInterval(timer);
    timer = setInterval(() => {
      const t = performance.now(); gone += Math.min(250, t - last); last = t;   // time away from the game does not count: nobody comes back to a card they did not choose
      const k = gone / (AUTO_S * 1000);
      if (bar) bar.style.width = Math.max(0, 100 - k * 100) + '%';
      if (k >= 1) pick(cards[0], row.children[0]);
    }, 100);
  }
  function pick(p, el, hand) {   // hand: the player chose it, the clock did not
    if (!ov || ov.dataset.done) return;
    ov.dataset.done = '1'; clearInterval(timer);
    save.perks[p.id] = n(p.id) + 1; SS.persist(); SS.refreshUI(); SS.HOOKS.perk.forEach(h => { try { h(p, !!hand); } catch (e) { /* ignore */ } });
    if (el) el.classList.add('chosen');
    SS.sfx('accept', 0); SS.sfx('magic', 0);
    const L0 = SS.leader;
    if (L0) { SS.vfx('ring', p.glow || (p.r === 'l' ? 'gold' : p.r === 'e' ? 'magic' : p.r === 'r' ? 'ice' : 'gold'), L0.x, L0.y - 8 * SS.P, 1.5, 0.5); SS.vfx('burst', p.glow || 'gold', L0.x, L0.y - 10 * SS.P, 1, 0.4); }
    setTimeout(() => close(), 380);
  }
  function close(silent) {
    clearInterval(timer);
    if (ov) { ov.remove(); ov = null; }
    if (!silent) SS.R.slowmo = false;
  }
  SS.HOOKS.bossWin.push(() => { clearTimeout(due); due = setTimeout(offer, 3400); });   // after the victory strip (game.js lootOpen)
  SS.HOOKS.rebirth.push(() => clearTimeout(due));   // the cards belong to a run
  setInterval(() => { if (SS.R.slowmo && !ov) SS.R.slowmo = false; }, 1000);   // never left in slow motion if the cards vanish another way

  // list for the rebirth panel / anywhere else
  function list() { return PERKS.filter(p => n(p.id)).map(p => ({ ...p, n: n(p.id) })); }
  SS.perks = { PERKS, list, offer, total };
})();

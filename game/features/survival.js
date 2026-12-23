/* Shuriken Squad feature: Hayatta Kal (survival mode) — a 150-second run in the same field.
   Enemies rush the squad from every side in growing numbers; their toughness is set from the squad's own damage,
   so the run is always a fight whatever stage you are on. Every few kills the run levels up and you pick 1 of 3
   run-only boosts. Steer to dodge (the autopilot also keeps its distance). A knock-out ends the run.
   Rewards scale with kills and survival (gems, scrolls, souls after the first rebirth); a full run adds a chest.
   One free run a day; a Boss Bileti buys another. Lives as the "Arena" tab of the Görev hub. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) return;
  const save = SS.save, R = SS.R, RUN = 150;
  if (!save.surv || typeof save.surv !== 'object') save.surv = { best: 0, bestT: 0, day: '', runs: 0 };
  const S = save.surv;
  const free = () => SS.newDay(S.day);
  const BOOSTS = [
    { id: 'dmg', name: 'Öfke', txt: '+%40 hasar', icon: 'ic_axe' },
    { id: 'rate', name: 'Çeviklik', txt: '+%30 atış hızı', icon: 'ic_agile' },
    { id: 'heal', name: 'Nefes', txt: 'Takımı tamamen iyileştir', icon: 'ic_heal' },
    { id: 'nova', name: 'Şok Dalgası', txt: 'Her 6 sn çevreye patlama', icon: 'ic_wave' },
    { id: 'pierce', name: 'Delici Uç', txt: 'Atışlar +1 düşmanı deler', icon: 'ic_fork' },
    { id: 'slow', name: 'Ağır Hava', txt: 'Düşmanlar %25 yavaş', icon: 'ic_rain' },
  ];
  let run = null;
  const prevBusy = SS.busy; SS.busy = () => !!run || (prevBusy ? prevBusy() : false);
  const lv = id => (run && run.b[id]) || 0;
  SS.MODS.dmg.push(() => 1 + 0.4 * lv('dmg'));
  SS.MODS.rate.push(() => 1 + 0.3 * lv('rate'));
  SS.MODS.pierce.push(() => lv('pierce'));

  // HUD strip
  const hud = SS.el('<div class="sv-hud hidden"><b class="sv-t">2:30</b><span class="sv-k">0</span><i class="sv-bar"><i></i></i><small class="sv-lv">Sv.1</small></div>');
  document.getElementById('ui').appendChild(hud);

  function start() {
    if (run || R.boss || R.mode || R.reborn || R.phase === 'wait') { SS.sfx('no'); SS.toast(R.boss ? 'Önce boss dövüşünü bitir' : 'Önce bu dövüşü bitir'); return; }
    if (!free()) { const inv = save.inv || {}; if (inv.ticket > 0) { inv.ticket--; SS.toast(`Boss Bileti kullanıldı · ${inv.ticket} kaldı`); } else { SS.sfx('no'); SS.toast('Bugünkü ücretsiz koşu kullanıldı · Boss Bileti gerekir'); return; } }
    else S.day = SS.clock.dayStr();
    SS.closePanel(); S.runs++;
    for (const e of R.en) { e.dead = true; SS.puff(e.x, e.y, 1); }
    R.eb.length = 0; R.mode = 'surv'; R.phase = 'surv'; R.toSpawn = 0;
    if (R.sq) { R.sq.hp = R.sq.maxHp; R.sq.ko = 0; }
    // toughness from the squad's real damage per second: an early rusher dies in ~0.4 s of focused fire
    const dps = SS.dmgPerShot() * SS.fireRate() * (SS.teamPower ? SS.teamPower() : Math.max(1, save.team));
    run = { t: 0, kills: 0, lvl: 1, next: 12, spawnT: 0.5, b: {}, novaT: 6, base: dps * 0.4, over: false };
    hud.classList.remove('hidden'); const gl = document.getElementById('goal'); if (gl) gl.classList.add('sv-hide'); SS.banner('HAYATTA KAL!', '150 saniye · her yönden geliyorlar'); SS.sfx('boss', 0); R.shake = 6;
    SS.persist();
  }
  function spawnOne() {
    const W = SS.W, H = SS.H, U = SS.U, side = Math.random();
    SS.spawnEnemy('none'); const e = R.en[R.en.length - 1]; if (!e) return;
    const k = Math.pow(1.13, run.t / 10) * (0.9 + Math.random() * 0.2), tough = Math.random() < Math.min(0.25, run.t / 400);
    e.hp = e.maxHp = run.base * k * (tough ? 4 : 1); e.sc = tough ? 1.5 : 1; e.elite = tough; e.vr = null;
    e.rush = true; e.ranged = false; e.gold = 0.25; e.dmg = (100 + 12 * (save.stage - 1)) * 0.06 * (tough ? 2 : 1);
    e.sp = 70 * U * (1 + run.t / 220) * Math.pow(0.75, lv('slow')) * (e.d && e.d.spd || 1);
    if (side < 0.5) { e.x = Math.random() * W; e.y = 110; } else { e.x = side < 0.75 ? -10 : W + 10; e.y = 200 + Math.random() * (H - 420); }
    e.surv = true;
  }
  SS.HOOKS.update.push(dt => {
    if (!run || run.over || R.paused) return;
    run.t += dt;
    // spawn pacing: from ~1.3/s to ~5/s, more on screen as the run goes on
    run.spawnT -= dt;
    const cap = 10 + Math.floor(run.t / 12) * 2;
    if (run.spawnT <= 0 && R.en.length < cap) { const burst = 1 + Math.floor(run.t / 45); for (let i = 0; i < burst; i++) spawnOne(); run.spawnT = Math.max(0.2, 0.8 - run.t / 220); }
    if (lv('nova')) { run.novaT -= dt; if (run.novaT <= 0) { run.novaT = 6; const L = SS.leader; if (L) { SS.boom(L.x, L.y - 8 * SS.P, 1.5); SS.areaHit(L.x, L.y - 8 * SS.P, (105 + 15 * lv('nova')) * SS.U, run.base * 3 * lv('nova') * Math.pow(1.13, run.t / 10)); } } }
    const left = Math.max(0, RUN - run.t), m = Math.floor(left / 60), s = Math.floor(left % 60);
    hud.querySelector('.sv-t').textContent = `${m}:${String(s).padStart(2, '0')}`;
    hud.querySelector('.sv-k').textContent = `${run.kills} düşman`;
    hud.querySelector('.sv-bar i').style.width = Math.min(100, (run.kills - (run.prev || 0)) / (run.next - (run.prev || 0)) * 100) + '%';
    hud.querySelector('.sv-lv').textContent = 'Sv.' + run.lvl;
    if (left <= 0) end(true);
  });
  SS.HOOKS.kill.push(e => {
    if (!run || !e || !e.surv) return;
    run.kills++;
    if (run.kills >= run.next && !run.over && !(R.sq && R.sq.ko > 0)) { run.prev = run.next; run.lvl++; run.next += 10 + run.lvl * 4; levelUp(); }
  });
  SS.HOOKS.ko.push(() => { if (run && !run.over) setTimeout(() => end(false), 900); });

  function levelUp() {
    R.paused = true; SS.sfx('bonus', 0);
    // never a card that would do nothing: healing a squad in full health, a third Delici Uç or Ağır Hava
    const pool = BOOSTS.filter(b => b.id === 'heal' ? R.sq && R.sq.hp < R.sq.maxHp * 0.95 : !((b.id === 'pierce' || b.id === 'slow') && lv(b.id) >= 2)).sort(() => Math.random() - 0.5).slice(0, 3);
    const ov = SS.el(`<div class="pk-ov sv-up"><div class="pk-box"><div class="pk-title">SEVİYE ${run.lvl}<small>Bu koşu için bir güç seç</small></div><div class="pk-row"></div><div class="pk-t"><i></i></div></div></div>`);
    const row = ov.querySelector('.pk-row');
    let done = false;
    const pickB = (b, el) => {
      if (done) return; done = true; clearInterval(tm);
      if (b.id === 'heal') { if (R.sq) R.sq.hp = R.sq.maxHp; } else if (run) run.b[b.id] = lv(b.id) + 1;   // the run may have ended meanwhile
      el && el.classList.add('chosen'); SS.sfx('accept', 0);
      setTimeout(() => { ov.remove(); R.paused = false; }, 300);
    };
    pool.forEach((b, i) => { const c = SS.el(`<button class="pk-card r" style="animation-delay:${i * 0.06}s"><span class="pk-rar">Koşu</span><div class="pk-ico"><img src="assets/ui/${b.icon}.png" alt=""></div><b>${b.name}</b><p>${b.txt}</p><span class="pk-lv">${lv(b.id) ? '×' + (lv(b.id) + 1) : ''}</span></button>`); c.onclick = () => pickB(b, c); row.appendChild(c); });
    document.getElementById('ui').appendChild(ov);
    const bar = ov.querySelector('.pk-t i'); let gone = 0, last = performance.now();
    const tm = setInterval(() => { const t = performance.now(); gone += Math.min(250, t - last); last = t; const k = gone / 8000; bar.style.width = Math.max(0, 100 - k * 100) + '%'; if (k >= 1) pickB(pool[0], row.children[0]); }, 100);
  }

  function end(survived) {
    if (!run || run.over) return;
    run.over = true;
    const lvl = document.querySelector('.pk-ov.sv-up'); if (lvl) { lvl.remove(); R.paused = false; }   // no level-up card left behind
    const k = run.kills, t = Math.min(RUN, run.t);
    for (const e of R.en) if (e.surv && !e.dead) { e.dead = true; SS.puff(e.x, e.y, 1); }
    R.eb.length = 0; hud.classList.add('hidden'); const gl = document.getElementById('goal'); if (gl) gl.classList.remove('sv-hide');
    const gems = Math.floor(k / 8) + (survived ? 15 : 0), scrolls = Math.floor(k / 35) + (survived ? 2 : 0), souls = (save.rebirths || 0) > 0 ? Math.floor(k / 90) + (survived ? 1 : 0) : 0;
    const rec = k > S.best; S.best = Math.max(S.best, k); S.bestT = Math.max(S.bestT, Math.floor(t));
    save.gems += gems; if (scrolls) SS.giveScroll(scrolls); if (souls && save.tree) save.tree.souls = (save.tree.souls || 0) + souls;
    const finish = () => {
      run = null; R.mode = null; R.phase = 'advance'; R.advLeft = 160 * SS.U; R.advSpd = 110 * SS.U;
      if (R.sq && R.sq.ko > 0) { R.sq.ko = 0.01; }
      SS.persist(); SS.refreshUI();
    };
    SS.sfx(survived ? 'win' : 'fail', 0); if (SS.missions) SS.missions.bump('arena', 1);
    SS.openPanel(survived ? 'Hayatta Kaldın!' : 'Koşu Bitti', survived ? 'green' : 'red', body => {
      const end = SS.el(`<div class="rk-stage sv-end"><div class="rk-land"></div><i class="cab-h bare"></i>${rec ? '<b class="ks-sign rk-sign">Yeni rekor!</b>' : ''}<div class="rk-me"><i></i></div>
        <div class="rk-info"><small>Düşman</small><b>${k}</b><div class="sv-two"><span><small>Süre</small><b>${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}</b></span><span><small>Seviye</small><b>${run.lvl}</b></span></div></div><i class="cab-b"></i></div>`);
      body.appendChild(end); if (SS.scene) SS.scene.region(end.querySelector('.rk-land'), { bi: SS.BIOMES.indexOf(SS.biome()), top: 0.1, low: 0, road: 0.25 });
      if (SS.sprites) end.querySelector('.rk-me').prepend(SS.sprites.alive(SS.heroId(0), 'dress', parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--b')) || 3, survived ? 'cheer' : 'look'));
      const won = [['gem_big', gems, 'elmas', 'blue'], ['ic_scroll', scrolls, 'parşömen', 'amber'], ['ic_soul', souls, 'ruh', 'violet']].filter(q => q[1] > 0);
      if (won.length) body.appendChild(SS.el(`<div class="cab sv-won" style="max-width:calc(${won.length * 60}*var(--u))"><i class="cab-h bare"></i><div class="cab-row">${won.map(q => `<span class="cab-n l-${q[3]}"><span class="cab-p"><img src="assets/ui/${q[0]}.png" alt=""></span></span>`).join('')}</div><i class="cab-b"></i><div class="ch-say">${won.map(q => `<span class="ch-item">${q[1]} ${q[2]}</span>`).join('')}</div></div>`));
      const b = SS.el('<button class="btn green wide">DEVAM</button>'); b.onclick = () => { SS.closePanel(); }; body.appendChild(b);
    });
    finish();
    if (survived && SS.chest) { const k = ['atk', 'gold', 'guard'][Math.floor(Math.random() * 3)], t = Math.min(4, 1 + Math.floor((save.best || 1) / 20)); if (SS.charms) SS.charms.give(k, t); setTimeout(() => SS.chest([{ icon: 'cm_' + k, label: `Tılsım Sv.${t}` }], 'Hayatta Kalma sandığı'), 600); }
  }

  // Arena tab content
  function open() {
    SS.openPanel('Arena', 'purple', body => {
      if (SS.hub) SS.hub.tabs(body, 'surv');
      const ring = SS.el(`<div class="ar-scene"><div class="tw-head"><div><small>Rekor</small><b>${S.best}</b></div><div><small>Bugün</small><b>${free() ? 'Ücretsiz' : 'Bilet'}</b></div><div><small>Bilet</small><b>${(save.inv && save.inv.ticket) || 0}</b></div></div></div>`); body.appendChild(ring); SS.scene.arena(ring);
      const wall = SS.el('<div class="ms-board ar-wall"></div>'), can = free() || ((save.inv && save.inv.ticket) || 0) > 0; body.appendChild(wall);
      const run1 = SS.el(`<div class="ms-note ar-post"><div class="hp-win"></div><div class="ms-txt"><h4>Hayatta Kal</h4><p>150 saniye boyunca her yönden gelen sürülere dayan. Düşman yendikçe seviye atla ve koşu güçleri seç. Parmağınla kaçabilirsin.</p></div>
        <p class="ar-get">Ödül: her 8 düşmana 1 elmas, parşömen ve (Doğuştan sonra) ruh. Sonuna kadar dayanırsan tılsım sandığı.</p></div>`), win = run1.firstChild, u = SS.scene ? SS.scene.unit() : 2;
      if (SS.sprites) SS.biome().pool.slice(0, 3).forEach((m, i) => { const c = SS.sprites.alive('m:' + m, 'wall', u); c.style.left = `calc(50% + ${[-13, 13, 0][i]}*var(--u))`; if (i === 2) c.style.zIndex = 1; win.appendChild(c); });
      const b = SS.el(`<button class="btn ${can ? 'purple' : 'grey off'}">${free() ? 'BAŞLA' : can ? 'Bilet ile BAŞLA' : 'Yarın tekrar'}</button>`); run1.appendChild(b); wall.appendChild(run1);
      b.onclick = () => { if (can) start(); }; if (SS.journey && SS.journey.poster) wall.appendChild(SS.journey.poster());
    });
  }
  SS.survival = { open, start, get running() { return !!run; }, free };
})();

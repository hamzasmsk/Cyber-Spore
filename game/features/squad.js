/* Shuriken Squad — the skills of the later ninjas (TEAM 5-7, game.js); each works only while its ninja is on the field.
   Ayaz: a hit may freeze the enemy it lands on. Poyraz: every few seconds a whirlwind throws the horde back from the
   squad. Şifa: the squad heals all through a fight, not only once it is calm. Levels: game.js PERK_TXT says the same. */
'use strict';
(() => {
  const SS = window.SS; if (!SS) return;
  const R = SS.R, who = i => R.heroes.find(h => h.i === i);
  // Ayaz
  SS.HOOKS.hit.push((q, c, isB) => {
    if (isB || q.special || !c || c.dead || !SS.onField(5) || Math.random() >= 0.15 + 0.01 * (SS.hlv(5) - 1)) return;
    c.slow = Math.max(c.slow || 0, 2); SS.fx('fx_ice', c.x, SS.aimY(c), 0.5, 0.35);
  });
  // Poyraz
  let gust = 4, wind = 0;
  function blow(h) {
    const U = SS.U, P = SS.P, sq = SS.squad, x = sq.x, y = sq.y - 6 * P, dmg = SS.dmgPerShot() * SS.supportDmg(6);
    wind = 0.55; SS.sfx('throw2', 0, x); SS.sfx('skill', 0, x, 5); SS.vfx('ring', 'leaf', x, y, 2.4, 0.5); SS.vfx('ring', 'ice', x, y, 1.6, 0.4);
    for (const e of R.en) { const d = Math.hypot(e.x - x, e.y - y); if (e.dead || e.treasure || d > 190 * U) continue; e.kb = Math.max(e.kb || 0, (150 - d * 0.4) * U); SS.damage(e, dmg, false, false); }
    if (R.boss && R.boss.arrive >= 1 && Math.hypot(R.boss.x - x, R.boss.y - y) < 190 * U) SS.damage(R.boss, dmg * 2, false, true);
    if (h) h.atk = 0.3;
  }
  // Şifa
  let beat = 0;
  SS.HOOKS.update.push(dt => {
    const sq = SS.squad; if (!sq || R.paused || sq.ko > 0) return;
    if (wind > 0) wind -= dt;
    if (SS.onField(6) && R.phase === 'fight') { gust -= dt; if (gust <= 0 && (R.boss || R.en.some(e => !e.dead && Math.hypot(e.x - sq.x, e.y - sq.y) < 170 * SS.U))) { gust = 8 - 0.2 * (SS.hlv(6) - 1); blow(who(6)); } }
    if (SS.onField(7) && sq.hp < sq.maxHp && R.phase === 'fight') {
      sq.hp = Math.min(sq.maxHp, sq.hp + sq.maxHp * (0.006 + 0.0005 * (SS.hlv(7) - 1)) * dt); beat -= dt;
      if (beat <= 0) { beat = 2; const h = who(7); if (h && !SS.save.eco) { SS.vfx('ring', 'sakura', h.x, h.y - 6 * SS.P, 0.8, 0.45); for (const m of R.heroes) SS.part({ k: 'anim', a: 'fxp_petal', x: m.x, y: m.y - 14 * SS.P, vx: 0, vy: -26 * SS.U, s: 1, life: 0.7, max: 0.7, ay: 0.5 }); } }
    }
  });
  // the whirlwind: arcs of wind running round the squad, wider and thinner until they are gone
  SS.HOOKS.render.push(() => {
    if (wind <= 0 || !SS.squad) return;
    const c = SS.ctx, P = SS.P, k = 1 - wind / 0.55, sq = SS.squad, x = sq.x, y = sq.y - 6 * P, r0 = (26 + 90 * k) * SS.U, ga = c.globalAlpha;
    for (let a = 0; a < 5; a++) for (let i = 0; i < 9; i++) { const t = a * 1.2566 + k * 7 + i * 0.11, r = r0 * (1 + i * 0.012), s = i > 6 ? P : 2 * P; c.globalAlpha = ga * (1 - k) * (0.35 + 0.07 * i); SS.prect(SS.snap(x + Math.cos(t) * r), SS.snap(y + Math.sin(t) * r * 0.62), s, P, i % 3 ? '#dff8ff' : '#8ee8a4'); }
    c.globalAlpha = ga;
  });
})();

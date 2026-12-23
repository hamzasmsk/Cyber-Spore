/* Shuriken Squad — motion in the fight.
   1. The cut: a beaten enemy comes apart along one clean line (game.js drawCorpses). A boss gets the great cut: the
      picture stops, a white line crosses the whole screen, then its two halves slide off each other.
   2. The sparks: a bought upgrade sends five sparks of its card's colour to the captain.
   3. The punch: the camera leans in for a blow that matters (a boss landing, the great cut, a knockout).
   4. The flurry: a streak of fifty lets the captain step into the shadows and cross the crowd in five cuts, each for
      what one throw does. At most every 18 seconds, never against a boss.
   (The ninjas wore swinging scarves for a few days in December 2026: the owner found them ugly, they are gone for good.)
   Drawn on the game canvas in art pixels. Low graphics: no sparks; reduced motion: no camera punch. */
'use strict';
(() => {
  const SS = window.SS; if (!SS) return;
  const R = SS.R, save = SS.save, HS = 1.25;
  const low = () => save.eco || R.fx >= 2 || R.psave;
  const calm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null, still = () => !!(calm && calm.matches);

  // ---------------- 1. the great cut
  let cut = null;
  SS.HOOKS.bossWin.push(b => {
    if (!b) return; const f = SS.AF['b_' + b.key + '_0'], h = (f ? f[3] : 60) * SS.P;
    cut = { t: 0, x: b.x, y: b.y - h * 0.5, a: -0.42 };
    if (!still()) punch(1.11, 620, b.x, b.y - h * 0.5, 0.42);
    if (R.bossDie) R.bossDie.cut = cut.a;
  });
  // the line: grows across the screen, holds a breath, thins out
  function drawCut(ctx) {
    const c = cut; if (!c) return; const W = SS.W, H = SS.H, P = SS.P, t = c.t, grow = Math.min(1, t / 0.09), thin = t < 0.26 ? 1 : Math.max(0, 1 - (t - 0.26) / 0.22), L = Math.hypot(W, H);
    if (thin <= 0) return;
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a);
    ctx.globalAlpha = 0.9 * thin; ctx.fillStyle = '#10111c'; ctx.fillRect(-L * grow, -3 * P * thin, 2 * L * grow, 6 * P * thin);
    ctx.fillStyle = '#f2702c'; ctx.fillRect(-L * grow, -2 * P * thin, 2 * L * grow, 4 * P * thin);
    ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.fillRect(-L * grow, -P * thin, 2 * L * grow, 2 * P * thin);
    ctx.restore(); ctx.globalAlpha = 1;
  }

  // ---------------- 2. the sparks of an upgrade
  const COL = { power: '#ffa566', speed: '#92dcea', money: '#ffd36b' }, sparks = [];
  let lastBuy = 0;
  SS.HOOKS.buy.push(k => {
    const now = performance.now(), L = SS.leader; if (low() || !L || now - lastBuy < 140 || sparks.length > 5) return; lastBuy = now;
    const card = document.querySelector(`.ucard[data-up="${k}"]`), cv = document.getElementById('c'); if (!card || !cv) return;
    const r = card.getBoundingClientRect(), q = cv.getBoundingClientRect(); if (!r.width || !q.width) return;
    sparks.push({ x: (r.left + r.width / 2 - q.left) * SS.W / q.width, y: (r.top - q.top) * SS.H / q.height, t: 0, c: COL[k] || '#fdf3dc', bow: (Math.random() - 0.5) * 90 });
  });
  function drawSparks(ctx) {
    const L = SS.leader, P = SS.P; if (!L) return;
    for (const h of sparks) {
      const tx = L.x, ty = L.y - 8 * P, cx = (h.x + tx) / 2 + h.bow, cy = (h.y + ty) / 2;
      // five sparks, one after another, each a little smaller than the one before
      for (let i = 4; i >= 0; i--) {
        const k = h.t / 0.26 - i * 0.11; if (k < 0 || k > 1) continue;
        const u = 1 - k, x = u * u * h.x + 2 * u * k * cx + k * k * tx, y = u * u * h.y + 2 * u * k * cy + k * k * ty, q = (i < 2 ? 3 : i < 4 ? 2 : 1) * P;
        ctx.globalAlpha = i ? 0.85 - i * 0.14 : 1; ctx.fillStyle = i ? h.c : '#ffffff'; ctx.fillRect(SS.snap(x) - q / 2, SS.snap(y) - q / 2, q, q);
      }
    }
    ctx.globalAlpha = 1;
  }
  SS.HOOKS.update.push(dt => {
    if (cut) { cut.t += dt; if (cut.t > 0.6) cut = null; }
    for (const h of sparks) { const was = h.t; h.t += dt; if (was < 0.26 && h.t >= 0.26 && SS.leader) SS.vfx('ring', h.c === '#92dcea' ? 'ice' : h.c === '#ffd36b' ? 'gold' : 'fire', SS.leader.x, SS.leader.y - 8 * SS.P, 0.6, 0.25); }
    while (sparks.length && sparks[0].t > 0.42) sparks.shift();
  });
  // the kill blow freezes the game's clock (R.stop): the line keeps its own time
  let lastT = 0;
  SS.HOOKS.render.push(ctx => {
    const now = performance.now(); if (cut && R.stop > 0) cut.t += Math.min(0.05, (now - lastT) / 1000); lastT = now;
    if (sparks.length) drawSparks(ctx); if (cut) drawCut(ctx);
  });

  // ---------------- 3. the punch: a scale of the canvas element, so it costs one compositor step
  function punch(k, ms, x, y, hold = 0) {
    const cv = document.getElementById('c'); if (!cv || !cv.animate || still() || R.psave || document.hidden) return;
    cv.style.transformOrigin = `${(x / SS.W * 100).toFixed(1)}% ${(y / SS.H * 100).toFixed(1)}%`;
    const kf = hold ? [{ scale: 1, easing: 'cubic-bezier(.2,0,0,1)' }, { scale: k, offset: 0.16 }, { scale: k * 0.995, offset: hold, easing: 'cubic-bezier(.16,1,.3,1)' }, { scale: 1 }] : [{ scale: k, easing: 'cubic-bezier(.16,1,.3,1)' }, { scale: 1 }];
    try { cv.animate(kf, { duration: ms }); } catch (e) { /* an old WebView without the scale property */ }
  }
  let landed = null;
  SS.HOOKS.update.push(() => { const b = R.boss; if (b && b.arrive >= 1 && landed !== b) { landed = b; punch(1.05, 420, b.x, b.y); } });
  SS.HOOKS.ko.push(() => { const L = SS.leader; if (L) punch(1.07, 700, L.x, L.y, 0.3); });

  // ---------------- 4. the flurry
  let fl = null, flAt = -99;
  const ANG = [-0.5, 0.42, -0.12, 1.1, -0.95], STEP = 0.095;
  function flurry() {
    const T = R.en.filter(e => !e.dead && !e.treasure && e.y > 90); if (T.length < 5 || !SS.leader) return false;
    let cx = 0, cy = 0; for (const e of T) { cx += e.x; cy += e.y; } cx /= T.length; cy /= T.length;
    flAt = R.t; fl = { t: 0, n: 0, dmg: SS.dmgPerShot(), lines: ANG.map((a, i) => { const e = T[Math.floor(Math.random() * T.length)]; return { a, x: i ? (cx + e.x) / 2 : cx, y: (i ? (cy + e.y) / 2 : cy) - 8 * SS.P, L: SS.W * (0.42 + 0.1 * (i % 3)) }; }) };
    R.vanish = true; SS.puff(SS.leader.x, SS.leader.y, 1.1); SS.sfx('skill', 0); return true;
  }
  SS.HOOKS.update.push(dt => {
    if (!fl) { if (R.combo >= 50 && R.comboT > 0 && R.t - flAt > 18 && !R.boss && !R.mode && !R.reborn && !low() && !(R.sq && R.sq.ko > 0)) flurry(); return; }
    fl.t += dt;
    while (fl.n < fl.lines.length && fl.t > 0.1 + fl.n * STEP) {
      const l = fl.lines[fl.n++], c = Math.cos(l.a), s = Math.sin(l.a); R.shake = Math.max(R.shake, 3); SS.sfx('hit2', 0, l.x, fl.n * 2);
      for (const e of R.en.slice()) { if (e.dead || e.treasure) continue; const dx = e.x - l.x, dy = SS.aimY(e) - l.y; if (Math.abs(dx * c + dy * s) < l.L && Math.abs(-dx * s + dy * c) < 24 * SS.U) SS.damage(e, fl.dmg, false, false); }
    }
    if (fl.t > 0.1 + fl.lines.length * STEP + 0.12) { fl = null; R.vanish = false; const L = SS.leader; if (L) { SS.puff(L.x, L.y, 1); SS.vfx('ring', 'gold', L.x, L.y - 8 * SS.P, 0.9, 0.35); } }
  });
  function drawFlurry(ctx) {
    const P = SS.P, id = SS.heroId ? SS.heroId(0) : 'NinjaBlue';
    ctx.globalAlpha = 0.34 * Math.min(1, fl.t / 0.1); ctx.fillStyle = '#10111c'; ctx.fillRect(-20, -20, SS.W + 40, SS.H + 40); ctx.globalAlpha = 1;
    for (let i = 0; i < fl.lines.length; i++) {
      const l = fl.lines[i], t = fl.t - 0.1 - i * STEP; if (t < 0 || t > 0.24) continue;
      const g = Math.min(1, t / 0.06), th = t < 0.09 ? 1 : 1 - (t - 0.09) / 0.15, dir = i % 2 ? -1 : 1;
      ctx.save(); ctx.translate(l.x, l.y); ctx.rotate(l.a); ctx.scale(dir, 1);
      const x0 = -l.L, x1 = -l.L + 2 * l.L * g;
      for (const [w, col] of [[4.5, '#f2702c'], [2.4, '#ffffff']]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo((x0 + x1) / 2, -w * P * th); ctx.lineTo(x1, 0); ctx.lineTo((x0 + x1) / 2, w * P * th); ctx.fill(); }
      ctx.restore();
      if (t < 0.17) {   // the captain himself at the end of his cut: a gleam runs over him and he is gone again (all white he was an empty block)
        const c = Math.cos(l.a), s = Math.sin(l.a), d = (-l.L + 2 * l.L * g) * dir, a = t < 0.09 ? 1 : 1 - (t - 0.09) / 0.08, me = [`h_${id}_${c * dir > 0 ? 'r' : 'l'}a`, Math.max(9 * P, Math.min(SS.W - 9 * P, l.x + c * d)), l.y + s * d + 9 * P, HS, 0.5, 1, false, 0];
        ctx.globalAlpha = a; SS.spr(...me); if (t > 0.05) { ctx.globalAlpha = 0.4 * a; SS.spr(...me, '#fdf3dc'); } ctx.globalAlpha = 1;
      }
    }
  }
  SS.HOOKS.light.push(ctx => { if (fl) drawFlurry(ctx); });

  SS.motion = { flurry, punch, sparks: () => sparks.length };
})();

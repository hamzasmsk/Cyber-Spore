/* Shuriken Squad — motion in the fight, all of it cloth and thread like the menus (ui/hud.css).
   1. Scarves: every ninja on the field wears one, a short chain of points (verlet) pinned at the neck. It streams back
      while the squad marches, swings when they step aside, lifts in the light of a rebirth. Costume trails colour the
      captain's (Kostüm > Atış İzleri).
   2. The cut: a beaten enemy comes apart along one clean line (game.js drawCorpses). A boss gets the great cut: the
      picture stops, a white line crosses the whole screen, then its two halves slide off each other.
   3. The needle: a bought upgrade sends a stitched thread from its patch to the captain.
   4. The punch: the camera leans in for a blow that matters (a boss landing, the great cut, a knockout).
   5. The flurry: a streak of fifty lets the captain step into the shadows and cross the crowd in five cuts, each for
      what one throw does. At most every 18 seconds, never against a boss.
   Drawn on the game canvas in art pixels. Low graphics: no scarves, no thread; reduced motion: no camera punch. */
'use strict';
(() => {
  const SS = window.SS; if (!SS) return;
  const R = SS.R, save = SS.save, HS = 1.25;
  const low = () => save.eco || R.fx >= 2 || R.psave;
  const calm = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null, still = () => !!(calm && calm.matches);

  // ---------------- 1. scarves
  // colour: cloth, its shaded underside
  const CLOTH = { NinjaBlue: ['#ee7a33', '#b04f1c'], NinjaRed: ['#f7f0dd', '#c9b897'], RedNinja3: ['#f7f0dd', '#c9b897'], NinjaMasked: ['#4aa3b5', '#25707f'], NinjaYellow: ['#4aa3b5', '#25707f'], NinjaBomb: ['#8f74c9', '#5d4693'], NinjaDark: ['#d5434d', '#97262f'], KnightGold: ['#d5434d', '#97262f'], SamuraiBlue: ['#f6bd3f', '#b9821b'], Princess: ['#f7f0dd', '#c9b897'] };
  const SEAT = [['#ee7a33', '#b04f1c'], ['#4aa3b5', '#25707f'], ['#f7f0dd', '#c9b897'], ['#8f74c9', '#5d4693'], ['#d5434d', '#97262f']];
  const TRAIL = { gold: ['#ffd35c', '#c98a2e'], magic: ['#d3a2c0', '#8f5a86'], fire: ['#ff8a4a', '#c2452a'], ice: ['#8feff1', '#3f9fb2'], leaf: ['#b4c84a', '#6f8a2a'], ink: ['#5a6478', '#2f3646'] };
  const N = 7, chains = new Map();
  let wind = 0;
  function chain(o) {
    let c = chains.get(o.i); if (c && c.id === o.id) return c;
    c = { id: o.id, x: new Float32Array(N), y: new Float32Array(N), px: new Float32Array(N), py: new Float32Array(N), on: false }; chains.set(o.i, c); return c;
  }
  const neck = o => 6.6 * SS.P * HS;   // above the feet
  function step(dt) {
    const P = SS.P, seg = 1.95 * P * HS, march = R.phase === 'advance' ? (R.advSpd || 0) : 0, rise = R.rise > 0;
    wind += dt;
    for (const o of R.heroes) {
      const c = chain(o), ax = o.x, ay = o.y - neck(o) - (rise ? R.rise : 0);
      if (!c.on || Math.hypot(c.x[0] - ax, c.y[0] - ay) > 80 * P) { for (let i = 0; i < N; i++) { c.x[i] = c.px[i] = ax; c.y[i] = c.py[i] = ay + i * seg; } c.on = true; }
      // the ground runs toward the player while the squad marches: what is not held falls behind; standing, the cloth
      // hangs to one side and flutters
      const run = o.moving || march ? 1 : 0, gx = Math.sin(wind * 2.1 + o.i * 2) * 46 + Math.sin(wind * 5.3 + o.i) * 22, gy = rise ? -260 : 190 + march * 2.2 + run * 120;
      for (let i = 1; i < N; i++) {
        const k = i / N, vx = (c.x[i] - c.px[i]) * 0.9, vy = (c.y[i] - c.py[i]) * 0.9;
        c.px[i] = c.x[i]; c.py[i] = c.y[i];
        const f = Math.sin(wind * (run ? 15 : 6) - i * 0.95 + o.i * 1.7) * (run ? 760 : 330) * k;   // the flutter runs down the cloth
        c.x[i] += vx + (gx + f) * dt * dt * 8; c.y[i] += vy + gy * dt * dt * 8;
      }
      c.x[0] = ax; c.y[0] = ay;
      for (let it = 0; it < 3; it++) for (let i = 1; i < N; i++) {
        const dx = c.x[i] - c.x[i - 1], dy = c.y[i] - c.y[i - 1], d = Math.hypot(dx, dy) || 1, q = (d - seg) / d;
        if (i === 1) { c.x[i] -= dx * q; c.y[i] -= dy * q; } else { c.x[i] -= dx * q * 0.5; c.y[i] -= dy * q * 0.5; c.x[i - 1] += dx * q * 0.5; c.y[i - 1] += dy * q * 0.5; }
      }
    }
  }
  SS.HOOKS.update.push(dt => { if (!low()) step(Math.min(0.033, dt)); });
  // game.js calls this around a ninja's sprite: seen from behind the scarf lies over the back, from the front behind it
  function scarf(ctx, o, hx, hy, dir) {
    if (low()) return; const c = chains.get(o.i); if (!c || !c.on) return;
    const P = SS.P, u = P, trail = o.i === 0 && save.cos && TRAIL[save.cos.trail], [col, dark] = trail || CLOTH[o.id] || SEAT[o.i % SEAT.length];
    const ox = hx - c.x[0], oy = hy - neck(o) - c.y[0];
    // along the chain in half steps: ink underneath, then cloth that narrows to its end
    const pts = []; for (let i = 0; i < N - 1; i++) for (let k = 0; k < 2; k++) { const t = k / 2; pts.push(c.x[i] + (c.x[i + 1] - c.x[i]) * t + ox * (1 - (i + t) / N), c.y[i] + (c.y[i + 1] - c.y[i]) * t + oy * (1 - (i + t) / N)); }
    const n = pts.length / 2, s = SS.snap, w = i => i < 3 ? 2 : i < n - 3 ? 3 : 2;
    ctx.fillStyle = '#0b1322'; ctx.beginPath();
    for (let i = 0; i < n; i++) { const q = w(i); ctx.rect(s(pts[i * 2] - q * u / 2) - u, s(pts[i * 2 + 1] - u) - u, q * u + 2 * u, 4 * u); }
    ctx.fill(); ctx.fillStyle = dark; ctx.beginPath();
    for (let i = 0; i < n; i++) { const q = w(i); ctx.rect(s(pts[i * 2] - q * u / 2), s(pts[i * 2 + 1] - u), q * u, 2 * u); }
    ctx.fill(); ctx.fillStyle = col; ctx.beginPath();
    for (let i = 0; i < n; i++) { const q = w(i), fold = (i + Math.floor(wind * 9)) % 7 === 0; if (!fold) ctx.rect(s(pts[i * 2] - q * u / 2), s(pts[i * 2 + 1] - u), (q - 1) * u, 2 * u); }
    if (dir !== 'd') { const x = s(hx), y = s(hy - neck(o)); ctx.rect(x - 4 * u, y - u, 8 * u, 2 * u); }   // round the neck
    ctx.fill();
  }

  // ---------------- 2. the great cut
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
    ctx.globalAlpha = 0.9 * thin; ctx.fillStyle = '#0b1322'; ctx.fillRect(-L * grow, -3 * P * thin, 2 * L * grow, 6 * P * thin);
    ctx.fillStyle = '#ee7a33'; ctx.fillRect(-L * grow, -2 * P * thin, 2 * L * grow, 4 * P * thin);
    ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.fillRect(-L * grow, -P * thin, 2 * L * grow, 2 * P * thin);
    ctx.restore(); ctx.globalAlpha = 1;
  }

  // ---------------- 3. the thread of an upgrade
  const COL = { power: '#ffa566', speed: '#92dcea', money: '#ffd36b' }, threads = [];
  let lastBuy = 0;
  SS.HOOKS.buy.push(k => {
    const now = performance.now(), L = SS.leader; if (low() || !L || now - lastBuy < 140 || threads.length > 5) return; lastBuy = now;
    const card = document.querySelector(`.ucard[data-up="${k}"]`), cv = document.getElementById('c'); if (!card || !cv) return;
    const r = card.getBoundingClientRect(), q = cv.getBoundingClientRect(); if (!r.width || !q.width) return;
    threads.push({ x: (r.left + r.width / 2 - q.left) * SS.W / q.width, y: (r.top - q.top) * SS.H / q.height, t: 0, c: COL[k] || '#f7f0dd', bow: (Math.random() - 0.5) * 90 });
  });
  function drawThreads(ctx) {
    const L = SS.leader, P = SS.P; if (!L) return;
    for (const h of threads) {
      const head = Math.min(1, h.t / 0.26), tail = Math.max(0, (h.t - 0.12) / 0.26), tx = L.x, ty = L.y - 8 * P, cx = (h.x + tx) / 2 + h.bow, cy = (h.y + ty) / 2;
      const at = k => { const u = 1 - k; return [u * u * h.x + 2 * u * k * cx + k * k * tx, u * u * h.y + 2 * u * k * cy + k * k * ty]; };
      ctx.fillStyle = '#0b1322'; ctx.beginPath(); const pts = [];
      for (let i = 0; i < 36; i++) { const k = i / 36; if (k < tail || k > head || i % 5 > 2) continue; const [x, y] = at(k); pts.push(x, y); ctx.rect(SS.snap(x) - P, SS.snap(y) - P, 4 * P, 4 * P); }
      ctx.fill(); ctx.fillStyle = h.c; ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) ctx.rect(SS.snap(pts[i]), SS.snap(pts[i + 1]), 2 * P, 2 * P); ctx.fill();
      if (head < 1) { const [x, y] = at(head); ctx.fillStyle = '#ffffff'; ctx.fillRect(SS.snap(x) - P, SS.snap(y) - P, 2 * P, 2 * P); }
    }
  }
  SS.HOOKS.update.push(dt => {
    if (cut) { cut.t += dt; if (cut.t > 0.6) cut = null; }
    for (const h of threads) { const was = h.t; h.t += dt; if (was < 0.26 && h.t >= 0.26 && SS.leader) SS.vfx('ring', h.c === '#92dcea' ? 'ice' : h.c === '#ffd36b' ? 'gold' : 'fire', SS.leader.x, SS.leader.y - 8 * SS.P, 0.6, 0.25); }
    while (threads.length && threads[0].t > 0.42) threads.shift();
  });
  // the kill blow freezes the game's clock (R.stop): the line keeps its own time
  let lastT = 0;
  SS.HOOKS.render.push(ctx => {
    const now = performance.now(); if (cut && R.stop > 0) cut.t += Math.min(0.05, (now - lastT) / 1000); lastT = now;
    if (threads.length) drawThreads(ctx); if (cut) drawCut(ctx);
  });

  // ---------------- 4. the punch: a scale of the canvas element, so it costs one compositor step
  function punch(k, ms, x, y, hold = 0) {
    const cv = document.getElementById('c'); if (!cv || !cv.animate || still() || R.psave || document.hidden) return;
    cv.style.transformOrigin = `${(x / SS.W * 100).toFixed(1)}% ${(y / SS.H * 100).toFixed(1)}%`;
    const kf = hold ? [{ scale: 1, easing: 'cubic-bezier(.2,0,0,1)' }, { scale: k, offset: 0.16 }, { scale: k * 0.995, offset: hold, easing: 'cubic-bezier(.16,1,.3,1)' }, { scale: 1 }] : [{ scale: k, easing: 'cubic-bezier(.16,1,.3,1)' }, { scale: 1 }];
    try { cv.animate(kf, { duration: ms }); } catch (e) { /* an old WebView without the scale property */ }
  }
  let landed = null;
  SS.HOOKS.update.push(() => { const b = R.boss; if (b && b.arrive >= 1 && landed !== b) { landed = b; punch(1.05, 420, b.x, b.y); } });
  SS.HOOKS.ko.push(() => { const L = SS.leader; if (L) punch(1.07, 700, L.x, L.y, 0.3); });

  // ---------------- 5. the flurry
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
    ctx.globalAlpha = 0.34 * Math.min(1, fl.t / 0.1); ctx.fillStyle = '#0b1322'; ctx.fillRect(-20, -20, SS.W + 40, SS.H + 40); ctx.globalAlpha = 1;
    for (let i = 0; i < fl.lines.length; i++) {
      const l = fl.lines[i], t = fl.t - 0.1 - i * STEP; if (t < 0 || t > 0.24) continue;
      const g = Math.min(1, t / 0.06), th = t < 0.09 ? 1 : 1 - (t - 0.09) / 0.15, dir = i % 2 ? -1 : 1;
      ctx.save(); ctx.translate(l.x, l.y); ctx.rotate(l.a); ctx.scale(dir, 1);
      const x0 = -l.L, x1 = -l.L + 2 * l.L * g;
      for (const [w, col] of [[4.5, '#ee7a33'], [2.4, '#ffffff']]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo((x0 + x1) / 2, -w * P * th); ctx.lineTo(x1, 0); ctx.lineTo((x0 + x1) / 2, w * P * th); ctx.fill(); }
      ctx.restore();
      if (t < 0.13) { const c = Math.cos(l.a), s = Math.sin(l.a), d = (-l.L + 2 * l.L * g) * dir; SS.spr(`h_${id}_${c * dir > 0 ? 'r' : 'l'}a`, l.x + c * d, l.y + s * d + 9 * P, HS, 0.5, 1, false, 0, t > 0.07 ? '#f7f0dd' : null); }
    }
  }
  SS.HOOKS.light.push(ctx => { if (fl) drawFlurry(ctx); });

  SS.motion = { flurry, scarf, punch, threads: () => threads.length, chain: i => chains.get(i) };
})();

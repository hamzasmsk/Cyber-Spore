/* Shuriken Squad — what the bosses of the later regions do (Kiraz Bahçesi, Mercan Kıyısı, Fener Şehri, Zehirli Bataklık,
   Bulut Tapınağı). Between the shared fan, ring and slam every boss has two moves of its own (BOSS_SIG in game.js).
   SS.MOVES[kind] of an attack: { tele: seconds of wind-up, start(b, c, q), move(b, dt): the boss itself is on its way }.
   What an attack leaves on the field is an entry of R.eb, and SS.MOVES[its kind] runs it: { step(p, dt, sq, ninjas),
   ground(p, t, ctx), draw(p, t, ctx), steer(p, sq, v) }. Nothing hurts without being shown first: p.t runs from below zero
   (the warning on the ground) up to p.T, and steer() is how the autopilot gets out of the way. */
'use strict';
(() => {
  const SS = window.SS; if (!SS || !SS.MOVES) return;
  const M = SS.MOVES, R = SS.R, { spr, prect, vfx, sfx, puff, snap, AF, atlasImg, INK } = SS;
  const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos, RED = '#e0394c';
  const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, side = () => Math.random() < 0.5 ? -1 : 1;
  const push = o => { R.eb.push(o); return o; }, shake = v => { R.shake = Math.max(R.shake, v); };

  // ---------------- shared: hits, ways out, warnings
  const hitAt = (x, y, r, dmg, hs) => { for (const h of hs) if (Math.hypot(h.x - x, (h.y - y) / 0.6) < r) { SS.hurtSquad(dmg, x, y - 8 * SS.P); return true; } return false; };
  const touch = (p, hs) => { for (const h of hs) if (Math.hypot(h.x - p.x, h.y - 12 * SS.P - p.y) < p.r + 5 * SS.P) { if (SS.hurtSquad(p.dmg, p.x, p.y)) p.dead = true; return true; } return false; };
  const gone = p => p.x < -70 || p.x > SS.W + 70 || p.y < -70 || p.y > SS.H + 70;
  function away(v, sq, x, y, r, k) {
    let dx = sq.x - x, dy = (sq.y - y) / 0.6, d = Math.hypot(dx, dy); if (d >= r) return;
    if (d < 6) { dx = sq.x < SS.W / 2 ? 1 : -1; dy = 0; d = 1; }   // right on the mark: toward the roomier side
    const w = (1 - Math.min(1, d / r)) * k + k * 0.35; v.x += dx / d * w; v.y += dy / d * w * 0.8;
  }
  const rise = (p, dt) => { p.t += dt; return p.x === null && p.t >= -p.w; };   // true once, as the warning begins: then the mark is set, from where the squad stands now
  function ring(ctx, x, y, r, u, t) {   // the mark of something about to come down: it closes as the time runs out
    const P = SS.P, on = Math.floor(t * 10) % 2; ctx.fillStyle = `rgba(224,57,76,${0.12 + 0.2 * u})`; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, 0, 0, TAU); ctx.fill();
    ctx.lineWidth = P; ctx.strokeStyle = on ? RED : '#ffd9c9'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = RED; ctx.beginPath(); ctx.ellipse(x, y, r * (1 - u * 0.85), r * 0.6 * (1 - u * 0.85), 0, 0, TAU); ctx.stroke();
  }
  function rise2(ctx, name, x, y, k) {   // a tall sprite coming up out of the ground: only its upper part shows
    const f = AF[name]; if (!f || k <= 0) return; const P = SS.P, h = Math.max(1, Math.round(f[3] * Math.min(1, k)));
    ctx.drawImage(atlasImg, f[0], f[1], f[2], h, snap(x - f[2] * P / 2), snap(y - h * P), f[2] * P, h * P);
  }
  const glow = (ctx, col, x, y, sc, a) => { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; spr('vx_glow40_' + col, x, y, sc, 0.5, 0.5); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; };
  // a line of square pixels at any slope
  function dots(x0, y0, x1, y1, step, size, col) { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step)); for (let i = 0; i <= n; i++) { const k = i / n; prect(lerp(x0, x1, k) - size / 2, lerp(y0, y1, k) - size / 2, size, size, col); } }

  // ================================================================ Kiraz Bahçesi
  // Dev Daruma hops after the squad from mark to mark, then rolls home
  M.bounce = {
    tele: 0.5,
    start(b, c) { b.mv = { k: 'bounce', n: c.rage ? 4 : 3, i: -1, t: 1, T: 0.7, x0: b.x, y0: b.y, x1: b.x, y1: b.y, hx: b.x, hy: b.y, dmg: c.dmg * 1.5 }; },
    move(b, dt) {
      const m = b.mv, U = SS.U, sq = R.sq, hb = SS.heroBox(); m.t += dt / m.T;
      if (m.t >= 1) {
        b.x = m.x1; b.y = m.y1; b.z = 0;
        if (m.i >= 0) {
          b.land = 0.3;
          if (m.i < m.n) { hitAt(b.x, b.y, 60 * U, m.dmg, R.heroes); shake(5); sfx('boom', 0.05, b.x); puff(b.x - 34 * U, b.y, 2); puff(b.x + 34 * U, b.y, 2); vfx('ring', 'ink', b.x, b.y - 4 * SS.P, 1.4, 0.35); }
        }
        if (++m.i > m.n) return false;
        m.x0 = b.x; m.y0 = b.y; m.t = 0;
        if (m.i < m.n) { m.x1 = clamp(sq.x + sq.vx * 0.2, 70 * U, SS.W - 70 * U); m.y1 = clamp(sq.y, hb.y0 + 24 * U, hb.y1); push({ k: 'mark', x: m.x1, y: m.y1, r: 60 * U, t: -m.T, w: m.T, T: 0 }); sfx('throw2', 0.05, b.x); }
        else { m.x1 = m.hx; m.y1 = m.hy; m.T = 0.6; }
      }
      const k = Math.min(1, m.t); b.x = lerp(m.x0, m.x1, k); b.y = lerp(m.y0, m.y1, k); b.z = S(PI * k) * 96 * U; return true;
    },
  };
  M.mark = { step(p, dt) { p.t += dt; if (p.t >= p.T) p.dead = true; }, ground(p, t, ctx) { ring(ctx, p.x, p.y, p.r, clamp(1 + p.t / p.w, 0, 1), t); }, steer(p, sq, v) { away(v, sq, p.x, p.y, p.r + 44 * SS.U, 5); } };
  // the fox lights a flame on each of its tails; one after another they come flying. The night cat has two paws full of them
  M.foxfire = {
    tele: 0.55,
    start(b, c) {
      const U = SS.U, cat = b.key === 'Nekomata', n = cat ? c.rage ? 8 : 6 : 9, h = SS.bossH(b);
      for (let i = 0; i < n; i++) { const a = -PI / 2 + (i - (n - 1) / 2) * (cat ? 0.42 : 0.34); push({ k: 'fox', i, b, x: b.x, y: b.y - h * 0.5, hx: C(a) * 92 * U, hy: S(a) * 62 * U - h * 0.42, t: -i * 0.05, go: 0.8 + (cat && i % 2 ? n - i : i) * (c.rage ? 0.13 : 0.17), r: 5 * SS.P, dmg: c.dmg * 0.9, life: 3, lit: 34 * U }); }
      sfx('magic', 0);
    },
  };
  M.fox = {
    step(p, dt, sq, hs) {
      p.t += dt; if (p.t < 0) return;
      if (p.vx === undefined) {
        const b = p.b, k = Math.min(1, p.t / 0.3); p.x = lerp(b.x, b.x + p.hx + S(R.t * 3 + p.i) * 3 * SS.U, k); p.y = lerp(b.y - SS.bossH(b) * 0.4, b.y - (b.z || 0) + p.hy + S(R.t * 4 + p.i * 2) * 2 * SS.U, k);
        if (p.t >= p.go) { const a = Math.atan2(sq.y - 8 * SS.P - p.y, sq.x - p.x); p.vx = C(a) * 330 * SS.U; p.vy = S(a) * 330 * SS.U; sfx('throw_fire', 0.12, p.x); }
      } else { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.life <= 0 || gone(p)) p.dead = true; else touch(p, hs); }
    },
    draw(p, t, ctx) {
      if (p.t < 0) return; glow(ctx, 'ice', p.x, p.y, 1, 0.45);
      if (p.vx !== undefined) for (let i = 2; i > 0; i--) { ctx.globalAlpha = 0.4 - i * 0.12; spr('p_FoxFire_' + (Math.floor(t * 12 + i) % 4), p.x - p.vx * 0.02 * i, p.y - p.vy * 0.02 * i, 1, 0.5, 0.6); } ctx.globalAlpha = 1;
      spr('p_FoxFire_' + (Math.floor(t * 12 + p.i) % 4), p.x, p.y, 1, 0.5, 0.6);
    },
  };

  // ================================================================ Mercan Kıyısı
  // Yengeç Şogun: a claw cuts across the field, the line it takes glows first
  M.sweep = { tele: 0.45, start(b, c) { const s = side(), n = c.rage ? 3 : 2; for (let i = 0; i < n; i++) push({ k: 'claw', x: null, y: 0, dir: i % 2 ? -s : s, t: -0.85 - i * 0.95, w: 0.85, T: 0.5, h: 44 * SS.U, dmg: c.dmg * 1.5 }); } };
  M.claw = {
    step(p, dt, sq, hs) {
      const U = SS.U, W = SS.W, hb = SS.heroBox(); if (rise(p, dt)) { p.y = clamp(sq.y - 4 * SS.P, hb.y0, hb.y1 - 10 * U); p.x = p.dir > 0 ? -60 * U : W + 60 * U; } if (p.t < 0) return;
      if (!p.on) { p.on = 1; sfx('throw2', 0, W / 2); sfx('elite', 0); shake(4); }
      const k = p.t / p.T; p.x = p.dir > 0 ? lerp(-60 * U, W + 60 * U, k) : lerp(W + 60 * U, -60 * U, k); if (Math.random() < 0.5) puff(p.x - p.dir * 40 * U, p.y + 14 * SS.P, 1);
      if (!p.hit) for (const h of hs) if (Math.abs(h.x - p.x) < 40 * U && Math.abs(h.y - 5 * SS.P - p.y) < p.h * 0.5) { p.hit = 1; SS.hurtSquad(p.dmg, h.x, h.y - 8 * SS.P); break; }
      if (k >= 1) p.dead = true;
    },
    ground(p, t) {
      if (p.x === null || p.t >= p.T) return; const P = SS.P, W = SS.W, u = clamp(1 + p.t / p.w, 0, 1), y0 = p.y - p.h / 2, on = Math.floor(t * 12) % 2, ctx = SS.ctx;
      ctx.globalAlpha = 0.1 + 0.14 * u; prect(0, y0, W, p.h, RED); ctx.globalAlpha = 1; for (let x = on ? 0 : 4 * P; x < W; x += 8 * P) { prect(x, y0, 4 * P, P, RED); prect(x, y0 + p.h - P, 4 * P, P, RED); }
      if (p.t < 0) for (let i = 0; i < 4; i++) { const x = ((i + (t * 2.4) % 1) / 4 * W) * p.dir + (p.dir < 0 ? W : 0); for (let j = -3; j <= 3; j++) prect(x - Math.abs(j) * P * p.dir, p.y + j * P - P / 2, P * 2, P, '#ffd9c9'); }
    },
    draw(p, t, ctx) { if (p.t < 0 || p.x === null) return; ctx.globalAlpha = 0.3; spr('p_Claw_1', p.x - p.dir * 26 * SS.U, p.y, 1, 0.5, 0.5, p.dir < 0); ctx.globalAlpha = 1; spr('p_Claw_' + (Math.floor(t * 14) % 2), p.x, p.y, 1, 0.5, 0.5, p.dir < 0); },
    steer(p, sq, v) {
      if (p.x === null || p.t > p.T) return; const U = SS.U, hb = SS.heroBox(), d = sq.y - p.y, need = p.h / 2 + 40 * U; if (Math.abs(d) > need) return;
      const down = hb.y1 - p.y > need, up = p.y - hb.y0 > need, s = up && down ? d >= 0 ? 1 : -1 : up ? -1 : 1; v.y += s * 6;
    },
  };
  // a slow shower of bubbles
  M.bubbles = { tele: 0.5, start(b, c) { const n = c.rage ? 11 : 8, U = SS.U; for (let i = 0; i < n; i++) push({ k: 'bub', x: b.x, y: b.y - SS.bossH(b) * 0.35, x0: b.x, tx: (i + 0.5) / n * SS.W + rand(-14, 14) * U, t: -((i * 5) % n) * 0.1, ph: rand(0, 6), sp: rand(80, 125) * U, r: 9 * SS.P, dmg: c.dmg * 0.8 }); sfx('lob', 0, b.x); } };
  M.bub = {
    step(p, dt, sq, hs) {
      p.t += dt; if (p.t < 0) return; const U = SS.U, k = Math.min(1, p.t / 0.9), e = 1 - (1 - k) * (1 - k); p.x = lerp(p.x0, p.tx, e) + S(p.t * 1.7 + p.ph) * 14 * U * k; p.y += (k < 1 ? -20 * U : p.sp) * dt;
      if (p.y > SS.H - 150 || touch(p, hs)) { p.dead = true; vfx('ring', 'ice', p.x, p.y, 0.6, 0.22); sfx('hit_ice', 0.15, p.x); }
    },
    draw(p, t) { if (p.t >= 0) spr('p_BigBubble_' + (Math.floor(t * 5 + p.ph) % 3), p.x, p.y, 1, 0.5, 0.5); },
    steer(p, sq, v) { if (p.t > 0.5) away(v, sq, p.x, p.y + 26 * SS.U, 72 * SS.U, 2); },
  };
  // Ahtapot Kral: arms break out of the ground under the squad, and ink that is hard to walk through
  M.tentacle = { tele: 0.55, start(b, c) { const n = c.rage ? 8 : 6, U = SS.U; for (let i = 0; i < n; i++) { const a = rand(0, TAU), d = i % 3 === 0 ? 0 : rand(70, 150) * U; push({ k: 'tent', x: null, y: 0, ox: C(a) * d, oy: S(a) * d * 0.6, t: -0.85 - i * 0.22, w: 0.85, T: 1.2, r: 34 * U, ph: rand(0, 4), dmg: c.dmg * 1.2 }); } sfx('elite', 0); } };
  const mark = (p, sq) => { const U = SS.U, hb = SS.heroBox(); p.x = clamp(sq.x + p.ox, 26 * U, SS.W - 26 * U); p.y = clamp(sq.y + p.oy, hb.y0 - 10 * U, hb.y1 + 10 * U); };
  const spotGround = (p, t, ctx) => { if (p.x !== null && p.t < 0) ring(ctx, p.x, p.y, p.r, clamp(1 + p.t / p.w, 0, 1), t); }, spotSteer = (p, sq, v) => { if (p.x !== null && p.t < 0.1) away(v, sq, p.x, p.y, p.r + 40 * SS.U, 4); };
  M.tent = {
    step(p, dt, sq, hs) {
      if (rise(p, dt)) mark(p, sq); if (p.t < 0) return;
      if (!p.on) { p.on = 1; p.hit = hitAt(p.x, p.y, p.r, p.dmg, hs); shake(3); sfx('boom', 0.12, p.x); vfx('ring', 'ice', p.x, p.y - 2 * SS.P, 1, 0.3); puff(p.x, p.y, 2); } else if (!p.hit && p.t < p.T - 0.25) p.hit = hitAt(p.x, p.y, 20 * SS.U, p.dmg * 0.7, hs);
      if (p.t >= p.T) p.dead = true;
    },
    ground: spotGround, steer(p, sq, v) { spotSteer(p, sq, v); if (p.t >= 0.1) away(v, sq, p.x, p.y, 46 * SS.U, 2); },
    draw(p, t, ctx) { if (p.t >= 0) rise2(ctx, 'p_Tent_' + (Math.floor(t * 6 + p.ph) % 4), p.x, p.y + 6 * SS.P, p.t < 0.14 ? p.t / 0.14 : p.t > p.T - 0.22 ? (p.T - p.t) / 0.22 : 1); },
  };
  const lobs = (b, c, n, spr0, pud, from, k = 0.8) => { const U = SS.U, sq = R.sq; for (let i = 0; i < n; i++) { const a = rand(0, TAU), d = i === 0 ? 0 : rand(50, 120) * U, [ox, oy] = from(i); push({ k: 'lob', sx: b.x + ox, sy: b.y - oy, tx: clamp(sq.x + C(a) * d, 30 * U, SS.W - 30 * U), ty: sq.y + S(a) * d * 0.6, t: -i * 0.17, T: 1, r: 6 * SS.P, dmg: c.dmg * k, spr: spr0, pud }); } sfx('lob', 0, b.x); };
  M.ink = { tele: 0.45, start(b, c) { lobs(b, c, c.rage ? 6 : 4, 'Ink', 'Ink', () => [rand(-14, 14) * SS.U, SS.bossH(b) * 0.4]); } };
  // a puddle: ink holds the feet, venom burns them
  M.pud = {
    step(p, dt, sq) {
      p.t += dt; if (p.t >= p.T) { p.dead = true; return; } if (sq.ko > 0 || Math.hypot(sq.x - p.x, (sq.y - p.y) / 0.45) > p.r) return;
      if (p.kind === 'Ink') sq.mire = 0.2; else if ((p.cd = (p.cd || 0) - dt) <= 0 && SS.hurtSquad(p.dmg, sq.x, sq.y - 6 * SS.P)) p.cd = 0.9;
    },
    ground(p, t, ctx) { ctx.globalAlpha = Math.min(0.92, p.t * 6, (p.T - p.t) * 1.6); spr(`p_Pud${p.kind}_${Math.floor(t * 3 + p.x) % 3}`, p.x, p.y, 1, 0.5, 0.5); ctx.globalAlpha = 1; },
    steer(p, sq, v) { away(v, sq, p.x, p.y, p.r + 30 * SS.U, 1.8); },
  };
  SS.puddle = (kind, x, y, dmg) => push({ k: 'pud', kind, x, y, r: 42 * SS.U, t: 0, T: 4.2, dmg: dmg * 0.6 });

  // ================================================================ Fener Şehri
  // Gece Kedisi fades into the dark; only the lines of its claws show
  M.slash = { tele: 0.5, start(b, c) { const n = c.rage ? 5 : 3, s = side(); for (let i = 0; i < n; i++) push({ k: 'cut', x: null, y: 0, a: (i % 2 ? s : -s) * rand(0.3, 1.1), t: -0.72 - i * 0.34, w: 0.72, T: 0.22, L: 330 * SS.U, h: 18 * SS.U, dmg: c.dmg * 1.2 }); b.veil = 0.7 + n * 0.34; puff(b.x, b.y - 20 * SS.P, 3); vfx('burst', 'magic', b.x, b.y - SS.bossH(b) * 0.5, 1.4, 0.4); sfx('magic', 0, b.x, -5); } };
  M.cut = {
    step(p, dt, sq, hs) {
      if (rise(p, dt)) { p.x = sq.x + rand(-8, 8) * SS.U; p.y = sq.y - 6 * SS.P; } if (p.t < 0) return;
      if (!p.on) { p.on = 1; sfx('hit2', 0, p.x); shake(3); R.flash = Math.max(R.flash, 0.06); for (const h of hs) { const dx = h.x - p.x, dy = h.y - 6 * SS.P - p.y; if (Math.abs(dx * S(p.a) - dy * C(p.a)) < p.h * 0.5 + 6 * SS.U && Math.abs(dx * C(p.a) + dy * S(p.a)) < p.L / 2) { SS.hurtSquad(p.dmg, h.x, h.y - 8 * SS.P); break; } } }
      if (p.t >= p.T) p.dead = true;
    },
    ground(p, t) { if (p.x === null || p.t >= 0) return; const u = 1 + p.t / p.w, l = p.L / 2 * Math.min(1, u * 3), P = SS.P; dots(p.x - C(p.a) * l, p.y - S(p.a) * l, p.x + C(p.a) * l, p.y + S(p.a) * l, 5 * P, u > 0.7 && Math.floor(t * 14) % 2 ? 3 * P : 2 * P, RED); },
    draw(p, t, ctx) {
      if (p.t < 0 || p.x === null) return; const P = SS.P, k = p.t / p.T, n = Math.round(p.L / (3 * P)), ca = C(p.a), sa = S(p.a), at = (k * 1.5 - 0.25);
      for (const [w0, col] of [[p.h * 1.1, INK], [p.h * 0.8, '#46b0f4'], [p.h * 0.4, '#ffffff']]) for (let i = 0; i <= n; i++) { const q = i / n - 0.5, w = Math.round(w0 * (1 - 4 * q * q) * (1 - k * 0.7) / P) * P; if (w > 0 && q + 0.5 < k * 5) prect(p.x + ca * q * p.L - w / 2, p.y + sa * q * p.L - w / 2, w, w, col); }
      ctx.globalAlpha = 0.55 * (1 - k); spr('b_Nekomata_t0', p.x + ca * (at - 0.5) * p.L, p.y + sa * (at - 0.5) * p.L + 34 * P, 1, 0.5, 1, ca < 0, 0, '#a8f0ff'); ctx.globalAlpha = 1;
    },
    steer(p, sq, v) { if (p.x === null || p.t > 0.05) return; const nx = -S(p.a), ny = C(p.a), d = (sq.x - p.x) * nx + (sq.y - 6 * SS.P - p.y) * ny; if (Math.abs(d) < 52 * SS.U) { const s = Math.abs(d) < 5 ? (sq.x < SS.W / 2) === (nx > 0) ? 1 : -1 : Math.sign(d); v.x += nx * s * 4.5; v.y += ny * s * 4.5; } },
  };
  // Fener Hortlağı: small lanterns that burst where they hang, and a sweep of fire with one way through
  M.lanterns = { tele: 0.5, start(b, c) { const n = c.rage ? 7 : 5, U = SS.U; for (let i = 0; i < n; i++) { const a = rand(0, TAU), d = i === 0 ? 0 : rand(70, 150) * U, T = 1.7 + i * 0.2, p = push({ k: 'lan', i, x: null, y: 0, ox: C(a) * d, oy: S(a) * d * 0.6, sx: b.x, sy: b.y - SS.bossH(b) * 0.45, t: -T, w: T, T: 0, r: 48 * U, dmg: c.dmg * 1.3, lit: 46 * U }); mark(p, R.sq); } sfx('lob', 0, b.x); } };
  M.lan = {
    step(p, dt, sq, hs) { p.t += dt; if (p.t >= 0) { p.dead = true; hitAt(p.x, p.y, p.r, p.dmg, hs); SS.boom(p.x, p.y - 6 * SS.P, 1); shake(3); } },
    ground: spotGround, steer: (p, sq, v) => { if (p.t > -1.3) spotSteer(p, sq, v); },
    draw(p, t, ctx) {
      const P = SS.P, k = clamp((p.t + p.w) / 0.85, 0, 1), e = 1 - (1 - k) * (1 - k), x = lerp(p.sx, p.x, e), y = lerp(p.sy, p.y - 18 * P, e) - S(PI * k) * 46 * SS.U + S(t * 5 + p.i) * P * 1.5, hot = p.t > -0.5 && Math.floor(t * 16) % 2;
      glow(ctx, 'fire', x, y, 1.6, hot ? 0.8 : 0.45); spr('p_BigLamp_' + (hot ? 1 : Math.floor(t * 4 + p.i) % 2), x, y, 1, 0.5, 0.5); if (hot) { ctx.globalAlpha = 0.6; spr('p_BigLamp_0', x, y, 1, 0.5, 0.5, false, 0, '#ffffff'); ctx.globalAlpha = 1; }
    },
  };
  M.breath = { tele: 0.6, start(b, c) { const n = c.rage ? 26 : 21, gap = 3 + Math.floor(rand(0, n - 9)), s = side(); for (let i = 0; i < n; i++) if (i < gap || i > gap + 3) b.burst.push({ t: 0.03 + i * 0.055, k: 'flame', a: PI / 2 + s * (-1 + 2 * i / (n - 1)) }); sfx('hit_fire', 0, b.x); } };
  M.flame = { start(b, c, q) { SS.orb(c.cx, b.y - SS.bossH(b) * 0.36, q.a, 255, c.dmg * 0.8, 5, 'Fireball'); if (Math.random() < 0.3) sfx('throw_fire', 0.1, b.x); } };

  // ================================================================ Zehirli Bataklık
  // Üç Başlı Yılan: every head spits, then every head strikes down a lane
  const HEAD = b => i => [[-34, 0, 34][i % 3] * SS.P, SS.bossH(b) * (i % 3 === 1 ? 0.7 : 0.58)];
  M.venom = { tele: 0.5, start(b, c) { lobs(b, c, c.rage ? 6 : 4, 'Venom', 'Venom', HEAD(b), 0.7); } };
  M.bite = { tele: 0.45, start(b, c) { const n = c.rage ? 5 : 3, U = SS.U, at = HEAD(b), s = side(); for (let i = 0; i < n; i++) { const [ox, oy] = at(i); push({ k: 'head', x: null, y: 0, off: [0, s * 62, -s * 62, 0, s * 40][i] * U, hx: b.x + ox, hy: b.y - oy, t: -0.78 - i * 0.36, w: 0.78, T: 0.44, h: 40 * U, dmg: c.dmg * 1.4 }); } } };
  M.head = {
    step(p, dt, sq, hs) {
      const U = SS.U; if (rise(p, dt)) { p.x = clamp(sq.x + p.off, 26 * U, SS.W - 26 * U); p.y = Math.min(SS.H - 150, sq.y + 60 * U); } if (p.t < 0) return;
      if (!p.on) { p.on = 1; sfx('hit3', 0, p.x); sfx('throw2', 0, p.x); shake(3); }
      p.k2 = p.t < 0.1 ? p.t / 0.1 : p.t > 0.28 ? Math.max(0, 1 - (p.t - 0.28) / 0.16) : 1; p.tip = lerp(p.hy, p.y, p.k2);
      if (!p.hit) for (const h of hs) if (Math.abs(h.x - p.x) < p.h * 0.5 && h.y > p.hy && h.y - 16 * SS.P < p.tip) { p.hit = 1; SS.hurtSquad(p.dmg, h.x, h.y - 8 * SS.P); break; }
      if (p.t >= p.T) p.dead = true;
    },
    ground(p, t) {
      if (p.x === null || p.t >= 0.28) return; const P = SS.P, u = clamp(1 + p.t / p.w, 0, 1), y0 = p.hy + 70 * SS.U, ctx = SS.ctx, on = Math.floor(t * 12) % 2;
      ctx.globalAlpha = 0.1 + 0.14 * u; prect(p.x - p.h / 2, y0, p.h, p.y + 10 * P - y0, RED); ctx.globalAlpha = 1; for (let y = y0 + (on ? 0 : 4 * P); y < p.y + 6 * P; y += 8 * P) { prect(p.x - p.h / 2, y, P, 4 * P, RED); prect(p.x + p.h / 2 - P, y, P, 4 * P, RED); }
    },
    draw(p) { if (p.t < 0 || p.x === null || p.tip === undefined) return; const bend = 90 * SS.U; for (let y = p.hy; y < p.tip - 8 * SS.P; y += (y - p.hy < bend ? 3 : 13) * SS.P) { const k = Math.min(1, (y - p.hy) / bend); spr('p_Neck_0', lerp(p.hx, p.x, k * k * (3 - 2 * k)), y, 1, 0.5, 0); } spr('p_Snake_0', p.tip - p.hy < bend ? lerp(p.hx, p.x, (p.tip - p.hy) / bend) : p.x, p.tip, 1, 0.5, 0.72); },
    steer(p, sq, v) { if (p.x === null || p.t > 0.3) return; const d = sq.x - p.x, r = p.h / 2 + 38 * SS.U; if (Math.abs(d) < r) { const s = Math.abs(d) > 5 ? Math.sign(d) : p.x < SS.W / 2 ? 1 : -1, hb = SS.heroBox(), room = s > 0 ? hb.x1 - p.x : p.x - hb.x0; v.x += (room > r * 0.8 ? s : -s) * 5; } },
  };
  // Zehir Lotusu: a hedge of thorns comes down the field, one gap in it
  M.thorns = { tele: 0.5, start(b, c) { const U = SS.U, hb = SS.heroBox(), n = c.rage ? 3 : 2; let gx = clamp(R.sq.x + side() * rand(60, 110) * U, hb.x0 + 26 * U, hb.x1 - 26 * U); for (let i = 0; i < n; i++) { push({ k: 'wall', x: gx, gw: 104 * U, y: b.y + 8 * U, t: -0.75 - i * 1.35, w: 0.75, T: 9, sp: 165 * U, dmg: c.dmg * 1.3, i }); const s = gx > SS.W / 2 ? -1 : 1; gx = clamp(gx + s * rand(70, 130) * U, hb.x0 + 26 * U, hb.x1 - 26 * U); } sfx('elite', 0); } };
  M.wall = {
    step(p, dt, sq) { p.t += dt; if (p.t < 0) return; const y0 = p.y; p.y += p.sp * dt; if (!p.hit && y0 < sq.y && p.y >= sq.y - 6 * SS.P && sq.ko <= 0) { p.hit = 1; if (Math.abs(sq.x - p.x) > p.gw / 2 - 4 * SS.U) SS.hurtSquad(p.dmg, sq.x, sq.y - 8 * SS.P); } if (p.y > SS.H - 140) p.dead = true; },
    ground(p, t) {   // the way through is lit, all the way down
      if (p.t < -p.w) return; const P = SS.P, ctx = SS.ctx, y0 = p.y + 4 * P, h = SS.H - 150 - y0, u = clamp(1 + p.t / p.w, 0, 1); if (h <= 0) return; const near = !R.eb.some(q => q.k === 'wall' && !q.dead && q !== p && q.t > p.t); ctx.globalAlpha = (near ? 0.16 : 0.07) * u; prect(p.x - p.gw / 2, y0, p.gw, h, '#e6ff8a'); ctx.globalAlpha = near ? 0.8 * u : 0.3 * u;
      for (let y = y0 + ((t * 60 * SS.U) % (26 * P)); y < y0 + h - 6 * P; y += 26 * P) for (let j = -3; j <= 3; j++) prect(p.x + j * P - P / 2, y - Math.abs(j) * P, P, 2 * P, '#e6ff8a'); ctx.globalAlpha = 1;
    },
    draw(p, t, ctx) { if (p.t < -0.3) return; const P = SS.P, k = clamp((p.t + 0.3) / 0.3, 0, 1), st = 12 * P; for (let x = st / 2, j = 0; x < SS.W + st / 2; x += st, j++) if (Math.abs(x - p.x) > p.gw / 2 + 5 * P) rise2(ctx, 'p_Thorn_' + (j + p.i) % 3, x, p.y + (j % 2) * P * 2, k); },
    steer(p, sq, v) { const d = sq.y - p.y; if (p.t < -p.w || d < -8 * SS.U || d > 380 * SS.U) return; const k = 1 - Math.max(0, d) / (380 * SS.U); v.x += clamp((p.x - sq.x) / (26 * SS.U), -1, 1) * 9 * k * k; },
  };
  M.spores = { tele: 0.45, start(b, c) { const n = c.rage ? 9 : 6, U = SS.U; for (let i = 0; i < n; i++) push({ k: 'spo', x: c.cx, y: c.cy, a: -PI + (i + 0.5) / n * PI, vx: 0, vy: 0, t: -i * 0.07, life: 4.8, r: 5 * SS.P, dmg: c.dmg * 0.8 }); sfx('magic', 0, b.x, -3); } };
  M.spo = {
    step(p, dt, sq, hs) {
      p.t += dt; if (p.t < 0) return; const U = SS.U, sp = (p.t < 0.6 ? 170 - 100 * p.t : 112) * U;
      if (p.t > 0.45) { let d = Math.atan2(sq.y - 10 * SS.P - p.y, sq.x - p.x) - p.a; d = Math.atan2(S(d), C(d)); p.a += clamp(d, -1.7 * dt, 1.7 * dt); }
      p.vx = C(p.a) * sp; p.vy = S(p.a) * sp; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0 || gone(p)) { p.dead = true; vfx('burst', 'leaf', p.x, p.y, 0.6, 0.3); } else touch(p, hs);
    },
    draw(p, t) { if (p.t >= 0) spr('p_Spore_' + (Math.floor(t * 9 + p.a) % 4), p.x, p.y, 1, 0.5, 0.5); },
  };

  // ================================================================ Bulut Tapınağı
  // Gök Ejderi breathes across the field from one side; the far side stays safe
  M.breathe = { tele: 0.6, start(b, c) { const s = side(), W = SS.W, my = b.y - SS.bossH(b) * 0.4, bot = SS.H - 150, a = x => Math.atan2(bot - my, x - b.x); push({ k: 'ray', x: b.x, y: my, s, a0: a(s > 0 ? W + 60 : -60), a1: a(s > 0 ? W * 0.43 : W * 0.57), t: -1.05, w: 1.05, T: c.rage ? 1.3 : 1.6, h: 34 * SS.U, dmg: c.dmg * 1.6, lit: 60 * SS.U }); sfx('magic', 0, b.x, -9); } };
  M.ray = {
    step(p, dt, sq) {
      p.t += dt; if (p.t < 0) return; if (!p.on) { p.on = 1; sfx('hit_fire', 0, p.x); sfx('boss', 0); } shake(3); const k = Math.min(1, p.t / p.T), e = k * k * (3 - 2 * k); p.a = lerp(p.a0, p.a1, e);
      const dx = sq.x - p.x, dy = sq.y - 6 * SS.P - p.y; if (!p.hit && Math.abs(dx * S(p.a) - dy * C(p.a)) < p.h * 0.5 + 4 * SS.U && dx * C(p.a) + dy * S(p.a) > 0) { p.hit = 1; SS.hurtSquad(p.dmg, sq.x, sq.y - 8 * SS.P); }
      if (p.t >= p.T + 0.12) p.dead = true;
    },
    ground(p, t, ctx) {   // what the breath will cross is red, an arrow shows which way it goes
      const bot = SS.H - 150, at = a => p.x + (bot - p.y) / Math.tan(a), u = clamp(1 + p.t / p.w, 0, 1), P = SS.P, x0 = at(p.t > 0 && p.a ? p.a : p.a0), x1 = at(p.a1); ctx.fillStyle = `rgba(224,57,76,${0.1 + 0.14 * u})`; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x0, bot); ctx.lineTo(x1, bot); ctx.fill(); dots(p.x, p.y, x1, bot, 6 * P, Math.floor(t * 10) % 2 ? 2 * P : P, RED);
      if (p.t < 0) for (let i = 0; i < 3; i++) { const k = (i + (t * 1.6) % 1) / 3, a = lerp(p.a0, p.a1, k), d = (bot - p.y) * 0.72, x = p.x + C(a) * d, y = p.y + S(a) * d; for (let j = -4; j <= 4; j++) prect(x + Math.abs(j) * P * p.s, y + j * P, P * 2, P, '#ffd9c9'); }
    },
    draw(p, t, ctx) {
      if (p.t < 0 || p.a === undefined) return; const P = SS.P, fade = p.t > p.T ? 1 - (p.t - p.T) / 0.12 : 1, L = 660 * SS.U, ca = C(p.a), sa = S(p.a), wob = k => S(t * 19 - k * 15) * 5 * P * Math.min(1, k * 3), at = (k, w, f) => f(p.x + ca * L * k - sa * w, p.y + sa * L * k + ca * w);
      for (let i = 1; i < 9; i++) at(i / 9, 0, (x, y) => glow(ctx, 'ice', x, y, 1.8, 0.34 * fade)); ctx.globalAlpha = fade;
      for (let i = 0; i < 26; i++) { const k = (i + (t * 11) % 1) / 26; at(k, wob(k) + (i % 2 ? 4 : -4) * P * k, (x, y) => spr('p_Breath_' + (i * 3 + Math.floor(t * 14)) % 4, x, y, 1, 0.5, 0.5)); }
      for (let i = 0; i < 120; i++) { const k = i / 120, w = (2 + Math.round(2.5 * Math.abs(S(i * 0.5 - t * 30)))) * P; at(k, wob(k), (x, y) => prect(x - w, y - w, w * 2, w * 2, '#ffffff')); } ctx.globalAlpha = 1;
    },
    steer(p, sq, v) { const tx = p.s > 0 ? SS.W * 0.2 : SS.W * 0.8; v.x += clamp((tx - sq.x) / (40 * SS.U), -1, 1) * 7; },
  };
  M.pearls = { tele: 0.45, start(b, c) { const n = c.rage ? 6 : 4, U = SS.U; for (let i = 0; i < n; i++) { const a = PI * (0.16 + 0.68 * (i + 0.5) / n); push({ k: 'prl', x: c.cx, y: c.cy, vx: C(a) * 250 * U, vy: Math.max(0.5, S(a)) * 200 * U, t: 0, r: 7 * SS.P, dmg: c.dmg }); } sfx('gem', 0, b.x); } };
  M.prl = {
    step(p, dt, sq, hs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; const e = 12 * SS.U; if ((p.x < e && p.vx < 0) || (p.x > SS.W - e && p.vx > 0)) { p.vx = -p.vx; sfx('hit_ice', 0.1, p.x); vfx('ring', 'sakura', p.x, p.y, 0.6, 0.25); } if (p.y > SS.H - 140) { p.dead = true; puff(p.x, p.y, 1); } else touch(p, hs); },
    draw(p, t, ctx) { glow(ctx, 'sakura', p.x, p.y, 0.9, 0.4); spr('p_Pearl_' + (Math.floor(p.t * 9) % 4), p.x, p.y, 1, 0.5, 0.5); },
  };
  // Fırtına Efendisi: lightning on the beat, then a drum roll, each beat a ring with a gap of its own
  M.thunder = { tele: 0.55, start(b, c) { const n = c.rage ? 9 : 6, U = SS.U, sp = clamp(SS.beatClock().spb, 0.36, 0.6); for (let i = 0; i < n; i++) { const a = rand(0, TAU), d = i % 2 ? rand(60, 130) * U : 0; push({ k: 'bolt', x: null, y: 0, ox: C(a) * d, oy: S(a) * d * 0.6, t: -0.78 - i * sp * (c.rage ? 0.75 : 1), w: 0.78, T: 0.26, r: 40 * U, dmg: c.dmg * 1.3, s: Math.random() * 99 }); } } };
  M.bolt = {
    step(p, dt, sq, hs) {
      if (rise(p, dt)) mark(p, sq); if (p.t < 0) return;
      if (!p.on) { p.on = 1; p.lit = 90 * SS.U; hitAt(p.x, p.y, p.r, p.dmg, hs); shake(4); R.flash = Math.max(R.flash, 0.12); sfx('boom', 0.05, p.x); sfx('crit', 0, p.x); SS.fx('fx_thunder', p.x, p.y - 4 * SS.P, 1, 0.3); vfx('ring', 'gold', p.x, p.y - 2 * SS.P, 1.1, 0.3); }
      if (p.t >= p.T) p.dead = true;
    },
    ground: spotGround, steer: spotSteer,
    draw(p, t, ctx) {
      if (p.t < 0) return; const P = SS.P, n = 13, z = Math.floor(p.t * 18); ctx.globalAlpha = 1 - p.t / p.T * 0.6; let x0 = p.x + S(p.s) * 60 * SS.U, y0 = -10; const pts = [[x0, y0]]; for (let i = 1; i <= n; i++) { const k = i / n, j = i === n ? 0 : (((Math.sin(p.s * 7 + i * 13.7 + z * 5.1) * 43758.5) % 1)) * 17 * SS.U; pts.push([lerp(x0, p.x, k) + j, lerp(y0, p.y, k)]); }
      for (const [w, col] of [[6 * P, INK], [4 * P, '#ffce3a'], [2 * P, '#ffffff']]) for (let i = 0; i < n; i++) dots(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 2 * P, w, col); ctx.globalAlpha = 1;
    },
  };
  M.drums = { tele: 0.6, start(b, c) { const n = c.rage ? 4 : 3, L = R.sq, U = SS.U, a = Math.atan2((L.y - b.y) / 0.6, L.x - b.x), s = side(); for (let i = 0; i < n; i++) push({ k: 'wave', x: b.x, y: b.y, r: 40 * U, sp: 235 * U, max: 560 * U, w: 4 * SS.P, col: '#ffce3a', dmg: c.dmg * 1.4, gaps: [clamp(a + (i % 2 ? -s : s) * rand(0.3, 0.55), 0.55, PI - 0.55), a + PI], wait: i * 0.85, hit: false }); sfx('boom', 0); shake(6); } };
})();

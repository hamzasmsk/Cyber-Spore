/* Shuriken Squad — the rebirth ceremony (Doğuş töreni).
   YENİDEN DOĞ used to cut straight to stage 1. Now the moment plays out in about 2.4 s, with input held by one
   overlay (#rbFx, features/rebirth.css) so nothing can be opened or bought half way:
   1. gather (0–0.9 s): the field sinks into violet dusk and the HUD steps back; every enemy breaks into soul motes
      that drift into the squad with a rising run of notes; a shaft of light opens over each ninja as it floats up;
   2. flash (0.9–1.15 s): a lavender-white light spreads from the captain over the whole screen. Under it game.js
      rebirthNow() runs: the save is written at that moment, so leaving the app half way neither loses the rebirth
      nor gives it twice;
   3. reveal (1.15–2.45 s): the light thins over the new world, the squad drops back to the ground in rings of light
      and cheers, the purple banner names the new bonus and the gems fly from it into the wallet; then the march.
   Reduced motion, power save and eco mode get a short fade instead. The world layer is drawn through HOOKS.render. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS || !SS.rebirthNow || !SS.HOOKS || !SS.HOOKS.render) return;
  const R = SS.R, save = SS.save, $ = id => document.getElementById(id);
  const mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const calm = () => !!(mq && mq.matches) || !!R.psave || !!save.eco || document.hidden;
  // the timeline, in ms from the tap
  const T = { flash: 880, peak: 1150, banner: 1420, land: 1650, march: 2200, end: 2450 };
  const RISE = 13;   // art pixels the squad floats up
  const sm = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
  const VIOLET = '#a5608b', LILAC = '#d3a2c0', PEARL = '#fff1fb';
  let C = null;   // the ceremony on stage

  // the dusk: a low-resolution map drawn smoothed over the field, with light cut out around the squad and up its
  // shafts (the same way features/visuals.js lights a region)
  const vc = document.createElement('canvas'), vx = vc.getContext('2d'), DS = 4;
  const LIGHT = document.createElement('canvas'); LIGHT.width = LIGHT.height = 64;
  { const g = LIGHT.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.5, 'rgba(0,0,0,.62)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }

  // a screen point (the canvas may be letterboxed on wide screens)
  function screen(x, y) {
    const c = $('c'), r = c && c.getBoundingClientRect();
    if (!r || !r.width) return { x: innerWidth / 2, y: innerHeight / 2 };
    return { x: r.left + x * r.width / SS.W, y: r.top + y * r.height / SS.H };
  }
  function music(on) {
    const A = SS._audio; if (!A || !A.AC || !A.musBus) return;
    const v = save.vol || { music: 0.6 };
    A.musBus.gain.setTargetAtTime(on ? (save.music === false ? 0 : v.music * 0.85) : 0.0001, A.AC.currentTime, on ? 0.35 : 0.25);
  }

  function start(gain, souls) {
    if (C || R.reborn) return;
    R.reborn = true;
    const ov = document.createElement('div'); ov.id = 'rbFx'; document.body.appendChild(ov);
    const ui = $('ui');
    C = { t0: performance.now(), gain, souls, ov, ui, motes: [], tm: [], rg: 0, held: 0, done: false, landed: false, notes: 0, burstAt: 0 };
    const at = (ms, f) => C.tm.push(setTimeout(() => { try { f(); } catch (e) { console.error(e); finish(); } }, ms));

    if (calm()) {   // a short fade: the light comes up, the rebirth runs under it, the light goes
      C.calm = true; ov.classList.add('calm');
      at(240, () => { C.done = true; SS.rebirthBanner(SS.rebirthNow(gain), souls); });
      at(760, finish);
      return;
    }

    const P = SS.P, U = SS.U, W = SS.W, H = SS.H, hs = R.heroes.slice();
    // every enemy breaks into souls; a quiet field still sends a few from the dusk at its edges
    const add = (x, y, d) => {
      if (C.motes.length >= 56 || !hs.length) return;
      const h = hs[Math.floor(Math.random() * hs.length)];
      C.motes.push({ x0: x, y0: y, cx: x + (Math.random() - 0.5) * 170 * U, cy: Math.min(y, h.y) - (40 + Math.random() * 90) * U, h, d, dur: 420 + Math.random() * 300, got: false });
    };
    for (const e of R.en) {
      if (e.dead) continue;
      e.dead = true; SS.vfx('burst', 'magic', e.x, e.y - 8 * P, 0.5, 0.4);
      for (let i = 0, n = e.elite || e.treasure ? 4 : 2; i < n; i++) add(e.x + (Math.random() - 0.5) * 12 * U, e.y - 8 * P, 40 + Math.random() * 340);
    }
    for (let i = C.motes.length; i < 16; i++) add(Math.random() * W, H * (0.12 + Math.random() * 0.38), 100 + Math.random() * 480);
    R.eb.length = 0; R.toSpawn = 0; R.phase = 'wait';
    if (ui) ui.classList.add('rb-dim');
    for (const h of hs) SS.vfx('ring', 'magic', h.x, h.y, 0.9, 0.45);
    SS.sfx('magic', 0); music(false);
    { const L0 = SS.leader, p = screen(L0 ? L0.x : W / 2, L0 ? L0.y - 10 * P : H * 0.6); ov.style.setProperty('--x', p.x + 'px'); ov.style.setProperty('--y', p.y + 'px'); }

    at(560, () => { for (const h of R.heroes) SS.vfx('ring', 'magic', h.x, h.y, 1.15, 0.5); });
    at(T.flash, () => { ov.classList.add('flash'); SS.sfx('skill', 0); if (SS.vibrate) SS.vibrate(20); });
    at(T.peak, () => {
      C.motes.length = 0; C.done = true;   // set first: if anything below throws, finish() must not run the rebirth again
      const rg = SS.rebirthNow(gain, true); C.rg = rg;
      // the wallet must not show the new gems before they fly in (features/feel.js counts them up as they land)
      if (rg > 0 && SS.feel && SS.feel.fly) { R.gemsHold = (R.gemsHold || 0) + rg; C.held = rg; }
      ov.classList.remove('flash'); ov.classList.add('fade');
      if (ui) { ui.classList.remove('rb-dim'); ui.classList.add('rb-back'); }
      music(true);
    });
    at(T.banner, () => {
      SS.rebirthBanner(C.rg, souls);
      if (C.held) {
        const b = $('banner'), r = b && b.getBoundingClientRect(), from = r && r.width ? { x: r.left + r.width / 2, y: r.top + r.height * 0.45 } : { x: innerWidth / 2, y: innerHeight * 0.4 };
        const ok = SS.feel.fly('gem', C.held, { x: from.x, y: from.y, held: true });
        if (!ok) { R.gemsHold = Math.max(0, (R.gemsHold || 0) - C.held); if (SS.refreshUI) SS.refreshUI(); }
        C.held = 0;
      }
    });
    at(T.land, () => {
      C.landed = true; R.rise = 0; R.cheerT = 1.7; R.shake = Math.max(R.shake, 3);
      for (const h of R.heroes) { SS.vfx('ring', 'magic', h.x, h.y, 1.3, 0.45); SS.fx('fx_aura', h.x, h.y, 1, 0.5, 1); SS.puff(h.x, h.y, 0.7); }
      if (SS.vibrate) SS.vibrate(30);
    });
    at(T.march, () => { if (R.phase === 'wait' && !R.boss && !R.mode) SS.startAdvance(150 * SS.U, 110 * SS.U); });
    at(T.end, finish);
  }

  // the end, also the way out if a step failed: whatever was not done yet is done now, nothing twice
  function finish() {
    if (!C) return;
    const c = C; C = null;
    for (const t of c.tm) clearTimeout(t);
    if (!c.done) { const rg = SS.rebirthNow(c.gain); SS.rebirthBanner(rg, c.souls); }
    else if (R.phase === 'wait' && !R.boss && !R.mode) SS.startAdvance(150 * SS.U, 110 * SS.U);
    if (c.held) { R.gemsHold = Math.max(0, (R.gemsHold || 0) - c.held); if (SS.refreshUI) SS.refreshUI(); }
    R.rise = 0; R.reborn = false; music(true);
    if (c.ui) c.ui.classList.remove('rb-dim', 'rb-back');
    c.ov.remove();
  }

  // the squad floats up into the light, hangs there while the light thins over the new world, then drops (like a
  // landing, faster as it falls)
  SS.HOOKS.update.push(() => {
    if (!C || C.calm || C.landed) { if (!C && R.rise) R.rise = 0; return; }
    const t = performance.now() - C.t0, P = SS.P;
    if (!C.done) { R.phase = 'wait'; R.toSpawn = 0; for (const e of R.en) if (!e.dead) { e.dead = true; SS.puff(e.x, e.y, 1); } }
    if (t < T.peak + 90) R.rise = RISE * P * sm((t - 180) / 820) + (t > 1000 ? Math.round(Math.sin(t / 110)) * P * 0.5 : 0);
    else { const k = Math.min(1, (t - T.peak - 90) / (T.land - T.peak - 90)); R.rise = RISE * P * (1 - k * k); }
  });

  SS.HOOKS.render.push(ctx => {
    if (!C || C.calm || C.done) return;
    const t = performance.now() - C.t0, W = SS.W, H = SS.H, P = SS.P, U = SS.U;
    const v = 0.68 * sm(t / 650), p = sm((t - 140) / 620), fl = Math.floor(t / 83) % 2 ? 1 : 0.86;
    // dusk with the squad's light cut out
    const w = Math.ceil(W / DS), h = Math.ceil(H / DS);
    if (vc.width !== w || vc.height !== h) { vc.width = w; vc.height = h; }
    vx.globalCompositeOperation = 'source-over'; vx.globalAlpha = 1; vx.clearRect(0, 0, w, h);
    vx.fillStyle = `rgba(30,11,44,${v.toFixed(3)})`; vx.fillRect(0, 0, w, h);
    vx.globalCompositeOperation = 'destination-out';
    for (const o of R.heroes) {
      const r = (o.i === 0 ? 74 : 54) * U;
      vx.globalAlpha = 0.9 * p; vx.drawImage(LIGHT, (o.x - r) / DS, (o.y - 10 * P - R.rise - r) / DS, 2 * r / DS, 2 * r / DS);
      vx.globalAlpha = 0.55 * p; vx.fillRect((o.x - 6 * P) / DS, 0, 12 * P / DS, o.y / DS);
    }
    vx.globalCompositeOperation = 'source-over'; vx.globalAlpha = 1;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true;
    { const k = ctx.canvas.width / W; ctx.drawImage(vc, 0, 0, w * DS * k, h * DS * k); }
    ctx.restore();
    // shafts of light over the ninjas (added light, hard pixel bands), sparks rising in them, a glow on the ground
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const o of R.heroes) {
      const bw = 14 * P * p, bot = o.y + P, x = o.x;
      if (bw < P) continue;
      ctx.globalAlpha = 0.16 * p * fl; SS.prect(x - bw / 2, 0, bw, bot, VIOLET);
      ctx.globalAlpha = 0.2 * p * fl; SS.prect(x - bw * 0.3, 0, bw * 0.6, bot, LILAC);
      ctx.globalAlpha = 0.34 * p * fl; SS.prect(x - bw * 0.12, 0, bw * 0.24, bot, PEARL);
      ctx.globalAlpha = 0.85 * p;
      for (let i = 0; i < 6; i++) {
        const yy = bot - ((t * 0.16 * U + i * 97 + o.i * 41) % bot), xx = x + Math.sin(i * 2.1 + o.i) * bw * 0.34;
        SS.prect(xx, yy, P, 2 * P, PEARL);
      }
      ctx.globalAlpha = 0.3 * p; SS.prect(x - 9 * P, o.y - P, 18 * P, 2 * P, LILAC); SS.prect(x - 6 * P, o.y - 2 * P, 12 * P, 4 * P, LILAC);
      ctx.globalAlpha = 0.45 * p * fl; SS.spr('vx_glow40_magic', x, o.y - 10 * P - R.rise, 1.2, 0.5, 0.5);
    }
    // souls: a pearl core, a lilac trail, a soft glow; each lands in its ninja with a spark and a rising note
    for (const m of C.motes) {
      if (m.got) continue;
      const k = (t - m.d) / m.dur; if (k <= 0) continue;
      const tx = m.h.x, ty = m.h.y - 10 * P - R.rise;
      if (k >= 1) {
        m.got = true;
        if (t - C.burstAt > 60) { C.burstAt = t; SS.vfx('burst', 'magic', tx, ty, 0.35, 0.25); SS.sfx('tick', 0.03, tx, 7 + Math.min(12, C.notes++)); }
        continue;
      }
      for (let j = 2; j >= 0; j--) {
        const kk = Math.max(0, k - j * 0.06), e = kk * kk, u = 1 - e;
        const x = u * u * m.x0 + 2 * u * e * m.cx + e * e * tx, y = u * u * m.y0 + 2 * u * e * m.cy + e * e * ty;
        if (j) { ctx.globalAlpha = 0.4 / j; SS.prect(x - P / 2, y - P / 2, P, P, LILAC); }
        else { ctx.globalAlpha = 0.55; SS.spr('vx_glow24_magic', x, y, 0.55, 0.5, 0.5); ctx.globalAlpha = 1; SS.prect(x - P, y - P, 2 * P, 2 * P, PEARL); }
      }
    }
    ctx.restore();
  });

  SS.rebirthFx = start;
})();

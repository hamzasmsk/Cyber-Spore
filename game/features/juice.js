/* Shuriken Squad — game feel ("juice"): the moments that make a fight feel like a fight.
   1. Boss entrance: hazard-striped cinema bars slam in from under the HUD with "BOSS" marching through them, two
      red pulses on the boss drums, a spotlight on the arrival point, an alarm, then a shockwave when the boss lands.
   2. Boss fight: a synthesized drum loop on the music bus (follows the music volume / switch), which turns urgent
      in the last 10 seconds together with a ticking clock, a pulsing timer and a red edge pulse every second.
   3. Low health: a red heartbeat at the screen edges (and a soft heartbeat sound) while the squad is under 30%.
   4. Boss kill: double shockwave rings and a white burst.
   Visual layers are skipped in eco / low graphics; sounds follow the Efektler / Müzik switches. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) return;
  const save = SS.save, R = SS.R;
  const lowFx = () => save.eco || R.fx >= 2 || R.psave;

  // ---------------- tiny synth (own voices, through the game's buses)
  const au = () => SS._audio || {};
  const sndOn = () => save.sound !== false, musOn = () => save.music !== false;
  function tone(dest, type, f0, f1, dur, vol, at = 0, lp = 0) {
    const { AC } = au(); if (!AC || !dest || AC.state !== 'running') return;
    const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let n = o; if (lp) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f); n = f; }
    n.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dest, type, freq, dur, vol, at = 0) {
    const { AC, noiseBuf } = au(); if (!AC || !dest || !noiseBuf || AC.state !== 'running') return;
    const t = AC.currentTime + at, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  const sfxOut = () => sndOn() ? au().sfxBus : null;
  const alarm = () => { const d = sfxOut(); for (let i = 0; i < 4; i++) tone(d, 'square', i % 2 ? 622 : 830, i % 2 ? 622 : 830, 0.15, 0.035, i * 0.17, 2200); };
  const landBoom = () => { const d = sfxOut(); tone(d, 'sine', 95, 32, 0.55, 0.32); noise(d, 'lowpass', 420, 0.45, 0.22); };
  const clockTick = hi => { const d = sfxOut(); tone(d, 'square', hi ? 1480 : 1180, hi ? 1480 : 1180, 0.05, 0.028, 0, 4000); };
  const heartbeat = () => { const d = sfxOut(); tone(d, 'sine', 72, 42, 0.14, 0.2); tone(d, 'sine', 66, 40, 0.16, 0.15, 0.19); };
  const killBurst = () => { const d = sfxOut(); noise(d, 'highpass', 900, 0.5, 0.09); tone(d, 'sine', 130, 40, 0.5, 0.25); };

  // ---------------- boss drum loop (16 steps at 132 bpm, scheduled ahead on the audio clock)
  let drum = null;
  const BPM = 132, STEP = 60 / BPM / 4;
  function drumStep(i, at, urgent) {
    const { musBus } = au(); if (!musBus || !musOn()) return;
    const kick = urgent ? [0, 3, 6, 8, 11, 14] : [0, 6, 8];
    if (kick.includes(i)) { tone(musBus, 'sine', 150, 42, 0.2, 0.42, at); noise(musBus, 'lowpass', 300, 0.05, 0.12, at); }
    if (i === 4 || i === 12) { noise(musBus, 'bandpass', 1900, 0.16, 0.2, at); tone(musBus, 'triangle', 210, 160, 0.09, 0.08, at); }
    if (urgent ? true : i % 2 === 0) noise(musBus, 'highpass', 7500, i % 4 === 2 ? 0.06 : 0.03, urgent ? 0.05 : 0.035, at);
    if (urgent && i >= 13) tone(musBus, 'sine', 220 - (i - 13) * 40, 110 - (i - 13) * 20, 0.12, 0.16, at);   // tom fill into the bar
  }
  setInterval(() => {
    const { AC } = au();
    if (!drum && R.boss && AC && AC.state === 'running') drum = { next: AC.currentTime + 0.3, step: 0 };   // sound switched on mid-fight
    if (!drum || !AC || AC.state !== 'running') return;
    if (document.hidden || R.paused) { drum.next = AC.currentTime + 0.1; return; }
    const urgent = !!(R.boss && R.boss.t <= 10);
    while (drum.next < AC.currentTime + 0.14) { drumStep(drum.step, drum.next - AC.currentTime, urgent); drum.next += STEP; drum.step = (drum.step + 1) % 16; }
  }, 40);
  const drumStart = () => { const { AC } = au(); if (AC && !drum && AC.state === 'running') drum = { next: AC.currentTime + 0.45, step: 0 }; };
  const drumStop = () => { drum = null; };

  // ---------------- state
  let intro = -1, introB = null, rings = [], pulse = 0, lastSec = 99, beatT = 0, hpBeat = 0;
  const timerEl = () => document.getElementById('bossTime');

  SS.HOOKS.bossStart.push(b => {
    intro = 0; introB = b; alarm(); drumStart(); lastSec = 99;
    const te = timerEl(); if (te) te.classList.remove('urgent');
  });
  const endFight = () => { drumStop(); intro = -1; const te = timerEl(); if (te) te.classList.remove('urgent'); };
  SS.HOOKS.bossWin.push(b => {
    endFight();
    if (b && !lowFx()) { const y = b.y - SS.bossH(b) * 0.45; rings.push({ x: b.x, y, t: 0, T: 0.55, r: 230, c: '255,240,200', w: 4 }, { x: b.x, y, t: -0.12, T: 0.7, r: 320, c: '255,200,90', w: 3 }); }
    killBurst();
  });
  SS.HOOKS.bossFail.push(endFight);
  // knockout: a red flash and a heavy buzz
  let koFlash = 0;
  SS.HOOKS.ko.push(() => { koFlash = 1; if (SS.vibrate) SS.vibrate(90); });
  // upgrade cards: the value pops on every purchase (held buys pop in rhythm)
  SS.HOOKS.buy.push(k => {
    const v = document.querySelector(`.ucard[data-up="${k}"] .val`); if (!v) return;
    v.classList.remove('pop'); void v.offsetWidth; v.classList.add('pop');
  });

  SS.HOOKS.update.push(dt => {
    const b = R.boss;
    if (!b && drum) endFight();
    if (intro >= 0) { intro += dt; if (intro > 2.4) intro = -1; }
    // the landing: a shockwave where the boss touches down
    if (b && b.arrive >= 1 && !b._landed) {
      b._landed = 1; landBoom(); if (SS.vibrate) SS.vibrate(70); R.shake = Math.max(R.shake, 10); R.flash = Math.max(R.flash || 0, 0.12);
      if (!lowFx()) rings.push({ x: b.x, y: b.y, t: 0, T: 0.5, r: 190, c: '252,226,202', w: 3, flat: 1 });
    }
    // last 10 seconds: one tick per second, timer turns red and pulses
    if (b && b.arrive >= 1 && b.t > 0 && b.t <= 10) {
      const s = Math.ceil(b.t);
      if (s !== lastSec) { lastSec = s; clockTick(s <= 5); pulse = 1; const te = timerEl(); if (te) { te.classList.add('urgent'); te.classList.remove('tk'); void te.offsetWidth; te.classList.add('tk'); } }
    }
    pulse = Math.max(0, pulse - dt * 3);
    for (const r of rings) r.t += dt; rings = rings.filter(r => r.t < r.T);
    // low health heartbeat
    const sq = R.sq, low = sq && sq.ko <= 0 && !R.psave && sq.maxHp > 0 && sq.hp / sq.maxHp < 0.3;
    if (low) { beatT -= dt; if (beatT <= 0) { beatT = 0.95; hpBeat = 1; heartbeat(); } }
    else beatT = 0;
    hpBeat = Math.max(0, hpBeat - dt * 2.2); koFlash = Math.max(0, koFlash - dt * 1.4);
  });

  // ---------------- drawing (CSS px, on the game canvas, under the HUD)
  function vignette(ctx, rgb, a) {
    if (a <= 0.005) return;
    const W = SS.W, H = SS.H, g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.hypot(W, H) * 0.55);
    g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(1, `rgba(${rgb},${Math.min(0.8, a)})`);
    ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
  }
  function stripes(y, h, off) {
    const P = SS.P, S = 8 * P, W = SS.W;
    for (let r = 0; r < h; r += P) { const sh = ((off + r) % S + S) % S; for (let x = -S + sh; x < W + S; x += S) SS.prect(x, y + r, S / 2, P, '#e2453a'); }
  }
  const easeBack = x => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  function drawIntro(ctx) {
    const t = intro, W = SS.W, H = SS.H, P = SS.P, U = SS.U;
    const kin = Math.min(1, t / 0.32), kout = Math.min(1, Math.max(0, (2.4 - t) / 0.4));
    const k = Math.min(easeBack(kin), 1.08) * (kout < 1 ? kout * kout : 1);
    const vis = Math.round(64 * U * k / P) * P, top = 150 + vis, bot = 176 + vis, sb = 4 * P;
    // spotlight on the arrival point (the field dims around the boss)
    const b = introB && R.boss === introB ? introB : null;
    if (b && !lowFx()) {
      const a = 0.42 * Math.min(1, t / 0.3) * kout, y = b.y - SS.bossH(b) * 0.5;
      const g = ctx.createRadialGradient(b.x, y, 70 * U, b.x, y, Math.max(W, H) * 0.8);
      g.addColorStop(0, 'rgba(10,8,12,0)'); g.addColorStop(1, `rgba(10,8,12,${a})`); ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
    }
    ctx.save();
    ctx.globalAlpha = 0.94; SS.prect(0, 0, W, top, SS.INK); SS.prect(0, H - bot, W, bot, SS.INK);
    ctx.globalAlpha = 1;
    const off = Math.floor(t * 70 * U / P) * P;
    stripes(top - sb, sb, off); stripes(H - bot, sb, -off);
    SS.prect(0, top, W, P, 'rgba(255,93,74,.55)'); SS.prect(0, H - bot - P, W, P, 'rgba(255,93,74,.55)');
    // "BOSS" marching through both bars
    if (vis > 18 * U) {
      const word = '!  BOSS  !  ', ww = SS.textW(word, 1), my1 = 150 + (vis - sb) / 2, my2 = H - bot + sb + (vis - sb) / 2;
      ctx.globalAlpha = 0.85 * kout;
      const o1 = (t * 46 * U) % ww, o2 = (t * 46 * U) % ww;
      for (let x = -ww + o1; x < W + ww; x += ww) SS.btext(word, x + ww / 2, my1, 'r', 1);
      for (let x = W + ww - o2; x > -ww * 2; x -= ww) SS.btext(word, x - ww / 2, my2, 'r', 1);
    }
    ctx.restore();
    // two red pulses in time with the entrance drums
    if (!lowFx()) vignette(ctx, '226,40,40', 0.38 * Math.exp(-t * 6) + (t > 0.32 ? 0.3 * Math.exp(-(t - 0.32) * 6) : 0));
  }
  function drawRings(ctx) {
    const P = SS.P, U = SS.U;
    for (const r of rings) {
      if (r.t < 0) continue;
      const p = r.t / r.T, e = 1 - Math.pow(1 - p, 3), rad = r.r * U * e;
      ctx.save(); ctx.globalAlpha = (1 - p) * 0.9; ctx.strokeStyle = `rgb(${r.c})`; ctx.lineWidth = r.w * P * (1 - p * 0.6);
      ctx.beginPath(); ctx.ellipse(r.x, r.y, rad, rad * (r.flat ? 0.38 : 0.85), 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
  }
  SS.HOOKS.light.push(ctx => {
    if (rings.length) drawRings(ctx);
    if (koFlash > 0 && !lowFx()) vignette(ctx, '170,10,20', 0.55 * koFlash);
    if (intro >= 0) drawIntro(ctx);
    if (lowFx()) return;
    const b = R.boss;
    if (b && b.arrive >= 1 && b.t <= 10 && b.t > 0) vignette(ctx, '220,30,30', 0.12 + 0.22 * pulse * (b.t <= 5 ? 1.3 : 1));
    const sq = R.sq;
    if (sq && sq.ko <= 0 && sq.maxHp > 0) { const lowK = Math.max(0, (0.3 - sq.hp / sq.maxHp) / 0.3); if (lowK > 0) vignette(ctx, '200,20,30', 0.18 + 0.45 * lowK * hpBeat); }
  });
  SS.juice = { get drumming() { return !!drum; }, get intro() { return intro; }, rings: () => rings.length };
})();

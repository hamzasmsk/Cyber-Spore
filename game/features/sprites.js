/* Shuriken Squad — living costumes in the menus: a 16 x 16 costume from the atlas drawn onto a small canvas that does
   something now and then (a look around, steps on the spot, a throw, a hop, a spin) instead of standing still.
   Used by the Ninja Yolu season stage and path (features/pass.js) and the Kostüm stage (features/skins.js).
   SS.sprites.alive(id, set, scale, first) -> canvas ('m:Slime3' = a monster or companion, 'b:Kyubi' = a boss in its own size;
   set 'shade' = a dark shape that stands still: not met yet); SS.sprites.swap(canvas, id, act) puts another costume on it.
   SS.sprites.box(boss) -> [x, y, w, h] of the drawn part of its frame, for whoever works out the scale.
   SS.sprites.duel(id, monster, scale) -> canvas: the two in one window, he throws, it is struck (the help page).
   One shared clock, poses at 12 frames a second, only while the panel is on screen; reduced motion keeps the still
   pose. Load before the features that use it. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) return;
  const SPRITES = new Set(), BY = new WeakMap(); let acc = 0, last = 0;
  // what each kind of stage likes to do, with weights
  const ACTS = {
    stage: [['idle', 3], ['spin', 2], ['throw', 2], ['hop', 1.5], ['look', 1]],
    path: [['idle', 4], ['look', 2.5], ['walk', 1.5], ['throw', 1.2], ['hop', 1]],
    wall: [['idle', 8], ['look', 2], ['walk', 0.8], ['hop', 0.5], ['throw', 0.5]],   // many side by side in the cabinet
    pet: [['walk', 5], ['look', 2], ['hop', 1.2], ['spin', 0.5]],
    dress: [['idle', 3], ['spin', 1.6], ['look', 1.6], ['throw', 1.4], ['hop', 1], ['walk', 1]],
  };
  // the blade of a small figure, upright and turned: the field's own is as big as the ninja and was cut off at the canvas
  const STAR = [['...k...', '..kwk..', '.kwwwk.', 'kwwkssk', '.kwssk.', '..ksk..', '...k...'], ['.kk.kk.', 'kwwkwwk', 'kwwwwwk', '.kwksk.', 'kwssssk', 'ksskssk', '.kk.kk.']], INKS = { k: '#10111c', w: '#f4f7ff', s: '#a9b8d6' };
  const LEN = { idle: 2.4, look: 1.0, walk: 1.2, throw: 0.8, hop: 0.5, spin: 0.72, cheer: 1.4 };
  const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const pick = set => { const a = ACTS[set] || ACTS.stage; let r = Math.random() * a.reduce((n, x) => n + x[1], 0); for (const [k, w] of a) { r -= w; if (r <= 0) return k; } return 'idle'; };

  // the ready-made bosses stand in the middle of a larger empty frame: [x, y, w, h] of what is drawn there over all their
  // steps, so they are as large as the others and stand on their shadow; the winged and the burning ones hang a little over it
  const TRIM = { DemonCyclop: [5, 10, 39, 33], GiantBamboo: [7, 5, 48, 52], GiantFlam: [4, 3, 41, 45], GiantFrog: [3, 7, 34, 26], GiantRacoon: [2, 4, 55, 51], GiantRacoonGold: [2, 4, 55, 51], GiantSlime2: [7, 23, 48, 23], GiantSpirit: [4, 3, 41, 45], Kyubi: [1, 8, 82, 66], TenguBlue: [6, 18, 55, 33], TenguRed: [13, 25, 55, 33] };
  const AIR = { TenguBlue: 4, TenguRed: 4, GiantFlam: 2, GiantSpirit: 2 };
  const box = k => { const f = SS.AF[`b_${k}_0`]; return f && (TRIM[k] || [0, 0, f[2], f[3]]); };

  // device pixels per layout pixel in the menus: a wide window or a tablet enlarges them as a whole (SS.uz, features/nav.js)
  SS.dpr = () => (window.devicePixelRatio || 1) * (SS.uz || 1);
  function alive(id, set, scale, first) {
    const big = id.startsWith('b:') && box(id.slice(2));
    const AW = big ? big[2] + 2 : set === 'duel' ? 46 : set === 'path' ? 24 : 26, HEAD = big || set === 'duel' ? 0 : 6, AH = big ? big[3] + 3 + (AIR[id.slice(2)] || 0) : (set === 'path' || set === 'duel' ? 26 : 23) + HEAD;   // art pixels: the costume plus room for a throw; HEAD is air for a tall hat in a hop, it takes no place on the page
    const cv = document.createElement('canvas'), dpr = SS.dpr(), px = Math.max(1, Math.round(scale * dpr));   // whole device pixels per art pixel
    cv.width = AW * px; cv.height = AH * px; cv.style.width = AW * px / dpr + 'px'; cv.style.height = AH * px / dpr + 'px'; if (HEAD) cv.style.marginTop = -HEAD * px / dpr + 'px';
    const sp = { cv, x: cv.getContext('2d'), id, set, px, AW, AH, big: !!big, shade: set === 'shade', off: Math.random() * 9, act: first || 'idle', t: 0, len: first ? LEN[first] : LEN.idle * (0.4 + Math.random() * 0.6) };
    sp.x.imageSmoothingEnabled = false;
    BY.set(cv, sp);
    draw(sp);
    if (!calm() && !sp.shade) { SPRITES.add(sp); if (SPRITES.size === 1) { last = performance.now(); requestAnimationFrame(tick); } }
    return cv;
  }
  // another costume on the same stage, entering with an act (a spin by default)
  function swap(cv, id, act = 'spin') {
    const sp = BY.get(cv); if (!sp) return;
    sp.id = id; sp.act = calm() ? 'idle' : act; sp.t = 0; sp.len = LEN[sp.act] || LEN.idle;
    draw(sp);
    if (!calm() && !SPRITES.has(sp)) { SPRITES.add(sp); if (SPRITES.size === 1) { last = performance.now(); requestAnimationFrame(tick); } }
  }
  function duel(id, mon, scale) {
    const cv = alive(id, 'duel', scale), sp = BY.get(cv); sp.mon = mon; sp.len = 1.9; sp.key = null; draw(sp); return cv;
  }
  function tick(now) {
    const host = document.getElementById('panel');
    if (host.classList.contains('hidden') && !host.classList.contains('p-closing')) { SPRITES.clear(); return; }   // a closed panel is not drawn
    const dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
    for (const sp of SPRITES) {
      if (!sp.cv.isConnected) { SPRITES.delete(sp); continue; }
      sp.t += dt;
      if (sp.mon) { sp.t %= sp.len; continue; }
      if (sp.t >= sp.len) { sp.act = sp.big ? 'idle' : pick(sp.set); sp.t = 0; sp.len = LEN[sp.act] * (sp.act === 'idle' ? 0.6 + Math.random() * 0.8 : 1); }
    }
    if (acc >= 1 / 12) { acc = 0; for (const sp of SPRITES) draw(sp); }
    if (SPRITES.size) requestAnimationFrame(tick);
  }
  function draw(sp) {
    const AF = SS.AF, img = SS.atlasImg; if (!AF || !img) return;
    if (sp.big) return drawBoss(sp, AF, img);
    if (sp.set === 'duel') return drawDuel(sp, AF, img);
    const { x, px, AW, AH } = sp, p = Math.min(1, sp.t / sp.len), base = AH - 2, cx = Math.floor((AW - 16) / 2);
    let dir = 'd', fr = '0', lift = 0;
    switch (sp.act) {
      case 'idle': lift = Math.floor(sp.t * 2) % 2; break;   // breathing: one pixel up and down every half second
      case 'look': dir = p < 0.5 ? 'l' : 'r'; break;
      case 'walk': fr = String(Math.floor(sp.t * 8) % 4); break;   // steps on the spot, eager to go on
      case 'hop': fr = 'j'; lift = Math.round(Math.sin(p * Math.PI) * 6); break;
      case 'spin': dir = 'drul'[Math.min(3, Math.floor(p * 4))]; lift = Math.floor(p * 8) % 2; break;
      case 'throw': fr = p > 0.15 && p < 0.5 ? 'a' : '0'; lift = p < 0.15 ? 0 : p < 0.5 ? 1 : 0; break;
      case 'cheer': { const q = Math.floor(p * 4); fr = q % 2 ? 'a' : 'j'; lift = q % 2 ? 0 : Math.round(Math.sin((p * 4) % 1 * Math.PI) * 6); break; }
    }
    // most of the time a figure stands still: the canvas is only drawn again when something in it changed
    const mon = sp.id.startsWith('m:'); if (mon && !sp.shade && SS.EDEF && (SS.EDEF[sp.id.slice(2)] || {}).fly) lift += 3;   // what flies hovers over its shadow
    const key = sp.id + dir + fr + lift + (sp.act === 'throw' && p > 0.2 ? Math.floor(sp.t * 12) : '') + (mon ? Math.floor(sp.t * 6) % 4 : ''); if (key === sp.key) return; sp.key = key;
    x.clearRect(0, 0, sp.cv.width, sp.cv.height);
    // a shadow that stays on the ground and narrows while the ninja is in the air
    const sw = lift > 3 ? 8 : 12; x.fillStyle = 'rgba(19,27,27,.3)';
    x.fillRect((AW - sw) / 2 * px, (base - 1) * px, sw * px, px); x.fillRect(((AW - sw) / 2 + 1) * px, base * px, (sw - 2) * px, px);
    const f = mon ? AF[`m_${sp.id.slice(2)}_${dir}${Math.floor(sp.t * 6) % 4}`] : AF[`h_${sp.id}_${dir}${fr}`] || AF[`h_${sp.id}_d0`]; if (!f) return;
    x.drawImage(img, f[0], f[1], f[2], f[3], (mon ? Math.floor((AW - f[2]) / 2) : cx) * px, (base - f[3] - lift) * px, f[2] * px, f[3] * px);
    if (sp.shade) dark(sp);
    if (!mon && sp.act === 'throw' && p > 0.2 && p < 0.85) {   // a small star leaves his hand and rises along the right edge, turning at every step
      const q = (p - 0.2) / 0.65, sx = AW - 8, sy = 1 + Math.round((base - 13) * (1 - q)); x.globalAlpha = q > 0.7 ? 0.5 : 1;
      STAR[Math.floor(sp.t * 12) % 2].forEach((row, j) => { for (let i = 0; i < 7; i++) if (INKS[row[i]]) { x.fillStyle = INKS[row[i]]; x.fillRect((sx + i) * px, (sy + j) * px, px, px); } }); x.globalAlpha = 1;
    }
  }
  // he steps in and throws, the blade crosses the window, the monster is lit up and thrown back, and it comes on again
  function drawDuel(sp, AF, img) {
    if (!sp.mon) return; const { x, px, AW, AH, t } = sp, base = AH - 2, hit = t > 0.62 && t < 1.05, back = hit ? Math.round(4 * Math.max(0, 1 - (t - 0.62) / 0.43)) : 0, step = Math.floor(t * 6) % 4;
    const act = t > 0.18 && t < 0.5 ? 'a' : '0', up = act === 'a' ? 1 : Math.floor(t * 2) % 2, fly = t > 0.24 && t < 0.62 ? (t - 0.24) / 0.38 : -1, lit = t > 0.62 && t < 0.72;
    const key = act + up + step + back + lit + (fly < 0 ? '' : Math.round(fly * 9)) + (hit ? Math.floor(t * 12) : ''); if (key === sp.key) return; sp.key = key;
    const put = (f, ax, ay) => f && x.drawImage(img, f[0], f[1], f[2], f[3], ax * px, ay * px, f[2] * px, f[3] * px), id = sp.mon.slice(2), m = AF[`m_${id}_l${step}`], h = AF[`h_${sp.id}_r${act}`] || AF[`h_${sp.id}_d0`]; if (!m || !h) return;
    x.clearRect(0, 0, sp.cv.width, sp.cv.height); const mx = AW - 1 - m[2] - 4 + back, air = (SS.EDEF && (SS.EDEF[id] || {}).fly ? 3 : 0) + (hit && back > 1 ? 1 : 0);
    x.fillStyle = 'rgba(19,27,27,.3)'; for (const cx of [9, mx + m[2] / 2]) { x.fillRect(Math.round(cx - 6) * px, (base - 1) * px, 12 * px, px); x.fillRect(Math.round(cx - 5) * px, base * px, 10 * px, px); }
    // white for a moment: the figure is painted first, the light only on what is already there
    put(m, mx, base - m[3] - air); if (lit) { x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(mx * px, 0, m[2] * px, (base - 1) * px); x.restore(); }
    put(h, 1, base - h[3] - up);
    if (fly >= 0) { const s = AF.p_Shuriken_0; if (s) { x.save(); x.translate(Math.round(15 + fly * (mx - 10)) * px, (base - 8) * px); x.rotate(Math.floor(t * 12) * Math.PI / 2); x.drawImage(img, s[0], s[1], s[2], s[3], -s[2] / 2 * px, -s[3] / 2 * px, s[2] * px, s[3] * px); x.restore(); } }
    if (hit && t < 0.9) { const r = 3 + Math.floor((t - 0.62) * 24); x.fillStyle = t < 0.78 ? '#fff3b8' : '#ff9a2e'; for (const [a, b] of [[-1, -1], [-1, 1], [-1.4, 0], [0, -1.4]]) x.fillRect(Math.round(mx + 3 + a * r) * px, Math.round(base - 8 + b * r) * px, px * 2, px * 2); }
  }
  const dark = ({ x, cv }) => { x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(14,13,26,.86)'; x.fillRect(0, 0, cv.width, cv.height); x.restore(); };
  function drawBoss(sp, AF, img) {
    const k = sp.id.slice(2), i = sp.shade ? 0 : Math.floor((last / 1000 + sp.off) * 6) % (SS.AN['b_' + k] || 1); if (sp.key === i) return; sp.key = i;
    const { x, px, AW, AH } = sp, f = AF[`b_${k}_${i}`], [bx, by, bw, bh] = box(k); if (!f) return; x.clearRect(0, 0, sp.cv.width, sp.cv.height);
    const w = Math.round(bw * 0.3); for (let j = 0; j < 4; j++) { const h = Math.round(w * [0.72, 1, 1, 0.72][j]); x.fillStyle = 'rgba(16,17,28,.34)'; x.fillRect((AW / 2 - h) * px, (AH - 4 + j) * px, h * 2 * px, px); }
    x.drawImage(img, f[0] + bx, f[1] + by, bw, bh, Math.floor((AW - bw) / 2) * px, (AH - 2 - bh - (AIR[k] || 0)) * px, bw * px, bh * px); if (sp.shade) dark(sp);
  }
  SS.sprites = { alive, swap, duel, box };
})();

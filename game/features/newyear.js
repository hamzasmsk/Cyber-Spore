/* Shuriken Squad feature: Yılbaşı — the New Year event, every year from 26 December to 10 January (local time).
   - Snow lies on every land and on the village (game.js dress, pictures: tools/build_winter.py) and falls lightly.
   - The great bell of the temple is rung 108 times, one stroke for every worry the old year leaves behind. Strokes come from
     bosses and tower floors (+1), from the snowman who runs across the field (+2) and from every envelope (+2). It rings at
     most 27 times a day; what is left waits. Five prizes on the way, the last one is the costume of the year.
   - Sixteen gift envelopes, no two alike: the player picks one a day, two more for a rewarded ad each. What is inside was
     put there when the event began.
   - On 1 January the squad watches the fireworks once: a card with the new year and a small gift.
   Opened from its own button at the left of the field (features/nav.js). What is won is saved before it is shown.
   SS.forceNy (tests, the test menu): a day of the event, 0 to 15, whatever the date is. */
'use strict';
(() => {
  const SS = window.SS, WD = window.WORLD && window.WORLD.newyear; if (!SS || !WD) return;
  const save = SS.save, R = SS.R, CK = SS.clock, $ = id => document.getElementById(id), STROKES = 108, A_DAY = 27, BELL = 'assets/ui/kit/bell_s.png', TAU = Math.PI * 2, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  if (!save.ny || typeof save.ny !== 'object') save.ny = {};
  const N = save.ny;

  // ================================================================ when it runs; what the player has
  function win() {
    const n = CK.dayNo(), d = new Date(n * 864e5), y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, k = d.getUTCDate(), year = m === 12 && k >= 26 ? y + 1 : m === 1 && k <= 10 ? y : 0;
    if (typeof SS.forceNy === 'number') return { key: 'test', year: m > 6 ? y + 1 : y, left: SS.forceNy >= 15 ? CK.midnight() : (15 - SS.forceNy) * 864e5 + CK.midnight(), jan: SS.forceNy >= 6 };
    return year ? { key: String(year), year, left: (CK.dayOf(`${year}-1-10`) - n) * 864e5 + CK.midnight(), jan: m === 1 } : null;
  }
  const on = () => (CK.ok || typeof SS.forceNy === 'number') && !!win() && (!SS.unlocked || SS.unlocked('dailyBtn'));
  const mixed = n => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd(i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; };
  function sync() {
    const w = win(); if (!w) return;
    if (N.key !== w.key) { for (const k in N) delete N[k]; Object.assign(N, { key: w.key, have: 3, rung: 0, day: '', today: 0, won: {}, mix: mixed(16), open: {}, env: '' }); }
    if (SS.newDay(N.day)) { N.day = CK.dayStr(); N.today = 0; }
  }
  const full = () => N.rung + N.have >= STROKES, today = () => Math.max(0, A_DAY - N.today), can = () => Math.min(N.have, today(), STROKES - N.rung);
  function add(n, x, y) {
    if (!on()) return 0; sync(); n = Math.min(n, STROKES - N.rung - N.have); if (n < 1) return 0;
    N.have += n; if (x !== undefined) SS.addText(x, y, '+' + n, 'bell'); refresh(); return n;
  }
  SS.HOOKS.bossWin.push(b => { if (b) add(1, b.x, b.y - 76 * SS.P); });
  SS.HOOKS.tower.push(() => { const L = SS.leader; if (L) add(1, L.x, L.y - 44 * SS.P); });
  SS.HOOKS.kill.push(e => { if (!e || !e.toll) return; add(e.toll, e.x, e.y - 40 * SS.P); SS.bits(e.x, e.y - 9 * SS.P, 'q_Snow', 12); });
  // the snowman comes by every few minutes of fighting, as long as strokes are missing
  let snowman = 35;
  SS.HOOKS.update.push(dt => {
    if (R.boss || R.mode || R.phase !== 'fight' || (snowman -= dt) > 0) return; snowman = 5;
    if (!on() || full() || R.en.some(e => e.treasure && !e.dead)) return; sync();
    if (SS.spawnTreasure({ type: 'Kardan', toll: 2 })) { snowman = rnd(140, 200); SS.toast('Kardan ninja geçiyor! Yakala, çan vuruşu kazan'); }
  });

  // the five prizes on the way to 108
  const FROM = { img: 'bell_s', label: 'Yılbaşı', open: () => { if (on()) open('b'); else SS.toast('Yılbaşı etkinliği 26 Aralık\'ta başlar'); } };
  const COST = { id: 'Koyun', name: 'Yılın Koyunu', cost: 0, event: 'Yılbaşı etkinliği · 108. çan vuruşu', from: FROM, bonus: { dmg: 1.05, money: 1.08 }, desc: '+%5 hasar · +%8 altın' };
  const owns = { skin: () => !!(save.skins && save.skins.owned && save.skins.owned.Koyun), fx: () => !!(SS.fxskins && SS.fxskins.owned('hanabi')) };
  const PRIZES = [
    { at: 9, img: 'ic_scroll', light: 'amber', r: { scroll: 4 } },
    { at: 27, img: 'ic_starstone', light: 'blue', r: { star: 1, gems: 30 } },
    { at: 54, img: 'fxi_hanabi', light: 'red', fx: 'hanabi', r: { gems: 100 } },   // r: instead of what is owned already
    { at: 81, img: 'gem_big', light: 'violet', r: { gems: 60, star: 2, ticket: 2 } },
    { at: 108, light: 'gold', skin: 'Koyun', r: { gems: 150 } },
  ];
  const special = p => p.skin && (!owns.skin() || N.won[p.at] === 2) ? 'skin' : p.fx && (!owns.fx() || N.won[p.at] === 2) ? 'fx' : '';
  // costume and effect stand in the wardrobe while they can be had, and with whoever has them
  function stock() {
    const live = on();
    if ((live || owns.skin()) && SS.skins && !SS.skins.byId('Koyun')) SS.skins.SKINS.push(COST);
    if (SS.fxskins && (live || owns.fx())) { SS.fxskins.SK.hanabi.from = FROM; if (!SS.fxskins.ORDER.includes('hanabi')) SS.fxskins.ORDER.push('hanabi'); }
  }
  function award(p) {
    const k = special(p); N.won[p.at] = k ? 2 : 1;
    if (k === 'skin') { save.skins.owned.Koyun = true; stock(); } else if (k === 'fx') SS.fxskins.give('hanabi', true); else SS.daily.give(p.r);
  }
  // one stroke: counted, paid and saved; returns the prize it reached
  function ring() {
    sync(); if (!on() || can() < 1) return null;
    N.have--; N.today++; N.rung++; if (SS.shop) SS.addMoney(SS.shop.income() * 60, SS.W / 2, SS.H * 0.4, 4);
    const p = PRIZES.find(q => q.at === N.rung && !N.won[q.at]); if (p) award(p);
    SS.persist(); SS.refreshUI(); paint(); return { n: N.rung, p };
  }

  // sixteen envelopes
  const GIFTS = [{ gems: 20 }, { goldMin: 30 }, { scroll: 2 }, { star: 1 }, { rapidMin: 20 }, { gems: 30 }, { ticket: 2 }, { boostMin: 60 }, { gems: 20 }, { scroll: 3 }, { goldMin: 60 }, { star: 1 }, { gems: 30 }, { star: 2 }, { gems: 40 }, { gems: 100 }];
  const giftOf = i => GIFTS[N.mix[i]], left = () => 16 - Object.keys(N.open).length, free = () => left() > 0 && SS.newDay(N.env), byAd = () => left() > 0 && !!(SS.Ads && SS.Ads.offer('envelope'));
  function unseal(i, ad) {
    sync(); if (!on() || N.open[i] || !(ad || free())) return null;
    const r = giftOf(i); N.open[i] = 1; if (!ad) N.env = CK.dayStr(); SS.daily.give(r); add(2); SS.persist(); SS.refreshUI(); paint(); return r;
  }

  // ================================================================ pictures
  const V = (window.WORLD._ || {}).v || 0, sheet = new Image(), F = WD.frames; let asked = false;
  const load = () => { if (!asked) { asked = true; sheet.src = `assets/world/newyear.png?f=${V}`; } return SS.scene.ready(sheet); };
  // the snow comes as soon as the calendar says so, before the time is certain: it is only a picture
  function winter() {
    const w = win(); if (!w || R.holiday) return;
    const H = R.holiday = { ready: false, d: WD, sheet, lean: new Map(), lands: WD.lands }; document.documentElement.classList.add('ny');
    if (!asked) { asked = true; sheet.src = `assets/world/newyear.png?f=${V}`; } const go = () => { H.ready = sheet.naturalWidth > 0; SS.dress(); }; if (sheet.complete && sheet.naturalWidth) go(); else sheet.onload = go;
    if (SS.visuals) SS.visuals.soon();
  }
  // an envelope from the sheet as an element
  const paper = i => { const f = F['env' + i]; return SS.el(`<i class="ny-env" style="background-position:calc(-${f[0]}*var(--k)) calc(-${f[1]}*var(--k));width:calc(${f[2]}*var(--k));height:calc(${f[3]}*var(--k))"></i>`); };

  // about thirty pictures a second while it is on the screen; with the movement switched off only when something happens
  function loop(cv, draw) {
    let last = 0; const still = SS.scene.calm(); draw(0); if (still) return;
    const tick = t => { if (!cv.isConnected) return; requestAnimationFrame(tick); if (document.hidden || t - last < 30) return; const dt = Math.min(0.06, (t - last) / 1000); last = t; draw(dt); };
    requestAnimationFrame(tick);
  }

  // fireworks at one art pixel: a rocket climbs, opens, its sparks fall and go out
  const FIRE = [['#fff8dc', '#ffd76a', '#d9822a'], ['#ffe4e0', '#ff6e62', '#a8264a'], ['#e4fff2', '#6fe6ac', '#1f8468'], ['#e2f6ff', '#74ccff', '#2c66c4'], ['#fbe8ff', '#d892ff', '#7a42b6']];
  function fireworks(floor) {
    const up = [], sp = [], S = { glow: 0, col: '#ffd76a' };
    S.burst = (X, Y, k = 1) => {
      const P = FIRE[Math.floor(rnd(5))], Q = Math.random() < 0.4 ? FIRE[Math.floor(rnd(5))] : P, v = rnd(40, 58) * k, kind = Math.random();
      for (const [n, m, C] of [[20 + Math.floor(rnd(10)), 1, P], [14, 0.62, Q], [8, 0.3, FIRE[0]]]) for (let i = 0, a0 = rnd(TAU); i < n; i++) { const a = a0 + i / n * TAU + rnd(-0.04, 0.04), s = v * m * (kind < 0.35 && i % 2 ? 0.8 : rnd(0.94, 1.05)); sp.push({ x: X, y: Y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, T: rnd(1, 1.6) * (kind > 0.8 ? 1.5 : 1), c: C, g: kind > 0.8 ? 26 : 12 }); }
      S.glow = 1; S.col = P[1];
    };
    S.launch = (X, Y, k = 1, wait = 0) => up.push({ x: X + rnd(-9, 9), X, Y, t: -wait, T: rnd(0.55, 0.8), k });
    S.draw = (x, dt) => {
      for (let i = up.length - 1; i >= 0; i--) { const q = up[i]; q.t += dt; if (q.t < 0) continue; const p = Math.min(1, q.t / q.T), e = 1 - (1 - p) * (1 - p), X = Math.round(q.x + (q.X - q.x) * e), Y = Math.round(floor + (q.Y - floor) * e); x.fillStyle = '#ffe9b0'; x.fillRect(X, Y, 1, 2); x.fillStyle = 'rgba(255,170,90,.6)'; x.fillRect(X, Y + 2, 1, 3); if (p >= 1) { up.splice(i, 1); S.burst(q.X, q.Y, q.k); if (S.say) S.say(q); } }
      for (let i = sp.length - 1; i >= 0; i--) {
        const q = sp[i]; q.t += dt; if (q.t > q.T) { sp.splice(i, 1); continue; } const d = Math.exp(-1.7 * dt); q.vx *= d; q.vy = q.vy * d + q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; const p = q.t / q.T; if (p > 0.7 && Math.random() < 0.45) continue;
        for (let j = 3; j >= 0; j--) { x.fillStyle = q.c[Math.min(2, (p < 0.2 ? 0 : p < 0.62 ? 1 : 2) + (j > 1 ? 1 : 0))]; x.fillRect(Math.round(q.x - q.vx * 0.045 * j), Math.round(q.y - q.vy * 0.045 * j), 1, 1); }
      }
      S.glow = Math.max(0, S.glow - dt * 1.6);
    };
    return S;
  }
  const seeded = s => () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, sheetOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
  // the night: a sky in steps with its stars, and before it the white hills and the field (two pictures: the fireworks go up between them)
  function night(w, h, hor) {
    const [sky, x] = sheetOf(w, h), [land, y] = sheetOf(w, h), r = seeded(77), st = [[10, 13, 42], [24, 31, 84], [70, 80, 152]], n = 13;
    for (let i = 0; i < n; i++) { const p = i / (n - 1) * 1.999, a = st[Math.floor(p)], b = st[Math.min(2, Math.floor(p) + 1)], q = p % 1, c = `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * q))})`, y0 = Math.floor(hor * i / n); x.fillStyle = c; x.fillRect(0, y0, w, h - y0); if (i) for (let k = i % 2; k < w; k += 2) x.fillRect(k, y0 - 1, 1, 1); }
    const stars = []; for (let i = 0; i < w * hor / 170; i++) { const s = [Math.floor(r() * w), Math.floor(r() * hor * 0.8), r()]; if (s[2] < 0.3) stars.push(s); else { x.fillStyle = s[2] > 0.85 ? '#dfe8ff' : 'rgba(190,205,250,.55)'; x.fillRect(s[0], s[1], 1, 1); } }
    const hill = (at, amp, ph, body, tops) => { const Y = []; for (let i = 0; i < w; i++) { const a = Math.round(at - (Math.sin(i * 0.041 + ph) + Math.sin(i * 0.097 + ph * 2.3) * 0.45 + 0.6) * amp); Y.push(a); y.fillStyle = body; y.fillRect(i, a, 1, h - a); tops.forEach((c, k) => { y.fillStyle = c; if (k < 2 || (i + a) % 2) y.fillRect(i, a + k, 1, 1); }); } return Y; };
    hill(hor - 5, 8, 0.7, '#2f3c7c', ['#a9bbee', '#8397d8', '#5e72ba']); const B = hill(hor - 1, 5, 3.1, '#222d63', ['#9db1ea', '#7288cc', '#465aa2']);
    for (let i = 5; i < w; i += 9 + Math.floor(r() * 16)) {
      const n = 3 + Math.floor(r() * 2), Y = B[Math.min(w - 1, i)] + 7, H = n * 5 + 1; y.fillStyle = '#1a1c3c'; y.fillRect(i, Y - 2, 1, 3);
      for (let k = 0; k < H - 2; k++) { const s = Math.floor(k / 5), q = k % 5, wd = Math.round(s * 1.3 + q * 0.9); y.fillStyle = q === 4 ? '#131b40' : '#1d2a5c'; y.fillRect(i - wd, Y - H + k, wd * 2 + 1, 1); y.fillStyle = q < 2 ? '#dbe6ff' : '#9fb4ea'; y.fillRect(i - wd, Y - H + k, q < 2 ? Math.max(1, wd + 1) : 1, 1); }
    }
    for (let i = 0; i < 5; i++) { const X = Math.floor((i + r()) * w / 5); y.fillStyle = '#ffd98a'; y.fillRect(X, hor - 1, 1, 1); y.fillRect(X + 3, hor - 2, 1, 1); }
    const T = ['#6f86c4', '#8098d2', '#93abe0', '#a9bfeb', '#c4d5f6'];
    for (let j = hor; j < h; j++) for (let i = 0; i < w; i++) { const d = (j - hor) / (h - hor), v = 1.1 + d * 1.5 + Math.sin(i * 0.11 + j * 0.42) * 0.45 + Math.sin(i * 0.053 - j * 0.29 + 2) * 0.6 + (r() - 0.5) * 0.35; y.fillStyle = T[Math.max(0, Math.min(4, Math.round(v)))]; y.fillRect(i, j, 1, 1); if (r() < 0.006) { y.fillStyle = '#f4f8ff'; y.fillRect(i, j, 1, 1); } }
    return { sky, land, y, stars };
  }
  const glow = (x, X, Y, r, a) => { for (const [k, q] of [[1, 0.5], [0.66, 0.8], [0.36, 1.1]]) { x.fillStyle = `rgba(255,176,92,${a * q})`; x.beginPath(); x.arc(X, Y, r * k, 0, TAU); x.fill(); } };
  const flakes = (w, h, n) => [...Array(n)].map(() => ({ x: rnd(w), y: rnd(h), v: rnd(9, 20), p: rnd(TAU) })), fall = (x, L, w, h, t, dt) => { for (const q of L) { q.y += q.v * dt; q.x += Math.sin(t * 1.1 + q.p) * 7 * dt - 3 * dt; if (q.y > h) { q.y = -1; q.x = rnd(w); } if (q.x < 0) q.x += w; x.fillStyle = q.v > 15 ? '#ffffff' : 'rgba(226,236,255,.75)'; x.fillRect(Math.round(q.x), Math.round(q.y), 1, 1); } };

  // the bell in its house: the captain pulls the log back and lets it swing
  function bellHouse(host) {
    const S = SS.scene, u = S.unit(), w = Math.ceil(host.clientWidth / u), h = Math.ceil(host.clientHeight / u), b = S.board(host, w, h), x = b.x, hx = Math.round(Math.min(w * 0.41, w - 110)), fl = h - (h < 100 ? 9 : 13), hor = fl - 20, P = night(w, h, hor), sky = fireworks(hor + 4), snow = flakes(w, h, Math.round(w * h / 480)), wave = [], dust = [];
    const put = (c, n, X, Y) => S.put(c, sheet, F[n], X, Y), rope = (X0, Y0, X1, Y1, sag = 0) => { const n = Math.max(Math.abs(X1 - X0), Math.abs(Y1 - Y0), 1); for (let i = 0; i <= n; i++) { const k = i / n; x.fillStyle = i % 3 ? '#e2c48a' : '#a87c40'; x.fillRect(Math.round(X0 + (X1 - X0) * k), Math.round(Y0 + (Y1 - Y0) * k + Math.sin(k * Math.PI) * sag), 1, 1); } };
    { const y = P.y; y.fillStyle = 'rgba(58,78,146,.45)'; y.beginPath(); y.ellipse(hx + 4, fl + 2, Math.min(74, w * 0.45), 7, 0, 0, TAU); y.fill(); }
    const build = () => { const y = P.y; for (const [c, a, n] of [['#7c1c30', 0, 5], ['#c8323c', 0, 3], ['#ee6a58', 0, 1], ['#f4f8ff', -2, 2]]) { y.fillStyle = c; y.fillRect(hx + 37, fl - 75 + a, 39, n); } y.fillStyle = '#f0b440'; y.fillRect(hx + 74, fl - 76, 3, 7); put(y, 'house', hx, fl); if (hx - 92 > 6) put(y, 'kado', hx - 92, fl + 5); };
    let t = 0, T = 9, k = 1, hit = null, amp = 0, at = 9, next = rnd(1.5, 3), jolt = 0, joy = 0;
    const land = () => { amp = 3.4; at = 0; jolt = 2; wave.push({ t: 0 }, { t: -0.16 }); for (let i = 0; i < 15; i++) dust.push({ x: hx + rnd(-66, 66), y: fl - 78 + rnd(5), v: 0, t: rnd(0, 0.15) }); const f = hit; hit = null; if (f) f(); };
    const draw = dt => {
      t += dt; at += dt; joy -= dt; const T0 = T; T += dt * k; if (T0 < 0.36 && T >= 0.36 && hit) land();
      x.save(); if (jolt > 0) { x.translate(0, jolt > 1 ? 1 : -1); jolt--; }
      x.drawImage(P.sky, 0, 0); for (const s of P.stars) { x.fillStyle = Math.sin(t * 2 + s[2] * 90) > 0.3 ? '#ffffff' : '#8fa4e2'; x.fillRect(s[0], s[1], 1, 1); }
      if (dt && (next -= dt) < 0) { next = rnd(3.5, 7); sky.launch(rnd(8, w - 8), rnd(8, Math.max(12, hor * 0.42)), 0.8); }
      sky.draw(x, dt); x.drawImage(P.land, 0, 0); if (sky.glow > 0) { x.globalAlpha = sky.glow * 0.16; x.fillStyle = sky.col; x.fillRect(0, hor, w, h - hor); x.globalAlpha = 1; }
      for (const s of [-1, 1]) glow(x, hx + s * 61, fl - 74, 15 + Math.sin(t * 5 + s) * 0.7, 0.12);
      // the bell swings from its ring: the lower a row, the wider it goes
      const f = F.bell, sw = amp * Math.exp(-at * 0.95) * Math.cos(at * 5.4), top = fl - 71 - f[5]; for (let i = 0; i < f[3];) { const o = Math.round(sw * i / f[3]); let n = 1; while (i + n < f[3] && Math.round(sw * (i + n) / f[3]) === o) n++; if (sheet.naturalWidth) x.drawImage(sheet, f[0], f[1] + i, f[2], n, hx - f[4] + o, top + i, f[2], n); i += n; }
      const pull = T < 0.26 ? 13 * Math.sin(T / 0.26 * Math.PI / 2) : T < 0.36 ? 13 - 24 * (T - 0.26) / 0.1 : -11 * Math.exp(-(T - 0.36) * 4) * Math.cos((T - 0.36) * 8), bx = Math.round(hx + 35 + pull), by = fl - 31 - (Math.abs(pull) > 7 ? 1 : 0);
      rope(hx + 48, fl - 71, bx + 13, by - 5); rope(hx + 69, fl - 71, bx + 35, by - 5); put(x, 'beam', bx, by);
      const cx = Math.round(hx + 94 + (T < 0.36 ? pull * 0.7 : 0)), cy = fl + 6, id = SS.heroId(0), jump = joy > 0 && Math.floor(joy * 6) % 2; rope(bx + 45, by + 1, cx - 5, cy - 8, 3); x.fillStyle = 'rgba(50,68,134,.5)'; x.fillRect(cx - 6, cy - 1, 12, 2);
      S.actor(x, `h_${id}_${joy > 0 ? 'd' + (jump ? 'j' : '0') : 'l' + (T < 0.26 ? 1 + Math.floor(T * 16) % 2 : T < 0.5 ? 'a' : '0')}`, cx, cy - (jump ? 3 : 0));
      for (let i = wave.length - 1; i >= 0; i--) { const q = wave[i]; q.t += dt; if (q.t < 0) continue; if (q.t > 0.8) { wave.splice(i, 1); continue; } const r = 27 + q.t * 96, n = Math.round(r * 1.1); x.fillStyle = q.t < 0.35 ? '#fff0b8' : '#c9a862'; for (let j = 0; j < n; j++) { if (q.t > 0.35 && (j + i) % 3 === 0) continue; const a = j / n * TAU; x.fillRect(Math.round(hx + Math.cos(a) * r), Math.round(fl - 42 + Math.sin(a) * r * 0.86), 1, 1); } }
      for (let i = dust.length - 1; i >= 0; i--) { const q = dust[i]; if ((q.t -= dt) > 0) continue; q.v += 150 * dt; q.y += q.v * dt; if (q.y > fl + 3) { dust.splice(i, 1); continue; } x.fillStyle = '#f4f8ff'; x.fillRect(Math.round(q.x), Math.round(q.y), 1, 2); }
      fall(x, snow, w, h, t, dt); x.restore();
    };
    load().then(() => { build(); loop(b.cv, draw); });
    const still = S.calm();
    return {
      strike(fast, f) { if (hit) { const g = hit; hit = null; g(); } hit = f; k = fast ? 1.7 : 1; T = 0; if (still) { land(); T = 9; draw(0); } },
      salvo(n) { joy = 1.8; for (let i = 0; i < n; i++) sky.launch(rnd(10, w - 10), rnd(8, Math.max(14, hor * 0.5)), rnd(0.9, 1.25), i * 0.16); },
    };
  }

  // the voice of the great bell: a struck bronze body, its low partials beat slowly against each other. Made once, then played
  let voice = null, ringing = null;
  function toll(vol = 1) {
    const A = SS._audio, AC = A && A.AC; if (!AC || !A.sfxBus || save.sound === false) return;
    if (!voice) {
      const sr = 24000, n = Math.floor(sr * 4.6), buf = AC.createBuffer(1, n, sr), d = buf.getChannelData(0), f0 = 141;
      for (const [k, a, T, bt] of [[1, 0.5, 1.7, 0.8], [1.98, 0.4, 1.25, 1.5], [2.74, 0.27, 0.8, 0], [3.76, 0.2, 0.5, 2.6], [5.04, 0.13, 0.3, 0], [6.7, 0.08, 0.16, 0], [9.1, 0.05, 0.08, 0]]) {
        const w1 = TAU * f0 * k / sr, w2 = TAU * (f0 * k + bt) / sr, fall1 = Math.exp(-1 / (T * sr)); let e = a * (bt ? 0.5 : 1);
        for (let i = 0; i < n; i++) { d[i] += e * (Math.sin(w1 * i) + (bt ? Math.sin(w2 * i + 1) : 0)); e *= fall1; if (e < 1e-4) break; }
      }
      let lp = 0; for (let i = 0; i < sr * 0.05; i++) { lp += (rnd(-1, 1) - lp) * 0.16; d[i] += lp * 0.9 * Math.exp(-i / (sr * 0.011)); }   // the log's blow
      for (let i = 0; i < 40; i++) d[i] *= i / 40; for (let i = 0; i < 4000; i++) d[n - 1 - i] *= i / 4000; voice = buf;
    }
    const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = voice; s.playbackRate.value = rnd(0.994, 1.006); g.gain.value = 0.17 * vol; s.connect(g); g.connect(A.sfxBus); s.start(); if (SS.duck) SS.duck(0.45, 1.1);
    if (ringing) ringing.gain.setTargetAtTime(0.0001, AC.currentTime + 0.03, 0.22); ringing = g;   // the blow before fades: held down, the strokes do not pile up
  }

  // ================================================================ the page
  const D_H = ms => { const h = Math.floor(ms / 3.6e6); return h >= 24 ? `${Math.floor(h / 24)}g ${h % 24}sa` : `${h}sa ${Math.floor(ms % 3.6e6 / 6e4)}dk`; };
  // what the old year leaves behind, one for every stroke
  const WORRY = ['Soğuyan çay', 'Biten şarj', 'Pazartesi sabahı', 'Tek kalan çorap', 'Erken çalan alarm', 'Unutulan şifre', 'Son anda kaçan boss', 'Kaçırılan otobüs', 'Yarım kalan uyku', 'Eriyen dondurma', 'Sonu söylenen film', 'Dolu maden deposu', 'Kaybolan anahtar', 'Bitmeyen toplantı', 'Islak çorap', 'Kaçan hazine rakunu', 'Kopan kulaklık', 'Bozuk şemsiye'];
  let tab = 'b', was = '', prize = null, env = -1, live = null, holdT = 0;
  function open(t) {
    if (!on()) { SS.sfx('no'); SS.toast('Yılbaşı etkinliği 26 Aralık\'ta başlar'); return; }
    sync(); stock(); if (t) { tab = t; prize = null; env = -1; } live = null;
    SS.openPanel('Yılbaşı', 'red', body => {
      const tabs = SS.el(`<div class="dex-tabs"><button class="btn ${tab === 'b' ? 'red' : 'grey'}">Çan${tab !== 'b' && can() ? '<i>!</i>' : ''}</button><button class="btn ${tab === 'e' ? 'red' : 'grey'}">Zarflar${tab !== 'e' && free() ? '<i>!</i>' : ''}</button></div>`);
      [...tabs.children].forEach((b, i) => { b.onclick = () => { const k = i ? 'e' : 'b'; if (k === tab) return; SS.sfx('tick', 0); open(k); }; }); body.appendChild(tabs);
      (tab === 'b' ? bellPage : envPage)(body);
    });
    if (was !== tab) $('pBody').scrollTop = 0; was = tab;
  }

  // what a prize or an envelope holds, as lines with their pictures
  const lines = r => SS.daily.parts(r).map(p => `<span><img src="assets/ui/${p[1]}.png" alt="">${p[0]}</span>`).join('');
  const check = '<em class="cab-on"><img src="assets/ui/kit/i_check.png" alt=""></em>', next = () => PRIZES.find(p => !N.won[p.at]) || PRIZES[4];

  function bellPage(body) {
    const top = SS.el(`<div class="cab cab-win"><i class="cab-h bare"></i><div class="ny-scene"><div class="ny-n"><b></b><span>/ ${STROKES}</span></div><p class="ny-say"></p><div class="ny-got"></div></div><i class="cab-b"></i></div>`), num = top.querySelector('.ny-n b'), say = top.querySelector('.ny-say'), got = top.querySelector('.ny-got');
    const btn = SS.el(`<button class="btn wide ny-ring"><span></span><em><img src="${BELL}" alt=""><i></i></em></button>`), day = SS.el('<p class="ny-day"></p>'), root = SS.el('<div class="ny-prizes"></div>');
    body.append(top, btn, day, root, SS.el(`<p class="big-note">Boss ve kule zaferi 1, kardan ninja 2, hediye zarfı 2 vuruş kazandırır. Çan günde en çok ${A_DAY} kez çalınır, kalan vuruşlar seni bekler.</p>`));
    let S = null, shown = N.rung, stage = null; SS.scene.when(top.querySelector('.ny-scene'), () => { S = bellHouse(top.querySelector('.ny-scene')); });
    const count = () => { num.textContent = shown; num.classList.toggle('sm', shown > 99); };
    const state = () => {
      const c = can(), done = N.rung >= STROKES, txt = done ? 'KEYFİNE ÇAL' : N.have < 1 ? 'VURUŞUN YOK' : today() < 1 ? 'YARIN DEVAM' : 'ÇANI ÇAL';
      btn.classList.toggle('red', c > 0 || done); btn.classList.toggle('grey', c < 1 && !done); btn.classList.toggle('off', c < 1 && !done); btn.firstChild.textContent = txt; btn.lastChild.lastChild.textContent = N.have; btn.lastChild.hidden = done || N.have < 1;
      day.textContent = done ? `108 dert geride kaldı · bitişe ${D_H(win().left)}` : N.have < 1 && today() ? 'Boss yen ya da kardan ninjayı yakala: vuruş kazan' : `Bugün ${N.today} / ${A_DAY} · bitişe ${D_H(win().left)}`;
    };
    const view = p => {
      const k = special(p), won = N.won[p.at], togo = p.at - shown, v = SS.el(`<div class="cab-stage l-${p.light}"><div class="cab-big">${p.skin && k ? '' : `<img src="assets/ui/${k || !p.skin ? p.img : 'gem_big'}.png" alt="">`}</div><div class="cab-info"><b>${k === 'skin' ? COST.name : k === 'fx' ? 'Havai Fişek' : `${p.at}. vuruş`}</b>${k === 'skin' ? '<div class="cab-gives"><span><img src="assets/ui/ic_power.png" alt="">+%5 hasar</span><span><img src="assets/ui/ic_money.png" alt="">+%8 altın</span></div><p>Koyun Yılı\'na özel</p>' : k === 'fx' ? `<p>${SS.fxskins.SK.hanabi.desc}</p>` : `<div class="cab-gives">${lines(p.r)}</div>`}<p>${won ? 'Bu ödülü aldın' : `${togo} vuruş kaldı`}</p></div></div>`);
      if (p.skin && k) v.querySelector('.cab-big').appendChild(SS.sprites.alive('Koyun', 'dress', 5, 'cheer'));
      if (won && k) { const b = SS.el(`<button class="btn green">${k === 'skin' ? 'Kostümler' : 'Efektler'}</button>`); b.onclick = () => { SS.sfx('click'); SS.skins.open(k === 'skin' ? 'c' : 'f'); }; v.querySelector('.cab-info').appendChild(b); }
      return v;
    };
    const tag = p => N.won[p.at] ? check : `${p.at}`;
    const shelf = () => {
      root.innerHTML = ''; const cur = prize ? PRIZES.find(p => p.at === prize) : next(); stage = view(cur); root.appendChild(stage);
      SS.cabinet.rows(root, PRIZES.map(p => ({ id: p.at, name: `${p.at}. vuruş`, img: p.skin && special(p) ? '' : p.skin ? 'gem_big' : p.img, put: p.skin && special(p) ? b => b.appendChild(SS.sprites.alive('Koyun', 'wall', 3)) : null, light: p.light, cls: N.won[p.at] ? 'far' : '', tag: tag(p) })), id => { prize = +id; SS.sfx('tick', 0); const v = view(PRIZES.find(p => p.at === prize)); stage.replaceWith(v); stage = v; SS.cabinet.mark(root, id); }, (root.clientWidth || innerWidth - 10) / SS.scene.unit() >= 176 ? [5] : [3, 2]);
      SS.cabinet.mark(root, cur.at);
    };
    // a prize was reached: it shows itself in the light over the scene, fireworks go up behind the roof
    const cheer = p => {
      const k = special(p); got.innerHTML = ''; got.append(SS.el(`<b>${p.at}. VURUŞ</b>`)); const box = SS.el(`<div class="ny-pic l-${p.light}"></div>`); if (k === 'skin') box.appendChild(SS.sprites.alive('Koyun', 'dress', 4, 'cheer')); else box.appendChild(SS.el(`<img src="assets/ui/${k === 'fx' ? p.img : p.skin ? 'gem_big' : p.img}.png" alt="">`)); got.append(box, SS.el(`<span>${k === 'skin' ? `Yeni kostüm: ${COST.name}` : k === 'fx' ? 'Yeni efekt: Havai Fişek' : SS.daily.parts(p.r).map(q => q[0]).join(' · ')}</span>`));
      got.classList.remove('in'); void got.offsetWidth; got.classList.add('in'); clearTimeout(got._t); got._t = setTimeout(() => got.classList.remove('in'), p.at === STROKES ? 5200 : 3200); if (S) S.salvo(p.at === STROKES ? 14 : 5); SS.sfx(p.at === STROKES ? 'win' : 'bonus', 0); prize = null; setTimeout(() => { if (root.isConnected) shelf(); }, 500);
    };
    let last = 0;
    const strike = fast => {
      const now = performance.now(); if (now - last < (fast ? 330 : 420)) return false;
      if (N.rung >= STROKES) { last = now; const f = () => { toll(); if (S) S.salvo(1); }; if (S) S.strike(fast, f); else f(); return true; }
      const q = ring(); if (!q) { SS.sfx('no'); state(); return false; } last = now; state(); btn.classList.remove('hit'); void btn.offsetWidth; btn.classList.add('hit');
      const land = () => { shown = q.n; count(); num.parentNode.classList.remove('pop'); void num.offsetWidth; num.parentNode.classList.add('pop'); toll(); if (SS.vibrate) SS.vibrate(18); say.innerHTML = `<span>Giden dert</span><b>${WORRY[(q.n * 7) % WORRY.length]}</b>`; say.classList.remove('in'); void say.offsetWidth; say.classList.add('in'); if (q.p) cheer(q.p); else if (stage && !prize) { const e = stage.querySelector('.cab-info>p:last-of-type'), p = next(); if (e && !N.won[p.at]) e.textContent = `${p.at - shown} vuruş kaldı`; } };
      if (S) S.strike(fast, land); else land(); return true;
    };
    // a tap rings once (when the finger leaves: a scroll that begins on the button rings nothing), holding it goes on ringing
    const stop = () => { clearTimeout(holdT); holdT = 0; };
    let held = false;
    btn.onpointerdown = e => { if (e.button) return; stop(); held = false; SS.audioInit(); const again = () => { if (!btn.isConnected || (can() < 1 && N.rung < STROKES)) return stop(); held = true; strike(true); holdT = setTimeout(again, 380); }; holdT = setTimeout(again, 400); };
    btn.onpointerup = btn.onpointercancel = btn.onpointerleave = stop; btn.oncontextmenu = e => e.preventDefault(); btn.onclick = () => { if (held) held = false; else strike(false); };
    count(); state(); shelf(); live = { el: btn, state };
  }

  // the envelopes: the chosen one large, sixteen on four shelves; an opened one leaves what was in it
  function envPage(body) {
    if (env < 0) { const f = [...Array(16).keys()].filter(i => !N.open[i]); env = f.length ? f[Math.floor(rnd(f.length))] : 0; }
    const root = SS.el('<div class="ny-envs"></div>'); body.appendChild(root); const pic = i => { const p = SS.daily.parts(giftOf(i))[0][1]; return p === 'gem' ? 'gem_big' : p; }, light = i => ['red', 'blue', 'green', 'amber'][(Math.floor(i / 4) + i % 4) % 4];
    let stage = null, busy = false;
    const view = i => {
      const was = N.open[i], v = SS.el(`<div class="cab-stage l-${light(i)} ${was ? 'was' : ''}"><div class="cab-big"></div><div class="cab-info"><b>${i + 1}. zarf</b>${was ? `<div class="cab-gives">${lines(giftOf(i))}</div><p>Bu zarfı açtın</p>` : `<p>${free() ? 'Bugünkü zarfını seç: hangisini istersen.' : byAd() ? 'Bugünkünü açtın. Bir tane daha ister misin?' : 'Yarın yeni bir zarf seni bekliyor.'}</p>`}</div></div>`), big = v.querySelector('.cab-big'), info = v.querySelector('.cab-info');
      big.appendChild(was ? SS.el(`<img src="assets/ui/${pic(i)}.png" alt="">`) : paper(i));
      if (!was) {
        const f = free(), a = !f && byAd(), b = SS.el(`<button class="btn ${f ? 'green' : a ? 'yellow' : 'grey off'}">${a ? `<img src="assets/ui/play.png" alt="">${SS.Ads.noads() ? 'AÇ' : 'İZLE · AÇ'}` : f ? 'ZARFI AÇ' : 'YARIN'}</button>`);
        b.onclick = async () => {
          if (busy) return; if (!f && !a) { SS.sfx('no'); return; } busy = true; if (a && !(await SS.Ads.show('envelope'))) { busy = false; return; }
          const r = unseal(i, a); if (!r) { busy = false; open(); return; }
          // the seal gives way: it shakes, opens, and what was inside comes up into the light
          b.disabled = true; big.classList.add('shake'); SS.sfx('tick', 0); setTimeout(() => SS.sfx('tick', 0, undefined, 4), 160); setTimeout(() => { SS.sfx('gold', 0); SS.sfx('bonus', 0); if (SS.vibrate) SS.vibrate(20); busy = false; if (!root.isConnected) return; draw(i); stage.classList.add('fresh'); }, 460);
        }; info.appendChild(b);
      }
      return v;
    };
    const draw = i => {
      env = i; root.innerHTML = ''; stage = view(i); root.appendChild(stage);
      SS.cabinet.rows(root, [...Array(16).keys()].map(k => ({ id: k, name: `${k + 1}. zarf`, img: N.open[k] ? pic(k) : '', put: N.open[k] ? null : b => b.appendChild(paper(k)), light: N.open[k] ? 'dim' : light(k), cls: N.open[k] ? 'got' : 'env', tag: N.open[k] ? check : `${k + 1}` })), id => { if (busy) return; env = +id; SS.sfx('tick', 0); const v = view(env); stage.replaceWith(v); stage = v; SS.cabinet.mark(root, id); const pb = $('pBody'); if (stage.offsetTop < pb.scrollTop) pb.scrollTo({ top: Math.max(0, stage.offsetTop - 6), behavior: 'smooth' }); }, [4, 4, 4, 4]); SS.cabinet.mark(root, i);
    };
    load(); draw(env); body.appendChild(SS.el('<p class="big-note">Her gün bir zarf senin. Kaçırdıklarını günde iki reklam izleyerek açabilirsin. Her zarftan 2 çan vuruşu da çıkar.</p>'));
    live = { el: root, state: () => {} };
  }
  // strokes that come in while the page is open count at once
  function refresh() { if (!live) return; if (!live.el.isConnected || $('panel').classList.contains('hidden')) { live = null; return; } live.state(); }

  // ================================================================ the first of January
  function newYear() {
    const w = win(); if (!on() || !w.jan || N.year) return false;
    N.year = 1; save.gems += 50; SS.persist(); SS.refreshUI();
    const ov = SS.el(`<div class="ny-ov"><div class="ny-sky"></div><div class="ny-top"><small>MUTLU YILLAR</small><b>${w.year}</b></div><div class="ny-gift"><span class="${SS.t && SS.t('+50 elmas').length > 13 ? 'sm' : ''}"><img src="assets/ui/gem_big.png" alt="">+50 elmas</span><p>Takımın yeni yılda da yanında, kaptan.</p><button class="btn green wide">TEŞEKKÜRLER</button></div></div>`), was = R.paused; R.paused = true;
    $('ui').appendChild(ov); const shut = () => { ov.classList.add('out'); setTimeout(() => ov.remove(), 240); R.paused = was; if (SS.flow) SS.flow.mark(); }; ov.querySelector('.btn').onclick = () => { SS.sfx('gem', 0); shut(); };
    toll(); SS.sfx('win', 0); load().then(() => squadNight(ov.querySelector('.ny-sky'))); return true;
  }
  // the squad from behind on the white hill, the sky before them full of fireworks
  function squadNight(host) {
    const S = SS.scene, u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--b')) || 3, w = Math.ceil(host.clientWidth / u), h = Math.ceil(host.clientHeight / u), cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = w; cv.height = h; cv.className = 'scn'; cv.style.width = w * u + 'px'; cv.style.height = h * u + 'px'; host.appendChild(cv); x.imageSmoothingEnabled = false;
    const low = host.parentNode.querySelector('.ny-gift').offsetTop / u, hor = Math.round(Math.min(h * 0.62, low - 30)), P = night(w, h, hor), sky = fireworks(hor + 2), snow = flakes(w, h, Math.round(w * h / 620)), still = S.calm(), team = R.heroes.map(q => q.id).slice(0, 5), gap = Math.min(24, (w - 20) / Math.max(1, team.length)), y = hor + 21; let t = 0, next = 0.2;
    const kd = Math.min(w / 2 - 12, gap * team.length / 2 + 14); for (const s of [-1, 1]) S.put(P.y, sheet, F.kado, w / 2 + s * kd, y + 2, s > 0);
    if (still) for (const [a, c, k] of [[0.24, 0.3, 1.3], [0.78, 0.36, 1.1], [0.55, 0.62, 0.9]]) sky.burst(w * a, hor * c, k);
    loop(cv, dt => {
      if (still) dt = 0.3; t += dt; x.drawImage(P.sky, 0, 0); for (const s of P.stars) { x.fillStyle = Math.sin(t * 2 + s[2] * 90) > 0.3 ? '#ffffff' : '#8fa4e2'; x.fillRect(s[0], s[1], 1, 1); }
      if (dt && (next -= dt) < 0) { next = rnd(0.15, 0.42); sky.launch(rnd(8, w - 8), rnd(h * 0.06, hor * 0.68), rnd(1, 1.6) * (Math.random() < 0.14 ? 1.5 : 1)); }
      sky.draw(x, dt); x.drawImage(P.land, 0, 0); if (sky.glow > 0) { x.globalAlpha = sky.glow * 0.2; x.fillStyle = sky.col; x.fillRect(0, hor - 6, w, h - hor + 6); x.globalAlpha = 1; }
      team.forEach((id, i) => { const X = Math.round(w / 2 + (i - (team.length - 1) / 2) * gap), j = Math.sin(t * 6 + i * 1.7) > 0.93; x.fillStyle = 'rgba(50,68,134,.5)'; x.fillRect(X - 6, y + (i % 2) * 3 - 1, 12, 2); S.actor(x, `h_${id}_u${j ? 'j' : '0'}`, X, y + (i % 2) * 3 - (j ? 3 : 0)); });
      fall(x, snow, w, h, t, dt);
    });
  }

  // ================================================================ its button, its beginning
  const btn = SS.addSideButton({ side: 'left', label: 'Yılbaşı', icon: 'assets/ui/ic_newyear.png', id: 'nyBtn', onClick: () => open() }); btn.classList.add('hidden');
  function paint() {
    const a = on(); btn.classList.toggle('hidden', !a); if (!a) return; sync(); btn.classList.toggle('notify', free() || can() >= 3); refresh();
  }
  function begin() {
    winter(); paint(); if (!on()) return; stock();
    if (!N.hello && SS.flow) SS.flow.request('newyear', () => { if (!on() || N.hello) return false; N.hello = 1; SS.persist(); SS.banner('YILBAŞI!', 'Büyük çanı 108 kez çal, 16 hediye zarfını aç'); }, 5);
    if (win().jan && !N.year && SS.flow) SS.flow.request('year', newYear, 2, false);
  }
  winter(); Promise.all([CK.ready, SS.allLoaded]).then(begin); setInterval(begin, 5000);   // every file first: unlock.js, which knows what a new player has open, comes after this one
  SS.ny = { on, win, open, ring, unseal, add, can, free, newYear, begin, toll, PRIZES, GIFTS, WORRY, COST, get state() { return N; } };
})();

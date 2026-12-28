/* Shuriken Squad — painted scenes inside the menus (pictures: tools/build_world.py, tools/build_village.py).
   - SS.scene.region(host, o): the player's own region behind a stage (Takım, Kostüm, Ninja Yolu, coming back), at dusk
   - SS.scene.town(box, places): the village square; its buildings are the buttons
   - SS.scene.road(box, from, to): the journey as a painted road through the regions
   - SS.scene.tower / arena / mine: the heads of those pages
   Everything is painted at one canvas pixel per art pixel and shown --u wide, like the frames of the interface. */
'use strict';
(() => {
  const SS = window.SS, WD = window.WORLD; if (!SS || !WD || !WD.village) return;
  const V = WD.village, F = V.frames, root = document.documentElement, save = SS.save;
  const unit = () => parseFloat(getComputedStyle(root).getPropertyValue('--u')) || 2;
  const pics = {}; const pic = n => pics[n] || (pics[n] = Object.assign(new Image(), { src: `assets/world/${n}.png?f=${WD._.v || 0}` }));
  const ready = im => im.complete && im.naturalWidth ? Promise.resolve(im) : new Promise(r => { im.addEventListener('load', () => r(im), { once: true }); im.addEventListener('error', () => r(im), { once: true }); });
  const calm = () => save.eco || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const bio = s => SS.BIOMES.indexOf(SS.biomeAt(s));
  function board(host, w, h, cls = 'scn') {   // a canvas of w x h art pixels
    const u = unit(), cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.className = cls; cv.style.width = w * u + 'px'; cv.style.height = h * u + 'px'; cv.setAttribute('aria-hidden', 'true');
    host.insertBefore(cv, host.firstChild); const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; return { cv, x, u, w, h };
  }
  const put = (x, im, f, ax, ay, flip) => { if (!f || !im.naturalWidth) return; x.save(); x.translate(Math.round(ax), Math.round(ay - f[5])); if (flip) x.scale(-1, 1); x.drawImage(im, f[0], f[1], f[2], f[3], -f[4], 0, f[2], f[3]); x.restore(); };
  const actor = (x, name, ax, ay, k = 1) => { const f = SS.AF[name]; if (f) x.drawImage(SS.atlasImg, f[0], f[1], f[2], f[3], Math.round(ax - f[2] * k / 2), Math.round(ay - f[3] * k), f[2] * k, f[3] * k); };
  const seeded = s => () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const fade = (x, w, h, a, b, c = '16,17,28') => { const n = 12; for (let i = 0; i < n; i++) { const y0 = Math.floor(h * i / n), y1 = Math.floor(h * (i + 1) / n); x.fillStyle = `rgba(${c},${a + (b - a) * i / (n - 1)})`; x.fillRect(0, y0, w, y1 - y0); } };
  // a page is put together before it is on the screen and has a width: the painting waits for that
  const when = (host, fn) => { let n = 0; const go = () => { if (host.clientWidth > 20) fn(); else if (n++ < 40) requestAnimationFrame(go); }; go(); };
  // a long list: its pictures are painted as they come near the screen
  const near = (e, fn) => { if (!window.IntersectionObserver) return fn(); const io = new IntersectionObserver(l => { if (l.some(q => q.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: '300px' }); io.observe(e); };
  // a picture cut from the village sheet as an element
  const cut = (n, cls = '') => { const f = F[n]; return SS.el(`<i class="w-spr ${cls}" style="width:calc(${f[2]}*var(--u));height:calc(${f[3]}*var(--u));background-position:calc(-${f[0]}*var(--u)) calc(-${f[1]}*var(--u))"></i>`); };

  // ---------------- a region behind a stage
  function region(host, o = {}) {
    if (host.dataset.scn || (host.matches('.tm-stage') && host.parentElement.closest('.rb-hero'))) return; host.dataset.scn = '1';
    let was = ''; const again = () => { const k = host.clientWidth + 'x' + host.clientHeight; if (k === was || host.clientWidth < 20) return; was = k; host.querySelectorAll(':scope>.scn').forEach(e => e.remove()); paintRegion(host, o); };
    if (window.ResizeObserver) new ResizeObserver(again).observe(host); when(host, again);
  }
  function paintRegion(host, o) {
    const u = unit(), w = Math.ceil(host.clientWidth / u), h = Math.ceil(host.clientHeight / u); if (w < 20 || h < 20) return;
    const bi = o.bi === undefined ? bio(save.stage) : o.bi, W0 = SS.worldOf(bi), b = board(host, w, h); host.classList.add('has-scn');
    const paint = () => {
      const x = b.x, D = W0.d, r = seeded(bi * 97 + w); if (!D) return; SS.paintGround(x, bi, 0, 0, w, h, 1, w / 2 + (o.road || 0));
      for (const side of [0, 1]) [[0.46, 6], [0.82, 0], [1.24, 8]].forEach(([k, d], i) => put(x, W0.sheet, D.frames[D.edge[(i + side * 2 + 1) % D.edge.length]], side ? w - 4 + d - r() * 8 : 4 - d + r() * 8, h * k + r() * 6, side));
      if (o.rare !== false) put(x, W0.sheet, D.frames[D.rare[0]], w * 0.5 + (o.rareX || 58), h * 0.62);
      if (o.tint) { x.fillStyle = o.tint; x.fillRect(0, 0, w, h); }
      fade(x, w, h, o.top === undefined ? 0.62 : o.top, o.low === undefined ? 0.16 : o.low); const L = pics.lamp || (pics.lamp = Object.assign(new Image(), { src: 'assets/ui/kit/lamp.png' })); if (L.naturalWidth) x.drawImage(L, Math.round(w / 2 - 92 + (o.road || 0)), Math.round(h - 74));
    };
    paint(); if (!W0.ready) W0.done.then(paint); return b;
  }

  // a land that fills a whole picture of w x h art pixels: the road in its middle, what grows there along both edges
  function land(x, bi, w, h) {
    const W0 = SS.worldOf(bi), D = W0.d, r = seeded(bi * 97 + 5), list = []; SS.paintGround(x, bi, 0, 0, w, h, 1, w / 2); if (!D) return;
    for (const side of [0, 1]) { let i = side * 2; for (let y = 26 + side * 12; y < h + 40; y += 24 + r() * 10, i++) { const d = r() * 16; list.push([W0.sheet, D.frames[D.edge[i % D.edge.length]], side ? w + 4 - d : d - 4, y, side]); } }
    list.sort((a, b) => a[3] - b[3]).forEach(a => put(x, ...a));
  }

  // ---------------- the village
  const PLOT = { tower: [0, 0, 'tower'], ach: [1, 0, 'ach'], dex: [2, 0, 'dex'], missions: [0, 1, 'quests'], surv: [1, 1, 'arena'], mine: [2, 1, 'mine'], piggy: [0, 2, 'piggy'], rank: [1, 2, 'rank'], map: [2, 2, 'map'] };
  const town = (box, tiles) => when(box, () => layTown(box, tiles));
  function layTown(box, tiles) {   // tiles: [key, button]
    const u = unit(), w = box.clientWidth / u, cw = Math.min(V.col, Math.floor(w / 3)); box.style.height = V.h * u + 'px';
    box.style.backgroundImage = (SS.R.holiday ? ['village_fall', 'village_ground'] : ['village_ground']).map(n => `url(assets/world/${n}.png?f=${WD._.v || 0})`).join(); box.style.backgroundSize = `${V.w * u}px auto`;   // the New Year's snow lies on it
    tiles.sort((a, b) => PLOT[a[0]][1] - PLOT[b[0]][1]).forEach(([k, t], i) => {
      const [c, r, n] = PLOT[k], f = F[n], up = 48, s = cut(n); t.style.cssText = `left:calc(50% + ${((c - 1) * cw - cw / 2) * u}px);top:${(V.top + r * V.row - up) * u}px;width:${cw * u}px;height:${(up + 13) * u}px;--i:${i}`;
      s.style.left = `calc(50% - ${f[4] * u}px)`; s.style.top = (up - f[5]) * u + 'px'; t.insertBefore(s, t.firstChild); t.style.setProperty('--roof', Math.max(-30, up - f[5]) * u + 'px'); box.appendChild(t);
    });
    if (SS.sprites && SS.heroId) { const me = SS.sprites.alive(SS.heroId(0), 'path', 2, 'walk'); me.className = 'v-me'; me.style.top = 22 * u + 'px'; box.appendChild(me); }
  }

  // ---------------- the road through the regions
  const ROW = 46;
  const road = (box, from, to, nodes) => when(box, () => layRoad(box, from, to, nodes));
  function layRoad(box, from, to, nodes) {   // nodes: [stage, element] from the highest stage down
    const u = unit(), w = Math.ceil(box.clientWidth / u), n = to - from + 1, h = n * ROW + 22, yOf = s => (to - s) * ROW + 30, xOf = s => Math.round(w / 2 + (s % 2 ? -1 : 1) * 14), b = board(box, w, h);
    box.style.height = h * u + 'px';
    for (const [s, el] of nodes) { el.style.left = xOf(s) * u + 'px'; el.style.top = yOf(s) * u + 'px'; el.classList.add(s % 2 ? 'rt' : 'lt'); box.appendChild(el); }
    const runs = []; for (let s = to; s >= from; s--) { const bi = bio(s), l = runs[runs.length - 1]; if (l && l.bi === bi) l.lo = s; else runs.push({ bi, hi: s, lo: s }); }
    const best = save.best || 1;
    const paint = () => {
      const x = b.x, r = seeded(from * 31 + 7); runs.forEach((q, i) => { q.y0 = i ? yOf(q.hi) - ROW / 2 - 4 : 0; q.y1 = i < runs.length - 1 ? yOf(q.lo) + ROW / 2 - 4 : h; });
      runs.forEach((q, i) => {
        SS.paintGround(x, q.bi, 0, q.y0, w, q.y1 - q.y0, 1, w / 2);
        if (i) { x.save(); x.beginPath(); let e = 6; for (let c = 0; c < w; c += 3) { e = Math.max(2, Math.min(13, e + (r() - 0.5) * 6)); x.rect(c, q.y0 - e, 3, e + 1); } x.clip(); SS.paintGround(x, q.bi, 0, q.y0 - 14, w, 16, 1, w / 2); x.restore(); }
      });
      const list = []; for (const q of runs) { const W0 = SS.worldOf(q.bi), D = W0.d; if (!D) continue; let k = q.bi; for (let y = q.y0 + 46; y < q.y1 + 8; y += 30 + r() * 10) for (const side of [0, 1]) { const rare = r() < 0.16; list.push([W0.sheet, D.frames[rare ? D.rare[k++ % D.rare.length] : D.edge[k++ % D.edge.length]], side ? w + 6 - (rare ? 26 : r() * 10) : -6 + (rare ? 26 : r() * 10), y + r() * 12, side]); } }
      list.sort((a, c) => a[3] - c[3]).forEach(a => put(x, ...a));
      // the way still ahead lies in the dark, the way behind is marked along the road
      const line = yOf(Math.max(save.stage, best)) - 26; if (line > 0) { const st = 9; for (let i = 0; i < st; i++) { x.fillStyle = 'rgba(16,17,28,.075)'; x.fillRect(0, 0, w, Math.max(0, line - i * 9)); } } x.fillStyle = 'rgba(16,17,28,.16)'; x.fillRect(0, 0, w, h);
      for (let s = from; s < to; s++) { const x0 = xOf(s), y0 = yOf(s), x1 = xOf(s + 1), y1 = yOf(s + 1), L = Math.hypot(x1 - x0, y1 - y0); for (let t = 17; t < L - 17; t += 5) for (let i = 0; i < 3; i++) { const p = (t + i) / L, X = Math.round(x0 + (x1 - x0) * p), Y = Math.round(y0 + (y1 - y0) * p); x.fillStyle = '#10111c'; x.fillRect(X, Y + 1, 2, 1); x.fillStyle = s < save.stage ? '#f2702c' : 'rgba(247,240,221,.75)'; x.fillRect(X, Y, 2, 1); } }
    };
    paint(); Promise.all(runs.map(q => SS.worldOf(q.bi).done)).then(() => { if (box.isConnected) paint(); });
    // the captain in the middle; once more a frame later: a page opened over another one is put back to its top after it is built
    const pb = document.getElementById('pBody'), here = () => { if (box.isConnected) pb.scrollTop = box.offsetTop + yOf(save.stage) * u - pb.clientHeight * 0.55; }; here(); requestAnimationFrame(here);
    for (const q of runs) { const g = SS.BIOMES[q.bi], sg = SS.el(`<div class="jm-sign g-${g.ground}">${g.name}</div>`); sg.style.top = (Math.min(h - 4, yOf(q.lo) + ROW / 2 - 6)) * u + 'px'; box.appendChild(sg); }
  }

  // ---------------- heads of pages that move: about nine pictures a second while they are on screen
  function live(b, draw) { let n = 0; draw(n); if (calm()) return; const t = setInterval(() => { if (!b.cv.isConnected) { clearInterval(t); return; } if (!document.hidden) draw(++n); }, 110); }

  // the sky behind the tower (features/tower.js): the higher the floor, the deeper the night
  const tower = (host, floor) => when(host, () => drawTower(host, floor)), arena = host => when(host, () => drawArena(host)), mine = (host, st) => when(host, () => drawMine(host, st));
  function drawTower(host, floor) {
    const w = Math.ceil(host.clientWidth / unit()), h = Math.ceil(host.clientHeight / unit()), b = board(host, w, h), x = b.x, k = Math.min(1, floor / 40), mix = (p, q) => p.map((v, i) => Math.round(v + (q[i] - v) * k)), top = mix([52, 44, 92], [8, 12, 26]), low = mix([214, 116, 104], [38, 48, 92]), r = seeded(floor * 13 + 5);
    const stars = [...Array(46)].map(() => [r() * w, r() * h * 0.75, r()]), cl = [...Array(7)].map((_, i) => [r() * w, 18 + i * h / 7, 18 + r() * 26]), hills = [[0.7, 26, '26,24,54'], [0.84, 17, '18,18,40']].map(([y, a, c]) => ({ y: h * y, c, p: [...Array(w)].map((_, i) => Math.abs(Math.sin(i * 0.031 + y * 9)) * a + Math.abs(Math.sin(i * 0.083 + y * 4)) * a * 0.35) })), mx = Math.round(w * 0.9), my = 34;
    live(b, n => {
      const st = 16; for (let i = 0; i < st; i++) { const t = i / (st - 1); x.fillStyle = `rgb(${top.map((v, j) => Math.round(v + (low[j] - v) * t))})`; x.fillRect(0, Math.floor(h * i / st), w, Math.ceil(h / st) + 1); }
      for (const [a, c, p] of stars) if (p < 0.35 + k * 0.6) { x.fillStyle = (n + Math.floor(p * 40)) % 23 < 2 ? '#ffffff' : 'rgba(255,246,220,.6)'; x.fillRect(Math.floor(a), Math.floor(c), 1, 1); }
      for (let Y = -8; Y <= 8; Y++) for (let X = -8; X <= 8; X++) if (X * X + Y * Y < 68 && (X + 4) * (X + 4) + (Y + 2) * (Y + 2) > 46) { x.fillStyle = '#f7ecc8'; x.fillRect(mx + X, my + Y, 1, 1); }
      for (const q of hills) { x.fillStyle = `rgba(${q.c},.62)`; for (let i = 0; i < w; i++) { const y = Math.round(q.y - q.p[i]); x.fillRect(i, y, 1, h - y); } }
      for (const c of cl) { const cx = Math.round((c[0] + n * 0.25) % (w + 60) - 30); x.fillStyle = 'rgba(210,214,240,.15)'; x.fillRect(cx, Math.round(c[1]), Math.round(c[2]), 3); x.fillRect(cx + 5, Math.round(c[1]) - 2, Math.round(c[2] * 0.6), 2); }
    });
  }

  // the arena: the captain in the ring, the horde closing in from every side
  function drawArena(host) {
    const w = Math.ceil(host.clientWidth / unit()), h = Math.ceil(host.clientHeight / unit()), b = board(host, w, h), sh = pic('village'), wh = SS.R.holiday && pic('village_snow'), x = b.x, bi = bio(save.stage), W0 = SS.worldOf(bi), pool = SS.BIOMES[bi].pool, r = seeded(9), cx = Math.round(w / 2), cy = h - (h < 80 ? 29 : 33);
    const M = [...Array(11)].map((_, i) => ({ a: i / 11 * 6.283 + r() * 0.4, d: 0.3 + r() * 0.7, v: 0.006 + r() * 0.006, k: pool[Math.floor(r() * pool.length)], hit: 0 })); let shot = null;
    Promise.all([ready(sh), W0.done]).then(() => live(b, n => {
      SS.paintGround(x, bi, 0, 0, w, h, 1); fade(x, w, h, 0.5, 0.2); put(x, sh, F.arena, cx, cy + 14); if (wh) put(x, wh, F.arena, cx, cy + 14); const act = [{ y: cy, f: () => { actor(x, `h_${SS.heroId(0)}_${shot ? shot.dir + 'a' : 'd0'}`, cx, cy + 4); } }];
      for (const m of M) { m.d -= m.v; if (m.d < 0.24) { m.d = 1.05; m.a = r() * 6.283; } if (m.hit) m.hit--; const X = cx + Math.cos(m.a) * m.d * w * 0.52, Y = cy + Math.sin(m.a) * m.d * Math.min(32, cy - 17) + 4; m.X = X; m.Y = Y; const dir = Math.abs(Math.cos(m.a)) > 0.6 ? Math.cos(m.a) > 0 ? 'l' : 'r' : Math.sin(m.a) > 0 ? 'u' : 'd'; act.push({ y: Y, f: () => { x.fillStyle = 'rgba(16,17,28,.3)'; x.fillRect(Math.round(X) - 5, Math.round(Y) - 1, 10, 2); if (!m.hit || n % 2) actor(x, `m_${m.k}_${dir}${(n >> 1) % 4}`, X, Y); } }); }
      act.sort((p, q) => p.y - q.y).forEach(p => p.f());
      if (!shot && n % 9 === 0) { const t = M.reduce((p, q) => q.d < p.d ? q : p); shot = { t, p: 0, dir: Math.abs(t.X - cx) > Math.abs(t.Y - cy) ? t.X > cx ? 'r' : 'l' : t.Y > cy ? 'd' : 'u' }; }
      if (shot) { shot.p += 0.34; const t = shot.t; actor(x, `p_Shuriken_${n % 2}`, cx + (t.X - cx) * shot.p, cy + 2 + (t.Y - cy) * shot.p); if (shot.p >= 1) { t.d = 1.05; t.a = r() * 6.283; t.hit = 2; shot = null; } }
    }));
  }

  // the mine: the captain at the rock face, a cart that fills with the storage; lanterns and a second miner come with its level
  const GEM = ['.ddddd.', 'dwwlmmd', 'dwllmmd', '.dllmd.', '..dmd..', '...d...'], GC = [{ w: '#f2ffff', l: '#7fdcf2', m: '#34a0d8', d: '#123c70' }, { w: '#c9f2ff', l: '#56c2ea', m: '#2a86c4', d: '#123c70' }];
  const HEAP = []; [7, 6, 5, 3, 2, 1].forEach((n, r) => { for (let i = 0; i < n; i++) HEAP.push([(i - (n - 1) / 2) * 6, -r * 4, (i * 3 + r) % 4 ? 0 : 1]); });
  const gem = (x, X, Y, c = 0) => GEM.forEach((l, y) => [...l].forEach((k, i) => { if (k !== '.') { x.fillStyle = GC[c][k]; x.fillRect(Math.round(X) - 3 + i, Math.round(Y) - 5 + y, 1, 1); } }));
  const kit = n => pics['kit/' + n] || (pics['kit/' + n] = Object.assign(new Image(), { src: `assets/ui/kit/${n}.png` }));
  function drawMine(host, st = () => ({ lv: 1, fill: 0 })) {   // st(): the level and how full the storage is (0 to 1)
    const w = Math.ceil(host.clientWidth / unit()), h = Math.ceil(host.clientHeight / unit()), b = board(host, w, h), sh = pic('village'), cave = pic('cave'), kart = kit('cart'), x = b.x, fl = h - 8, X1 = Math.round(w * 0.44), CX = Math.round(w * 0.8), S = [], G = []; let hits = 0, bump = 0;
    const dig = (who, X, dir, c) => {   // one miner and the rock in front of them; c: the beat of the pick, 0 to 8
      const down = c === 5 || c === 6, a = [-2.1, -2.3, -2.4, -2.3, -1.2, -0.1, -0.1, -0.9, -1.7][c], f = F.pick; put(x, sh, F.ore, X + dir * (23 + (c === 5 ? 1 : 0)), fl, dir < 0);
      actor(x, `h_${who}_${dir > 0 ? 'r' : 'l'}${down || c === 4 ? 'a' : '0'}`, X, fl - (c > 0 && c < 4 ? 1 : 0)); x.save(); x.translate(X + dir * 7, fl - 8); x.scale(dir, 1); x.rotate(a + 0.8); x.drawImage(sh, f[0], f[1], f[2], f[3], -f[4], -f[5], f[2], f[3]); x.restore();
      if (c === 5) for (let i = 0; i < 5; i++) S.push({ x: X + dir * 18, y: fl - 10, vx: dir * (Math.random() - 0.2) * 3, vy: -1.5 - Math.random() * 2, t: 0 });
    };
    const lamp = (X, Y, n) => { const hot = (n + X) % 29 > 1; for (const [q, a] of [[17, 0.05], [12, 0.08], [7, 0.12]]) { x.fillStyle = `rgba(255,176,84,${hot ? a : a * 0.6})`; x.beginPath(); x.arc(X, Y + 5, q, 0, 7); x.fill(); } x.fillStyle = '#2a1a12'; x.fillRect(X, Y - 6, 1, 6); x.fillStyle = '#6e7a96'; x.fillRect(X - 2, Y, 5, 1); x.fillRect(X - 2, Y + 8, 5, 1); x.fillStyle = '#7a4a1c'; x.fillRect(X - 3, Y + 1, 7, 7); x.fillStyle = hot ? '#ffd36a' : '#f0a444'; x.fillRect(X - 2, Y + 1, 5, 7); x.fillStyle = '#fff6cf'; x.fillRect(X - 1, Y + 3, 3, 4); };
    Promise.all([ready(sh), ready(cave), ready(kart)]).then(() => {
      if (!sh.naturalWidth || !cave.naturalWidth || !kart.naturalWidth) return;   // a picture did not arrive: the dark rock stays, nothing breaks
      let n0 = 0; const draw = n => {
        n0 = n; const { lv, fill } = st(), x0 = Math.round((w - cave.width) / 2), top = h - cave.height, c = n % 9;
        x.fillStyle = '#0b0e1c'; x.fillRect(0, 0, w, top + 1); x.drawImage(cave, x0, top); if (x0 > 0) for (const at of [x0, x0 + 2 * cave.width]) { x.save(); x.translate(at, top); x.scale(-1, 1); x.drawImage(cave, 0, 0); x.restore(); }   // a wide window: the cave goes on, mirrored
        for (const X of [5, w - 11]) { x.fillStyle = '#5c3a24'; x.fillRect(X, 6, 6, h - 12); x.fillStyle = '#8a5c3a'; x.fillRect(X, 6, 1, h - 12); x.fillStyle = '#3a2216'; x.fillRect(X + 5, 6, 1, h - 12); }   // the timber that holds the roof
        x.fillStyle = '#6b4329'; x.fillRect(0, 1, w, 6); x.fillStyle = '#96653f'; x.fillRect(0, 1, w, 1); x.fillStyle = '#3a2216'; x.fillRect(0, 6, w, 1); for (let i = 9; i < w; i += 23) { x.fillStyle = '#553420'; x.fillRect(i, 3, 9, 1); }
        [0.57, 0.93, 0.29, 0.74].slice(0, 1 + Math.floor(lv / 3)).forEach((k, i) => lamp(Math.round(w * k), 12 + (i % 2) * 3, n));
        if (lv >= 4) dig(SS.heroId(1), Math.round(w * 0.255), -1, (n + 5) % 9);
        // the cart: gems heaped behind its front, a jolt when one lands
        const cy = h - 32 + (bump > 0 ? 1 : 0), k = Math.round(fill * HEAP.length); if (bump) bump--; for (let i = k - 1; i >= 0; i--) gem(x, CX + HEAP[i][0], cy + 5 + HEAP[i][1], HEAP[i][2]); x.drawImage(kart, CX - 23, cy);
        if (fill >= 1) for (let i = 0; i < 3; i++) { const s = Math.floor(n / 3) * 7 + i * 13, X = CX - 18 + (s * 11) % 37, Y = cy - 13 + (s * 5) % 17; x.fillStyle = '#ffffff'; x.fillRect(X, Y - 2, 1, 5); x.fillRect(X - 2, Y, 5, 1); }
        if (c === 5 && ++hits % 2 && fill < 1) G.push({ t: 0 });
        dig(SS.heroId(0), X1, 1, c);
        for (const g of G) { g.t++; const p = g.t / 8; gem(x, X1 + 20 + (CX - X1 - 20) * p, fl - 14 + (cy + 14 - h) * p * 0.3 - Math.sin(p * Math.PI) * 24); } while (G.length && G[0].t >= 8) { G.shift(); bump = 2; }
        for (const s of S) { s.t++; s.x += s.vx; s.y += s.vy; s.vy += 0.5; x.fillStyle = s.t % 2 ? '#d5f7f7' : '#6dc0d5'; x.fillRect(Math.round(s.x), Math.round(s.y), s.t < 5 ? 2 : 1, s.t < 5 ? 2 : 1); } while (S.length && S[0].t > 9) S.shift();
      };
      live(b, draw); host._draw = () => { if (calm()) draw(n0); };   // with the movement switched off the picture is drawn again when something was taken
    });
  }

  // a long road in the dark behind a list (Ninja Yolu)
  const path = host => when(host, () => {
    const w = Math.ceil(host.clientWidth / unit()), h = Math.ceil(host.clientHeight / unit()), b = board(host, w, h), bi = bio(save.stage), W0 = SS.worldOf(bi); host.classList.add('has-scn');
    W0.done.then(() => { const x = b.x, D = W0.d, r = seeded(bi + 5); SS.paintGround(x, bi, 0, 0, w, h, 1, w / 2); for (let y = 30, k = 0; y < h + 60; y += 34 + r() * 12) for (const s of [0, 1]) put(x, W0.sheet, D.frames[D.edge[k++ % D.edge.length]], s ? w + 8 - r() * 10 : -8 + r() * 10, y + r() * 10, s); x.fillStyle = 'rgba(16,17,28,.5)'; x.fillRect(0, 0, w, h); });
  });

  // the festival: the village gate at night under strings of paper lanterns
  const fest = host => when(host, () => {
    const w = Math.ceil(host.clientWidth / unit()), h = 62, b = board(host, w, h), x = b.x, g = pic('village_ground'), wh = SS.R.holiday && pic('village_fall'), L = []; for (const [y0, sag, n, o] of [[-4, 17, 7, 0], [4, 26, 6, 0.5]]) for (let i = 0; i < n; i++) { const t = (i + 0.5 + o * 0.2) / n; L.push([t * w, y0 + Math.sin(t * Math.PI) * sag, y0, sag, i]); }
    ready(g).then(() => g.naturalWidth && live(b, n => {
      x.drawImage(g, Math.round((w - g.width) / 2), -4); if (wh && wh.naturalWidth) x.drawImage(wh, Math.round((w - g.width) / 2), -4); x.fillStyle = 'rgba(16,10,48,.66)'; x.fillRect(0, 0, w, h);
      for (const [y0, sag] of [[-4, 17], [4, 26]]) for (let i = 0; i < w; i++) { x.fillStyle = '#3a2420'; x.fillRect(i, Math.round(y0 + Math.sin(i / w * Math.PI) * sag), 1, 1); }
      for (const [X, Y, , , i] of L) { const s = Math.round(Math.sin(n * 0.16 + i * 1.3) * 1.2), a = Math.round(X) + s, c = Math.round(Y) + 2, hot = (n + i * 5) % 31 > 2; x.fillStyle = 'rgba(255,140,60,.10)'; x.beginPath(); x.arc(a, c + 4, 12, 0, 7); x.fill(); x.fillStyle = 'rgba(255,150,70,.16)'; x.beginPath(); x.arc(a, c + 4, 8, 0, 7); x.fill(); x.fillStyle = '#7a1f28'; x.fillRect(a - 3, c, 7, 8); x.fillStyle = i % 3 === 1 ? '#f6a03f' : '#dc3a42'; x.fillRect(a - 4, c + 1, 9, 6); x.fillStyle = hot ? '#ffd98a' : '#f2a25a'; x.fillRect(a - 2, c + 2, 4, 4); x.fillStyle = '#2a1a1c'; x.fillRect(a - 2, c - 1, 5, 1); x.fillRect(a - 2, c + 8, 5, 1); }
      actor(x, `h_${save.skins && save.skins.owned && save.skins.owned.Princess ? 'Princess' : SS.heroId(0)}_d${n % 40 > 36 ? 'j' : '0'}`, w / 2, 58 - (n % 40 > 36 ? 3 : 0));
    }));
  });

  SS.scene = { region, land, town, road, tower, arena, mine, path, fest, cut, unit, gem, board, put, actor, when, ready, calm };
  // stages of other pages get their region as soon as they are on the page
  const RULES = [['.tm-stage', { top: 0.55 }], ['.sk-hero', { road: -78, rareX: 0, rare: false, top: 0.6, low: 0.4 }], ['.np-hero', { rare: false, top: 0.6, low: 0.62 }], ['.rb-hero', { rare: false, tint: 'rgba(58,40,124,.7)', top: 0.42, low: 0.3 }]];
  SS.HOOKS.panelOpen.push((k, body) => { requestAnimationFrame(() => { for (const [q, o] of RULES) body.querySelectorAll(q).forEach(e => region(e, o)); body.querySelectorAll('.np-path').forEach(path); }); });
})();

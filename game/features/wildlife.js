/* Shuriken Squad feature: Hayvanlar — the small animals that live beside the road, two kinds in every land (pictures:
   tools/wildlife.py → assets/world/fauna.png). They come out of the bushes or fly in, peck, wash, graze, look about, and
   are off when a monster comes close or a boss arrives. A tap makes friends: it is glad, answers in its own voice, a heart
   flies up, and it is written into Koleksiyon (features/collection.js, tab Hayvanlar). Hearts at 1, 10 and 40 greetings,
   each a lasting +1% gold. Now and then a golden one passes: it counts three times and pays two minutes of gold.
   Not with low graphics or power saving. Everything here is counted in art pixels from the middle of the road.
   SS.wild = { LIST, STEPS, name, say, land, many, hearts, total, found, unseen, alive, field, greet, come } */
'use strict';
(() => {
  const SS = window.SS; if (!SS) return;
  const { R, save } = SS, CW = 22, CH = 20, STEPS = [1, 10, 40], GOLD_MIN = 2;
  if (!save.fauna || typeof save.fauna !== 'object') save.fauna = {};
  const F = save.fauna; if (!F.n || typeof F.n !== 'object') F.n = {}; if (!Array.isArray(F.unseen)) F.unseen = [];
  // in the order of the sheet. way: how it moves; n: how many come together; busy: [frames, how fast, seconds];
  // voice: [wave, from Hz, to Hz, seconds, loudness, when, low-pass]
  const K = (id, bi, name, way, n, busy, say, ...voice) => ({ id, bi, name, way, n, busy, say, voice });
  const chirp = (f0, f1, d, v, ...at) => at.map(t => ['sine', f0, f1, d, v, t]);
  const KIND = [
    K('serce', 0, 'Serçe', 'bird', 3, [[2, 0], 5, 0.9], 'Kırıntının yerini senden önce bilir.', ...chirp(3100, 4300, 0.05, 0.05, 0, 0.09, 0.2)),
    K('panda', 0, 'Kızıl Panda', 'walk', 1, [[2], 1, 2.4], 'Günün on yedi saati uyur, kalanında esner.', ['triangle', 900, 1350, 0.09, 0.07, 0], ['triangle', 1250, 900, 0.12, 0.06, 0.11]),
    K('kelebek', 1, 'Ak Kelebek', 'fly', 2, null, 'Çiçekten çiçeğe haber taşır.', ['sine', 1568, 1568, 0.35, 0.05, 0], ['sine', 2093, 2093, 0.45, 0.05, 0.12]),
    K('akgoz', 1, 'Akgöz Kuşu', 'bird', 2, [[2, 0], 6, 0.8], 'Kiraz çiçeğinin balını ilk o tadar.', ...chirp(4300, 3500, 0.045, 0.045, 0, 0.06, 0.12, 0.18, 0.24)),
    K('geyik', 2, 'Benekli Geyik', 'walk', 1, [[2], 1, 2.2], 'Sırtındaki benekleri kardan kalma sanır.', ['triangle', 640, 520, 0.18, 0.08, 0, 1800], ['triangle', 560, 700, 0.12, 0.05, 0.22, 1800]),
    K('sincap', 2, 'Sincap', 'hop', 1, [[2, 0], 7, 1.2], 'Gömdüğü cevizin yerini unutur, orman öyle büyür.', ...[0, 0.07, 0.14, 0.24].map(t => ['square', 1900, 1500, 0.03, 0.025, t, 4000])),
    K('marti', 3, 'Martı', 'bird', 2, [[2, 0], 3, 1], 'Elindeki simidi görmemiş gibi yapar.', ['sawtooth', 1250, 860, 0.16, 0.03, 0, 3000], ['sawtooth', 1380, 800, 0.24, 0.03, 0.2, 3000]),
    K('kesis', 3, 'Keşiş Yengeci', 'walk', 1, [[2, 0], 3, 1], 'Evi sırtında, kirası yok.', ...[0, 0.06, 0.16].map(t => ['square', 760, 620, 0.025, 0.035, t, 3000])),
    K('tilki', 4, 'Çöl Tilkisi', 'walk', 1, [[2, 1], 3, 1], 'Kumun altındaki böceğin adımını duyar.', ['triangle', 900, 1550, 0.06, 0.07, 0], ['triangle', 1550, 700, 0.12, 0.07, 0.07]),
    K('cerboa', 4, 'Cerboa', 'hop', 1, [[2, 0], 6, 0.8], 'Üç karış boyu var, üç metre zıplar.', ...chirp(2400, 3100, 0.045, 0.05, 0, 0.1)),
    K('kedi', 5, 'Alacalı Kedi', 'walk', 1, [[2, 1], 3, 1.6], 'Her dükkânda başka bir adı var.', ['triangle', 620, 980, 0.12, 0.08, 0, 2400], ['triangle', 980, 560, 0.26, 0.08, 0.11, 2000]),
    K('guvercin', 5, 'Güvercin', 'bird', 3, [[2, 0], 4, 1.2], 'Şehrin bütün dedikodusu ondan sorulur.', ['sine', 430, 360, 0.14, 0.1, 0], ['sine', 470, 370, 0.3, 0.1, 0.18]),
    K('tavsan', 6, 'Kar Tavşanı', 'hop', 1, [[2, 0], 4, 1], 'Yazın kahverengi olur, kimse tanımaz.', ['sine', 260, 150, 0.07, 0.12, 0], ['sine', 260, 150, 0.07, 0.12, 0.13], ['sine', 1500, 1900, 0.06, 0.04, 0.28]),
    K('pamuk', 6, 'Pamuk Kuşu', 'bird', 2, [[2, 0], 5, 0.8], 'Kartopu sanılır, alınmaz.', ['sine', 3700, 4600, 0.045, 0.05, 0], ['sine', 4600, 4000, 0.05, 0.05, 0.08], ['sine', 3700, 4900, 0.07, 0.05, 0.17]),
    K('yusufcuk', 7, 'Yusufçuk', 'fly', 2, null, 'Geri geri uçabilen tek dostun.', ['sawtooth', 190, 250, 0.2, 0.05, 0, 900], ['sine', 1760, 1760, 0.3, 0.035, 0.16]),
    K('balikcil', 7, 'Balıkçıl', 'wade', 1, [[2], 1, 0.9], 'Bir saat tek ayak üstünde bekler, sonra ayak değiştirir.', ['sawtooth', 540, 380, 0.14, 0.05, 0, 1400], ['sawtooth', 500, 340, 0.2, 0.05, 0.2, 1300]),
    K('semender', 8, 'Ateş Semenderi', 'walk', 1, [[2, 0], 2, 1], 'Külün en ılık yerini o bulur.', ['sine', 520, 820, 0.1, 0.08, 0], ['sine', 760, 480, 0.12, 0.07, 0.13]),
    K('guve', 8, 'Kor Güvesi', 'fly', 2, null, 'O ışığa gitmez, ışık onun peşinden gelir.', ['sine', 1319, 1319, 0.35, 0.05, 0], ['sine', 1976, 1976, 0.5, 0.045, 0.14]),
    K('kirlangic', 9, 'Kırlangıç', 'swoop', 2, null, 'Yağmuru bir gün önceden haber verir.', ...chirp(3000, 5000, 0.06, 0.045, 0, 0.16), ...chirp(5000, 3400, 0.08, 0.045, 0.07, 0.24)),
    K('kuzu', 9, 'Bulut Kuzusu', 'walk', 1, [[2], 1, 2], 'Sürüsünü kaybetti, gökyüzünde otluyor.', ...[0, 0.05, 0.1, 0.15, 0.2, 0.25].map((t, i) => ['sawtooth', i % 2 ? 330 : 365, i % 2 ? 320 : 350, 0.06, 0.05, t, 1300])),
  ];
  const LIST = KIND.map(k => k.id), row = Object.fromEntries(LIST.map((id, i) => [id, i])), of = id => KIND[row[id]]; of('marti').zone = [20, 42]; of('kesis').zone = [20, 40];   // their place is the beach, beyond it is the sea
  const many = id => F.n[id] || 0, heartsAt = n => STEPS.filter(s => n >= s).length, hearts = id => heartsAt(many(id)), total = () => LIST.reduce((n, id) => n + hearts(id), 0), found = () => LIST.filter(many).length;
  let bonus = 1, bonusT = -1e9; SS.MODS.money.push(() => { const t = performance.now(); if (t - bonusT > 1000) { bonusT = t; bonus = 1 + total() * 0.01; } return bonus; });
  const rand = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const SHEET = new Image(); SHEET.src = 'assets/world/fauna.png';
  let golden = null; const goldSheet = () => {   // the same animals cast in gold
    if (golden || !SHEET.naturalWidth) return golden || SHEET; const c = golden = document.createElement('canvas'); c.width = SHEET.width; c.height = SHEET.height; const x = c.getContext('2d');
    x.drawImage(SHEET, 0, 0); for (const [m, col] of [['color', '#ffb01c'], ['multiply', '#ffe08a'], ['soft-light', '#ffd040']]) { x.globalCompositeOperation = m; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); } x.globalCompositeOperation = 'destination-in'; x.drawImage(SHEET, 0, 0); return c;
  };

  // ---------------- one animal's mind, the same on the field and in the album. x to the side, y down the road, z up
  const SPEED = { bird: 17, walk: 12, hop: 32, fly: 20, swoop: 84, wade: 0 }, BEAT = [0, 1, 4, 1];
  const born = id => ({ id, k: row[id], w: of(id).way, x: 0, y: 0, z: 0, f: 0, face: Math.random() < 0.5 ? 1 : -1, st: 'idle', t: 0, len: rand(0.5, 2.5), an: Math.random() * 9, ph: Math.random() * 6, al: 1, hx: 0 });
  const turn = (a, st, len) => { a.st = st; a.t = 0; a.len = len; };
  function next(a, room) {
    const r = Math.random(), K = of(a.id);
    if (r < 0.28) { if (Math.random() < 0.5) a.face *= -1; return turn(a, 'look', rand(0.4, 1.1)); }
    if (r < 0.6 && K.busy) return turn(a, 'busy', K.busy[2] * rand(0.8, 1.4));
    if (r < 0.9 && a.w !== 'wade') { const tx = clamp(a.x + rand(-22, 22), room.x0, room.x1), ty = a.y + (room.flat ? 0 : rand(-6, 6)); if (Math.abs(tx - a.x) > 5 && room.free(tx, ty)) { a.tx = tx; a.ty = ty; return turn(a, 'go', 9); } }
    turn(a, 'idle', rand(0.7, 2.6));
  }
  function live(a, dt, room) {
    a.t += dt; a.an += dt; const K = KIND[a.k], way = a.w;
    if (a.st === 'glad') { const q = a.t * 3.2; a.z = (a.base || 0) + (q < 3 ? Math.abs(Math.sin(q * Math.PI)) * 6 : 0); a.f = way === 'fly' || way === 'swoop' ? BEAT[Math.floor(a.an * 14) % 4] : q < 3 && way !== 'walk' ? 0 : Math.floor(a.an * 5) % 2; return; }
    if (way === 'fly') {   // hovers round a point that wanders
      if (a.t > a.len) { a.tx = clamp(a.hx + rand(-24, 24), room.x0, room.x1); turn(a, 'idle', rand(1.6, 3.4)); }
      if (a.tx !== undefined) a.hx += clamp(a.tx - a.hx, -SPEED.fly * dt, SPEED.fly * dt);
      let x = a.hx + Math.sin(a.an * 1.5 + a.ph) * 7; if (room.flat) x = clamp(x, room.x0 - 2, room.x1 + 2);   // in the album never past its window
      if (Math.abs(x - a.x) > 0.02) a.face = x > a.x ? 1 : -1; a.x = x; a.z = (room.flat ? 3 : 8) + Math.sin(a.an * 2.6 + a.ph) * 3; a.f = a.id === 'yusufcuk' ? Math.floor(a.an * 16) % 2 : BEAT[Math.floor(a.an * 11) % 4]; return;
    }
    if (way === 'swoop') {   // to and fro in long arcs, a few beats and then a glide
      a.x += a.face * SPEED.swoop * (room.flat ? 0.5 : 1) * dt; if (a.x > room.x1 + a.over || a.x < room.x0 - a.over || (a.over === undefined && (a.x > room.x1 || a.x < room.x0))) { a.x = clamp(a.x, room.x0 - (a.over || 0), room.x1 + (a.over || 0)); a.face *= -1; a.turns = (a.turns || 0) + 1; a.y += room.flat ? 0 : rand(-26, 26); }
      a.z = (room.flat ? 3 : 26) + Math.sin(a.an * 1.7 + a.ph) * (room.flat ? 3 : 9); const q = (a.an * 0.8 + a.ph) % 1; a.f = q < 0.5 ? [0, 3, 4, 3][Math.floor(a.an * 14) % 4] : 0; return;
    }
    switch (a.st) {
      case 'idle': a.f = 0; a.z = 0; if (a.t > a.len) next(a, room); break;
      case 'look': a.f = 1; if (a.t > a.len) next(a, room); break;
      case 'busy': a.f = K.busy[0][Math.floor(a.an * K.busy[1]) % K.busy[0].length]; if (a.t > a.len) next(a, room); break;
      case 'go': {
        const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy), m = SPEED[way] * (a.fast || 1) * dt; if (Math.abs(dx) > 0.5) a.face = dx > 0 ? 1 : -1;
        if (d <= m || a.t > a.len) { if (d <= m) { a.x = a.tx; a.y = a.ty; } a.z = 0; a.fast = 0; return turn(a, 'idle', rand(0.5, 2)); }
        a.x += dx / d * m; a.y += dy / d * m; step(a, way); break;
      }
    }
  }
  const step = (a, way) => {   // a bird hops with folded wings, a hopper leaps, the rest walk
    if (way === 'walk') { a.z = 0; a.f = 3 + Math.floor(a.an * (a.fast ? 12 : 6)) % 2; return; }
    const q = (a.an * (way === 'hop' ? 2.6 : 4.5)) % 1; a.z = Math.sin(q * Math.PI) * (way === 'hop' ? 5 : 3); a.f = way === 'hop' ? (q < 0.2 || q > 0.86 ? 3 : 4) : 0;
  };

  // ---------------- on the field
  const A = []; let wait = 3, look = 0;
  const half = () => SS.W / SS.P / 2, sx = a => SS.W / 2 + a.x * SS.P, sy = a => a.y * SS.P + R.cam, air = a => a.st === 'up' || a.st === 'land' || a.w === 'fly' || a.w === 'swoop';
  const hid = (x, y) => SS.hiddenBy(SS.W / 2 + x * SS.P, y * SS.P + R.cam, 14, 11), free = (x, y) => hid(x, y) < 0.7, zoneOf = id => of(id).zone || [36, half() - 10], roomOf = a => { const [a0, a1] = zoneOf(a.id); return a.x < 0 ? { x0: -a1, x1: -a0, free } : { x0: a0, x1: a1, free }; };
  function spot(id) {   // a place beside the road: in the open if there is one, not behind a button and not at the ninjas' feet
    const p = SS.P, z = zoneOf(id), y1 = Math.min(SS.H - 200, SS.F.S.y + 64 * SS.U), gx = SS.colBox ? SS.colBox().x : 0; let best = null, least = 0.45;
    for (let i = 0; i < 24 && least > 0.08; i++) {
      const x = (Math.random() < 0.5 ? -1 : 1) * rand(z[0] + 2, z[1] - 2), y = rand(SS.H * 0.4, y1), q = SS.hiddenBy(SS.W / 2 + x * p, y, 14, 11); if (q >= least) continue;
      if (R.heroes.some(o => Math.abs(o.x - SS.W / 2 - x * p) < 20 * p && Math.abs(o.y - y) < 16 * p)) continue;
      const e = document.elementFromPoint(gx + SS.W / 2 + x * p, y - 8 * p); if (e && e.id !== 'c') continue; least = q; best = { x, y: (y - R.cam) / p };
    }
    return best;
  }
  function rustle(a) { const b = SS.biome().bits; if (b && SS.bits) SS.bits(sx(a), sy(a) - 5 * SS.P, b, 3); }
  function come(id, gold) {
    const bi = SS.BIOMES.indexOf(SS.biome()), two = LIST.filter(k => of(k).bi === bi), stranger = two.filter(k => !many(k)); id = id || (stranger.length && Math.random() < 0.65 ? any(stranger) : any(two)); if (!id) return 0;
    const K = of(id), h = half(), n = gold ? 1 : 1 + Math.floor(Math.random() * K.n); let first = null, m = 0;
    for (let i = 0; i < n; i++) {
      let s = first && K.way !== 'swoop' ? { x: first.x + rand(9, 17) * (i % 2 ? 1 : -1), y: first.y + rand(-7, 9) } : spot(id); if (!s || (first && K.way !== 'swoop' && hid(s.x, s.y) > 0.4)) continue;
      const z = zoneOf(id); if (Math.abs(s.x) > z[1] + 2 || Math.abs(s.x) < z[0] - 2) continue; if (!first) first = s;
      const a = born(id), side = s.x < 0 ? -1 : 1; a.x = a.hx = s.x; a.y = s.y; a.gold = !!gold; a.life = rand(26, 44); m++;
      if (K.way === 'bird') { a.x0 = s.x + side * rand(34, 60); a.x1 = s.x; a.z0 = rand(46, 74); a.x = a.x0; a.z = a.z0; a.face = -side; turn(a, 'land', 1.1 + i * 0.14); }
      else if (K.way === 'fly') { a.hx = side * (h + 10); a.tx = s.x; a.x = a.hx; a.len = 5; }
      else if (K.way === 'swoop') { a.over = 16; a.face = -side; a.x = side * (h + 14 + i * 13); a.y = (rand(SS.H * 0.34, SS.H * 0.6) - R.cam) / SS.P; a.life = 60; }
      else { a.al = 0; turn(a, 'peek', 0.45); rustle(a); }
      A.push(a);
    }
    return m;
  }
  function flee(a) {   // off and away: wings up and out, legs into the nearest bush
    if (a.away) return; a.away = true; a.side = a.x < 0 ? -1 : 1; a.face = a.side; a.fast = 2.6;
    if (a.w === 'walk' || a.w === 'hop') turn(a, 'run', 9); else { turn(a, 'up', 9); a.vx = a.side * rand(44, 74); a.vz = rand(38, 58); }
  }
  function drive(a, dt) {
    if (a.st === 'land') { a.t += dt; a.an += dt; const q = Math.min(1, a.t / a.len), e = 1 - (1 - q) * (1 - q); a.x = a.x0 + (a.x1 - a.x0) * e; a.z = a.z0 * (1 - e); a.f = 3 + Math.floor(a.an * 11) % 2; if (q >= 1) { a.z = 0; turn(a, 'idle', rand(0.3, 1)); } return; }
    if (a.st === 'peek') { a.t += dt; a.al = Math.min(1, a.t / a.len); if (a.al >= 1) turn(a, 'idle', rand(0.4, 1.2)); return; }
    if (a.st === 'up') { a.t += dt; a.an += dt; a.x += a.vx * dt; a.z += a.vz * dt; a.f = a.w === 'fly' || a.w === 'swoop' ? BEAT[Math.floor(a.an * 14) % 4] : 3 + Math.floor(a.an * 12) % 2; return; }
    if (a.st === 'run') { a.t += dt; a.an += dt; a.x += a.side * SPEED[a.w] * (a.w === 'hop' ? 1.7 : 2.8) * dt; step(a, a.w); if (a.gone || !free(a.x, a.y) || Math.abs(a.x) > half() - 6) { if (!a.gone) { a.gone = true; rustle(a); } a.al = Math.max(0, a.al - dt * 5); } return; }
    if (a.st === 'glad' && a.t > 1.7) { a.z = a.base || 0; a.away = false; flee(a); a.vx *= 0.7; return; }
    live(a, dt, a.w === 'swoop' ? { x0: -half(), x1: half(), free } : roomOf(a));
  }
  const near = (a, o, rx, ry) => Math.abs(o.x - sx(a)) < rx * SS.P && Math.abs(o.y - sy(a)) < ry * SS.P;
  SS.HOOKS.update.push(dt => {
    if (save.eco || R.fx > 1 || !SHEET.naturalWidth) { A.length = 0; return; }
    const quiet = !R.boss && !R.mode && !R.reborn && !(R.sq && R.sq.ko > 0);
    wait -= dt; if (wait <= 0) { wait = rand(6, 12); if (quiet && A.length < 4 && (R.oldBio === null || R.oldBio === undefined)) come(null, Math.random() < 1 / 30 && found() > 1); }
    const hunt = (look -= dt) <= 0; if (hunt) look = 0.15;
    for (let i = A.length - 1; i >= 0; i--) {
      const a = A[i]; drive(a, dt); a.life -= dt; const y = sy(a);
      if (a.al <= 0 && a.st !== 'peek' || y > SS.H - 150 || y < 0 || (a.away && (Math.abs(a.x) > half() + 14 || y - a.z * SS.P < -12))) { A.splice(i, 1); continue; }
      if (a.away || a.st === 'glad') continue;
      if (!quiet || a.life < 0 || (a.turns || 0) > 3) { flee(a); continue; }
      if (hunt && !air(a)) { for (const e of R.en) if (!e.dead && near(a, e, 17, 12)) { flee(a); break; } if (!a.away) for (const o of R.heroes) if (near(a, o, 13, 10)) { flee(a); break; } }
      if (a.gold && hunt && Math.random() < 0.4 && SS.part) SS.part({ k: 'anim', a: 'fx_spark', x: sx(a) + rand(-9, 9) * SS.P, y: y - (a.z + rand(2, 14)) * SS.P, s: 0.5, life: 0.25, max: 0.25 });
    }
    if (!F.tip && quiet && document.getElementById('panel').classList.contains('hidden') && A.some(a => !a.away && a.t > 0.6 && a.st !== 'land')) { F.tip = 1; SS.toast('Yol kenarındaki hayvanlara dokun: dost olursunuz'); SS.persist(); }
  });
  function paint(c, a) {
    const p = SS.P, x = SS.snap(sx(a)), y = SS.snap(sy(a) - Math.round(a.z) * p), im = a.gold ? goldSheet() : SHEET; c.globalAlpha = a.al;
    if (a.face < 0) { c.save(); c.translate(x * 2, 0); c.scale(-1, 1); c.drawImage(im, a.f * CW, a.k * CH, CW, CH, x - 11 * p, y - 19 * p, CW * p, CH * p); c.restore(); }
    else c.drawImage(im, a.f * CW, a.k * CH, CW, CH, x - 11 * p, y - 19 * p, CW * p, CH * p);
    c.globalAlpha = 1;
  }
  const WIDE = { bird: 8, walk: 12, hop: 9, wade: 9, fly: 5, swoop: 8 }, HEART = ['.w.w.', 'w.w.w', 'w...w', '.w.w.', '..w..'];
  SS.HOOKS.ground.push(c => {
    if (!A.length) return; const p = SS.P;
    for (const a of A) { const w = Math.max(3, Math.round(WIDE[a.w] * (1 - Math.min(0.6, a.z / 70)))), x = SS.snap(sx(a) - w * p / 2), y = SS.snap(sy(a)); c.globalAlpha = a.al * 0.3 * (1 - Math.min(0.7, a.z / 90)); SS.prect(x, y - p, w * p, p, '#0e1518'); if (w > 5) SS.prect(x + p, y, (w - 2) * p, p, '#0e1518'); }
    c.globalAlpha = 1; A.sort((a, b) => a.y - b.y); for (const a of A) if (!air(a)) { paint(c, a); SS.coverThings(sx(a), sy(a), 18, 19); }
  });
  SS.HOOKS.air.push(c => {
    if (!A.length) return; const p = SS.P;
    for (const a of A) {
      if (air(a)) paint(c, a); const up = a.id === 'balikcil' || a.id === 'geyik' ? 25 : a.w === 'fly' || a.w === 'swoop' ? 19 : 18, x = SS.snap(sx(a));
      if (a.st === 'glad') { const q = Math.min(1, a.t / 1.5); c.globalAlpha = Math.min(1, (1 - q) * 3); SS.spr('heart', x, sy(a) - (up + a.z * 0.5 + q * 9) * p, 1, 0.5, 0.5); c.globalAlpha = 1; }
      else if (!a.away && !many(a.id) && a.al >= 1 && a.st !== 'land') {   // an empty heart over whoever is not a friend yet
        const y = SS.snap(sy(a) - (up + a.z + Math.round(Math.sin(R.t * 4 + a.ph))) * p); for (const [o, col] of [[1, 'rgba(14,21,24,.75)'], [0, '#ffffff']]) for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (HEART[j][i] === 'w') { if (o) SS.prect(x + (i - 3.5) * p, y + (j - 1) * p, 3 * p, 3 * p, col); else SS.prect(x + (i - 2.5) * p, y + j * p, p, p, col); }
      }
    }
  });

  // ---------------- a tap makes friends
  function speak(id) { if (SS.tone) for (const v of of(id).voice) SS.tone(...v); }
  const income = () => Math.max(Math.min(save.rate || 0, SS.reward() * 0.5 * SS.moneyMul() * 8), SS.reward() * 0.5 * SS.moneyMul() * 0.6, 1);
  function greet(a) {
    const K = of(a.id), was = hearts(a.id), first = !many(a.id), x = sx(a), y = sy(a) - (14 + a.z) * SS.P;
    F.n[a.id] = many(a.id) + (a.gold ? 3 : 1); bonusT = -1e9; a.base = a.w === 'fly' || a.w === 'swoop' ? a.z : 0; a.met = true; a.face = a.x < 0 ? 1 : -1; turn(a, 'glad', 9); speak(a.id);
    if (a.gold) { F.gold = (F.gold || 0) + 1; SS.addMoney(income() * GOLD_MIN * 60, x, y, 16); SS.sfx('bonus', 0); }
    if (first) { save.gems += 2; SS.addText(x, y - 8 * SS.P, '+2', 'gem'); SS.sfx('gem', 0); if (!F.unseen.includes(a.id)) F.unseen.push(a.id); SS.toast(`Yeni dost: ${K.name} · kalıcı +%1 altın`); if (SS.collection) SS.collection.dot(); }
    else if (hearts(a.id) > was) SS.toast(`${K.name} ile dostluk ${hearts(a.id)} kalp · kalıcı +%1 altın`);
    if (SS.missions) SS.missions.bump('friend', 1); if (SS.vibrate) SS.vibrate(12); SS.persist(); SS.refreshUI();
  }
  document.getElementById('c').addEventListener('pointerdown', e => {
    if (!A.length) return; const px = e.clientX - (SS.colBox ? SS.colBox().x : 0), r = Math.max(25, 12 * SS.P); let best = null, bd = r;
    for (const a of A) { if (a.away || a.met || a.al < 0.5) continue; const d = Math.hypot(sx(a) - px, sy(a) - (8 + a.z) * SS.P - e.clientY); if (d < bd) { bd = d; best = a; } }
    if (!best) return; e.stopImmediatePropagation(); e.preventDefault(); if (SS.audioInit) SS.audioInit(); greet(best);
  }, true);

  // ---------------- in the album: a canvas on which one of them lives its small life, `wide` art pixels to walk about in
  const SHOWN = new Set(), calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); let timer = 0, last = 0;
  function alive(id, shade, scale, wide) {
    const dpr = SS.dpr ? SS.dpr() : window.devicePixelRatio || 1, px = Math.max(1, Math.round(scale * dpr)), AW = Math.max(28, Math.floor(wide || 28)), HEAD = 7, AH = 25 + HEAD, cv = document.createElement('canvas');   // HEAD: air for antlers in a hop, it takes no place on the page
    cv.width = AW * px; cv.height = AH * px; cv.style.width = AW * px / dpr + 'px'; cv.style.height = AH * px / dpr + 'px'; cv.style.marginTop = -HEAD * px / dpr + 'px';
    const a = born(id), s = { cv, x: cv.getContext('2d'), a, px, AW, AH, shade, room: { x0: 14 - AW / 2, x1: AW / 2 - 14, flat: true, free: () => true } }; s.x.imageSmoothingEnabled = false;
    const go = () => { if (shade) { a.f = 0; a.z = a.w === 'fly' || a.w === 'swoop' ? 3 : 0; a.face = 1; } else live(a, 0.01, s.room); show(s); if (!shade && !calm()) { SHOWN.add(s); if (!timer) { last = performance.now(); timer = setInterval(beat, 80); } } };
    if (SHEET.naturalWidth) go(); else SHEET.addEventListener('load', go, { once: true });
    return cv;
  }
  function beat() {
    const host = document.getElementById('panel'), t = performance.now(), dt = Math.min(0.15, (t - last) / 1000); last = t;
    if (host.classList.contains('hidden') && !host.classList.contains('p-closing')) SHOWN.clear();
    for (const s of SHOWN) { if (!s.cv.isConnected) { if (s.on) SHOWN.delete(s); continue; } s.on = true; live(s.a, dt, s.room); if (s.a.st === 'glad' && s.a.t > 1.5) { s.a.z = s.a.base || 0; turn(s.a, 'idle', 1); } show(s); }
    if (!SHOWN.size) { clearInterval(timer); timer = 0; }
  }
  function show({ x, a, px, AW, AH, cv, shade }) {
    const X = Math.round(AW / 2 + a.x), Z = Math.round(a.z), key = [X, Z, a.f, a.face].join(); if (key === a.key) return; a.key = key; x.clearRect(0, 0, cv.width, cv.height);
    const w = WIDE[a.w]; x.fillStyle = 'rgba(14,17,24,.34)'; x.fillRect((X - Math.floor(w / 2)) * px, (AH - 2) * px, w * px, px); x.fillRect((X - Math.floor(w / 2) + 1) * px, (AH - 1) * px, (w - 2) * px, px);
    x.save(); if (a.face < 0) { x.translate(X * 2 * px, 0); x.scale(-1, 1); } x.drawImage(SHEET, a.f * CW, a.k * CH, CW, CH, (X - 11) * px, (AH - CH - Z) * px, CW * px, CH * px); x.restore();
    if (shade) { x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(14,13,26,.86)'; x.fillRect(0, 0, cv.width, cv.height); x.restore(); }
  }
  const pet = cv => { for (const s of SHOWN) if (s.cv === cv) { s.a.base = s.a.w === 'fly' || s.a.w === 'swoop' ? 3 : 0; turn(s.a, 'glad', 9); speak(s.a.id); } };   // tapped in the album: it is glad there too
  SS.wild = { LIST, STEPS, KIND, name: id => of(id).name, say: id => of(id).say, land: bi => LIST.filter(id => of(id).bi === bi), many, hearts, total, found, get unseen() { return F.unseen; }, seen() { F.unseen.length = 0; }, alive, pet, field: A, greet, come, speak };
})();

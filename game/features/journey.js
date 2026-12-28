/* Shuriken Squad — Yolculuk (journey map), Yoldaşlar (pets), Haftalık Meydan Okuma, and the share card.
   - Tap the stage name: a map of the road ahead (regions, bosses, your record, the wall) + a share button.
   - Pets follow the squad, throw a small attack now and then and give one passive bonus. They are earned by
     playing (stage, Kule, Arena, achievements), never sold.
   - Weekly challenge: one special boss with a rule that changes every week (3 tries, chest once per week).
   - Share card: a picture of your squad and records, shared with the phone's share sheet (or shown to save). */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) return;
  const save = SS.save, R = SS.R;
  const CK = SS.clock, WEEK0 = CK.dayOf('2026-1-5');   // weeks counted from a Monday
  const weekKey = () => CK.dayStr(CK.monday());
  const weekNo = () => (CK.monday() - WEEK0) / 7;

  // ================================================================ pets
  const tiers = () => Object.values(save.ach || {}).reduce((a, b) => a + b, 0), tw = () => (save.tower && save.tower.best) || 0, sv = () => (save.surv && save.surv.best) || 0, rl = () => SS.relics ? SS.relics.count() : 0;
  // at() = how far along the wish is, [now, needed]
  const PETS = [
    { id: 'Slime3', name: 'Balçık', txt: '+%10 altın', gives: 'ic_money', need: 'Bölüm 10\'a ulaş', at: () => [save.best || 1, 10], mod: ['money', 1.1] },
    { id: 'Butterfly', name: 'Kelebek', txt: '+%3 kritik şansı', gives: 'ic_crit', need: 'Kule 10. kat', at: () => [tw(), 10], mod: ['crit', 0.03] },
    { id: 'Racoon', name: 'Rakun', txt: '+%3 hazine canavarı şansı', gives: 'ic_key', need: 'Arena rekoru 150', at: () => [sv(), 150], mod: ['treasure', 0.03] },
    { id: 'Mole', name: 'Köstebek', txt: '+%10 hasar', gives: 'ic_power', need: '3 Doğuş', at: () => [save.rebirths || 0, 3], mod: ['dmg', 1.1] },
    { id: 'Eye', name: 'Göz', txt: '+%8 boss hasarı', gives: 'ic_punch', need: '10 başarım kademesi', at: () => [tiers(), 10], mod: ['boss', 1.08] },
    { id: 'Daru', name: 'Minik Daruma', txt: '+%12 takım canı', gives: 'heart', need: '5 yadigâr topla', at: () => [rl(), 5], mod: ['hp', 1.12] },
    { id: 'Kitsu', name: 'Tilki Yavrusu', txt: '+%8 atış hızı', gives: 'ic_speed', need: 'Bölüm 40\'a ulaş', at: () => [save.best || 1, 40], mod: ['rate', 1.08] },
    { id: 'Koi', name: 'Uçan Koi', txt: '+%18 altın', gives: 'ic_money', need: 'Kule 30. kat', at: () => [tw(), 30], mod: ['money', 1.18] },
    { id: 'Aslan', name: 'Taş Aslan', txt: '+%16 hasar', gives: 'ic_power', need: '15 yadigâr topla', at: () => [rl(), 15], mod: ['dmg', 1.16] },
    { id: 'Bulutcuk', name: 'Fırtına Bulutu', txt: '+%15 boss hasarı', gives: 'ic_punch', need: '35 başarım kademesi', at: () => [tiers(), 35], mod: ['boss', 1.15] },
  ];
  for (const p of PETS) p.ok = () => { const [v, n] = p.at(); return v >= n; };
  if (!save.pet || typeof save.pet !== 'object') save.pet = { on: '', seen: {} };
  const PT = save.pet;
  const pet = () => PETS.find(p => p.id === PT.on && p.ok());
  for (const k of ['money', 'dmg', 'boss', 'hp', 'rate']) SS.MODS[k].push(() => { const p = pet(); return p && p.mod[0] === k ? p.mod[1] : 1; });
  for (const k of ['crit', 'treasure']) SS.MODS[k].push(() => { const p = pet(); return p && p.mod[0] === k ? p.mod[1] : 0; });
  const P0 = { x: 0, y: 0, atkT: 3, dir: 'u', anim: 0, hop: 0 };
  setInterval(() => {   // newly earned pets: tell once
    for (const p of PETS) if (p.ok() && !PT.seen[p.id]) { PT.seen[p.id] = 1; if (!PT.on) PT.on = p.id; SS.persist(); SS.toast(`Yeni yoldaş: ${p.name}! (Kostüm panelinde)`); }
  }, 3000);
  SS.HOOKS.update.push(dt => {
    const p = pet(), L = SS.leader; if (!p || !L) return;
    const tx = L.x + 35 * SS.U, ty = L.y + 17 * SS.U, d = Math.hypot(tx - P0.x, ty - P0.y);
    if (d > 300) { P0.x = tx; P0.y = ty; }
    const k = Math.min(1, dt * 4); P0.x += (tx - P0.x) * k; P0.y += (ty - P0.y) * k; P0.anim += dt * (d > 6 ? 8 : 3);
    P0.dir = Math.abs(tx - P0.x) > Math.abs(ty - P0.y) ? (tx > P0.x ? 'r' : 'l') : 'u';
    P0.atkT -= dt;
    if (P0.atkT <= 0 && !R.paused) {
      P0.atkT = 3;
      const T = SS.liveTargets(); if (!T.length) return;
      let best = T[0], bd = 1e9; for (const e of T) { const dd = Math.hypot(e.x - P0.x, e.y - P0.y); if (dd < bd) { bd = dd; best = e; } }
      P0.hop = 0.25; SS.fx('fx_spark', best.x, SS.aimY(best), 0.5, 0.2); SS.sfx('magic', 0.3, P0.x, 12);
      SS.damage(best, SS.dmgPerShot() * 0.8, false, best === R.boss);
    }
    if (P0.hop > 0) P0.hop -= dt;
  });
  SS.HOOKS.light.push(() => {   // drawn with the field, under the light map
    const p = pet(); if (!p || !SS.leader) return;
    const n = Math.floor(P0.anim) % 4, lift = P0.hop > 0 ? 4 * SS.P : 0;
    SS.spr('shadow', P0.x, P0.y + SS.P, 0.75, 0.5, 0.5);
    SS.spr(`m_${p.id}_${P0.dir}${n}`, P0.x, P0.y - lift, 1);
    if (Math.floor(R.t * 2) % 6 === 0) SS.spr('heart', P0.x, P0.y - lift - 18 * SS.P, 0.25, 0.5, 0.5);
  });
  // their tab in the wardrobe (features/skins.js): each alive on its shelf, the ones still to be met in the dark
  const PLIGHT = ['slate', 'slate', 'green', 'green', 'blue', 'blue', 'violet', 'violet', 'gold', 'red'];
  if (SS.skins && SS.skins.addTab) SS.skins.addTab({
    k: 'p', label: 'Yoldaş', first: () => (pet() || PETS[0]).id,
    groups: () => [['', PETS.map((p, i) => { const got = p.ok(); return { id: p.id, name: p.name, light: got ? PLIGHT[i] : 'slate', cls: 'pt-n' + (got ? ' own' : ' no'), tag: PT.on === p.id && got ? '<em class="cab-on"><img src="assets/ui/kit/i_check.png" alt=""></em>' : got ? '<img class="cab-ok" src="assets/ui/kit/ok_s.png" alt="">' : `%${Math.min(99, Math.floor(p.at()[0] / p.at()[1] * 100))}`, put: box => { const cv = SS.sprites && SS.sprites.alive('m:' + p.id, 'pet', 3); if (cv) box.appendChild(cv); } }; })]],
    view: (id, cheer) => {
      const i = PETS.findIndex(p => p.id === id), p = PETS[i], got = p.ok(), on = PT.on === id && got, [v, n] = p.at();
      const e = SS.el(`<div class="cab-stage l-${got ? PLIGHT[i] : 'slate'} ${got ? '' : 'no'}"><div class="cab-big"></div><div class="cab-info"><b>${got ? p.name : '???'}</b><div class="cab-gives"><span><img src="assets/ui/${p.gives}.png" alt="">${p.txt}</span></div><p>${got ? 'Yanında yürür, her 3 saniyede bir saldırır.' : p.need}</p>
        ${got ? (on ? '<span class="cab-worn"><img src="assets/ui/kit/i_check.png" alt="">Yanında</span>' : '<button class="btn green pt-take">AL</button>') : `<div class="fa-bar"><i style="width:${Math.min(100, v / n * 100).toFixed(1)}%"></i><span>${SS.fmt(Math.min(v, n))} / ${SS.fmt(n)}</span></div>`}</div></div>`);
      const cv = SS.sprites && SS.sprites.alive('m:' + id, 'pet', 5, cheer || 'hop'); if (cv) e.querySelector('.cab-big').appendChild(cv);
      const b = e.querySelector('.pt-take'); if (b) b.onclick = () => { PT.on = id; SS.persist(); SS.sfx('accept', 0); SS.skins.look.p = null; SS.skins.open('p', 'hop'); };
      return e;
    },
  }, 1);

  // ================================================================ weekly challenge
  const RULES = [
    { name: 'Dev Ana', txt: 'Boss 3 kat canlı · 60 saniye', hp: 3, time: 60 },
    { name: 'Kalabalık', txt: 'Boss sürekli asker çağırır', hp: 1.6, sig: ['summon', 'summon'] },
    { name: 'Cam Takım', txt: 'Takım x3 hasar alır, x2 hasar verir', hp: 2, glass: 1 },
    { name: 'Fırtına Gözü', txt: 'Boss %60 hızlı ve hep öfkeli', hp: 1.6, spd: 1.6, rage: 1 },
  ];
  if (!save.week || typeof save.week !== 'object') save.week = {};
  const WK = () => { if (CK.ok && CK.dayOf(save.week.key) < CK.monday()) save.week = { key: weekKey(), tries: 0, done: false }; return save.week; };   // only a later week opens a new chest
  const rule = () => RULES[weekNo() % RULES.length];
  const weekBoss = () => { const keys = Object.keys(SS.BOSSES); return keys[weekNo() % keys.length]; }, weekCharm = () => ['atk', 'gold', 'guard'][weekNo() % 3];
  let glass = false;
  SS.MODS.taken.push(() => glass ? 3 : 1); SS.MODS.dmg.push(() => glass ? 2 : 1);
  function weeklyFight() {
    const w = WK(), r = rule();
    if (w.done) { SS.toast('Bu haftanın meydan okuması tamam'); return; }
    if (w.tries >= 3) { SS.toast('Bu haftaki 3 hak bitti'); return; }
    if (R.mode || R.reborn || (SS.busy && SS.busy()) || !SS.bossAside()) { SS.sfx('no'); SS.toast('Önce bu dövüşü bitir'); return; }   // the stage's own boss steps aside and waits
    if (R.sq && R.sq.ko > 0) { SS.sfx('no'); SS.toast('Takım toparlanıyor…'); return; }
    SS.closePanel(); glass = !!r.glass;
    const key = weekBoss();
    const hp = 10 * Math.pow(1.3, ((save.best || 1) - 1) * 5 + 4) * (SS.earlyHp ? SS.earlyHp(save.best || 1) : 1) * 22 * r.hp;
    const ok = SS.startBoss({ key, hp, time: r.time || 40, rage: !!r.rage, spd: r.spd || 1, sig: r.sig || null, sub: `Haftalık · ${r.name}`, done: won => {
      glass = false;
      if (won) { w.done = true; SS.chest([{ icon: 'gem', label: '40 elmas', apply: () => { save.gems += 40; } }, { icon: 'cm_' + weekCharm(), label: 'Tılsım Sv.2', apply: () => SS.charms && SS.charms.give(weekCharm(), 2) }, { icon: 'ic_scroll', label: '4 parşömen', apply: () => SS.giveScroll(4) }], 'Haftalık sandık'); }
      else SS.banner('MEYDAN OKUMA', `${3 - w.tries} hak kaldı`);
      SS.persist();
    } });
    if (ok === false) { glass = false; SS.toast('Önce bu dövüşü bitir'); return; }   // the fight did not start: no try is spent
    w.tries++; SS.persist();
    SS.banner('HAFTALIK!', r.name + ': ' + r.txt);
  }
  // the week's poster on the Arena's wall (features/survival.js): the boss that waits, its rule, what it leaves, the tries left
  function poster() {
    const w = WK(), r = rule(), key = weekBoss(), fr = SS.sprites && SS.sprites.box(key), u = SS.scene ? SS.scene.unit() : 2, dpr = SS.dpr ? SS.dpr() : 1, off = w.done || w.tries >= 3;
    const c = SS.el(`<div class="ms-note p-b ar-post wk-card ${w.done ? 'fa-done' : ''}"><div class="hp-win"></div><div class="ms-txt"><h4>Haftalık: ${r.name}</h4><p>${r.txt}</p>
      <span class="ar-tries">${[0, 1, 2].map(i => `<i class="${i < 3 - w.tries ? 'on' : ''}"></i>`).join('')}<small>${w.done ? 'Tamamlandı' : `${3 - w.tries} hak`}</small></span></div>
      <div class="ar-get"><span><img src="assets/ui/kit/gem_s.png" alt="">40</span><span><img src="assets/ui/cm_${weekCharm()}.png" alt="">Sv.2</span><span><img src="assets/ui/ic_scroll.png" alt="">4</span></div>
      <button class="btn"></button></div>`), b = c.querySelector('.btn'), held = () => !!(R.mode || R.boss && R.boss.ex);
    if (fr) c.firstChild.appendChild(SS.sprites.alive('b:' + key, 'wall', Math.max(1, Math.floor(Math.min(46 * u / fr[2], 30 * u / fr[3], u) * dpr)) / dpr)).style.left = '50%';
    const paint = () => { b.className = 'btn ' + (off ? 'grey off' : held() ? 'yellow off' : 'yellow'); b.textContent = w.done ? '✓' : held() && R.boss ? 'Boss dövüşü sürüyor' : 'SAVAŞ'; };
    paint(); if (SS.hub) SS.hub.watch(b, held, paint); b.onclick = weeklyFight;
    return c;
  }

  // ================================================================ journey map
  function openMap() {
    SS.openPanel('Yolculuk', 'green', body => {
      const st = save.stage, best = save.best || 1, from = Math.max(1, st - 2), to = st + 9;
      body.appendChild(SS.el(`<div class="tw-head"><div><small>Şu an</small><b>${st}</b></div><div><small>Rekor</small><b>${best}</b></div><div><small>Doğuş</small><b>${save.rebirths || 0}</b></div></div>`));
      if (SS.story) body.appendChild(SS.story.head());
      const path = SS.el('<div class="jm-map"></div>'), nodes = [];
      for (let s = to; s >= from; s--) {
        const b = SS.biomeAt(s), key = SS.bossKeyAt(s);
        const cls = s < st ? 'done' : s === st ? 'cur' : s <= best ? 'seen' : 'new';
        const nd = SS.el(`<div class="jm-node ${cls}"><i class="jm-disc"><img src="assets/ui/boss_${key}.png" alt=""></i><span class="jm-tag"><b>${s}</b><small>${SS.BOSSES[key].name}${s === best && s !== st ? ' · rekor' : ''}</small></span></div>`);
        if (s === st && SS.sprites) { const me = SS.sprites.alive(SS.heroId(0), 'path', 2, 'hop'); me.classList.add('jm-me'); nd.appendChild(me); }
        nodes.push([s, nd]);
      }
      body.appendChild(path); SS.scene.road(path, from, to, nodes);   // the painted road (features/scenes.js)
      const sh = SS.el('<button class="btn yellow wide">PAYLAŞ</button>'); sh.onclick = share; body.appendChild(sh);
    });
  }
  const lbl = document.getElementById('stageLbl');
  if (lbl) { let down = 0; lbl.style.pointerEvents = 'auto'; lbl.addEventListener('pointerdown', () => { down = performance.now(); }); lbl.addEventListener('pointerup', () => { if (performance.now() - down < 500) { SS.sfx('open', 0); openMap(); } }); }

  // ================================================================ share card
  // 216 x 270 art pixels, 5 to one: a lacquer tray in a gold frame; the name on a red band over a window onto the player's
  // own field with the squad in it, and the four records. Drawn on a canvas, so the words are translated here
  async function share() {
    const Q = 5, GW = 216, GH = 270, cv = document.createElement('canvas'); cv.width = GW * Q; cv.height = GH * Q;
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.scale(Q, Q);
    const T = x => SS.t ? SS.t(x) : x, INK = '#10111c', COT = '#fdf3dc', C = { n0: '#171a27', n2: '#2a3046', gold: '#ffc53d', dim: '#aeb9d3' }, METAL = ['#ffe58c', '#e8a12c', '#96580f'], LACQ = ['#5b678f', '#3b4462', '#1b1f2e'];
    try { await Promise.all([document.fonts.load('700 50px Shinobi', 'SQUAD Жй'), document.fonts.load('400 50px Shinobi', 'SQUAD Жй')]); } catch (e) { /* fallback font */ }
    const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    // the frame of the menus (ui/hud.css): the line with round corners, a ring lit from above, the face
    const frame = (x, y, w, h, f, [hi, mid, lo]) => { box(x + 2, y, w - 4, h, INK); box(x + 1, y + 1, w - 2, h - 2, INK); box(x, y + 2, w, h - 4, INK); box(x + 2, y + 1, w - 4, 1, hi); box(x + 2, y + h - 2, w - 4, 1, lo); box(x + 1, y + 2, 1, h - 4, mid); box(x + w - 2, y + 2, 1, h - 4, mid); box(x + 2, y + 2, w - 4, h - 4, f); };
    // a line of words, n art pixels to a drawn one; it steps down a size when it would not fit
    const words = (s, x, y, n, c, max, bold = true, edge) => {
      let px = n * 10; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      for (;;) { g.font = `${bold ? 700 : 400} ${px}px Shinobi, monospace`; if (g.measureText(s).width <= max || px <= 6) break; px -= 2; }
      if (edge) { g.fillStyle = edge; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, 1], [1, 1], [0, 2]]) g.fillText(s, x + a, y + b); }
      g.fillStyle = c; g.fillText(s, x, y);
    };
    box(0, 0, GW, GH, INK); frame(2, 2, GW - 4, GH - 4, C.n0, METAL); frame(9, 34, GW - 18, 130, INK, LACQ);
    // the window: this player's own region, trees at its sides, the squad on the path
    const wx = 11, wy = 36, ww = GW - 22, wh = 126, b = SS.biome(), A = SS.AF, at = SS.atlasImg;
    const put = (n, x, y, k = 1, flip) => { const f = A[n]; if (!f) return; const w = f[2] * k, h = f[3] * k; g.save(); g.translate(Math.round(x), 0); if (flip) g.scale(-1, 1); g.drawImage(at, f[0], f[1], f[2], f[3], -Math.round(w / 2), Math.round(y - h), w, h); g.restore(); };
    g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
    const wd = SS.paintGround(g, SS.BIOMES.indexOf(b), wx, wy, ww, wh, 1, GW / 2);
    if (wd.ready) for (const [n, x, y, flip] of [[wd.d.edge[0], wx + 6, wy + 78], [wd.d.edge[1], wx + ww - 6, wy + 88, 1], [wd.d.rare[0], wx + 40, wy + 104], [wd.d.edge[2], wx + 2, wy + 150], [wd.d.edge[3], wx + ww - 2, wy + 156, 1]]) { const f = wd.d.frames[n]; g.save(); g.translate(x, y - f[5]); if (flip) g.scale(-1, 1); g.drawImage(wd.sheet, f[0], f[1], f[2], f[3], -f[4], 0, f[2], f[3]); g.restore(); }
    const sh = g.createLinearGradient(0, wy, 0, wy + wh); sh.addColorStop(0, 'rgba(16,17,28,.5)'); sh.addColorStop(0.45, 'rgba(16,17,28,0)'); g.fillStyle = sh; g.fillRect(wx, wy, ww, wh);
    const team = [...R.heroes].sort((x, y) => x.slot - y.slot), n = team.length;
    // the captain in front, twice the size of a mate; the mates half a step behind him
    team.map((h, i) => ({ h, i })).sort((x, y) => y.i - x.i).forEach(({ h, i }) => {
      const k = i ? 3 : 4, side = i % 2 ? -1 : 1, x = GW / 2 + (i ? side * (44 + 34 * Math.floor((i - 1) / 2)) : 0), y = wy + (i ? 98 : 114);
      g.fillStyle = 'rgba(16,17,28,.38)'; g.beginPath(); g.ellipse(x, y - 2, 6.4 * k, 2.1 * k, 0, 0, Math.PI * 2); g.fill(); put(`h_${h.id}_d0`, x, y, k);
    });
    if (n && SS.save.pet && SS.save.pet.on) put(`m_${SS.save.pet.on}_d0`, GW / 2 + 26, wy + 122, 2);
    g.restore();
    words(`${T(b.name)} · ${save.stage}-${save.sub}`, GW / 2, wy + wh - 5, 1, COT, ww - 16, true, INK);
    // the red band between gold edges, the name on it
    [INK, '#ffd769', '#b8741f', INK, '#c23a44'].forEach((c, i) => box(4, 8 + i, GW - 8, 1, c)); box(4, 13, GW - 8, 22, '#8c1c2c'); ['#5c1220', INK, '#ffd769', '#b8741f', INK].forEach((c, i) => box(4, 35 + i, GW - 8, 1, c));
    words('SHURIKEN SQUAD', GW / 2, 31, 2, '#ffd769', GW - 30, true, INK);
    // four records
    const rows = [['En yüksek bölüm', save.best || 1], ['Kule katı', (save.tower && save.tower.best) || 0], ['Arena rekoru', (save.surv && save.surv.best) || 0], ['Doğuş', save.rebirths || 0]];
    rows.forEach(([a, v], i) => {
      const w = 95, h = 36, x = 11 + (i % 2) * 99, y = 170 + (i >> 1) * 40; frame(x, y, w, h, i ? C.n2 : '#4b3b22', i ? LACQ : METAL);
      words(T(a), x + w / 2, y + 13, 1, C.dim, w - 12, false); words(String(v), x + w / 2, y + 31, 2, i ? COT : C.gold, w - 14, true, INK);
    });
    words(T('Takımımı geçebilir misin?'), GW / 2, GH - 9, 1, C.gold, GW - 30, true, INK);
    const show = () => SS.openPanel('Paylaşım kartı', 'yellow', body => { cv.className = 'jm-card'; body.appendChild(cv); body.appendChild(SS.el('<p class="big-note">Ekran görüntüsü alıp paylaşabilirsin.</p>')); });
    try { cv.toBlob(async blob => {
      const file = blob && new File([blob], 'shuriken-squad.png', { type: 'image/png' });
      try { if (file && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Shuriken Squad', text: `Shuriken Squad · ${T('En yüksek bölüm')}: ${save.best || 1}` }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      let url = ''; try { url = cv.toDataURL('image/png'); } catch (e) { show(); return; }
      SS.openPanel('Paylaşım kartı', 'yellow', body => { body.appendChild(SS.el(`<img class="jm-card" src="${url}" alt="Paylaşım kartı">`)); body.appendChild(SS.el('<p class="big-note">Görsele uzun basıp kaydedebilir ya da paylaşabilirsin.</p>')); });
    }, 'image/png'); } catch (e) { show(); }   // a file:// page cannot export the canvas: show it instead
  }
  SS.journey = { openMap, share, weeklyFight, poster, PETS };
})();

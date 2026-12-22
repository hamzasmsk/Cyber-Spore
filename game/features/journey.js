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
  const PETS = [
    { id: 'Slime3', name: 'Balçık', txt: '+%10 altın', need: 'Bölüm 10\'a ulaş', ok: () => (save.best || 1) >= 10, mod: ['money', 1.1] },
    { id: 'Butterfly', name: 'Kelebek', txt: '+%3 kritik şansı', need: 'Kule 10. kat', ok: () => ((save.tower && save.tower.best) || 0) >= 10, mod: ['crit', 0.03] },
    { id: 'Racoon', name: 'Rakun', txt: '+%3 hazine canavarı şansı', need: 'Arena rekoru 150', ok: () => ((save.surv && save.surv.best) || 0) >= 150, mod: ['treasure', 0.03] },
    { id: 'Mole', name: 'Köstebek', txt: '+%10 hasar', need: '3 Doğuş', ok: () => (save.rebirths || 0) >= 3, mod: ['dmg', 1.1] },
    { id: 'Eye', name: 'Göz', txt: '+%8 boss hasarı', need: '10 başarım kademesi', ok: () => Object.values(save.ach || {}).reduce((a, b) => a + b, 0) >= 10, mod: ['boss', 1.08] },
  ];
  if (!save.pet || typeof save.pet !== 'object') save.pet = { on: '', seen: {} };
  const PT = save.pet;
  const pet = () => PETS.find(p => p.id === PT.on && p.ok());
  for (const k of ['money', 'dmg', 'boss']) SS.MODS[k].push(() => { const p = pet(); return p && p.mod[0] === k ? p.mod[1] : 1; });
  for (const k of ['crit', 'treasure']) SS.MODS[k].push(() => { const p = pet(); return p && p.mod[0] === k ? p.mod[1] : 0; });
  const P0 = { x: 0, y: 0, atkT: 3, dir: 'u', anim: 0, hop: 0 };
  setInterval(() => {   // newly earned pets: tell once
    for (const p of PETS) if (p.ok() && !PT.seen[p.id]) { PT.seen[p.id] = 1; if (!PT.on) PT.on = p.id; SS.persist(); SS.toast(`Yeni yoldaş: ${p.name}! (Kostüm panelinde)`); }
  }, 3000);
  SS.HOOKS.update.push(dt => {
    const p = pet(), L = SS.leader; if (!p || !L) return;
    const tx = L.x + 26 * SS.U, ty = L.y + 18 * SS.U, d = Math.hypot(tx - P0.x, ty - P0.y);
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
  // pets section inside the Kostüm panel
  new MutationObserver(() => {
    if (document.getElementById('pTitle').dataset.k !== 'Kostüm') return;
    const root = document.querySelector('#pBody .fb-skins'); if (!root || root.querySelector('.pt-sec')) return;
    root.appendChild(SS.el('<h3 class="fb-sec pt-sec"><img src="assets/ui/ic_paw.png" alt="">Yoldaşlar</h3>'));
    for (const p of PETS) {
      const got = p.ok(), on = PT.on === p.id && got;
      const r = SS.el(`<div class="row-card ${on ? 'cur' : ''} ${got ? '' : 'lock'}"><div class="ico face"><img src="assets/ui/mon_${p.id}.png" alt=""></div><div class="info"><h4>${p.name}</h4><p>${p.txt} · düşmanlara saldırır${got ? '' : ` · <b>${p.need}</b>`}</p></div>
        ${on ? '<button class="btn grey off">YANINDA</button>' : got ? '<button class="btn green">AL</button>' : '<button class="btn grey off"><img src="assets/ui/lock.png" alt=""></button>'}</div>`);
      if (got && !on) r.querySelector('.btn').onclick = () => { PT.on = p.id; SS.persist(); SS.sfx('accept', 0); SS.closePanel(); setTimeout(() => document.querySelector('#skinBtn') && document.querySelector('#skinBtn').click(), 120); };
      root.appendChild(r);
    }
  }).observe(document.getElementById('pBody'), { childList: true });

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
  let glass = false;
  SS.MODS.taken.push(() => glass ? 3 : 1); SS.MODS.dmg.push(() => glass ? 2 : 1);
  function weeklyFight() {
    const w = WK(), r = rule();
    if (w.done) { SS.toast('Bu haftanın meydan okuması tamam'); return; }
    if (w.tries >= 3) { SS.toast('Bu haftaki 3 hak bitti'); return; }
    if (R.boss || R.mode || (SS.busy && SS.busy())) { SS.toast('Önce bu dövüşü bitir'); return; }
    SS.closePanel(); glass = !!r.glass;
    const keys = Object.keys(SS.BOSSES), key = keys[weekNo() % keys.length];
    const hp = 10 * Math.pow(1.3, ((save.best || 1) - 1) * 5 + 4) * (SS.earlyHp ? SS.earlyHp(save.best || 1) : 1) * 22 * r.hp;
    const ok = SS.startBoss({ key, hp, time: r.time || 40, rage: !!r.rage, spd: r.spd || 1, sig: r.sig || null, sub: `Haftalık · ${r.name}`, done: won => {
      glass = false;
      if (won) { w.done = true; SS.chest([{ icon: 'gem', label: '40 elmas', apply: () => { save.gems += 40; } }, { icon: 'ic_amulet', label: 'Tılsım Sv.2', apply: () => SS.charms && SS.charms.give(['atk', 'gold', 'guard'][weekNo() % 3], 2) }, { icon: 'ic_scroll', label: '4 parşömen', apply: () => SS.giveScroll(4) }], 'Haftalık sandık'); }
      else SS.banner('MEYDAN OKUMA', `${3 - w.tries} hak kaldı`);
      SS.persist();
    } });
    if (ok === false) { glass = false; SS.toast('Önce bu dövüşü bitir'); return; }   // the fight did not start: no try is spent
    w.tries++; SS.persist();
    SS.banner('HAFTALIK!', r.name + ': ' + r.txt);
  }
  // weekly card inside the Arena tab
  new MutationObserver(() => {
    if (document.getElementById('pTitle').dataset.k !== 'Arena') return;
    const body = document.getElementById('pBody'); if (body.querySelector('.wk-card')) return;
    const w = WK(), r = rule();
    const c = SS.el(`<div class="row-card wk-card ${w.done ? 'done' : ''}"><div class="ico tile"><img src="assets/ui/ic_week.png" alt=""></div><div class="info"><h4>Haftalık: ${r.name}</h4><p>${r.txt} · ${w.done ? '<b>Tamamlandı</b>' : `${3 - w.tries} hak`}</p></div><button class="btn ${w.done || w.tries >= 3 ? 'grey off' : 'yellow'}">${w.done ? '✓' : 'SAVAŞ'}</button></div>`);
    c.querySelector('.btn').onclick = () => { if (!w.done && w.tries < 3) weeklyFight(); };
    body.appendChild(c);
  }).observe(document.getElementById('pBody'), { childList: true });

  // ================================================================ journey map
  function openMap() {
    SS.openPanel('Yolculuk', 'green', body => {
      const st = save.stage, best = save.best || 1, from = Math.max(1, st - 2), to = st + 9;
      body.appendChild(SS.el(`<div class="tw-head"><div><small>Şu an</small><b>${st}</b></div><div><small>Rekor</small><b>${best}</b></div><div><small>Doğuş</small><b>${save.rebirths || 0}</b></div></div>`));
      const path = SS.el('<div class="jm-path"></div>');
      for (let s = to; s >= from; s--) {
        const b = SS.biomeAt(s), key = SS.bossKeyAt(s);
        const cls = s < st ? 'done' : s === st ? 'cur' : s <= best ? 'seen' : 'new';
        path.appendChild(SS.el(`<div class="jm-node ${cls} g-${b.ground}"><b>${s}</b><img src="assets/ui/boss_${key}.png" alt=""><span>${b.name}<small>${SS.BOSSES[key].name}${s === best && s !== st ? ' · rekor' : ''}</small></span>${s === st ? '<i class="jm-you">SEN</i>' : ''}</div>`));
      }
      body.appendChild(path);
      const sh = SS.el('<button class="btn yellow wide">PAYLAŞ</button>'); sh.onclick = share; body.appendChild(sh);
    });
    const c = document.querySelector('#pBody .jm-node.cur'); if (c) c.scrollIntoView({ block: 'center' });
  }
  const lbl = document.getElementById('stageLbl');
  if (lbl) { let down = 0; lbl.style.pointerEvents = 'auto'; lbl.addEventListener('pointerdown', () => { down = performance.now(); }); lbl.addEventListener('pointerup', () => { if (performance.now() - down < 500) { SS.sfx('open', 0); openMap(); } }); }

  // ================================================================ share card
  // 216 x 270 art pixels, 5 to one: a noren with the name over a window onto the player's own field, the squad in it, and
  // the four records on dyed patches. The picture is drawn on a canvas, so the words are translated here
  async function share() {
    const Q = 5, GW = 216, GH = 270, cv = document.createElement('canvas'); cv.width = GW * Q; cv.height = GH * Q;
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.scale(Q, Q);
    const T = x => SS.t ? SS.t(x) : x, INK = '#0b1322', COT = '#f7f0dd', C = { n1: '#14213a', n2: '#1d3155', n3: '#2a4874', red: '#d5434d', red2: '#9c2b39', gold: '#f6bd3f', kaki: '#ee7a33', dim: '#a9bdd0' };
    const pic = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
    const [wave, weave] = await Promise.all([pic('assets/ui/kit/sashiko_wave.png'), pic('assets/ui/kit/weave.png')]);
    try { await Promise.all([document.fonts.load('700 50px Shinobi', 'SQUAD Жй'), document.fonts.load('400 50px Shinobi', 'SQUAD Жй')]); } catch (e) { /* fallback font */ }
    const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const tile = (im, x, y, w, h) => { if (!im) return; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let yy = y; yy < y + h; yy += im.height) for (let xx = x; xx < x + w; xx += im.width) g.drawImage(im, xx, yy); g.restore(); };
    const stitch = (x, y, w, h, c) => { for (let i = 0; i + 3 < w; i += 6) { box(x + i, y, 4, 1, c); box(x + i, y + h - 1, 4, 1, c); } for (let i = 3; i + 3 < h; i += 6) { box(x, y + i, 1, 4, c); box(x + w - 1, y + i, 1, 4, c); } };
    // a line of words, n art pixels to a drawn one; it steps down a size when it would not fit
    const words = (s, x, y, n, c, max, bold = true, edge) => {
      let px = n * 10; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      for (;;) { g.font = `${bold ? 700 : 400} ${px}px Shinobi, monospace`; if (g.measureText(s).width <= max || px <= 6) break; px -= 2; }
      if (edge) { g.fillStyle = edge; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, 1], [1, 1], [0, 2]]) g.fillText(s, x + a, y + b); }
      g.fillStyle = c; g.fillText(s, x, y);
    };
    box(0, 0, GW, GH, C.n1); tile(wave, 0, 0, GW, GH); tile(weave, 0, 0, GW, GH); stitch(4, 4, GW - 8, GH - 8, COT);
    // the window: this player's own region, trees at its sides, the squad on the path
    const wx = 11, wy = 34, ww = GW - 22, wh = 128, b = SS.biome(), A = SS.AF, at = SS.atlasImg;
    const put = (n, x, y, k = 1, flip) => { const f = A[n]; if (!f) return; const w = f[2] * k, h = f[3] * k; g.save(); g.translate(Math.round(x), 0); if (flip) g.scale(-1, 1); g.drawImage(at, f[0], f[1], f[2], f[3], -Math.round(w / 2), Math.round(y - h), w, h); g.restore(); };
    g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip();
    for (let r = 0; r * 16 < wh; r++) for (let q = 0; q * 16 < ww + 16; q++) { const k = q - 5, f = A[`t_${b.ground}_${k === 0 ? 'pl' : k === 1 ? 'pc' : k === 2 ? 'pr' : (r * 7 + q * 5) % 6 ? 'fill' : 'd' + (1 + (r + q) % 4)}`]; if (f) g.drawImage(at, f[0], f[1], 16, 16, wx + q * 16 - 7, wy + r * 16, 16, 16); }
    b.edge.slice(0, 4).forEach((n, i) => put('d_' + n, i % 2 ? wx + ww - 6 : wx + 8, wy + 46 + i * 24)); b.small.slice(0, 4).forEach((n, i) => put('d_' + n, i % 2 ? wx + ww - 46 : wx + 44, wy + 24 + i * 12));
    const sh = g.createLinearGradient(0, wy, 0, wy + wh); sh.addColorStop(0, 'rgba(11,19,34,.5)'); sh.addColorStop(0.45, 'rgba(11,19,34,0)'); g.fillStyle = sh; g.fillRect(wx, wy, ww, wh);
    const team = [...R.heroes].sort((x, y) => x.slot - y.slot), n = team.length;
    // the captain in front, twice the size of a mate; the mates half a step behind him
    team.map((h, i) => ({ h, i })).sort((x, y) => y.i - x.i).forEach(({ h, i }) => {
      const k = i ? 3 : 4, side = i % 2 ? -1 : 1, x = GW / 2 + (i ? side * (44 + 34 * Math.floor((i - 1) / 2)) : 0), y = wy + (i ? 98 : 114);
      g.fillStyle = 'rgba(11,19,34,.38)'; g.beginPath(); g.ellipse(x, y - 2, 6.4 * k, 2.1 * k, 0, 0, Math.PI * 2); g.fill(); put(`h_${h.id}_d0`, x, y, k);
    });
    if (n && SS.save.pet && SS.save.pet.on) put(`m_${SS.save.pet.on}_d0`, GW / 2 + 26, wy + 122, 2);
    g.restore(); g.fillStyle = INK; for (const r of [[wx - 1, wy - 1, ww + 2, 1], [wx - 1, wy + wh, ww + 2, 1], [wx - 1, wy, 1, wh], [wx + ww, wy, 1, wh]]) g.fillRect(...r);
    words(`${T(b.name)} · ${save.stage}-${save.sub}`, GW / 2, wy + wh - 5, 1, COT, ww - 16, true, INK);
    // the pole and the name on its cloth
    box(6, 10, GW - 12, 5, INK); box(6, 11, GW - 12, 3, '#a86b3c'); box(6, 11, GW - 12, 1, '#d39a63'); for (const x of [6, GW - 11]) { box(x, 9, 5, 7, INK); box(x + 1, 10, 3, 5, C.gold); }
    box(12, 14, GW - 24, 30, INK); box(13, 14, GW - 26, 28, C.red); tile(weave, 13, 14, GW - 26, 28); box(13, 14, GW - 26, 2, C.red2); box(13, 39, GW - 26, 3, C.red2); for (let x = 16; x < GW - 18; x += 6) box(x, 37, 4, 1, COT);
    for (const x of [GW / 2 - 34, GW / 2 + 33]) { box(x, 38, 1, 6, INK); }
    words('SHURIKEN SQUAD', GW / 2, 33, 2, COT, GW - 34, true, INK);
    // four records
    const rows = [['En yüksek bölüm', save.best || 1], ['Kule katı', (save.tower && save.tower.best) || 0], ['Arena rekoru', (save.surv && save.surv.best) || 0], ['Doğuş', save.rebirths || 0]];
    rows.forEach(([a, v], i) => {
      const w = 95, h = 36, x = 11 + (i % 2) * 99, y = 170 + (i >> 1) * 40; box(x, y, w, h, INK); box(x + 1, y + 1, w - 2, h - 2, i % 3 ? C.n2 : C.n3); tile(weave, x + 1, y + 1, w - 2, h - 2); stitch(x + 3, y + 3, w - 6, h - 6, 'rgba(247,240,221,.55)');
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
  SS.journey = { openMap, share, weeklyFight, PETS };
})();

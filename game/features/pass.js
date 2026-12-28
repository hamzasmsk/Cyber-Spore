/* Shuriken Squad feature: "Ninja Yolu" — 28-day season pass.
   - 30 levels, each with a free and a premium reward drawn from every reward type in the game: gems, gold,
     x2 power, rapid fire, treasure hunter, Yıldız Taşı (weapon star), 
     Boss Bileti (+15 s without an ad), mine chests, and the season's exclusive costumes and shot trails.
   - Milestone chests every 5 levels; after level 30 a bonus chest every 600 XP. Level = 450 XP.
   - Daily and weekly pass tasks give XP; levels can be skipped with gems, each one dearer than the last.
   - Premium (one purchase per season) pays out every level already reached; Premium+ also adds 10 levels.
   - Seasons rotate through 4 themes, each with its own pair of costumes and trails. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) { console.warn('pass: SS missing'); return; }
  const save = SS.save, DAY = 864e5, SEASON_DAYS = 28, LEVELS = 30, XP_PER = 450, BONUS_XP = 600;
  // gems for the step from level L to the next: every level is dearer than the one before (all thirty: 5850), and
  // always more than the gems its two rewards give back, so the path cannot pay for itself
  const skipGems = L => 50 + 10 * L;
  const EPOCH = Date.UTC(2026, 0, 5), CK = SS.clock;
  const seasonNo = () => Math.floor((SS.now() - EPOCH) / (SEASON_DAYS * DAY)) + 1;
  const seasonEnd = () => EPOCH + st().season * SEASON_DAYS * DAY;
  // the number players see counts from the game's launch (season 12 of the calendar above is "Sezon 1")
  const SHOWN0 = 11, shownNo = n => Math.max(1, n - SHOWN0);

  // ---------------- cosmetics: season-exclusive costumes and shot trails
  const SKINS = {
    NinjaMageBlack: { name: 'Kara Büyücü', bonus: { dmg: 1.08, rate: 1.04 }, desc: '+%8 hasar · +%4 atış hızı' },
    Master: { name: 'Usta', bonus: { dmg: 1.08, money: 1.05 }, desc: '+%8 hasar · +%5 altın' },
    NinjaEskimo: { name: 'Kar Ninjası', bonus: { rate: 1.08 }, desc: '+%8 atış hızı' },
    Tengu: { name: 'Tengu', bonus: { dmg: 1.12 }, desc: '+%12 hasar' },
    MaskRacoon: { name: 'Rakun Maske', bonus: { money: 1.12 }, desc: '+%12 altın' },
    SamuraiRed: { name: 'Kızıl Samuray', bonus: { dmg: 1.1, rate: 1.03 }, desc: '+%10 hasar · +%3 atış hızı' },
    NinjaDark: { name: 'Gölge Ninja', bonus: { rate: 1.1 }, desc: '+%10 atış hızı' },
    Vampire: { name: 'Vampir', bonus: { dmg: 1.08, money: 1.08 }, desc: '+%8 hasar · +%8 altın' },
  };
  const TRAILS = {
    gold: { name: 'Altın İz', col: '#ffe18d' }, magic: { name: 'Büyü İzi', col: '#d3a2c0' }, fire: { name: 'Alev İzi', col: '#ff9554' },
    ice: { name: 'Buz İzi', col: '#8feff1' }, leaf: { name: 'Yaprak İzi', col: '#adbc3a' }, ink: { name: 'Gölge İzi', col: '#8d977f' },
  };
  const THEMES = [
    { name: 'Kızıl Ay', skins: ['NinjaMageBlack', 'Master'], trails: ['fire', 'magic'], col: 'red' },
    { name: 'Buz Fırtınası', skins: ['NinjaEskimo', 'Tengu'], trails: ['ice', 'gold'], col: 'blue' },
    { name: 'Bambu Ruhu', skins: ['MaskRacoon', 'SamuraiRed'], trails: ['leaf', 'gold'], col: 'green' },
    { name: 'Gölge Dansı', skins: ['NinjaDark', 'Vampire'], trails: ['ink', 'magic'], col: 'purple' },
  ];
  const themeOf = n => THEMES[(n - 1) % THEMES.length], theme = () => themeOf(st().season);
  // costumes join the Kostüm list (marked as pass-only, so they cannot be bought with gems)
  if (SS.skins && SS.skins.SKINS) for (const [id, d] of Object.entries(SKINS)) {
    const ex = SS.skins.byId(id);
    if (ex) ex.pass = true; else SS.skins.SKINS.push({ id, name: d.name, cost: 0, pass: true, bonus: d.bonus, desc: d.desc });
  }
  if (!save.cos || typeof save.cos !== 'object') save.cos = {};
  if (!save.cos.trails || typeof save.cos.trails !== 'object') save.cos.trails = {};
  if (!save.inv || typeof save.inv !== 'object') save.inv = {};
  for (const k of ['star', 'ticket']) if (!(save.inv[k] >= 0)) save.inv[k] = 0;
  if (save.inv.storm > 0) { save.gems += save.inv.storm * 5; } delete save.inv.storm;   // Fırtına was removed: charms become gems

  // ---------------- reward tables (premium uses the season's two costumes [A at 15, B at 30] and trails [5, 20])
  const C = (o, chest) => Object.assign({ chest: !!chest }, o);
  const FREE = [null,
    { goldMin: 10 }, { gems: 5 }, { rapidMin: 15 }, { goldMin: 15 }, C({ gems: 15, ticket: 1 }, 1),
    { ticket: 1 }, { goldMin: 20 }, { gems: 5 }, { boostMin: 15 }, C({ gems: 20, star: 1 }, 1),
    { goldMin: 25 }, { gems: 8 }, { rapidMin: 15 }, { goldMin: 30 }, C({ gems: 25, ticket: 1 }, 1),
    { ticket: 1 }, { gems: 8 }, { goldMin: 40 }, { treasureMin: 20 }, C({ gems: 30, star: 1 }, 1),
    { goldMin: 45 }, { gems: 10 }, { rapidMin: 15 }, { goldMin: 60 }, C({ gems: 35, ticket: 2 }, 1),
    { ticket: 1 }, { gems: 10 }, { goldMin: 90 }, { mineH: 8 }, C({ gems: 50, star: 1 }, 1)];
  const PREM = [null,
    { gems: 20 }, { rapidMin: 15 }, { goldMin: 30 }, { ticket: 1 }, C({ trail: 0, gems: 20 }, 1),
    { gems: 30 }, { boostMin: 30 }, { star: 1 }, { rapidMin: 30 }, C({ gems: 60, rapidMin: 30 }, 1),
    { treasureMin: 30 }, { ticket: 2 }, { goldMin: 60 }, { star: 1 }, C({ skin: 0, gems: 40 }, 1),
    { gems: 40 }, { boostMin: 60 }, { rapidMin: 45 }, { star: 1 }, C({ trail: 1, gems: 50 }, 1),
    { gems: 40 }, { ticket: 2 }, { mineH: 8 }, { star: 2 }, C({ gems: 80, boostMin: 60 }, 1),
    { boostMin: 120 }, { rapidMin: 45 }, { star: 2 }, { gems: 100 }, C({ skin: 1, gems: 150, star: 2 }, 1)];
  const resolve = (r, t = theme()) => { const o = Object.assign({}, r); if ('skin' in r) o.skin = t.skins[r.skin]; if ('trail' in r) o.trail = t.trails[r.trail]; return o; };

  // label, icon and rarity of a reward
  const PARTS = [
    ['skin', r => SKINS[r.skin] ? SKINS[r.skin].name : 'Kostüm', r => `face_${r.skin}.png`, 'epic'],
    ['trail', r => TRAILS[r.trail].name, r => `trail_${r.trail}.png`, 'rare'],
    ['star', r => `${r.star} Yıldız Taşı`, () => 'ic_starstone.png', 'rare'],
    ['ticket', r => `${r.ticket} Boss Bileti`, () => 'ic_ticket.png', ''],
    ['gems', r => `${r.gems} elmas`, () => 'gem.png', ''],
    ['boostMin', r => `${r.boostMin >= 60 ? r.boostMin / 60 + ' sa' : r.boostMin + ' dk'} x2 güç`, () => 'ic_boost.png', ''],
    ['rapidMin', r => `${r.rapidMin} dk hızlı ateş`, () => 'ic_rapid.png', ''],
    ['treasureMin', r => `${r.treasureMin} dk hazine avcısı`, () => 'ic_treasure.png', ''],
    ['mineH', r => `${r.mineH} sa maden sandığı`, () => 'ic_mine.png', ''],
    ['goldMin', r => `${r.goldMin} dk altın`, () => 'coin.png', ''],
  ];
  const describe = r => {
    const ks = PARTS.filter(p => r[p[0]] !== undefined);
    return { label: ks.map(p => p[1](r)).join(' + '), icon: r.chest && !r.skin && !r.trail ? 'chest.png' : ks.length ? ks[0][2](r) : 'gem.png', rarity: (ks.find(p => p[3]) || [0, 0, 0, ''])[3] };
  };

  function give(r, quiet) {   // quiet: several at once (the end of a season), no banner for each
    const b = save.boost = save.boost || {}, now = SS.now();
    if (r.gems) save.gems += r.gems;
    if (r.goldMin) { const inc = SS.shop ? SS.shop.income() : 1; SS.addMoney(inc * r.goldMin * 60, SS.W / 2, SS.H / 2, 10); }
    if (r.boostMin) { b.adEnd = Math.max(now, b.adEnd || 0) + r.boostMin * 60000; b.adCd = Math.max(b.adCd || 0, b.adEnd); }
    if (r.rapidMin) b.rateEnd = Math.max(now, b.rateEnd || 0) + r.rapidMin * 60000;
    if (r.treasureMin) b.treasureEnd = Math.max(now, b.treasureEnd || 0) + r.treasureMin * 60000;
    if (r.mineH && SS.mine) save.gems += Math.floor(SS.mine.perHour((save.mine && save.mine.lv) || 1) * r.mineH);
    if (r.star) save.inv.star += r.star;
    if (r.ticket) save.inv.ticket += r.ticket;
    if (r.skin) { save.skins = save.skins || {}; save.skins.owned = save.skins.owned || {}; save.skins.owned[r.skin] = true; if (!quiet) SS.banner('YENİ KOSTÜM!', (SKINS[r.skin] || {}).name || r.skin, 'win'); }
    if (r.trail) { save.cos.trails[r.trail] = true; if (!save.cos.trail) save.cos.trail = r.trail; if (!quiet) SS.toast(`${TRAILS[r.trail].name} açıldı · Kostüm panelinden tak`); }
  }

  // ---------------- state, XP and tasks
  const today = () => CK.dayStr();
  const DAILY = [
    { id: 'd_kill', text: 'Düşman yen', goal: 600, xp: 100, ev: 'kill' }, { id: 'd_boss', text: 'Boss yen', goal: 1, xp: 120, ev: 'boss' },
    { id: 'd_elite', text: 'Elit düşman yen', goal: 30, xp: 80, ev: 'elite' }, { id: 'd_tre', text: 'Hazine canavarı yakala', goal: 1, xp: 80, ev: 'treasure' },
    { id: 'd_buy', text: 'Geliştirme al', goal: 25, xp: 60, ev: 'buy' },
  ];
  const WEEKLY = [
    { id: 'w_kill', text: 'Düşman yen', goal: 8000, xp: 400, ev: 'kill' }, { id: 'w_boss', text: 'Boss yen', goal: 15, xp: 500, ev: 'boss' },
    { id: 'w_tre', text: 'Hazine canavarı yakala', goal: 5, xp: 300, ev: 'treasure' }, { id: 'w_star', text: 'Silah yıldızı yükselt', goal: 2, xp: 300, ev: 'star' },
    { id: 'w_reb', text: 'Yeniden doğ', goal: 1, xp: 400, ev: 'rebirth' },
  ];
  const fresh = n => ({ season: n, xp: 0, free: {}, prem: {}, premium: false, login: '', bonus: 0 });
  // a season is over: every reward reached but not taken comes by itself (they used to vanish, bought ones too)
  function settle(o) {
    const L = Math.min(LEVELS, Math.floor(o.xp / XP_PER)), t = themeOf(o.season); let n = 0;
    o.free = o.free || {}; o.prem = o.prem || {};
    for (let l = 1; l <= L; l++) {
      if (!o.free[l]) { o.free[l] = 1; give(resolve(FREE[l], t), true); n++; }
      if (o.premium && !o.prem[l]) { o.prem[l] = 1; give(resolve(PREM[l], t), true); n++; }
    }
    for (let k = Math.max(0, Math.floor((o.xp - LEVELS * XP_PER) / BONUS_XP)) - (o.bonus || 0); k > 0; k--) { o.bonus = (o.bonus || 0) + 1; give(o.premium ? { gems: 35, rapidMin: 15 } : { gems: 10 }, true); n++; }
    if (!n) return;
    const tell = () => { SS.banner('SEZON BİTTİ', `Almadığın ${n} ödül hesabına eklendi`, 'win'); SS.sfx('bonus', 0); };
    if (SS.flow) SS.flow.request('season', tell, 2, false); else setTimeout(tell, 3000);
  }
  function st() {
    let s = save.pass;
    if (!s || typeof s !== 'object' || !(s.season > 0)) s = save.pass = fresh(seasonNo());
    if (CK.ok) {
      const n = seasonNo(), old = save.passOld;
      if (n > s.season) { settle(s); delete s.tasks; delete s.week; save.passOld = s; s = save.pass = fresh(n); SS.persist(); }   // only a LATER season starts a new path
      else if (n < s.season && old && old.season === n) { old.premium = old.premium || s.premium; s = save.pass = old; delete save.passOld; }   // the phone's date had been ahead: back to the path that was running
    }
    // the ad-free build sells nothing, so the premium path is open to everyone (no locked rewards nobody can get)
    if (!s.premium && SS.mon && SS.mon.mode === 'free') s.premium = true;
    if (!s.tasks || SS.newDay(s.tasks.day)) {   // 3 daily tasks, rotated by date
      const seed = [...today()].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7), pick = DAILY.slice().sort((a, b) => ((a.id.length * 7 + seed) % 5) - ((b.id.length * 3 + seed) % 5)).slice(0, 3);
      s.tasks = { day: today(), list: pick.map(t => ({ id: t.id, n: 0, done: false })) };
    }
    if (!s.week || CK.ok && CK.dayOf(s.week.key) < CK.monday()) s.week = { key: CK.dayStr(CK.monday()), list: WEEKLY.map(t => ({ id: t.id, n: 0, done: false })) };
    return s;
  }
  const def = id => DAILY.concat(WEEKLY).find(t => t.id === id);
  const level = () => Math.min(LEVELS, Math.floor(st().xp / XP_PER));
  function addXp(n) {
    const s = st(), before = level(); s.xp += n;
    if (level() > before) { SS.toast(`Ninja Yolu seviye ${level()}!`); SS.sfx('bonus', 0); }
    paintDot();
  }
  function progress(ev, k = 1) {
    const s = st(); let changed = false;
    for (const t of s.tasks.list.concat(s.week.list)) { const d = def(t.id); if (d && d.ev === ev && !t.done && t.n < d.goal) { t.n = Math.min(d.goal, t.n + k); changed = true; } }
    if (changed) paintDot();
  }
  // XP from playing is capped per day (80 from enemies, 8 bosses x 15), so the season is a month of visits, not
  // an afternoon: a daily player finishes level 30 around day 17-22 of 28, a casual one reaches ~18-24
  const KILL_CAP = 80, BOSS_XP = 15, BOSS_CAP = 8;
  const dayCap = () => { const s = st(); if (!s.cap || SS.newDay(s.cap.day)) s.cap = { day: today(), kill: 0, boss: 0 }; return s.cap; };
  const killXp = n => { const c = dayCap(); const g = Math.min(n, KILL_CAP - c.kill); if (g > 0) { c.kill += g; addXp(g); } };
  SS.HOOKS.kill.push(e => { killXp(e && e.treasure ? 10 : e && e.elite ? 2 : Math.random() < 0.15 ? 1 : 0); progress('kill'); if (e && e.elite) progress('elite'); if (e && e.treasure) progress('treasure'); });
  SS.HOOKS.bossWin.push(() => { const c = dayCap(); if (c.boss < BOSS_CAP) { c.boss++; addXp(BOSS_XP); } progress('boss'); });
  SS.HOOKS.buy.push(() => progress('buy'));
  for (const ev of ['ult', 'star', 'rebirth']) { SS.HOOKS[ev] = SS.HOOKS[ev] || []; SS.HOOKS[ev].push(() => progress(ev)); }
  CK.ready.then(() => { const s = st(); if (SS.newDay(s.login)) { s.login = today(); addXp(60); } paintDot(); });

  const bonusChests = () => { const s = st(); return Math.max(0, Math.floor((s.xp - LEVELS * XP_PER) / BONUS_XP)) - (s.bonus || 0); };
  const tasksReady = () => { const s = st(); return s.tasks.list.concat(s.week.list).filter(t => !t.done && t.n >= def(t.id).goal).length; };
  const claimable = () => { const s = st(), L = level(); let n = bonusChests(); for (let l = 1; l <= L; l++) { if (!s.free[l]) n++; if (s.premium && !s.prem[l]) n++; } return n + tasksReady(); };
  const btn = SS.addSideButton({ side: 'left', label: 'Ninja Yolu', icon: 'assets/ui/ic_pass.png', color: 'purple', id: 'passBtn', onClick: () => open() });
  function paintDot() { btn.classList.toggle('notify', claimable() > 0); }

  function claimLevel(l, prem) {
    const s = st(); if (l > level()) return false;
    if (prem) { if (!s.premium || s.prem[l]) return false; s.prem[l] = 1; give(resolve(PREM[l])); }
    else { if (s.free[l]) return false; s.free[l] = 1; give(resolve(FREE[l])); }
    return true;
  }
  function claimAll() {
    const s = st(); let n = 0;
    for (let l = 1; l <= level(); l++) { if (claimLevel(l, false)) n++; if (s.premium && claimLevel(l, true)) n++; }
    for (let k = bonusChests(); k > 0; k--) { s.bonus = (s.bonus || 0) + 1; give(s.premium ? { gems: 35, rapidMin: 15 } : { gems: 10 }); n++; }
    if (n) { SS.sfx('gem', 0); SS.toast(`${n} ödül alındı`); SS.persist(); SS.refreshUI(); }
    paintDot(); return n;
  }
  function unlockPremium(plusLevels = 0) {
    const s = st(); s.premium = true;
    s.xp += plusLevels * XP_PER;   // levels past 30 become bonus chests (bought at level 25 they used to be lost)
    SS.persist(); paintDot();
    setTimeout(() => { claimAll(); if (!document.getElementById('panel').classList.contains('hidden') && document.getElementById('pTitle').dataset.k === 'Ninja Yolu') open('r'); }, 300);   // delivered late: another menu stays open
  }

  // the living costumes (season stage, your ninja on the path) come from features/sprites.js
  let cheerAt = 0, skipAt = -1e9;   // the last reward taken, the last level bought
  const alive = (id, set, scale, first) => SS.sprites ? SS.sprites.alive(id, set, scale, first) : document.createElement('canvas');

  // ---------------- panel: the season card with its big prize alive on a little stage, then the path itself -
  // levels as stones down a road, free rewards on the left, premium on the right, your own ninja on the last
  // stone you reached
  const premSummary = () => {
    const sum = k => PREM.reduce((a, r) => a + ((r && r[k]) || 0), 0);
    return `2 özel kostüm · 2 atış izi · ${sum('gems')} elmas · ${sum('star')} Yıldız Taşı · ${Math.round(sum('rapidMin'))} dk hızlı ateş · ${sum('ticket')} Boss Bileti · ${Math.round(sum('boostMin') / 60 * 10) / 10} sa x2 güç`;
  };
  let tab = 'r';
  const timeLeft = () => { const ms = Math.max(0, seasonEnd() - SS.now()), d = Math.floor(ms / DAY), h = Math.floor(ms % DAY / 3600e3); return d > 0 ? `${d} gün ${h} sa` : `${h} sa`; };
  function rewardCell(r, side, got, locked, ready) {
    const d = describe(r);
    return `<div class="np-cell ${side} ${d.rarity} ${r.chest ? 'chest' : ''} ${got ? 'got' : ''} ${locked ? 'locked' : ''} ${ready ? 'ready' : ''}">
      <span class="np-ico"><img src="assets/ui/${d.icon}" alt=""></span><span class="np-txt">${d.label}</span>${ready ? '<em class="np-get"></em>' : ''}${got ? '<i class="np-ok"></i>' : ''}${locked ? '<img class="np-lock" src="assets/ui/kit/lock_i.png" alt="">' : ''}</div>`;
  }
  // the bar of the level (past the last one: of the next bonus chest), and today's share of XP from play
  const xpBar = () => { const x = st().xp, L = level(), o = (x - LEVELS * XP_PER) % BONUS_XP, i = x - L * XP_PER; return L >= LEVELS ? [Math.round(o / BONUS_XP * 100), `Bonus sandık: ${o} / ${BONUS_XP} XP`] : [Math.round(i / XP_PER * 100), `${i} / ${XP_PER} XP`]; };
  const capLine = () => { const c = dayCap(); return `Bugün oyundan XP: düşman ${c.kill}/${KILL_CAP} · boss ${c.boss * BOSS_XP}/${BOSS_CAP * BOSS_XP} · görevler sınırsız`; };
  // the fight goes on under the menu: the bars follow it; a new level or a finished task draws the page anew (never
  // under a finger, the tap would be lost)
  let live = null, lt = 0, held = false;
  addEventListener('pointerdown', () => { held = true; }, true); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { held = false; }, true);
  const say = (e, t) => { if (e && e._t !== t) { e._t = t; e.textContent = t; } };
  SS.HOOKS.update.push(dt => {
    if (!live || (lt += dt) < 0.5) return; lt = 0;
    if (!live.bar.isConnected || document.getElementById('panel').classList.contains('hidden')) { live = null; return; }
    if (live.key !== level() + '|' + claimable()) { if (!held) open(); return; }
    const [w, t] = xpBar(); live.bar.firstElementChild.style.width = w + '%'; say(live.bar.lastElementChild, t); say(live.cap, capLine());
    live.tasks.forEach(([t, d, bar]) => { bar.firstElementChild.style.width = Math.round(t.n / d.goal * 100) + '%'; say(bar.lastElementChild, `${SS.fmt(t.n)} / ${SS.fmt(d.goal)}`); });
  });
  const taken = () => { cheerAt = performance.now(); SS.sfx('gem', 0); SS.persist(); SS.refreshUI(); open(); };
  function open(t) {
    const host = document.getElementById('panel'), fresh = host.classList.contains('hidden') || document.getElementById('pTitle').dataset.k !== 'Ninja Yolu' || (t && t !== tab);
    if (t) tab = t;
    const s = st(), L = level(), IAP = SS.IAP, th = theme(), cheer = performance.now() - cheerAt < 700;
    SS.openPanel('Ninja Yolu', 'purple', body => {
      const [pct, xpTxt] = xpBar();
      // the season card: the level-30 premium costume on its stage; without premium, the offer lives in the card
      // too (one block instead of two, so the path starts higher)
      const big = th.skins[1], offer = !s.premium && IAP && IAP.enabled;
      const hero = SS.el(`<div class="np-hero ${th.col}"><div class="np-top"><div class="stage-lit"></div>
        <div class="np-meta"><b class="np-title">${th.name}</b><span class="np-sub">Sezon ${shownNo(s.season)} · Bitiş: <em>${timeLeft()}</em></span>
          <div class="np-xp"><div class="np-lv"><small>SV</small><b>${L}</b></div><div class="pbar"><i style="width:${pct}%"></i><span>${xpTxt}</span></div></div>
          <span class="np-prize">${SKINS[big].name} · Premium 30. seviye</span></div></div>
        ${offer ? `<div class="ps-buy"><div class="ps-buy-btns"><button class="btn yellow" data-sku="ss_pass">${IAP.price('ss_pass')}</button><button class="btn purple" data-sku="ss_pass_plus">+10 sv · ${IAP.price('ss_pass_plus')}</button></div>
          <p class="np-sum"><b>Premium yolu aç</b> · ${premSummary()}</p></div>` : ''}${s.premium ? '<i class="np-prem">PREMIUM</i>' : ''}</div>`);
      hero.querySelector('.stage-lit').appendChild(alive(big, 'stage', 4));
      hero.querySelectorAll('[data-sku]').forEach(b => b.onclick = () => IAP.buy(b.dataset.sku));
      body.appendChild(hero); live = { bar: hero.querySelector('.np-xp .pbar'), key: L + '|' + claimable(), cap: null, tasks: [] };
      const tabs = SS.el(`<div class="dex-tabs"><button class="btn ${tab === 'r' ? 'purple' : 'grey'}" data-t="r">Ödüller</button><button class="btn ${tab === 't' ? 'purple' : 'grey'}" data-t="t">Görevler${tasksReady() ? ` (${tasksReady()})` : ''}</button></div>`);
      tabs.querySelectorAll('button').forEach(b => b.onclick = () => { SS.sfx('tick', 0); open(b.dataset.t); });
      body.appendChild(tabs);
      if (tab === 'r') {
        const row = SS.el('<div class="btnrow"></div>');
        const cl = SS.el(`<button class="btn green ${claimable() - tasksReady() ? '' : 'off'}">Hepsini al (${claimable() - tasksReady()})</button>`);
        cl.onclick = () => { if (claimAll()) cheerAt = performance.now(); open(); };
        const c = skipGems(Math.min(L, LEVELS - 1)), sk = SS.el(`<button class="btn blue np-skip ${L >= LEVELS ? 'off' : save.gems < c ? 'cant' : ''}" ${L < LEVELS ? `data-gem="${c}"` : ''}>+1 sv · <img src="assets/ui/kit/gem_s.png" alt="">${c}</button>`);
        sk.onclick = () => {
          if (L >= LEVELS || performance.now() - skipAt < 400) return;   // a double tap buys one level, not two
          if (level() !== L) { open(); return; }   // the fight gave a level since the price was drawn
          if (save.gems < c) { SS.shop.need(c - save.gems); return; }
          save.gems -= c; s.xp += XP_PER; skipAt = cheerAt = performance.now(); SS.sfx('buy', 0); SS.persist(); SS.refreshUI(); open();
        };
        row.appendChild(cl); row.appendChild(sk); body.appendChild(row);
        body.appendChild(SS.el(`<div class="np-cols"><b>Ücretsiz</b><span></span><b class="pp">Premium${s.premium ? '' : ' <img src="assets/ui/kit/lock_i.png" alt="">'}</b></div>`));
        const path = SS.el('<div class="np-path"></div>');
        path.appendChild(SS.el('<div class="np-row np-start done"><span></span><div class="np-node"><img src="assets/ui/ic_pass.png" alt=""></div><span></span></div>'));
        for (let l = 1; l <= LEVELS; l++) {
          const f = resolve(FREE[l]), p = resolve(PREM[l]), reached = l <= L;
          const r = SS.el(`<div class="np-row ${reached ? 'done' : ''} ${l === L + 1 ? 'next' : ''} ${f.chest ? 'mile' : ''}" data-l="${l}">
            ${rewardCell(f, 'np-free', s.free[l], false, reached && !s.free[l])}<div class="np-node"><b>${l}</b></div>${rewardCell(p, 'np-prem', s.prem[l], !s.premium, reached && s.premium && !s.prem[l])}</div>`);
          const cells = r.querySelectorAll('.np-cell');
          cells[0].onclick = () => { if (claimLevel(l, false)) taken(); };
          cells[1].onclick = () => { if (claimLevel(l, true)) taken(); else if (!s.premium) SS.toast('Premium yol gerekli'); };
          path.appendChild(r);
        }
        path.appendChild(SS.el(`<div class="np-row np-bonus mile ${L >= LEVELS ? 'done' : ''}">${rewardCell({ gems: 10, chest: 1 }, 'np-free', false, false, bonusChests() > 0)}<div class="np-node"><b>+</b></div>${rewardCell({ gems: 35, rapidMin: 15, chest: 1 }, 'np-prem', false, !s.premium, s.premium && bonusChests() > 0)}</div>`));
        // your ninja, in your costume, on the last stone you reached (a reward just taken: it celebrates)
        const me = alive(SS.heroId ? SS.heroId(0) : 'NinjaBlue', 'path', 2.5, cheer ? 'cheer' : null); me.className = 'np-me';
        path.appendChild(me);
        body.appendChild(path);
        body.appendChild(SS.el(`<p class="big-note">30. seviyeden sonra her ${BONUS_XP} XP bir bonus sandık.</p>`));
        body.appendChild(SS.el(`<div class="np-inv"><span><img src="assets/ui/ic_starstone.png" alt="">Yıldız Taşı <b>${save.inv.star}</b></span><span><img src="assets/ui/ic_ticket.png" alt="">Bilet <b>${save.inv.ticket}</b></span></div>`));
        requestAnimationFrame(() => {
          const at = path.querySelector(L ? `.np-row[data-l="${Math.min(L, LEVELS)}"]` : '.np-start'), node = at && at.querySelector('.np-node'); if (!node) return;
          const cy = at.offsetTop + node.offsetTop + node.offsetHeight / 2;
          path.style.setProperty('--walk', Math.max(0, cy - 16) + 'px');   // the walked part of the road is lit
          const tall = me.offsetHeight + (parseFloat(me.style.marginTop) || 0);   // without the air over its head
          me.style.top = Math.round(cy - node.offsetHeight / 2 + 8 + tall / 26 * 2 - tall) + 'px';   // feet on the stone's top edge, its number still readable
          // opened anew: when your stone is below the fold, bring it to the middle (low levels keep the season card in view)
          // (measured in the layout: on the screen the rows are still sliding in), and past the season card as a whole
          if (fresh) { const y = path.offsetTop + at.offsetTop, tabs = [...body.children].find(e => e.classList.contains('dex-tabs'));
            if (y > body.clientHeight * 0.8) body.scrollTop = Math.max(tabs ? tabs.offsetTop - 8 : 0, y - body.clientHeight * 0.62); }
        });
      } else {
        live.cap = SS.el(`<p class="ps-cap">${capLine()}</p>`); body.appendChild(live.cap);
        const section = (title, items, reset) => {   // the same notice board as in Görevler: a note for every task, a red seal on what is done
          const page = SS.el(`<div class="ms"><i class="ks-roof"></i><b class="ks-sign">${title}</b><div class="fa-mwrap ms-board"><div class="ms-top"><span>${reset}</span></div></div></div>`), wrap = page.querySelector('.ms-board'); body.appendChild(page);
          items.forEach((t, i) => {
            const d = def(t.id), ok = t.n >= d.goal;
            const r = SS.el(`<div class="ms-note ps-note p-${'rbg'[i % 3]} ${t.done ? 'done' : ''}"><div class="ms-txt"><h4>${d.text}</h4><div class="dx-bar ${ok ? 'full' : ''}"><i style="width:${Math.round(t.n / d.goal * 100)}%"></i><span>${SS.fmt(t.n)} / ${SS.fmt(d.goal)}</span></div></div>
              <div class="ms-rew">${ok && !t.done ? `<button class="btn green">+${d.xp} XP</button>` : t.done ? '<i class="ps-seal"></i>' : `<b class="ps-xp">+${d.xp} XP</b>`}</div></div>`);
            if (ok && !t.done) r.querySelector('.btn').onclick = () => { t.done = true; addXp(d.xp); cheerAt = performance.now(); SS.sfx('bonus', 0); SS.persist(); open('t'); };
            wrap.appendChild(r); if (!t.done) live.tasks.push([t, d, r.querySelector('.dx-bar')]);
          });
        };
        const hl = Math.max(1, Math.ceil(CK.midnight() / 36e5));
        section('Günlük', s.tasks.list, `${hl} sa içinde yenilenir`);
        section('Haftalık', s.week.list, 'Pazartesi yenilenir');
        if (SS.missions) requestAnimationFrame(() => body.querySelectorAll('.ms-board').forEach(SS.missions.fit));
        body.appendChild(SS.el('<p class="big-note">Oynarken de XP kazanırsın: elit +2 · hazine +10 · boss +15 · günün ilk girişi +60</p>'));
      }
      paintDot();
    });
  }
  paintDot();
  SS.pass = { endsAt: seasonEnd, open, unlockPremium, level, claimAll, addXp, TRAILS, SKINS, theme };
})();

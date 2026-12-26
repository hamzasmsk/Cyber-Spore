/* Shuriken Squad feature: Görevler (rotating daily missions), notes pinned on the village board by the people who live there.
   Requires window.SS from game.js.
   Eight a day (SS.caps 'mission'; a rewarded ad adds three, twice): without an end, missions of a few minutes each
   paid gems for as long as one kept tapping. The board never shows more than can still be claimed today. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) { console.warn('missions: SS missing'); return; }
  const save = SS.save;
  const SLOTS = 3;

  const msToMidnight = () => SS.clock.midnight();
  const hms = ms => { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0'); };
  const pickOf = a => a[Math.floor(Math.random() * a.length)];
  const nice = v => { if (v < 100) return Math.ceil(v); const p = Math.pow(10, Math.floor(Math.log10(v)) - 1); return Math.ceil(v / p) * p; };
  const killReward = () => { try { return (SS.reward ? SS.reward() : SS.enemyHp()) * 0.5 * SS.moneyMul(); } catch (e) { return 10; } };

  // ---------------- what a note may ask for (ok = possible today; best = a height to reach instead of a number to collect)
  const TYPES = {
    kill: {
      make: () => { const n = pickOf([400, 700, 1100, 1600]); return { goal: n, gems: n >= 1100 ? 4 : 3, cash: nice(killReward() * n * 0.6) }; },
      text: m => `${m.goal} düşman yok et`,
    },
    buy: {
      make: () => { const n = pickOf([30, 45, 60, 80]); return { goal: n, gems: n >= 60 ? 4 : 3, cash: 0 }; },   // one tap on MAKS buys ten and more
      text: m => `${m.goal} yükseltme satın al`,
    },
    boss: {
      make: () => { const n = Math.random() < 0.7 ? 1 : 2; return { goal: n, gems: 4 + n * 2, cash: 0 }; },
      text: m => m.goal > 1 ? `${m.goal} boss yen` : 'Bir boss yen',
    },
    stage: {
      make: () => { const add = pickOf([1, 1, 2]); return { goal: (save.stage || 1) + add, base: save.stage || 1, gems: 4 + add * 2, cash: 0 }; },
      text: m => `${m.goal}. bölüme ulaş`,
    },
    earn: {
      make: () => { const rate = Math.max(save.rate || 0, killReward() * 1.5); const g = nice(rate * pickOf([90, 150, 240])); return { goal: g, gems: 3, cash: 0 }; },
      text: m => `${SS.fmt(m.goal)} altın kazan`,
    },
    combo: { make: () => { const n = pickOf([25, 40, 60]); return { goal: n, gems: n > 40 ? 4 : 3, cash: 0 }; }, text: m => `x${m.goal} kombo yap`, best: 1 },
    elite: { ok: () => (save.stage || 1) >= 2, make: () => { const n = pickOf([4, 6, 9]); return { goal: n, gems: n > 6 ? 4 : 3, cash: 0 }; }, text: m => `${m.goal} elit düşman yen` },
    treasure: { ok: () => (save.stage || 1) >= 2, make: () => ({ goal: 1, gems: 5, cash: 0 }), text: () => 'Altın Rakun yakala' },
    weak: { make: () => { const n = pickOf([2, 3, 5]); return { goal: n, gems: n > 3 ? 5 : 4, cash: 0 }; }, text: m => `Bossun zayıf noktasını ${m.goal} kez vur` },
    perk: { ok: () => !!SS.perks, make: () => { const n = pickOf([1, 2]); return { goal: n, gems: 2 + n * 2, cash: 0 }; }, text: m => m.goal > 1 ? `${m.goal} yetenek kartı seç` : 'Bir yetenek kartı seç' },
    tower: { ok: () => SS.tower && SS.unlocked && SS.unlocked('tower') && SS.tower.attempts() > 0, make: () => { const n = pickOf([1, 2]); return { goal: n, gems: 3 + n * 2, cash: 0 }; }, text: m => `Kulede ${m.goal} kat çık` },
    friend: { ok: () => !!SS.wild && !save.eco && SS.R.fx < 2, make: () => { const n = pickOf([2, 3, 4]); return { goal: n, gems: n > 3 ? 5 : 4, cash: 0 }; }, text: m => `Yol kenarında ${m.goal} hayvan selamla` },
    arena: { ok: () => SS.survival && SS.unlocked && SS.unlocked('surv') && SS.survival.free(), make: () => ({ goal: 1, gems: 5, cash: 0 }), text: () => 'Arenada bir koşu yap' },
  };
  // who pinned the note up, and why: [portrait, words]
  const ASK = {
    kill: [['face_StormMonk', 'Ağlarımı kesiyorlar. Kumsalı temizleyin.'], ['face_Sakura', 'Yine çiçeklerin üstünde top oynuyorlar.'], ['mon_Mole', 'Tepemde tepiniyorlar, gündüz uyuyamıyorum.']],
    buy: [['face_Master', 'Bilenmeyen bıçak paslanır.'], ['face_Master', 'Dünkü gücünle yarının kapısı açılmaz.']],
    boss: [['face_NinjaEskimo', 'Horultusu geçitte çığ düşürüyor.'], ['face_Sakura', 'Festival var, koca canavar davetli değil.']],
    stage: [['face_Master', 'Yol yürüyünce kısalır.'], ['mon_Racoon', 'Oraya gidersen bana da harita getir.']],
    earn: [['face_StormMonk', 'Köprünün üç tahtası eksik, para topluyoruz.'], ['mon_Kedi', 'Balık yine pahalandı.']],
    combo: [['face_Sakura', 'Ritmi bozmadan, bir nefeste.'], ['face_Master', 'Duran el üşür. Art arda vur.']],
    elite: [['mon_Mole', 'Kırmızı halkalı olanlar kapımda nöbet tutuyor.'], ['face_NinjaEskimo', 'Büyükleri gidince küçükleri dağılır.']],
    friend: [['face_Sakura', 'Ekmek kırıntısı getirdim, sen de selam ver.'], ['mon_Mole', 'Üst katın kiracıları iyidir, tanış onlarla.']],
    treasure: [['mon_Kedi', 'O rakunun bana borcu var.'], ['mon_Racoon', 'Kuzenim o. Paylaşmayı hiç öğrenemedi.']],
    weak: [['face_Master', 'Güçlü yerine herkes vurur. Zayıf yerini bul.'], ['face_SnakeSha', 'Her pulun altında yumuşak bir yer vardır.']],
    perk: [['face_SnakeSha', 'Yeni bir numara öğren, eskisini biliyorlar.'], ['face_Shade', 'Bir kart seç. Hangisi olduğunu biliyorum.']],
    tower: [['mon_Kedi', 'Kulenin çatısına güneş güzel vuruyor.'], ['face_Master', 'Basamağın en zoru ilkidir.']],
    arena: [['mon_Racoon', 'Tribünler boş kaldı, bilet satıyorum.'], ['face_Shade', 'Yüz elli saniye. Ben olsam dayanırdım.']],
  };
  const askOf = m => { const a = ASK[m.type] || ASK.kill; let h = 0; for (const c of String(m.id)) h = (h * 31 + c.charCodeAt(0)) & 0xffff; return a[h % a.length]; };

  function newMission(exclude) {
    const keys = Object.keys(TYPES).filter(k => !exclude.includes(k) && (!TYPES[k].ok || TYPES[k].ok()));
    const type = pickOf(keys.length ? keys : Object.keys(TYPES));
    const m = Object.assign({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type, p: 0, done: false }, TYPES[type].make());
    if (type === 'stage') m.p = save.stage || 1;
    return m;
  }

  // ---------------- state
  function state() {
    let s = save.missions;
    if (!s || typeof s !== 'object') s = save.missions = {};
    if (!Array.isArray(s.list)) s.list = [];
    s.list = s.list.filter(m => m && TYPES[m.type] && typeof m.goal === 'number');
    if (SS.newDay(s.day)) {
      // a new day: keep finished (claimable) missions, rotate the rest
      s.day = SS.clock.dayStr();
      s.list = s.list.filter(m => isDone(m));
    }
    // "reach stage 31" from before a rebirth would hold its place for the whole climb: it is dealt again
    const st = save.stage || 1; if (s.list.some(m => m.type === 'stage' && !isDone(m) && st < (m.base || 1))) s.list = s.list.filter(m => m.type !== 'stage' || isDone(m) || st >= (m.base || 1));
    const room = Math.min(SLOTS, SS.caps.left('mission'));
    if (s.list.length > room) s.list = s.list.filter(isDone).concat(s.list.filter(m => !isDone(m))).slice(0, room);
    while (s.list.length < room) s.list.push(newMission(s.list.map(m => m.type)));
    return s;
  }
  const isDone = m => m.p >= m.goal;
  const pct = m => {
    if (m.type === 'stage') { const b = m.base || 1; return Math.max(0, Math.min(1, (m.p - b) / Math.max(1, m.goal - b))); }
    return Math.max(0, Math.min(1, m.p / m.goal));
  };
  const progTxt = m => m.type === 'earn' ? `${SS.fmt(Math.min(m.p, m.goal))} / ${SS.fmt(m.goal)}` : `${Math.min(m.p, m.goal)} / ${m.goal}`;
  const claimable = () => state().list.some(isDone);

  function bump(type, v) {
    const s = state(); let changed = false;
    for (const m of s.list) {
      if (m.type !== type || isDone(m)) continue;
      if (type === 'stage' || TYPES[type].best) { if (v <= m.p) continue; m.p = v; } else m.p += v;   // a height to reach, or a number to collect
      changed = true;
      if (isDone(m)) { if (!(SS.loot && SS.loot('ic_goal', 'Görev tamamlandı!'))) SS.toast('Görev tamamlandı!'); SS.sfx('coin'); }
    }
    if (changed) refresh();
  }

  // ---------------- tracking
  let lastEarned = 0, lastEarnT = 0, tick = 0, lastStage = save.stage;
  SS.HOOKS.kill.push(e => { bump('kill', 1); if (e && e.elite) bump('elite', 1); if (e && e.treasure) bump('treasure', 1); if (SS.R.combo >= 10) bump('combo', SS.R.combo); });
  if (SS.HOOKS.perk) SS.HOOKS.perk.push(() => bump('perk', 1)); if (SS.HOOKS.tower) SS.HOOKS.tower.push(() => bump('tower', 1));   // weakspot.js and survival.js report their own
  SS.HOOKS.buy.push(() => bump('buy', 1));
  SS.HOOKS.bossWin.push(() => bump('boss', 1));
  SS.HOOKS.update.push(dt => {
    const R = SS.R;
    // money earned: R.earned accumulates and is reset every ~10s by the core (detected via R.earnT)
    const e = R.earned || 0, et = R.earnT || 0;
    const delta = (et < lastEarnT || e < lastEarned) ? e : e - lastEarned;
    lastEarned = e; lastEarnT = et;
    if (delta > 0) bump('earn', delta);
    if (save.stage !== lastStage) { lastStage = save.stage; bump('stage', save.stage); }
    tick += dt;
    if (tick >= 0.4) { tick = 0; refresh(); }
  });

  // ---------------- side button + badge
  const btn = SS.addSideButton({ side: 'right', label: 'Görev', icon: 'assets/ui/ic_missions.png', color: 'purple', id: 'missionsBtn', onClick: open });
  btn.classList.add('fa-missions-btn');
  const dot = document.createElement('i'); dot.className = 'dot fa-dot'; btn.appendChild(dot);

  let panelRefs = null; // live element refs while our panel is open
  function panelOpen() { const p = document.getElementById('panel'); return !!(panelRefs && p && !p.classList.contains('hidden') && panelRefs.body.isConnected); }

  function refresh() {
    const s = state();
    const can = s.list.some(isDone);
    dot.style.display = can ? '' : 'none';
    btn.classList.toggle('fa-glow', can);
    if (panelOpen()) {
      let rebuild = false;
      for (const m of s.list) {
        const r = panelRefs.rows[m.id];
        if (!r) { rebuild = true; break; }
        if (isDone(m) !== r.done) { rebuild = true; break; }
        r.fill.style.width = (pct(m) * 100).toFixed(1) + '%';
        r.txt.textContent = progTxt(m);
      }
      panelRefs.timer.textContent = hms(msToMidnight());
      if (rebuild) open(true);
    }
  }

  function claim(m) {
    const s = state();
    const i = s.list.indexOf(m);
    if (i < 0 || !isDone(m) || !SS.caps.take('mission')) return;
    save.gems = (save.gems || 0) + m.gems;
    if (m.cash > 0) { try { SS.addMoney(m.cash, SS.W / 2, SS.H / 2, 14); } catch (e) { save.money += m.cash; } }
    s.list.splice(i, 1);   // state() deals the next one while there is room today
    SS.sfx('win');
    SS.toast(`+${m.gems} elmas${m.cash > 0 ? ' · +' + SS.fmt(m.cash) + ' altın' : ''}`);
    if (SS.vibrate) SS.vibrate(30);
    SS.persist(); SS.refreshUI();
    open(true);
  }

  // a long word (améliorations, Fähigkeitskarten) keeps clear of the reward beside it: the buttons' letters give way first,
  // then the headings, on all notes of the board alike
  function fit(board) {
    const long = () => [...board.querySelectorAll('.ms-txt h4')].some(h => h.scrollWidth > h.clientWidth + 1);
    board.classList.remove('s1', 's2'); if (!long()) return; board.classList.add('s1'); if (long()) board.classList.add('s2');
  }

  function open(keep) {
    const s = state();
    const prevScroll = keep ? document.getElementById('pBody').scrollTop : 0;
    SS.openPanel('Görevler', 'purple', body => {
      if (SS.hub) SS.hub.tabs(body, 'missions');
      const rows = {};
      // the village notice board: a tiled roof, planks, and a note on paper for everything somebody asks for
      const used = SS.caps.used('mission'), max = SS.caps.max('mission'), page = SS.el('<div class="ms"><i class="ks-roof"></i><b class="ks-sign">Günlük görevler</b></div>'), wrap = SS.el('<div class="fa-mwrap ms-board"></div>'); page.appendChild(wrap);
      const head = SS.el(`<div class="ms-top"><span>Bugün <b>${used} / ${max}</b></span><div class="fa-timer"><img src="assets/ui/ic_time.png" alt=""><span></span></div></div>`);
      wrap.appendChild(head);
      // claimable first
      const list = s.list.slice().sort((a, b) => (isDone(b) ? 1 : 0) - (isDone(a) ? 1 : 0));
      for (const m of list) {
        const done = isDone(m);
        const [who, words] = askOf(m), row = SS.el(`<div class="ms-note fa-mission ${done ? 'fa-done' : ''} p-${'rbg'[list.indexOf(m) % 3]}"><span class="ks-face"><img src="assets/ui/${who}.png" alt=""></span>
          <div class="ms-txt"><h4>${TYPES[m.type].text(m)}</h4><p>${words}</p><div class="dx-bar"><i style="width:${(pct(m) * 100).toFixed(1)}%"></i><span>${progTxt(m)}</span></div></div>
          <div class="ms-rew"><div class="fa-rew"><span><img src="assets/ui/kit/gem_s.png" alt="">${m.gems}</span>${m.cash > 0 ? `<span><img src="assets/ui/kit/coin_s.png" alt="">${SS.fmt(m.cash)}</span>` : ''}</div>${done ? '<button class="btn green fa-claim">AL</button>' : ''}</div></div>`);
        if (done) row.querySelector('.fa-claim').onclick = () => claim(m);
        rows[m.id] = { fill: row.querySelector('.dx-bar i'), txt: row.querySelector('.dx-bar span'), done };
        wrap.appendChild(row);
      }
      if (!list.length) wrap.appendChild(SS.el(`<div class="ms-note fa-alldone p-g"><span class="ks-face"><img src="assets/ui/face_Master.png" alt=""></span><div class="ms-txt"><h4>Bugünkü görevler tamam!</h4><p>Yeni görevler gece yarısı gelir.</p></div></div>`));
      if (max - used < SLOTS && SS.Ads && SS.Ads.offer('missions')) {   // the board is running out: three more for a rewarded ad
        const more = SS.el(`<button class="btn yellow wide fa-more"><img src="assets/ui/play.png" alt="">${SS.Ads.noads() ? '3 GÖREV DAHA' : 'İZLE · 3 GÖREV DAHA'}</button>`);
        more.onclick = async () => { if (!(await SS.Ads.show('missions'))) return; SS.caps.more('mission', 3); SS.sfx('bonus', 0); SS.persist(); if (panelOpen()) open(true); refresh(); };
        wrap.appendChild(more);
      }
      body.appendChild(page);
      panelRefs = { body: wrap, rows, timer: head.querySelector('.fa-timer span') };
      panelRefs.timer.textContent = hms(msToMidnight());
      requestAnimationFrame(() => fit(wrap));   // once the words are in the player's language
    });
    if (keep) document.getElementById('pBody').scrollTop = prevScroll;
  }

  state(); refresh();
  SS.missions = { open, state, bump, fit };
})();

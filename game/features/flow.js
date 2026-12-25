/* Shuriken Squad — player flow (based on mobile onboarding / retention guidance):
   1. One popup at a time: every interruption (new-menu cards, daily reward, offers, festival news, notification
      prompt, first-rebirth tip) goes through one queue, never during a boss fight or an open panel, with a calm gap
      between them. Too many popups early is one of the most common first-session failures.
   2. "Sonraki hedef": a single next goal is always shown under the stage label (tap = go there). The chain walks a
      new player through the first systems (first upgrade, first boss, first weapon, team, mine/offline loop, first
      rebirth, Ruh Ağacı, Kule) and every goal pays a few gems, so each session has a goal reachable in that session.
   3. First rebirth guidance: when the first wall is hit, a tip explains rebirth; the first rebirth gives bonus souls.
   4. Knock-out revive: right after a knock-out, an optional rewarded ad puts the squad back up at once and keeps the
      step's progress (a frustration moment, where a rewarded ad is genuinely welcome).
   5. Session counter: offers wait for the right moment (see monetize.js: the starter pack is never shown in the
      middle of a first session). */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) return;
  const save = SS.save, R = SS.R;
  save.sessions = (save.sessions || 0) + 1;
  save.sessStart = SS.now(); SS.clock.ready.then(() => { save.sessStart = SS.now(); });   // again once the time is certain

  // ---------------- 1. popup queue
  const GAP = 25000;   // calm time between two interruptions
  let queue = [], lastShown = 0, busy = false;
  // right after a boss win the card picker and the gem card come first: hold everything else for a few seconds
  let winAt = 0; SS.HOOKS.bossWin.push(() => { winAt = Date.now(); }); SS.HOOKS.tower.push(() => { winAt = Date.now(); });
  let shutAt = 0; SS.HOOKS.panelClose.push(() => { shutAt = Date.now(); });   // a page was just closed: the next tap is the player's, nothing pushes itself under the finger
  const calm = () => Date.now() - shutAt > 1600 && document.getElementById('panel').classList.contains('hidden') && !document.querySelector('.pk-ov,.ch-ov,.ks-ov,.ny-ov,.mz-ov,.mz-card,.un-card,.fl-card,#koCard') && !R.boss && !R.mode && !R.reborn && !(R.sq && R.sq.ko > 0) && !R.paused && !R.psave && Date.now() - winAt > 3000
    && Date.now() - (R.sayAt || 0) > 2300;   // a band that is on the screen is read to its end (ui/moments.css #banner.show): on a Friday the festival's news cut the rebirth's band after a second
  // fn() shows the popup (return false if it decided not to); prio: lower first; gap: true = 25 s calm before it, a number = that many ms, false = none
  function request(id, fn, prio = 5, gap = true) {
    if (queue.some(q => q.id === id)) return;
    queue.push({ id, fn, prio, gap }); queue.sort((a, b) => a.prio - b.prio);
  }
  setInterval(() => {
    if (busy || !queue.length || !calm()) return;
    const q = queue[0], gap = q.gap === true ? GAP : q.gap || 0;
    if (Date.now() - lastShown < gap) return;
    queue.shift();
    let shown = true;
    try { shown = q.fn() !== false; } catch (e) { console.error('popup', q.id, e); }
    if (shown) lastShown = Date.now();   // a popup that decided not to show does not start the calm gap
  }, 700);
  SS.flow = { get queue() { return queue.map(q => q.id); }, request, calm, get lastShown() { return lastShown; }, mark: () => { lastShown = Date.now(); } };

  // ---------------- 2. next goal chain
  if (!save.goals || typeof save.goals !== 'object') save.goals = { done: {} };
  const G = save.goals;
  const opened = id => !SS.unlocked || SS.unlocked(id);
  const open = k => () => { const b = document.getElementById(k) || document.querySelector(`[data-open="${k}"]`); if (b) b.click(); };
  const GOALS = [
    { id: 'power', txt: 'Güç kartına dokun: Güç Sv.3', ok: () => save.lv.power >= 3, gems: 2, go: () => document.querySelector('.ucard[data-up="power"]') },
    { id: 'boss1', txt: 'İlk bossu yen', ok: () => (save.best || 1) >= 2, gems: 3 },
    { id: 'kunai', txt: 'Silahlar: Kunai\'yi aç', ok: () => (save.wbest || 0) >= 1, gems: 3, when: () => opened('guns'), act: open('guns') },
    { id: 'speed', txt: 'Hız kartı: Sv.10', ok: () => save.lv.speed >= 10, gems: 2 },
    { id: 'team2', txt: 'Takım: Kızıl\'ı kat', ok: () => save.team >= 2, gems: 4, when: () => opened('team') && (!SS.teamOpen || SS.teamOpen(1)), act: open('team') },
    { id: 'daily', txt: 'Günlük ödülünü al', ok: () => !!(save.login && (save.login.day > 0 || save.login.week > 0)), gems: 2, when: () => opened('dailyBtn'), act: open('dailyBtn') },
    { id: 'stage5', txt: '5. bölüme ulaş', ok: () => (save.best || 1) >= 5, gems: 4 },
    { id: 'mine', txt: 'Madeni aç: sen yokken elmas üretir', ok: () => !!G.mineSeen, gems: 3, when: () => opened('mineBtn'), act: () => { G.mineSeen = true; open('mineBtn')(); } },
    { id: 'star', txt: 'Bir silahın yıldızını yükselt', ok: () => (save.wstar || []).some(v => v >= 2), gems: 4, when: () => opened('guns'), act: open('guns') },
    { id: 'team3', txt: 'Takım: Altın\'ı kat', ok: () => save.team >= 3, gems: 5, when: () => opened('team') && (!SS.teamOpen || SS.teamOpen(2)), act: open('team') },
    { id: 'stage8', txt: '8. bölüme ulaş: Doğuş açılır', ok: () => (save.best || 1) >= 8, gems: 5 },
    { id: 'pass', txt: 'Ninja Yolu\'ndan bir ödül al', ok: () => !!(save.pass && Object.keys(save.pass.free || {}).length), gems: 3, when: () => opened('passBtn'), act: open('passBtn') },
    { id: 'reb1', txt: 'İlk Doğuşunu yap (takıldığında)', ok: () => (save.rebirths || 0) >= 1, gems: 8, when: () => opened('rebirth') && (save.best || 1) >= 12, act: open('rebirth') },
    { id: 'tree', txt: 'Ruh Ağacı\'ndan bir düğüm al', ok: () => !!(save.tree && Object.values(save.tree.lv || {}).some(v => v > 0)), gems: 5, when: () => (save.rebirths || 0) >= 1, act: () => SS.PANELS.rebirth('t') },
    { id: 'hero', txt: 'Bir ninjanın seviyesini yükselt', ok: () => (save.hlv || []).some(v => v >= 2), gems: 5, when: () => opened('team') && (save.scrolls || []).some(v => v >= 2), act: open('team') },
    { id: 'tower', txt: 'Kule\'de 3. katı geç', ok: () => ((save.tower && save.tower.best) || 0) >= 3, gems: 6, when: () => (save.best || 1) >= 12, act: () => SS.tower && SS.tower.open() },
  ];
  const current = () => GOALS.find(g => !G.done[g.id] && (!g.when || g.when()));
  const chip = SS.el('<button id="goal" class="goal"><img src="assets/ui/kit/flag_s.png" alt=""><span></span><b hidden><img src="assets/ui/kit/gem_s.png" alt=""><em></em></b></button>');
  document.getElementById('ui').appendChild(chip);
  let shown = null, lastTxt = '', lastGems = -1;
  // the chip's text and gem count are written only when they change, and the gem's picture stays the same one: a new
  // picture gets its size a moment later, after the words were measured
  // words that do not fit on one line take two (measured once translated: the longest goals are twice the Turkish ones)
  const fold = () => { const s = chip.querySelector('span'), r = document.createRange(); chip.classList.remove('two'); r.selectNodeContents(s); if (r.getBoundingClientRect().width > s.getBoundingClientRect().width + 0.6) chip.classList.add('two'); };
  addEventListener('resize', () => { requestAnimationFrame(fold); setTimeout(fold, 400); });
  { let once = false; SS.HOOKS.update.push(() => { if (once) return; once = true; requestAnimationFrame(fold); }); }   // the first frame of the game: the letters' size (features/nav.js) and the font are there now
  const setChip = (txt, gems) => {
    if (txt !== lastTxt) { lastTxt = txt; chip.querySelector('span').textContent = txt; requestAnimationFrame(fold); }
    if (gems !== lastGems) { lastGems = gems; const b = chip.querySelector('b'); b.hidden = !(gems > 0); b.lastChild.textContent = gems; requestAnimationFrame(fold); }
  };
  // the words always stay: folded to its icon and a number the strip said nothing (until December 2026 it folded after 6 s)
  function tickGoals() {
    // completed goals pay out (also ones finished while another goal was shown)
    for (const g of GOALS) if (!G.done[g.id] && g.ok()) {
      G.done[g.id] = true; save.gems += g.gems; SS.persist(); SS.refreshUI();
      chip.classList.remove('done'); void chip.offsetWidth; chip.classList.add('done');
      SS.sfx('bonus', 0); if (!(SS.loot && SS.loot('ic_goal', `Hedef +${g.gems}`))) SS.toast(`Hedef tamam! +${g.gems} elmas`);
    }
    const g = current();
    if (!g) {   // after the chain: an open-ended goal keeps the chip useful
      const nb = (save.best || 1) + 1;
      setChip(`${nb}. bölüme ulaş`, 0); shown = null; chip.onclick = () => SS.sfx('click'); return;
    }
    if (shown !== g.id) { shown = g.id; chip.classList.remove('new'); void chip.offsetWidth; chip.classList.add('new'); }
    setChip(g.txt, g.gems);
    chip.onclick = () => {
      SS.sfx('click');
      if (g.act) g.act();
      else if (g.go) { const t = g.go(); if (t) { t.classList.remove('fl-point'); void t.offsetWidth; t.classList.add('fl-point'); } }
      else SS.toast('Savaşmaya devam et: takım kendi ilerler');
    };
  }
  setInterval(tickGoals, 600); setTimeout(tickGoals, 0);
  chip.style.visibility = 'visible';
  // hidden while a boss fight is on: the boss's name and health stand there. The next boss can come before the pause after
  // the last one is over (Kule, floor after floor)
  const back = () => { if (!R.boss) chip.classList.remove('hide'); }, later = () => setTimeout(back, 1500);
  SS.HOOKS.bossStart.push(() => chip.classList.add('hide'));
  SS.HOOKS.bossWin.push(later); SS.HOOKS.bossFail.push(later); SS.HOOKS.bossAside.push(back); if (SS.HOOKS.tower) SS.HOOKS.tower.push(back);
  setInterval(back, 2000);

  // generic card used by the flow (tips) and by features/worldrank.js: one at a time, through the queue. onBtn: what the
  // button does, or the attributes of a link (SS.site.link)
  function card(icon, title, text, btn, onBtn, label = 'İPUCU') {
    const to = typeof onBtn === 'string' ? onBtn : '', tag = to ? 'a' : 'button', c = SS.el(`<div class="un-card fl-card"><div class="un-ico"><img src="assets/ui/${icon}.png" alt=""></div><div class="un-txt"><small>${label}</small><b>${title}</b><span>${text}</span></div>${btn ? `<${tag} class="btn green"${to}>${btn}</${tag}>` : ''}</div>`);
    const done = () => { c.classList.add('out'); setTimeout(() => c.remove(), 250); };
    if (btn && !to) c.querySelector('.btn').onclick = e => { e.stopPropagation(); done(); onBtn(); };
    c.onclick = done;
    document.getElementById('ui').appendChild(c); SS.sfx('bonus', 0);
    setTimeout(() => { if (c.isConnected) done(); }, 9000);
  }
  SS.flow.card = card;

  // ---------------- 3. first rebirth guidance + bonus
  SS.HOOKS.bossFail.push(() => {
    if ((save.rebirths || 0) > 0 || G.rebTip || !(SS.rebirthGain && SS.rebirthGain() > 0) || R.bossFails < 2) return;
    G.rebTip = true; SS.persist();
    request('rebTip', () => card('ic_rebirth', 'Takıldın mı? Doğuş zamanı', `Doğuş bölümü sıfırlar ama kalıcı x${SS.fmt(1 + (save.rp + SS.rebirthGain()) * 0.3)} güç, elmas ve Ruh Ağacı için ruh verir. Çok daha hızlı geri gelirsin!`, 'DOĞUŞ', () => SS.PANELS.rebirth()), 1, false);
  });
  SS.HOOKS.rebirth.push(() => {
    if ((save.rebirths || 0) === 0 && save.tree) { save.tree.souls = (save.tree.souls || 0) + 3; setTimeout(() => SS.toast('İlk Doğuş hediyesi: +3 ruh · Ruh Ağacı\'na bak'), 2400); }
  });

  // (4. the revive offer after a knock-out now lives on the knockout card in game.js)
})();

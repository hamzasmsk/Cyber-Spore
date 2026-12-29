// The playable ad: one fight against the giant Daruma in the real game. The squad throws by itself; the player taps the weak spot
// and buys strength with the card. Every number is the game's own (weak spot 5 %, strength x1.18 a level). Then the end card.
(() => {
  const SS = window.SS, R = SS.R, save = SS.save, $ = id => document.getElementById(id), T0 = performance.now();
  const go = () => { try { window.ExitApi.exit(); } catch (e) { console.log('exit'); } };
  const el = (cls, html, on = document.body) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; on.appendChild(e); return e; };
  const card = document.querySelector('.ucard[data-up="power"]'), say = el('ad-say', ''), hand = el('ad-hand', '<img src="ad/hand.png" alt="">'), bar = el('ad-bar', '<span>Google Play\'de ücretsiz</span><button>YÜKLE</button>');
  bar.querySelector('button').onclick = go;
  SS.banner = () => {};   // the features' own news (a new rank ...) stay out; ZAFER! is the game's
  let step = '', touched = 0, over = false, hits = 0, buys = 0, wait = 0, t = 0;
  const words = s => { if (say.dataset.s !== s) { say.dataset.s = s; say.innerHTML = s ? `<b>${s}</b>` : ''; } };
  const point = (x, y) => { hand.style.display = x === undefined ? 'none' : 'block'; if (x !== undefined) hand.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; };
  const price = () => { const lv = save.lv.power; let s = 0; for (let i = 0; i < 10; i++) s += 8 * Math.pow(1.25, lv + i); return Math.ceil(s); };
  const set = s => { step = s; wait = 0; card.classList.toggle('ad-on', s === 'buy'); };

  function start() {
    Object.assign(save, { stage: 11, best: 11, sub: 5, kills: 0, bossReady: true, auto: false, money: 0, gems: 0, team: 3, gun: 1, wbest: 1, buyX: 10, wsSeen: 1, tut: { power: true } });
    save.lv = { power: 105, speed: 24, money: 20 }; if (save.login) save.login.last = SS.clock.dayStr();
    if (save.mon && save.mon.offers) save.mon.offers.ss_starter = save.mon.offers.ss_neo_pack = { shown: 1 };
    $('buyX').textContent = 'x10'; SS.setupHeroes(); R.oldBio = null; R.en.length = 0; R.eb.length = 0; R.phase = 'fight'; SS.refreshUI(); SS.closePanel();
    SS.startBoss();   // with its own health at this stage: about 300 throws of this squad
    set('look'); document.body.classList.add('ad-ready');
  }
  function finish() { if (over) return; over = true; words(''); point(); bar.remove(); const e = el('ad-end', '<img src="ad/end.png" alt=""><img class="low" src="ad/end.png" alt=""><p>Google Play\'de ücretsiz</p><button>YÜKLE</button>'); e.onclick = go; }
  SS.HOOKS.bossWin.push(() => { set('won'); document.body.classList.add('ad-won'); words(''); point(); setTimeout(finish, 2300); });
  SS.HOOKS.buy.push(() => { if (step === 'buy') { buys++; set('after'); } });
  { const bump = SS.missions.bump; SS.missions.bump = (k, n) => { if (k === 'weak') { hits++; if (step === 'spot') set('gap'); } return bump(k, n); }; }   // the weak spot reports each hit there
  addEventListener('pointerdown', () => { touched = t; }, true);
  SS.HOOKS.update.push(dt => {
    const sq = R.sq, b = R.boss; if (sq) { sq.hp = sq.maxHp; } if (b) b.t = Math.max(b.t, 20);
  });
  (function tick(now) {
    if (over) return; const dt = Math.min(0.1, ((now || 0) - (tick.p || now || 0)) / 1000); tick.p = now; t += dt; wait += dt; const b = R.boss, q = SS.weakspot.spot;
    R.timeScale = step === 'look' && !hits ? 2 : 1;   // the boss comes quickly, the first tap is soon
    if (step === 'look' && b && b.arrive >= 1 && q) set('spot');
    if (step === 'spot') {   // the mark waits for the finger the first time
      if (q && b) { if (hits < 1) q.life = Math.max(q.life, q.max * 0.75); const po = b.pose || {}, c = SS.colBox ? SS.colBox().x : 0; words('Hedefe dokun'); point(c + b.x + (po.dx || 0) + q.ox, b.y - (b.z || 0) + (po.dy || 0) + q.oy); } else { words(''); point(); }
    }
    if (step === 'gap') { words(''); point(); if (wait > 0.9) { save.money = price(); SS.refreshUI(); set('buy'); } }
    if (step === 'buy') { const r = card.getBoundingClientRect(); words(buys ? 'Bir daha' : 'Gücü artır'); point(r.left + r.width / 2, r.top + r.height * 0.5); }
    if (step === 'after') { words(''); point(); if (wait > 1.2) set('look'); }
    if (t - touched > (touched ? 14 : 24) && step !== 'won') finish();   // nobody is playing
    requestAnimationFrame(tick);
  })();
  const ready = () => { if (SS.settled && R.heroes.length && SS.worldOf(1).ready !== false) SS.worldOf(1).done.then(() => { SS.tour(1); start(); }); else setTimeout(ready, 50); };
  ready(); window.AD = { get step() { return step; }, get over() { return over; }, T0 };
})();

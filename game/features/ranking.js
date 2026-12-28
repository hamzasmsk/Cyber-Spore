/* Shuriken Squad feature: Sıralama (stage ranking). The "Sıralama" tab of the Görev hub.
   - Rütbe: the best stage reached gives a ninja rank (Çırak → Efsane) with a bar to the next one.
   - Dünya sıralaması: the game's own ranking (features/worldrank.js, Android app): the first three stand in the hall
     (tools/hall.py), the next seven hang as name plates under it, the player's own place in red; the nickname is chosen here.
     In the claude.ai test page the same hall shows the players of that page (features/cloudsave.js provides SS.board), once
     there are two. Elsewhere there is no hall.
   - Rekorlar: best stage, best of this rebirth, Kule floor, Arena record, rebirths, bosses, enemies, play time.
   - Dönemler: the peak stage of the last rebirth cycles, each a bamboo stalk, the tallest golden (is every run going further?).
   - Yolculuk: the date each 5-stage milestone was first reached.
   - Google Play Games (PlayGamesPlugin.java; off until res/values/games-ids.xml holds the ids): the sign-in, which also
     carries the cloud save, and Google's own list. Google shows only players with a public profile there, which few have.
   The best stage goes to both rankings after every start and whenever it grows. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) return;
  const save = SS.save, R = SS.R;
  if (!save.rank || typeof save.rank !== 'object') save.rank = {};
  const K = save.rank;
  if (!Array.isArray(K.hist)) K.hist = [];
  if (!Array.isArray(K.lives)) K.lives = [];
  if (typeof K.life !== 'number') K.life = save.stage || 1;
  if (typeof K.play !== 'number') K.play = 0;
  delete K.sent;   // until 1.1.3 "sent" was kept here, although no score had arrived
  // older saves: the milestones already passed are known, only their date is not
  if (!K.hist.length) for (let s = 5; s <= (save.best || 1); s += 5) K.hist.push({ s, t: 0 });

  const TIERS = [
    { at: 1, name: 'Çırak', col: '#9aa3b5' }, { at: 10, name: 'Genin', col: '#7fbf6a' }, { at: 25, name: 'Chunin', col: '#5fb3d6' },
    { at: 50, name: 'Jonin', col: '#b083e0' }, { at: 80, name: 'Usta', col: '#f08a5d' }, { at: 120, name: 'Kage', col: '#f1c471' },
    { at: 180, name: 'Efsane', col: '#ff5d73' },
  ];
  const tierOf = b => { let i = 0; while (i + 1 < TIERS.length && b >= TIERS[i + 1].at) i++; return i; };
  const T = s => (SS.t ? SS.t(s) : s);

  // ---------------- tracking
  let lastBest = save.best || 1, playAcc = 0;
  SS.HOOKS.update.push(dt => {
    if (!document.hidden) { playAcc += dt; if (playAcc >= 1) { K.play += Math.floor(playAcc); playAcc %= 1; } }
    if (!R.mode && save.stage > K.life) K.life = save.stage;
    const b = save.best || 1;
    if (b > lastBest) {
      const t0 = tierOf(lastBest), t1 = tierOf(b);
      for (let s = Math.floor(lastBest / 5) * 5 + 5; s <= b; s += 5) if (!K.hist.some(h => h.s === s)) K.hist.push({ s, t: SS.now() });
      lastBest = b;
      if (t1 > t0) { setTimeout(() => SS.banner(T('YENİ RÜTBE!'), `${T(TIERS[t1].name)} · ${T('Bölüm')} ${b}`, 'win'), 1600); if (SS.share) SS.share.newRank(TIERS[t1].name); }
      submit();
    }
  });
  SS.HOOKS.rebirth.push(() => {
    K.lives.push({ n: (save.rebirths || 0) + 1, best: Math.max(K.life, save.stage || 1), t: SS.now() });
    if (K.lives.length > 12) K.lives.splice(0, K.lives.length - 12);
    K.life = 1;
  });

  // ---------------- world leaderboard providers
  const cap = window.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform() && (!cap.getPlatform || cap.getPlatform() === 'android'));
  const PG = native ? (cap.registerPlugin ? cap.registerPlugin('PlayGames') : cap.Plugins && cap.Plugins.PlayGames) : null;
  let pg = { configured: false, ready: false, signedIn: false };
  function pgStatus() { return PG ? PG.status().then(r => { pg = r || pg; return pg; }).catch(() => pg) : Promise.resolve(pg); }
  const wait = ms => new Promise(r => setTimeout(r, ms)), told = {};
  const tell = (what, how) => { if (told[what + how]) return; told[what + how] = 1; if (SS.analytics) SS.analytics.send('addDesignEvent', `PlayGames:${what}:${how}`); };   // does it work on real phones? Nothing showed for a month that it did not
  // "sent" is what Google has confirmed in this run: a score that did not arrive, a new phone or another account mends itself
  // by the next start (the leaderboard keeps the best by itself)
  let sent = 0, sending = null, rest = 0;
  function submit() {
    if (SS.board && SS.board.submit) SS.board.submit(save.best || 1);
    if (!PG) return Promise.resolve();
    return sending || (sending = (async () => {
      if (!pg.signedIn) await pgStatus();
      const b = save.best || 1; if (!pg.ready || !pg.signedIn || b <= sent) return;
      tell('SignedIn', 'yes');
      try { await PG.submitBestStage({ score: b }); sent = b; tell('Score', 'ok'); } catch (e) { rest = performance.now() + 60000; tell('Score', 'failed'); }
    })().finally(() => { sending = null; }));
  }
  // on start only the silent check: Play Games signs the player in by itself when it can, a few seconds after the start. A
  // sign-in started by the game here showed Google's sign-in bar over the top of the screen on every launch for a player who
  // is not signed in; now that only happens when the player taps GİRİŞ (Sıralama, Ayarlar > Bulut kaydı).
  if (PG) {
    const look = () => { if (!document.hidden && (save.best || 1) > sent && performance.now() > rest && (pg.signedIn || performance.now() < 120000)) submit(); };
    look(); setInterval(look, 5000); document.addEventListener('visibilitychange', () => { if (!document.hidden) submit(); });
  }
  async function signIn() {
    let r = null; try { r = await PG.signIn(); } catch (e) { r = null; }
    pg.signedIn = !!(r && r.signedIn); tell('SignIn', pg.signedIn ? 'ok' : 'failed');
    if (!pg.signedIn) { SS.toast('Giriş yapılamadı', true); return false; }
    if (SS.gpsave) SS.gpsave.start();   // the cloud save lives in the same account
    await Promise.race([submit(), wait(4000)]); return true;
  }

  // ---------------- panel
  const dur = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h} sa ${m} dk` : `${m} dk`; };
  const ago = t => {
    if (!t) return '—';
    const d = SS.clock.dayNo() - SS.clock.dayNo(t);   // calendar days, so last night is "Dün"
    if (d <= 0) return T('Bugün'); if (d === 1) return T('Dün');
    return new Date(t).toLocaleDateString(SS.locale || (save.lang === 'tr' ? 'tr-TR' : 'en-US'), { day: 'numeric', month: 'short' });
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function open() {
    SS.openPanel('Sıralama', 'purple', body => {
      if (SS.hub) SS.hub.tabs(body, 'rank');
      worldHall(body);
      const b = save.best || 1, ti = tierOf(b), tier = TIERS[ti], next = TIERS[ti + 1];
      const pct = next ? (b - tier.at) / (next.at - tier.at) : 1;
      const hero = SS.el(`<div class="rk-stage" style="--rc:${tier.col}"><div class="rk-land"></div><i class="cab-h bare"></i><b class="ks-sign rk-sign">${tier.name}</b>
        <div class="rk-me"><i></i></div><div class="rk-info"><small>En iyi bölüm</small><b>${b}</b><div class="fa-bar rk-bar"><i style="width:${(pct * 100).toFixed(1)}%"></i><span>${next ? `${b} / ${next.at} · ${T(next.name)}` : T('En yüksek rütbe!')}</span></div></div><i class="cab-b"></i></div>`);
      body.appendChild(hero); if (SS.scene) SS.scene.region(hero.querySelector('.rk-land'), { bi: SS.BIOMES.indexOf(SS.biome()), top: 0.1, low: 0, road: 0.25 });
      if (SS.sprites) hero.querySelector('.rk-me').prepend(SS.sprites.alive(SS.heroId ? SS.heroId(0) : 'NinjaBlue', 'dress', parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--b')) || 3, 'cheer'));
      if (SS.share) body.appendChild(SS.share.row());

      const st = save.stats || {}, surv = save.surv || {}, tw = save.tower || {};
      const recs = [
        ['ic_reborn', 'Bu Doğuşta en iyi', Math.max(K.life, save.stage || 1)],
        ['ic_towerach', 'Kule katı', tw.best || 0], ['ic_wave', 'Arena rekoru', surv.best || 0],
        ['ic_rebirth', 'Doğuş', save.rebirths || 0], ['ic_bosshunt', 'Boss', SS.fmt(st.bosses || 0)],
        ['ic_reap', 'Düşman', SS.fmt(st.kills || 0)], ...(SS.wild ? [['ic_dost', 'Hayvan dostu', `${SS.wild.found()} / ${SS.wild.LIST.length}`]] : []), ['ic_clock', 'Oyun süresi', dur(K.play)],
      ];
      const hang = (o, e) => { const box = SS.el('<div class="cab rk-box"></div>'); box.appendChild(SS.cabinet.head(o)); box.appendChild(e); body.appendChild(box); };   // a paper that hangs from a beam with its name
      hang({ title: 'Rekorlar' }, SS.el(`<div class="rk-paper">${recs.map(([ic, l, v]) => `<div><img src="assets/ui/${ic}.png" alt=""><span>${l}</span><i></i><b>${v}</b></div>`).join('')}</div>`));

      if (K.lives.length) {
        const mx = Math.max(...K.lives.map(l => l.best), 1);
        hang({ title: 'Dönemler' }, SS.el(`<div class="rk-lives">${K.lives.slice(-8).map(l => `<div class="${l.best === mx ? 'peak' : ''}"><b>${l.best}</b><i style="--h:${(0.12 + l.best / mx * 0.88).toFixed(3)}"></i><small>${l.n}</small></div>`).join('')}</div>`));
        body.appendChild(SS.el('<p class="big-note">Her Doğuşta ulaşılan en iyi bölüm</p>'));
      }
      const hist = K.hist.slice().sort((x, y) => y.s - x.s).slice(0, 12);
      if (hist.length) {
        hang({ title: 'Yolculuk' }, SS.el(`<div class="rk-hist">${hist.map(h => `<div class="${TIERS.some(t => t.at > 1 && t.at <= h.s && t.at > h.s - 5) ? 'tier' : ''}"><b>${T('Bölüm')} ${h.s}</b><span>${ago(h.t)}</span></div>`).join('')}</div>`));
      }
      googleRow(body);
    });
  }

  // ---------------- the world ranking
  // the claude.ai test page: only people whom the page's owner has made more than visitors can write a score there, so whoever
  // opened the public link found one stranger on the list and never themselves. With fewer than two names there is no hall
  const pageBoard = () => ({ load: async () => {
    const rows = (await SS.board.top(10)).map((r, i) => ({ rank: i + 1, name: r.name || T('Ninja'), best: r.best, hero: 'NinjaBlue', me: !!r.me }));
    if (rows.length < 2) throw new Error('alone'); return { rows, own: rows.find(r => r.me) || null, total: 0 };
  } });
  const plate = r => `<li class="${r.me ? 'mine' : ''}"><em>${r.rank < 1000 ? r.rank : '1000+'}</em><i class="rk-f"><img src="assets/ui/face_${r.hero}.png" alt=""></i><span translate="no">${esc(r.name)}</span>${r.me ? `<u>${esc(T('SEN'))}</u>` : ''}<b>${+r.best || 1}</b></li>`;
  function worldHall(body) {
    const W = SS.worldRank && SS.worldRank.on ? SS.worldRank : null, src = W || (SS.board ? pageBoard() : null); if (!src) return;
    const box = SS.el('<div class="cab rk-top"></div>'), head = SS.cabinet.head({ title: 'Dünya sıralaması', img: 'ic_rank', note: '…' }), note = head.querySelector('small');
    const hall = SS.el(`<div class="rk-hall"><i class="pg-lamp"></i><i class="pg-lamp b"></i>${[2, 1, 3].map(k => `<button class="rk-step s${k}"><i class="rk-who"></i><p><span translate="no"></span><b></b></p></button>`).join('')}</div>`);
    const wall = SS.el('<div class="rk-world"><ol class="rk-list"></ol></div>'), list = wall.firstChild, big = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--b')) || 3;
    box.append(head, hall, SS.el('<i class="cab-b"></i>'), wall); body.appendChild(box);
    if (!W) box.style.display = 'none';
    const wait = (t, again) => { list.innerHTML = `<li class="rk-wait">${esc(T(t))}</li>`; wall.style.display = ''; if (again) { const b = SS.el(`<button class="btn blue">${esc(T('TEKRAR DENE'))}</button>`); b.onclick = () => { SS.sfx('click'); fresh(); }; list.firstChild.appendChild(b); } };
    function paint(d) {
      for (const k of [1, 2, 3]) {
        const s = hall.querySelector('.s' + k), r = d && d.rows[k - 1], who = s.querySelector('.rk-who'), id = r ? r.hero : '';
        if (s.dataset.id !== id) { s.dataset.id = id; who.innerHTML = ''; if (r && SS.sprites) { const cv = SS.sprites.alive(id, k === 1 ? 'stage' : 'wall', big, k === 1 ? 'cheer' : null); who.appendChild(cv); s.onclick = () => { SS.sfx('tick', 0); SS.sprites.swap(cv, id, 'cheer'); }; } }
        s.className = `rk-step s${k}${r ? r.me ? ' mine' : '' : ' none'}`; s.querySelector('p>span').textContent = r ? r.name : d ? T('Boş yer') : '';
        s.querySelector('p>b').innerHTML = r ? `<small>${esc(T('Bölüm'))}</small>${+r.best || 1}` : ''; const you = s.querySelector('.rk-you'); if (you) you.remove(); if (r && r.me) s.appendChild(SS.el(`<em class="rk-you">${esc(T('SEN'))}</em>`));
      }
      if (!d) return;
      const rest = d.rows.slice(3), far = d.own && d.own.rank > d.rows.length ? d.own : null;
      list.innerHTML = rest.map(plate).join('') + (far ? (far.rank > d.rows.length + 1 ? '<li class="rk-gap"><i></i><i></i><i></i></li>' : '') + plate(far) : ''); wall.style.display = rest.length || far ? '' : 'none';
      const own = list.querySelector('.mine span'); if (own && own.scrollWidth > own.clientWidth) own.nextElementSibling.remove();   // the longest names on a narrow phone: the plate is red anyway, the word gives way to the name
      const n = x => (x < 1000 ? x : '1000+'); note.textContent = !d.total ? '' : d.own ? `${T('Sıran')} ${n(d.own.rank)} / ${n(d.total)}` : `${n(d.total)} ninja`; note.style.display = d.total ? '' : 'none';
    }
    async function fresh() {
      if (src.last) paint(src.last); else { paint(null); wait('Yükleniyor…'); }
      try {
        const d = await src.load(); if (!box.isConnected) return; box.style.display = ''; paint(d);
        if (src.pending) src.pending.then(() => { if (box.isConnected) fresh(); }, () => 0);   // a slow network: one's own row arrives after the list
      }
      catch (e) { if (!box.isConnected) return; if (!W) return box.remove(); if (!src.last) { note.style.display = 'none'; wait('Sıralama yüklenemedi', true); } else { note.textContent = T('Çevrimdışı'); note.style.display = ''; } }
    }
    if (W) { nickRow(box.parentNode, box, fresh); K.told = 1; }   // the page itself says under which name one stands here: no card about it any more
    fresh();
  }

  // the player's own nickname under the wall, and the window where it is chosen
  function nickRow(body, box, fresh) {
    const W = SS.worldRank, row = SS.el('<div class="row-card rk-nick"><div class="ico face"><img alt=""></div><div class="info"><h4 translate="no"></h4><p></p></div><button class="btn blue"></button></div>'), btn = row.querySelector('.btn');
    const paint = () => {
      row.querySelector('img').src = `assets/ui/face_${SS.heroId(0)}.png`; row.querySelector('h4').textContent = W.shown ? W.name(W.nick()) : T('Sıralamada değilsin');
      row.querySelector('p').textContent = T(W.shown ? 'Takma adın: herkes seni böyle görür' : 'Kimse seni göremez'); btn.textContent = T(W.shown ? 'DEĞİŞTİR' : 'KATIL'); btn.className = `btn ${W.shown ? 'blue' : 'green'}`;
    };
    btn.onclick = () => { if (!W.shown) { W.show(true); SS.sfx('accept'); paint(); fresh(); return; } SS.sfx('click'); chooseName(() => { paint(); fresh(); }); };
    paint(); box.after(row);
  }
  function chooseName(done) {
    const W = SS.worldRank, was = W.nick(), L = [W.A.map(w => w[0]), W.B.map(w => w[0]), [...Array(99)].map((_, i) => String(i + 1).padStart(2, '0'))], at = [was[0], was[1], was[2] - 1]; let see = true, spin = 0;
    const ov = SS.el(`<div class="mz-ov dlg-ov"><div class="panel mz-box dlg nk" role="dialog" aria-modal="true"><h4>Takma adın</h4>
      <ol class="rk-list"><li class="mine"><i class="rk-f"><img src="assets/ui/face_${SS.heroId(0)}.png" alt=""></i><span class="nk-name" translate="no"></span></li></ol><p class="nk-mean"></p>
      <div class="nk-reels">${L.map((_, i) => `<div class="nk-reel" data-i="${i}"><button data-d="-1" aria-label="${T('Önceki')}"><img src="assets/ui/kit/i_back.png" alt=""></button><div class="nk-w" translate="no"><span></span><b></b><span></span></div><button data-d="1" aria-label="${T('Sonraki')}"><img src="assets/ui/kit/i_back.png" alt=""></button></div>`).join('')}</div>
      <button class="toggle on nk-see"><span>Sıralamada görün</span><b></b></button>
      <div class="btnrow"><button class="btn blue">KARIŞTIR</button><button class="btn green">TAMAM</button></div></div></div>`);
    const now = () => [at[0], at[1], at[2] + 1], reels = [...ov.querySelectorAll('.nk-reel')];
    const paint = () => {
      reels.forEach((r, i) => { const n = L[i].length, c = r.querySelectorAll('.nk-w>*'); [-1, 0, 1].forEach((d, k) => { c[k].textContent = L[i][(at[i] + d + n) % n]; }); });
      ov.querySelector('.nk-name').textContent = W.name(now()); ov.querySelector('.nk-mean').textContent = W.means(now());
    };
    const turn = (i, d) => { at[i] = (at[i] + d + L[i].length) % L[i].length; const w = reels[i].querySelector('.nk-w'); w.classList.remove('up', 'dn'); void w.offsetWidth; w.classList.add(d > 0 ? 'up' : 'dn'); SS.sfx('tick', 0); paint(); };
    reels.forEach((r, i) => {
      r.querySelectorAll('button').forEach(b => { b.onclick = () => turn(i, +b.dataset.d); });
      const w = r.querySelector('.nk-w'), [up, , down] = w.children; up.onclick = () => turn(i, -1); down.onclick = () => turn(i, 1);
      let y0 = null; w.onpointerdown = e => { y0 = e.clientY; w.setPointerCapture(e.pointerId); }; w.onpointerup = w.onpointercancel = () => { y0 = null; };   // the reel follows a finger
      w.onpointermove = e => { if (y0 !== null && Math.abs(e.clientY - y0) > 22) { turn(i, e.clientY < y0 ? 1 : -1); y0 = e.clientY; } };
    });
    const [mix, ok] = ov.querySelectorAll('.btnrow .btn'), sw = ov.querySelector('.nk-see');
    mix.onclick = () => { if (spin) return; SS.sfx('click'); const quick = matchMedia('(prefers-reduced-motion: reduce)').matches; spin = quick ? 1 : 9; const go = () => { const n = W.roll(); at[0] = n[0]; at[1] = n[1]; at[2] = n[2] - 1; paint(); SS.sfx('tick', 0); if (--spin) setTimeout(go, 45 + (9 - spin) * 9); }; go(); };
    sw.onclick = () => { see = !see; sw.classList.toggle('on', see); SS.sfx('tick', 0); };
    const close = v => { if (!ov.isConnected) return; ov.remove(); SS.sfx(v ? 'accept' : 'close', 0); if (!v) return; if (!see) W.show(false); else if (now().join() !== was.join()) W.rename(now()); else return; done(); };
    ok.onclick = () => { if (!spin) close(true); }; ov.onclick = e => { if (e.target === ov) close(false); }; ov.shut = () => close(false);
    paint(); document.body.appendChild(ov); SS.sfx('open', 0);
  }

  // Google Play Games, at the end of the page
  function googleRow(body) {
    if (!PG) return;
    const row = SS.el('<div class="row-card rk-google"><div class="ico tile"><img src="assets/ui/ic_cloud.png" alt=""></div><div class="info"><h4>Google Play Games</h4><p></p></div><button class="btn blue"></button></div>'), btn = row.querySelector('.btn');
    const set = (txt, label, fn) => { row.querySelector('p').textContent = T(txt); btn.textContent = T(label); btn.className = `btn ${fn ? 'blue' : 'grey off'}`; btn.onclick = fn ? () => { SS.sfx('click'); fn(); } : null; };
    const paint = () => pgStatus().then(s => {
      if (!s.configured || !s.ready) return row.remove();   // not set up: no half-finished row
      if (!row.isConnected) body.appendChild(row);
      if (!s.signedIn) return set('Giriş yap, kaydın yeni telefonuna da gelsin', 'GİRİŞ', () => { set('Bağlanıyor…', '…'); signIn().then(paint); });
      submit();
      set("Google'ın kendi sıralaması", 'AÇ', () => Promise.race([submit(), wait(1500)]).then(() => PG.showLeaderboard()).catch(() => SS.toast('Sıralama açılamadı', true)));
    });
    paint();
  }

  SS.ranking = { open, tier: () => TIERS[tierOf(save.best || 1)], TIERS, submit };
})();

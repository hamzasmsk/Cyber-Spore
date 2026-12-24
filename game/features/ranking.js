/* Shuriken Squad feature: Sıralama (stage ranking). The "Sıralama" tab of the Görev hub.
   - Rütbe: the best stage reached gives a ninja rank (Çırak → Efsane) with a bar to the next one.
   - Rekorlar: best stage, best of this rebirth, Kule floor, Arena record, rebirths, bosses, enemies, play time.
   - Dönemler: the peak stage of the last rebirth cycles, each a bamboo stalk, the tallest golden (is every run going further?).
   Your own ninja stands under the rank's board; records on a paper sheet, players as name plates on the dojo's wall.
   - Yolculuk: the date each 5-stage milestone was first reached.
   - Dünya sıralaması: in the Android app, the Google Play Games leaderboard "En iyi bölüm" (PlayGamesPlugin.java;
     switched off until res/values/games-ids.xml holds the ids): the first ten and the player's own place on the wall,
     AÇ opens Google's own screen. In the claude.ai test page, the players of that page (features/cloudsave.js provides
     SS.board), once there are two. Elsewhere there is no card.
   The best stage goes to the leaderboard after every start and whenever it grows (once signed in). */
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
      if (t1 > t0) setTimeout(() => SS.banner(T('YENİ RÜTBE!'), `${T(TIERS[t1].name)} · ${T('Bölüm')} ${b}`, 'win'), 1600);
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
  const dur = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); const en = save.lang !== 'tr'; return h ? `${h}${en ? 'h' : 'sa'} ${m}${en ? 'm' : 'dk'}` : `${m}${en ? 'm' : 'dk'}`; };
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
      const b = save.best || 1, ti = tierOf(b), tier = TIERS[ti], next = TIERS[ti + 1];
      const pct = next ? (b - tier.at) / (next.at - tier.at) : 1;
      const hero = SS.el(`<div class="rk-stage" style="--rc:${tier.col}"><div class="rk-land"></div><i class="cab-h bare"></i><b class="ks-sign rk-sign">${tier.name}</b>
        <div class="rk-me"><i></i></div><div class="rk-info"><small>En iyi bölüm</small><b>${b}</b><div class="fa-bar rk-bar"><i style="width:${(pct * 100).toFixed(1)}%"></i><span>${next ? `${b} / ${next.at} · ${T(next.name)}` : T('En yüksek rütbe!')}</span></div></div><i class="cab-b"></i></div>`);
      body.appendChild(hero); if (SS.scene) SS.scene.region(hero.querySelector('.rk-land'), { bi: SS.BIOMES.indexOf(SS.biome()), top: 0.1, low: 0, road: 0.25 });
      if (SS.sprites) hero.querySelector('.rk-me').prepend(SS.sprites.alive(SS.heroId ? SS.heroId(0) : 'NinjaBlue', 'dress', parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--b')) || 3, 'cheer'));

      const st = save.stats || {}, surv = save.surv || {}, tw = save.tower || {};
      const recs = [
        ['ic_reborn', 'Bu Doğuşta en iyi', Math.max(K.life, save.stage || 1)],
        ['ic_towerach', 'Kule katı', tw.best || 0], ['ic_wave', 'Arena rekoru', surv.best || 0],
        ['ic_rebirth', 'Doğuş', save.rebirths || 0], ['ic_bosshunt', 'Boss', SS.fmt(st.bosses || 0)],
        ['ic_reap', 'Düşman', SS.fmt(st.kills || 0)], ...(SS.wild ? [['ic_dost', 'Hayvan dostu', `${SS.wild.found()} / ${SS.wild.LIST.length}`]] : []), ['ic_clock', 'Oyun süresi', dur(K.play)],
      ];
      const hang = (o, e) => { const box = SS.el('<div class="cab rk-box"></div>'); box.appendChild(SS.cabinet.head(o)); box.appendChild(e); body.appendChild(box); };   // a paper that hangs from a beam with its name
      hang({ title: 'Rekorlar' }, SS.el(`<div class="rk-paper">${recs.map(([ic, l, v]) => `<div><img src="assets/ui/${ic}.png" alt=""><span>${l}</span><i></i><b>${v}</b></div>`).join('')}</div>`));

      // world leaderboard
      const wl = SS.el(`<div class="rk-world"><div class="rk-wh"><img src="assets/ui/ic_rank.png" alt=""><div><b>Dünya sıralaması</b><span class="rk-ws"></span></div><button class="btn grey off rk-wb">…</button></div><ol class="rk-list"></ol></div>`);
      body.appendChild(wl);
      paintWorld(wl);

      if (K.lives.length) {
        const mx = Math.max(...K.lives.map(l => l.best), 1);
        hang({ title: 'Dönemler' }, SS.el(`<div class="rk-lives">${K.lives.slice(-8).map(l => `<div class="${l.best === mx ? 'peak' : ''}"><b>${l.best}</b><i style="--h:${(0.12 + l.best / mx * 0.88).toFixed(3)}"></i><small>${l.n}</small></div>`).join('')}</div>`));
        body.appendChild(SS.el('<p class="big-note">Her Doğuşta ulaşılan en iyi bölüm</p>'));
      }
      const hist = K.hist.slice().sort((x, y) => y.s - x.s).slice(0, 12);
      if (hist.length) {
        hang({ title: 'Yolculuk' }, SS.el(`<div class="rk-hist">${hist.map(h => `<div class="${TIERS.some(t => t.at > 1 && t.at <= h.s && t.at > h.s - 5) ? 'tier' : ''}"><b>${T('Bölüm')} ${h.s}</b><span>${ago(h.t)}</span></div>`).join('')}</div>`));
      }
    });
  }

  // the names on the wall: load() gives [{ rank, name, best, me }]
  const plate = r => `<li class="${r.me ? 'mine' : ''} ${r.rank > 0 && r.rank < 4 ? 'p' + r.rank : ''}"><em>${r.rank > 0 ? (r.rank < 1e5 ? r.rank : SS.fmt(r.rank)) : '–'}</em><span>${esc(r.name || T('Ninja'))}${r.me ? ` (${esc(T('sen'))})` : ''}</span><b>${+r.best || 1}</b></li>`;
  async function hangNames(list, load) {
    const say = t => { if (list.isConnected) list.innerHTML = `<li class="rk-wait">${esc(T(t))}</li>`; };
    say('Yükleniyor…');
    try { const rows = await load(); if (!rows || !rows.length) say('Henüz kimse yok, ilk sen ol!'); else if (list.isConnected) list.innerHTML = rows.map(plate).join(''); }
    catch (e) { say('Sıralama yüklenemedi'); }
  }
  function paintWorld(wl) {
    const st = wl.querySelector('.rk-ws'), btn = wl.querySelector('.rk-wb'), list = wl.querySelector('.rk-list');
    const set = (txt, label, on, fn) => { st.textContent = T(txt); btn.textContent = T(label); btn.className = `btn ${on ? 'blue' : 'grey off'} rk-wb`; btn.onclick = on ? () => { SS.sfx('click'); fn(); } : null; };
    if (PG) {
      wl.style.display = 'none';
      set('Bağlanıyor…', '…', false);
      pgStatus().then(s => {
        if (!s.configured || !s.ready) { wl.remove(); return; }   // not set up yet: no half-finished card
        wl.style.display = '';
        if (!s.signedIn) return set('Google Play Games ile giriş yap', 'GİRİŞ', true, () => { set('Bağlanıyor…', '…', false); signIn().then(() => { if (wl.isConnected) paintWorld(wl); }); });
        set('Tüm oyuncular arasında yerini gör', 'AÇ', true, () => Promise.race([submit(), wait(1500)]).then(() => PG.showLeaderboard()).catch(() => SS.toast('Sıralama açılamadı', true)));
        // the player's own score first, so it is among the names; someone further down hangs under the first ten
        hangNames(list, async () => {
          await Promise.race([submit(), wait(4000)]);
          const r = await PG.topScores({ count: 10 }), rows = (r && r.rows) || [];
          return r && r.own && !rows.some(x => x.me) ? [...rows, r.own] : rows;
        });
      });
      return;
    }
    if (SS.board) {
      // only people whom the page's owner has made more than visitors can write a score there: whoever opened the public link
      // found one stranger on the list, and never themselves. With fewer than two names it is no ranking, so there is no card
      if (!wl.dataset.on) wl.style.display = 'none';
      SS.board.top(10).catch(() => []).then(rows => {
        if (!rows || rows.length < 2) { wl.remove(); return; }
        wl.dataset.on = 1; wl.style.display = '';
        set('Bu sayfadaki oyuncular', '↻', true, () => paintWorld(wl));
        hangNames(list, async () => rows.map((r, i) => ({ ...r, rank: i + 1 })));
      });
      return;
    }
    wl.remove();   // no leaderboard on this platform
  }

  SS.ranking = { open, tier: () => TIERS[tierOf(save.best || 1)], TIERS, submit };
})();

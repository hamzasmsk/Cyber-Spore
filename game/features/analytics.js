/* Shuriken Squad — analytics (GameAnalytics JavaScript SDK, vendor/GameAnalytics.min.js, MIT).
   What it answers: how many players come back (day 1 / 7 / 30, automatic from sessions), where they stop
   (boss progression per stage), which systems they find (first opening of every menu, goals), what they buy and
   which rewarded ads they watch. Nothing personal is sent: GameAnalytics uses a random install id.
   Off in web previews and tests (analytics.config.js: enabled 'native'), and in every copy that is not a release: version.js
   still says 1.0.0 there. The tests that imitate the phone app counted as hundreds of new players until December 2026.
   A player can turn it off in Ayarlar.
   Every call goes through send(), so a missing SDK or a network error never touches the game. */
'use strict';
(() => {
  const SS = window.SS, C = window.SS_ANALYTICS || {};
  if (!SS) return;
  const save = SS.save;
  const native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  const forced = /[?&]ga=1\b/.test(location.search);
  const release = !!window.SS_VERSION && window.SS_VERSION !== '1.0.0';
  const wanted = C.enabled === 'always' || (C.enabled === 'native' && native && release) || forced;
  const optOut = () => save.noTrack === true;
  const GA = window.gameanalytics && window.gameanalytics.GameAnalytics;
  const E = window.gameanalytics || {};
  let ready = false;
  const log = [];   // last events (visible in the test panel / tests even when nothing is sent)
  function send(kind, ...args) {
    log.push([kind, ...args]); if (log.length > 60) log.shift();
    if (!ready || optOut()) return;
    try { GA[kind](...args); } catch (e) { /* never break the game for analytics */ }
  }
  if (wanted && GA && C.gameKey && C.secretKey) {
    try {
      GA.setEnabledInfoLog(forced);
      GA.configureBuild(`${native ? 'android' : 'web'} ${window.SS_VERSION || '1.0'}`);
      GA.configureAvailableCustomDimensions01(['tr', 'en', 'es', 'pt', 'de', 'fr', 'id', 'ru']);
      GA.configureAvailableCustomDimensions02(['free', 'payer']);
      GA.configureAvailableResourceCurrencies(['gems']);
      GA.configureAvailableResourceItemTypes(['weapon', 'star', 'skin', 'fxskin', 'shop', 'boss', 'purchase', 'ad', 'reward']);
      GA.setCustomDimension01(SS.lang || save.lang || 'en');
      GA.setCustomDimension02(save.mon && save.mon.log && save.mon.log.length ? 'payer' : 'free');
      GA.initialize(C.gameKey, C.secretKey);
      GA.setEnabledEventSubmission(!optOut());
      ready = true;
    } catch (e) { ready = false; }
  }
  // ---------------- script errors on real phones (GameAnalytics → Quality → Errors): message + file:line, each
  // distinct one once per session, at most 10, so a bug that only some devices hit is still seen
  const SEV = (E.EGAErrorSeverity || {}).Error || 4, sentErr = new Set();
  function reportError(msg, where) {
    const m = `${String(msg || 'error').slice(0, 300)} @ ${where || '?'} v${window.SS_VERSION || '?'}`;
    if (sentErr.has(m) || sentErr.size >= 10) return; sentErr.add(m);
    send('addErrorEvent', SEV, m);
  }
  window.addEventListener('error', e => { if (e && e.message) reportError(e.message, `${String(e.filename || '').split('/').pop()}:${e.lineno || 0}`); });
  window.addEventListener('unhandledrejection', e => { const r = e && e.reason; if (r && (r.stack || r.message)) reportError(r.message || r, (String(r.stack || '').split('\n')[1] || '').trim().split('/').pop()); });

  // ---------------- first-session funnel (each step once per install, value = minutes played so far): where do new
  // players stop? GameAnalytics → Explore → design events "FTUE:*", compare the counts step by step
  // saves from before the funnel existed are not new players: they skip it (no burst of old steps)
  const fresh = !save.ftue, F = save.ftue = save.ftue || {};
  if (fresh && ((save.best || 1) > 1 || (save.lv && save.lv.power > 0))) for (const id of ['start', 'kill', 'upgrade', 'step2', 'boss1', 'stage3', 'weapon2', 'ninja2', 'perk1', 'stage10', 'rebirth1', 'stage20']) F[id] = 1;
  const playMin = () => Math.round(((save.rank && save.rank.play) || 0) / 6) / 10;
  const step = (n, id) => { if (F[id]) return; F[id] = 1; send('addDesignEvent', `FTUE:${String(n).padStart(2, '0')}_${id}`, playMin()); };
  step(1, 'start');
  SS.HOOKS.kill.push(() => step(2, 'kill'));
  SS.HOOKS.buy.push(() => step(3, 'upgrade'));
  SS.HOOKS.update.push(() => {
    if (save.sub >= 2 || save.stage > 1) step(4, 'step2');
    if ((save.best || 1) >= 3) step(6, 'stage3');
    if ((save.wbest || 0) >= 1) step(7, 'weapon2');
    if ((save.team || 1) >= 2) step(8, 'ninja2');
    if ((save.best || 1) >= 10) step(10, 'stage10');
    if ((save.best || 1) >= 20) step(12, 'stage20');
  });
  SS.HOOKS.bossWin.push(() => step(5, 'boss1'));
  SS.HOOKS.perk && SS.HOOKS.perk.push(() => step(9, 'perk1'));
  SS.HOOKS.rebirth.push(() => step(11, 'rebirth1'));

  const P = E.EGAProgressionStatus || { Start: 1, Complete: 2, Fail: 3 };
  const pad = n => String(n).padStart(3, '0');
  const H = SS.HOOKS;

  // ---------------- progression: every main boss attempt (where do players get stuck?)
  H.bossStart.push(b => { if (b && !b.ex) send('addProgressionEvent', P.Start, 'stage', pad(save.stage)); });
  H.bossWin.push(() => send('addProgressionEvent', P.Complete, 'stage', pad(save.stage)));
  H.bossFail.push(() => send('addProgressionEvent', P.Fail, 'stage', pad(save.stage)));
  // adaptive difficulty factor after each boss (features: game.js ddaAfterBoss); averaged per stage band in the dashboard
  const dda = () => { const k = save.dda && save.dda.k; if (k) send('addDesignEvent', `Dda:K:${pad(Math.min(99, Math.floor((save.stage - 1) / 10) * 10 + 1))}`, Math.round(k * 100) / 100); };
  H.bossWin.push(dda); H.bossFail.push(dda);
  H.tower && H.tower.push(f => send('addDesignEvent', 'Tower:Floor', f));
  H.rebirth.push(gain => send('addDesignEvent', 'Rebirth:Done', (save.rebirths || 0) + 1, { stage: save.stage, gain }));
  H.ko.push(() => send('addDesignEvent', 'Squad:KO', save.stage));
  H.perk && H.perk.push(p => send('addDesignEvent', `Perk:${(p && p.id) || 'x'}`));
  H.star && H.star.push(() => send('addDesignEvent', `Weapon:Star:${save.gun}`, save.wstar[save.gun] || 1));

  // ---------------- first opening of each menu, goals, weapons (do players find the systems?)
  const seen = save.gaSeen = save.gaSeen || {};
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#ui .sbtn, #bar .sbtn, .rcard, .v-tile, #settingsTop'); if (!b || b.classList.contains('m-lock')) return;
    const k = b.id || b.dataset.open; if (!k || seen[k]) return;
    seen[k] = 1; send('addDesignEvent', `Menu:First:${k}`, save.best || 1);
  }, true);
  let goals = Object.keys((save.goals && save.goals.done) || {}).length;
  let wbest = save.wbest || 0, best = save.best || 1;
  setInterval(() => {
    const g = save.goals && save.goals.done ? Object.keys(save.goals.done) : [];
    if (g.length > goals) { goals = g.length; send('addDesignEvent', `Goal:${g[g.length - 1]}`, save.best || 1); }
    if ((save.wbest || 0) > wbest) { wbest = save.wbest; send('addDesignEvent', `Weapon:Unlock:${wbest}`, save.best || 1); }
    if ((save.best || 1) > best) { best = save.best; if (best % 5 === 0) send('addDesignEvent', 'Stage:Best', best); }
  }, 2000);

  // ---------------- money: purchases and rewarded ads
  H.purchase.push(p => {
    if (!p) return;
    const usd = parseFloat(String(p.usd || '').replace(/[^0-9.]/g, '')) || 0;
    send('addBusinessEvent', 'USD', Math.round(usd * 100), p.kind || 'item', p.id, 'shop');
    if (p.gems) send('addResourceEvent', (E.EGAResourceFlowType || {}).Source || 1, 'gems', p.gems, 'purchase', p.id);
    if (ready && GA) try { GA.setCustomDimension02('payer'); } catch (e) { /* ignore */ }
  });
  const wrapAds = () => {
    const A = SS.Ads; if (!A || A.__ga) return; A.__ga = true;
    const show = A.show.bind(A);
    A.show = async (pl, quiet) => {
      const ok = await show(pl, quiet);   // pass "quiet" on: dropping it put a 'reward received' note after every boss in the ad-free build
      const T = E.EGAAdType || { RewardedVideo: 2 }, Ac = E.EGAAdAction || { RewardReceived: 4, FailedShow: 3 };
      send('addAdEvent', ok ? Ac.RewardReceived : Ac.FailedShow, T.RewardedVideo, 'admob', String(pl || 'reward'));
      return ok;
    };
  };
  wrapAds(); setTimeout(wrapAds, 0);
  // interstitials (features/monetize.js): shown / failed, by where they played
  SS.HOOKS.interstitial = SS.HOOKS.interstitial || [];
  SS.HOOKS.interstitial.push((ok, where) => { const T = E.EGAAdType || { Interstitial: 4 }, Ac = E.EGAAdAction || { Show: 2, FailedShow: 3 }; send('addAdEvent', ok ? Ac.Show : Ac.FailedShow, T.Interstitial, 'admob', String(where || 'break')); });
  // offers shown (does a popup lead to a purchase?)
  const offers = save.mon && save.mon.offers;
  if (offers) { const shown = {}; for (const k in offers) shown[k] = offers[k].shown; setInterval(() => { for (const k in offers) if (offers[k].shown && offers[k].shown !== shown[k]) { shown[k] = offers[k].shown; send('addDesignEvent', `Offer:Show:${k}`, save.best || 1); } }, 3000); }

  // ---------------- player choice: Ayarlar → "Analiz verisi" toggle
  new MutationObserver(() => {
    if (document.getElementById('pTitle').dataset.k !== 'Ayarlar') return;
    const w = document.querySelector('#pBody .fa-mwrap'); if (!w || w.querySelector('.ga-opt')) return;
    const on = !optOut();
    const paint = r => { const v = !optOut(); r.classList.toggle('on', v); r.querySelector('em').textContent = SS.t ? SS.t(v ? 'AÇIK' : 'KAPALI') : (v ? 'AÇIK' : 'KAPALI'); };
    const row = SS.el(`<button class="toggle fa-toggle ga-opt ${on ? 'on' : ''}"><img src="assets/ui/ic_chart.png" alt=""><span>Anonim kullanım verisi<small>Oyunu geliştirmemize yardım eder · kişisel veri yok</small></span><em></em><b></b></button>`);
    paint(row);
    row.onclick = () => { save.noTrack = !optOut(); if (ready) try { GA.setEnabledEventSubmission(!save.noTrack); } catch (e) { /* ignore */ } SS.persist(); paint(row); SS.sfx('click'); };
    const tg = w.querySelector('.toggles'); (tg || w).appendChild(row);
  }).observe(document.getElementById('pBody'), { childList: true });

  // ---------------- balance: how long each stage takes, where the gold goes, which cards are offered vs. taken
  // Stage:Time:<stage> = minutes of play (app in front) from reaching the previous best stage to this one
  const K = () => save.rank || {};
  let stBest = save.best || 1, stAt = K().play || 0;
  setInterval(() => {
    const b = save.best || 1;
    if (b > stBest) { const now = K().play || 0; if (b <= 60) send('addDesignEvent', `Stage:Time:${pad(b)}`, Math.round((now - stAt) / 6) / 10); stBest = b; stAt = now; }
  }, 2000);
  // Upgrade:<power|speed|money> every 10 levels bought, value = stage (which upgrades players lean on, and when)
  H.buy && H.buy.push(k => { const lv = save.lv && save.lv[k]; if (lv && lv % 10 === 0) send('addDesignEvent', `Upgrade:${k}`, save.stage); });
  // Boss:Time:<stage> = seconds a won fight took (how close the timer was)
  let bossT0 = 0; H.bossStart.push(b => { if (b && !b.ex) bossT0 = SS.R.t; });
  H.bossWin.push(() => { if (bossT0) send('addDesignEvent', `Boss:Time:${pad(save.stage)}`, Math.round(SS.R.t - bossT0)); bossT0 = 0; });
  // Perk:Offer:<id> for every card shown (pick rate = Perk:<id> / Perk:Offer:<id>)
  if (SS.perks) new MutationObserver(() => {
    const ov = document.querySelector('#ui .pk-ov .pk-row'); if (!ov || ov.dataset.ga) return; ov.dataset.ga = '1';
    for (const c of ov.querySelectorAll('.pk-card[data-id]')) send('addDesignEvent', `Perk:Offer:${c.dataset.id}`);
  }).observe(document.getElementById('ui'), { childList: true });

  // ---------------- Remote Configs: re-balance without a new release (game.js TUNE, store/DENGE.md)
  // keys "tune_<name>" with a number; the values are clamped to a safe range in game.js setTune and remembered in
  // save.tune so the next start uses them from the first second
  function pullTune() {
    if (!ready || !GA || !GA.isRemoteConfigsReady || !GA.isRemoteConfigsReady()) return;
    const o = {};
    for (const k in SS.TUNE_DEF || {}) {
      let v = null; try { v = GA.getRemoteConfigsValueAsString('tune_' + k, ''); } catch (e) { v = null; }
      if (v !== null && v !== '' && isFinite(+v)) o[k] = +v;
    }
    // keys removed from the dashboard fall back to the built-in value
    const full = { ...SS.TUNE_DEF, ...o }, ch = SS.setTune(full);
    save.tune = o; SS.persist && SS.persist();
    if (ch.length) send('addDesignEvent', 'Tune:Applied', ch.length);
  }
  if (ready && GA && GA.addRemoteConfigsListener) {
    try { GA.addRemoteConfigsListener({ onRemoteConfigsUpdated: pullTune }); } catch (e) { /* ignore */ }
    setTimeout(pullTune, 4000);
  }

  SS.analytics = { get ready() { return ready; }, log, send, pullTune };
})();

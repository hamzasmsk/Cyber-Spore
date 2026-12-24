/* Shuriken Squad — native app glue (only active inside the Capacitor app; a no-op in the browser).
   - Save backup: iOS can evict WebView storage, so the save is mirrored to @capacitor/preferences and restored
     on launch if localStorage came back empty.
   - Android back button closes the open panel, otherwise asks before leaving the game (Testers Community report).
   - Full screen: the phone tells how far its camera hole reaches in (ScreenPlugin.java); the top row starts below it.
   - Vibration uses @capacitor/haptics (navigator.vibrate does not exist on iOS).
   - Store rating: once, at a happy moment (a boss beaten, stage 12+, from the third session on) the system's own
     in-app review sheet is requested (@capacitor-community/in-app-review). The store decides whether it shows.
   - A newer version: Google Play's own full-screen update page at the start (UpdatePlugin.java).
   - Cloud save: the save mirrored into Preferences is included in Android Auto Backup (res/xml/*_rules.xml). */
'use strict';
(() => {
  const cap = window.Capacitor, SS = window.SS;
  if (!cap || !cap.isNativePlatform || !cap.isNativePlatform() || !SS) return;
  const KEY = 'swarmsquad_idle_v1', Pl = n => cap.Plugins && cap.Plugins[n];
  const Prefs = Pl('Preferences'), App = Pl('App'), Haptics = Pl('Haptics');
  if (Prefs) {
    // restore first, mirror after: until the app's own copy has been checked nothing is written back to it, and the
    // page is reloaded with saving switched off, so a fresh stage-1 save can never overwrite the copy being restored
    let ready = false;
    const startedFresh = !SS.loadInfo || SS.loadInfo.from === 'new', localT = SS.save.t || 0;
    const mirror = () => { if (!ready || SS.R.noSave) return; try { const v = localStorage.getItem(KEY); if (v) Prefs.set({ key: KEY, value: v }); } catch (e) { /* ignore */ } };
    Prefs.get({ key: KEY }).then(r => {
      const v = r && r.value; let o = null; try { o = v ? JSON.parse(v) : null; } catch (e) { o = null; }
      const valid = o && typeof o.stage === 'number' && o.lv && typeof o.lv === 'object';
      // the app's copy wins when the WebView storage came back empty, or when it is clearly newer (storage evicted
      // and partly rebuilt, or an Auto Backup restore)
      if (valid && (startedFresh || (o.t || 0) > localT + 60000)) {
        SS.R.noSave = true;
        try { localStorage.setItem(KEY, v); } catch (e) { /* ignore */ }
        location.reload(); return;
      }
      ready = true; mirror();
    }).catch(() => { ready = true; });
    setInterval(mirror, 4000);   // the app's own copy follows the save within seconds
    document.addEventListener('visibilitychange', () => { if (document.hidden) { SS.persist(); mirror(); } });
    window.addEventListener('pagehide', () => { SS.persist(); mirror(); });
    SS.HOOKS.purchase && SS.HOOKS.purchase.push(() => { SS.persist(); mirror(); });
  }
  if (App && App.addListener) App.addListener('backButton', () => {
    const dlg = document.querySelector('.dlg-ov');
    if (dlg) dlg.shut();
    else if (SS.powersave && SS.powersave.on) SS.powersave.exit();
    else if (!document.getElementById('panel').classList.contains('hidden')) SS.closePanel();
    else if (SS.story && SS.story.on) SS.story.finish();
    else if (document.querySelector('.pk-ov, .ch-ov')) { /* a card pick or chest is on screen: it needs a tap, back does nothing */ }
    else if (document.querySelector('.ko-card, .mz-card, .un-card')) document.querySelectorAll('.ko-card, .mz-card, .un-card').forEach(c => c.classList.contains('un-card') ? c.click() : c.remove());   // the menu card closes through its own handler (flow bookkeeping)
    else SS.ask({ title: 'Oyundan çıkılsın mı?', text: 'Takımın sen yokken de savaşmaya devam eder.', ok: 'ÇIK', color: 'red', icon: 'ic_team' }).then(y => { if (!y) return; SS.persist(); if (App.exitApp) App.exitApp(); else if (App.minimizeApp) App.minimizeApp(); });
  });
  const Screen = Pl('Screen');
  if (Screen) {
    const put = e => { for (const k of ['t', 'r', 'b', 'l']) document.documentElement.style.setProperty('--cut-' + k, (+e[k] || 0) + 'px'); window.dispatchEvent(new Event('resize')); };
    Screen.edges().then(put).catch(() => {}); Screen.addListener('edges', put);
  }
  const Review = Pl('InAppReview');
  if (Review && SS.HOOKS.bossWin) SS.HOOKS.bossWin.push(() => {
    const s = SS.save;
    if (s.reviewAsked || s.rated || (s.best || 1) < 12 || (s.sessions || 1) < 3) return;
    s.reviewAsked = Date.now(); SS.persist();
    const ask = () => { Review.requestReview().catch(() => {}); };
    setTimeout(() => { if (SS.flow) SS.flow.request('review', ask, 8, false); else ask(); }, 2500);
  });
  // A newer version is on Google Play: its own full-screen "update" page opens in the first calm moment after the start, and
  // once more when the player comes back half a day later (a phone keeps the game in its memory for days). Whoever declines
  // plays on with the version they have. An update that was broken off half way goes on when the game is back in front.
  // The update starts the game again, so the gold earned while away is handed over first (SS.settled).
  const Update = Pl('Update');
  if (Update && SS.flow) {
    let asked = -Infinity, no = -Infinity, busy = false, open = false, late = 0;
    const shut = () => { clearTimeout(late); if (open) { open = false; SS.R.paused = false; } };
    const go = () => {
      if (!SS.settled || document.hidden) { setTimeout(line, 500); return false; }
      asked = SS.now(); SS.persist(); open = SS.R.paused = true; late = setTimeout(shut, 8000);   // a page that never comes does not hold the game
      Update.start().then(r => { if (!r || !r.ok) no = SS.now(); }, () => { no = SS.now(); }).then(shut);
    };
    const line = () => { if (SS.settled) SS.flow.request('update', go, -1, false); else setTimeout(line, 500); };
    const look = async () => {
      if (busy) return; busy = true;
      try { const u = await Update.check(), t = SS.now(); if (u.state === 3 ? t - no > 6e4 : u.state === 2 && u.can && t - asked > 432e5) line(); }
      catch (e) { /* no connection, or a copy that did not come from Google Play: nothing to offer */ }
      busy = false;
    };
    look(); if (App && App.addListener) { App.addListener('pause', () => clearTimeout(late)); App.addListener('resume', () => { shut(); look(); }); }
  }
  if (Haptics) SS.vibrate = ms => { if (SS.save.vibrate !== false) Haptics.impact({ style: ms > 60 ? 'HEAVY' : 'LIGHT' }).catch(() => {}); };
})();

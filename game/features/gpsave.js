/* Shuriken Squad — cloud save in the Android app: one Google Play Games saved-games slot (PlayGamesPlugin.java
   loadSave / writeSave) that follows the player to a new phone, next to Android's own daily backup (native.js).
   - On start, once native.js has checked its own copy, the cloud copy is read for a player signed in to Play Games.
     When it is further ahead (more rebirths, a better stage): a fresh device takes it at once; a device with its own
     progress asks which one to keep.
   - Nothing is written to the cloud before that read has succeeded, so a failed read can never let a fresh save
     replace a good one.
   - Afterwards the save goes up when it has changed, at most every 2 minutes, and when the app goes to the
     background; Ayarlar shows the last backup, a manual YEDEKLE and, signed out, the Play Games sign-in.
   Anywhere else (browser, iOS, Play Games not set up) this file does nothing. */
'use strict';
(() => {
  const SS = window.SS, cap = window.Capacitor;
  if (!SS || !cap || !cap.isNativePlatform || !cap.isNativePlatform() || (cap.getPlatform && cap.getPlatform() !== 'android')) return;
  const PG = (cap.Plugins && cap.Plugins.PlayGames) || (cap.registerPlugin && cap.registerPlugin('PlayGames'));
  if (!PG) return;
  const KEY = SS.SAVE_KEY || 'swarmsquad_idle_v1', $ = id => document.getElementById(id);
  let phase = 'wait';   // wait: not read yet · ok: read, writes allowed · out: signed out · off: no Play Games here
  let upT = 0, upAt = 0, busy = false, tries = 0;

  // how far a save has come: rebirths first (each one starts the stages again), then the best stage
  const score = o => (o.rebirths || 0) * 10000 + Math.max(o.best || 1, o.stage || 1);
  const sum = o => `Bölüm ${Math.max(o.best || 1, o.stage || 1)} · ${o.rebirths || 0} Doğuş`;
  const valid = o => o && typeof o === 'object' && typeof o.stage === 'number' && o.lv && typeof o.lv === 'object';

  // take the cloud copy: it becomes this device's save (also native.js's own copy, or it would put the old one back)
  function take(cloud) {
    SS.R.noSave = true;
    cloud.t = SS.now(); cloud.tMax = Math.max(cloud.tMax || 0, cloud.t);   // the newest copy everywhere now
    cloud.clk = SS.save.clk;   // the other phone's own timer means nothing here (the clock in game.js)
    const json = JSON.stringify(cloud);
    try { localStorage.setItem(KEY, json); } catch (e) { SS.R.noSave = false; return; }
    const Prefs = cap.Plugins && cap.Plugins.Preferences, done = () => setTimeout(() => location.reload(), 900);
    SS.toast('Bulut kaydı yüklendi');
    if (Prefs && Prefs.set) Prefs.set({ key: KEY, value: json }).then(done, done); else done();
  }
  // both phones have come some way: the player picks; this device's save then goes up (it is the one kept)
  function ask(cloud) {
    if (!$('panel').classList.contains('hidden') || document.querySelector('.pk-ov,.ch-ov,.ks-ov')) { setTimeout(() => ask(cloud), 1000); return; }   // after the welcome-back or a daily reward panel
    SS.openPanel('Bulut kaydı', 'blue', body => {
      body.appendChild(SS.el('<p class="big-note">Bulutta daha ileri bir kayıt var.</p>'));
      body.appendChild(SS.el(`<div class="row-card"><div class="ico tile"><img src="assets/ui/ic_cloud.png" alt=""></div><div class="info"><h4>Bulutta</h4><p>${sum(cloud)}</p></div></div>`));
      body.appendChild(SS.el(`<div class="row-card"><div class="ico tile"><img src="assets/ui/ic_save.png" alt=""></div><div class="info"><h4>Bu cihazda</h4><p>${sum(SS.save)}</p></div></div>`));
      const r = SS.el('<div class="btnrow"><button class="btn green">BULUTTAKİNİ YÜKLE</button><button class="btn grey">BU CİHAZDAKİ KALSIN</button></div>');
      const [a, b] = r.querySelectorAll('.btn');
      a.onclick = () => { SS.sfx('accept'); SS.closePanel(); take(cloud); };
      b.onclick = () => { SS.sfx('click'); SS.closePanel(); phase = 'ok'; up('first'); };
      body.appendChild(r);
    });
  }
  async function start() {
    if (SS.R.noSave || phase === 'ok') return;   // native.js is putting its own copy back: this run ends in a reload
    let st = null; try { st = await PG.status(); } catch (e) { st = null; }
    if (!st || !st.ready) { phase = 'off'; return; }
    if (!st.signedIn) {   // Play Games signs a player in by itself a moment after the start when it can: look again a few times
      phase = 'out'; if (++tries < 5) setTimeout(start, 6000); paint(); return;
    }
    let r = null; try { r = await PG.loadSave(); } catch (e) { r = null; }
    if (!r) { phase = 'wait'; if (++tries < 8) setTimeout(start, 30000); return; }   // a failed read: try later, never write
    let cloud = null; try { cloud = r.data ? JSON.parse(r.data) : null; } catch (e) { cloud = null; }
    if (!valid(cloud)) cloud = null;   // an empty slot (or not a save of this game)
    // started over on purpose (Ayarlar > SIFIRLA): the older cloud copy is what the player wanted gone; this save goes up
    const local = SS.save, over = cloud && (local.startOver || 0) > (cloud.t || 0), ahead = cloud && !over && (score(cloud) > score(local) || (score(cloud) === score(local) && (cloud.t || 0) > (local.t || 0) + 60000));
    if (ahead) {
      const fresh = !local.startOver && !(local.rebirths > 0) && (local.best || 1) <= 3;   // a new phone (or a new install) takes it at once
      if (fresh) return take(cloud);
      return ask(cloud);
    }
    phase = 'ok'; paint(); up('first');
  }
  // up: the save goes to the cloud ('first' and 'bg' skip the 2-minute pause, 'hand' also says so)
  async function up(why) {
    if (phase !== 'ok' || busy || SS.R.noSave) return;
    SS.persist();
    const t = SS.save.t || 0;
    if (why !== 'hand' && t === upT) return;   // nothing new
    if (!why && SS.now() - upAt < 120000) return;
    const data = localStorage.getItem(KEY); if (!data) return;
    busy = true;
    try {
      await PG.writeSave({ data, desc: sum(SS.save), played: Math.round(((SS.save.rank && SS.save.rank.play) || 0) * 1000) });
      upT = t; upAt = SS.now();
      if (why === 'hand') SS.toast('Buluta yedeklendi', true);
    } catch (e) { if (why === 'hand') SS.toast('Yedeklenemedi, sonra tekrar dene', true); }
    busy = false; paint();
  }
  setInterval(() => up(), 30000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) up('bg'); });
  setTimeout(start, 3500);   // after native.js has read its own copy (it reloads at once when it puts one back)

  // Ayarlar: the cloud save row, under the auto-save row
  const ago = () => { if (!upAt) return 'Yedek: henüz yok'; const s = Math.round((SS.now() - upAt) / 1000); return s < 60 ? `Yedek: ${s} sn önce` : `Yedek: ${Math.round(s / 60)} dk önce`; };
  let row = null;
  function paint() {
    if (!row || !row.isConnected) return;
    const small = row.querySelector('small'), btn = row.querySelector('.btn'), T = SS.t || (x => x);
    if (phase === 'out') { small.textContent = T('Google Play Games ile giriş yap'); btn.textContent = T('GİRİŞ'); btn.className = 'btn blue'; }
    else { small.textContent = T(ago()); btn.textContent = T('YEDEKLE'); btn.className = 'btn ' + (phase === 'ok' ? 'green' : 'grey off'); }
  }
  new MutationObserver(() => {
    if ($('pTitle').dataset.k !== 'Ayarlar' || phase === 'off') return;
    const w = document.querySelector('#pBody .fa-mwrap'); if (!w || w.querySelector('.gp-cloud')) return;
    row = SS.el('<div class="toggles gp-cloud"><div class="vol sv-now"><img src="assets/ui/ic_cloud.png" alt=""><label>Bulut kaydı<small></small></label><button class="btn green">YEDEKLE</button></div></div>');
    row.querySelector('.btn').onclick = () => {
      SS.sfx('click');
      if (phase === 'out') PG.signIn().catch(() => null).then(r => { if (!r || !r.signedIn) SS.toast('Giriş yapılamadı', true); else if (SS.ranking) SS.ranking.submit(); tries = 0; start(); });
      else up('hand');
    };
    const after = w.querySelector('.vol.sv-now'), host = after && after.parentNode;
    if (host && host.parentNode === w) w.insertBefore(row, host.nextSibling); else w.appendChild(row);
    paint();
    const tick = setInterval(() => { if (!row || !row.isConnected) return clearInterval(tick); paint(); }, 1000);
  }).observe($('pBody'), { childList: true });
  SS.gpsave = { get phase() { return phase; }, up, start, score };
})();

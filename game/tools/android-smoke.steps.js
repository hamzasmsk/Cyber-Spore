// what the emulator run tries in the app itself (tools/android-smoke.mjs evals this file): [name, script, wait ms, shell]
// shell: adb shell commands before the script (the image allows root); the script's returned text becomes a notice.
// go(title, how): opens a page and fails when another one, or none, is there afterwards
[
  ['clock', `return 'clock: ' + SS.clock.src + ', off by ' + Math.round(Math.abs(SS.now() - Date.now()) / 1000) + ' s'; `, 300],
  // Google Play is asked for a newer version (UpdatePlugin). This copy did not come from there, so it says no; the game goes on
  ['update', `const U = Capacitor.Plugins.Update; if (!U) throw new Error('the Update plugin is missing'); const r = await U.check().then(u => 'state ' + u.state, e => 'nothing to offer (' + String(e.message).slice(0, 90) + ')'); if (SS.R.paused) throw new Error('the game stands still'); return 'newer version: ' + r;`, 300],
  // the phone's date three days ahead: the daily reward must not become due again
  ['date-ahead', `await SS.clock.resume(); SS.save.login.last = SS.clock.dayStr(); await new Promise(r => setTimeout(r, 400)); const d = Math.round((Date.now() - SS.now()) / 36e5); if (d < 60) throw new Error('the date did not move (' + d + ' h)'); if (SS.daily.ready()) throw new Error('the daily reward came again'); return 'date ' + d + ' h ahead: game clock stays, daily reward not due';`, 600,
    ['settings put global auto_time 0', 'date @$(($(date +%s) + 259200))']],
  ['date-back', `return 'date set back';`, 300, ['date @$(($(date +%s) - 259200))', 'settings put global auto_time 1']],
  ['guns', `SS.unlock.all(); SS.save.best = SS.save.stage = 14; SS.save.gems = 500; const $ = id => document.getElementById(id);
    window.go = async (title, how) => { SS.closePanel(); how($); for (let i = 0; i < 50 && ($('panel').classList.contains('hidden') || $('pTitle').dataset.k !== title); i++) await new Promise(r => setTimeout(r, 100)); if ($('panel').classList.contains('hidden') || $('pTitle').dataset.k !== title) throw new Error('not open: ' + title + ', but ' + ($('panel').classList.contains('hidden') ? 'nothing' : $('pTitle').dataset.k)); };
    await go('Silahlar', () => SS.PANELS.guns());`, 1200],
  ['shop', `await go('Mağaza', () => SS.shop.open()); return 'shop: ' + SS.mon.mode;`, 1500],
  ['team', `await go('Takım', () => SS.nav.go('team'));`, 1200],
  ['skins', `await go('Kostüm', $ => $('skinBtn').click());`, 1200],
  ['village', `await go('Köy', $ => $('villageBtn').click());`, 1200],
  ['pass', `await go('Ninja Yolu', $ => $('passBtn').click());`, 1500],
  ['daily', `await go('Günlük Ödül', $ => $('dailyBtn').click());`, 1200],
  ['tower', `await go('Kule', () => SS.tower.open());`, 1200],
  ['mine', `await go('Elmas Madeni', $ => $('mineBtn').click());`, 1200],
  ['collection', `await go('Koleksiyon', $ => $('dexBtn').click());`, 1200],
  ['map', `await go('Yolculuk', () => SS.journey.openMap());`, 1200],
  ['settings', `await go('Ayarlar', $ => $('settingsTop').click());`, 1200],
  ['rebirth', `await go('Yeniden Doğuş', () => SS.nav.go('rebirth'));`, 1200],
  ['ask', `SS.closePanel(); SS.ask({ title: 'Oyundan çıkılsın mı?', text: 'Takımın sen yokken de savaşmaya devam eder.', ok: 'ÇIK', color: 'red', icon: 'ic_team' });`, 700],
  ['fight', `document.querySelector('.dlg-ov').shut(); SS.closePanel(); SS.save.team = 3; SS.save.gun = SS.save.wbest = 3; SS.save.lv = { power: 70, speed: 40, money: 40 }; SS.setupHeroes(); SS.R.en.length = 0; SS.startWave();`, 5000],
  // the tallest boss, under a real camera hole: its head has to stand below the top bar
  ['boss', `const wait = ms => new Promise(r => setTimeout(r, ms)), S = SS.save; S.best = S.stage = 47; S.sub = SS.SUBS; S.login.last = SS.clock.dayStr(); SS.closePanel(); SS.setupHeroes(); await wait(6000); document.querySelectorAll('.un-card,.fl-card').forEach(x => x.remove());
    S.bossReady = true; if (!SS.startBoss()) throw new Error('no boss came'); const B = SS.R.boss; B.hp = B.maxHp = 1e30; for (let i = 0; i < 200 && B.arrive < 1; i++) await wait(150);
    const bar = document.querySelector('.top').getBoundingClientRect().bottom, head = B.y - SS.bossTall(B); if (B.arrive < 1) throw new Error('it never arrived'); if (head < bar) throw new Error('its head is ' + Math.round(bar - head) + ' px behind the top bar');
    return 'boss ' + B.key + ': the top bar ends at ' + Math.round(bar) + ', its head is at ' + Math.round(head);`, 1500],
]

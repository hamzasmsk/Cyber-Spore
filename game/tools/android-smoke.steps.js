// what the emulator run tries in the app itself (tools/android-smoke.mjs evals this file): [name, script, wait ms, shell]
// shell: adb shell commands before the script (the image allows root); the script's returned text becomes a notice
[
  ['clock', `return 'clock: ' + SS.clock.src + ', off by ' + Math.round(Math.abs(SS.now() - Date.now()) / 1000) + ' s'; `, 300],
  // the phone's date three days ahead: the daily reward must not become due again
  ['date-ahead', `await SS.clock.resume(); SS.save.login.last = SS.clock.dayStr(); await new Promise(r => setTimeout(r, 400)); const d = Math.round((Date.now() - SS.now()) / 36e5); if (d < 60) throw new Error('the date did not move (' + d + ' h)'); if (SS.daily.ready()) throw new Error('the daily reward came again'); return 'date ' + d + ' h ahead: game clock stays, daily reward not due';`, 600,
    ['settings put global auto_time 0', 'date @$(($(date +%s) + 259200))']],
  ['date-back', `return 'date set back';`, 300, ['date @$(($(date +%s) - 259200))', 'settings put global auto_time 1']],
  ['guns', `SS.unlock.all(); SS.save.best = SS.save.stage = 14; SS.save.gems = 500; SS.PANELS.guns();`, 1200],
  ['shop', `SS.closePanel(); SS.shop.open(); return 'shop: ' + SS.mon.mode + ', prices ' + document.querySelectorAll('.mz-buy').length;`, 1500],
  ['team', `SS.closePanel(); SS.nav.go('team');`, 1200],
  ['village', `SS.closePanel(); document.getElementById('villageBtn').click();`, 1200],
  ['pass', `SS.closePanel(); SS.nav.go('pass');`, 1500],
  ['rebirth', `SS.closePanel(); SS.nav.go('rebirth');`, 1200],
  ['ask', `SS.closePanel(); SS.ask({ title: 'Oyundan çıkılsın mı?', text: 'Takımın sen yokken de savaşmaya devam eder.', ok: 'ÇIK', color: 'red', icon: 'ic_team' });`, 700],
  ['fight', `document.querySelector('.dlg-ov').shut(); SS.closePanel(); SS.save.team = 3; SS.save.gun = SS.save.wbest = 3; SS.save.lv = { power: 70, speed: 40, money: 40 }; SS.setupHeroes(); SS.R.en.length = 0; SS.startWave();`, 5000],
  ['boss', `SS.save.bossReady = true; SS.startBoss();`, 2500],
]

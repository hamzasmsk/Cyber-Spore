// what the emulator run tries in the app itself (tools/android-smoke.mjs evals this file): [name, script, wait ms, shell]
// shell: adb shell commands before the script (the image allows root); the script's returned text becomes a notice.
// go(title, how): opens a page and fails when another one, or none, is there afterwards
[
  // this phone's network can be late, or missing for a whole run (run 152): the game then rightly goes by the phone's own date, and the date
  // steps can tell nothing. The page asks for itself, so that a clock plugin that fails with a network there is still caught
  ['clock', `for (let i = 0; i < 20 && SS.clock.src !== 'net'; i++) { await SS.clock.resume(); if (SS.clock.src !== 'net') await new Promise(r => setTimeout(r, 1500)); }
    if (SS.clock.src !== 'net') { if (await fetch('https://www.gstatic.com/generate_204', { mode: 'no-cors', cache: 'no-store' }).then(() => true, () => false)) throw new Error('there is a network, but the clock does not get the time from it'); window.noNet = 1; }
    return 'clock: ' + SS.clock.src + (window.noNet ? ' (this phone has no network)' : '') + ', off by ' + Math.round(Math.abs(SS.now() - Date.now()) / 1000) + ' s'; `, 300],
  // Google Play is asked for a newer version (UpdatePlugin). This copy did not come from there, so it says no; the game goes on
  ['update', `const U = Capacitor.Plugins.Update; if (!U) throw new Error('the Update plugin is missing'); const r = await U.check().then(u => 'state ' + u.state, e => 'nothing to offer (' + String(e.message).slice(0, 90) + ')'); if (SS.R.paused) throw new Error('the game stands still'); return 'newer version: ' + r;`, 300],
  // the world ranking: a score has to get past our own plugin (until 1.1.3 it refused every one: a small number arrives there as another
  // kind of number). Nobody is signed in on this phone, so Google itself says no to both; what counts is who says it
  ['world', `const G = Capacitor.Plugins.PlayGames; if (!G) throw new Error('the PlayGames plugin is missing'); const s = await G.status(); if (!s.ready) throw new Error('Play Games is not ready: ' + JSON.stringify(s));
    const say = p => Promise.race([p, new Promise((r, x) => setTimeout(() => x(new Error('no answer in 20 s')), 20000))]).then(() => 'taken', e => String(e.message).slice(0, 60)), a = await say(G.submitBestStage({ score: 7 }));
    if (/bad_score|not implemented/i.test(a)) throw new Error('our own plugin says no: ' + a); return 'Play Games: signed in ' + s.signedIn + ', score: ' + a;`, 300],
  // the game's own ranking (features/worldrank.js): this copy is no release and writes nothing there, it only reads one name from the phone's own page
  ['worldrank', `const p = window.SS_WORLDRANK && SS_WORLDRANK.project; if (!p) return 'the own world ranking has no project yet'; if (SS.worldRank.on) throw new Error('a test copy would write into the real ranking');
    const r = await fetch('https://firestore.googleapis.com/v1/projects/' + p + '/databases/(default)/documents:runQuery', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'board' }], orderBy: [{ field: { fieldPath: 's' }, direction: 'DESCENDING' }, { field: { fieldPath: 't' }, direction: 'ASCENDING' }], limit: 10 } }) });
    if (!r.ok) throw new Error('the list says ' + r.status + ' ' + (await r.text()).slice(0, 200)); return 'the own world ranking answers: ' + (await r.json()).filter(x => x.document).length + ' names';`, 300],
  // the squad's picture for friends (SharePlugin): GÖNDER opens Android's own sheet over the game, with the picture in it; the next step closes it
  ['share', `const wait = ms => new Promise(r => setTimeout(r, ms)); if (!Capacitor.Plugins.SharePicture) throw new Error('the SharePicture plugin is missing'); window.shareErr = ''; const say = SS.toast; SS.toast = (...a) => { if (/Payla|Resim/.test(a[0])) window.shareErr = a[0]; say(...a); };
    SS.ranking.open(); await wait(900); const b = document.querySelector('.sh-row .btn'); if (!b) throw new Error('no row for the picture'); b.scrollIntoView({ block: 'center' }); b.click(); for (let i = 0; i < 60 && !document.querySelector('.sh img'); i++) await wait(200); const im = document.querySelector('.sh img'); if (!im) throw new Error('no picture: ' + window.shareErr);
    await im.decode(); const r = im.getBoundingClientRect(); return 'picture ' + im.naturalWidth + 'x' + im.naturalHeight + ', shown at ' + (r.width * devicePixelRatio / 216).toFixed(2) + ' pixels of the screen for each of its own';`, 1200],
  ['share-sheet', `document.querySelector('.sh .green').click(); for (let i = 0; i < 40 && document.hasFocus() && !window.shareErr; i++) await new Promise(r => setTimeout(r, 200)); if (window.shareErr) throw new Error(window.shareErr); if (document.hasFocus()) throw new Error('nothing opened over the game'); return 'the sheet is open';`, 5000],
  ['share-shut', `for (let i = 0; i < 40 && !document.hasFocus(); i++) await new Promise(r => setTimeout(r, 200)); if (!document.hasFocus()) throw new Error('the game did not get the screen back'); const o = document.querySelector('.dlg-ov'); if (o) o.shut(); SS.closePanel(); return 'and closed again';`, 300,
    ['dumpsys activity activities | grep -m 2 -E "ResumedActivity"', 'input keyevent 4']],
  // the phone's date three days ahead: the daily reward must not become due again
  ['date-ahead', `if (window.noNet) return 'date ahead: not tried without a network'; await SS.clock.resume(); SS.save.login.last = SS.clock.dayStr(); await new Promise(r => setTimeout(r, 400)); const d = Math.round((Date.now() - SS.now()) / 36e5); if (d < 60) throw new Error('the date did not move (' + d + ' h)'); if (SS.daily.ready()) throw new Error('the daily reward came again'); return 'date ' + d + ' h ahead: game clock stays, daily reward not due';`, 600,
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
  // the New Year event as if it were 31 December: a stroke of the bell, an envelope, the card of 1 January; its snow stays for the fight below
  ['newyear', `const wait = ms => new Promise(r => setTimeout(r, ms)); SS.forceNy = 5; SS.ny.begin(); SS.ny.state.hello = 1; SS.ny.add(20); await go('Yılbaşı', () => SS.ny.open('b')); await wait(1200); document.querySelector('.ny-ring').click(); const shown = () => document.querySelector('.ny-n b').textContent; for (let i = 0; i < 40 && shown() !== '1'; i++) await wait(200);   // the number changes as the log hits the bell; a busy emulator takes its time
    if (SS.ny.state.rung !== 1 || shown() !== '1') throw new Error('the bell did not ring: ' + SS.ny.state.rung + ', shown ' + shown()); return 'bell: 1 stroke, ' + SS.ny.state.have + ' left';`, 500],
  ['envelope', `await go('Yılbaşı', () => SS.ny.open('e')); document.querySelector('.ny-envs .cab-stage .btn').click(); await new Promise(r => setTimeout(r, 1500)); if (Object.keys(SS.ny.state.open).length !== 1) throw new Error('no envelope opened'); return 'envelope: ' + document.querySelector('.ny-envs .cab-info').textContent;`, 500],
  ['newyear-card', `SS.closePanel(); SS.forceNy = 6; delete SS.ny.state.year; if (!SS.ny.newYear()) throw new Error('no card on 1 January'); await new Promise(r => setTimeout(r, 3000)); return 'card: ' + document.querySelector('.ny-top b').textContent;`, 500],
  ['newyear-shut', `document.querySelector('.ny-ov .btn').click(); await new Promise(r => setTimeout(r, 700)); if (document.querySelector('.ny-ov')) throw new Error('the card does not close'); SS.forceNy = 5; const L = SS.R.holiday; if (!L || !L.ready) throw new Error('no snow'); return 'snow on ' + L.lands.length + ' lands';`, 300],
  ['ask', `SS.closePanel(); SS.ask({ title: 'Oyundan çıkılsın mı?', text: 'Takımın sen yokken de savaşmaya devam eder.', ok: 'ÇIK', color: 'red', icon: 'ic_team' });`, 700],
  ['fight', `document.querySelector('.dlg-ov').shut(); SS.closePanel(); SS.save.team = 3; SS.save.gun = SS.save.wbest = 3; SS.save.lv = { power: 70, speed: 40, money: 40 }; SS.setupHeroes(); SS.R.en.length = 0; SS.startWave();`, 5000],
  // the tallest boss, under a real camera hole: its head has to stand below the top bar
  ['boss', `const wait = ms => new Promise(r => setTimeout(r, ms)), S = SS.save; S.best = S.stage = 47; S.sub = SS.SUBS; S.login.last = SS.clock.dayStr(); SS.closePanel(); SS.setupHeroes(); await wait(6000); document.querySelectorAll('.un-card,.fl-card').forEach(x => x.remove());
    // the pages before this one leave a weak squad under fire: when it is down it gets up first
    for (let i = 0; i < 40 && SS.R.sq.ko > 0; i++) await wait(250); SS.R.sq.hp = SS.R.sq.maxHp; SS.R.sq.inv = 30; const card = document.getElementById('koCard'); if (card) card.remove();
    S.bossReady = true; if (!SS.R.boss && !SS.startBoss()) throw new Error('no boss came: ' + JSON.stringify({ down: SS.R.sq.ko, mode: SS.R.mode, phase: SS.R.phase })); const B = SS.R.boss; B.hp = B.maxHp = 1e30; for (let i = 0; i < 200 && B.arrive < 1; i++) await wait(150);
    const bar = document.querySelector('.top').getBoundingClientRect().bottom, head = B.y - SS.bossTall(B); if (B.arrive < 1) throw new Error('it never arrived'); if (head < bar) throw new Error('its head is ' + Math.round(bar - head) + ' px behind the top bar');
    return 'boss ' + B.key + ': the top bar ends at ' + Math.round(bar) + ', its head is at ' + Math.round(head);`, 1500],
  // the Arena, begun in the middle of that boss fight: BAŞLA is in sight, the boss steps aside, the swarm comes; a knock-out ends the run
  ['arena', `const wait = ms => new Promise(r => setTimeout(r, ms)); await go('Köy', $ => $('villageBtn').click()); await wait(400); document.querySelector('.v-tile[data-k="surv"]').click(); await wait(1000); const b = document.querySelector('.ar-post .btn'), q = b.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height * 0.8);
    if (t !== b) throw new Error('BAŞLA lies under ' + (t ? t.id || t.className : 'the edge')); if (!SS.R.boss) throw new Error('the boss is gone already'); b.click(); await wait(4500); const n = SS.R.en.filter(e => !e.dead).length; if (!SS.survival.running || SS.R.boss) throw new Error('the run did not begin: ' + JSON.stringify({ mode: SS.R.mode, boss: !!SS.R.boss })); if (n < 5) throw new Error('an empty field: ' + n); return 'arena: ' + n + ' enemies after 4.5 s';`, 300],
  ['arena-end', `const wait = ms => new Promise(r => setTimeout(r, ms)); const c = document.querySelector('.sv-up .pk-card'); if (c) { c.click(); await wait(500); } SS.R.sq.inv = 0; SS.hurtSquad(1e9); await wait(2200); if (SS.R.mode || document.getElementById('pTitle').dataset.k !== 'Koşu Bitti') throw new Error('the run did not end: ' + document.getElementById('pTitle').dataset.k); return 'the run ended, best ' + SS.save.surv.best;`, 600],
]

// The Arena answers. In December 2026 its owner wrote "the Arena does not work, I think": BAŞLA refused in silence while the
// stage's boss was on (most of the time for a player at a wall), its middle lay under the boss medal on a PC and on a small
// phone, the word that says why waited behind the news of the fight, a greyed button let every tap fall through, and a run
// began on an empty field. By real taps, at the places a finger would touch:
//   1. in the middle of the stage's boss fight BAŞLA begins the run at once: the boss steps aside, nothing is lost, and comes
//      back later; the swarm is there within seconds; a whole run ends with its page, its chest and the march going on
//   2. the day's run used up: the button is grey, says why at once and shakes; a ticket buys a run; a knock-out ends one
//   3. a run cut off by closing the app gives its try back
//   4. while a floor of the tower is on the button says so, and changes by itself when it is over; the tower, the weekly boss
//      and a rebirth also begin in the middle of the stage's boss fight
//   5. BAŞLA is in sight, and a tap on its middle and near its lower edge reaches it, on every usual screen; so are DEVAM after
//      a run and the mine's upgrade
//   6. the medal leads from an open page back to the boss fight; a run begun while a beaten boss is still falling keeps the
//      field, and the card pick of that win comes after it
//   node tools/tests/arena.js
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../index.html');
(async () => {
  const b = await chromium.launch(), fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const page = async (extra = {}, w = 390, h = 844) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, locale: 'tr-TR' })).newPage(); p.on('pageerror', e => fail.push('ERR ' + e.message)); await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && SS.survival); await p.waitForTimeout(700);
    await p.evaluate(x => { const s = SS.save; Object.assign(s, { stage: 14, best: 14, sub: 3, team: 4, wbest: 5, gun: 5, gems: 400, money: 3e9, lv: { power: 62, speed: 40, money: 40 } }, x); s.login.last = SS.clock.dayStr(); SS.unlock.all(); SS.setupHeroes(); SS.closePanel(); }, extra); await p.waitForTimeout(300); await tidy(p); return p; };
  const tidy = p => p.evaluate(() => document.querySelectorAll('.un-card,.fl-card,.ks-ov,.bs-say').forEach(x => x.remove()));
  const boss = p => p.evaluate(() => { SS.R.boss = null; SS.save.bossReady = true; SS.R.sq.ko = 0; SS.startBoss(); SS.R.boss.hp = SS.R.boss.maxHp = 1e30; SS.R.boss.t = 60; });
  const tap = async (p, sel, ky = 0.5) => { const e = await p.waitForSelector(sel, { timeout: 4000 }).catch(() => null); if (!e) { fail.push('nothing to tap: ' + sel); return; } await e.scrollIntoViewIfNeeded(); const q = await e.boundingBox(); await p.mouse.click(q.x + q.width / 2, q.y + q.height * ky); };
  const said = p => p.evaluate(() => { const t = document.getElementById('toast'); return t.classList.contains('show') ? t.textContent : ''; });
  const shut = p => p.evaluate(() => document.getElementById('panel').classList.contains('hidden'));   // a page that has been left stays closed
  const cards = p => p.evaluate(() => { window.__c = setInterval(() => { const c = document.querySelector('.sv-up .pk-card'); if (c && !c.parentNode.querySelector('.chosen')) c.click(); }, 50); });

  const whole = async () => {
    const p = await page(); await boss(p); await p.waitForTimeout(1200); const was = await p.evaluate(() => [SS.R.bossFails || 0, SS.save.dda.k, SS.save.stage, SS.save.gems]);
    await tap(p, '#villageBtn'); await p.waitForTimeout(350); await tap(p, '.v-tile[data-k="surv"]'); await p.waitForTimeout(650); await tap(p, '.ar-post .btn'); await p.waitForTimeout(400);
    let s = await p.evaluate(() => ({ run: SS.survival.running, mode: SS.R.mode, boss: !!SS.R.boss, hud: !document.getElementById('bossHud').classList.contains('hidden'), page: !document.getElementById('panel').classList.contains('hidden'), ready: SS.save.bossReady, now: [SS.R.bossFails || 0, SS.save.dda.k, SS.save.stage], sv: !document.querySelector('.sv-hud').classList.contains('hidden') }));
    ok(s.run && s.mode === 'surv' && !s.page && s.sv, 'BAŞLA in a boss fight does not begin the run ' + JSON.stringify(s)); ok(!s.boss && !s.hud, 'the boss or its bar stays'); ok(s.ready && s.now.join() === was.slice(0, 3).join(), 'leaving the boss cost something ' + s.now + ' / ' + was);
    await p.waitForTimeout(2600); const n = await p.evaluate(() => SS.R.en.filter(e => !e.dead).length); ok(n >= 7, `only ${n} enemies after three seconds`); ok(await shut(p), 'the page comes back over the run');
    await cards(p); await p.evaluate(() => { SS.R.psave = true; SS.R.timeScale = 10; SS.HOOKS.update.push(() => { if (SS.R.mode) SS.R.sq.hp = SS.R.sq.maxHp; }); window.__n = [0, 0]; SS.HOOKS.update.push(() => { if (SS.R.mode) { window.__n[0] += SS.R.en.length; window.__n[1]++; } }); });
    await p.waitForFunction(() => !SS.R.mode, null, { timeout: 40000 }).catch(() => fail.push('the run does not end')); await p.evaluate(() => { SS.R.psave = false; SS.R.timeScale = 1; });
    s = await p.evaluate(g => ({ t: document.getElementById('pTitle').textContent, open: !document.getElementById('panel').classList.contains('hidden'), k: SS.save.surv.best, sec: SS.save.surv.bestT, gems: SS.save.gems - g, on: 'on' in SS.save.surv, txt: document.getElementById('pBody').textContent, avg: window.__n[0] / window.__n[1] }), was[3]);
    ok(s.open && s.t === 'Hayatta Kaldın!' && s.sec === 150 && !s.on, 'the end of a whole run ' + JSON.stringify(s)); ok(s.k > 250 && s.k < 800 && s.txt.includes(String(s.k)), 'kills ' + s.k); ok(s.gems >= Math.floor(s.k / 8) + 15, `gems ${s.gems} for ${s.k} kills`); ok(s.avg > 12, 'an empty field: ' + s.avg.toFixed(1) + ' enemies on average');
    await p.waitForTimeout(300); await tap(p, '#pBody .btn.green'); await p.waitForFunction(() => document.querySelector('.ch-ov .ch-ok.show'), null, { timeout: 9000 }).catch(() => fail.push('no chest after a whole run')); await tap(p, '.ch-ok'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !SS.R.paused && !SS.R.mode), 'the game stands still after the run'); await p.evaluate(() => { SS.R.timeScale = 6; }); await p.waitForFunction(() => SS.R.boss && !SS.R.boss.ex, null, { timeout: 15000 }).catch(() => fail.push('the boss does not come back')); await p.close(); };

  const used = async () => {
    const p = await page(); await p.evaluate(() => { SS.R.sq.inv = 0; SS.hurtSquad(1e9); }); await p.waitForTimeout(500); ok(await p.$('#koCard'), 'no card after a knock-out on the road'); await tap(p, '#villageBtn'); await p.waitForTimeout(300); ok(!await p.$('#koCard'), 'the knock-out card lies over a page');   // and with the squad down a run begins as well
    await p.evaluate(() => SS.survival.open()); await p.waitForTimeout(600); await tap(p, '.ar-post .btn'); await p.waitForTimeout(300); await p.evaluate(() => { SS.R.sq.inv = 0; SS.hurtSquad(1e9); }); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => document.getElementById('pTitle').textContent === 'Koşu Bitti' && !SS.R.mode), 'a knock-out does not end the run');
    await p.evaluate(() => { SS.save.inv.ticket = 0; SS.survival.open(); }); await p.waitForTimeout(600); let s = await p.evaluate(() => { const e = document.querySelector('.ar-post .btn'); return [e.textContent, e.className]; }); ok(s[0] === 'Yarın tekrar' && /off/.test(s[1]), 'the day\'s run used up: ' + s);
    await p.evaluate(() => { SS.toast('Bir haber'); SS.toast('Bir haber daha'); }); await p.waitForTimeout(80); await tap(p, '.ar-post .btn'); await p.waitForTimeout(120); const t = await said(p); ok(/ücretsiz koşu kullanıldı/.test(t), 'a grey BAŞLA does not say why at once: «' + t + '»'); ok(await p.evaluate(() => document.querySelector('.ar-post .btn').classList.contains('m-shake')), 'a grey BAŞLA does not shake');
    await p.evaluate(() => { SS.save.inv.ticket = 1; }); await p.waitForFunction(() => document.querySelector('.ar-post .btn').textContent === 'Bilet ile BAŞLA', null, { timeout: 2000 }).catch(() => fail.push('a ticket does not change the button')); await tap(p, '.ar-post .btn'); await p.waitForTimeout(300); ok(await p.evaluate(() => SS.survival.running && SS.save.inv.ticket === 0), 'a ticket does not begin a run');
    // 3. cut off, by a reload: the ticket is back; the same for the free run
    await p.reload(); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && SS.survival); await p.waitForTimeout(500); ok(await p.evaluate(() => SS.save.inv.ticket === 1 && !SS.survival.free()), 'a ticket is lost with a run that was cut off');
    await p.evaluate(() => { SS.save.surv.day = ''; SS.survival.start(); }); await p.reload(); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && SS.survival); await p.waitForTimeout(500); ok(await p.evaluate(() => SS.survival.free()), 'the day\'s run is lost when the app is closed in the middle of it'); await p.close(); };

  const others = async () => {
    const p = await page({ stage: 20, best: 20 }); await p.evaluate(() => { SS.tower.open(); SS.closePanel(); SS.survival.start(); }); await p.waitForTimeout(1200); ok(await shut(p) && await p.evaluate(() => SS.survival.running), 'the tower\'s page, closed before, opens over a run'); await p.evaluate(() => { SS.R.sq.inv = 0; SS.hurtSquad(1e9); }); await p.waitForTimeout(1300); await p.evaluate(() => { SS.closePanel(); SS.save.surv.day = ''; });
    await boss(p); await p.waitForTimeout(900); await p.evaluate(() => SS.tower.open()); await p.waitForTimeout(600); await tap(p, '.tw-now .btn'); await p.waitForTimeout(1200); ok(await p.evaluate(() => !!(SS.R.boss && SS.R.boss.ex) && SS.save.bossReady), 'the tower does not begin in the stage\'s boss fight'); ok(await shut(p), 'the tower\'s page comes back over its fight');
    await p.evaluate(() => { SS.R.boss.hp = SS.R.boss.maxHp = 1e30; SS.R.boss.t = 60; SS.survival.open(); }); await p.waitForTimeout(600); const label = () => p.evaluate(() => document.querySelector('.ar-post .btn').textContent); ok(await label() === 'Boss dövüşü sürüyor', 'a floor of the tower is on: ' + await label()); await tap(p, '.ar-post .btn'); await p.waitForTimeout(120); ok(/Önce/.test(await said(p)), 'a refusal without a word'); ok(await p.evaluate(() => !!SS.R.boss), 'a floor that has cost a try was left');
    await p.evaluate(() => { SS.R.boss.hp = 0; SS.bossWin(); }); await p.waitForFunction(() => document.querySelector('.ar-post .btn') && document.querySelector('.ar-post .btn').textContent === 'BAŞLA', null, { timeout: 3000 }).catch(() => fail.push('the button does not notice that the fight is over')); await p.waitForTimeout(1500);
    await boss(p); await p.waitForTimeout(700); await p.evaluate(() => SS.survival.open()); await p.waitForTimeout(500); await tap(p, '.wk-card .btn'); await p.waitForTimeout(1200); ok(await shut(p), 'the page comes back over the weekly fight'); ok(await p.evaluate(() => !!(SS.R.boss && SS.R.boss.ex) && SS.save.week.tries === 1), 'the weekly boss does not begin in the stage\'s boss fight'); await p.evaluate(() => { SS.R.boss.hp = 0; SS.bossWin(); }); await p.waitForTimeout(2500);
    await p.evaluate(() => { document.querySelectorAll('.ch-ov').forEach(x => x.remove()); SS.R.paused = false; }); await boss(p); await p.waitForTimeout(700); await p.evaluate(() => SS.PANELS.rebirth()); await p.waitForTimeout(500); await tap(p, '#pBody .btn.wide.purple'); await p.waitForTimeout(3200); ok(await p.evaluate(() => SS.save.rebirths === 1 && SS.save.stage === 1 && !SS.R.boss), 'a rebirth does not begin in the stage\'s boss fight'); await p.close(); };

  const sizes = async () => {
    const p = await page(); for (const [w, h] of [[360, 640], [375, 553], [390, 664], [412, 915], [1280, 720], [1366, 768], [1536, 730], [1600, 900], [1920, 945], [2552, 1265], [768, 1024]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(260); await p.evaluate(() => { SS.R.sq.hp = SS.R.sq.maxHp; SS.closePanel(); SS.survival.open(); }); await p.waitForTimeout(650);
      const free = sel => p.evaluate(s => { const e = document.querySelector(s); if (!e) return 'is not there'; const q = e.getBoundingClientRect(), at = k => { const t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height * k); return t === e || e.contains(t) ? '' : 'under ' + (t ? (t.closest('[id]') || t).id || t.className : 'the edge'); }; return [at(0.5), at(0.9)].filter(Boolean).join(', '); }, sel);
      let r = await free('.ar-post .btn'); ok(!r, `${w}x${h}: BAŞLA ${r}`); if (await p.evaluate(() => document.getElementById('pBody').clientHeight < 385)) continue;   // the lowest ones (375x553, 1600x900 enlarged) show the rest of these pages by scrolling
      await p.evaluate(() => { SS.closePanel(); document.getElementById('mineBtn').click(); }); await p.waitForTimeout(450); r = await free('.fb-up .btn'); ok(!r, `${w}x${h}: the mine's upgrade ${r}`);
      if (w < 400) { await p.evaluate(() => { SS.closePanel(); SS.save.surv.day = ''; SS.save.rebirths = 1; SS.survival.start(); SS.survival.run.kills = 543; SS.R.sq.inv = 0; SS.hurtSquad(1e9); }); await p.waitForTimeout(1700); r = await free('#pBody .btn.green'); ok(!r, `${w}x${h}: DEVAM after a run ${r}`); } } await p.close(); };

  const falling = async () => {
    const p = await page(); await boss(p); await p.waitForTimeout(500); await p.evaluate(() => SS.nav.go('guns')); await p.waitForTimeout(500); await tap(p, '#bossBtn', 0.6); await p.waitForTimeout(200); ok(await shut(p) && await p.evaluate(() => !!SS.R.boss), 'the medal does not lead from a page back to the boss fight'); await p.evaluate(() => { SS.R.sq.inv = 1e9; SS.R.boss.hp = 0; SS.bossWin(); SS.survival.start(); }); await cards(p); await p.waitForTimeout(4300); const s = await p.evaluate(() => [SS.survival.running, SS.R.phase, !!document.querySelector('.pk-ov:not(.sv-up)')]); ok(s[0] && s[1] === 'surv' && !s[2], 'a run begun as a boss falls: ' + s);
    await p.evaluate(() => { SS.R.sq.inv = 0; SS.hurtSquad(1e9); }); await p.waitForFunction(() => document.querySelector('.pk-ov:not(.sv-up)'), null, { timeout: 6000 }).catch(() => fail.push('the card pick of the win before the run is lost')); await p.close(); };

  await Promise.all([whole(), used(), others(), sizes().then(falling)]); await b.close();
  console.log(fail.length ? 'errors ' + fail.length + '\n  ' + fail.join('\n  ') : 'a run in a boss fight, a whole run, used up, cut off, tower, weekly boss, rebirth, 11 screens: errors none'); if (fail.length) process.exit(1);
})();

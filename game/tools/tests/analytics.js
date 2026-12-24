// Analytics: off by default in the browser, on with ?ga=1; events for bosses, menus, purchases, ads; opt-out works. In the
// phone app a release reports, a copy from the workshop (version.js says 1.0.0: these tests, the emulator) stays silent.
// Nothing of all this leaves the computer.
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../index.html');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'tr-TR' }); await ctx.route(/gameanalytics\.com/, r => r.abort());
  for (const [v, want] of [['9.9.9', true], ['', false]]) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'tr-TR' }); let calls = 0; await c.route(/gameanalytics\.com/, r => { calls++; r.abort(); }); const q = await c.newPage(); q.on('pageerror', e => errs.push(e.message));
    await q.addInitScript(v => { if (v) Object.defineProperty(window, 'SS_VERSION', { value: v }); window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {}, registerPlugin: () => null }; }, v);
    await q.goto(URL); await q.waitForFunction(() => window.SS && SS.R.heroes.length > 0); await q.waitForTimeout(1500);
    ok(await q.evaluate(() => SS.analytics.ready) === want && (calls > 0) === want, (want ? 'a release does not report' : 'a copy from the workshop counts as a player') + ' (' + calls + ' calls)'); await c.close();
  }
  let p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
  ok(await p.evaluate(() => !!window.gameanalytics && !SS.analytics.ready), 'off in a web preview');
  await p.close();
  p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL + '?ga=1'); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
  ok(await p.evaluate(() => SS.analytics.ready), 'on with ?ga=1');
  await p.evaluate(() => { const d = new Date(); SS.save.login.last = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; SS.save.bossReady = true; SS.startBoss(); });
  await p.waitForTimeout(300);
  await p.evaluate(() => { SS.bossWin(); });
  await p.evaluate(() => { SS.unlock.all(); document.getElementById('shopBtn').click(); });
  await p.waitForTimeout(300);
  await p.evaluate(() => { SS.closePanel(); SS.mon.grant(SS.IAP.product('ss_gems_1'), true); });
  await p.evaluate(() => { setTimeout(() => { throw new Error('ga-test boom'); }, 0); setTimeout(() => { throw new Error('ga-test boom'); }, 0); });
  await p.waitForTimeout(200);
  ok(await p.evaluate(() => SS.analytics.log.filter(e => e[0] === 'addErrorEvent' && /ga-test boom @ /.test(e[2])).length === 1), 'script error reported once');
  const kinds = await p.evaluate(() => SS.analytics.log.map(e => e[0] + ':' + e.slice(1, 4).join('/')));
  ok(kinds.some(k => k.startsWith('addDesignEvent:FTUE:05_boss1')), 'first-session funnel step');
  ok(kinds.some(k => k.startsWith('addProgressionEvent:1/stage')), 'boss start');
  ok(kinds.some(k => k.startsWith('addProgressionEvent:2/stage')), 'boss win');
  ok(kinds.some(k => k.startsWith('addDesignEvent:Menu:First:shopBtn')), 'first menu open');
  ok(kinds.some(k => k.startsWith('addBusinessEvent:USD/99')), 'purchase in USD cents');
  // opt-out from Ayarlar
  await p.evaluate(() => { document.getElementById('settingsTop').click(); });
  await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('#pBody .ga-opt').click());
  ok(await p.evaluate(() => SS.save.noTrack === true && !document.querySelector('#pBody .ga-opt').classList.contains('on')), 'opt-out toggle');
  console.log(fail.length ? 'FAIL ' + fail.join(' | ') : 'all checks passed', kinds.slice(0, 8));
  errs.splice(0, errs.length, ...errs.filter(e => !/ga-test/.test(e)));
  console.log(errs.length || fail.length ? 'errors ' + [...fail, ...errs].join(' ; ') : 'errors none');
  await b.close();
})();

// Rewarded ads as they come on a phone (the app's side is imitated): the welcome-back's "x2" is tapped in the first seconds,
// before the ads have started, without a connection, when Google has none, or the ad is closed early. It waits for the ad; when
// none comes it says so and the choice stays: never the plain amount without a word, never twice the gold without an ad. A
// start without a connection mends itself, an ad that has been waiting for an hour is loaded anew, and a boss does not run away
// because an ad did not come. Where there are no ads (the public web page) nothing is doubled.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..'), DIR = 'file://' + ROOT + '/index.html', KEY = 'swarmsquad_idle_v1';
const SAVE = { money: 1000, gems: 50, stage: 9, sub: 2, best: 9, lv: { power: 12, speed: 8, money: 8 }, gun: 1, wbest: 1, team: 2, rate: 1000, sessions: 4, lang: 'tr', unl: {}, tut: { power: true, hp: 1 } };
const PLAIN = 3 * 3600 * 1000 * 0.5;   // three hours at half of 1000 a second
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const phone = async o => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'tr-TR' }); await c.route(/gameanalytics\.com/, r => r.abort());
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(([k, s, o]) => {
      const d = Date.now.bind(Date); window.skew = 0; Date.now = () => d() + window.skew;
      if (!sessionStorage.k) { sessionStorage.k = 1; localStorage.setItem(k, JSON.stringify({ ...s, ...(o.save || {}), t: d() - 180 * 6e4, login: { last: new Date(d()).toDateString() } })); }
      window.wait = ms => new Promise(r => setTimeout(r, ms)); window.until = async (f, ms = 12000) => { for (let i = 0; i < ms / 50 && !f(); i++) await wait(50); return !!f(); };
      const L = {}, emit = n => (L[n] || []).slice().forEach(f => f({})); window.P = { ...o, inits: 0, loads: 0, shown: 0, forms: 0 };
      const AdMob = {
        addListener: async (n, f) => { (L[n] = L[n] || []).push(f); return { remove() { L[n] = L[n].filter(x => x !== f); } }; },
        initialize: async () => { P.inits++; await wait(P.init || 20); },
        requestConsentInfo: async () => { await wait(P.consent || 20); if (P.offline) throw new Error('no connection'); return { status: P.form ? 'REQUIRED' : 'NOT_REQUIRED', isConsentFormAvailable: !!P.form }; },
        showConsentForm: async () => { P.forms++; P.formOverFight = !!SS.R.boss; },
        prepareRewardVideoAd: async () => { P.loads++; await wait(P.load || 20); if (P.offline || P.nofill) throw new Error('no fill'); P.at = SS.now(); }, prepareInterstitial: async () => {},
        showRewardVideoAd: async () => {
          if (P.broken) { emit('onRewardedVideoAdFailedToShow'); throw new Error('The ad could not be shown'); }
          P.shown++; P.old = SS.now() - P.at; await wait(300);
          if (P.early) { setTimeout(() => emit('onRewardedVideoAdDismissed'), 10); const e = new Error('Rewarded ad dismissed before earning a reward.'); e.code = 'REWARDED_AD_CANCELLED'; throw e; }
          emit('onRewardedVideoAdReward'); setTimeout(() => emit('onRewardedVideoAdDismissed'), 10); return { amount: 1 };
        },
      };
      if (!o.web) window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { AdMob }, registerPlugin: () => null };
      window.panel = () => !document.getElementById('panel').classList.contains('hidden') && document.getElementById('pTitle').dataset.k;
      window.said = []; document.addEventListener('DOMContentLoaded', () => { const t = document.getElementById('toast'); if (t) new MutationObserver(() => { const x = t.textContent; if (x && said[said.length - 1] !== x) said.push(x); }).observe(t, { childList: true, subtree: true, characterData: true }); });
      window.tap = async () => { const m = SS.save.money, y = document.querySelector('#pBody .off-x2'), was = P.shown; y.click(); await wait(120); await until(() => !panel() || !y.classList.contains('off'), 13000); await wait(60); return { gain: SS.save.money - m, ads: P.shown - was, open: panel(), left: SS.Ads.remaining('offline'), veil: !!document.querySelector('.ad-wait'), paused: SS.R.paused }; };
    }, [KEY, SAVE, o]);
    if (o.web) { await p.route('http://public.example/**', r => { const f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname)); return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404 }); }); await p.goto('http://public.example/index.html'); } else await p.goto(DIR);
    await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && panel() === 'Hoş geldin!'); await p.evaluate(() => { SS.R.timeScale = 0; }); return p;   // the field earns nothing meanwhile
  };
  const near = (v, w) => Math.abs(v - w) < PLAIN * 0.05, NONE = /Reklam hazır değil/;
  const jobs = [
    ['ready', { }, async p => { await p.waitForTimeout(500); const r = await p.evaluate(() => tap()); ok(r.ads === 1 && near(r.gain, 2 * PLAIN) && !r.open && r.left === 2 && !r.paused, 'an ad that is ready: ' + JSON.stringify(r)); ok(await p.evaluate(() => P.loads) === 2, 'the next ad was not fetched'); }],
    ['first seconds', { init: 700, consent: 600, load: 900 }, async p => { const r = await p.evaluate(() => tap()); ok(r.ads === 1 && near(r.gain, 2 * PLAIN) && !r.open, 'tapped before the ads had started: ' + JSON.stringify(r)); }],
    ['no connection, then one', { offline: true }, async p => {
      const r = await p.evaluate(async () => { const o = { a: await tap() }; await until(() => said.some(t => /hazır değil/.test(t)), 5000); o.said = said.slice(); P.offline = false; o.b = await tap(); return o; });
      ok(r.a.ads === 0 && near(r.a.gain, 0) && r.a.open === 'Hoş geldin!' && r.a.left === 3 && !r.a.veil && !r.a.paused, 'without a connection: ' + JSON.stringify(r.a)); ok(r.said.some(t => NONE.test(t)), 'no word that there is no ad: ' + r.said); ok(r.b.ads === 1 && near(r.b.gain, 2 * PLAIN) && !r.b.open, 'the connection is back, and there is still no ad: ' + JSON.stringify(r.b)); }],
    ['none to be had', { nofill: true }, async p => {
      const r = await p.evaluate(async () => { const t = performance.now(), o = { a: await tap() }; o.ms = performance.now() - t; const m = SS.save.money; document.querySelector('#pBody .off-row .btn.green').click(); await wait(500); o.gain = SS.save.money - m; o.open = panel(); return o; });
      ok(r.a.ads === 0 && near(r.a.gain, 0) && r.a.open, 'none to be had: ' + JSON.stringify(r.a)); ok(r.ms < 4000, 'two refusals took ' + Math.round(r.ms) + ' ms'); ok(near(r.gain, PLAIN) && !r.open, 'then the plain amount: ' + r.gain); }],
    ['closed early', { early: true }, async p => {
      const r = await p.evaluate(async () => { await wait(300); const o = { a: await tap(), said: said.slice() }; const m = SS.save.money; SS.closePanel(); await wait(700); o.gain = SS.save.money - m; await wait(700); o.again = SS.save.money - m; return o; });
      ok(r.a.ads === 1 && near(r.a.gain, 0) && r.a.open && r.a.left === 3, 'closed early: ' + JSON.stringify(r.a)); ok(!r.said.some(t => NONE.test(t)), 'the player closed it, and is told there was none'); ok(near(r.gain, PLAIN) && near(r.again, PLAIN), 'the X after that: ' + JSON.stringify([r.gain, r.again])); }],
    ['could not be shown', { broken: true }, async p => { await p.waitForTimeout(300); const r = await p.evaluate(async () => { const a = await tap(); await until(() => said.some(t => /hazır değil/.test(t)), 5000); return { a, said }; }); ok(r.a.ads === 0 && near(r.a.gain, 0) && r.a.open && r.said.some(t => NONE.test(t)), 'could not be shown: ' + JSON.stringify(r)); }],
    ['page left while it loads', { load: 1500 }, async p => {   // Android's back button closes the page behind the turning shuriken
      const r = await p.evaluate(async () => { const m = SS.save.money; document.querySelector('#pBody .off-x2').click(); await wait(200); SS.closePanel(); await wait(700); const o = { early: SS.save.money - m }; await until(() => SS.save.money - m > 1000, 6000); await wait(600); o.gain = SS.save.money - m; o.offOpen = SS.R.offOpen; return o; });
      ok(near(r.early, 0) && near(r.gain, 2 * PLAIN) && !r.offOpen, 'closed behind the ad: ' + JSON.stringify(r)); }],
    ['an hour later', { }, async p => {
      const r = await p.evaluate(async () => { await wait(300); const o = { loads: P.loads }; window.skew += 70 * 6e4; await SS.clock.resume(); await wait(200); o.t = await tap(); o.old = P.old; return o; });
      ok(r.loads === 1 && r.t.ads === 1 && r.old >= 0 && r.old < 60000, 'an ad as old as ' + Math.round(r.old / 6e4) + ' minutes was shown: ' + JSON.stringify(r)); }],
    ['consent at a later try', { offline: true, form: true }, async p => {   // the form does not open over a boss fight; whoever asks for an ad gets it at once
      const r = await p.evaluate(async () => { const o = {}; document.querySelector('#pBody .off-row .btn.green').click(); SS.R.timeScale = 1; await wait(300); SS.save.bossReady = true; SS.startBoss(); const B = SS.R.boss; o.boss = !!B; if (B) { B.hp = B.maxHp = 1e30; B.t = 1e9; } P.offline = false; window.dispatchEvent(new Event('online')); await wait(1500); o.fight = P.forms; const got = SS.Ads.show('freeGems'); o.ad = await got; o.forms = P.forms; return o; });
      ok(r.boss && r.fight === 0, 'the consent form over a boss fight'); ok(r.ad && r.forms === 1, 'asked for an ad: ' + JSON.stringify(r)); }],
    ['the boss waits', { nofill: true }, async p => {
      const r = await p.evaluate(async () => { const o = {}; document.querySelector('#pBody .off-row .btn.green').click(); await wait(200); SS.R.paused = true; let answer = null; SS.mon.offerContinue(v => { answer = v; }); await wait(200); const b = document.querySelector('#pBody .btn.ad'); b.click(); await until(() => !b.classList.contains('off'), 8000); await wait(300); o.answer = answer; o.open = panel(); P.nofill = false; b.click(); await until(() => answer !== null, 8000); o.then = answer; o.closed = !panel();
        document.querySelectorAll('.mz-card').forEach(x => x.remove()); P.early = true; SS.mon.bossReward(5); await wait(1200); const c = document.querySelector('.mz-card .btn'), g = SS.save.gems; c.click(); await wait(900); o.stays = !!document.querySelector('.mz-card:not(.out)') && !c.classList.contains('off'); P.early = false; c.click(); await wait(1200); o.gems = SS.save.gems - g; o.gone = !document.querySelector('.mz-card:not(.out)'); return o; });
      ok(r.answer === null && r.open === 'Süre doldu!', 'no ad, and the boss ran away: ' + JSON.stringify(r)); ok(r.then === true && r.closed, 'the second try: ' + JSON.stringify(r)); ok(r.stays, 'the gem card went away with the ad that did not come'); ok(r.gems === 5 && r.gone, 'the gem card: ' + JSON.stringify(r)); }],
    ['public web page', { web: true }, async p => {
      const r = await p.evaluate(async () => { const o = { mode: SS.mon.mode, btns: [...document.querySelectorAll('#pBody .btn')].map(x => x.textContent), left: SS.Ads.remaining('offline') }, m = SS.save.money; document.querySelector('#pBody .off-row .btn.green').click(); await wait(500); o.gain = SS.save.money - m; return o; });
      ok(r.mode === 'preview' && r.btns.length === 1 && near(r.gain, PLAIN), 'the web page doubles without an ad: ' + JSON.stringify(r)); }],
    ['Reklamsız', { save: { mon: { owned: { noads: true } } } }, async p => {
      const r = await p.evaluate(async () => { const y = document.querySelector('#pBody .off-x2'); return { label: y.textContent, sign: getComputedStyle(y.querySelector('img')).display, t: await tap() }; });
      ok(/^x2 TOPLA/.test(r.label) && r.sign === 'none' && r.t.ads === 0 && near(r.t.gain, 2 * PLAIN) && !r.t.open, 'Reklamsız: ' + JSON.stringify(r)); }],
  ];
  const only = process.argv.slice(2); let at = 0; const list = only.length ? jobs.filter(j => only.includes(j[0])) : jobs;
  await Promise.all([0, 1, 2, 3].map(async () => { while (at < list.length) { const [name, o, f] = list[at++]; try { const p = await phone(o); await f(p); await p.context().close(); } catch (e) { fail.push(name + ' stopped: ' + e.message.split('\n')[0]); } } }));
  await b.close(); fail.push(...new Set(errs));
  console.log('adwait: the x2 of the welcome-back waits for its ad, and stays when none comes; nothing is doubled without one · errors', fail.length ? fail.slice(0, 12) : 'none');
  process.exit(fail.length ? 1 : 0);
})();

// Google Play Games on a phone (features/ranking.js, PlayGamesPlugin.java imitated): the best stage reaches Google after every
// start, also when Play Games signs the player in a few seconds late, and again when it did not arrive or has grown; a sign-in
// that fails says so and one that works brings the cloud save; the row at the end of Sıralama opens Google's own list. The
// ranking inside the game is tested by worldrank.js.
const { chromium } = require('playwright'), path = require('path');
const DIR = 'file://' + path.resolve(__dirname, '../../index.html'), KEY = 'swarmsquad_idle_v1';
const SAVE = { money: 1000, gems: 50, stage: 24, sub: 2, best: 24, lv: { power: 40, speed: 20, money: 20 }, gun: 1, wbest: 1, team: 2, rate: 0, sessions: 4, lang: 'tr', unl: {}, tut: { power: true, hp: 1 }, rank: { sent: 24 } };
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const phone = async o => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'tr-TR' }); await c.route(/gameanalytics\.com/, r => r.abort());
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(([k, s, o]) => {
      if (!sessionStorage.k) { sessionStorage.k = 1; localStorage.setItem(k, JSON.stringify({ ...s, t: Date.now(), login: { last: new Date().toDateString() } })); }
      window.wait = ms => new Promise(r => setTimeout(r, ms)); window.until = async (f, ms = 12000) => { for (let i = 0; i < ms / 50 && !f(); i++) await wait(50); return !!f(); };
      const t0 = performance.now(); window.G = { ...o, tries: [], got: 0, reads: 0, shown: 0 }; const inside = () => G.signedIn || (G.after && performance.now() - t0 > G.after);
      const PlayGames = {
        status: async () => ({ configured: true, ready: true, signedIn: !!inside() }),
        signIn: async () => { await wait(50); if (G.decline) { G.decline--; return { signedIn: false }; } G.signedIn = true; return { signedIn: true }; },
        submitBestStage: async q => { G.tries.push(q.score); await wait(50); if (G.lost) { G.lost--; throw new Error('submit_failed'); } G.got = Math.max(G.got, q.score); },
        showLeaderboard: async () => { G.shown++; }, loadSave: async () => { G.reads++; return { data: '' }; }, writeSave: async () => {},
      };
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { PlayGames }, registerPlugin: n => ({ PlayGames })[n] || null };
      window.said = []; document.addEventListener('DOMContentLoaded', () => { new MutationObserver(() => { const x = document.getElementById('toast').textContent; if (x && said[said.length - 1] !== x) said.push(x); }).observe(document.getElementById('toast'), { childList: true, subtree: true, characterData: true }); });
      window.card = () => ({ text: (document.querySelector('.rk-google p') || {}).textContent, btn: (document.querySelector('.rk-google .btn') || {}).textContent, hall: !!document.querySelector('.rk-hall') });
      window.openIt = async () => { SS.unlock.all(); SS.closePanel(); SS.ranking.open(); await until(() => document.querySelector('.rk-google .btn.blue')); };
    }, [KEY, SAVE, o]);
    await p.goto(DIR); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && SS.ranking); await p.evaluate(() => { SS.R.timeScale = 0; }); return p;
  };
  const jobs = [
    [{ after: 3000 }, async p => {   // signed in by Play Games itself three seconds after the start; then the best stage grows
      const r = await p.evaluate(async () => { const o = {}; await wait(1500); o.early = G.tries.length; o.came = await until(() => G.got === 24, 12000); SS.save.best = 31; o.grew = await until(() => G.got === 31, 8000); await wait(5500); o.tries = G.tries.slice(); o.kept = SS.save.rank.sent; return o; });
      ok(r.early === 0 && r.came, 'signed in late: the score did not go out ' + JSON.stringify(r)); ok(r.grew, 'the new best did not go out'); ok(r.tries.join() === '24,31', 'sent over and over: ' + r.tries); ok(r.kept === undefined, 'the old "sent" mark still holds the score back'); }],
    [{ signedIn: true, lost: 1 }, async p => {   // the first one gets lost on the way: opening the page sends it again
      const r = await p.evaluate(async () => { const o = {}; await until(() => G.tries.length === 1); await wait(300); o.lost = G.got; await openIt(); await until(() => G.got === 24); o.got = G.got; o.card = card(); document.querySelector('.rk-google .btn').click(); await wait(400); o.shown = G.shown; document.querySelector('.rk-google').scrollIntoView(); return o; });
      await p.waitForTimeout(300); await p.screenshot({ path: path.resolve(__dirname, 'out/world.png') });
      ok(r.lost === 0 && r.got === 24, 'a lost score was not sent again: ' + JSON.stringify(r.got)); ok(r.card.btn === 'AÇ' && r.shown === 1, 'AÇ: ' + JSON.stringify([r.card, r.shown])); ok(!r.card.hall, 'a hall without a project'); }],
    [{ decline: 1 }, async p => {   // not signed in: the first try fails and says so, the second one sends the score and begins the cloud save
      const r = await p.evaluate(async () => { const o = {}, b = () => document.querySelector('.rk-google .btn'); await openIt(); o.before = card(); b().click(); await until(() => said.some(t => /Giriş yapılamadı/.test(t)), 5000); await until(() => b().classList.contains('blue')); o.no = card(); o.said = said.slice(); o.none = G.tries.length; b().click(); await until(() => b().textContent === 'AÇ'); o.yes = card(); o.got = G.got; o.cloud = await until(() => G.reads > 0, 8000); return o; });
      ok(r.before.btn === 'GİRİŞ', 'signed out: ' + JSON.stringify(r.before)); ok(r.said.some(t => /Giriş yapılamadı/.test(t)) && r.no.btn === 'GİRİŞ' && r.none === 0, 'a sign-in that failed: ' + JSON.stringify([r.said, r.no.btn])); ok(r.yes.btn === 'AÇ' && r.got === 24, 'signed in: ' + JSON.stringify([r.yes, r.got])); ok(r.cloud, 'the cloud save did not begin with the sign-in'); }],
  ];
  await Promise.all(jobs.map(async ([o, f], i) => { try { const p = await phone(o); await f(p); await p.context().close(); } catch (e) { fail.push('job ' + (i + 1) + ' stopped: ' + e.message.split('\n')[0]); } }));
  await b.close(); fail.push(...new Set(errs));
  console.log('world: the best stage reaches Google Play Games, the sign-in and the way to Google\'s own list · errors', fail.length ? fail.slice(0, 12) : 'none');
  process.exit(fail.length ? 1 : 0);
})();

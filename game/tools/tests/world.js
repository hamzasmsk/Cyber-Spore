// The world ranking on a phone (features/ranking.js, PlayGamesPlugin.java imitated): the best stage reaches Google after every
// start, also when Play Games signs the player in a few seconds late, and again when it did not arrive or has grown; a sign-in
// that fails says so; the first players hang on the wall with the player's own place under them, and names cannot carry markup.
const { chromium } = require('playwright'), path = require('path');
const DIR = 'file://' + path.resolve(__dirname, '../../index.html'), KEY = 'swarmsquad_idle_v1';
const SAVE = { money: 1000, gems: 50, stage: 24, sub: 2, best: 24, lv: { power: 40, speed: 20, money: 20 }, gun: 1, wbest: 1, team: 2, rate: 0, sessions: 4, lang: 'tr', unl: {}, tut: { power: true, hp: 1 }, rank: { sent: 24 } };
const TOP = ['Ayşe', 'Mert', '<img src=x onerror=boom()>', 'Can', 'Yuki', 'Ana', 'Leo', 'Zoé', 'Иван', 'Max'].map((name, i) => ({ rank: i + 1, name, best: 90 - i * 5, me: false }));
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const phone = async o => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'tr-TR' }); await c.route(/gameanalytics\.com/, r => r.abort());
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(([k, s, o, top]) => {
      if (!sessionStorage.k) { sessionStorage.k = 1; localStorage.setItem(k, JSON.stringify({ ...s, t: Date.now(), login: { last: new Date().toDateString() } })); }
      window.wait = ms => new Promise(r => setTimeout(r, ms)); window.until = async (f, ms = 12000) => { for (let i = 0; i < ms / 50 && !f(); i++) await wait(50); return !!f(); };
      const t0 = performance.now(); window.G = { ...o, tries: [], got: 0, reads: 0, shown: 0 }; const inside = () => G.signedIn || (G.after && performance.now() - t0 > G.after);
      const PlayGames = {
        status: async () => ({ configured: true, ready: true, signedIn: !!inside() }),
        signIn: async () => { await wait(50); if (G.decline) { G.decline--; return { signedIn: false }; } G.signedIn = true; return { signedIn: true }; },
        submitBestStage: async q => { G.tries.push(q.score); await wait(50); if (G.lost) { G.lost--; throw new Error('submit_failed'); } G.got = Math.max(G.got, q.score); },
        topScores: async () => { await wait(50); if (G.noList) throw new Error('load_failed'); if (G.empty) return { rows: [] }; const own = { rank: G.hidden ? -1 : 137, name: 'Deniz', best: G.got, me: true }; return G.first ? { rows: [{ ...own, rank: 1 }, ...top.slice(1)], own: { ...own, rank: 1 } } : { rows: top, own }; },
        showLeaderboard: async () => { G.shown++; }, loadSave: async () => { G.reads++; return { data: '' }; }, writeSave: async () => {},
      };
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { PlayGames }, registerPlugin: n => ({ PlayGames })[n] || null };
      window.said = []; document.addEventListener('DOMContentLoaded', () => { new MutationObserver(() => { const x = document.getElementById('toast').textContent; if (x && said[said.length - 1] !== x) said.push(x); }).observe(document.getElementById('toast'), { childList: true, subtree: true, characterData: true }); });
      window.card = () => ({ text: (document.querySelector('.rk-ws') || {}).textContent, btn: (document.querySelector('.rk-wb') || {}).textContent, rows: [...document.querySelectorAll('.rk-list li')].map(x => x.textContent), mine: (document.querySelector('.rk-list li.mine') || {}).textContent });
      window.openIt = async () => { SS.unlock.all(); SS.closePanel(); SS.ranking.open(); await until(() => document.querySelector('.rk-wb.blue')); };
    }, [KEY, SAVE, o, TOP]);
    await p.goto(DIR); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && SS.ranking); await p.evaluate(() => { SS.R.timeScale = 0; }); return p;
  };
  const jobs = [
    [{ after: 3000 }, async p => {   // signed in by Play Games itself three seconds after the start; then the best stage grows
      const r = await p.evaluate(async () => { const o = {}; await wait(1500); o.early = G.tries.length; o.came = await until(() => G.got === 24, 12000); SS.save.best = 31; o.grew = await until(() => G.got === 31, 8000); await wait(5500); o.tries = G.tries.slice(); o.kept = SS.save.rank.sent; return o; });
      ok(r.early === 0 && r.came, 'signed in late: the score did not go out ' + JSON.stringify(r)); ok(r.grew, 'the new best did not go out'); ok(r.tries.join() === '24,31', 'sent over and over: ' + r.tries); ok(r.kept === undefined, 'the old "sent" mark still holds the score back'); }],
    [{ signedIn: true, lost: 1 }, async p => {   // the first one gets lost on the way: opening the page sends it again, and the player hangs on the wall
      const r = await p.evaluate(async () => { const o = {}; await until(() => G.tries.length === 1); await wait(300); o.lost = G.got; await openIt(); await until(() => document.querySelector('.rk-list li.mine')); o.got = G.got; o.card = card(); o.img = !!document.querySelector('.rk-list img'); document.querySelector('.rk-wb').click(); await wait(300); o.shown = G.shown; document.querySelector('.rk-world').scrollIntoView(); return o; });
      await p.waitForTimeout(300); await p.screenshot({ path: path.resolve(__dirname, 'out/world.png') });
      ok(r.lost === 0 && r.got === 24, 'a lost score was not sent again: ' + JSON.stringify(r.got)); ok(r.card.rows.length === 11 && /^137Deniz \(sen\)24$/.test(r.card.mine || ''), 'the wall: ' + JSON.stringify(r.card)); ok(!r.img && r.card.rows[2].includes('<img'), 'a name brought its own markup'); ok(r.card.btn === 'AÇ' && r.shown === 1, 'AÇ: ' + JSON.stringify([r.card.btn, r.shown])); }],
    [{ decline: 1 }, async p => {   // not signed in: the first try fails and says so, the second one brings the list and the cloud save
      const r = await p.evaluate(async () => { const o = {}; await openIt(); o.before = card(); document.querySelector('.rk-wb').click(); await until(() => said.some(t => /Giriş yapılamadı/.test(t)), 5000); await until(() => document.querySelector('.rk-wb.blue')); o.no = card(); o.said = said.slice(); o.none = G.tries.length; document.querySelector('.rk-wb').click(); await until(() => document.querySelector('.rk-list li.mine')); o.yes = card(); o.got = G.got; o.cloud = await until(() => G.reads > 0, 8000); return o; });
      ok(r.before.btn === 'GİRİŞ' && !r.before.rows.length, 'signed out: ' + JSON.stringify(r.before)); ok(r.said.some(t => /Giriş yapılamadı/.test(t)) && r.no.btn === 'GİRİŞ' && r.none === 0, 'a sign-in that failed: ' + JSON.stringify([r.said, r.no.btn])); ok(r.yes.btn === 'AÇ' && r.got === 24 && r.yes.rows.length === 11, 'signed in: ' + JSON.stringify(r.yes)); ok(r.cloud, 'the cloud save did not begin with the sign-in'); }],
    [{ signedIn: true, noList: true }, async p => {   // the list does not come: the way to Google's own screen stays; then it is empty; then the player leads it; then keeps the profile private
      const r = await p.evaluate(async () => { const o = {}, wall = async () => { await openIt(); await until(() => { const l = document.querySelector('.rk-list li'); return l && !/Yükleniyor/.test(l.textContent); }); return card(); }; o.a = await wall(); G.noList = false; G.empty = true; o.b = await wall(); G.empty = false; G.first = true; o.c = await wall(); o.gold = !!document.querySelector('.rk-list li.mine.p1'); G.first = false; G.hidden = true; o.d = await wall(); return o; });
      ok(r.a.rows.join() === 'Sıralama yüklenemedi' && r.a.btn === 'AÇ', 'no list: ' + JSON.stringify(r.a)); ok(/ilk sen ol/.test(r.b.rows.join()), 'an empty list: ' + JSON.stringify(r.b)); ok(r.c.rows.length === 10 && r.gold && /^1Deniz/.test(r.c.mine), 'the player leads: ' + JSON.stringify(r.c)); ok(/^–Deniz/.test(r.d.mine || ''), 'a private profile: ' + JSON.stringify(r.d)); }],
  ];
  await Promise.all(jobs.map(async ([o, f], i) => { try { const p = await phone(o); await f(p); await p.context().close(); } catch (e) { fail.push('job ' + (i + 1) + ' stopped: ' + e.message.split('\n')[0]); } }));
  await b.close(); fail.push(...new Set(errs));
  console.log('world: the best stage reaches the world ranking, the first players hang on the wall with the player\'s own place · errors', fail.length ? fail.slice(0, 12) : 'none');
  process.exit(fail.length ? 1 : 0);
})();

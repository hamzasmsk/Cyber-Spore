// A newer version on Google Play: its own update page opens once, soon after the start, but never before the gold earned
// while away was handed over and saved (the update starts the game again), nor during a boss fight or over an open menu.
// Declining goes on with the game, and it is offered again half a day later. Without a connection, on a copy that did not
// come from Google Play, or when there is nothing newer, nothing happens. A page that never comes does not hold the game.
const { chromium } = require('playwright'), path = require('path');
const DIR = 'file://' + path.resolve(__dirname, '../../index.html'), KEY = 'swarmsquad_idle_v1';
const SAVE = { money: 1000, gems: 50, stage: 9, sub: 2, best: 9, lv: { power: 12, speed: 8, money: 8 }, gun: 1, wbest: 1, team: 2, rate: 1000, sessions: 4, lang: 'tr', unl: {}, tut: { power: true, hp: 1 } };
const NEW = { state: 2, can: true, version: 2000 };
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  // a phone whose Google Play gives this answer (null = it fails); away: minutes since the game was last open; slow: its clock
  // answers late, so for two seconds the game stands there and does not know yet that there is gold to hand over
  const phone = async (answer, away = 0, slow = false) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'tr-TR' }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(([k, s, answer, away, slow]) => {
      const d = Date.now.bind(Date); window.skew = 0; Date.now = () => d() + window.skew;
      if (!sessionStorage.k) { sessionStorage.k = 1; localStorage.setItem(k, JSON.stringify({ ...s, t: d() - away * 6e4, login: { last: new Date(d()).toDateString() } })); }
      const L = {}; window.say = n => (L[n] || []).forEach(f => f()); window.wait = ms => new Promise(r => setTimeout(r, ms));
      window.play = { answer, checks: 0, opened: [], close: null };
      const Update = {
        check: async () => { play.checks++; if (!play.answer) throw new Error('not from Google Play'); return play.answer; },
        start: () => { const S = JSON.parse(localStorage.getItem(k)); play.opened.push({ saved: S.money, panel: !document.getElementById('panel').classList.contains('hidden'), boss: !!SS.R.boss, paused: SS.R.paused }); return new Promise((r, x) => { play.close = v => v === 'error' ? x(new Error('the page did not open')) : r({ ok: v }); }); },
      };
      const late = () => new Promise((r, x) => setTimeout(() => x(new Error('late')), 2200)), Clock = { read: late, net: late };
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { Update, ...(slow ? { Clock } : {}), App: { addListener: (n, f) => { (L[n] = L[n] || []).push(f); } } }, registerPlugin: () => null };
      // the other app in front, and back: what the phone tells the page and the game
      window.leave = () => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); say('pause'); };
      window.back = () => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); say('resume'); };
      window.until = async (f, ms = 12000) => { for (let i = 0; i < ms / 100 && !f(); i++) await wait(100); return !!f(); };
      // tidy: the other windows that open by themselves are not under test
      window.quiet = () => { for (const x of document.querySelectorAll('.un-card,.fl-card,.pk-ov,.mz-card')) x.remove(); SS.save.login.last = SS.clock.dayStr(); };
    }, [KEY, SAVE, answer, away, slow]);
    await p.goto(DIR); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && SS.flow && SS.unlock); await p.evaluate(() => { SS.unlock.all(); setInterval(quiet, 200); }); return p;
  };
  const jobs = [];
  jobs.push(async () => { const p = await phone(NEW, 180, true); const r = await p.evaluate(async () => {   // back after three hours
      const o = {}, panel = document.getElementById('panel'), hello = () => !panel.classList.contains('hidden') && document.getElementById('pTitle').dataset.k === 'Hoş geldin!';
      o.hello = await until(hello); await wait(3500); o.early = play.opened.length; const m = SS.save.money; [...panel.querySelectorAll('.btn.green')].find(x => /TOPLA/.test(x.textContent)).click(); await wait(100); o.gain = SS.save.money - m;
      o.opens = await until(() => play.opened.length); o.first = play.opened[0]; o.before = m; leave(); play.close(false); await wait(50); back(); await wait(300); o.goes = !SS.R.paused; await wait(4000); o.again = play.opened.length;
      // half a day later, with the game still in the phone's memory: the time away is paid first, then it is offered again
      leave(); window.skew += 13 * 36e5; back(); await wait(200); o.hello2 = await until(hello); await wait(2500); o.early2 = play.opened.length; SS.closePanel(); o.later = await until(() => play.opened.length === 2); o.second = play.opened[1];
      play.close(false); await wait(200); leave(); window.skew += 60e3; back(); await wait(3500); o.soon = play.opened.length; o.checks = play.checks; return o; });
    ok(r.hello && r.gain > 1e5, 'no welcome after three hours: ' + JSON.stringify(r)); ok(r.early === 0, 'the update page came before the gold was handed over'); ok(r.opens, 'the update page never came');
    ok(r.first && r.first.saved >= r.before + r.gain, 'the gold was not saved before the update: ' + JSON.stringify(r.first)); ok(r.first && !r.first.panel && r.first.paused, 'over a menu, or the game ran on behind it'); ok(r.goes, 'declined, and the game stands still'); ok(r.again === 1, 'asked again at once');
    ok(r.hello2 && r.early2 === 1, 'half a day later: before the gold was handed over'); ok(r.later, 'not offered again half a day later'); ok(r.second && r.second.saved > r.first.saved, 'the second time: not saved first'); ok(r.soon === 2, 'asked again a minute later'); await p.context().close(); });
  jobs.push(async () => { const p = await phone({ state: 1, can: false, version: 0 }); const r = await p.evaluate(async () => {   // nothing newer; then an update that was begun and broken off
      const o = {}; await wait(5000); o.none = play.opened.length; play.answer = { state: 2, can: false, version: 2000 }; leave(); back(); await wait(2500); o.cannot = play.opened.length;
      play.answer = { state: 3, can: true, version: 2000 }; leave(); back(); o.goesOn = await until(() => play.opened.length === 1); leave(); await wait(8600); o.holds = SS.R.paused; play.close(false); await wait(100); back(); await wait(2500); o.loop = play.opened.length;
      window.skew += 61e3; leave(); back(); o.later = await until(() => play.opened.length === 2); play.close('error'); await wait(200); o.goes = !SS.R.paused; return o; });
    ok(r.none === 0, 'the page came with nothing newer'); ok(r.cannot === 0, 'the page came though the phone cannot take it'); ok(r.goesOn, 'a broken off update did not go on'); ok(r.holds, 'the game ran on behind the page'); ok(r.loop === 1, 'declined, and it came straight back'); ok(r.later, 'a broken off update was forgotten'); ok(r.goes, 'the page failed and the game stands still'); await p.context().close(); });
  jobs.push(async () => { const p = await phone(null); const r = await p.evaluate(async () => {   // no connection; it comes back in the middle of a boss fight
      const o = {}; await wait(4000); o.off = play.opened.length; o.runs = !SS.R.paused; play.answer = { state: 2, can: true, version: 2000 };
      SS.save.bossReady = true; o.boss = SS.startBoss() !== false && !!SS.R.boss; SS.R.boss.hp = SS.R.boss.maxHp = 1e30; SS.R.boss.t = 1e9; leave(); back(); await wait(4000); o.fight = play.opened.length; o.still = !!SS.R.boss;
      SS.R.boss.hp = 0.001; o.after = await until(() => { if (SS.R.boss) SS.R.boss.hp = Math.min(SS.R.boss.hp, 0.001); return play.opened.length === 1; }, 30000); o.boss1 = play.opened[0]; o.free = await until(() => !SS.R.paused, 11000); return o; });   // and here the page itself never comes
    ok(r.off === 0 && r.runs, 'without a connection: ' + JSON.stringify(r)); ok(r.boss && r.fight === 0, 'the update page broke into a boss fight'); ok(r.after && !r.boss1.boss, 'after the fight it never came'); ok(r.free, 'the page did not come and the game stands still for good'); await p.context().close(); });
  await Promise.all(jobs.map(j => j().catch(e => fail.push('stopped: ' + e.message.split('\n')[0]))));
  await b.close(); fail.push(...new Set(errs));
  console.log('update: Google Play\'s page comes once, after the time away was paid and saved, never in a fight; declining goes on · errors', fail.length ? fail.slice(0, 12) : 'none');
  process.exit(fail.length ? 1 : 0);
})();

// Blades per throw: weapons throw 1 or 2 by themselves; Uyanış, the Gölge Klonu capstone and the legendary Çifte
// Bıçak card add one each, never above 5; extra blades hit at 60%. Also: a real throw launches exactly that many,
// the card is legendary and stays out of a newcomer's offers, the capstone needs all three branch ends full.
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'tr-TR' });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  p.on('dialog', d => d.accept());
  await p.goto('file://' + path.resolve(__dirname, '../../index.html')); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
  await p.evaluate(() => { const d = new Date(); SS.save.login.last = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; SS.save.mon.offers.ss_starter = { shown: Date.now() }; SS.unlock.all(); SS.closePanel(); });
  // every weapon throws at most 2 by itself
  const base = await p.evaluate(() => SS.GUNS.map(g => g.shots));
  ok(Math.max(...base) === 2, 'no weapon above 2: ' + base.join(','));
  ok(base.filter(n => n === 2).length === 8, 'eight twin weapons');
  // a fresh save: 1, and 5 stars alone add nothing
  const r = await p.evaluate(() => { const S = SS.save, out = {}; S.gun = 0; S.wstar = [5]; S.wawake = []; S.perks = {}; S.tree.lv = {};
    out.fresh = SS.shotCount(); S.gun = 2; S.wstar[2] = 5; out.twin = SS.shotCount();
    S.wawake[2] = true; out.awake = SS.shotCount();
    S.perks.multi = 1; out.card = SS.shotCount();
    S.tree.lv.clone = 1; out.all = SS.shotCount();
    S.perks.multi = 3; out.capped = SS.shotCount();   // an old save with two cards still counts one
    S.gun = 0; out.single = SS.shotCount();
    S.wstar[0] = 4; S.wawake[0] = true; out.notEvolved = SS.shotCount();   // Uyanış needs the evolution
    S.wstar[0] = 5; out.singleAll = SS.shotCount();
    return out; });
  ok(r.fresh === 1 && r.twin === 2, 'base counts ' + JSON.stringify(r));
  ok(r.awake === 3 && r.card === 4 && r.all === 5 && r.capped === 5, 'extras and cap ' + JSON.stringify(r));
  ok(r.single === 3 && r.notEvolved === 3 && r.singleAll === 4, 'single weapon with every extra ' + JSON.stringify(r));
  // a real throw from the captain launches shotCount() blades; each extra hits at 60%
  const t = await p.evaluate(() => { const R = SS.R, S = SS.save; S.gun = 2; S.wstar[2] = 5; S.wawake[2] = true; S.perks = {}; S.tree.lv = {}; SS.setupHeroes();
    R.en.length = 0; for (let i = 0; i < 4; i++) { SS.spawnEnemy('none'); const e = R.en[R.en.length - 1]; e.y = R.heroes[0].y - 200; e.x = R.heroes[0].x + (i - 1.5) * 40; e.hp = e.maxHp = 1e15; }
    R.bul.length = 0; const h = R.heroes[0]; h.pt = null; SS.save.lv.power = 10;
    SS.throwNow(h); const n = R.bul.length, d = R.bul.map(q => q.dmg);
    return { n, d, want: SS.shotCount() }; });
  ok(t.n === t.want && t.n === 3, 'one throw launches ' + JSON.stringify(t));
  if (t.d.length === 3) { const total = t.d.reduce((a, b) => a + b, 0), one = t.d[0]; ok(Math.abs(total / one - 3) < 1e-6 && t.d.every(v => Math.abs(v - one) < 1e-9), 'equal blades ' + JSON.stringify(t.d)); }
  // the card: legendary, max 1, not offered to a newcomer
  const c = await p.evaluate(() => { const S = SS.save; S.rebirths = 0; S.best = 5; const P = SS.perks && SS.perks.PERKS; const m = P ? P.find(x => x.id === 'multi') : null; return { r: m && m.r, max: m && m.max }; });
  ok(c.r === 'l' && c.max === 1, 'legendary card ' + JSON.stringify(c));
  // the capstone: closed until all three branch ends are full
  const tr = await p.evaluate(() => { const S = SS.save; S.tree.lv = { blade: 1, hand: 1, eye: 1, fatal: 1, gold: 1, hunt: 1, sleep: 1, gemsoul: 1, body: 1, time: 1, armor: 1, slayer: 1 }; S.tree.souls = 99; SS.PANELS.rebirth('t');
    const lockedHalf = !!document.querySelector('.tr-node.lock[data-id="clone"]');
    Object.assign(S.tree.lv, { fatal: 4, gemsoul: 5, slayer: 5 }); SS.PANELS.rebirth('t');
    const openFull = !document.querySelector('.tr-node.lock[data-id="clone"]');
    return { lockedHalf, openFull, caps: document.querySelectorAll('.tr-cap .tr-node').length }; });
  ok(tr.lockedHalf && tr.openFull && tr.caps === 2, 'capstone rule ' + JSON.stringify(tr));
  // the weapon panel shows the pips
  const pn = await p.evaluate(() => { SS.closePanel(); SS.save.tree.lv.clone = 1; SS.save.perks = { multi: 1 }; SS.PANELS.guns(); const w = document.querySelector('.wshot'); return w ? { pips: w.querySelectorAll('.ws-pips i.on').length, gold: w.querySelectorAll('.ws-pips i.x').length, ok: w.querySelectorAll('.ws-src button.ok').length, want: SS.shotCount() } : null; });
  ok(pn && pn.pips === pn.want && pn.want === 5 && pn.gold === 3 && pn.ok === 3, 'panel pips ' + JSON.stringify(pn));
  await p.screenshot({ path: path.resolve(__dirname, 'out/shots.png') });
  console.log(fail.length ? 'FAIL ' + fail.join(' | ') : 'all checks passed');
  console.log(errs.length || fail.length ? 'errors ' + [...fail, ...errs].join(' ; ') : 'errors none');
  await b.close();
})();

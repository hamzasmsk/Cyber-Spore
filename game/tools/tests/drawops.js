// Drawing cost guard: a hurt squad in a crowd of hurt enemies with rims. The squad bar is one cached bitmap, enemy bars
// and shadows are filled in batches, a rim is one baked draw, a swaying tree one draw: the canvas calls per frame stay
// under a budget (before: ~450 fillRect and ~470 drawImage a frame in this scene).
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../index.html');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, locale: 'tr-TR' });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => {
    const P = CanvasRenderingContext2D.prototype, C = window.__cc = { n: {}, on: false };
    for (const k of ['drawImage', 'fillRect', 'fill']) { const o = P[k]; P[k] = function () { if (C.on && this.canvas.id === 'c') C.n[k] = (C.n[k] || 0) + 1; return o.apply(this, arguments); }; }
  });
  await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
  await p.evaluate(() => { const s = SS.save, d = new Date(); s.login.last = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; Object.assign(s, { stage: 25, best: 25, team: 5, gun: 8, sub: 5 }); s.wstar[8] = 5; s.gfx = 'high'; SS.unlock.all(); SS.closePanel(); SS.setupHeroes(); });
  await p.waitForTimeout(3000);
  await p.evaluate(() => { const R = SS.R; R.horde = true; R.toSpawn = 80; R.phase = 'fight'; });
  await p.waitForTimeout(4000);
  const r = await p.evaluate(async () => {
    const R = SS.R; R.sq.hp = R.sq.maxHp * 0.5; R.sq.lag = R.sq.maxHp * 0.6; let i = 0;
    for (const e of R.en) { if (e.dead) continue; e.hp = e.maxHp * 0.5; e.hitAt = R.t; if (i++ % 4 === 0) e.vr = e.vr || Object.keys(SS.VAR)[0]; }
    R.paused = true; await new Promise(r => setTimeout(r, 300));
    const C = window.__cc; let n = 0; C.n = {}; C.on = true;
    await new Promise(res => { const f = () => { if (++n < 60) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    C.on = false; return { en: R.en.filter(e => !e.dead).length, per: Object.fromEntries(Object.entries(C.n).map(([k, v]) => [k, Math.round(v / n)])) };
  });
  ok(r.en >= 40, 'a crowd on the field: ' + r.en);
  ok((r.per.fillRect || 0) < 150, 'fillRect per frame ' + r.per.fillRect);
  ok((r.per.drawImage || 0) < 120 + r.en * 3, `drawImage per frame ${r.per.drawImage} with ${r.en} enemies`);
  console.log(JSON.stringify(r));
  console.log(fail.length ? 'FAIL ' + fail.join(' | ') : 'all checks passed');
  console.log(errs.length || fail.length ? 'errors ' + [...fail, ...errs].join(' ; ') : 'errors none');
  await b.close(); process.exit(fail.length || errs.length ? 1 : 0);
})();

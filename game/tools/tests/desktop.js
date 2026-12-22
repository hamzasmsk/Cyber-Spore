// Big windows (a PC browser): the game sits in a centred portrait column and, when the window is tall enough, the
// HUD and panels are drawn at phone size and zoomed up (html.col.uiz). The HUD, its side buttons and an open panel
// must stay inside the column the canvas fills (they once kept the full column width before the zoom and ran ~60%
// past it).
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const OUT = path.resolve(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const URL = 'file://' + path.resolve(__dirname, '../../index.html');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  for (const [w, h] of [[2552, 1263], [1920, 969], [1366, 657], [1024, 1366]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: 'tr-TR' });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(`${w}x${h}: ${e.message}`));
    await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
    await p.evaluate(() => { const d = new Date(); Object.assign(SS.save, { stage: 18, best: 18, team: 3 }); SS.save.login.last = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; SS.unlock.all(); SS.closePanel(); });
    await p.waitForTimeout(800);
    await p.evaluate(() => SS.PANELS.rebirth()); await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const x = q => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right }; };
      return { cls: document.documentElement.className, c: x('#c'), parts: { ui: x('#ui'), top: x('#ui .top'), cards: x('#ui .cards'), left: x('#ui .side.left'), right: x('#ui .side.right'), panel: x('#panel .panel') } };
    });
    for (const [k, v] of Object.entries(r.parts)) {
      if (!v) continue;
      const slack = k === 'panel' ? 24 : 2;   // a panel may be a little wider than a narrow column
      ok(v.l >= r.c.l - slack && v.r <= r.c.r + slack, `${w}x${h} (${r.cls}): ${k} ${Math.round(v.l)}-${Math.round(v.r)} outside the column ${Math.round(r.c.l)}-${Math.round(r.c.r)}`);
    }
    if (w === 1920) await p.screenshot({ path: path.join(OUT, 'desktop-1920.png') });
    await ctx.close();
  }
  // pictures have their final size from the start: a page nobody resizes looks like one that was (the captain's portrait
  // was measured before the sizes were set and stayed half as large on a PC)
  await Promise.all([[2552, 1263, 1], [390, 844, 3], [412, 915, 2.625]].map(async ([w, h, d]) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, locale: 'tr-TR' }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(`${w}x${h}: ${e.message}`));
    await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0); await p.waitForTimeout(700);
    const sizes = () => p.evaluate(() => [...document.querySelectorAll('.me img,.wallet img,.nav img,.medal img,.lbl img,.cost img')].filter(e => e.offsetWidth).map(e => (e.id || e.src.split('/').pop()) + ' ' + e.offsetWidth));
    const before = await sizes(); await p.evaluate(() => dispatchEvent(new Event('resize'))); await p.waitForTimeout(400); const after = await sizes();
    ok(before.length > 8 && before.join() === after.join(), `${w}x${h}: pictures change size with the first resize: ${before.filter((x, i) => x !== after[i]).join(', ')} -> ${after.filter((x, i) => x !== before[i]).join(', ')}`);
    await ctx.close();
  }));
  console.log(fail.length ? 'FAIL ' + fail.join(' | ') : 'all checks passed');
  console.log(errs.length || fail.length ? 'errors ' + [...fail, ...errs].join(' ; ') : 'errors none');
  await b.close();
  process.exit(fail.length || errs.length ? 1 : 0);
})();

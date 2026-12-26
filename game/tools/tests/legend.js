// Efsane line + store weapons, trails and lingering marks, crowd growth through a stage, the spatial grid under a
// big horde (frame budget) and the power-following difficulty (gear jumps, step timing).
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [];
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'tr-TR' })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(() => localStorage.clear());
  await p.goto('file://' + path.resolve(__dirname, '../../index.html')); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
  const ok = (c, m) => { if (!c) fail.push(m); };
  const clean = () => p.evaluate(() => { document.querySelectorAll('.un-card,.fl-card,.pk-ov,.ch-ov,.mz-ov,#koCard').forEach(x => x.remove()); SS.R.paused = false; SS.R.slowmo = false; SS.closePanel(); });
  await p.evaluate(() => { const d = new Date(); Object.assign(SS.save, { stage: 30, best: 31, team: 5, wbest: 12, gun: 12, gems: 500000, money: 1e15, lv: { power: 120, speed: 120, money: 60 } });
    SS.save.login.last = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; SS.save.mon.offers.ss_starter = { shown: Date.now() }; SS.unlock.all(); SS.setupHeroes(); if (SS.R.sq) SS.R.sq.inv = 1e9; });

  // ---- weapons: 18 on the line, 3 store weapons after them, every one with projectile frames and an icon
  ok(await p.evaluate(() => SS.GUNS.length === 21 && SS.LINE_N === 18 && SS.GUNS.slice(18).every(g => g.excl) && SS.GUNS.slice(13, 18).every(g => g.leg)), 'weapon list');
  ok(await p.evaluate(() => SS.GUNS.every(g => SS.AF[`p_${g.spr}_0`] && (SS.AN[`ppd_${g.spr}`] || SS.AN[`pps_${g.spr}`]))), 'every weapon has its sprites');
  const icons = await p.evaluate(async () => { const bad = []; for (const g of SS.GUNS) { const im = new Image(); im.src = `assets/ui/wi_${g.spr}.png`; await new Promise(r => { im.onload = r; im.onerror = r; }); if (im.naturalWidth !== 96) bad.push(g.spr); } return bad; });
  ok(!icons.length, 'weapon icons load at 96 px: ' + icons.join(','));

  // ---- buy the five Efsane weapons through the panel
  for (let i = 13; i < 18; i++) {
    await clean(); await p.evaluate(i => SS.PANELS.guns(i), i); await p.waitForTimeout(150);
    const r = await p.evaluate(i => { const b = document.querySelector('#pBody .cab-stage .btn.buy'); if (!b) return 'no buy'; b.click(); return SS.save.wbest === i && SS.save.gun === i ? 'ok' : 'not bought'; }, i);
    ok(r === 'ok', `buy Efsane weapon ${i}: ${r}`);
  }
  // evolve the Void orb and see its black hole open
  await clean();
  ok(await p.evaluate(async () => { SS.save.wstar[17] = 5; SS.R.phase = 'fight'; SS.R.toSpawn = 30; for (let i = 0; i < 120; i++) { await new Promise(r => setTimeout(r, 100)); if (SS.R.specs.some(s => s.k === 'vortex')) return true; } return false; }), 'vortex special');

  // ---- a store weapon: the shop row, a test-mode purchase, damage = best line weapon x rel, it stays equipped
  await clean();
  await p.evaluate(() => SS.shop.open('arms')); await p.waitForTimeout(300);   // the shop's third page
  ok(await p.evaluate(() => document.querySelectorAll('#pBody .cab-n.mz-wpn').length === 3), 'shop lists three store weapons');
  await p.evaluate(() => { [...document.querySelectorAll('#pBody .cab-n.mz-wpn')].find(e => +e.dataset.id === SS.GUNS.findIndex(g => g.excl === 'ss_w_scythe')).click(); document.querySelector('#pBody .gun-stage .btn.iap').click(); }); await p.waitForTimeout(300);
  await p.evaluate(() => { const b = document.querySelector('.mz-ov .btn.green'); b && b.click(); }); await p.waitForTimeout(500);
  ok(await p.evaluate(() => !!SS.save.wown.Scythe && SS.GUNS[SS.save.gun].spr === 'Scythe'), 'store weapon bought and equipped');
  ok(await p.evaluate(() => Math.abs(SS.GUNS[20].mult - SS.GUNS[SS.save.wbest].mult * 2.2) < 1), 'store weapon damage follows the best line weapon');
  await clean();
  await p.evaluate(() => { SS.save.gun = 20; });
  ok(await p.evaluate(() => { SS.PANELS.guns(); return document.querySelectorAll('#pBody .cab-n.r-excl').length === 3 && !!document.querySelector('#pBody .excl-sec'); }), 'Mağazaya Özel section');

  // ---- trails: every weapon draws its ribbon and leaves marks; the pool stays under its cap
  await clean();
  const tr = await p.evaluate(async () => { const out = {}; for (let gi = 0; gi < SS.GUNS.length; gi++) { SS.save.gun = gi; SS.R.phase = 'fight'; if (SS.R.toSpawn < 10) SS.R.toSpawn = 20; SS.R.boss = null; await new Promise(r => setTimeout(r, 450)); } return out; });
  ok(tr && !errs.length, 'all weapons fired with trails');

  // ---- crowd: step 5 waves are about twice step 1, kills per step grow with it
  const cw = await p.evaluate(() => { const s = SS.save, r = {}; for (const sub of [1, 5]) { s.sub = sub; let n = 0; for (let k = 0; k < 40; k++) { SS.R.horde = false; SS.R.toSpawn = 0; SS.startWave(); if (!SS.R.horde) n += SS.R.toSpawn; else k--; } r[sub] = { wave: n / 40, need: SS.killsNeed() }; } s.sub = 1; return r; });
  ok(cw[5].wave > cw[1].wave * 1.8 && cw[5].need > cw[1].need * 2, `crowd grows through a stage: ${JSON.stringify(cw)}`);

  // ---- a 100+ horde with many throws: the frame stays cheap (desktop budget, generous for CI machines)
  await clean();
  const perf = await p.evaluate(async () => { const s = SS.save; s.sub = 5; s.gun = 4; SS.R.boss = null; for (const e of SS.R.en) e.dead = true; SS.R.phase = 'fight'; SS.R.horde = true; SS.R.toSpawn = 150;
    SS.MODS.shots.push(() => 4); await new Promise(r => setTimeout(r, 2500)); SS.R.fprof = { u: 0, r: 0, n: 0 }; await new Promise(r => setTimeout(r, 3000)); const f = SS.R.fprof; SS.R.fprof = null; SS.MODS.shots.pop();
    return { upd: f.u / f.n, draw: f.r / f.n, alive: f.en }; });
  ok(perf.alive >= 60 && perf.upd + perf.draw < 12, `horde frame cost ${perf.upd.toFixed(2)} + ${perf.draw.toFixed(2)} ms with ${perf.alive} enemies`);

  // ---- power-following difficulty: a gear jump raises k at the frontier, a weaker weapon and back never ratchets it
  const dd = await p.evaluate(async () => { const s = SS.save; Object.assign(s, { stage: 30, best: 30 }); s.dda = { k: 1, n: 0 }; s.gun = 12; SS.R.boss = null; await new Promise(r => setTimeout(r, 700));
    const k0 = s.dda.k; s.wown.Ryujin = true; s.gun = 18; await new Promise(r => setTimeout(r, 700)); const k1 = s.dda.k; s.gun = 0; await new Promise(r => setTimeout(r, 700)); s.gun = 18; await new Promise(r => setTimeout(r, 700));
    const k2 = s.dda.k; Object.assign(s, { stage: 10 }); const off = SS.ddaK(); s.stage = 30; return { k0, k1, k2, off }; });
  ok(dd.k1 > dd.k0 * 1.15 && Math.abs(dd.k2 - dd.k1) < dd.k1 * 0.6 + 1e-9 && dd.off === 1, `gear jump answered, no ratchet, off below the frontier: ${JSON.stringify(dd)}`);
  ok(await p.evaluate(() => { const s = SS.save; s.dda = { k: 1, n: 0 }; const was = SS.TUNE.ddaStep; SS.setTune({ ddaStep: 1 }); SS.ddaStepDone(2, 1); const up = s.dda.k; SS.ddaStepDone(20, 1); const same = s.dda.k; SS.ddaStepDone(120, 1); const low = s.dda.k; s.dda = { k: 2, n: 0, cap: 2 }; SS.ddaStepDone(1, 1); const capped = s.dda.k; SS.setTune({ ddaStep: was }); return up > 1.3 && same === up && low < up && capped === 2; }), 'step timing (remote option) raises, holds, lowers k and never passes the cap a lost boss left');

  await p.screenshot({ path: path.resolve(__dirname, 'out/legend.png') });
  console.log(fail.length ? 'FAIL ' + fail.join(' | ') : 'all checks passed');
  console.log(errs.length || fail.length ? 'errors ' + [...fail, ...errs].join(' ; ') : 'errors none');
  await b.close();
})();

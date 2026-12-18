// Adaptive difficulty at the frontier (game.js ddaAfterBoss): an easy win raises the factor, a tight win lowers it, a
// lost fight cuts it (harder while it is high); it stays inside its bounds; it never touches stages below the frontier
// or a new player's first stages; the region guardian has more health and time; a rebirth brings it back to at least
// 1; replaying far-too-easy stages needs half the kills. (Step timing and gear jumps: tools/tests/legend.js.)
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'tr-TR' })).newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('file://' + path.resolve(__dirname, '../../index.html')); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
  await p.evaluate(() => { localStorage.clear(); }); await p.reload(); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
  const r = await p.evaluate(() => {
    const S = SS.save, T = SS.TUNE, out = {};
    out.fresh = S.dda.k; S.stage = 1; S.best = 1; out.newPlayer = SS.ddaK();
    S.stage = 7; S.best = 7; out.frontier = SS.frontier();
    const k0 = S.dda.k; SS.ddaAfterBoss(true, 0.95); out.easyUp = S.dda.k / k0;
    for (let i = 0; i < 20; i++) SS.ddaAfterBoss(true, 0.99); out.cap = S.dda.k;
    const k1 = S.dda.k; SS.ddaAfterBoss(false, 0); out.failHigh = S.dda.k / k1;
    S.dda.k = 1.4; SS.ddaAfterBoss(false, 0); out.failLow = S.dda.k / 1.4;
    for (let i = 0; i < 20; i++) SS.ddaAfterBoss(false, 0); out.floor = S.dda.k;
    S.dda.k = 2; S.stage = 7; SS.ddaAfterBoss(true, 0.38); out.onTarget = S.dda.k;   // stage 7 = 2nd of its region: target 0.44, close
    S.dda.k = 2; SS.ddaAfterBoss(true, 0.05); out.tight = S.dda.k;
    // below the frontier (replaying after a rebirth): untouched
    S.dda.k = 2; S.stage = 4; S.best = 30; out.belowK = SS.ddaK(); SS.ddaAfterBoss(true, 0.99); out.belowSame = S.dda.k;
    // the guardian: 5th stage of a region
    S.stage = 10; S.best = 10; S.dda.k = 1; out.guard = SS.guardian(); out.guardTime = SS.bossTime() - T.bossTime;
    const hg = SS.bossHp(); T.guardMul = 1; const hn = SS.bossHp(); T.guardMul = 1.5; out.guardHp = hg / hn;
    S.stage = 9; out.notGuard = SS.guardian();
    // adaptive factor scales the boss in full, the wave by k^ddaWave (1: in full since the hordes grew)
    S.stage = 9; S.best = 9; S.dda.k = 1; const b1 = SS.bossHp(), e1 = SS.enemyHp(); S.dda.k = 4; out.bossK = SS.bossHp() / b1; out.waveK = SS.enemyHp() / e1;
    // replay momentum
    S.sub = 1; S.stage = 4; S.best = 30; SS.R.lastLeft = 0.95; out.killsReplay = SS.killsNeed(); S.stage = 30; out.killsFront = SS.killsNeed();
    out.ddaMax = T.ddaMax; out.ddaWave = T.ddaWave; out.kps = SS.KILLS_PER_SUB;
    return out; });
  ok(r.fresh === 1 && r.newPlayer === 1 && r.frontier === true, 'start ' + JSON.stringify(r));
  ok(r.easyUp > 1.3 && r.easyUp < 1.43, 'an easy win raises it ' + r.easyUp);
  ok(Math.abs(r.cap - r.ddaMax) < 1e-9, 'capped at ddaMax ' + r.cap);
  ok(Math.abs(r.failHigh - Math.exp(-0.6)) < 1e-6 && Math.abs(r.failLow - Math.exp(-0.29)) < 1e-6, 'a loss cuts it ' + r.failHigh + ' ' + r.failLow);
  ok(Math.abs(r.floor - 0.9) < 1e-9, 'floor ' + r.floor);
  ok(r.onTarget > 1.8 && r.onTarget < 2.0 && r.tight < 1.6, 'near the target little change, a tight win lowers it ' + r.onTarget + ' ' + r.tight);
  ok(r.belowK === 1 && r.belowSame === 2, 'stages below the frontier are untouched');
  ok(r.guard === true && r.notGuard === false && r.guardTime === 5 && Math.abs(r.guardHp - 1.5) < 1e-9, 'guardian ' + JSON.stringify([r.guard, r.guardTime, r.guardHp]));
  ok(Math.abs(r.bossK - 4) < 1e-9 && Math.abs(r.waveK - Math.pow(4, r.ddaWave)) < 1e-9, 'boss x k, wave x k^ddaWave ' + r.bossK + ' ' + r.waveK);
  ok(r.killsReplay === r.kps / 2 && r.killsFront === r.kps, 'replay momentum (step 1) ' + r.killsReplay + ' ' + r.killsFront);
  // a rebirth brings a low factor back to 1
  await p.evaluate(() => { const S = SS.save; S.stage = 30; S.best = 30; S.dda.k = 0.9; SS.closePanel(); SS.PANELS.rebirth(); });
  await p.waitForTimeout(300); await p.click('#pBody .btn.purple.wide');
  await p.waitForFunction(() => SS.save.stage === 1 && !SS.R.reborn, null, { timeout: 5000 });   // the rebirth runs under the ceremony's light (features/rebirth.js)
  const k = await p.evaluate(() => SS.save.dda.k);
  ok(k === 1, 'rebirth resets the factor to at least 1: ' + k);
  console.log(fail.length ? 'FAIL ' + fail.join(' | ') : 'all checks passed');
  console.log(errs.length || fail.length ? 'errors ' + [...fail, ...errs].join(' ; ') : 'errors none');
  await b.close();
})();

// Doğuş: the panel (bonus now → after, what it gives, what stays and resets, the way to the rebirth stage while it
// is closed) and the ceremony (features/rebirth.js): input held, enemies turned to souls, the rebirth written once
// under the light, the gems kept off the wallet until they fly in, everything back to normal after; a double tap
// gives one rebirth; reduced motion gets the short fade.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const OUT = path.resolve(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const URL = 'file://' + path.resolve(__dirname, '../../index.html');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  async function page(o = {}) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'tr-TR', reducedMotion: o.calm ? 'reduce' : 'no-preference' });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
    await p.evaluate(st => { const s = SS.save, d = new Date(); Object.assign(s, { stage: st, best: 24, rebirths: 2, rp: 3, team: 5, gems: 900, money: 5e6 }); s.login.last = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
      SS.unlock.all(); SS.setupHeroes(); SS.closePanel(); }, o.stage || 24);
    await p.waitForTimeout(2500);   // a wave comes in
    return p;
  }

  // ---- the panel, closed (stage 5 of 8)
  let p = await page({ stage: 5 });
  await p.evaluate(() => SS.PANELS.rebirth()); await p.waitForTimeout(500);
  const L = await p.evaluate(() => ({ solo: !!document.querySelector('.rb-mult.solo'), bar: (document.querySelector('.rb-lock .fa-bar span') || {}).textContent, gets: !!document.querySelector('.rb-gets'),
    stage: document.querySelectorAll('.rb-stage .tm-ninja').length, off: document.querySelector('#pBody .btn.purple.wide').classList.contains('off') }));
  ok(L.solo && L.bar === 'Bölüm 5 / 8' && !L.gets && L.stage === 3 && L.off, 'closed panel ' + JSON.stringify(L));
  await p.evaluate(() => document.querySelector('#pBody .btn.purple.wide').click()); await p.waitForTimeout(300);   // the button takes no taps (.off); its handler refuses too
  ok(await p.evaluate(() => SS.save.stage === 5 && !document.getElementById('rbFx')), 'a closed rebirth does nothing');
  await p.screenshot({ path: path.join(OUT, 'rebirth-closed.png') });
  await p.context().close();

  // ---- the panel, open, and the ceremony
  p = await page();
  await p.evaluate(() => SS.PANELS.rebirth()); await p.waitForTimeout(500);
  const O = await p.evaluate(() => ({ now: document.querySelector('.rb-v b').textContent, next: (document.querySelector('.rb-v.next b') || {}).textContent, gets: document.querySelectorAll('.rb-get').length,
    keep: document.querySelectorAll('.rb-col.keep span').length, lose: document.querySelectorAll('.rb-col.lose span').length, motes: document.querySelectorAll('.rb-stage .rb-mote').length }));
  ok(O.now === 'x1.9' && /^x\d/.test(O.next || '') && O.gets === 3 && O.keep === 4 && O.lose === 4 && O.motes === 7, 'open panel ' + JSON.stringify(O));
  await p.screenshot({ path: path.join(OUT, 'rebirth-panel.png') });
  const before = await p.evaluate(() => ({ gems: SS.save.gems, rb: SS.save.rebirths, rp: SS.save.rp, en: SS.R.en.filter(e => !e.dead).length }));
  ok(before.en > 0, 'enemies on the field before the tap');
  // a double tap: one rebirth
  await p.evaluate(() => { const x = document.querySelector('#pBody .btn.purple.wide'); x.click(); x.click(); });
  await p.waitForTimeout(350);
  const g = await p.evaluate(() => ({ ov: !!document.getElementById('rbFx'), st: SS.save.stage, en: SS.R.en.filter(e => !e.dead).length, reborn: SS.R.reborn, dim: document.getElementById('ui').classList.contains('rb-dim'), panel: document.getElementById('panel').classList.contains('hidden') }));
  ok(g.ov && g.st === 24 && g.en === 0 && g.reborn && g.dim && g.panel, 'gathering: light held, field cleared, not reborn yet ' + JSON.stringify(g));
  // input is held: the boss button and a side button do nothing under the overlay
  const hit = await p.evaluate(() => { const r = document.querySelector('.sbtn').getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return el && el.id; });
  ok(hit === 'rbFx', 'taps land on the overlay: ' + hit);
  await p.screenshot({ path: path.join(OUT, 'rebirth-gather.png') });
  await p.waitForFunction(() => SS.save.stage === 1, null, { timeout: 3000 });
  const mid = await p.evaluate(() => ({ hold: SS.R.gemsHold || 0, wallet: document.getElementById('gems').textContent, ov: !!document.getElementById('rbFx'), rise: SS.R.rise }));
  ok(mid.ov && mid.hold > 0, 'reborn under the light, gems held for the flight ' + JSON.stringify(mid));
  await p.waitForFunction(() => !document.getElementById('rbFx') && !SS.R.reborn, null, { timeout: 4000 });
  await p.waitForTimeout(1500);
  const after = await p.evaluate(() => ({ gems: SS.save.gems, rb: SS.save.rebirths, rp: SS.save.rp, st: SS.save.stage, hold: SS.R.gemsHold || 0, rise: SS.R.rise || 0, ph: SS.R.phase,
    walletOk: document.getElementById('gems').textContent === SS.fmt(SS.save.gems), ui: document.getElementById('ui').className, banner: document.getElementById('banner').className }));
  ok(after.rb === before.rb + 1 && after.rp > before.rp && after.st === 1, 'one rebirth ' + JSON.stringify([before, after]));
  ok(after.gems > before.gems && after.hold === 0 && after.walletOk, 'gems landed in the wallet ' + JSON.stringify(after));
  ok(after.rise === 0 && after.ph !== 'wait' && !/rb-/.test(after.ui), 'back to the march ' + JSON.stringify(after));
  ok(/soul/.test(after.banner), 'purple banner ' + after.banner);
  await p.context().close();

  // ---- reduced motion: a short fade, same result
  p = await page({ calm: true });
  await p.evaluate(() => SS.PANELS.rebirth()); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('#pBody .btn.purple.wide').click());
  await p.waitForTimeout(500); const c1 = await p.evaluate(() => SS.save.stage);
  await p.waitForTimeout(600); const c2 = await p.evaluate(() => ({ ov: !!document.getElementById('rbFx'), reborn: SS.R.reborn, rb: SS.save.rebirths, rise: SS.R.rise || 0 }));
  ok(c1 === 1 && !c2.ov && !c2.reborn && c2.rb === 3 && c2.rise === 0, 'reduced motion ' + JSON.stringify([c1, c2]));
  await p.context().close();

  console.log(fail.length ? 'FAIL ' + fail.join(' | ') : 'all checks passed');
  console.log(errs.length || fail.length ? 'errors ' + [...fail, ...errs].join(' ; ') : 'errors none');
  await b.close();
  process.exit(fail.length || errs.length ? 1 : 0);
})();

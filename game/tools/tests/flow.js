const { chromium, devices } = require('playwright');
(async () => {
  require('fs').mkdirSync(require('path').resolve(__dirname, 'out/flow'), { recursive: true }); require('fs').mkdirSync(require('path').resolve(__dirname, 'out'), { recursive: true });
  const S = require('path').resolve(__dirname, 'out/flow');
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'] }); const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack||'').split('\n')[1])); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('file://' + require('path').resolve(__dirname, '../../index.html'));
  await page.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
  await page.waitForTimeout(2500); await page.screenshot({ path: S + '/f1-goal.png' });
  console.log('goal', await page.evaluate(() => document.querySelector('#goal span').textContent));
  await page.click('#goal'); await page.waitForTimeout(300);
  await page.evaluate(() => { SS.save.money = 1000; }); for (let i = 0; i < 3; i++) { await page.click('.ucard[data-up="power"]'); await page.waitForTimeout(150); }
  await page.waitForTimeout(1500);
  console.log('after power', await page.evaluate(() => [document.querySelector('#goal span').textContent, SS.save.gems, document.getElementById('toast').textContent]));
  // simulate progress to stage 6: unlock cards + daily should queue, one at a time
  await page.evaluate(() => { SS.save.best = 6; SS.save.stage = 6; });
  const seen = [];
  for (let i = 0; i < 40; i++) { await page.waitForTimeout(500); const r = await page.evaluate(() => [document.querySelectorAll('.un-card,.fl-card').length, !document.getElementById('panel').classList.contains('hidden') ? document.getElementById('pTitle').textContent : '']); seen.push(r.join(':')); if (r[0] > 1) console.log('TWO CARDS AT ONCE'); if (i === 3) await page.screenshot({ path: S + '/f2-card.png' }); if (i % 8 === 0) console.log(await page.evaluate(() => JSON.stringify([SS.flow.queue, SS.flow.calm(), !!SS.R.boss, SS.R.paused, SS.R.sq.ko, !!document.querySelector('.pk-ov,.mz-ov')]))); }
  console.log('timeline', [...new Set(seen)].join(' | '));
  // KO revive
  await page.evaluate(() => { SS.closePanel(); document.querySelectorAll('.un-card').forEach(c => c.remove()); SS.knockout(); });
  await page.waitForTimeout(500); console.log('revive card', await page.evaluate(() => !!document.querySelector('.ko-rev')));
  await page.screenshot({ path: S + '/f3-revive.png' });
  // a page the player has opened stays: the "+15 s" offer does not take its place when a fight behind it runs out of
  // time, and right after a page was closed nothing pushes itself in under the finger
  const c2 = await b.newContext({ ...devices['iPhone 13'], locale: 'tr' }), q = await c2.newPage(); q.on('pageerror', e => errs.push('page stays: ' + e.message));
  await q.addInitScript(() => { if (!localStorage.swarmsquad_idle_v1) localStorage.swarmsquad_idle_v1 = JSON.stringify({ money: 0, gems: 50, stage: 12, best: 14, sub: 5, kills: 2, bossReady: true, lv: { power: 1, speed: 1, money: 1 }, gun: 0, team: 1, rebirths: 1, rp: 0, lang: 'tr', t: Date.now(), tut: { power: true }, inv: { ticket: 3 } }); });
  await q.goto('file://' + require('path').resolve(__dirname, '../../index.html')); await q.waitForFunction(() => window.SS && SS.R && SS.R.heroes.length > 0 && SS.flow && SS.mon); await q.waitForTimeout(500);
  const title = () => q.evaluate(() => document.getElementById('panel').classList.contains('hidden') ? '-' : document.getElementById('pTitle').textContent);
  const fight = async withPage => {
    await q.evaluate(() => { SS.unlock.all(); SS.save.login.last = SS.clock.dayStr(); document.querySelectorAll('.un-card,.fl-card,.ks-ov,.ko-card').forEach(x => x.remove()); SS.closePanel(); SS.R.boss = null; SS.R.sq.ko = 0; SS.startBoss(); });
    await q.waitForFunction(() => SS.R.boss && SS.R.boss.arrive >= 1, null, { timeout: 15000 });
    if (withPage) { await q.evaluate(() => document.getElementById('villageBtn').click()); await q.waitForTimeout(200); }
    const before = await title(); await q.evaluate(() => { SS.R.boss.hp = SS.R.boss.maxHp * 0.4; SS.R.boss.t = 0.05; }); await q.waitForTimeout(700);
    return [before, await title(), await q.evaluate(() => !!SS.R.boss)];
  };
  const open = await fight(true), bare = await fight(false);
  console.log('page open when the time runs out', open.join(' > '), '| no page', bare.join(' > '));
  if (open[0] === '-' || open[1] !== open[0] || open[2]) errs.push('the open page did not stay: ' + open.join(' > '));
  if (bare[1] === '-' || !bare[2]) errs.push('no +15 s offer without a page: ' + bare.join(' > '));
  const push = await q.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)); let at = 0; SS.closePanel(); await wait(400); document.querySelectorAll('.ko-card').forEach(x => x.remove()); SS.R.boss = null; SS.R.sq.ko = 0; SS.R.paused = false;
    SS.openPanel('Deneme', 'blue', () => {}); await wait(900); const t0 = performance.now(); SS.flow.request('probe', () => { at = performance.now() - t0; return false; }, 0, false); SS.closePanel();
    for (let i = 0; i < 60 && !at; i++) await wait(100); return Math.round(at);
  });
  console.log('first popup after a page was closed', push, 'ms'); if (!(push > 1500 && push < 5000)) errs.push('popup after closing a page came at ' + push + ' ms');
  console.log('errors', errs.length ? errs : 'none'); await b.close();
})();

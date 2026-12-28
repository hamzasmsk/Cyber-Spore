// Ads, purchases and reminders (browser test mode): the interstitial never reaches a newcomer, the first minutes of a
// session, a player who just watched a rewarded ad, a payer or a Reklamsız owner, and plays at a calm moment when
// everything allows it; the new rewarded bonuses (daily x2, mine x2, card reroll) are offered; a gem pack's first
// purchase doubles once; the reminder plan keeps 2 a day, 3 hours apart, nothing at night.
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'tr-TR' });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../../index.html')); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && SS.mon);
  await p.evaluate(() => { const d = new Date(); SS.save.login.last = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; SS.save.mon.offers.ss_starter = { shown: Date.now() }; SS.unlock.all(); SS.closePanel(); for (const x of document.querySelectorAll('.un-card,.fl-card,.pk-ov,.ko-card')) x.remove(); SS.share.newRank = () => {}; });   // (no ad while a card is up: the one after a new rank has a test of its own)
  ok(await p.evaluate(() => SS.mon.mode) === 'test', 'browser runs the labelled test mode');
  // the rules, one by one
  const why = await p.evaluate(() => {
    const M = SS.save.mon, I = SS.mon.inter, D = 864e5, out = {};
    out.fresh = I.why();
    SS.save.best = 20; out.newInstall = I.why();
    M.first = Date.now() - 3 * D; SS.save.sessStart = Date.now() - 20 * 1000; out.session = I.why();
    SS.save.sessStart = Date.now() - 20 * 60000; M.lastRewarded = Date.now() - 60000; out.rewarded = I.why();
    M.lastRewarded = 0; M.inter = { day: '', n: 0, last: 0 }; out.ok = I.why();
    return out; });
  ok(why.fresh === 'stage' && why.newInstall === 'new' && why.session === 'session' && why.rewarded === 'rewarded' && why.ok === '', 'interstitial rules ' + JSON.stringify(why));
  // a calm moment: the labelled test interstitial plays, is counted, and the next one waits 5 minutes
  const showP = p.evaluate(() => SS.mon.inter.maybe('test'));
  await p.waitForSelector('.mz-ov .ribbon', { timeout: 5000 });
  ok(/GEÇİŞ REKLAMI/.test(await p.textContent('.mz-ov .ribbon')), 'test interstitial is labelled');
  await p.waitForTimeout(1700); await p.click('.mz-ov .mz-skip');
  ok(await showP === true, 'interstitial played');
  const after = await p.evaluate(() => ({ n: SS.save.mon.inter.n, why: SS.mon.inter.why(), paused: SS.R.paused }));
  ok(after.n === 1 && after.why === 'gap' && !after.paused, 'counted, spaced, game resumed ' + JSON.stringify(after));
  // payers and Reklamsız owners never see one
  const who = await p.evaluate(() => { const M = SS.save.mon; M.inter.last = 0; M.log.push({ id: 'ss_gems_1', t: Date.now() }); const payer = SS.mon.inter.why(); M.log.length = 0; M.owned.noads = true; const noads = SS.mon.inter.why(); M.owned.noads = false; return { payer, noads }; });
  ok(who.payer === 'payer' && who.noads === 'noads', 'payers and Reklamsız ' + JSON.stringify(who));
  // it follows a skill card chosen by hand, at once; a card the clock chose (nobody at the phone) and a boss win alone bring none
  const calmOne = () => p.evaluate(() => { SS.save.mon.inter = { day: '', n: 0, last: 0 }; SS.save.mon.lastRewarded = 0; SS.save.sessStart = Date.now() - 20 * 60000; document.querySelectorAll('.un-card,.fl-card,.ko-card,.mz-card').forEach(x => x.remove()); SS.save.perks = {}; SS.R.boss = null; for (const k of SS.story.KEYS) SS.save.story.seen[k] = 1; return SS.mon.inter.why(); });
  ok(await calmOne() === '', 'still allowed'); await p.evaluate(() => { window.__sweep = setInterval(() => document.querySelectorAll('.un-card,.fl-card').forEach(x => x.remove()), 50); SS.HOOKS.bossWin.forEach(h => h()); });   // (an offer's card would keep any ad away and hide the fault)
  await p.waitForSelector('.pk-card', { timeout: 15000 }); await p.waitForSelector('.pk-ov', { state: 'detached', timeout: 30000 }); await p.waitForTimeout(8000);
  ok(await p.evaluate(() => !document.querySelector('.mz-ov') && SS.save.mon.inter.n === 0 && Object.keys(SS.save.perks).length === 1), 'no ad after a boss win nobody touched (the clock chose the card)');
  await p.evaluate(() => clearInterval(window.__sweep));   ok(await calmOne() === '', 'and again'); await p.evaluate(() => SS.perks.offer()); await p.waitForTimeout(500); await p.evaluate(() => SS.mon.bossReward(5));
  await p.click('.pk-card >> nth=0'); await p.waitForSelector('.mz-ov .ribbon', { timeout: 3000 });
  ok(await p.evaluate(() => !document.querySelector('.mz-card') && SS.save.mon.inter.n === 1), 'the ad right after a chosen card, the x2 card waits');
  await p.waitForTimeout(1700); await p.click('.mz-ov .mz-skip'); await p.waitForSelector('.mz-card', { timeout: 3000 }).catch(() => fail.push('the x2 card comes after the ad'));
  ok(await p.evaluate(() => !SS.R.paused && !SS.mon.inter.due), 'the game goes on');
  await p.evaluate(() => document.querySelectorAll('.mz-card').forEach(x => x.remove()));
  // the new rewarded bonuses are offered
  await p.evaluate(() => { SS.save.login.last = ''; SS.daily.open(); });
  await p.waitForTimeout(300);
  ok(!!(await p.$('#pBody .lg-x2')), 'daily x2 button');
  await p.evaluate(() => { SS.closePanel(); SS.save.mine = SS.save.mine || { lv: 1, stored: 0, t: Date.now() }; SS.save.mine.stored = 5; SS.mine.open(); });
  await p.waitForTimeout(500);
  ok(!!(await p.$('#pBody .fb-x2:not(.hidden)')), 'mine x2 button');
  await p.evaluate(() => { SS.closePanel(); SS.R.boss = null; SS.perks.offer(); });
  await p.waitForTimeout(500);
  ok(!!(await p.$('.pk-ov .pk-ad')), 'free reroll with an ad');
  await p.evaluate(() => document.querySelectorAll('.pk-ov').forEach(x => x.remove()));
  // first purchase of a gem pack: double, once
  const g0 = await p.evaluate(() => { SS.R.paused = true; return SS.save.gems; });   // (the fight stands still: a new monster's gem would count too)
  let buy = p.evaluate(() => SS.IAP.buy('ss_gems_1')); await p.waitForSelector('.mz-ov .btn.green'); await p.click('.mz-ov .btn.green'); await buy;
  const g1 = await p.evaluate(() => SS.save.gems);
  buy = p.evaluate(() => SS.IAP.buy('ss_gems_1')); await p.waitForSelector('.mz-ov .btn.green'); await p.click('.mz-ov .btn.green'); await buy;
  const g2 = await p.evaluate(() => SS.save.gems);
  ok(g1 - g0 === 240 && g2 - g1 === 120, `first buy x2 (${g1 - g0}, then ${g2 - g1})`);
  // reminders: at most 2 a day, 3 hours apart, none between 22:00 and 09:00, the daily one near the player's hour
  const plan = await p.evaluate(() => { SS.save.playH = [20, 20, 21, 20, 19]; return SS.daily.Notif.plan().map(e => ({ at: e.at, t: e.title })); });
  const perDay = {}; let night = 0, close = 0;
  plan.forEach((e, i) => { const d = new Date(e.at), k = d.toDateString(), h = d.getHours(); perDay[k] = (perDay[k] || 0) + 1; if (h >= 22 || h < 9) night++; if (i && e.at - plan[i - 1].at < 3 * 3.6e6) close++; });
  const daily = plan.find(e => /Günlük|Takımın seni bekliyor/.test(e.t));
  ok(plan.length >= 2 && Math.max(...Object.values(perDay)) <= 2 && !night && !close, 'reminder plan ' + JSON.stringify(plan.map(e => [new Date(e.at).toISOString().slice(5, 16), e.t])));
  ok(daily && new Date(daily.at).getHours() === 20, 'daily reminder at the habit hour');
  console.log(fail.length ? 'FAIL ' + fail.join(' | ') : 'all checks passed');
  console.log(errs.length || fail.length ? 'errors ' + [...fail, ...errs].join(' ; ') : 'errors none');
  await b.close();
})();

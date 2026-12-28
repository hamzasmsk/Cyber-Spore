// The New Year event (features/newyear.js): when it runs, what a day allows, that everything won is in the save before it is
// shown, that the snow lies on the lands, that its button waits for a new player, and that the page fits the screens.
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), fail = [], errs = [], ok = (c, m) => { if (!c) fail.push(m); }, url = 'file://' + path.resolve(__dirname, '../../index.html');
  const page = async (w, h, dpr = 2) => { const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, locale: 'tr-TR' })).newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); await p.goto(url); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && SS.clock.ok); return p; };
  const at = (p, t) => p.evaluate(t => { delete SS.forceNy; SS.clock.set(new Date(t).getTime(), 'net'); SS.ny.begin(); return { on: SS.ny.on(), btn: !document.getElementById('nyBtn').classList.contains('hidden'), key: SS.ny.state.key || '', w: SS.ny.win() }; }, t);
  const setup = p => p.evaluate(() => { Object.assign(SS.save, { stage: 20, best: 21, team: 5, wbest: 6, gems: 500, rebirths: 1, money: 1e6, notifyAsked: true }); SS.unlock.all(); SS.setupHeroes(); SS.save.login.last = '2027-12-30'; SS.closePanel(); SS.R.paused = true; });

  // ---- the days
  const p = await page(390, 844); await setup(p);
  for (const [t, on, key] of [['2026-12-25T23:59:30', false, ''], ['2026-12-26T00:00:30', true, '2027'], ['2026-12-31T23:59:00', true, '2027'], ['2027-01-01T00:00:10', true, '2027'], ['2027-01-10T23:59:00', true, '2027'], ['2027-01-11T00:00:10', false, ''], ['2027-06-15T12:00:00', false, ''], ['2027-12-26T08:00:00', true, '2028']]) {
    const r = await at(p, t); ok(r.on === on && r.btn === on, `${t}: open ${r.on}, button ${r.btn}, expected ${on}`); if (on) ok(r.key === key && r.w.year === +key, `${t}: key ${r.key} / ${r.w.year}`);
  }
  // ---- the bell: 27 a day, what is left waits, prizes at their strokes, the save is written at once
  await p.evaluate(() => { for (const k in SS.ny.state) delete SS.ny.state[k]; }); await at(p, '2026-12-27T10:00:00');
  const kept = () => { const s = JSON.parse(localStorage.getItem(SS.SAVE_KEY)); return { n: s.ny, gems: s.gems, star: (s.inv || {}).star || 0, owned: !!s.skins.owned.Koyun, fx: !!s.fxs.owned.hanabi }; };
  const d1 = await p.evaluate(kept => { const f = eval(kept), N = SS.ny.state, first = N.have, more = SS.ny.add(500), sc = JSON.stringify(SS.save.scrolls || SS.save.hsc || 0); SS.persist(); const a = f(); let n = 0, last = null; while (SS.ny.ring()) { n++; last = f(); } return { first, more, n, a, last, today: N.today, have: N.have }; }, kept.toString());
  ok(d1.first === 3, `begins with ${d1.first} strokes`); ok(d1.first + d1.more === 108, `never more strokes than are missing (${d1.first + d1.more})`); ok(d1.n === 27 && d1.today === 27 && d1.have === 81, `one day: ${d1.n} rings, ${d1.have} left`);
  ok(d1.last.n.rung === 27 && d1.last.n.won[9] && d1.last.n.won[27] && d1.last.gems >= d1.a.gems + 30 && d1.last.star === d1.a.star + 1, `prizes of 9 and 27 in the save: ${JSON.stringify(d1.last.n.won)} gems ${d1.a.gems} > ${d1.last.gems} star ${d1.a.star} > ${d1.last.star}`);
  const rest = []; for (const day of ['28', '29', '30', '31']) { await at(p, `2026-12-${day}T09:00:00`); rest.push(await p.evaluate(kept => { let n = 0; while (SS.ny.ring()) n++; return { n, k: eval(kept)() }; }, kept.toString())); }
  ok(rest.slice(0, 3).every(r => r.n === 27) && rest[3].n === 0, `the other days: ${rest.map(r => r.n)}`); ok(!rest[0].k.owned && rest[0].k.fx && rest[2].k.owned && rest[2].k.n.rung === 108, `effect at 54, costume at 108: ${rest.map(r => [r.k.fx, r.k.owned])}`);
  ok(await p.evaluate(() => SS.ny.add(2) === 0 && SS.skins.byId('Koyun') && SS.fxskins.ORDER.includes('hanabi')), 'after 108 no strokes are given; costume and effect stand in the wardrobe');
  // ---- the envelopes: one a day, sixteen gifts, none twice, two strokes each
  await p.evaluate(() => { for (const k in SS.ny.state) delete SS.ny.state[k]; });
  const got = []; for (let d = 0; d < 16; d++) { const D = new Date(2026, 11, 26 + d, 12), t = `${D.getFullYear()}-${String(D.getMonth() + 1).padStart(2, '0')}-${String(D.getDate()).padStart(2, '0')}T12:00:00`; await at(p, t); got.push(await p.evaluate(d => { const h = SS.ny.state.have, g = SS.ny.unseal(d), k = JSON.parse(localStorage.getItem(SS.SAVE_KEY)).ny; return { g, two: SS.ny.unseal((d + 1) % 16), again: SS.ny.unseal(d, true), more: SS.ny.state.have - h, saved: !!k.open[d] }; }, d)); }
  ok(got.every(r => r.g && !r.two && !r.again && r.more === 2 && r.saved), 'one envelope a day, two strokes in each, saved at once: ' + JSON.stringify(got.find(r => !r.g || r.two || r.again || r.more !== 2 || !r.saved)));
  ok(JSON.stringify(got.map(r => JSON.stringify(r.g)).sort()) === await p.evaluate(() => JSON.stringify(SS.ny.GIFTS.map(g => JSON.stringify(g)).sort())), 'sixteen envelopes hold the sixteen gifts');
  // ---- the first of January: once, the gift is saved before the card is up
  await p.evaluate(() => { for (const k in SS.ny.state) delete SS.ny.state[k]; }); await at(p, '2026-12-31T20:00:00'); ok(await p.evaluate(() => SS.ny.newYear() === false), 'no new year on 31 December');
  await at(p, '2027-01-01T00:01:00'); const y = await p.evaluate(() => { const g = SS.save.gems, a = SS.ny.newYear(), s = JSON.parse(localStorage.getItem(SS.SAVE_KEY)), c = document.querySelector('.ny-ov'); return { a, more: s.gems - g, n: SS.ny.newYear(), txt: c && c.textContent }; });
  ok(y.a && y.more === 50 && y.n === false && /2027/.test(y.txt), `new year's card: ${JSON.stringify(y)}`); await p.waitForTimeout(400); await p.click('.ny-ov .btn'); await p.waitForTimeout(500); ok(await p.evaluate(() => !document.querySelector('.ny-ov')), 'its button closes the card');
  // ---- the snowman: two strokes, and what is asked about treasure does not count him
  const k = await p.evaluate(() => { const R = SS.R; R.paused = false; R.boss = null; R.mode = null; R.phase = 'fight'; const h = SS.ny.state.have, T = SS.save.stats || {}, t0 = (SS.save.ach && SS.save.ach.treasure) || 0; let seen = null; SS.HOOKS.kill.push(e => { if (e.type === 'Kardan') seen = e.treasure; }); const came = SS.spawnTreasure({ type: 'Kardan', toll: 2 }), e = R.en.find(q => q.type === 'Kardan'); if (e) SS.damage(e, 1e30, false, false); return { came, more: SS.ny.state.have - h, seen, drawn: !!SS.AF.m_Kardan_r0 }; });
  ok(k.came && k.more === 2 && k.seen === false && k.drawn, `the snowman: ${JSON.stringify(k)}`);
  // ---- the snow lies on every land that has it
  const s = await p.evaluate(async () => { const L = SS.R.holiday.lands, out = []; for (const g of L) { const w = SS.worldOf(SS.BIOMES.findIndex(b => b.ground === g)); await w.done; for (let i = 0; i < 60 && !(w.sheet.getContext && w.ground.getContext); i++) await new Promise(r => setTimeout(r, 50)); if (!w.sheet.getContext || !w.ground.getContext) out.push(g); } return { out, n: L.length, ready: SS.R.holiday.ready }; });
  ok(s.n === 8 && s.ready && !s.out.length, `lands without their snow: ${s.out}`); await p.close();

  // ---- outside its days: no snow, no costume on the shelf
  const q = await page(390, 844); await setup(q); const off = await q.evaluate(async () => { SS.clock.set(new Date('2027-03-05T12:00:00').getTime(), 'net'); await new Promise(r => setTimeout(r, 200)); SS.ny.begin(); return { on: SS.ny.on(), skin: !!SS.skins.byId('Koyun'), fx: SS.fxskins.ORDER.includes('hanabi'), snow: !!SS.R.holiday, m: new Date().getMonth(), d: new Date().getDate() }; });
  ok(!off.on && ((off.m === 11 && off.d >= 26) || (off.m === 0 && off.d <= 10) || (!off.skin && !off.fx && !off.snow)), `in March: ${JSON.stringify(off)}`); await q.close();

  // ---- the first seconds: a brand-new player sees neither event's button (they stood there for five seconds and went again),
  // whoever has the daily gift open sees both at once. A Saturday of the event; a look at every picture the page draws
  const f = await (await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'tr-TR' })).newPage(); f.on('pageerror', e => errs.push(e.message));
  await f.addInitScript(t => {
    const D = Date, off = t - D.now(); window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } };
    window.__seen = {}; let t0 = 0; const look = () => { for (const id of ['nyBtn', 'festBtn']) { const e = document.getElementById(id); if (e && window.SS && SS.unlock && !e.classList.contains('hidden') && !(id in __seen)) __seen[id] = t0 ? Math.round(performance.now() - t0) : 0; } requestAnimationFrame(look); };
    document.addEventListener('DOMContentLoaded', () => { t0 = performance.now(); }); requestAnimationFrame(look);
  }, new Date('2026-12-26T12:00:00').getTime());
  const start = async () => { await f.goto(url); await f.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && SS.clock.ok); await f.waitForTimeout(1500); return f.evaluate(() => ({ seen: __seen, win: !!SS.ny.win(), fest: SS.events.active() })); };
  const n1 = await start(); ok(n1.win && n1.fest && !Object.keys(n1.seen).length, `a new player's first seconds: ${JSON.stringify(n1)}`);
  await f.evaluate(() => { SS.save.best = 6; SS.save.stage = 6; SS.unlock.all(); SS.persist(); });
  const n2 = await start(); ok(n2.seen.nyBtn < 1200 && n2.seen.festBtn < 1200, `an older player's first seconds: ${JSON.stringify(n2)}`); await f.close();

  // ---- the page fits: the bell's and the envelope's button in sight, nothing wider than the screen
  await Promise.all([[390, 844], [390, 664], [360, 640], [320, 568], [440, 760]].map(async ([w, h]) => {
    const z = await page(w, h); await setup(z); await at(z, '2026-12-28T12:00:00');
    for (const [tab, sel] of [['b', '.ny-ring'], ['e', '.ny-envs .cab-stage .btn']]) {
      await z.evaluate(t => SS.ny.open(t), tab); await z.waitForTimeout(700);
      const r = await z.evaluate(sel => { const e = document.querySelector(sel).getBoundingClientRect(), n = document.querySelector('.nav').getBoundingClientRect(), pb = document.getElementById('pBody'), wide = [...pb.querySelectorAll('*')].filter(x => { const q = x.getBoundingClientRect(); return q.width && (q.right > innerWidth + 1 || q.left < -1) && !x.closest('.ny-scene'); }).map(x => x.className).slice(0, 3); return { bottom: e.bottom, nav: n.top, wide, over: pb.scrollWidth - pb.clientWidth }; }, sel);
      ok(r.bottom <= r.nav, `${w}x${h} ${tab}: the button ends at ${Math.round(r.bottom)}, the bar begins at ${Math.round(r.nav)}`); ok(!r.wide.length && r.over < 2, `${w}x${h} ${tab}: wider than the screen: ${r.wide} ${r.over}`);
    }
    if (h === 844) { await z.locator('.ny-envs').waitFor(); await z.evaluate(() => SS.ny.open('b')); await z.waitForTimeout(500); const n0 = await z.evaluate(() => SS.ny.state.rung); await z.click('.ny-ring'); await z.waitForTimeout(900); const r = await z.evaluate(() => [SS.ny.state.rung, document.querySelector('.ny-n b').textContent, document.querySelector('.ny-say b').textContent.length > 3]); ok(r[0] === n0 + 1 && r[1] === String(n0 + 1) && r[2], `a tap rings once: ${n0} > ${r}`); }
    await z.close();
  }));
  await b.close(); console.log(fail.length ? 'FAIL ' + fail.join('\n     ') : 'all checks passed'); console.log(errs.length || fail.length ? 'errors ' + [...fail, ...errs].join(' ; ').slice(0, 900) : 'errors none'); process.exit(fail.length || errs.length ? 1 : 0);
})();

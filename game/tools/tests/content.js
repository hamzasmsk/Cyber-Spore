// What is there to find: relics fall from bosses and fill shelves that open costumes; the story opens at the first won boss
// and at every new land, once, and never holds the game; the lantern counts the guardians; every boss, relic and speaker has
// its picture and its words; the six newer skill cards and the three later ninjas do what their texts say.
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../index.html'), KEY = 'swarmsquad_idle_v1';
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const page = async save => { const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'tr-TR' })).newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/net::/.test(m.text())) errs.push(m.text()); });
    await p.addInitScript(([k, s]) => { if (!sessionStorage.k) { sessionStorage.k = 1; if (s) localStorage.setItem(k, JSON.stringify({ ...s, t: Date.now() })); } }, [KEY, save]);
    await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && SS.story && SS.relics); await p.waitForTimeout(300);
    await p.evaluate(() => { SS.save.login.last = SS.clock.dayStr(); SS.save.mon.offers.ss_starter = { shown: 1 }; SS.closePanel(); window.wait = ms => new Promise(r => setTimeout(r, ms)); window.clean = () => { document.querySelectorAll('.un-card,.fl-card,.pk-ov,.ch-ov,.mz-ov,.mz-card,.rl-found,#koCard').forEach(x => x.remove()); SS.R.slowmo = false; SS.closePanel(); };
      window.win = async () => { SS.R.sq.inv = 1e9; SS.save.sub = SS.SUBS; SS.save.bossReady = true; SS.startBoss(); await wait(120); SS.R.boss.hp = 0; SS.bossWin(); }; }); return p; };

  const data = async () => { const p = await page(); const r = await p.evaluate(async () => {
      const o = { bad: [] }, need = [], S = SS.story, bosses = [...new Set(Array.from({ length: SS.BIOMES.length * SS.REGION }, (_, i) => SS.bossKeyAt(i + 1)))];
      o.bosses = bosses.length; for (const k of bosses) { if (!SS.relics.RELICS[k]) o.bad.push('no relic ' + k); if (!S.SAYS[k] || S.SAYS[k].length !== 3) o.bad.push('no words ' + k); need.push('rl_' + k); }
      for (const b of SS.BIOMES) if (!S.SCENES[b.ground]) o.bad.push('no scene ' + b.ground);
      for (const [k, L] of Object.entries(S.SCENES)) for (const [w, t] of L) { const f = S.WHO[w] && S.WHO[w][1]; if (!S.WHO[w] || !t || t.length > 95) o.bad.push(`${k}: ${w} ${t}`); if (f) { need.push(f.startsWith('m:') ? 'mon_' + f.slice(2) : 'face_' + f); if (!SS.AF[f.startsWith('m:') ? `m_${f.slice(2)}_l0` : `h_${f}_l0`]) o.bad.push('no figure ' + f); } }
      for (const s of SS.relics.SHELF) if (!SS.skins.byId(s.skin)) o.bad.push('no costume ' + s.skin);
      for (const s of SS.skins.SKINS) { need.push('face_' + s.id); for (const d of 'dlru') if (!SS.AF[`h_${s.id}_${d}0`]) o.bad.push(`no figure ${s.id} ${d}`); } for (const t of SS.TEAM) if (!SS.AF[`h_${t.id}_d0`]) o.bad.push('no ninja ' + t.id); for (const c of SS.perks.PERKS) need.push(c.icon); for (const q of SS.journey.PETS) { if (!SS.AF[`m_${q.id}_d0`]) o.bad.push('no companion ' + q.id); }
      await Promise.all([...new Set(need)].map(n => new Promise(r => { const im = new Image(); im.onload = r; im.onerror = () => { o.bad.push('no picture ' + n); r(); }; im.src = `assets/ui/${n}.png`; }))); return o; });
    ok(r.bosses === 20 && !r.bad.length, `${r.bosses} bosses; ${r.bad.join(', ')}`); await p.context().close(); };

  // a new player: the first won boss, the scene, and on with the game; then the second land, once only
  const story = async () => { const p = await page({ money: 1e9, lv: { power: 60, speed: 40, money: 10 } }); const r = await p.evaluate(async () => {
      const o = {}; await win(); for (let i = 0; i < 160 && !SS.story.on; i++) { document.querySelectorAll('.pk-ov .pk-card').forEach(x => x.click()); await wait(100); } o.first = SS.story.on && document.querySelector('.ks-sign').textContent; await wait(1300); o.paused = SS.R.paused; o.words = document.querySelector('.ks-txt p').textContent; for (let i = 0; i < 14 && SS.story.on; i++) { SS.story.tap(); await wait(150); } await wait(1300); o.gone = !SS.story.on && !SS.R.paused && !document.querySelector('.ks-ov'); o.seen = !!SS.save.story.seen.forest; return o; });
    ok(r.first === 'Bambu Vadisi' && r.paused && /Şafak Feneri/.test(r.words), 'the first scene ' + JSON.stringify(r)); ok(r.gone && r.seen, 'the scene does not let go ' + JSON.stringify(r));
    const q = await p.evaluate(async () => { const o = {}; clean(); Object.assign(SS.save, { stage: 5, best: 5, sub: 1 }); const n0 = SS.story.pieces(); await win(); o.pieces = [n0, 0]; for (let i = 0; i < 260 && !SS.story.on; i++) { clean(); await wait(100); } o.second = SS.story.on && document.querySelector('.ks-sign').textContent; o.pieces[1] = SS.story.pieces(); SS.story.finish(); await wait(900); SS.HOOKS.region.forEach(f => f()); await wait(3600); o.again = SS.story.on || SS.flow.queue.includes('story'); return o; });
    ok(q.second === 'Kiraz Bahçesi' && !q.again, 'the second land ' + JSON.stringify(q)); ok(q.pieces[0] === 0 && q.pieces[1] === 1, 'the lantern ' + q.pieces); await p.context().close(); };
  // a save from before the story: nothing behind it interrupts, everything behind it can be watched
  const old = async () => { const p = await page({ stage: 23, best: 23, team: 3, lv: { power: 90, speed: 60, money: 20 } }); const r = await p.evaluate(async () => { SS.unlock.all(); SS.closePanel(); SS.journey.openMap(); await wait(200); return { open: document.querySelectorAll('.fn-play button:not(.no)').length, on: SS.story.on, lit: SS.story.pieces(), mul: SS.modMul('dmg') }; }); ok(r.open === 4 && !r.on && r.lit === 4 && Math.abs(r.mul - 1.08) < 1e-9, 'an older save ' + JSON.stringify(r)); await p.context().close(); };

  const relics = async () => { const p = await page({ stage: 12, best: 12, team: 2, lv: { power: 90, speed: 60, money: 20 }, story: { from: 1, seen: { forest: 1, blossom: 1, grass: 1 }, n: 2 } }); const r = await p.evaluate(async () => {
      const o = {}, L = SS.relics; SS.unlock.all(); clean(); const key = SS.bossKeyAt(12), d0 = SS.modMul('dmg'), m0 = SS.modMul('money'); await win(); await wait(60); o.first = L.lv(key); for (let i = 0; i < 130 && !document.querySelector('.rl-found'); i++) { document.querySelectorAll('.pk-ov .pk-card').forEach(x => x.click()); await wait(100); } o.shown = !!document.querySelector('.rl-found'); document.querySelectorAll('.rl-found').forEach(x => x.remove());
      for (const k of L.SHELF[0].set) if (!L.lv(k)) L.gain(k); o.fox = !!SS.save.skins.owned.FoxMask; o.full = L.shelves(); o.d = SS.modMul('dmg') / d0 > 1.09 && SS.modMul('money') / m0 > 1.09; for (const k of L.ALL) while (L.lv(k) < L.MAX) L.gain(k); o.shogun = !!SS.save.skins.owned.Shogun; o.top = L.chance(L.ALL[0]); o.taken = +SS.modMul('taken').toFixed(3); clean(); L.open(); await wait(200); o.places = document.querySelectorAll('.rl-shelf .cab-n').length; return o; });
    ok(r.first === 1 && r.shown, 'the first relic ' + JSON.stringify(r)); ok(r.fox && r.full === 1 && r.d, 'a full shelf ' + JSON.stringify(r)); ok(r.shogun && r.top === 0 && r.places === 20 && r.taken < 1 && r.taken > 0.5, 'all relics ' + JSON.stringify(r)); await p.context().close(); };

  const cards = async () => { const p = await page({ stage: 12, best: 50, team: 8, gun: 2, wbest: 4, lv: { power: 40, speed: 20, money: 5 }, story: { from: 1, seen: { forest: 1 }, n: 9 } }); const r = await p.evaluate(async () => {
      const o = {}, S = SS.save, R = SS.R, P = SS.P, U = SS.U; SS.unlock.all(); const field = (n = 12) => { clean(); R.boss = null; R.phase = 'fight'; R.en.length = 0; R.toSpawn = 0; for (let i = 0; i < n; i++) { SS.spawnEnemy('none'); const e = R.en[R.en.length - 1], a = i / n * 6.283; e.x = SS.leader.x + Math.cos(a) * 80 * U; e.y = SS.leader.y - 40 * U + Math.sin(a) * 80 * U; e.hp = e.maxHp = 1e18; e.sp = 0; } R.sq.ko = 0; };
      const until = async (f, ms = 9000) => { for (let i = 0; i < ms / 50; i++) { if (f()) return true; await wait(50); } return false; };
      S.perks = { venom: 2 }; field(); o.venom = await until(() => R.en.some(e => e.venS > 3)); const v = R.en.find(e => e.venS > 3), h = v && v.hp; if (v) { S.gun = 0; const d = await until(() => v.hp < h); o.venomBites = d; }
      S.perks = { petals: 3 }; field(); const spr = SS.AF.p_Petal_0; o.petals = !!spr && await until(() => R.en.filter(e => e.hp < 1e18).length > 5, 7000);
      S.perks = { storm: 1 }; field(); o.storm = await until(() => R.specs.some(q => q.k === 'strike'), 7000);
      S.perks = { echo: 3 }; field(); let t0 = 0, magic = 0; const f = q => { t0++; if (q.pg === 'magic') magic++; }; SS.HOOKS.shot.push(f); await until(() => magic > 0, 9000); SS.HOOKS.shot.splice(SS.HOOKS.shot.indexOf(f), 1); o.echo = magic > 0 && magic < t0;
      S.perks = { bubble: 1 }; field(0); await wait(60); R.sq.inv = 0; const hp = R.sq.hp = R.sq.maxHp; const a = SS.hurtSquad(10, 0, 0); R.sq.inv = 0; const c = SS.hurtSquad(10, 0, 0); o.bubble = a === false && c === true && R.sq.hp < hp;
      S.perks = {}; for (const [i, n] of [[5, 'ice'], [6, 'wind'], [7, 'heal']]) { S.field = [i, 1]; SS.setupHeroes(); field(); R.sq.hp = R.sq.maxHp * 0.3; const d0 = R.en.map(e => Math.hypot(e.x - R.sq.x, e.y - R.sq.y)); if (n === 'ice') o[n] = await until(() => R.en.some(e => e.slow > 0)); if (n === 'wind') o[n] = await until(() => R.en.some((e, k) => Math.hypot(e.x - R.sq.x, e.y - R.sq.y) > d0[k] + 60 * U)); if (n === 'heal') { R.en.length = 0; for (let k = 0; k < 20; k++) { R.sq.calm = 0; R.sq.inv = 9; await wait(100); } o[n] = R.sq.hp > R.sq.maxHp * 0.308; } }
      void P; return o; }); for (const [k, v] of Object.entries(r)) ok(v, 'does not work: ' + k); await p.context().close(); };

  await Promise.all([data(), story(), old(), relics(), cards()]);
  console.log(fail.length ? 'FAIL ' + fail.join(' | ') : 'all checks passed'); console.log(errs.length || fail.length ? 'errors ' + [...fail, ...errs].join(' ; ') : 'errors none'); await b.close();
})();

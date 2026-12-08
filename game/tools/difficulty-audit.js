// Difficulty audit: plays the real game from a fresh save with a good active player and records, stage by stage,
// how hard it was: game minutes spent, boss tries and losses, the share of boss time left on a win, knockouts and
// the lowest squad health. Run before and after a difficulty change and compare.
//   node tools/difficulty-audit.js <game dir> [game minutes=60] [time scale=8] [out.json] [player=good|casual] [tune JSON]
// tune JSON: balance knobs to try first, e.g. '{"ddaStep":0}' (see TUNE_DEF in game.js). The table shows the adaptive factor k at each boss win.
// The player: buys upgrades every few seconds (power first, then speed, gold now and then), ninjas and the next
// weapon as soon as they are affordable, a weapon star when gems pile up, takes the first card offered, never
// watches an ad to continue a boss (raw difficulty), and rebirths after 3 lost tries at one boss, spending souls.
// casual: shops only every 40 game seconds, splits gold evenly, buys ninjas a minute late, never buys stars, and
// rebirths only after 5 lost tries.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const DIR = process.argv[2] || '.', MIN = +(process.argv[3] || 60), SCALE = +(process.argv[4] || 8), OUT = process.argv[5], WHO = process.argv[6] || 'good', TUNEX = process.argv[7] ? JSON.parse(process.argv[7]) : null;
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'tr-TR' })).newPage();
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file://' + path.resolve(DIR, 'index.html')); await p.evaluate(() => localStorage.clear()); await p.reload();
  await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
  const r = await p.evaluate(async ([MIN, SCALE, WHO, TUNEX]) => {
    const casual = WHO === 'casual', gap = casual ? 40 : 4, order = casual ? ['power', 'speed', 'money'] : ['power', 'power', 'speed', 'money']; let teamSeen = 0;
    const S = SS.save, R = SS.R, d = new Date(); S.login.last = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    S.tut = { power: true, move: true, boss: true, hp: true }; S.mon.offers.ss_starter = { shown: Date.now() };
    if (TUNEX && SS.setTune) SS.setTune(TUNEX);
    const stages = {}, key = () => `${S.rebirths || 0}:${S.stage}`;
    const st = () => stages[key()] = stages[key()] || { run: S.rebirths || 0, stage: S.stage, t0: R.t / 60, tries: 0, fails: 0, left: [], ko: 0, minHp: 1, power: S.lv.power, gun: S.gun, team: S.team };
    SS.HOOKS.bossStart.push(bo => { if (bo && bo.ex) return; st().tries++; });
    SS.HOOKS.bossFail.push(() => { st().fails++; });
    SS.HOOKS.bossWin.push(bo => { const s = st(); s.left.push(bo ? +(bo.t / SS.bossTime()).toFixed(2) : 0); s.t1 = R.t / 60; s.k = S.dda ? +S.dda.k.toFixed(2) : 1; });
    SS.HOOKS.ko.push(() => { st().ko++; });
    SS.HOOKS.update.push(() => { const q = R.sq; if (q && q.maxHp) { const s = st(); s.minHp = Math.min(s.minHp, Math.max(0, q.hp) / q.maxHp); } });
    const tree = () => {   // spend souls: attack branch first, then the rest, cheapest open node
      const T = SS.tree; if (!T) return; const lv = id => S.tree.lv[id] || 0;
      for (let k = 0; k < 40; k++) {
        const open = n => n.cap ? false : n.r === 0 || lv(T.NODES.find(o => o.b === n.b && o.r === n.r - 1).id) > 0;
        const cand = T.NODES.filter(n => open(n) && lv(n.id) < n.max).map(n => ({ n, c: n.price || n.r + 1 + lv(n.id) })).filter(x => x.c <= (S.tree.souls || 0)).sort((a, b) => (a.n.b - b.n.b) || (a.c - b.c));
        if (!cand.length) break; S.tree.souls -= cand[0].c; S.tree.lv[cand[0].n.id] = lv(cand[0].n.id) + 1;
      }
    };
    R.timeScale = SCALE; let lastBuy = -99, rebirths = 0;
    while (R.t / 60 < MIN) {
      await new Promise(r => setTimeout(r, 200));
      document.querySelectorAll('.pk-ov .pk-card, .un-card button, .fl-card button, .ko-card [data-k="power"]').forEach(x => { try { x.click(); } catch (e) { /* ignore */ } });
      document.querySelectorAll('.mz-ov .btn.grey, .mz-card').forEach(x => { try { x.click ? x.click() : x.remove(); } catch (e) { /* ignore */ } });
      if (!document.getElementById('panel').classList.contains('hidden')) {
        const title = (document.getElementById('pTitle').textContent || '');
        const bt = /Süre doldu/.test(title) ? document.querySelector('#pBody .btnrow .btn.grey') : document.querySelector('#pBody .btnrow .btn.green');
        if (bt) bt.click(); SS.closePanel();
      }
      if (R.t - lastBuy > gap) {
        lastBuy = R.t;
        for (let n = 0; n < 60; n++) { let any = false; for (const k of order) if (SS.buy(k, true)) any = true; if (!any) break; }
        const tc = S.team < SS.TEAM.length && SS.teamOpen(S.team) && S.money >= SS.teamCost(S.team); if (tc && !teamSeen) teamSeen = R.t; if (!tc) teamSeen = 0;
        if (tc && (!casual || R.t - teamSeen > 60)) { S.money -= SS.teamCost(S.team); S.team++; SS.setupHeroes(); teamSeen = 0; }
        const G = SS.GUNS, nx = (S.wbest || 0) + 1;
        if (G[nx] && S.gems >= G[nx].cost) { S.gems -= G[nx].cost; S.wbest = nx; S.gun = nx; SS.setupHeroes(); }
        else if (!casual) { const i = S.gun, s0 = Math.min(5, S.wstar[i] || 1), c = Math.max(2, Math.round(Math.max(G[i].cost, 5) * 0.35 * s0)); if (s0 < 5 && S.gems >= c * 2 && (!G[nx] || S.gems - c >= G[nx].cost * 0.5)) { S.gems -= c; S.wstar[i] = s0 + 1; } }
      }
      if (R.bossFails >= (casual ? 5 : 3) && SS.rebirthGain() > 0 && !R.boss) {   // stuck: rebirth like a player would
        SS.PANELS.rebirth(); await new Promise(r => setTimeout(r, 60)); const bt = document.querySelector('#pBody .btn.purple.wide'); if (bt) { bt.click(); rebirths++; } SS.closePanel(); tree(); R.bossFails = 0;
      }
      if (S.bossReady && !R.boss && !(R.sq && R.sq.ko > 0) && !R.mode && document.getElementById('panel').classList.contains('hidden')) SS.startBoss();
    }
    return { minutes: Math.round(R.t / 60), rebirths, best: S.best, stage: S.stage, gun: S.gun, team: S.team, stages: Object.values(stages) };
  }, [MIN, SCALE, WHO, TUNEX]);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(r));
  console.log(`game ${r.minutes} min · best stage ${r.best} · rebirths ${r.rebirths} · weapon ${r.gun} · team ${r.team}`);
  console.log('run stage   at(min) took  tries fails  timeLeft  KO  minHP      k');
  for (const s of r.stages) console.log(`${String(s.run).padStart(3)} ${String(s.stage).padStart(5)} ${s.t0.toFixed(1).padStart(8)} ${s.t1 ? (s.t1 - s.t0).toFixed(1).padStart(5) : '    -'} ${String(s.tries).padStart(6)} ${String(s.fails).padStart(5)}  ${(s.left.length ? s.left.map(v => Math.round(v * 100) + '%').join(',') : '-').padStart(8)} ${String(s.ko).padStart(3)} ${Math.round(s.minHp * 100).toString().padStart(5)}% ${String(s.k || '-').padStart(6)}`);
  const all = r.stages, tries = all.reduce((a, s) => a + s.tries, 0), fails = all.reduce((a, s) => a + s.fails, 0), lefts = all.flatMap(s => s.left);
  console.log(`SUMMARY boss loss rate ${Math.round(fails / Math.max(1, tries) * 100)}% · mean time left on a win ${Math.round(lefts.reduce((a, v) => a + v, 0) / Math.max(1, lefts.length) * 100)}% · KOs ${all.reduce((a, s) => a + s.ko, 0)} · stages with HP under 50%: ${all.filter(s => s.minHp < 0.5).length}/${all.length}`);
  await b.close();
})();

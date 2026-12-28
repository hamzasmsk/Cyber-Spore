// No dead button: every button on every page can be reached with a tap (scrolled into view, nothing lies over its middle, it
// does not let the tap fall through) and answers with something that can be seen: the page changes, a note, a question, another
// page, or a greyed button shakes its head. In December 2026 greyed buttons were pointer-events:none and half the menus looked
// broken. Once on the road and once, for what begins a fight, while the stage's boss is on; also with the day's tries used up.
//   node tools/tests/taps.js [page ...]
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '../../index.html'), LANES = 3;
const PAGES = eval(fs.readFileSync(path.join(__dirname, 'words.js'), 'utf8').match(/const PAGES = (\[[\s\S]*?\]);\n/)[1]).filter(q => !['one more', 'an open one', 'no strokes', 'settings'].includes(q[0])).concat([['village', "document.getElementById('villageBtn').click()"], ['tasks', 'SS.missions.open()']]);
const JOBS = [['road', PAGES], ['boss', PAGES.filter(q => ['arena', 'tower', 'rebirth', 'tree', 'mine', 'village'].includes(q[0]))], ['used', PAGES.filter(q => ['arena', 'tower', 'tasks'].includes(q[0]))]];
(async () => {
  const b = await chromium.launch(), only = process.argv.slice(2), bad = [], todo = []; let n = 0;
  for (const [st, L] of JOBS) { const list = L.filter(q => !only.length || only.includes(q[0])), k = st === 'road' ? LANES : 1; for (let i = 0; i < k; i++) { const part = list.filter((_, j) => j % k === i); if (part.length) todo.push([st, part]); } }
  const lane = async ([st, list]) => {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'tr-TR' })).newPage(); p.on('pageerror', e => bad.push('ERR ' + e.message)); p.on('dialog', d => d.dismiss()); await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && SS.survival && SS.IAP); await p.addStyleTag({ content: '*,*::before,*::after{animation-duration:.01s!important;animation-delay:0s!important;transition:none!important}' }); await p.waitForTimeout(700);   // pages stand still at once: measured where they rest, not where they slide in
    await p.evaluate(st => {
      const s = SS.save, day = SS.clock.dayStr(); Object.assign(s, { stage: 24, best: 24, team: 5, wbest: 7, gun: 7, gems: 5000, money: 3e12, rebirths: 1, rp: 9, lv: { power: 90, speed: 50, money: 50 } }); s.login.last = day; window.away = 0; const gone = () => { window.away = 1; };
      SS.IAP.price = () => '₺49,99'; SS.IAP.buy = async () => (gone(), false); SS.Ads.show = async () => (gone(), false); window.open = () => (gone(), null); navigator.share = undefined; SS.forceNy = 5; SS.forceEvent = true; SS.unlock.all(); SS.setupHeroes(); SS.ny.begin(); SS.ny.state.hello = 1; SS.ny.state.have = 9;
      if (st === 'used') { s.surv.day = s.tower.day = day; s.tower.used = 3; s.inv.ticket = 0; s.week = { key: SS.clock.dayStr(SS.clock.monday()), tries: 3, done: false }; } SS.closePanel();
    }, st); await p.waitForTimeout(500);
    for (const [name, js] of list) {
      const r = await p.evaluate(async ([src, st]) => {
        const wait = ms => new Promise(r => setTimeout(r, ms)), pn = document.getElementById('panel'), body = document.getElementById('pBody'), T = document.getElementById('toast'), OV = '.un-card,.fl-card,.ch-ov,.pk-ov,.dlg-ov,.mz-ov,.mz-card,.ks-ov,.ny-ov,.fa-ad,.rl-found', bad = [];
        const clean = () => { document.querySelectorAll(OV).forEach(x => x.remove()); if (SS.survival.running) { SS.R.sq.inv = 0; SS.R.sq.hp = 1; SS.hurtSquad(1e9); } SS.R.sq.hp = SS.R.sq.maxHp; SS.R.sq.ko = 0; SS.R.sq.inv = 99; SS.R.paused = st !== 'boss'; };
        const go = async () => { clean(); if (!pn.classList.contains('hidden')) SS.closePanel(); if (st === 'boss' && !SS.R.boss && !SS.R.reborn) { SS.save.stage = Math.max(24, SS.save.stage); SS.save.bossReady = true; SS.startBoss(); if (SS.R.boss) { SS.R.boss.hp = SS.R.boss.maxHp = 1e30; SS.R.boss.t = 1e6; } } (0, eval)(src); await wait(130); };
        const list = () => [...body.querySelectorAll('.btn')].filter(e => { const q = e.getBoundingClientRect(); return q.width > 8 && q.height > 8; }), snap = () => document.getElementById('pTitle').textContent + pn.classList.contains('hidden') + document.querySelectorAll(OV).length + !!(SS.R.boss && SS.R.boss.ex) + SS.R.mode + SS.R.reborn + SS.save.gems + body.innerHTML.replace(/<canvas[\s\S]*?<\/canvas>|style="[^"]*"/g, '').replace(/\d+ ?(sn|dk|sa|:)[^<]*/g, '');
        await go(); if (pn.classList.contains('hidden')) return { n: 0, bad: ['the page does not open'] }; const N = Math.min(list().length, 40);
        for (let i = 0; i < N; i++) {
          if (pn.classList.contains('hidden') || list().length < i + 1) await go(); const e = list()[i]; if (!e) continue; const name = `«${e.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)}» [${e.className}]`; if (e.closest('.dex-tabs') && /purple|\bon\b|yellow|green|red/.test(e.className) && !/grey|blue/.test(e.className)) continue;   // the open tab's own button
          e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (!t || t !== e && !e.contains(t)) { bad.push(`${name} cannot be tapped: ${t ? t.id || t.className || t.tagName : 'the edge'} is there`); continue; }
          let note = 0; const ob = new MutationObserver(() => { if (T.classList.contains('show')) note = 1; }); T.classList.remove('show'); await wait(0); ob.observe(T, { attributes: true, childList: true }); window.away = 0; const a = snap(); e.click(); await wait(130); ob.disconnect(); const z = snap();
          if (a === z && !note && !window.away) bad.push(`${name} does not answer`); if (a !== z) await go();
        }
        clean(); return { n: N, bad }; }, [js, st]).catch(e => ({ n: 0, bad: [e.message.split('\n')[0].slice(0, 140)] })); n += r.n; for (const x of new Set(r.bad)) bad.push(`${st}, ${name}: ${x}`); }
    await p.close(); };
  await Promise.all([...Array(LANES + 1).keys()].map(async () => { while (todo.length) await lane(todo.shift()); })); await b.close();
  console.log(bad.length ? `errors ${bad.length}\n  ` + bad.join('\n  ') : `${n} buttons tapped on ${PAGES.length} pages, errors none`); if (bad.length) process.exit(1);
})();

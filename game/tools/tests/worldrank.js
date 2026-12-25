// The game's own world ranking (features/worldrank.js, features/ranking.js) against a small Firestore (rankserver.js): a row per
// player under a nickname, the first three in the hall, the next seven on the wall, the player's own place; who was there first
// stands ahead; a name or a costume changes without the stage; an older save does not push a row down; without a network the last
// list stays and nothing is asked for over and over; "Sıralamada görün" off takes the row back; nothing is sent before stage 4,
// in a browser or without a project.
const { chromium } = require('playwright'), path = require('path'), crypto = require('crypto'), server = require('./rankserver');
const DIR = 'file://' + path.resolve(__dirname, '../../index.html'), KEY = 'swarmsquad_idle_v1', SECRET = '00112233445566778899aabbccddeeff', ID = crypto.createHash('sha256').update(SECRET).digest('hex').toUpperCase();
const SAVE = { money: 1000, gems: 50, stage: 24, sub: 2, best: 24, lv: { power: 40, speed: 20, money: 20 }, gun: 1, wbest: 1, team: 2, rate: 0, sessions: 4, lang: 'tr', unl: {}, tut: { power: true, hp: 1 } };
const ROWS = [91, 84, 77, 71, 66, 58, 52, 47, 41, 38, 36, 24, 19].map((s, i) => [s, i * 10000 + i * 100 + i + 1, i === 4 ? '<img src=x>' : i === 5 ? 'NoSuchNinja' : 'NinjaRed']);
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const phone = async (W, save = {}, o = {}) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'tr-TR' }); await c.route(/gameanalytics\.com/, r => r.abort()); if (!o.bare) await W.on(c); else await c.route(/firestore\.googleapis\.com/, r => { W.log.push('asked'); r.abort(); });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(([k, s, web]) => {
      if (!sessionStorage.k) { sessionStorage.k = 1; localStorage.setItem(k, JSON.stringify({ ...s, t: Date.now(), login: { last: new Date().toDateString() } })); }
      window.wait = ms => new Promise(r => setTimeout(r, ms)); window.until = async (f, ms = 9000) => { for (let i = 0; i < ms / 50 && !f(); i++) await wait(50); return !!f(); };
      if (!web) window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {}, registerPlugin: () => null };
      window.wall = () => ({ note: (document.querySelector('.rk-top small') || {}).textContent, steps: [1, 2, 3].map(k => { const s = document.querySelector('.rk-step.s' + k); return s ? s.querySelector('p').textContent + (s.querySelector('canvas') ? '' : ' (empty)') + (s.classList.contains('mine') ? ' ME' : '') : null; }), rows: [...document.querySelectorAll('.rk-top .rk-list li:not(.rk-gap)')].map(x => x.textContent), mine: (document.querySelector('.rk-top .rk-list li.mine') || {}).textContent, gap: !!document.querySelector('.rk-gap'), nick: (document.querySelector('.rk-nick h4') || {}).textContent, btn: (document.querySelector('.rk-nick .btn') || {}).textContent });
      window.fresh = async () => { await SS.worldRank.load().catch(() => 0); await wait(80); await until(() => !/Yükleniyor/.test((document.querySelector('.rk-wait') || {}).textContent || '')); return wall(); };   // the page shows the last list first: wait for the new one
      window.openIt = () => { SS.unlock.all(); SS.closePanel(); SS.ranking.open(); return fresh(); };
    }, [KEY, { ...SAVE, ...save }, o.web]);
    await p.goto(DIR); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && SS.ranking && SS.worldRank); await p.evaluate(() => { SS.R.timeScale = 0; setInterval(() => { for (const x of document.querySelectorAll('.un-card,.fl-card,.pk-ov,.mz-card,#koCard')) x.remove(); }, 80); }); return p;
  };
  const rank = { key: SECRET, nick: [0, 6, 7] }, jobs = [
    async () => {   // a full wall; then the stage grows, the costume and the name change
      const W = server({ rows: ROWS }), p = await phone(W, { rank }), a = await p.evaluate(() => openIt()), first = { ...W.rows.get(ID) };
      await p.waitForTimeout(200); await p.screenshot({ path: path.resolve(__dirname, 'out/worldrank.png') });
      ok(first.s === 24 && first.n === 607 && first.h === 'NinjaBlue', 'the row: ' + JSON.stringify(first)); ok(W.keys.size === 1, 'the secret is with it');
      ok(a.note === 'Sıran 13 / 14', 'the place (one with the same stage was there before): ' + a.note); ok(/^Kaze Kitsune 01Bölüm91$/.test(a.steps[0]) && /77$/.test(a.steps[2]), 'the hall: ' + a.steps); ok(a.rows.length === 8 && a.gap && a.mine === '13Kaze Tanuki 07SEN24', 'the wall: ' + JSON.stringify(a.rows));
      const pics = await p.evaluate(() => [...document.querySelectorAll('.rk-top .rk-list img')].map(i => i.getAttribute('src'))); ok(pics.length === 8 && pics.every(x => /^assets\/ui\/face_Ninja(Red|Blue)\.png$/.test(x)), 'an unknown costume: ' + pics);
      const reads = W.log.length; await p.evaluate(() => { SS.closePanel(); return openIt(); }); ok(W.log.length === reads, 'opened again at once: asked again');
      await p.evaluate(() => { SS.save.best = 40; }); const c = await p.evaluate(() => openIt()), up = { ...W.rows.get(ID) }; ok(up.s === 40 && up.t > first.t && c.note === 'Sıran 10 / 14' && !c.gap && c.rows.length === 7 && /^10Kaze/.test(c.mine), 'a better stage: ' + JSON.stringify([up, c.note, c.mine]));
      const d = await p.evaluate(async () => {
        const o = {}; document.querySelector('.rk-nick .btn').click(); await wait(100); const q = s => document.querySelector('.nk ' + s); o.start = [q('.nk-name').textContent, q('.nk-mean').textContent];
        q('.nk-reel[data-i="0"] button[data-d="-1"]').click(); q('.nk-reel[data-i="1"] button[data-d="1"]').click(); q('.nk-reel[data-i="2"] .nk-w span:last-child').click(); o.now = q('.nk-name').textContent;
        q('.btnrow .green').click(); await wait(100); o.gone = !document.querySelector('.nk'); o.wall = await fresh(); return o; });
      const re = { ...W.rows.get(ID) }; ok(d.start[0] === 'Kaze Tanuki 07' && d.start[1] === 'rüzgâr · rakun' && d.now === 'Matsu Usagi 08' && d.gone, 'the name window: ' + JSON.stringify(d.start.concat(d.now))); ok(re.n === 290708 && re.s === 40 && re.t === up.t && d.wall.nick === 'Matsu Usagi 08' && /^10Matsu Usagi 08/.test(d.wall.mine), 'the new name: ' + JSON.stringify([re, d.wall.mine]));
      await p.evaluate(async () => { document.querySelector('.rk-nick .btn').click(); await wait(80); document.querySelector('.nk .btnrow .blue').click(); await wait(1200); document.querySelector('.dlg-ov').shut(); }); ok(await p.evaluate(() => SS.worldRank.nick().join() === '29,7,8'), 'shuffled and closed: the name stays');
      await p.evaluate(() => { SS.save.skins = { owned: { NinjaBlue: true, Panda: true } }; SS.skins.equip('Panda'); }); await p.evaluate(() => openIt()); ok(W.rows.get(ID).h === 'Panda' && W.rows.get(ID).t === up.t, 'the costume: ' + W.rows.get(ID).h); return p;
    },
    async () => {   // alone, then among the first three; an older save on another phone; then started over
      const W = server({}), p = await phone(W, { rank }), a = await p.evaluate(() => openIt()); ok(a.note === 'Sıran 1 / 1' && / ME$/.test(a.steps[0]) && a.steps[1] === 'Boş yer (empty)' && !a.rows.length, 'alone: ' + JSON.stringify(a));
      const t = W.rows.get(ID).t, q = await phone(W, { rank, best: 9, stage: 9, skin: 'Panda', skins: { owned: { NinjaBlue: true, Panda: true } } }), c = await q.evaluate(() => openIt()), r = W.rows.get(ID); ok(r.s === 24 && r.h === 'Panda' && r.t === t && /24 ME$/.test(c.steps[0]) && W.rows.size === 1, 'an older save: ' + JSON.stringify([W.rows.get(ID), c.steps[0]]));
      await q.evaluate(() => { SS.R.timeScale = 1; SS.settings ? SS.settings.open() : document.getElementById('settingsBtn').click(); }); const kept = await q.evaluate(async () => { const b = [...document.querySelectorAll('#pBody .btn')].find(x => x.textContent === 'SIFIRLA'); b.click(); await wait(200); const y = document.querySelector('.dlg-ov .btnrow .btn:last-child'); if (y) y.click(); else { const c = [...document.querySelectorAll('#pBody .btn')].find(x => /SIFIRLA|EVET/i.test(x.textContent)); if (c) c.click(); } await wait(300); const o = JSON.parse(localStorage.getItem('swarmsquad_idle_v1')); return { best: o.best, key: (o.rank || {}).key, nick: (o.rank || {}).nick }; }).catch(e => ({ e: e.message }));
      ok(kept.best === 1 && kept.key === SECRET && kept.nick, 'started over: ' + JSON.stringify(kept)); await p.context().close(); return q;
    },
    async () => {   // no network at first; then there is one; then it goes again: the last list stays and the server is left alone
      const W = server({ rows: ROWS }); W.down = true; const p = await phone(W, { rank }), a = await p.evaluate(() => openIt()); ok(/^Sıralama yüklenemedi/.test(a.rows[0]) && a.nick === 'Kaze Tanuki 07', 'no network: ' + JSON.stringify(a.rows));
      W.down = false; await p.evaluate(async () => { document.querySelector('.rk-wait .btn').click(); await fresh(); }); ok((await p.evaluate(() => wall())).note === 'Sıran 13 / 14', 'tried again');
      W.down = true; await p.reload(); await p.waitForFunction(() => window.SS && SS.worldRank && SS.R.heroes.length); await p.evaluate(() => { SS.R.timeScale = 0; }); const c = await p.evaluate(async () => { const w = await openIt(); await until(() => /Çevrimdışı/.test(wall().note)); return wall(); }); ok(c.note === 'Çevrimdışı' && c.rows.length === 8, 'the last list: ' + JSON.stringify([c.note, c.rows.length])); return p;
    },
    async () => {   // the day's allowance is used up: asked once, then left alone; the page says so
      const W = server({ rows: ROWS }); W.deny = 429; const p = await phone(W, { rank }), a = await p.evaluate(() => openIt()), n = W.log.length; ok(/^Sıralama yüklenemedi/.test(a.rows[0]), '429: ' + a.rows[0]); await p.waitForTimeout(10500); ok(W.log.length === n, '429: asked again by itself, ' + (W.log.length - n)); return p;
    },
    async () => {   // not on the list any more: the row and the secret go; back again: another row
      const W = server({ rows: ROWS.slice(0, 5) }), p = await phone(W, { rank }); await p.evaluate(() => openIt()); ok(W.rows.has(ID), 'on it');
      const a = await p.evaluate(async () => { document.querySelector('.rk-nick .btn').click(); await wait(80); document.querySelector('.nk-see').click(); document.querySelector('.nk .btnrow .green').click(); await until(() => SS.save.rank.hide === 2); return fresh(); });
      ok(!W.rows.has(ID) && !W.keys.size && W.rows.size === 5 && a.nick === 'Sıralamada değilsin' && a.btn === 'KATIL' && !a.mine && a.note === '5 ninja', 'off the list: ' + JSON.stringify([W.rows.size, W.keys.size, a]));
      const c = await p.evaluate(async () => { document.querySelector('.rk-nick .btn').click(); return fresh(); }); ok(W.rows.size === 6 && !W.rows.has(ID) && W.keys.size === 1 && /^6Kaze Tanuki 07SEN24$/.test(c.mine), 'back on it: ' + JSON.stringify([W.rows.size, c.mine])); return p;
    },
    async () => {   // it goes out by itself some seconds after the start, once; before stage 4 nothing does
      const W = server({}), V = server({}), [p, q] = await Promise.all([phone(W, { rank }), phone(V, { best: 3, stage: 3 })]); for (let i = 0; i < 100 && !W.rows.size; i++) await p.waitForTimeout(250); await p.waitForTimeout(1500); ok(W.rows.size === 1 && W.log.length === 2, 'by itself: ' + W.log.map(l => l[1])); ok(!V.log.length, 'stage 3: ' + V.log.map(l => l[1])); await q.context().close(); return p;
    },
    async () => {   // without a project, and in a browser: no hall, nothing asked for
      const W = server({}), V = server({ rows: ROWS }), [p, q] = await Promise.all([phone(W, { rank }, { bare: true }), phone(V, { rank }, { web: true })]);
      for (const [x, L, n] of [[p, W, 'no project'], [q, V, 'a browser']]) { const r = await x.evaluate(async () => { SS.unlock.all(); SS.ranking.open(); await wait(1200); return [!!document.querySelector('.rk-hall'), !!document.querySelector('.rk-nick'), !!document.querySelector('.rk-stage')]; }); ok(!r[0] && !r[1] && r[2] && !L.log.length, n + ': ' + r + ' ' + L.log.length); } await q.context().close(); return p;
    },
  ];
  await Promise.all(jobs.map(async (f, i) => { try { const p = await f(); await p.context().close(); } catch (e) { fail.push('job ' + (i + 1) + ' stopped: ' + e.message.split('\n')[0]); } }));
  await b.close(); fail.push(...new Set(errs));
  console.log('worldrank: rows, places, names, no network, off the list and back · errors', fail.length ? fail.slice(0, 14) : 'none');
  process.exit(fail.length ? 1 : 0);
})();

// Gems cannot be taken for nothing: moving the phone's date pays nothing twice, repeatable gem sources stop at their
// daily amount, the public web page sells and gives nothing for real, paid purchases always arrive (once).
const { chromium, devices } = require('playwright'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..'), URL = 'file://' + path.join(ROOT, 'index.html');
const H = 36e5, D = 864e5;
(async () => {
  const b = await chromium.launch(); let bad = 0; const errs = [];
  const ok = (c, t) => { console.log((c ? '  ok  ' : '  !!  ') + t); if (!c) bad++; };
  const open = async (init, arg, url = URL, setup) => {
    const ctx = await b.newContext({ ...devices['Pixel 7'], locale: 'tr-TR' }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => { errs.push('system dialog: ' + d.message()); d.dismiss(); });
    if (setup) await setup(p); if (init) await p.addInitScript(init, arg);
    await p.goto(url); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && SS.pass && SS.clock.ok); return p;
  };
  const save = o => Object.assign({ money: 1000, gems: 0, stage: 20, sub: 1, kills: 0, bossReady: false, lv: { power: 40, speed: 20, money: 20 }, gun: 0, team: 1, rebirths: 1, rp: 5, best: 20, lang: 'tr', t: Date.now() }, o);
  const seed = o => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem('swarmsquad_idle_v1', JSON.stringify(o)); } };

  // ---------------- 1. a browser: the date moved forward and back, again and again
  async function dates() {
    const p = await open(seed, save({}));
    const r = await p.evaluate(({ H, D }) => {
      const real = Date.now.bind(Date), out = {}, at = off => { Date.now = () => real() + off; SS.now(); }, s = SS.save;
      SS.unlock.all(); s.login.last = SS.clock.dayStr(); s.mine.stored = 0; SS.mine.accrue(); SS.closePanel();
      const claim = () => { const g = s.gems, d = s.login.day; SS.daily.claim(); return s.login.day !== d || s.gems > g; };
      out.today = claim(); at(D); out.next = claim();
      let again = 0; for (let i = 0; i < 6; i++) { at(i % 2 ? D : 0); if (claim()) again++; } out.again = again;
      // the mine fills once for the hours the clock moved ahead, not each time
      at(D + 10 * H); SS.mine.accrue(); out.full = Math.floor(s.mine.stored); s.mine.stored = 0;
      for (let i = 0; i < 6; i++) { at(i % 2 ? D + 10 * H : 0); SS.mine.accrue(); } out.refill = Math.floor(s.mine.stored);
      // shop gift, weekly chest, arena run, tower tries, ad rewards
      s.week = { key: SS.clock.dayStr(SS.clock.monday()), tries: 1, done: true }; s.tower.day = SS.clock.dayStr(); s.tower.used = 3; s.surv.day = SS.clock.dayStr(); s.shop.daily = SS.now();
      at(0); out.tower = SS.tower.attempts(); out.arena = SS.survival.free(); out.back = SS.now() >= real() + D + 10 * H - 5000;
      Date.now = real; return out;
    }, { H, D });
    ok(!r.today, 'the daily reward is not paid twice on one day'); ok(r.next, 'a later day pays it'); ok(r.again === 0, 'the date back and forth pays nothing more (' + r.again + ')');
    ok(r.full >= 16, 'the mine fills for the time that passed'); ok(r.refill === 0, 'the date back and forth does not fill it again (' + r.refill + ')');
    ok(r.tower === 0 && r.arena === false, 'tower tries and the free arena run stay used'); ok(r.back, 'the game clock never runs backwards');
    await p.context().close();
  }
  // ---------------- 2. Android: the network's time wins over the phone's date
  const native = ({ off, net, up, boot, s }) => {
    const real = Date.now.bind(Date), t0 = performance.now(); window.__real = real; Date.now = () => real() + off;
    if (s && !sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem('swarmsquad_idle_v1', JSON.stringify(s)); }
    const stamp = () => ({ up: up + (performance.now() - t0), boot, wall: Date.now() });
    const Clock = { read: async () => stamp(), net: async () => { if (!net) throw new Error('offline'); return Object.assign(stamp(), { time: real() }); } };
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: { Clock }, registerPlugin: n => window.Capacitor.Plugins[n] };
  };
  const ds = t => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  async function phone() {
    const T = Date.now();
    let p = await open(native, { off: 30 * D, net: true, up: 5 * H, boot: 7, s: save({ t: T - H, tMax: T - H, login: { day: 1, week: 0, last: ds(T) } }) });
    let r = await p.evaluate(() => ({ d: Math.abs(SS.now() - window.__real()), src: SS.clock.src, due: SS.daily.ready(), clk: SS.save.clk }));
    ok(r.src === 'net' && r.d < 3000, 'a date 30 days ahead is ignored when the network time is known'); ok(!r.due, '…and pays no daily reward'); ok(r.clk && r.clk.boot === 7, '…and the moment is kept for a start without a connection');
    ok(await p.evaluate(() => !document.querySelector('.sv-code') && (SS.settings.open(), !document.querySelector('.sv-code'))), 'no save code in the phone app');
    await p.context().close();
    // the date had been ahead with an older version: stamps come back, days paid ahead count for four days at most
    p = await open(native, { off: 0, net: true, up: 5 * H, boot: 7, s: save({ t: T + 40 * D, tMax: T + 40 * D, login: { day: 1, week: 0, last: ds(T + 40 * D) }, boost: { adEnd: T + 40 * D + H } }) });
    r = await p.evaluate(() => ({ d: Math.abs(SS.now() - window.__real()), last: SS.clock.dayOf(SS.save.login.last) - SS.clock.dayNo(), boost: SS.save.boost.adEnd - SS.now() }));
    ok(r.d < 3000 && r.last === 4, 'a save from the future comes back to today (reward in ' + r.last + ' days)'); ok(r.boost < 1.2 * H, 'a boost bought in the future lasts what it should');
    await p.context().close();
    // no connection: the phone's own timer since the last known moment, whatever the date says
    p = await open(native, { off: 9 * D, net: false, up: 8 * H, boot: 7, s: save({ t: T - 3 * H, tMax: T - 3 * H, clk: { t: T - 3 * H, up: 5 * H, boot: 7 } }) });
    r = await p.evaluate(() => ({ d: Math.abs(SS.now() - window.__real()), src: SS.clock.src }));
    ok(r.src === 'boot' && r.d < 5000, 'offline, the phone\'s own timer carries the time'); await p.context().close();
    p = await open(native, { off: 60 * D, net: false, up: 60000, boot: 8, s: save({ t: T - H, tMax: T - H, clk: { t: T - H, up: 5 * H, boot: 7 } }) });
    r = await p.evaluate(() => (SS.now() - window.__real()) / 864e5); ok(r > 3 && r < 4.1, 'offline after a restart the date is believed for four days only (' + r.toFixed(1) + ')'); await p.context().close();
  }
  // ---------------- 3. daily amounts
  async function amounts() {
    const p = await open(seed, save({ money: 1e30, rate: 10 }));
    const r = await p.evaluate(async () => {
      const s = SS.save, out = {}; SS.unlock.all(); s.login.last = SS.clock.dayStr(); SS.closePanel();
      s.dex.m.GoldRacoon = 5; for (const b of SS.BIOMES) for (const k of b.pool) s.dex.m[k] = 5;
      let g = s.gems; for (let i = 0; i < 90; i++) { SS.R.phase = 'fight'; SS.spawnTreasure(); const e = SS.R.en.find(x => x.treasure && !x.dead); if (e) SS.kill(e); SS.R.en.length = 0; } out.treasure = s.gems - g;
      g = s.gems; for (let i = 0; i < 40; i++) { SS.shop.open('gems'); const rows = [...document.querySelectorAll('.fb-shop .fb-pack')].slice(-2); rows[i % 2].querySelector('.btn').click(); s.money = 1e30; } out.exchange = s.gems - g; SS.closePanel();
      let n = 0; for (let i = 0; i < 30; i++) { const l = SS.missions.state().list; if (!l.length) break; l[0].p = l[0].goal; SS.missions.open(); const c = document.querySelector('.fa-claim.green'); if (!c) break; c.click(); n++; } out.missions = n; out.done = !!document.querySelector('.fa-alldone'); out.more = !!document.querySelector('.fa-more'); SS.closePanel();
      const reb = st => { s.stage = st; const q = s.gems; SS.rebirthNow(SS.rebirthGain()); return s.gems - q; };
      s.best = 40; out.low = reb(20); out.reb = [reb(24), reb(30), reb(40), reb(40)]; s.stage = 40; SS.PANELS.rebirth('r'); out.why = (document.querySelector('.rb-why') || {}).textContent || ''; SS.closePanel();
      return out;
    });
    ok(r.treasure === 40, 'treasure monsters: 40 gems a day (' + r.treasure + ')'); ok(r.exchange === 10, 'gold for gems: 10 a day (' + r.exchange + ')');
    ok(r.missions === 8 && r.done && r.more, 'missions: 8 a day, then the board says so and offers more (' + r.missions + ')');
    ok(r.low === 0 && r.reb[0] > 0 && r.reb[1] > 0 && r.reb[2] > 0 && r.reb[3] === 0, 'rebirth gems: from 60% of the best stage, three a day ' + JSON.stringify([r.low, ...r.reb])); ok(/Bugünkü 3/.test(r.why), 'the rebirth panel says why');
    const m = await p.evaluate(async () => { SS.missions.open(); document.querySelector('.fa-more').click(); await new Promise(r => setTimeout(r, 3200)); return SS.missions.state().list.length; }); ok(m === 3, 'a rewarded ad brings three more missions');
    // the season ends: what was reached and not taken comes by itself; a date set back returns to the running path
    const q = await p.evaluate(() => {
      const s = SS.save, cur = SS.pass.theme && s.pass.season; s.pass = { season: cur - 1, xp: 450 * 12 + 10, free: { 1: 1 }, prem: {}, premium: true, login: '', bonus: 0 };
      const g = s.gems, st = s.inv.star; SS.pass.level(); const out = { season: s.pass.season === cur, got: s.gems - g, star: s.inv.star - st, old: s.passOld && Object.keys(s.passOld.prem).length };
      s.pass = Object.assign({}, s.pass, { season: cur + 1, xp: 0 }); s.passOld = { season: cur, xp: 900, free: {}, prem: {}, premium: true, bonus: 0 }; out.back = SS.pass.level(); out.prem = s.pass.premium; return out;
    });
    ok(q.season && q.got > 150 && q.star >= 2 && q.old === 12, 'season over: unclaimed rewards arrive (+' + q.got + ' gems, +' + q.star + ' stars)'); ok(q.back === 2 && q.prem, 'a season started too early gives the paid path back');
    await p.context().close();
  }
  // ---------------- 4. the public web page: a preview, not a shop with free packs
  async function web() {
    const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', mp3: 'audio/mpeg', woff2: 'font/woff2', json: 'application/json', webmanifest: 'application/json' };
    const p = await open(seed, save({}), 'https://play.example/index.html', pg => pg.route('https://play.example/**', r => { const f = path.join(ROOT, decodeURIComponent(new (require('url').URL)(r.request().url()).pathname)); return fs.existsSync(f) ? r.fulfill({ path: f, contentType: types[f.split('.').pop()] || 'application/octet-stream' }) : r.fulfill({ status: 404 }); }));
    const r = await p.evaluate(async () => {
      SS.unlock.all(); SS.save.login.last = SS.clock.dayStr(); SS.closePanel(); const out = { mode: SS.mon.mode, dev: !!SS.dev }, g = SS.save.gems;
      const buy = SS.IAP.buy('ss_gems_5'); await new Promise(r => setTimeout(r, 100)); out.ask = (document.querySelector('.dlg-ov .btn.green') || {}).textContent; document.querySelector('.dlg-ov .btn.grey').click(); out.bought = await buy; out.gems = SS.save.gems - g;
      SS.shop.open(); out.price = document.querySelectorAll('.mz-buy').length; out.restore = !!document.querySelector('.mz-restore'); SS.closePanel(); return out;
    });
    ok(r.mode === 'preview' && !r.dev, 'a public page runs as a preview without the test panel'); ok(r.ask === 'Google Play' && r.bought === false && r.gems === 0, 'a buy button leads to Google Play and gives nothing'); ok(r.price > 3 && !r.restore, 'the shop still shows what there is');
    await p.context().close();
  }
  // ---------------- 5. purchases arrive once, also when the app was closed too early; ads never touch the settings
  async function paid() {
    const p = await open(seed, save({ mon: { owned: {}, log: [{ id: 'ss_gems_1', t: 1 }] } }));
    const r = await p.evaluate(async () => {
      const s = SS.save, tx = (...ids) => ({ nonSubscriptionTransactions: ids.map((id, i) => ({ transactionIdentifier: 'x' + i, productIdentifier: id })) }), out = {};
      let g = s.gems; SS.mon.settle(tx('ss_gems_1')); out.known = s.gems - g;
      g = s.gems; SS.mon.settle(tx('ss_gems_1', 'ss_gems_1', 'ss_noads')); out.lost = s.gems - g; out.noads = !!s.mon.owned.noads;
      g = s.gems; SS.mon.settle(tx('ss_gems_1', 'ss_gems_1', 'ss_noads')); SS.mon.settle(tx()); out.twice = s.gems - g;
      out.keep = SS.mon.keep().mon.owned.noads; SS.R.mute = true; SS.musicUpdate(); SS.persist(); out.music = JSON.parse(localStorage.getItem('swarmsquad_idle_v1')).music; SS.R.mute = false; return out;
    });
    ok(r.known === 0, 'a purchase already given is not given again'); ok(r.lost >= 120 && r.noads, 'one that never arrived is handed over (+' + r.lost + ')'); ok(r.twice === 0, '…once'); ok(r.keep === true, 'bought items survive a reset'); ok(r.music !== false, 'an ad does not switch the music off in the save');
    await p.context().close();
  }
  for (const f of await Promise.allSettled([dates(), phone(), amounts(), web(), paid()])) if (f.status === 'rejected') { bad++; console.log('  !!  ' + (f.reason.stack || f.reason).split('\n').slice(0, 3).join(' | ')); }
  if (errs.length) bad++;
  console.log('errors', bad ? (errs.length ? errs : bad + ' failed') : 'none'); await b.close(); process.exit(bad ? 1 : 0);
})();

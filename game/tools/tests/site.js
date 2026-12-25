// The packages for web game sites (tools/build-web.js), each in a frame inside a long page of another address, as such a site shows it:
// no errors, nothing missing, nothing asked of any other server; the wheel and the keys do not scroll the page around the game, a
// menu still scrolls; the save is there after a reload; ad rewards come without an ad and there is no test panel. itch: the shop
// and the shared picture lead to Google Play, marked with where the visitor came from; a row in Ayarlar and one card, once, after the
// boss of stage 10 say that there is an Android app, but not to an iPhone. crazygames: no page names a store. Both speak the
// player's language from the first screen on.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), { execFileSync } = require('child_process');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'site-')), T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const serve = fn => new Promise(r => { const s = http.createServer(fn); s.listen(0, () => r(s)); }), OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); }, b = await chromium.launch();
  await Promise.all(['itch', 'crazygames'].map(async (site, n) => {
    const own = path.join(TMP, site); if (n) await new Promise(r => setTimeout(r, 50));
    execFileSync('node', [path.join(__dirname, '../build-web.js'), site, own]); const D = path.join(own, site), names = fs.readdirSync(D, { recursive: true }).filter(f => fs.statSync(path.join(D, f)).isFile());
    ok(names.length <= 1000 && names.every(f => f.length < 200), `${site}: ${names.length} files`); ok(!names.some(f => /GameAnalytics|worldrank\.config|sw\.js/.test(f)), site + ': files that belong to the app');
    const game = await serve((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'); fs.readFile(path.join(D, u), (e, x) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(x); }); }), at = `http://localhost:${game.address().port}/`;
    const host = await serve((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(`<!doctype html><body style="margin:0;height:3000px;background:#333"><div style="height:60px"></div><iframe id="g" src="${at}" style="width:907px;height:510px;border:0;display:block;margin:auto" allow="autoplay; fullscreen"></iframe>`); });
    const c = await b.newContext({ viewport: { width: 1280, height: 640 }, locale: 'en-US' }), p = await c.newPage(); p.on('pageerror', e => errs.push(`${site}: ${e.message}`));
    p.on('request', q => { if (!q.url().startsWith('data:') && !q.url().startsWith('blob:') && !/^http:\/\/(localhost|127\.0\.0\.1):/.test(q.url())) fail.push(`${site} asks ${q.url().slice(0, 90)}`); }); p.on('response', q => { if (q.status() >= 400) fail.push(`${site}: ${q.status()} ${q.url()}`); });
    await p.goto(`http://127.0.0.1:${host.address().port}/`); const f = p.frames().find(x => x.url().startsWith(at)), start = () => f.waitForFunction(() => window.SS && SS.R && SS.R.heroes.length > 0); await start();
    // the page around it stays where it is, a menu scrolls
    await p.waitForTimeout(600); await p.mouse.move(640, 260); await p.mouse.wheel(0, 400); await p.mouse.click(640, 300); const x0 = await f.evaluate(() => { SS.R.sq.inv = 99; return SS.R.sq.x; }); await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(700); await p.keyboard.up('ArrowLeft'); ok(await f.evaluate(x => SS.R.sq.x < x - 15, x0), site + ': the keys do not steer the squad after a click on the field'); await p.keyboard.press('Space'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('PageDown'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => scrollY) === 0, `${site}: the page around the game scrolled by ${await p.evaluate(() => scrollY)}`);
    await f.evaluate(() => { const d = new Date(); Object.assign(SS.save, { stage: 24, best: 24, team: 4, gems: 50 }); SS.save.login.last = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; SS.unlock.all(); SS.setupHeroes(); SS.closePanel(); window.opened = []; window.open = u => { opened.push('window.open ' + u); return null; }; addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[target=_blank]'); if (a) { e.preventDefault(); opened.push(a.href); } }, true); SS.ranking.open(); });
    await p.waitForTimeout(700); await p.mouse.move(640, 420); await p.mouse.wheel(0, 300); await p.waitForTimeout(300); ok(await f.evaluate(() => document.getElementById('pBody').scrollTop) > 60, site + ': a menu does not scroll'); ok(await p.evaluate(() => scrollY) === 0, site + ': the wheel in a menu moved the page');
    if (site === 'itch') await p.screenshot({ path: path.join(OUT, 'site-itch.png') });
    const r = await f.evaluate(async site => {
      const o = { mode: SS.mon.mode, site: SS.site.id, share: !!SS.share, row: !!document.querySelector('.sh-row'), store: SS.site.store('share'), version: SS_VERSION, tools: MONETIZE.devTools }, wait = ms => new Promise(r => setTimeout(r, ms));
      const seen = []; for (const [n, go] of Object.entries({ rank: () => SS.ranking.open(), shop: () => SS.shop.open(), gems: () => SS.shop.open('gems'), settings: () => SS.settings.open(), pass: () => SS.pass.open(), village: () => document.getElementById('villageBtn').click(), skins: () => document.getElementById('skinBtn').click() })) { SS.closePanel(); go(); await wait(250); const t = document.getElementById('panel').innerText; if (document.getElementById('panel').classList.contains('hidden')) seen.push(n + ' did not open'); if (/google|play store|app store|\.com/i.test(t)) seen.push(n + ': ' + t.match(/.{0,30}(google|play store|app store|\.com).{0,30}/i)[0]); }
      o.seen = seen; SS.closePanel(); o.ad = await SS.Ads.show('boost'); o.asked = !!document.querySelector('.mz-ov');
      if (site === 'itch') { const buy = SS.IAP.buy('ss_gems_2'); await wait(300); const g = document.querySelector('.dlg-ov .btn.green'); if (g) g.click(); await buy; }
      // the word about the phone app: after the boss of stage 10, once
      const told = async best => { SS.save.best = best; SS.HOOKS.bossWin.forEach(h => { try { h({ key: 'x', st: best, x: 0, y: 0 }); } catch (e) { /* the other listeners want a real boss */ } }); await wait(60); return SS.flow.queue.includes('phone'); };
      let ahead = 60000; const real = Date.now, cards = []; o.phone = SS.site.phone; o.told = [await told(9), await told(24)];
      const show = SS.flow.card; Date.now = () => real() + ahead; SS.flow.card = (...a) => { cards.push(a); }; SS.R.timeScale = 0; SS.R.sq.ko = 0; SS.R.en.length = 0;   // a calm field: this weak squad would be down half of the time
      for (let i = 0; i < 80 && SS.flow.queue.includes('phone'); i++) { ahead += 4000;   // the calm minute between two cards passes in seconds
        document.querySelectorAll('.un-card,.mz-ov,.mz-card,.pk-ov,.ch-ov,#koCard').forEach(x => x.remove()); const skip = document.querySelector('.ks-skip'); if (skip) skip.click(); await wait(200); }
      o.wait = SS.flow.queue.join();
      const c = cards.filter(a => a[0] === 'ic_phone'); if (c[0]) { show(...c[0]); const x = [...document.querySelectorAll('.fl-card')].pop(); x.querySelector('.btn').click(); o.card = opened.pop(); await wait(400); o.shut = !x.isConnected; } o.told.push(c.length === 1, await told(24)); Date.now = real;
      SS.closePanel(); SS.settings.open(); await wait(200); const row = [...document.querySelectorAll('#pBody .sv-now')].find(x => x.querySelector('[src*="ic_phone"]')); o.row2 = !!row; if (row) { const n = opened.length; row.querySelector('.btn').click(); o.row2 = opened.splice(n)[0]; }
      SS.save.best = 24; SS.save.gems = 77; SS.persist(); o.opened = opened; return o;
    }, site);
    ok(r.site === site && !r.tools && r.version !== '1.0.0', `${site}: ${JSON.stringify(r)}`); ok(r.ad === true && !r.asked, site + ': the reward did not come by itself');
    if (site === 'itch') ok(r.mode === 'preview' && r.share && r.row && /&referrer=utm_source%3Ditch_share$/.test(r.store) && r.opened.length === 1 && /id=com\.shurikensquad\.game&referrer=utm_source%3Ditch_shop$/.test(r.opened[0]) && r.phone && r.told.join() === 'false,true,true,false' && /^https:.*utm_source%3Ditch_card$/.test(r.card) && r.shut && /utm_source%3Ditch_settings$/.test(r.row2), 'itch: the way to Google Play: ' + JSON.stringify(r));
    else ok(r.mode === 'free' && !r.share && !r.row && !r.store && !r.opened.length && !r.seen.length && !r.phone && !r.told.includes(true) && !r.row2, 'crazygames names a store: ' + JSON.stringify(r));
    await p.reload(); const f2 = await (async () => { for (let i = 0; i < 100; i++) { const x = p.frames().find(q => q.url().startsWith(at)); if (x) return x; await p.waitForTimeout(50); } })(); await f2.waitForFunction(() => window.SS && SS.R && SS.R.heroes.length > 0); const s = await f2.evaluate(() => [SS.save.best, SS.save.gems]); ok(s[0] === 24 && s[1] >= 77, site + ': the save after a reload: ' + s);
    // the features are one file there: the dictionary has to come before it
    const cr = await b.newContext({ viewport: { width: 390, height: 700 }, locale: 'ru-RU' }), pr = await cr.newPage(); pr.on('pageerror', e => errs.push(`${site} ru: ${e.message}`)); await pr.goto(at); await pr.waitForFunction(() => window.SS && SS.R && SS.R.heroes.length > 0); await pr.waitForTimeout(400);
    const ru = await pr.evaluate(async () => { SS.unlock.all(); SS.settings.open(); await new Promise(r => setTimeout(r, 400)); return [SS.lang, document.getElementById('panel').innerText.replace(/\s+/g, ' ')]; }); ok(ru[0] === 'ru' && /[а-я]{4}/.test(ru[1]) && !/Ayarlar|Settings/.test(ru[1]), `${site} does not speak Russian: ${ru[0]} ${ru[1].slice(0, 80)}`); await cr.close();
    await c.close(); game.close(); host.close();
  }));
  await b.close(); fs.rmSync(TMP, { recursive: true, force: true });
  console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'both packages run in the frame of another page'); console.log('errors', errs.length || fail.length ? [...errs, ...fail].join(' | ') : 'none'); process.exit(errs.length || fail.length ? 1 : 0);
})();

// The squad's picture for friends (features/share.js): opened from the Sıralama page it is 1080 x 1350, drawn for this squad and its
// land, and goes to the phone's own share sheet with words and the link to Google Play; when the sheet does not open the game says
// so. In a browser: its share sheet with the file, closed by the player without a word from us; without one a download. The card
// after a new rank comes once and opens the same window; the longest names fit on their signs; back closes the window. On claude.ai,
// where a page may neither share nor download, the picture is saved through the page's host, and without it there is no button.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), http = require('http');
const G = path.resolve(__dirname, '../..'), OUT = path.join(__dirname, 'out'), T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' }; fs.mkdirSync(OUT, { recursive: true });
(async () => {   // over http: a page opened as a file may not read its own canvas
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'); fs.readFile(path.join(G, u), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(b); }); }); await new Promise(r => srv.listen(0, r));
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); }, b = await chromium.launch(), LINK = 'https://play.google.com/store/apps/details?id=com.shurikensquad.game&referrer=utm_source%3Dshare';
  const phone = async (kind, save = {}) => {   // kind: 'app' (our plugin), 'web' (a browser that can share), 'pc', 'claude' (its page, on a phone), 'bare' (the same without a way to save)
    const c = await b.newContext({ viewport: { width: kind === 'pc' ? 1366 : 390, height: kind === 'pc' ? 768 : 844 }, locale: 'tr-TR', hasTouch: kind !== 'pc', isMobile: kind !== 'pc', deviceScaleFactor: kind === 'pc' ? 1 : 2, acceptDownloads: true }), p = await c.newPage(); p.on('pageerror', e => errs.push(`${kind}: ${e.message}`));
    await p.addInitScript(k => {
      window.sent = []; const back = {}; window.goBack = () => back.f && back.f();
      if (k === 'app') window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', registerPlugin: () => null, Plugins: { App: { addListener: (n, f) => { if (n === 'backButton') back.f = f; } }, SharePicture: { send: async o => { sent.push(o); if (window.broken) throw new Error('no sheet'); } } } };
      else { Object.defineProperty(navigator, 'canShare', { value: k === 'web' ? o => !!(o.files && o.files[0].type === 'image/png') : undefined, configurable: true }); Object.defineProperty(navigator, 'share', { value: async o => { sent.push({ n: o.files.length, size: o.files[0].size, text: o.text, tap: navigator.userActivation.isActive }); if (window.broken) throw Object.assign(new Error('x'), { name: window.broken }); }, configurable: true }); }
      if (k === 'claude' || k === 'bare') window.claude = { use: async n => (n === 'downloads' && k === 'claude' ? { save: async o => { sent.push({ name: o.filename, type: o.data.type, size: o.data.size, tap: navigator.userActivation.isActive }); if (window.broken) throw { code: window.broken, message: 'x' }; return { status: 'saved' }; } } : null) };
      window.wait = ms => new Promise(r => setTimeout(r, ms));
    }, kind);
    await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.SS && SS.share && SS.R.heroes.length > 0);
    await p.evaluate(s => { const d = new Date(); Object.assign(SS.save, { stage: 24, best: 24, team: 5, sessions: 5 }, s); SS.save.login.last = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; SS.unlock.all(); SS.setupHeroes(); SS.closePanel(); SS.R.timeScale = 0; window.says = []; const say = SS.toast; SS.toast = (...a) => { says.push(String(a[0])); say(...a); }; setInterval(() => document.querySelectorAll('.un-card:not(.fl-card)').forEach(x => x.remove()), 100); }, save); return p;
  };
  const open = async p => { await p.evaluate(() => { SS.closePanel(); SS.ranking.open(); }); await p.waitForSelector('.sh-row .btn'); await p.waitForTimeout(400); await p.evaluate(() => { const r = document.querySelector('.sh-row'), b = document.getElementById('pBody'); b.scrollTop = r.offsetTop - b.clientHeight / 2; }); await p.click('.sh-row .btn'); await p.waitForSelector('.sh img'); await p.waitForTimeout(350); };
  const said = p => p.evaluate(() => says.splice(0).filter(t => /^(Paylaş|Resim|Resme)/.test(t)).join());   // what this feature said since the last question (the field has news of its own)
  await Promise.all([
    (async () => {   // the app
      const p = await phone('app'); await open(p); await p.screenshot({ path: path.join(OUT, 'share.png') });
      const w = await p.evaluate(() => { const i = document.querySelector('.sh img'), r = i.getBoundingClientRect(), x = document.querySelector('.sh').getBoundingClientRect(); return { px: r.width * devicePixelRatio / 216, in: x.left >= 0 && x.right <= innerWidth && x.top >= 0 && x.bottom <= innerHeight, nat: [i.naturalWidth, i.naturalHeight] }; });
      ok(Number.isInteger(w.px) && w.in && w.nat.join() === '1080,1350', 'the window: ' + JSON.stringify(w)); await p.click('.sh .green'); await p.waitForTimeout(200);
      const s = await p.evaluate(() => { const o = sent[0]; return { n: sent.length, text: o.text, title: o.title, head: atob(o.png.slice(0, 40)).slice(1, 4), kb: Math.round(o.png.length / 1366) }; }); ok(s.n === 1 && s.text === `Shuriken Squad'da 24. bölüme ulaştım! Sen nereye kadar gidersin?\n${LINK}` && s.title === 'PAYLAŞ' && s.head === 'PNG' && s.kb > 20 && s.kb < 400, 'what is sent: ' + JSON.stringify(s));
      await p.evaluate(() => { window.broken = 1; }); await p.click('.sh .green'); await p.waitForTimeout(200); { const t = await said(p); ok(t === 'Paylaşılamadı', 'a sheet that does not open: ' + t); }; await p.evaluate(() => goBack()); ok(!await p.evaluate(() => document.querySelector('.sh')), 'back does not close the window');
      ok(await p.evaluate(() => !document.getElementById('panel').classList.contains('hidden')), 'back closed the page under it as well');
      // what is drawn changes with the squad; every land and every length of a name has its place
      const d = await p.evaluate(async () => {
        const o = { bad: [], sums: new Set() }, sum = c => { const q = c.getContext('2d').getImageData(0, 0, 216, 230).data; let s = 0; for (let i = 0; i < q.length; i += 4) s = (s * 31 + q[i] + q[i + 1] * 3 + q[i + 2] * 7) % 2147483647; return s; };
        for (let i = 0; i < SS.BIOMES.length; i++) { SS.save.best = 1 + i * 5; const c = await SS.share.paint(); if (c.width !== 216 || c.height !== 270) o.bad.push('size'); o.sums.add(sum(c)); } o.lands = SS.BIOMES.length; o.n = o.sums.size; delete o.sums;
        const W = SS.worldRank, long = l => l.map(w => w[0]).sort((a, b) => SS.share.wide(b, 1) - SS.share.wide(a, 1))[0], name = `${long(W.A)} ${long(W.B)} 88`; o.name = [name, SS.share.wide('999', 1) + SS.share.wide(name, 1) + 24]; o.ranks = SS.ranking.TIERS.map(t => SS.share.wide(t.name, 2) + 24); o.stage = SS.share.wide('9999', 5); return o; });
      ok(!d.bad.length && d.n === d.lands, 'a picture for every land: ' + JSON.stringify(d)); ok(d.name[1] <= 208 && Math.max(...d.ranks) <= 208 && d.stage <= 208, 'names wider than the picture: ' + JSON.stringify(d));
      // a new rank: the card, once
      await p.evaluate(() => { SS.closePanel(); SS.save.best = 24; SS.R.timeScale = 1; window.cards = []; new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.classList && n.classList.contains('fl-card')) cards.push(n.textContent); }))).observe(document.getElementById('ui'), { childList: true }); }); await p.waitForTimeout(400);
      await p.evaluate(async () => { SS.save.best = 25; const q = SS.flow.request; await wait(300); SS.R.timeScale = 0; }); ok(await p.evaluate(() => SS.flow.queue.includes('share')), 'no card waits after a new rank'); await p.evaluate(() => { const f = Date.now; Date.now = () => f() + 60000; });
      await p.waitForSelector('.fl-card .btn', { timeout: 15000 }).catch(() => fail.push('the card did not come')); const t = await p.evaluate(() => cards.join('|')); ok(t === 'Yeni rütbeChuninYeni rütbeni takım resminle arkadaşlarına göster.PAYLAŞ', 'the card: ' + t);
      await p.evaluate(() => document.querySelector('.fl-card .btn').click()); await p.waitForSelector('.sh img'); ok(await p.evaluate(() => cards.length) === 1, 'more than one card'); await p.context().close();
    })(),
    (async () => {   // a phone's browser
      const p = await phone('web'); await open(p); await p.click('.sh .green'); await p.waitForTimeout(200); const s = await p.evaluate(() => sent[0]); ok(s && s.n === 1 && s.size > 20000 && s.text.endsWith(LINK) && s.tap, 'the browser: ' + JSON.stringify(s));
      await p.evaluate(() => { window.broken = 'AbortError'; }); await p.click('.sh .green'); await p.waitForTimeout(200); { const t = await said(p); ok(t === '', 'closing the sheet is no failure: ' + t); };
      await p.evaluate(() => { window.broken = 'NotAllowedError'; }); await p.click('.sh .green'); await p.waitForTimeout(200); { const t = await said(p); ok(t === 'Resme basılı tut, kaydet', 'a page that may not share: ' + t); }; await p.context().close();
    })(),
    (async () => {   // a PC
      const p = await phone('pc'); await open(p); ok(await p.evaluate(() => document.querySelector('.sh .green').textContent) === 'KAYDET', 'the button on a PC'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('.sh .green')]), f = await d.path(), h = fs.readFileSync(f); ok(d.suggestedFilename() === 'shuriken-squad.png' && h.readUInt32BE(16) === 1080 && h.readUInt32BE(20) === 1350, 'the download'); await p.context().close();
    })(),
    (async () => {   // the page on claude.ai
      const p = await phone('claude'); await open(p); ok(await p.evaluate(() => document.querySelector('.sh .green').textContent) === 'KAYDET', 'the button on claude.ai'); await p.click('.sh .green'); await p.waitForTimeout(200); const s = await p.evaluate(() => sent[0]); ok(s && s.name === 'shuriken-squad.png' && s.type === 'image/png' && s.size > 20000 && s.tap, 'saved on claude.ai: ' + JSON.stringify(s));
      await p.evaluate(() => { window.broken = 'declined'; }); await p.click('.sh .green'); await p.waitForTimeout(200); { const t = await said(p); ok(t === '', 'saying no to the save is no failure: ' + t); }
      await p.evaluate(() => { window.broken = 'unavailable'; }); await p.click('.sh .green'); await p.waitForTimeout(200); { const t = await said(p); ok(t === 'Resme basılı tut, kaydet', 'a save that does not work: ' + t); } await p.context().close();
    })(),
    (async () => {
      const p = await phone('bare'); await open(p); const n = await p.evaluate(() => [...document.querySelectorAll('.sh .btn')].map(b => b.textContent).join()), t = await said(p); ok(n === 'KAPAT' && t === 'Resme basılı tut, kaydet', `no way to save on claude.ai: ${n} / ${t}`); await p.context().close();
    })(),
  ]);
  await b.close(); srv.close(); console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'the picture is drawn, shown and sent'); console.log('errors', errs.length || fail.length ? [...errs, ...fail].join(' | ') : 'none'); process.exit(errs.length || fail.length ? 1 : 0);
})();

// Plays the playable ad (dist/playable) and takes pictures.   node tools/playable/try.js [out dir] [--idle] [--size 390x844] [--list]
// --list writes the pictures it asked for to tools/playable/pictures.txt (build with --all before that)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const D = path.resolve(__dirname, '../../dist/playable'), a = process.argv.slice(2), has = n => a.includes(n), size = has('--size') ? a[a.indexOf('--size') + 1].split('x').map(Number) : [390, 844], O = path.resolve(a[0] && !a[0].startsWith('--') ? a[0] : path.join(__dirname, '../../dist/playable-try')); fs.mkdirSync(O, { recursive: true });
const MT = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png' };
(async () => {
  const miss = [], got = new Set(), out = [], errs = [], srv = http.createServer((q, r) => { const u = q.url.split('?')[0].slice(1) || 'index.html'; fs.readFile(path.join(D, u), (e, x) => { if (e) miss.push(u); else got.add(u); r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(u)] || '' }); r.end(x); }); }).listen(0);
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'de-DE' }), p = await c.newPage(), base = `http://127.0.0.1:${srv.address().port}/`;
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/boss of/.test(m.text())) console.log(m.text()); if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); });
  await c.route(u => !u.href.startsWith(base), r => { out.push(r.request().url()); return r.fulfill({ contentType: 'text/javascript', body: 'window.ExitApi = { exit() { window.EXITS = (window.EXITS || 0) + 1; } };' }); });
  const t0 = Date.now(), s = () => ((Date.now() - t0) / 1000).toFixed(1); let n = 0; const shot = async w => { await p.screenshot({ path: path.join(O, `${String(n++).padStart(2, '0')}-${w}.png`) }); };
  await p.goto(base); await p.waitForFunction(() => document.body.classList.contains('ad-ready'), null, { timeout: 20000 }); console.log('ready', s()); await p.waitForTimeout(700); await shot('start');
  let last = '';
  for (const until = Date.now() + 50000; Date.now() < until;) {
    const q = await p.evaluate(() => { const b = SS.R.boss, h = document.querySelector('.ad-hand'), m = /translate\((-?\d+)px, ?(-?\d+)px/.exec(h.style.transform || ''); return { step: AD.step, over: AD.over, hp: b ? b.hp / b.maxHp : 0, dmg: SS.dmgPerShot(), at: h.style.display === 'block' && m ? [+m[1], +m[2]] : null }; });
    if (q.over) break;
    if (q.step !== last) { console.log(s(), q.step, (q.hp * 100).toFixed(0) + '%', q.dmg.toFixed(0)); last = q.step; await p.waitForTimeout(q.step === 'won' ? 900 : 450); await shot(q.step); if (q.at && !has('--idle')) { await p.waitForTimeout(500); const w = await p.evaluate(() => { const h = document.querySelector('.ad-hand'), m = /translate\((-?\d+)px, ?(-?\d+)px/.exec(h.style.transform); return [+m[1], +m[2]]; }); await p.touchscreen.tap(...w); await p.waitForTimeout(120); await shot('tap'); } }
    await p.waitForTimeout(60);
  }
  await p.waitForTimeout(700); await shot('end'); console.log(s(), 'end card'); await p.touchscreen.tap(size[0] / 2, size[1] * 0.84); console.log('exits', await p.evaluate(() => window.EXITS), '| missing', [...new Set(miss)].join(' ') || 'none', '| outside', [...new Set(out)].join(' '), '| errors', [...new Set(errs)].join(' || ') || 'none', '| files', got.size);
  if (has('--list')) fs.writeFileSync(path.join(__dirname, 'pictures.txt'), [...got].filter(f => f.startsWith('assets/')).sort().join('\n') + '\n');
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });

// The frames of the interface are box shadows on whole device pixels (ui/hud.css). Boxes of every kind at uneven places
// and sizes, on screens of nine densities (real device scale, not Playwright's emulation: that one rounds differently):
// from the middle of a box outward the ring and the line must each be exactly one art pixel wide, with nothing between.
// December 2026: frames cut out of a picture showed thin dark lines on a scaled PC screen.   node tools/tests/frames.js
const { chromium } = require('playwright'), path = require('path'), { PNG } = require('playwright-core/lib/utilsBundle');
const CSS = 'file:///' + path.join(__dirname, '../../ui/hud.css').replace(/\\/g, '/');
const BIG = ['btn', 'row-card', 'ucard', 'ms-board'], SMALL = ['chip', 'goal'];
(async () => {
  let bad = 0; const lines = [];
  await Promise.all([[1, 1.6], [1.25, 1.329], [1.25, 1], [1.5, 1], [1.5, 1.42], [2, 1.153], [2.625, 1], [2.75, 1], [3, 1]].map(async ([d, z]) => {
    const b = await chromium.launch({ args: ['--force-device-scale-factor=' + d, '--hide-scrollbars', '--allow-file-access-from-files'] }), c = await b.newContext({ viewport: null }), p = await c.newPage();
    const e = d * z, u = Math.max(1, Math.round(2 * e)) / e, boxes = []; let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let i = 0; i < 24; i++) boxes.push([(i % 4) * 100 + 8 + rnd(), Math.floor(i / 4) * 60 + 8 + rnd(), 60 + rnd() * 24, 36 + rnd() * 10, i % 3 ? BIG[i % BIG.length] : SMALL[i % 2]]);
    await p.goto(CSS); await p.setContent(   // a page of this folder may load the style file
      `<link rel="stylesheet" href="${CSS}">`); await p.waitForTimeout(250);
    await p.evaluate(({ boxes, z, u }) => { const r = document.documentElement.style; r.setProperty('--u', u + 'px'); r.setProperty('--ink', '#f00'); document.body.style.cssText = 'background:#00f!important;margin:0';
      const w = document.createElement('div'); w.style.cssText = `position:absolute;left:0;top:0;zoom:${z}`; document.body.appendChild(w);
      for (const [x, y, bw, h, k] of boxes) { const q = document.createElement('div'); q.className = k; q.style.cssText = `position:absolute!important;margin:0!important;left:${x}px;top:${y}px;width:${bw}px!important;height:${h}px!important;min-width:0;min-height:0;max-width:none;--f:#0f0;--h:#0ff;--r:#ff0;--l:#f0f;--lp:0;animation:none;transform:none`; w.appendChild(q); } }, { boxes, z, u });
    await p.waitForTimeout(150);
    const png = PNG.sync.read(await p.screenshot()), W = png.width, at = (x, y) => { const k = (y * W + x) * 4; return [png.data[k], png.data[k + 1], png.data[k + 2]].map(v => (v > 200 ? 1 : v < 55 ? 0 : 'x')).join(''); }, U = Math.round(u * e); let ok = 0, n = 0; const seen = {};
    for (const [x, y, w, h, k] of boxes) { const cx = Math.round((x + w / 2) * e), cy = Math.round((y + h / 2) * e); if ((x + w + 8) * e > W || (y + h + 8) * e > png.height) continue;
      const run = (dx, dy) => { let a = cx, o = cy, last = at(a, o), m = 0; const r = []; while (a >= 0 && o >= 0 && a < W && o < png.height) { const v = at(a, o); if (v !== last) { r.push(last + ':' + m); last = v; m = 0; if (v === '001') break; } m++; a += dx; o += dy; } return r.slice(1).join(' '); };
      const small = SMALL.includes(k), want = small ? { L: `100:${U}`, R: `100:${U}`, T: `011:${U} 100:${U}`, B: `100:${U}` } : { L: `110:${U} 100:${U}`, R: `110:${U} 100:${U}`, T: `011:${U} 100:${U}`, B: `101:${U} 100:${U}` };
      for (const [s2, dx, dy] of [['L', -1, 0], ['R', 1, 0], ['T', 0, -1], ['B', 0, 1]]) { n++; const v = run(dx, dy); if (v === want[s2]) ok++; else seen[`${k} ${s2} ${v}`] = (seen[`${k} ${s2} ${v}`] || 0) + 1; } }
    if (ok !== n || n < 40) bad++; lines.push(`${ok === n && n >= 40 ? 'OK  ' : 'FAIL'} density ${d} x ${z}: ${ok}/${n} edges exact ${Object.entries(seen).slice(0, 3).map(q => q.join(' x')).join(' | ')}`); await b.close();
  }));
  console.log(lines.sort().join('\n')); console.log(bad ? `errors ${bad} densities` : 'errors none'); process.exit(bad ? 1 : 0);
})();

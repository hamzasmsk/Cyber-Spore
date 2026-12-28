// The living pictures of the menus (features/sprites.js, features/wildlife.js) play on small canvases. Every costume,
// monster, boss and animal hops, throws and walks here for a while; the picture may never reach the outermost pixels of
// its canvas, for there it would be cut off: a hat in a hop, a wing tip, a blade. A boss also has to stand on its shadow
// (the winged ones hang a little over it).
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../index.html');
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });   // the pixels of a canvas may only be read when the page and its pictures count as one origin
  const p = await (await b.newContext({ viewport: { width: 1600, height: 1000 }, locale: 'tr-TR' })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && SS.sprites && SS.wild); await p.waitForTimeout(700);
  const r = await p.evaluate(async () => {
    SS.save.login.last = SS.clock.dayStr(); SS.unlock.all(); SS.closePanel(); SS.R.paused = true; SS.openPanel('x', 'blue', () => {});   // they only live under an open panel
    const B = document.createElement('div'); B.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#456;display:flex;flex-wrap:wrap;gap:2px;overflow:auto'; document.body.appendChild(B);
    const one = 1 / SS.dpr(), ids = re => [...new Set(Object.keys(SS.AF).filter(k => re.test(k)).map(k => k.slice(2, -3)))], H = ids(/^h_.*_d0$/), M = ids(/^m_.*_d0$/), L = [];
    for (const id of H) for (const [set, act] of [['dress', 'hop'], ['wall', 'cheer'], ['path', 'throw']]) L.push([`${id} ${set} ${act}`, SS.sprites.alive(id, set, one, act)]);
    for (const id of M) { L.push([`${id} hop`, SS.sprites.alive('m:' + id, 'wall', one, 'hop')]); L.push([`${id} duel`, SS.sprites.duel(H[0], 'm:' + id, one)]); }
    for (const id of SS.wild.LIST) for (const wide of [20, 34]) L.push([`${id} ${wide}`, SS.wild.alive(id, false, one, wide), 1]);
    const K = Object.keys(SS.BOSSES).map(id => [id, SS.sprites.alive('b:' + id, 'wall', one)]);
    for (const l of [...L, ...K]) B.appendChild(l[1]);
    const cut = {}, down = new Set(), t0 = performance.now(); let looks = 0;
    const px = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; return (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (d[(y * c.width + x) * 4 + 3] > 120) return true; return false; }; };
    while (performance.now() - t0 < 9000) {
      await new Promise(r => setTimeout(r, 60)); if (++looks === 40) for (const l of L) if (l[2]) SS.wild.pet(l[1]);
      for (const [n, c] of L) { const at = px(c), w = c.width, h = c.height, s = (at(0, 0, w, 1) ? ' top' : '') + (at(0, 0, 1, h - 3) ? ' left' : '') + (at(w - 1, 0, w, h - 3) ? ' right' : ''); if (s) cut[n] = s; }
      for (const [n, c] of K) if (px(c)(0, c.height - 11, c.width, c.height - 4)) down.add(n);   // its feet, in one of its steps at least (the shadow itself is fainter than what is looked for)
    }
    return { figures: L.length + K.length, looks, cut, float: K.map(k => k[0]).filter(n => !down.has(n)) };
  });
  for (const [n, s] of Object.entries(r.cut)) errs.push(`${n} is cut at the${s}`);
  for (const n of r.float) errs.push(`${n} hangs over its shadow`);
  console.log(r.figures, 'figures seen', r.looks, 'times'); await b.close();
  console.log('errors', errs.length ? errs.slice(0, 12) : 'none'); process.exit(errs.length ? 1 : 0);
})();

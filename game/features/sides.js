/* Shuriken Squad — wide windows (PC, tablet on its side): the game runs in a column, and what is left of the window on both
   sides shows the same region going on in the dark: its ground, its groves and rocks, standing still. Painted once per
   region and window size on one canvas behind the game. */
'use strict';
(() => {
  const SS = window.SS; if (!SS) return;
  let cv = null, key = '';
  function paint() {
    const g = SS.biome().ground, w = SS.world(g), gx = SS.gx ? SS.gx() : 0, k = gx > 0 && w && w.ready ? [g, innerWidth, innerHeight, Math.round(gx), SS.P, SS.snowV].join() : '';
    if (k === key) return; key = k;
    if (!k) { if (cv && gx <= 0) { cv.remove(); cv = null; } return; }
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'sides'; cv.setAttribute('aria-hidden', 'true'); document.body.insertBefore(cv, document.body.firstChild); }
    const P = SS.P, M = SS.WM, D = w.d, W = Math.ceil(innerWidth / P), H = Math.ceil(innerHeight / P), half = SS.W / P / 2, cx = (gx + SS.W / 2) / P, x = cv.getContext('2d'); cv.width = W; cv.height = H; x.imageSmoothingEnabled = false;
    let s = 12345; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, rr = (a, b) => a + rnd() * (b - a);
    // the ground beside the road, folded back and forth outward
    const from = Math.max(8, Math.round(M.cx - half)), band = from + 0;
    for (const side of [-1, 1]) for (let i = 0, far = 0; far < W; i++, far += band) for (let y = 0; y < H; y += M.h) {
      x.save(); x.translate(Math.round(cx + side * (half + far)), y); if (side < 0) x.scale(-1, 1); if (i % 2) { x.translate(band, 0); x.scale(-1, 1); }
      x.translate(band, 0); x.scale(-1, 1); x.drawImage(w.ground, side < 0 ? 0 : 0, 0, band, M.h, 0, 0, band, M.h); x.restore();
    }
    const list = [];
    for (const side of [-1, 1]) for (let far = 26; cx + side * (half + far) > -60 && cx + side * (half + far) < W + 60; far += rr(40, 58)) for (let y = rr(20, 70); y < H + 110; y += rr(42, 74)) list.push([rnd() < 0.1 ? D.rare[Math.floor(rnd() * D.rare.length)] : D.edge[Math.floor(rnd() * D.edge.length)], cx + side * (half + far + rr(-12, 12)), y, rnd() < 0.5]);
    list.sort((a, b) => a[2] - b[2]);
    for (const [n, ax, ay, flip] of list) { const f = D.frames[n]; x.save(); x.translate(Math.round(ax), Math.round(ay - f[5])); if (flip) x.scale(-1, 1); x.drawImage(w.sheet, f[0], f[1], f[2], f[3], -f[4], 0, f[2], f[3]); x.restore(); }
    // dusk: the game's own column stays the bright place in the window
    x.fillStyle = 'rgba(16,17,28,.56)'; x.fillRect(0, 0, W, H);
    for (const side of [-1, 1]) for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(16,17,28,${0.085})`; const a = cx + side * half, r = 4 + i * 4; x.fillRect(side < 0 ? a - r : a, 0, r, H); }
  }
  setInterval(paint, 700); addEventListener('resize', () => setTimeout(paint, 60)); setTimeout(paint, 0);
  SS.sides = { paint };
})();

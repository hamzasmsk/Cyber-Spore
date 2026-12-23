// Shinobi, the game's own pixel typeface: turns the drawings in tools/font/glyphs-*.txt into assets/fonts/shinobi-*.woff2
//   from game/:  node tools/build_font.js [preview.html]
// One drawn pixel = 100 font units, 10 pixels to the em: at font-size 10n device pixels every drawn pixel is exactly n
// device pixels (html --t1 ... in features/nav.js picks such sizes). Accented letters are put together from a base
// letter and a mark; Cyrillic letters that look like Latin ones share their drawing.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const DIR = path.join(__dirname, 'font'), OUT = path.join(__dirname, '..', 'assets', 'fonts');
const U = 100, EM = 1000;

const MARKS = {
  regular: { acute: '.#/#.', grave: '#./.#', circ: '.#./#.#', dia: '#.#', tilde: '.#.#/#.#.', ring: '.#./#.#/.#.', breve: '#.#/.#.', dot: '#', caron: '#.#/.#.', ced: '.#./##.' },
  bold: { acute: '..##/.##.', grave: '##../.##.', circ: '..##../##..##', dia: '##.##', tilde: '.##.##/##.##.', ring: '.##./#..#/.##.', breve: '##..##/.####.', dot: '##', caron: '##..##/..##..', ced: '..##./.##..' },
};
const COMP = {};
const put = (chars, bases, mark) => [...chars].forEach((c, i) => { COMP[c] = [[...bases][i], mark]; });
put('ÁÉÍÓÚÝáéíóúýĆŃŚŹćńśź', 'AEIOUYaeıouyCNSZcnsz', 'acute'); put('ÀÈÌÒÙàèìòù', 'AEIOUaeıou', 'grave'); put('ÂÊÎÔÛâêîôû', 'AEIOUaeıou', 'circ');
put('ÄËÏÖÜŸäëïöüÿЁё', 'AEIOUYaeıouyEe', 'dia'); put('ÃÑÕãñõ', 'ANOano', 'tilde'); put('Åå', 'Aa', 'ring'); put('ĞğЙй', 'GgИи', 'breve'); put('İ', 'I', 'dot');
put('ČŠŽĚŘčšžěř', 'CSZERcszer', 'caron'); put('ÇŞçş', 'CScs', 'ced');
const SAME = { А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X', а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', І: 'I', і: 'i', '‚': ',', '‹': '<', '›': '>', '⁄': '/', '₵': '₡', '∙': '·', '‐': '-', '‑': '-', '―': '—', '✔': '✓', '✖': '✕', 'Ş': null };
delete SAME['Ş'];

function read(file, marks) {
  const g = new Map();   // char -> { rows: [[bool]], down }
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line || /^# [^.#]/.test(line)) continue;
    const sp = line.indexOf(' ', 1), chars = line.slice(0, sp); let body = line.slice(sp + 1), down = 0;
    const m = body.match(/\|(\d+)$/); if (m) { down = +m[1]; body = body.slice(0, -m[0].length); }
    const rows = body.split('/').map(r => [...r].map(c => c === '#')), w = Math.max(...rows.map(r => r.length));
    for (const r of rows) if (!r.includes(true)) while (r.length < w) r.push(false);   // an empty row may be a single dot
    if (rows.some(r => r.length !== w)) { console.error(`${path.basename(file)}: uneven rows in ${chars}: ${body}`); process.exitCode = 1; continue; }
    g.set(chars, { rows, w, down });
  }
  // pixels as a set of "x,y" with y counted up from the baseline (row 0 sits on it)
  const px = o => { const s = []; o.rows.forEach((r, i) => r.forEach((v, x) => { if (v) s.push([x, o.rows.length - 1 - i - o.down]); })); return s; };
  const out = new Map(); for (const [c, o] of g) out.set(c, { w: o.w, px: px(o) });
  const mk = {}; for (const k in marks) { const rows = marks[k].split('/').map(r => [...r].map(c => c === '#')); mk[k] = { rows, w: rows[0].length }; }
  for (const c in COMP) {
    const [b, m] = COMP[c], o = out.get(b), a = mk[m]; if (!o) throw new Error('no base ' + b + ' for ' + c);
    const xs = o.px.map(p => p[0]), top = Math.max(...o.px.map(p => p[1])), lo = Math.min(...xs), hi = Math.max(...xs), W = hi - lo + 1;
    let dx = lo + Math.round((W - a.w) / 2), shift = 0; if (dx < 0) { shift = -dx; dx = 0; }
    const p = o.px.map(([x, y]) => [x + shift, y]);
    a.rows.forEach((r, i) => r.forEach((v, x) => { if (v) p.push([x + dx, m === 'ced' ? -1 - i : top + 1 + a.rows.length - i]); }));
    out.set(c, { w: Math.max(o.w + shift, dx + a.w), px: p });
  }
  for (const c in SAME) if (out.has(SAME[c])) out.set(c, out.get(SAME[c]));
  return out;
}

// the outline of a set of pixels: directed pixel edges (inside on the right), edges between two filled pixels cancel,
// the rest are walked into closed loops; at a corner where two pixels only touch, the walk turns right (separate loops)
function trace(px) {
  const on = new Set(px.map(p => p[0] + ',' + p[1])), has = (x, y) => on.has(x + ',' + y), from = new Map();
  const edge = (x0, y0, x1, y1) => { const k = x0 + ',' + y0; if (!from.has(k)) from.set(k, []); from.get(k).push([x1, y1]); };
  for (const [x, y] of px) {
    if (!has(x, y + 1)) edge(x, y + 1, x + 1, y + 1);
    if (!has(x + 1, y)) edge(x + 1, y + 1, x + 1, y);
    if (!has(x, y - 1)) edge(x + 1, y, x, y);
    if (!has(x - 1, y)) edge(x, y, x, y + 1);
  }
  const loops = [];
  for (const [k] of from) while (from.get(k).length) {
    const s = k.split(',').map(Number); let cur = s, dir = null; const pts = [];
    do {
      const list = from.get(cur[0] + ',' + cur[1]); let i = 0;
      if (list.length > 1 && dir) { const right = [dir[1], -dir[0]]; i = list.findIndex(n => n[0] - cur[0] === right[0] && n[1] - cur[1] === right[1]); if (i < 0) i = 0; }
      const nx = list.splice(i, 1)[0], d = [nx[0] - cur[0], nx[1] - cur[1]];
      if (!dir || d[0] !== dir[0] || d[1] !== dir[1]) pts.push(cur);
      dir = d; cur = nx;
    } while (cur[0] !== s[0] || cur[1] !== s[1]);
    if (pts.length > 1) { const a = pts[pts.length - 1], b = pts[0], c = pts[1]; if ((a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1])) pts.shift(); }
    loops.push(pts);
  }
  return loops;
}

const B = () => { const a = []; const o = { a, u8: v => (a.push(v & 255), o), u16: v => (a.push(v >> 8 & 255, v & 255), o), i16: v => o.u16(v < 0 ? v + 65536 : v), u32: v => (a.push(v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255), o), tag: s => { for (const c of s) a.push(c.charCodeAt(0)); return o; }, buf: () => Buffer.from(a) }; return o; };

function font(glyphs, weight, spaceW) {
  const list = [{ c: null, w: 5, px: [] }]; { const q = list[0]; for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) if (!x || x === 4 || !y || y === 6) q.px.push([x, y]); }
  const cmap = [], idx = new Map();
  const add = (cp, g) => { if (!idx.has(g)) { idx.set(g, list.length); list.push(g); } cmap.push([cp, idx.get(g)]); };
  const sp = { w: spaceW - 1, px: [] }, thin = { w: 1, px: [] }; add(0x20, sp); add(0xA0, sp); add(0x2009, thin); add(0x202F, thin);
  for (const [c, g] of glyphs) add(c.codePointAt(0), g);
  cmap.sort((a, b) => a[0] - b[0]);
  // glyf + loca + hmtx
  const parts = [], loca = [0]; let off = 0, maxP = 0, maxC = 0; const hm = B(); let xMin = 0, yMin = 0, xMax = 0, yMax = 0, minL = 0, minR = 0, ext = 0, advMax = 0;
  for (const g of list) {
    const adv = (g.w + 1) * U; advMax = Math.max(advMax, adv);
    if (!g.px.length) { hm.u16(adv).i16(0); loca.push(off); continue; }
    const loops = trace(g.px), xs = loops.flat().map(p => p[0] * U), ys = loops.flat().map(p => p[1] * U);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const o = B().i16(loops.length).i16(x0).i16(y0).i16(x1).i16(y1); let n = 0; for (const l of loops) { n += l.length; o.u16(n - 1); }
    o.u16(0); for (let i = 0; i < n; i++) o.u8(1);   // every point on the curve, two-byte deltas
    let px = 0; for (const l of loops) for (const p of l) { o.i16(p[0] * U - px); px = p[0] * U; }
    let py = 0; for (const l of loops) for (const p of l) { o.i16(p[1] * U - py); py = p[1] * U; }
    while (o.a.length % 4) o.u8(0);
    parts.push(o.buf()); off += o.a.length; loca.push(off); hm.u16(adv).i16(x0);
    maxP = Math.max(maxP, n); maxC = Math.max(maxC, loops.length); xMin = Math.min(xMin, x0); yMin = Math.min(yMin, y0); xMax = Math.max(xMax, x1); yMax = Math.max(yMax, y1); minR = Math.min(minR, adv - x1); ext = Math.max(ext, x1);
  }
  // cmap format 4
  const segs = []; for (const [cp, gi] of cmap) { const s = segs[segs.length - 1]; if (s && cp === s.e + 1 && gi - cp === s.d) s.e = cp; else segs.push({ s: cp, e: cp, d: gi - cp }); } segs.push({ s: 0xFFFF, e: 0xFFFF, d: 1 });
  const sc = segs.length, p2 = 2 ** Math.floor(Math.log2(sc)), cm = B().u16(0).u16(2).u16(0).u16(3).u32(20).u16(3).u16(1).u32(20);
  cm.u16(4).u16(16 + sc * 8).u16(0).u16(sc * 2).u16(p2 * 2).u16(Math.log2(p2)).u16(sc * 2 - p2 * 2);
  segs.forEach(s => cm.u16(s.e)); cm.u16(0); segs.forEach(s => cm.u16(s.s)); segs.forEach(s => cm.u16((s.d % 65536 + 65536) % 65536)); segs.forEach(() => cm.u16(0));
  const nm = 'Shinobi', st = weight === 700 ? 'Bold' : 'Regular', names = [[0, 'Copyright (c) 2026 Shuriken Squad'], [1, nm], [2, st], [3, `${nm} ${st} 1.0`], [4, `${nm} ${st}`], [5, 'Version 1.000'], [6, `${nm}-${st}`]];
  const nb = B().u16(0).u16(names.length).u16(6 + names.length * 12); let no = 0; const str = B();
  for (const [id, s] of names) { nb.u16(3).u16(1).u16(0x409).u16(id).u16(s.length * 2).u16(no); for (const c of s) str.u16(c.charCodeAt(0)); no += s.length * 2; }
  const cap = weight === 700 ? 800 : 700, xh = weight === 700 ? 600 : 500, cps = cmap.map(c => c[0]);
  const T = {
    'OS/2': B().u16(4).i16(Math.round(advMax / 2)).u16(weight).u16(5).u16(0).i16(500).i16(500).i16(0).i16(-100).i16(500).i16(500).i16(0).i16(400).i16(100).i16(300).i16(0)
      .u8(2).u8(0).u8(weight === 700 ? 8 : 5).u8(9).u8(0).u8(0).u8(0).u8(0).u8(0).u8(0).u32(0x00000207).u32(0).u32(0).u32(0).tag('SHNB').u16(weight === 700 ? 0x20 : 0x40).u16(Math.min(...cps)).u16(Math.max(...cps))
      .i16(1000).i16(-200).i16(0).u16(1200).u16(300).u32(0x97).u32(0).i16(xh).i16(cap).u16(0).u16(32).u16(1).buf(),
    cmap: cm.buf(), glyf: Buffer.concat(parts),
    head: B().u32(0x10000).u32(0x10000).u32(0).u32(0x5F0F3CF5).u16(0x000B).u16(EM).u32(0).u32(3850000000).u32(0).u32(3850000000).i16(xMin).i16(yMin).i16(xMax).i16(yMax).u16(weight === 700 ? 1 : 0).u16(8).i16(2).i16(1).i16(0).buf(),
    hhea: B().u32(0x10000).i16(1000).i16(-200).i16(0).u16(advMax).i16(minL).i16(minR).i16(ext).i16(1).i16(0).i16(0).i16(0).i16(0).i16(0).i16(0).i16(0).u16(list.length).buf(),
    hmtx: hm.buf(), loca: loca.reduce((b, v) => b.u32(v), B()).buf(),
    maxp: B().u32(0x10000).u16(list.length).u16(maxP).u16(maxC).u16(0).u16(0).u16(2).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).u16(0).buf(),
    name: Buffer.concat([nb.buf(), str.buf()]), post: B().u32(0x30000).u32(0).i16(-100).i16(100).u32(0).u32(0).u32(0).u32(0).u32(0).buf(),
  };
  return { T, glyphs: list.length, chars: cps.length };
}
const sum = b => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + ((b[i] << 24 | (b[i + 1] || 0) << 16 | (b[i + 2] || 0) << 8 | (b[i + 3] || 0)) >>> 0)) >>> 0; return s; };
function ttf(T) {
  const tags = Object.keys(T).sort(), n = tags.length, p2 = 2 ** Math.floor(Math.log2(n)), h = B().u32(0x10000).u16(n).u16(p2 * 16).u16(Math.log2(p2)).u16(n * 16 - p2 * 16);
  let off = 12 + n * 16; const body = [];
  for (const t of tags) { const b = T[t]; h.tag(t.padEnd(4)).u32(sum(b)).u32(off).u32(b.length); body.push(b, Buffer.alloc((4 - b.length % 4) % 4)); off += b.length + (4 - b.length % 4) % 4; }
  const f = Buffer.concat([h.buf(), ...body]); const adj = (0xB1B0AFBA - sum(f)) >>> 0, at = tags.reduce((a, t, i) => t === 'head' ? f.readUInt32BE(12 + i * 16 + 8) : a, 0); f.writeUInt32BE(adj, at + 8); T.head.writeUInt32BE(adj, 8); return f;
}
const KNOWN = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca'];
function woff2(T, size) {   // WOFF2 with untransformed glyf and loca (transform version 3)
  const tags = Object.keys(T).sort(), dir = B(), b128 = v => { const o = []; do { o.unshift(v & 127); v >>>= 7; } while (v); o.forEach((x, i) => dir.u8(i < o.length - 1 ? x | 128 : x)); };
  tags.sort((a, b) => (a === 'loca' ? 'glyfz' : a) < (b === 'loca' ? 'glyfz' : b) ? -1 : 1);   // loca follows glyf
  for (const t of tags) { const i = KNOWN.indexOf(t); dir.u8(i | (t === 'glyf' || t === 'loca' ? 0xC0 : 0)); b128(T[t].length); }
  const data = zlib.brotliCompressSync(Buffer.concat(tags.map(t => T[t])), { params: { [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_FONT, [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } });
  const len = 48 + dir.a.length + data.length, pad = (4 - len % 4) % 4;
  const h = B().tag('wOF2').u32(0x10000).u32(len + pad).u16(tags.length).u16(0).u32(size).u32(data.length).u16(1).u16(0).u32(0).u32(0).u32(0).u32(0).u32(0);
  return Buffer.concat([h.buf(), dir.buf(), data, Buffer.alloc(pad)]);
}
for (const [kind, weight, space] of [['regular', 400, 4], ['bold', 700, 5]]) {
  const g = read(path.join(DIR, `glyphs-${kind}.txt`), MARKS[kind]), f = font(g, weight, space), t = ttf(f.T), w = woff2(f.T, t.length);
  fs.writeFileSync(path.join(OUT, `shinobi-${kind}.woff2`), w);
  // the finished letters as pixels, for the picture tools (tools/build_feature.py): char -> [width, [[x, y above the baseline], ...]]
  fs.writeFileSync(path.join(DIR, `letters-${kind}.json`), JSON.stringify(Object.fromEntries([...g].map(([c, o]) => [c, [o.w, o.px]]))));
  console.log(`shinobi-${kind}.woff2: ${f.chars} characters, ${t.length} → ${w.length} bytes`);
}

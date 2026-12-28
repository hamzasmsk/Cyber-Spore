/* Shuriken Squad — idle ninja-squad shooter for phones (portrait). HTML5 canvas, no dependencies.
   Art, sound and music: "Ninja Adventure" pack by Pixel-boy & AAA (CC0).
   Rendering: the world is drawn into a LOW-RESOLUTION canvas (2 canvas pixels per art pixel) that the browser
   scales up by a whole number with image-rendering:pixelated. That keeps every sprite pixel-perfect and makes
   each frame ~16x cheaper to fill than drawing at full device resolution. */
'use strict';
(() => {

// ================================================================ utilities
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const pick = a => a[Math.floor(Math.random() * a.length)];
const TAU = Math.PI * 2;
const INK = '#131b1b';
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// big numbers: 1.2K, 3.4M, 5.6B, 7.8T, then aa, ab, ... az, ba ...
const SUF = ['', 'K', 'M', 'Mr', 'T'];   // Mr = milyar (a B looked like an 8 in the UI font)
function fmt(n) {
  if (!isFinite(n)) return '∞';
  if (n < 1000) return n < 10 ? String(Math.round(n * 10) / 10) : String(Math.floor(n));
  const e = Math.floor(Math.log10(n) / 3);
  let s;
  if (e < SUF.length) s = SUF[e];
  else { const k = e - SUF.length; s = String.fromCharCode(97 + Math.floor(k / 26) % 26) + String.fromCharCode(97 + k % 26); }
  const v = n / Math.pow(1000, e);
  return String(v < 10 ? parseFloat(v.toFixed(2)) : v < 100 ? parseFloat(v.toFixed(1)) : Math.floor(v)) + s;   // 2.5K, not 2.50K
}

// ================================================================ canvas & field geometry
const cv = $('c');
const mainCtx = cv.getContext('2d', { alpha: false });
let ctx = mainCtx;
let W = 390, H = 844, DPR = 1, U = 1;
let K = 4, L = 1, P = 2, BW = 0, BH = 0;
// camera distance: device px per canvas px = ZOOM * U * DPR (rounded). 0.95 shows ~30% more field than the old 1.25.
const ZOOM = 0.95;   // K device px per canvas px, L = CSS px per canvas px, P = CSS px per art px
const F = {};
// wide (landscape) screens keep a phone-shaped portrait column in the middle (Android 16 ignores the portrait lock on
// tablets and foldables, desktop browsers are wide too); GX = the column's left edge in CSS px
let GX = 0;
// a low window (the frame of a game site can be 462 high): the column gets wider, up to 0.74 of its height, or it is a slit
function colBox() { const w = window.innerWidth, h = window.innerHeight, cw = w > h * 0.8 ? Math.round(Math.min(w, h * (0.62 + 0.12 * Math.max(0, Math.min(1, (680 - h) / 180))))) : w; return { w: cw, h, x: Math.round((w - cw) / 2) }; }
// the streak counter stands under the event buttons at the right, wherever a notch pushes them
let cbY = 0, cbT = -9;
function comboY() { const n = performance.now(); if (n - cbT > 1500) { cbT = n; const r = document.querySelector('.side.right').getBoundingClientRect(); cbY = Math.max(170, (r.bottom || 0) + 40); } return cbY; }
function resize() {
  DPR = window.devicePixelRatio || 1;
  const cb = colBox(); GX = cb.x; W = cb.w; H = cb.h;
  const de = document.documentElement; de.classList.toggle('col', GX > 0); de.style.setProperty('--gx', GX + 'px'); de.style.setProperty('--colw', W + 'px');
  cv.style.left = GX + 'px';
  U = clamp(Math.min(W, H * 0.56) / 390, 0.8, 1.7);
  K = Math.max(1, Math.round(ZOOM * U * DPR)); L = K / DPR; P = 2 * L;
  BW = Math.ceil(W / L); BH = Math.ceil(H / L);
  cv.width = BW; cv.height = BH;
  cv.style.width = BW * L + 'px'; cv.style.height = BH * L + 'px';
  ctx.imageSmoothingEnabled = false;
  F.A = { x: W / 2, y: -60 }; F.B = { x: W / 2, y: H + 60 };
  const dx = F.A.x - F.B.x, dy = F.A.y - F.B.y, Ln = Math.hypot(dx, dy);
  F.dir = { x: dx / Ln, y: dy / Ln }; F.perp = { x: -F.dir.y, y: F.dir.x }; F.len = Ln;
  F.pathW = Math.min(W * 0.66, 290 * U);
  F.S = { x: lerp(F.B.x, F.A.x, 0.36), y: lerp(F.B.y, F.A.y, 0.36) }; F.S.y0 = F.S.y; sideT = 0;
  const r = $('money').parentNode.getBoundingClientRect();
  F.wallet = { x: r.left - GX + 16, y: r.top + r.height / 2 };
  chunks.clear(); rimCache.clear(); rimN = 0;
  if (atlasImg.naturalWidth) setupHeroes();
}
window.addEventListener('resize', resize);
const along = (p, a, b) => ({ x: p.x + F.dir.x * a + F.perp.x * b, y: p.y + F.dir.y * a + F.perp.y * b });
// the play boxes depend on the screen only: built once per size and shared (they were rebuilt for every enemy, every
// frame: a large share of the garbage the phone had to sweep up). Frozen: nobody may change a shared box.
const BOX = { W: -1, H: -1, U: -1, D: -1, hero: null, enemy: null, follow: null };
function boxes() {
  if (BOX.W === W && BOX.H === H && BOX.U === U && BOX.D === dockY) return BOX;
  BOX.W = W; BOX.H = H; BOX.U = U; BOX.D = dockY;
  const y0 = 140 + 92 * U, dk = dockY || H, y1 = Math.max(y0 + 60, Math.min(H - 165, dk - 23 * U));   // the leader's feet; the others stand up to 23 steps lower
  BOX.hero = Object.freeze({ x0: 34 * U, x1: W - 34 * U, y0, y1 });
  BOX.enemy = Object.freeze({ x0: 74 * U, x1: W - 74 * U, y0: 150 + 40 * U, y1: Math.max(300, Math.min(H - 190, dk - 12 * U)) });
  BOX.follow = Object.freeze({ x0: 22 * U, x1: W - 22 * U, y0: y0 - 24 * U, y1: Math.max(y1, Math.min(y1 + 30 * U, dk - 2)) });
  return BOX;
}
function heroBox() { return boxes().hero; }
function enemyBox() { return boxes().enemy; }
const hyp = (dx, dy) => Math.sqrt(dx * dx + dy * dy);   // Math.hypot is several times slower in hot loops
let sideRects = [], sideT = 0;
// What the interface leaves of the road, measured (a camera hole and a gesture bar move both edges): lid, the lower edge of
// the top bar, and dockY, the upper edge of the upgrade cards as they rest. Nobody fights behind either; the squad's home
// stays above the cards as well.
let lid = 0, dockY = 0;
const lidNow = () => {
  const z = uiZoom(), c = document.querySelector('.cards'); let y = 0; for (let e = c; e && e.id !== 'ui'; e = e.offsetParent) y += e.offsetTop;
  dockY = c && c.offsetHeight ? y * z : H; F.S.y = Math.min(F.S.y0, dockY - 36 * U); return lid = uiRect(document.querySelector('.top')).bottom * z;
};
function avoidSides(p, half) {
  for (const r of sideRects) {
    if (p.y < r.top || p.y - 60 * U > r.bottom) continue;
    if (r.left < W / 2) p.x = Math.max(p.x, r.right + half); else p.x = Math.min(p.x, r.left - half);
  }
  return p;
}
const clampBox = (p, b) => ({ x: clamp(p.x, b.x0, b.x1), y: clamp(p.y, b.y0, b.y1) });
const STAND = 240;

// ================================================================ atlas (pixel-perfect drawing)
const AF = window.ATLAS.frames, AN = window.ATLAS.anim;
const atlasImg = new Image();
const atlasReady = new Promise(r => { atlasImg.onload = r; atlasImg.onerror = r; });
atlasImg.src = 'assets/atlas.png?f=' + (Object.keys((window.ATLAS || {}).frames || {}).length + (window.ATLAS.glyphTop || 0));   // a new atlas (more frames, more rows) is never taken from a stale cache
const snap = v => Math.round(v / L) * L;
const tintCache = new Map(); let tintN = 0;
function tinted(name, color) {
  let byName = tintCache.get(color); if (!byName) { byName = new Map(); tintCache.set(color, byName); }   // colour -> name -> canvas: no key string built per draw
  let c = byName.get(name); if (c) return c; const key = name;
  // bounded: a long session meets many sprite x colour pairs; past the cap the cache starts over (a few dozen are
  // remade in the next frames) instead of holding thousands of small canvases (Android vitals counts the memory)
  if (++tintN > 1500) { tintN = 1; tintCache.clear(); byName = new Map(); tintCache.set(color, byName); }
  const f = AF[name]; c = document.createElement('canvas');
  if (!f) { c.width = c.height = 1; byName.set(key, c); return c; }
  c.width = f[2]; c.height = f[3];
  const g = c.getContext('2d'); g.drawImage(atlasImg, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, f[2], f[3]);
  byName.set(key, c); return c;
}
// draw frame `name` at (x, y) in CSS px; sc = art scale (multiples of 0.5 stay pixel-perfect)
// sprite names without a new string per sprite per frame: the same few hundred names come round every frame, and
// building them with templates was the largest share of the garbage left. nm('m_Slime_d', 2) -> 'm_Slime_d2' and
// pj('b_', key) -> 'b_' + key are made once and kept (both sets are bounded by the atlas).
const NM = new Map(), PJ = new Map();
function nm(pre, i) { let a = NM.get(pre); if (a === undefined) { a = []; NM.set(pre, a); } let s = a[i]; if (s === undefined) { s = pre + i; a[i] = s; } return s; }
function pj(a, b) { let m = PJ.get(a); if (m === undefined) { m = new Map(); PJ.set(a, m); } let s = m.get(b); if (s === undefined) { s = a + b; m.set(b, s); } return s; }
function spr(name, x, y, sc = 1, ax = 0.5, ay = 1, flip = false, rot = 0, tint = null) {
  const f = AF[name]; if (!f) return;
  const k = P * sc, w = f[2] * k, h = f[3] * k;
  const src = tint ? tinted(name, tint) : atlasImg, sx = tint ? 0 : f[0], sy = tint ? 0 : f[1];
  if (!flip && !rot) { ctx.drawImage(src, sx, sy, f[2], f[3], snap(x - w * ax), snap(y - h * ay), w, h); return; }
  ctx.save(); ctx.translate(snap(x), snap(y)); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1);
  ctx.drawImage(src, sx, sy, f[2], f[3], -w * ax, -h * ay, w, h); ctx.restore();
}
const sprT = (name, color, x, y, sc, ax, ay, flip, rot) => spr(name, x, y, sc, ax, ay, flip, rot, color);
// one-art-pixel coloured rim around a sprite (drawn underneath it): leader, evolved weapon, elites
// The four shifted silhouettes are baked once per sprite, colour and scale into one bitmap (a rim used to cost four
// draws a frame). At scale 1 the shift is one art pixel, so the bake is in art pixels (small, screen independent);
// other scales shift by whole art pixels of the screen, so those are baked in canvas pixels (c.cpx) and resize()
// empties the cache. Bounded like tinted().
const rimCache = new Map(); let rimN = 0;
function rimBake(name, col, sc) {
  let byCol = rimCache.get(col);
  const key = sc === 1 ? name : pj(name, sc); let c = byCol && byCol.get(key); if (c) return c;
  if (++rimN > 700) { rimN = 1; rimCache.clear(); byCol = null; }
  if (!byCol) { byCol = new Map(); rimCache.set(col, byCol); }
  const f = AF[name], tc = tinted(name, col), art = sc === 1;
  const m = art ? 1 : 2 * Math.max(1, Math.round(sc)), w = art ? f[2] : f[2] * 2 * sc, h = art ? f[3] : f[3] * 2 * sc;   // canvas px: P = 2 L
  c = document.createElement('canvas'); c.width = Math.ceil(w) + 2 * m; c.height = Math.ceil(h) + 2 * m; c.cpx = !art;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(tc, 0, 0, f[2], f[3], 0, m, w, h); g.drawImage(tc, 0, 0, f[2], f[3], 2 * m, m, w, h);
  g.drawImage(tc, 0, 0, f[2], f[3], m, 0, w, h); g.drawImage(tc, 0, 0, f[2], f[3], m, 2 * m, w, h);
  byCol.set(key, c); return c;
}
function outline(name, x, y, col, sc = 1, a = 1) {
  const f = AF[name]; if (!f) return;
  const k = P * Math.max(1, Math.round(sc)), w = f[2] * P * sc, h = f[3] * P * sc, c = rimBake(name, col, sc), u = c.cpx ? L : P, ga = ctx.globalAlpha;
  ctx.globalAlpha = ga * a; ctx.drawImage(c, snap(x - w * 0.5) - k, snap(y - h) - k, c.width * u, c.height * u); ctx.globalAlpha = ga;
}
const frameH = name => (AF[name] ? AF[name][3] : 16) * P;
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function prect(x, y, w, h, col) { ctx.fillStyle = col; const X = snap(x), Y = snap(y); ctx.fillRect(X, Y, snap(x + w) - X, snap(y + h) - Y); }
// bitmap numbers from the pack's 8x8 font (outlined glyphs baked in colours w, y, r, o)
function textW(s, sc) { let w = 0; for (let i = 0; i < s.length; i++) { const f = AF[nm('gw_', s.charCodeAt(i))]; w += (f ? f[2] - 1 : 3) * P * sc; } return w + P * sc; }
function btext(s, x, y, col = 'w', sc = 1) {
  let cx = x - textW(s, sc) / 2;
  const pre = pj(pj('g', col), '_');
  for (let i = 0; i < s.length; i++) { const n = nm(pre, s.charCodeAt(i)), f = AF[n]; if (f) { spr(n, cx, y, sc, 0, 0.5); cx += (f[2] - 1) * P * sc; } else cx += 3 * P * sc; }
}

// words over the field (ZAYIF NOKTA, İNFAZ): the pack's font has plain Latin letters only (İNFAZ came out as NFAZ, and
// every language read the Turkish word), so a word is set once in the game's own font, in the player's language, and
// kept as a picture: one font pixel is one picture pixel, with an ink line around it
// canvasT: a word put together with signs or drawn on the field is translated here (the page's own texts are translated as
// they appear, whole sentences at a time: features/i18n.js)
const wordPics = new Map(), canvasT = s => window.SS && window.SS.t ? window.SS.t(s) : s;
function wordPic(s) {
  let c = wordPics.get(s); if (c) return c;
  const font = '700 40px Shinobi, monospace', a = document.createElement('canvas'), g = a.getContext('2d', { willReadFrequently: true }); g.font = font;
  const w = Math.ceil(g.measureText(s).width / 4) + 4, h = 16; a.width = w * 4; a.height = h * 4; g.font = font; g.fillText(s, 8, 48);
  const d = g.getImageData(0, 0, a.width, a.height).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[((y * 4 + 2) * a.width + x * 4 + 2) * 4 + 3] > 127;
  c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let col = on(x, y) ? (y < 7 ? '#ffe58c' : y < 10 ? '#ffc53d' : '#f28a2c') : '';
    if (!col) for (let i = 0; i < 9 && !col; i++) if (on(x + i % 3 - 1, y + (i / 3 | 0) - 1)) col = INK;
    if (col) { q.fillStyle = col; q.fillRect(x, y, 1, 1); }
  }
  if (!document.fonts || document.fonts.check(font)) wordPics.set(s, c); return c;
}

// ================================================================ data
// ground = the region's pictures (assets/world/<ground>*.png, tools/build_world.py); base = its colour before they are loaded;
// amb = the motes in its air; bits = what flies off a hit; orb = its bosses' shot
const BIOMES = [
  { name: 'Bambu Vadisi', ground: 'forest', base: '#37704c', tint: '#ffcb8d', pool: ['Slime3', 'Mushroom', 'Snake2', 'Butterfly'], bosses: ['GiantSlime2', 'GiantFrog'], amb: 'q_Leaf', bits: 'q_Grass', orb: 'EnergyBall' },
  { name: 'Kiraz Bahçesi', ground: 'blossom', base: '#6f9a5a', tint: '#ffc4d8', pool: ['Cicek', 'Daru', 'Kitsu', 'Kasa', 'Koi'], bosses: ['Daruma', 'Kyubi'], amb: 'q_LeafPink', bits: 'q_LeafPink', orb: 'Petal' },
  { name: 'Kara Orman', ground: 'grass', base: '#284a47', tint: '#b8dce5', pool: ['Bamboo', 'KappaGreen', 'Racoon', 'SpiderRed', 'BlueBat'], bosses: ['GiantBamboo', 'GiantRacoon'], amb: 'q_Leaf', bits: 'q_Leaf', orb: 'PlantSpike' },
  { name: 'Mercan Kıyısı', ground: 'coast', base: '#dcb878', tint: '#ffe0b0', pool: ['Yengec', 'Yildiz', 'Balon', 'Denizana', 'Kaplumba'], bosses: ['Heike', 'Kraken'], amb: 'q_Feather', bits: 'q_Rock', orb: 'Bubble' },
  { name: 'Kızıl Kanyon', ground: 'sand', base: '#b8603a', tint: '#ffbc75', pool: ['Lizard', 'Mole', 'Reptile2', 'YellowsBat', 'Skull'], bosses: ['DemonCyclop', 'GiantRacoonGold'], amb: null, bits: 'q_Rock', orb: 'Fireball' },
  { name: 'Fener Şehri', ground: 'town', base: '#4a4662', tint: '#ffb070', pool: ['Kedi', 'Fare', 'Kagit', 'Cayd', 'Karga'], bosses: ['Nekomata', 'Hortlak'], amb: 'q_Lamp', bits: 'q_Wood', orb: 'Lamp' },
  { name: 'Buz Geçidi', ground: 'snow', base: '#c3d4e4', tint: '#79b8ce', pool: ['Slime', 'AxolotBlue', 'Octopus2', 'Eye', 'SkullBlue'], bosses: ['GiantSpirit', 'TenguBlue'], amb: 'q_Snow', bits: 'q_Snow', orb: 'IceSpike' },
  { name: 'Zehirli Bataklık', ground: 'swamp', base: '#2c4a40', tint: '#c8e890', pool: ['Zehirk', 'Sinek', 'Isirgan', 'Camur', 'Salya'], bosses: ['Orochi', 'Lotus'], amb: 'q_Spore', bits: 'q_Grass', orb: 'Spore' },
  { name: 'Kül Diyarı', ground: 'ash', base: '#3a3238', tint: '#a5608b', pool: ['Flam', 'Spirit2', 'Cyclope', 'Beast2', 'LanternRed'], bosses: ['GiantFlam', 'TenguRed'], amb: 'q_Fire', bits: 'q_RockGray', orb: 'Fireball' },
  { name: 'Bulut Tapınağı', ground: 'sky', base: '#8fb4e0', tint: '#fff0c8', pool: ['Bulutcuk', 'Gelin', 'Can', 'Turna', 'Aslan'], bosses: ['Ryu', 'Raiden'], amb: 'q_Feather', bits: 'q_Snow', orb: 'Volt' },
];
const BOSSES = {
  GiantSlime2: { name: 'Dev Balçık', col: '#74a334' }, GiantFrog: { name: 'Bataklık Kralı', col: '#74a334' },
  GiantBamboo: { name: 'Bambu Canavarı', col: '#56864c' }, GiantRacoon: { name: 'Kızıl Ayı', col: '#d14b34' },
  DemonCyclop: { name: 'Tek Göz', col: '#e0394c' }, GiantRacoonGold: { name: 'Altın Ayı', col: '#d78b4a' },
  GiantSpirit: { name: 'Buz Ruhu', col: '#79b8ce' }, TenguBlue: { name: 'Mavi Tengu', col: '#548789' },
  GiantFlam: { name: 'Alev Devi', col: '#ef914f' }, TenguRed: { name: 'Kızıl Tengu', col: '#e0394c' },
  Daruma: { name: 'Dev Daruma', col: '#e0394c' }, Kyubi: { name: 'Dokuz Kuyruk', col: '#ef914f' },
  Heike: { name: 'Yengeç Şogun', col: '#d14b34' }, Kraken: { name: 'Ahtapot Kral', col: '#a855d8' },
  Nekomata: { name: 'Gece Kedisi', col: '#7a70b4' }, Hortlak: { name: 'Fener Hortlağı', col: '#ffa640' },
  Orochi: { name: 'Üç Başlı Yılan', col: '#74a334' }, Lotus: { name: 'Zehir Lotusu', col: '#c45ac8' },
  Ryu: { name: 'Gök Ejderi', col: '#4fc09a' }, Raiden: { name: 'Fırtına Efendisi', col: '#79b8ce' },
};
// every boss mixes the shared patterns (fan, ring, slam) with two signature moves of its own
const BOSS_SIG = {
  GiantSlime2: ['summon', 'leap'], GiantFrog: ['leap', 'rain'], GiantBamboo: ['rain', 'summon'], GiantRacoon: ['charge', 'leap'],
  DemonCyclop: ['beam', 'charge'], GiantRacoonGold: ['rain', 'charge'], GiantSpirit: ['beam', 'summon'], TenguBlue: ['charge', 'rain'],
  GiantFlam: ['rain', 'beam'], TenguRed: ['charge', 'beam'],
  Daruma: ['bounce', 'summon'], Kyubi: ['foxfire', 'leap'], Heike: ['sweep', 'bubbles'], Kraken: ['tentacle', 'ink'], Nekomata: ['slash', 'foxfire'],
  Hortlak: ['lanterns', 'breath'], Orochi: ['venom', 'bite'], Lotus: ['thorns', 'spores'], Ryu: ['breathe', 'pearls'], Raiden: ['thunder', 'drums'],
};
const MOVES = {};   // the moves of the later regions' bosses live in features/bossmoves.js
const SUMMON = { Daruma: ['Daru'] };   // who comes when a boss calls (else: the region's monsters)
const LAND_COL = { Fireball: 'fire', PlantSpike: 'leaf', EnergyBall: 'ice', Petal: 'sakura', FoxFire: 'ice', Bubble: 'ice', Venom: 'leaf', Spore: 'leaf', Volt: 'gold' };   // the burst where a thrown thing lands
const RAIN_SPR = { GiantFrog: 'EnergyBall', GiantBamboo: 'PlantSpike', GiantRacoonGold: 'CanonBall', TenguBlue: 'EnergyBall', GiantFlam: 'Fireball' };
const EDEF = {
  Slime3: { spd: 0.9 }, Mushroom: {}, Snake2: { spd: 1.2, ranged: 1 }, Butterfly: { fly: 1, spd: 1.3, hp: 0.8, ranged: 1 },
  Bamboo: { ranged: 1 }, KappaGreen: { hp: 1.3 }, Racoon: { spd: 1.3, hp: 0.8 }, SpiderRed: { spd: 1.4, hp: 0.7, ranged: 1 }, BlueBat: { fly: 1, spd: 1.4, hp: 0.7 },
  Lizard: { spd: 1.2 }, Mole: { hp: 1.4, spd: 0.8 }, Reptile2: { ranged: 1 }, YellowsBat: { fly: 1, spd: 1.4, hp: 0.7, ranged: 1 }, Skull: { ranged: 1 },
  Slime: {}, AxolotBlue: { spd: 1.2 }, Octopus2: { ranged: 1 }, Eye: { fly: 1, ranged: 1, hp: 0.8 }, SkullBlue: { hp: 1.5, spd: 0.8 },
  Flam: { ranged: 1, spd: 1.2 }, Spirit2: { fly: 1, hp: 0.8, ranged: 1 }, Cyclope: { hp: 1.3 }, Beast2: { hp: 2, spd: 0.7 }, LanternRed: { ranged: 1 },
  // shot = what it throws (a stone when nothing is named)
  Cicek: { ranged: 1, shot: 'Petal' }, Daru: { hp: 1.3, spd: 0.9 }, Kitsu: { spd: 1.3, hp: 0.8, ranged: 1, shot: 'FoxFire' }, Kasa: { spd: 1.1 }, Koi: { fly: 1, spd: 1.3, hp: 0.8 },
  Yengec: { spd: 1.2 }, Yildiz: { spd: 1.4, hp: 0.7 }, Balon: { ranged: 1, shot: 'Bubble' }, Denizana: { fly: 1, hp: 0.9, ranged: 1, shot: 'Bubble' }, Kaplumba: { hp: 2, spd: 0.65 },
  Kedi: { spd: 1.4, hp: 0.75 }, Fare: { spd: 1.3, hp: 0.8 }, Kagit: { fly: 1, hp: 0.8 }, Cayd: { hp: 1.2, ranged: 1, shot: 'Fireball' }, Karga: { fly: 1, spd: 1.4, hp: 0.7, ranged: 1 },
  Zehirk: { ranged: 1, shot: 'Venom' }, Sinek: { fly: 1, spd: 1.5, hp: 0.6 }, Isirgan: { hp: 1.3, ranged: 1, shot: 'Spore' }, Camur: { hp: 1.5, spd: 0.8 }, Salya: { hp: 2, spd: 0.6 },
  Bulutcuk: { fly: 1, ranged: 1, shot: 'Volt' }, Gelin: { spd: 1.5, hp: 0.7 }, Can: { fly: 1, hp: 0.9 }, Turna: { fly: 1, spd: 1.2, hp: 0.8, ranged: 1 }, Aslan: { hp: 1.7, spd: 0.85 },
};
// thrown weapons: ori = direction the art points; trail / hit choose the effects; sc = art scale (0.5 steps)
// thrown weapons. Every tier has its own behaviour and look:
//  ori = direction the art points; sc = art scale (0.5 steps); held = weapon drawn in the ninja's hand
//  curve (curved homing throw), bounce (ricochets), pierce (passes through N), stick (misses stick in the ground),
//  push (knock-back), boomer (boomerang), freeze (slows), burn (damage over time), boom (area blast), chain (lightning)
const GUNS = [
  { name: 'Shuriken', rar: 'common', glow: 'gold',  evo: { name: 'Kasırga Yıldızı', sp: 'orbit',   desc: 'Hedefe giden shuriken kasırgası' },      mult: 1,   cost: 0,    spr: 'Shuriken',      spin: 1, sc: 1,   shots: 1, sp: 820,  curve: 0.55, bounce: 1, stick: 1,
    trail: 'ghost', hit: 'spark', snd: 'shoot', hsnd: 'hit', tags: ['Kavisli', 'Seker'] },
  { name: 'Kunai', rar: 'common', glow: 'ink',   evo: { name: 'Kunai Yağmuru',   sp: 'rain',    desc: 'Gökten kunai yağar' },         mult: 2.5, cost: 5,    spr: 'Kunai',         ori: 0,  sc: 1,   shots: 1, sp: 1150, pierce: 1, stick: 1,
    trail: 'line', hit: 'cut', snd: 'throw2', hsnd: 'hit2', tags: ['Çok hızlı', 'Deler'] },
  { name: 'Çifte Ok', rar: 'common', glow: 'leaf',  evo: { name: 'Ok Yağmuru',      sp: 'volley',  desc: 'Kavisle düşen ok bulutu' },       mult: 6,   cost: 15,   spr: 'Arrow',         ori: 0,  sc: 1,   shots: 2, spread: 0.2, sp: 1100, stick: 1, held: 'wh_Bow',
    trail: 'line', hit: 'cut', snd: 'throw2', hsnd: 'hit3', tags: ['2 ok', 'Yay'] },
  { name: 'Büyük Kunai', rar: 'rare', glow: 'magic', evo: { name: 'Gölge Hattı',     sp: 'column',  desc: 'Ekranı boydan yaran dev kunai' },   mult: 15,  cost: 40,   spr: 'BigKunai',      ori: 0,  sc: 0.5, shots: 1, sp: 1000, pierce: 3, push: 1, stick: 1,
    trail: 'line', hit: 'claw', snd: 'shoot', hsnd: 'hit2', tags: ['4 düşman deler', 'İter'] },
  { name: 'Büyü Yıldızı', rar: 'rare', glow: 'magic', evo: { name: 'Galaksi',         sp: 'galaxy',  desc: 'Üç dev yıldız bumerang' },  mult: 40,  cost: 100,  spr: 'ShurikenMagic', spin: 1, sc: 1,   shots: 1, sp: 760,  boomer: 1, held: 'wh_Wand',
    trail: 'spark', hit: 'star', snd: 'throw_magic', hsnd: 'magic', tags: ['Bumerang', 'Gidiş-dönüş keser'] },
  { name: 'Buz Mızrağı', rar: 'rare', glow: 'ice',   evo: { name: 'Buz Çiçeği',      sp: 'bloom',   desc: 'Alanı donduran buz patlaması' },   mult: 110, cost: 250,  spr: 'IceSpike',      ori: 0,  sc: 1,   shots: 1, sp: 1000, pierce: 1, freeze: 1, held: 'wh_Book',
    trail: 'snow', hit: 'ice', snd: 'throw_magic', hsnd: 'hit_ice', tags: ['Deler', 'Yavaşlatır'] },
  { name: 'Ateş Topu', rar: 'epic', glow: 'fire',  evo: { name: 'Meteor',          sp: 'meteor',  desc: 'Hedef işaretli gök taşları' },     mult: 300, cost: 600,  spr: 'Fireball',      ori: -Math.PI / 4, sc: 1, shots: 1, sp: 760, wobble: 1, boom: 1, burn: 1, held: 'wh_Wand',
    trail: 'fire', hit: 'fire', snd: 'throw_fire', hsnd: 'hit_fire', tags: ['Patlar', 'Yakar'] },
  { name: 'Ruh Küresi', rar: 'epic', glow: 'ice',   evo: { name: 'Gök Gürültüsü',   sp: 'thunder', desc: 'Gökten inen zincir şimşekler' },    mult: 900, cost: 1500, spr: 'BigEnergyBall', ori: -Math.PI / 2, sc: 1, shots: 1, sp: 700, boom: 1, chain: 3, held: 'wh_Book',
    trail: 'aura', hit: 'thunder', snd: 'throw_magic', hsnd: 'magic', tags: ['Zincir şimşek x3', 'Patlar'] },
  // Neo Ninja: the late-game line (energy weapons, original art from tools/build_neo.py)
  { name: 'Plazma Shuriken', rar: 'epic', neo: 1, glow: 'neon', evo: { name: 'Plazma Kasırgası', sp: 'orbit', desc: 'Etrafında dönen plazma yıldızları' }, mult: 2500, cost: 2000, spr: 'Plasma', spin: 1, sc: 1, shots: 2, spread: 0.3, sp: 900, curve: 0.4, bounce: 2,
    trail: 'neon', hit: 'plasma', snd: 'throw_magic', hsnd: 'magic', tags: ['2 yıldız', 'İki kez seker'] },
  { name: 'Lazer Kunai', rar: 'epic', neo: 1, glow: 'laser', evo: { name: 'Lazer Yağmuru', sp: 'rain', desc: 'Gökten lazer kunai yağar' }, mult: 7000, cost: 2800, spr: 'Laser', ori: 0, sc: 1, shots: 1, sp: 1700, pierce: 4,
    trail: 'line', hit: 'laser', snd: 'throw2', hsnd: 'hit2', tags: ['Işık hızında', '5 düşman deler'] },
  { name: 'Enerji Katana', rar: 'legend', neo: 1, glow: 'neon', evo: { name: 'Kılıç Hattı', sp: 'column', desc: 'Ekranı boydan yaran enerji kesiği' }, mult: 20000, cost: 3800, spr: 'Katana', ori: 0, sc: 1, shots: 1, sp: 950, pierce: 6, push: 1, held: 'wh_Katana',
    trail: 'neon', hit: 'wave', snd: 'shoot', hsnd: 'hit2', tags: ['Enerji dalgası', '7 düşman deler', 'İter'] },
  { name: 'Ray Yay', rar: 'legend', neo: 1, glow: 'neon', evo: { name: 'Ray Yağmuru', sp: 'volley', desc: 'Gökten düşen enerji okları' }, mult: 56000, cost: 5000, spr: 'Rail', ori: 0, sc: 1, shots: 2, spread: 0.16, sp: 1500, chain: 2, held: 'wh_NeoBow',
    trail: 'line', hit: 'plasma', snd: 'throw2', hsnd: 'hit3', tags: ['2 ok', 'Zincir şimşek x2'] },
  { name: 'Drone Kunai', rar: 'legend', neo: 1, glow: 'laser', evo: { name: 'Sürü Protokolü', sp: 'galaxy', desc: 'Üç dev drone hedef avlar' }, mult: 160000, cost: 6500, spr: 'Drone', spin: 1, sc: 1, shots: 2, spread: 0.5, sp: 650, curve: 0.9, boom: 1,
    trail: 'neon', hit: 'drone', snd: 'throw_magic', hsnd: 'magic', tags: ['2 drone', 'Hedef avlar', 'Patlar'] },
  // Efsane serisi: the endgame line after Neo (art: tools/projectiles.py, icons: tools/weapon_icons.py)
  { name: 'Zincir Orak', rar: 'mythic', leg: 1, glow: 'blood', evo: { name: 'Orak Kasırgası', sp: 'orbit', desc: 'Etrafında dönen zincirli orak kasırgası' }, mult: 450000, cost: 8500, spr: 'Kusari', spin: 1, sc: 1, shots: 1, sp: 840, boomer: 1, push: 1,
    trail: 'line', hit: 'cut', snd: 'throw2', hsnd: 'hit2', tags: ['Bumerang', 'Gidiş-dönüş keser', 'İter'] },
  { name: 'Kızıl Ejder', rar: 'mythic', leg: 1, glow: 'dragon', evo: { name: 'Ejder Yağmuru', sp: 'meteor', desc: 'Gökten dalan ateş ejderleri' }, mult: 1.25e6, cost: 11000, spr: 'Dragon', ori: 0, sc: 1, shots: 1, sp: 800, wobble: 1, pierce: 2, boom: 1, burn: 1,
    trail: 'fire', hit: 'fire', snd: 'throw_fire', hsnd: 'hit_fire', tags: ['Ejder alevi', '3 düşman deler', 'Patlar', 'Yakar'] },
  { name: 'Raijin Mızrağı', rar: 'mythic', leg: 1, glow: 'lotus', evo: { name: 'Raijin\'in Öfkesi', sp: 'thunder', desc: 'Gökten inen zincir şimşekler' }, mult: 3.5e6, cost: 14000, spr: 'Raijin', ori: 0, sc: 1, shots: 1, sp: 1600, pierce: 3, chain: 4,
    trail: 'line', hit: 'thunder', snd: 'throw2', hsnd: 'magic', tags: ['Işık hızında', '4 düşman deler', 'Zincir şimşek x4'] },
  { name: 'Ay Çakramı', rar: 'mythic', leg: 1, glow: 'moon', evo: { name: 'Ay Tutulması', sp: 'galaxy', desc: 'Üç dev çakram hedef avlar' }, mult: 10e6, cost: 18000, spr: 'Chakram', spin: 1, sc: 1, shots: 2, spread: 0.35, sp: 880, curve: 0.5, bounce: 3,
    trail: 'spark', hit: 'star', snd: 'throw_magic', hsnd: 'hit3', tags: ['2 çakram', 'Üç kez seker', 'Kavisli'] },
  { name: 'Boşluk Küresi', rar: 'mythic', leg: 1, glow: 'void', evo: { name: 'Kara Delik', sp: 'vortex', desc: 'Düşmanları içine çeken kara delik' }, mult: 28e6, cost: 23000, spr: 'Void', spin: 1, sc: 1, shots: 1, sp: 640, boom: 1, chain: 3, freeze: 2,
    trail: 'aura', hit: 'plasma', snd: 'throw_magic', hsnd: 'magic', tags: ['Kara delik', 'Patlar', 'Zincir x3', 'Yavaşlatır'] },
  // Mağazaya özel: bought in the store (excl = product id). Their damage follows the best weapon the player has
  // unlocked on the line above (x rel), so they stay the strongest pick at every stage; stars and awakening
  // price off that weapon too. Kept at the end of the list so saved weapon indexes never move.
  { name: 'Altın Ejder Shuriken', rar: 'excl', excl: 'ss_w_ryujin', rel: 1.5, glow: 'gold', evo: { name: 'Altın Kasırga', sp: 'orbit', desc: 'Etrafında dönen altın ejder yıldızları' }, get mult() { return exclStat(this, 'mult'); }, get cost() { return exclStat(this, 'cost'); },
    spr: 'Ryujin', spin: 1, sc: 1, shots: 2, spread: 0.3, sp: 900, curve: 0.5, bounce: 2, burn: 1, trail: 'ghost', hit: 'spark', snd: 'shoot', hsnd: 'hit', tags: ['2 yıldız', 'İki kez seker', 'Yakar'] },
  { name: 'Kiraz Fırtınası', rar: 'excl', excl: 'ss_w_sakura', rel: 1.8, glow: 'sakura', evo: { name: 'Kiraz Hattı', sp: 'column', desc: 'Ekranı boydan yaran kiraz kesiği' }, get mult() { return exclStat(this, 'mult'); }, get cost() { return exclStat(this, 'cost'); },
    spr: 'Sakura', ori: 0, sc: 1, shots: 2, spread: 0.22, sp: 980, pierce: 4, push: 1, trail: 'neon', hit: 'wave', snd: 'shoot', hsnd: 'hit2', tags: ['2 kesik', '5 düşman deler', 'İter'] },
  { name: 'Ruh Tırpanı', rar: 'excl', excl: 'ss_w_scythe', rel: 2.2, glow: 'jade', evo: { name: 'Ruh Girdabı', sp: 'vortex', desc: 'Ruhları içine çeken yeşil girdap' }, get mult() { return exclStat(this, 'mult'); }, get cost() { return exclStat(this, 'cost'); },
    spr: 'Scythe', spin: 1, sc: 1, shots: 2, spread: 0.4, sp: 820, boomer: 1, chain: 3, burn: 1, trail: 'aura', hit: 'thunder', snd: 'throw_magic', hsnd: 'magic', tags: ['2 tırpan', 'Bumerang', 'Zincir x3', 'Yakar'] },
];
// the line weapons (bought in order with gems) come first; store weapons after them
const LINE_N = GUNS.findIndex(g => g.excl) < 0 ? GUNS.length : GUNS.findIndex(g => g.excl);
function exclStat(g, key) {
  let b; try { b = GUNS[Math.max(0, Math.min(save.wbest || 0, LINE_N - 1))]; } catch (e) { b = GUNS[0]; }
  return key === 'mult' ? Math.max(6, b.mult) * g.rel : Math.max(40, b.cost);
}
const RAR_TXT = { common: 'SIRADAN', rare: 'NADİR', epic: 'DESTANSI', legend: 'EFSANEVİ', mythic: 'MİTİK', excl: 'ÖZEL' };
const TRAIL_COL = { gold: '#ffe18d', magic: '#d3a2c0', fire: '#ff9554', ice: '#8feff1', leaf: '#adbc3a', ink: '#8d977f', neon: '#3fd0e8', laser: '#ff4fb0', dragon: '#ff7a2e', lotus: '#6fb6ff', sakura: '#f9a3c8', moon: '#b9b4e6', jade: '#3fe09a', void: '#9a6cff', blood: '#ff4d5e' };
const ORI = { EnergyBall: -Math.PI / 2, PlantSpike: 0, Fireball: -Math.PI / 4, IceSpike: 0 };
const TEAM = [
  { id: 'NinjaBlue',   name: 'Kaptan',  st: 0,  cost: 0,    perk: 'Mangayı yönetir' },
  { id: 'NinjaRed',    name: 'Kızıl',   st: 3,  cost: 800,  perk: 'Takıma +%10 atış hızı' },
  { id: 'NinjaYellow', name: 'Altın',   st: 6,  cost: 5e6,  perk: 'Takıma +%20 altın' },
  { id: 'NinjaBomb',   name: 'Bombacı', st: 12, cost: 5e11, perk: 'Atışlar %20 şansla patlar (alan hasarı)' },
  { id: 'NinjaMasked', name: 'Maske',   st: 20, cost: 5e17, perk: '+%6 kritik şansı' },
  // drawn for this game (tools/tailor.py); what they do is in features/squad.js
  { id: 'NinjaAyaz',   name: 'Ayaz',    st: 28, cost: 0,    perk: 'Atışlar %15 şansla dondurur' },
  { id: 'NinjaPoyraz', name: 'Poyraz',  st: 38, cost: 0,    perk: 'Kasırgası sürüyü geri iter' },
  { id: 'NinjaSifa',   name: 'Şifa',    st: 50, cost: 0,    perk: 'Dövüşte takımı iyileştirir' },
];
const SLOTS = [[0, 0], [-0.75, -0.25], [0.75, -0.25], [-0.38, 0.7], [0.38, 0.7]];
// more, weaker enemies (x0.55 HP, x0.6 gold each, 14 kills per step) keep the time and gold per step about the
// same as the old 8-kill waves but make every wave a crowd to mow down
const SUBS = 5, KILLS_PER_SUB = 22, BOSS_TIME = 30, EHP = 0.4 * 20 / 22, EGOLD = 0.45 * 20 / 22;
// the crowd grows through every stage: step 1 x1, step 5 x2.2 (more enemies in a wave, more kills to the next step,
// each one frailer: a step takes up to ~35% longer and pays ~15% more, so a stage builds to a heaving horde before
// the boss)
// The growth eases in over the first stages (a new player's first fights stay small and readable): none at
// stages 1-2, full from stage 8. Measured with tools/difficulty-audit.js against the version before the hordes.
const crowdRamp = () => clamp((save.stage - 2) / 6, 0, 1);
const crowd = (sub = save.sub) => 1 + 0.3 * (clamp(sub, 1, SUBS) - 1) * crowdRamp();
const CROWD_HP = sub => Math.pow(crowd(sub), -0.85), CROWD_GOLD = sub => Math.pow(crowd(sub), -0.9);
// most enemies alive at once (slow phones fewer, R.fx): the rest of a wave waits off screen and pours in as the
// front falls, so a 100-strong horde never costs more than this
const ALIVE_MAX = [95, 72, 50];

// ================================================================ save
const SAVE_KEY = 'swarmsquad_idle_v1';
const DEF = { money: 0, gems: 0, stage: 1, sub: 1, kills: 0, bossReady: false, lv: { power: 0, speed: 0, money: 0 }, gun: 0, team: 1, rebirths: 0, rp: 0, auto: true, sound: true, music: true, t: 0, rate: 0, best: 1 };
// auto boss is always on now (the OTO toggle was removed)
// Save robustness: the save is written every 5 s (real time), on leaving the app and after key moments, and a
// second copy (…_bak) is refreshed every 30 s from a save that just parsed back cleanly. Loading tries the main
// copy, then the backup; a copy that does not parse is kept under …_corrupt instead of being thrown away. If the
// device refuses a write (storage full / blocked) the player is told once.
const SAVE_BAK = SAVE_KEY + '_bak';
const okSave = o => o && typeof o === 'object' && typeof o.stage === 'number' && o.stage >= 1 && o.lv && typeof o.lv === 'object';
const loadInfo = { from: 'new', recovered: false };
const save = (() => {
  let s = null, raw = null;
  for (const k of [SAVE_KEY, SAVE_BAK]) {
    try { raw = localStorage.getItem(k); const o = raw ? JSON.parse(raw) : null; if (okSave(o)) { s = o; loadInfo.from = k === SAVE_KEY ? 'main' : 'backup'; break; } } catch (e) { /* try the next copy */ }
    if (k === SAVE_KEY && raw) { loadInfo.recovered = true; try { localStorage.setItem(SAVE_KEY + '_corrupt', raw); } catch (e) { /* ignore */ } }
  }
  if (loadInfo.from === 'main') loadInfo.recovered = false;
  const d = JSON.parse(JSON.stringify(DEF)); if (s) { Object.assign(d, s); d.lv = Object.assign({ power: 0, speed: 0, money: 0 }, s.lv || {}); } return d; })();
// ================================================================ time
// Daily rewards, the mine, boosts and offline earnings hang on the clock, and a phone's date can be set by hand: moving
// it forward and back used to pay the daily reward, the mine and the weekly chest over and over. now() is the game's
// own clock and the only one rewards may use:
//  - with the network time known (Android: ClockPlugin.java) it runs from there on a timer no setting can move; the same
//    timer carries it through a restart without a connection (until the phone itself restarts);
//  - without it, the phone's clock, but it never runs backwards: it goes on from the latest time the game has seen, and
//    it is believed for TRUST days after the last moment the time was certain (a phone kept offline on purpose).
// Rewards compare day NUMBERS (later than the last day paid), never "a different date". Days end at local midnight.
const clock = (() => {
  const DAY = 864e5, TRUST = 4, SLACK = 3e5, perf = () => performance.now(), wait = ms => new Promise(r => setTimeout(r, ms));
  const cap = window.Capacitor, android = !!(cap && cap.isNativePlatform && cap.isNativePlatform() && cap.getPlatform() === 'android');
  const PL = android && ((cap.Plugins && cap.Plugins.Clock) || (cap.registerPlugin && cap.registerPlugin('Clock'))) || null;
  // save.clk { t, up, boot }: a moment whose true time was known, and the phone's own timer at that moment
  const phone = () => PL && save.clk ? Math.min(Date.now(), save.clk.t + TRUST * DAY) : Date.now();
  let base = Math.max(phone(), save.tMax || 0), p0 = perf(), src = 'phone', ok = false;
  function now() {
    const p = perf(); let t = base + (p - p0);
    if (src === 'phone') { const w = phone(); if (w > t) { base = t = w; p0 = p; } }
    return Math.round(t);
  }
  // the true time is known: whatever was stamped later than it (the date was ahead while playing) comes back to it
  function set(t, from) {
    const ahead = now() - t;
    base = t; p0 = perf(); src = from;
    if (ahead > SLACK) heal(ahead, t);
  }
  const back = (o, k, by, t) => { if (o && o[k] > t) o[k] = Math.max(t, o[k] - by); };
  function heal(by, t) {
    save.tMax = t; if (save.t > t) save.t = t;
    const m = save.mon || {};
    for (const k of ['adEnd', 'adCd', 'rateEnd', 'treasureEnd']) back(save.boost, k, by, t);
    for (const k in m.offers || {}) back(m.offers[k], 'until', by, t);
    back(m.monthly, 'end', by, t);
    // what was collected ahead of time is waited for now: the mine up to half a day, the daily gifts a day
    if (save.mine && save.mine.t > t) save.mine.t = Math.min(save.mine.t, t + DAY / 2);
    if (save.shop && save.shop.daily > t) save.shop.daily = t;
    if (save.giftAt > t) save.giftAt = t;
    // days paid ahead count as paid, for TRUST days at most (a phone that once showed a wrong year is not locked out)
    const max = dayNo(t) + TRUST, day = (o, k) => { if (o && typeof o[k] === 'string' && dayOf(o[k]) > max) o[k] = dayStr(max); };
    const P = save.pass || {};
    [[save.login, 'last'], [save.surv, 'day'], [save.tower, 'day'], [save.missions, 'day'], [save.week, 'key'], [save.caps, 'day'], [save.ev, 'key'], [save.ev, 'seen'], [save.ny, 'day'], [save.ny, 'env'],
      [P, 'login'], [P.tasks, 'day'], [P.week, 'key'], [P.cap, 'day'], [m.ads, 'day'], [m.inter, 'day'], [m.monthly, 'last']].forEach(x => day(x[0], x[1]));
  }
  const offs = t => new Date(t).getTimezoneOffset() * 6e4;
  const dayNo = (t = now()) => Math.floor((t - offs(t)) / DAY);
  const dayStr = (n = dayNo()) => { const d = new Date(n * DAY); return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`; };
  const dayOf = s => { const m = /^(\d+)-(\d+)-(\d+)/.exec(s || ''); return m ? Math.floor(Date.UTC(+m[1], m[2] - 1, +m[3]) / DAY) : -1; };
  const midnight = () => { const t = now(); return (dayNo(t) + 1) * DAY + offs(t) - t; };   // ms to the next local midnight
  const monday = (n = dayNo()) => n - (n + 3) % 7;   // the day number of this week's Monday (day 0 was a Thursday)

  const carry = r => {
    const k = save.clk; if (!k || !r || !(r.boot >= 0) || k.boot !== r.boot || r.up < k.up) return false;
    set(k.t + (r.up - k.up), src === 'net' ? 'net' : 'boot'); return true;
  };
  const net = () => PL.net().then(r => { if (!r || !(r.time > 17e11)) return false; save.clk = { t: r.time, up: r.up, boot: r.boot }; set(r.time, 'net'); return true; }).catch(() => false);
  // a browser: the server is asked only when the phone's clock is behind what the game has already seen (it was ahead
  // before, or it is behind now: only the server can tell)
  const web = () => save.tMax > Date.now() + SLACK && /^http/.test(location.protocol) ? fetch('version.js', { method: 'HEAD', cache: 'no-store' })
    .then(r => { const t = Date.parse(r.headers.get('date') || ''); if (t > 17e11) set(t, 'net'); }).catch(() => {}) : null;
  // resolved once the time is as certain as it will get at the start (at once in a browser). Until then nothing is due
  // (newDay is false), so a wrong phone date cannot start a new day or season in the first moments
  const ready = Promise.race([wait(2500), PL ? PL.read().then(r => carry(r) || Promise.race([net(), wait(2000)])).catch(() => {}) : Promise.resolve(web())]).then(() => { ok = true; });
  if (PL) {
    let next = 0; ready.then(() => { if (src !== 'net') net(); });
    setInterval(() => { if (document.hidden || perf() < next) return; next = perf() + (src === 'net' ? 36e5 : 6e4); net(); }, 15000);
  }
  // back from the background: the page's timer stands still while the phone sleeps, the phone's own does not
  const resume = () => PL ? Promise.race([wait(2500), PL.read().then(r => carry(r) || net()).catch(() => {})]) : Promise.resolve();
  return { now, dayNo, dayStr, dayOf, midnight, monday, ready, resume, set, get ok() { return ok; }, get src() { return src; } };
})();
const now = clock.now;
// a daily stamp is due again only when a LATER day has begun
const newDay = last => clock.ok && clock.dayNo() > clock.dayOf(last);
// the last moment this save was played, as it was when the game opened (the welcome-back counts from it, whatever is
// saved before that panel comes up)
let lastSeen = Math.max(save.t || 0, save.tMax || 0);
const seenAt = lastSeen;

// ---------------- daily gem amounts
// Whatever can be repeated as often as one likes pays gems only up to a daily amount (the screens say how much is
// left). Without this the treasure monsters, the gold exchange, the missions and quick rebirths were gem taps that never ran dry.
const CAPS = { treasure: 40, exchange: 10, mission: 8, rebirth: 3 };
const caps = {
  today() { if (!save.caps || typeof save.caps !== 'object' || newDay(save.caps.day)) save.caps = { day: clock.dayStr() }; return save.caps; },
  max: k => CAPS[k] + (caps.today()['+' + k] || 0),
  used: k => caps.today()[k] || 0,
  left: k => Math.max(0, caps.max(k) - caps.used(k)),
  take(k, n = 1) { const g = Math.min(n, caps.left(k)); if (g > 0) caps.today()[k] = caps.used(k) + g; return g; },   // what still fits today
  more(k, n) { const c = caps.today(); c['+' + k] = (c['+' + k] || 0) + n; },   // room added for today (a rewarded ad)
};

const saveState = { at: 0, fails: 0, told: false, bakAt: 0 };
function persist() {
  if (R.noSave) return;
  save.t = now(); save.tMax = Math.max(save.tMax || 0, save.t);   // tMax: the latest time the game has seen
  let json;
  try { json = JSON.stringify(save); } catch (e) { return; }
  try {
    localStorage.setItem(SAVE_KEY, json);
    saveState.at = save.t; saveState.fails = 0;
    if (save.t - saveState.bakAt > 30000 && okSave(JSON.parse(localStorage.getItem(SAVE_KEY)))) { localStorage.setItem(SAVE_BAK, json); saveState.bakAt = save.t; }
  } catch (e) {
    saveState.fails++;
    if (!saveState.told && saveState.fails >= 2) { saveState.told = true; setTimeout(() => toast('Kayıt alınamadı: cihaz depolaması dolu olabilir'), 0); }
  }
}

// ================================================================ economy
const rebirthMul = () => 1 + save.rp * 0.3;
// Balance (checked with an economy simulation): enemy HP grows x1.30 per stage step but gold only x1.28, power
// costs grow faster than power, and the gold card is linear — so progress is quick at first, then slows into
// walls that weapons (gems) and rebirth break through. Rebirth pays off around stage 25-30.
const SPEED_CAP = 10;
const VIS_RATE = 4.5;   // most throws per second a ninja visibly makes (see the fire loop in update)
const stat = { power: l => 6 * Math.pow(1.18, l), speed: l => Math.min(SPEED_CAP, 1.2 + 0.06 * l), money: l => 1 + 0.15 * l };
const COST = { power: l => 8 * Math.pow(1.25, l), speed: l => 12 * Math.pow(1.28, l), money: l => 15 * Math.pow(1.2, l) };
// buy amount (x1 / x10 / MAKS, the chip above the cards): how many levels one tap buys and what they cost together
const capLv = k => k === 'speed' ? Math.ceil((SPEED_CAP - 1.2) / 0.06) : Infinity;
function buyPlan(k) {
  const lv = save.lv[k], room = Math.max(0, capLv(k) - lv), mode = save.buyX || 1;
  let n = 0, sum = 0;
  if (mode === 'max') { while (n < Math.min(room, 500)) { const c = COST[k](lv + n); if (sum + c > save.money) break; sum += c; n++; } if (!n) return { n: 1, cost: COST[k](lv) }; return { n, cost: sum }; }
  n = Math.max(1, Math.min(mode, room || 1)); for (let i = 0; i < n; i++) sum += COST[k](lv + i);
  return { n, cost: sum };
}
function buyMany(k) {
  const p = buyPlan(k); if (save.money < p.cost) { sfx('no'); return false; }
  for (let i = 0; i < p.n; i++) if (!buy(k, i > 0)) break;
  return true;
}
// multiplicative mods (dmg, rate, money, ehp = enemy HP, boss = damage to bosses, hp = squad HP, taken = damage the squad takes, rgems = rebirth gems)
// and additive ones (crit chance, critDmg, bossTime seconds, treasure chance, offH offline hours), fed by features (Ruh Ağacı, perks ...)
const MODS = { dmg: [], rate: [], money: [], ehp: [], boss: [], hp: [], ult: [], taken: [], rgems: [], crit: [], critDmg: [], bossTime: [], treasure: [], offH: [], shots: [], pierce: [], bounce: [] };
const modMul = k => MODS[k].reduce((m, f) => m * (f() || 1), 1);
const modAdd = k => MODS[k].reduce((m, f) => m + (f() || 0), 0);
// weapon stars (1-5, bought with gems): +30% damage per star, +1 projectile at 3 stars, evolution at 5 stars
if (!Array.isArray(save.wstar)) save.wstar = [];
if (typeof save.wbest !== 'number') save.wbest = save.gun;
// store weapons owned (by sprite id, set by the purchase); a weapon that is not owned is never left equipped
if (!save.wown || typeof save.wown !== 'object') save.wown = {};
save.wbest = clamp(save.wbest, 0, LINE_N - 1);
const gunOwned = i => !!GUNS[i] && (GUNS[i].excl ? !!save.wown[GUNS[i].spr] : i <= save.wbest);
if (!gunOwned(save.gun)) save.gun = save.wbest;
const star = i => clamp(save.wstar[i] || 1, 1, 5);
const evolved = (i = save.gun) => star(i) >= 5;
const starCost = (i, s) => Math.max(2, Math.round(Math.max(GUNS[i].cost, 5) * 0.35 * s));
// projectiles per throw. A weapon throws 1, the twin weapons 2 - never more by themselves. Up to three extra blades
// come only from long goals: this weapon's Uyanış (after Evrim, for a large gem price), the Soul Tree's Gölge Klonu
// capstone and the legendary Çifte Bıçak card (both push into MODS.shots). Extra blades hit at 60%; never above 5.
const SHOT_CAP = 5, EXTRA_HIT = 0.6;
if (!Array.isArray(save.wawake)) save.wawake = [];
const awakened = (i = save.gun) => !!save.wawake[i] && evolved(i);
const awakeCost = i => Math.max(2000, GUNS[i].cost * 4);
const shotsOf = g => g.shots;
const shotCount = (g = GUNS[save.gun]) => Math.min(SHOT_CAP, g.shots + (awakened(GUNS.indexOf(g)) ? 1 : 0) + modAdd('shots'));
const dmgPerShot = () => stat.power(save.lv.power) * GUNS[save.gun].mult * (1 + 0.3 * (star(save.gun) - 1)) * (evolved() ? 1.5 : 1) * rebirthMul() * modMul('dmg');
const fireRate = () => stat.speed(save.lv.speed) * modMul('rate') * (R.ultT > 0 ? 3 : 1);
const moneyMul = () => stat.money(save.lv.money) * rebirthMul() * modMul('money');
const stageIdx = () => (save.stage - 1) * SUBS + (save.sub - 1);
// ---------------- balance knobs (TUNE)
// Every number the balance hangs on, in one place. features/analytics.js can override them from GameAnalytics
// Remote Configs (key "tune_<name>", e.g. tune_earlyHp = 2.2) so the game can be re-balanced without a new release;
// the last values received are kept in save.tune and used from the next start on. store/DENGE.md lists them.
// early ramp: the first 8 stages get much tougher stage by stage (x2.4 each) while gold grows less (x1.7 each), so
// gold upgrades alone stall around stage 6 and the next weapon is what carries you on (tools/economy-sim.js ex/rex)
const TUNE_DEF = {
  hpGrowth: 1.3,      // enemy health per step (5 steps a stage)
  goldGrowth: 1.28,   // gold per step
  earlyHp: 2.2,       // extra enemy health per stage during the early ramp
  earlyGold: 1.605,   // extra gold per stage during the early ramp
  earlyCap: 8,        // stages the early ramp lasts
  bossMul: 22,        // boss health = this many enemies of the last step
  bossTime: 30,       // seconds to beat a boss
  waveBase: 16,       // enemies in a normal wave (step 1; later steps x crowd()); stage 1 starts at 10 and grows to this
  waveGrow: 0.9,      // extra enemies per stage
  waveMax: 22,        // cap on the extra enemies
  hordeChance: 0.25,  // share of waves that are hordes
  lungeDmg: 0.1,      // a lunging enemy's hit, share of the squad's base health
  regen: 0.025,       // squad health regained per second once out of combat for 4 s (share of max health)
  eliteMax: 0.2,      // elite chance grows with the stage up to this
  guardMul: 1.5,      // the region guardian (5th boss of each region): health multiplier
  guardTime: 5,       // ... and extra seconds
  ddaOn: 1,           // adaptive difficulty at the frontier (1 on, 0 off)
  ddaMin: 0.9,        // lowest adaptive factor (eases a struggling player at most this much: walls stay walls)
  ddaMax: 60,         // highest adaptive factor (how far a steamroll is reined in; a bought weapon can be x2)
  ddaGain: 1.3,       // how fast it follows (log-factor per unit of time-left error)
  ddaWave: 0.8,       // share of the factor the wave enemies get (exponent: 1 = all of it, 0.5 = square root)
  ddaStep: 0,         // also measure every step of a stage, not only the boss (1 on, 0 off; off: with the bigger hordes it
                      // chased the boss result into a wall - best stage 31 instead of 42 in tools/difficulty-audit.js)
  ddaFast: 2.5,       // a step this many times faster than its target time counts as a steamroll (and this many times slower as a wall)
  ddaJump: 0.6,       // how much of a sudden gear jump (new / bought weapon, stars, awakening) the enemies take on at once
  ddaGold: 0.35,      // tougher enemies pay more: gold x factor^this
  offEff: 0.5,        // offline earnings, share of the active gold rate
  teamShare: 0.6,     // damage of each extra ninja, share of the captain's (they back the captain up)
  teamCost: 1000,     // price of a ninja = this many kills' gold at the stage it opens at
};
const TUNE_RANGE = { hpGrowth: [1.2, 1.4], goldGrowth: [1.2, 1.4], earlyHp: [1, 4], earlyGold: [1, 3], earlyCap: [0, 15], bossMul: [8, 60], bossTime: [15, 60],
  waveBase: [4, 30], waveGrow: [0, 3], waveMax: [0, 40], hordeChance: [0, 0.6], lungeDmg: [0, 0.3], offEff: [0.1, 1], teamShare: [0.3, 1], teamCost: [100, 20000],
  regen: [0.005, 0.08], eliteMax: [0.05, 0.4], guardMul: [1, 3], guardTime: [0, 15], ddaOn: [0, 1], ddaMin: [0.5, 1], ddaMax: [1, 200], ddaGain: [0, 3],
  ddaWave: [0.5, 1], ddaStep: [0, 1], ddaFast: [1.1, 4], ddaJump: [0, 1], ddaGold: [0, 1] };
const TUNE = { ...TUNE_DEF };
function setTune(o) {   // only known keys, only numbers inside a safe range; returns the keys that changed
  const ch = [];
  for (const k in o || {}) {
    const v = +o[k], r = TUNE_RANGE[k];
    if (!r || !isFinite(v)) continue;
    const c = clamp(v, r[0], r[1]); if (c !== TUNE[k]) { TUNE[k] = c; ch.push(k); }
  }
  return ch;
}
setTune(save.tune);
const earlyHp = st => Math.pow(TUNE.earlyHp, Math.min(Math.max(0, st - 1), TUNE.earlyCap));
const earlyGold = st => Math.pow(TUNE.earlyGold, Math.min(Math.max(0, st - 1), TUNE.earlyCap));
const enemyHp = () => 10 * Math.pow(TUNE.hpGrowth, stageIdx()) * earlyHp(save.stage) * modMul('ehp') * Math.pow(ddaK(), TUNE.ddaWave);
const reward = () => 10 * Math.pow(TUNE.goldGrowth, stageIdx()) * earlyGold(save.stage);
// per-boss health: every boss at the same health falls in 21-25 s except Dev Balçık, whose minions spawn in front of
// it and soak the squad's shots (35 s) - measured with every boss at equal health, 1 Dec 2026
const BOSS_HPK = { GiantSlime2: 0.7 };
// ---------------- difficulty at the frontier: the base curve above decides where the walls are; on top of it, at the
// frontier (the best stage reached and the one before, outside special modes) an invisible factor k keeps fights
// tense for this player. After every boss there, k moves toward the boss time-left aimed at for that stage's place in
// its region: the first stages of a region looser, the fifth (the region guardian) the tightest. A steamroll raises k
// quickly, a tight win lowers it, a lost fight cuts it by a quarter (so a wall never turns into a grind and the base
// walls stay where they were). k scales the boss's health, the wave's health (square root) and enemy hits (a third
// of the way, at most +60%). Stages below the frontier (replayed after a rebirth) are never touched; the first 3 stages of a new
// player neither (a rebirth starts it again from at least 1). Bounds and gain are remote-tunable (TUNE.dda*); measured with tools/difficulty-audit.js.
if (!save.dda || typeof save.dda !== 'object' || !(save.dda.k > 0)) save.dda = { k: 1, n: 0 };
const regionPos = (st = save.stage) => ((st - 1) % REGION) + 1;
const guardian = (st = save.stage) => regionPos(st) === REGION;
const frontier = () => !R.mode && save.stage >= (save.best || 1) - 1 && !(!save.rebirths && save.stage <= 2);
const ddaK = () => TUNE.ddaOn && frontier() ? save.dda.k : 1;
// ---- the stages follow the player's power (on top of the boss result above)
// 1) every step of a stage is timed (fighting time only). A step cleared much faster than its target (target / ddaFast)
//    raises k, one far slower lowers it; in between nothing moves, so upgrades still make the squad visibly faster.
// 2) a sudden jump in gear - a new or bought weapon, stars, evolution, awakening - is answered at once: k takes on
//    ddaJump of the jump (a x2.2 store weapon makes the frontier x1.6 tougher, the squad still x1.4 faster), so no
//    single purchase turns the game into a walk; less of it while the player is struggling at a wall.
// 3) tougher enemies pay more gold (k^ddaGold), so the adaptation never feels like a penalty.
// Only at the frontier: stages replayed after a rebirth stay a quick run.
// target seconds of fighting per step: a good player's pace at the frontier (~10 s a step before the hordes, measured
// with tools/difficulty-audit.js), longer as the crowd grows
const STEP_T = sub => 10 * Math.pow(crowd(sub), 0.7);
const gearPower = () => { const g = GUNS[save.gun]; return g.mult * (1 + 0.3 * (star(save.gun) - 1)) * (evolved() ? 1.5 : 1) * (g.shots + (awakened() ? EXTRA_HIT : 0)); };
if (!(save.dda.ref > 0)) save.dda.ref = 0;
function ddaStepDone(sec, sub) {
  if (!TUNE.ddaOn || !frontier() || sec < 0.5) return;
  const d = save.dda, tgt = STEP_T(sub), fast = tgt / TUNE.ddaFast, slow = tgt * TUNE.ddaFast;
  d.lastPace = tgt / sec;   // kept even with step timing off: ddaGearCheck reads it
  if (!TUNE.ddaStep) return;
  // a steamroll raises k at most x1.35 a step and x1.6 a stage; after a lost boss the steps never push k back above
  // the level the loss left (only a won boss lifts that cap), so steps and boss can't chase each other into a wall
  let dl = 0;
  if (sec < fast) dl = Math.min(0.3, Math.log(fast / sec) * 0.8, Math.max(0, 0.47 - (d.up || 0)));
  else if (sec > slow) dl = -Math.min(0.3, Math.log(sec / slow) * 0.6);
  if (dl > 0 && d.cap > 0) dl = Math.min(dl, Math.max(0, Math.log(d.cap / d.k)));
  if (dl > 0) d.up = (d.up || 0) + dl;
  if (dl) d.k = clamp(d.k * Math.exp(dl), TUNE.ddaMin, TUNE.ddaMax);
}
// only a new high counts: switching to a weaker weapon and back never ratchets the factor up
function ddaGearCheck() {
  const d = save.dda, gp = gearPower();
  if (!(gp > 0)) return;
  if (!d.ref || !TUNE.ddaOn || !frontier()) { d.ref = Math.max(d.ref || 0, gp); return; }
  if (gp <= d.ref * 1.01) return;
  // a store weapon is answered in full, the next weapon of the line (earned with gold, already in the base curve) a
  // third as much; a player stuck at a wall keeps more of an upgrade
  const a = TUNE.ddaJump * (GUNS[save.gun].excl ? 1 : 0.35) * ((d.lastPace || 1) < 0.8 ? 0.5 : 1);
  d.k = clamp(d.k * Math.pow(gp / d.ref, a), TUNE.ddaMin, TUNE.ddaMax); d.ref = gp;
}
const goldK = () => Math.pow(ddaK(), TUNE.ddaGold);
const DDA_TARGET = [0.5, 0.44, 0.38, 0.32, 0.22];   // boss time left aimed at, by place in the region
function ddaAfterBoss(won, left) {
  if (!TUNE.ddaOn || !frontier()) return;
  const d = save.dda; let lk = Math.log(d.k);
  // a lost fight cuts harder while the factor is high, so an adaptive bump never stands in for a real wall
  lk += won ? clamp(TUNE.ddaGain * (left - DDA_TARGET[regionPos() - 1]), -0.35, 0.35) : d.k > 1.5 ? -0.6 : -0.29;
  d.k = clamp(Math.exp(lk), TUNE.ddaMin, TUNE.ddaMax); d.n++; d.up = 0; d.cap = won ? 0 : d.k;
}
const bossHp = () => 10 * Math.pow(TUNE.hpGrowth, (save.stage - 1) * SUBS + SUBS - 1) * earlyHp(save.stage) * TUNE.bossMul * modMul('ehp') * (BOSS_HPK[bossKey()] || 1) * ddaK() * (guardian() && !R.mode ? TUNE.guardMul : 1);
const bossTime = () => TUNE.bossTime + modAdd('bossTime') + (guardian() && !R.mode ? TUNE.guardTime : 0);
// replaying beaten stages after a rebirth while far too strong for them: half the kills per step, so the run gets
// back to its frontier (where the fights are) sooner; the momentum ends at the first boss that is a real fight
const killsNeed = () => Math.round((!frontier() && (R.lastLeft || 0) >= 0.85 ? KILLS_PER_SUB / 2 : KILLS_PER_SUB) * crowd());
// squad: ninja i opens at stage TEAM[i].st and costs the gold of TUNE.teamCost kills at that stage (so it is always a
// few minutes of saving, never a free x2); extra ninjas hit for TUNE.teamShare of the captain
const teamOpen = i => (save.best || 1) >= (TEAM[i] ? TEAM[i].st : 1e9);
const teamCost = i => { const st = Math.max(1, TEAM[i].st || 1); return i ? Math.round(10 * Math.pow(TUNE.goldGrowth, SUBS * (st - 1)) * earlyGold(st) * TUNE.teamCost) : 0; };
const teamPower = () => 1 + TUNE.teamShare * (Math.max(1, save.team) - 1);
// regions: each lasts REGION stages (Bambu Vadisi 1-5, Kara Orman 6-10 ... then round again), its two bosses
// take turns; a new region is a moment of its own (title card, new song) instead of a new look every stage
const REGION = 5;
let tourBio = -1;   // the owner's test panel shows another region without touching the save
const bioIdx = (st = save.stage) => tourBio >= 0 && st === save.stage ? tourBio : Math.floor((Math.max(1, st) - 1) / REGION) % BIOMES.length;
const tour = i => { if (i === undefined) return bioIdx(); tourBio = i; R.oldBio = null; R.en.length = 0; R.eb.length = 0; uiKey = ''; if (!R.boss) startWave(); musicUpdate(); };
const biomeAt = st => BIOMES[bioIdx(st)];
const biome = () => biomeAt(save.stage);
const bossKeyAt = st => { const b = biomeAt(st); return b.bosses[(Math.max(1, st) - 1) % REGION % b.bosses.length]; };
const bossKey = () => bossKeyAt(save.stage);
const regionNo = (st = save.stage) => Math.floor((Math.max(1, st) - 1) / REGION) + 1;
// rebirth points grow x1.18 per stage (from stage 8): each rebirth then pushes the wall ~10-15 stages further
// instead of stalling (a linear formula flattened out after 3-4 rebirths in the economy simulation)
const REBIRTH_MIN = 8;
const rebirthGain = () => save.stage >= REBIRTH_MIN ? Math.floor(2 * Math.pow(1.18, save.stage - REBIRTH_MIN)) : 0;
// gems for a rebirth: the first three a day, from a stage that is at least 60% of the best one (a rebirth every few
// minutes at stage 8 paid 11-22 gems each time, for ever)
const rebirthGemStage = () => Math.max(REBIRTH_MIN, Math.ceil((save.best || 1) * 0.6));
const rebirthGemsWhy = () => save.stage < rebirthGemStage() ? 'stage' : caps.left('rebirth') < 1 ? 'day' : '';
const rebirthGems = g => g > 0 && !rebirthGemsWhy() ? Math.round((5 + Math.min(60, Math.floor(Math.log2(g + 1) * 4))) * modMul('rgems')) : 0;
const heroId = i => (i === 0 && save.skin) ? save.skin : TEAM[i].id;
// hero levels (1-20): scrolls (Parşömen) from bosses + gold. Each level: +8% damage for that ninja's throws and a
// stronger team perk. Levels survive rebirth.
const HERO_MAX = 20;
if (!Array.isArray(save.hlv)) save.hlv = [];
if (!Array.isArray(save.scrolls)) save.scrolls = [];
const hlv = i => clamp(save.hlv[i] || 1, 1, HERO_MAX);
// the field: five ninjas can be owned but only three fight on screen, the captain and two you pick (save.field holds
// the picks; an empty seat takes the most recently unlocked ninja, as a new ninja does when it is bought). The whole roster adds to the damage (see supportDmg), a ninja's
// own skill (fire rate, gold, blasts, crits) works only while it is on the field.
const FIELD = 3;
if (!Array.isArray(save.field)) save.field = [];
let fieldPick = null;   // Takım panel: the bench ninja waiting to swap in
let teamLook = null, teamCheer = { i: -1, t: 0 };   // the ninja to celebrate on the Takım stage (hired, moved onto the field, levelled up)
// the squad on a little stage (Takım, the welcome back): the ninjas on the field, the captain in the middle, alive
// (features/sprites.js); cheer: a TEAM index that celebrates, or 'all'
function squadStage(cheer) {
  if (!(window.SS && SS.sprites)) return null;
  const f0 = fieldIdx(), order = f0.length > 1 ? [f0[1], f0[0], f0[2]].filter(x => x !== undefined) : f0, st = el('<div class="tm-stage"></div>');
  for (const i of order) { const c = SS.sprites.alive(heroId(i), 'dress', i === 0 ? 4 : 3, cheer === 'all' || cheer === i ? 'cheer' : null); c.className = 'tm-ninja' + (i === 0 ? ' cap' : ''); st.appendChild(c); }
  return st;
}
function fieldIdx() {
  const own = Math.max(1, save.team), f = [0];
  for (const i of save.field) if (i > 0 && i < own && !f.includes(i) && f.length < FIELD) f.push(i);
  for (let i = own - 1; i >= 1 && f.length < FIELD; i--) if (!f.includes(i)) f.push(i);
  return f;
}
const onField = i => i < Math.max(1, save.team) && fieldIdx().includes(i);
// a supporter's damage: its own share of the captain's plus an equal part of the bench's, so the squad's total is the
// same as with every owned ninja on screen
function supportDmg(i) {
  const f = fieldIdx(), n = f.length - 1; if (n < 1) return 0;
  let bench = 0; for (let j = 1; j < Math.max(1, save.team); j++) if (!f.includes(j)) bench += heroMul(j);
  return TUNE.teamShare * (heroMul(i) + bench / n);
}
const heroMul = i => 1 + 0.08 * (hlv(i) - 1);
const scrollNeed = lv => lv * 2;
const heroCost = lv => reward() * 40 * lv;
const PERK_TXT = [
  l => `Takım canı +%${4 * (l - 1)}`, l => `Takıma +%${10 + (l - 1)} atış hızı`, l => `Takıma +%${20 + 2 * (l - 1)} altın`,
  l => `Atışlar %${20 + (l - 1)} şansla patlar (alan hasarı)`, l => `+%${(6 + 0.5 * (l - 1)).toFixed(1).replace('.0', '')} kritik şansı`,
  l => `Atışlar %${15 + (l - 1)} şansla dondurur`, l => `Her ${(8 - 0.2 * (l - 1)).toFixed(1).replace('.0', '')} saniyede sürüyü geri iter`, l => `Takımı saniyede %${(0.6 + 0.05 * (l - 1)).toFixed(2).replace(/\.?0+$/, '')} iyileştirir`];
function giveScroll(n, x, y) {
  // the ninjas on the field learn twice as fast as the bench
  const f = fieldIdx(), pool = [...Array(Math.max(1, save.team)).keys()].flatMap(k => f.includes(k) ? [k, k] : [k]), i = pool[Math.floor(Math.random() * pool.length)];
  save.scrolls[i] = (save.scrolls[i] || 0) + n;
  if (x !== undefined) { addText(x, y, '+' + n, 'gem'); }
  const ready = hlv(i) < HERO_MAX && save.scrolls[i] >= scrollNeed(hlv(i));
  if (!lootAdd('ic_scroll', `+${n} · ${canvasT(TEAM[i].name)}${ready ? ' ↑' : ''}`)) toast(`Parşömen +${n} · ${TEAM[i].name}${ready ? ' · seviye atlayabilir!' : ''}`);
}

// ================================================================ audio
// Signal chain:  samples ─┬─> sfx bus ──> gentle high-cut ──┐
//                         └─> reverb send ─> short room ────┼─> soft compressor ─> master ─> out
//   music <audio> ──> music bus ──> low-pass (muffles while a panel is open or the squad is down) ─┘
//   wind bed (filtered noise, slow swell per region) ──> ambience gain ───────────────────────────┘
// Effects are pitched to a pentatonic scale for kill streaks, coin pickups and repeated purchases, panned by
// screen position, and every sample is the pack's softest, high-cut and loudness-matched (see build_assets.py).
let AC = null, limiter = null, master = null, sfxBus = null, musBus = null, musFilter = null, ambGain = null, ambFilter = null, noiseBuf = null, routed = false;
const SND = {};
if (!save.vol || typeof save.vol !== 'object') save.vol = { master: 0.8, music: 0.6, sfx: 0.8 };
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
function applyVol() {
  if (!AC) return;
  const v = save.vol, now = AC.currentTime;
  master.gain.setTargetAtTime(R.mute || save.sound === false && save.music === false ? 0 : 0.75 * v.master, now, 0.05);
  sfxBus.gain.setTargetAtTime(save.sound === false ? 0 : v.sfx * 1.3, now, 0.05);
  musBus.gain.setTargetAtTime(save.music === false ? 0 : v.music * 0.85, now, 0.05);   // the tracks are mastered loud: leave room for the effects
}
// every track is started once (silent) inside a tap, so the browser allows it to play later without one
// (the app itself turns the gesture rule off, so there only the zone's song loads; the boss theme is not used)
function unlockTracks() {
  const cap = window.Capacitor, native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  for (const k of Object.keys(MUSIC)) { if (k === 'boss' || (native && k !== musicKey)) continue; const a = track(k); if (a.unlocked) continue;
    if (k !== musicKey) { a.play().then(() => { a.unlocked = true; if (k !== musicKey || a.fade <= 0) a.pause(); }, () => {}); }
    else a.unlocked = true; }
  for (const k in tracks) tracks[k].blocked = false;
}
function audioInit() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); musicUpdate(); unlockTracks(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    const comp = AC.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 20; comp.ratio.value = 3.5; comp.attack.value = 0.006; comp.release.value = 0.25;
    // last stage: a soft saturator (tanh curve) instead of a hard wall, so music + a horde of effects can never
    // clip into a harsh crackle; the browser compressor adds its own make-up gain, hence the trim before it
    limiter = AC.createWaveShaper();
    { const n = 2048, c = new Float32Array(n), k = 1.6; for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k) * 0.93; } limiter.curve = c; limiter.oversample = '4x'; }
    const trim = AC.createGain(); trim.gain.value = 1.25;
    master = AC.createGain(); comp.connect(trim); trim.connect(master); master.connect(limiter); limiter.connect(AC.destination);
    const hc = AC.createBiquadFilter(); hc.type = 'lowpass'; hc.frequency.value = 7000; hc.Q.value = 0.4; hc.connect(comp);
    sfxBus = AC.createGain(); sfxBus.connect(hc);
    // short, warm room: generated impulse response, mixed low so effects sit in one shared space
    const n = Math.floor(AC.sampleRate * 1.4), ir = AC.createBuffer(2, n, AC.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    const rev = AC.createConvolver(); rev.buffer = ir; const send = AC.createGain(); send.gain.value = 0.07;
    const revLp = AC.createBiquadFilter(); revLp.type = 'lowpass'; revLp.frequency.value = 3200;
    sfxBus.connect(send); send.connect(rev); rev.connect(revLp); revLp.connect(comp);
    musFilter = AC.createBiquadFilter(); musFilter.type = 'lowpass'; musFilter.frequency.value = 16000; musFilter.Q.value = 0.5;
    musBus = AC.createGain(); musBus.connect(musFilter); musFilter.connect(comp);
    // wind bed
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    { const d = noiseBuf.getChannelData(0); let b0 = 0; for (let i = 0; i < d.length; i++) { b0 = 0.985 * b0 + 0.015 * (Math.random() * 2 - 1); d[i] = b0 * 6; } }
    const ns = AC.createBufferSource(); ns.buffer = noiseBuf; ns.loop = true;
    ambFilter = AC.createBiquadFilter(); ambFilter.type = 'bandpass'; ambFilter.frequency.value = 500; ambFilter.Q.value = 0.7;
    ambGain = AC.createGain(); ambGain.gain.value = 0; ns.connect(ambFilter); ambFilter.connect(ambGain); ambGain.connect(sfxBus); ns.start();
    routed = location.protocol !== 'file:' && !!AC.createMediaElementSource;
    applyVol();
    const D = window.SFXDATA || {};
    for (const k in D) {
      const bin = atob(D[k]), buf = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
      try { AC.decodeAudioData(buf.buffer, bb => { SND[k] = bb; }, () => {}); } catch (e) { /* unsupported */ }
    }
  } catch (e) { AC = null; }
  musicUpdate(); if (AC) unlockTracks();
}
// name: [samples, volume, pitch jitter, minimum gap]
const SFXMAP = {
  // combat levels and pitch spread are the ones approved on the Ses Tezgahi page (tools/audio/apply_picks.py prepares
  // the samples the same way): throws 2 dB under the hits, every hit family at one loudness, a crit louder than a hit
  shoot: [['throw'], 0.079, 0.05, 0.12], throw2: [['throw2'], 0.079, 0.05, 0.12], throw_fire: [['throw_fire'], 0.079, 0.05, 0.15], throw_magic: [['throw_magic'], 0.079, 0.05, 0.14],
  hit: [['hit'], 0.13, 0.07, 0.07], hit2: [['hit2'], 0.13, 0.07, 0.07], hit3: [['hit3'], 0.13, 0.07, 0.07], hit_ice: [['hit_ice'], 0.13, 0.07, 0.09], hit_fire: [['hit_fire'], 0.13, 0.07, 0.12],
  kill: [['kill'], 0.26, 0.04, 0.04], crit: [['hit'], 0.16, 0.05, 0.12], coin: [['coin'], 0.1, 0, 0.05], tick: [['tick'], 0.08, 0, 0.03], gem: [['gem'], 0.3, 0, 0.1],
  buy: [['buy'], 0.22, 0, 0.05], no: [['no'], 0.2, 0, 0.25], boom: [['boom'], 0.24, 0.08, 0.14], boss: [['boss'], 0.45, 0, 0.5],
  win: [['win'], 0.42, 0, 0.5], fail: [['fail'], 0.34, 0, 0.5], hurt: [['hurt'], 0.2, 0.1, 0.15], voice: [['voice'], 0.16, 0.12, 0.4],
  lob: [['lob'], 0.12, 0.12, 0.15], click: [['click'], 0.26, 0.04, 0.05], magic: [['magic'], 0.26, 0.05, 0.1], gold: [['gold'], 0.28, 0, 0.2],
  bonus: [['bonus'], 0.32, 0, 0.2], accept: [['accept'], 0.3, 0, 0.1], open: [['open'], 0.22, 0, 0.08], close: [['close'], 0.18, 0, 0.08],
  skill: [['skill'], 0.4, 0, 0.3], stage: [['stage'], 0.2, 0, 0.6], elite: [['elite'], 0.24, 0, 0.5], treasure: [['treasure'], 0.32, 0, 0.5],
};
const sndLast = {};
const BUDGET = { shoot: ['shot', 5], throw2: ['shot', 5], throw_fire: ['shot', 5], throw_magic: ['shot', 5], lob: ['shot', 5],
  hit: ['hit', 5], hit2: ['hit', 5], hit3: ['hit', 5], hit_ice: ['hit', 5], hit_fire: ['hit', 5], crit: ['crit', 4], kill: ['kill', 5], coin: ['coin', 3], boom: ['boom', 3], magic: ['hit', 5] };
const budgetQ = { shot: [], hit: [], crit: [], kill: [], coin: [], boom: [] };
// hit / kill sound set, chosen in Ayarlar (Vuruş sesi): retro (the retro collection), classic (the pack's originals),
// soft (a quiet low tap only) or off (no hit sounds, a soft tap on kills)
const HITS = { hit: 1, hit2: 1, hit3: 1, hit_ice: 1, hit_fire: 1, crit: 1, kill: 1 };
function sfx(n, gap, x, semi) {
  if (!AC || save.sound === false) return;
  if (HITS[n] && save.hitSnd && save.hitSnd !== 'retro') {
    const mode = save.hitSnd, isKill = n === 'kill';
    if (mode === 'off' && !isKill) return;
    if (mode === 'soft' || mode === 'off') {
      const now = AC.currentTime, k = isKill ? 'kill' : 'hit'; if (sndLast['_' + k] && now - sndLast['_' + k] < (isKill ? 0.12 : 0.1)) return; sndLast['_' + k] = now;
      const pan = x !== undefined ? clamp(x / W * 2 - 1, -1, 1) * 0.5 : 0;
      QD = 0; if (isKill) thump(170, 70, 0.08, mode === 'off' ? 0.035 : 0.05, pan); else thump(210, 110, 0.04, 0.03, pan); return;
    }
    if (mode === 'classic') return sfxRaw(n, gap, x, semi, SND[n + '_c'] ? n + '_c' : 'hit_c');
  }
  return sfxRaw(n, gap, x, semi);
}
function sfxRaw(n, gap, x, semi, sample) {
  const m = SFXMAP[n]; if (!m) return;
  const now = AC.currentTime; if (sndLast[n] && now - sndLast[n] < (gap === 0 ? 0 : Math.max(gap || 0, m[3]))) return;
  // voice budget: shots, hits and kills together get a few sounds a second (a horde fired ~90 layers a second)
  const cls = BUDGET[n];
  if (cls) { const q = budgetQ[cls[0]]; while (q.length && now - q[0] > 1) q.shift(); if (q.length >= cls[1]) return; q.push(now); }
  sndLast[n] = now;
  const sy = SYN[n], pan = x !== undefined ? clamp(x / W * 2 - 1, -1, 1) * 0.55 : 0;
  QD = 0;
  const qz = QZ[n];
  if (qz && save.music !== false) {   // on the music's grid: wait for the next step, one sound per step and kind
    const g = gridStep(qz); QD = g.delay;
    const slot = Math.round((now + QD) / g.step); if (sndSlot[n] === slot && n !== 'kill') return; sndSlot[n] = slot;
  }
  if (sy) { try { sy[0](semi || 0, pan); } catch (e) { /* synth unavailable */ } if (!sy[1]) { QD = 0; return; } }
  const bf = SND[sample || pick(m[0])]; if (!bf) return;
  const s = AC.createBufferSource(), g = AC.createGain();
  // a kill's sample keeps its base pitch (only a little random variation); the mix level is set on its own line:
  // from 1.0.17 to 1.0.22 a comment swallowed it and every recorded effect played at full gain (8-22 dB too loud)
  s.buffer = bf; s.playbackRate.value = Math.pow(2, (n === 'kill' ? 0 : semi || 0) / 12) * (1 + (Math.random() * 2 - 1) * m[2]);
  g.gain.value = m[1] * (sy ? sy[1] : 1);
  s.connect(g);
  if (x !== undefined && AC.createStereoPanner) { const pn = AC.createStereoPanner(); pn.pan.value = clamp(x / W * 2 - 1, -1, 1) * 0.55; g.connect(pn); pn.connect(sfxBus); }
  else g.connect(sfxBus);
  s.start(AC.currentTime + QD); QD = 0;
}
// the beat clock: the playing track's position (or a free-running clock at its tempo while the music is off)
const sndSlot = {};
// grid target per sound (seconds between steps): shots on ~16ths, kills tighter, rewards on 8ths
const QZ = {};   // beat quantizing is off: sounds land with what you see
// is the zone / boss track audibly playing? (the captain only syncs to music that is heard)
function beatLive() { const a = musicKey && tracks[musicKey]; return !!(a && !a.paused && a.fade > 0.5 && save.music !== false && !document.hidden); }
// the grid the captain fires on: 8ths (16ths for fast fire), every n steps, n chosen to match the fire rate;
// k = damage factor that keeps damage per second unchanged
function syncGrid(rate) {
  const spb = beatClock().spb; let step = spb / 2; if (rate * step > 1.4) step = spb / 4;
  const n = Math.max(1, Math.round(1 / (rate * step)));
  return { step, n, k: rate * n * step };
}
function beatClock() {
  const meta = MUSIC[musicKey] || MUSIC[biome().ground] || MUSIC.forest, a = musicKey && tracks[musicKey];
  const t = a && !a.paused && a.fade > 0.05 ? a.currentTime - meta.off : (AC ? AC.currentTime : 0);
  return { bpm: meta.bpm, spb: 60 / meta.bpm, t };
}
// the next step of the grid whose length is closest to `target` seconds (beat / 2, 4 or 8)
function gridStep(target, div) {
  const c = beatClock();
  if (!div) { div = 4; let best = 1e9; for (const d of [1, 2, 4, 8]) { const e = Math.abs(c.spb / d - target); if (e < best) { best = e; div = d; } } }
  const step = c.spb / div, ph = ((c.t % step) + step) % step;
  let delay = step - ph; if (delay > step - 0.015) delay = 0;   // already on it
  return { delay, step, bpm: c.bpm };
}
// ---------------- synthesized layer
// Every event is tuned to one key (D major pentatonic) so kill streaks, coin pickups and rewards play as little
// melodies instead of noise. Voices: pluck (kalimba-like), bell (FM chime), whoosh (filtered noise sweep),
// thump (pitch-dropping sine for weight), horn (filtered saw). Samples from the pack stay underneath where they add
// texture (impacts, explosions, voices); SYN[name] = [voice, sample level (0 = synth only)].
// the key and the beat grid follow the zone's music (measured with tools/analyze_music.py): every melodic sound is in
// the track's key, shots and kills land on its 16th / 32nd notes, so the fight plays along with the music
const MUSIC = { forest: { bpm: 140, off: 0.354, root: 0 }, grass: { bpm: 109, off: 0.197, root: 0 }, sand: { bpm: 105.5, off: 0.215, root: 0 }, snow: { bpm: 102.67, off: 0.122, root: 5 }, ash: { bpm: 102, off: 0.226, root: 5 }, boss: { bpm: 87.5, off: 0.621, root: 5 },
  blossom: { bpm: 98, off: 0, root: 5 }, coast: { bpm: 116, off: 0, root: 7 }, town: { bpm: 112, off: 0, root: 0 }, swamp: { bpm: 84, off: 0, root: -2 }, sky: { bpm: 128, off: 0, root: 2 } };   // written and played by tools/music.py
let KEY = 587.33;   // set from the track (C5 / E5 / F5); D5 until music starts
let QD = 0;          // start delay of the sound being made (beat quantizing)
const PEN = [0, 2, 4, 7, 9];
const pf = st => KEY * Math.pow(2, st / 12);
const penta = k => { const o = Math.floor(k / 5), i = ((k % 5) + 5) % 5; return PEN[i] + 12 * o; };
function out(pan, t) {   // per-voice gain -> (pan) -> sfx bus
  const g = AC.createGain(); g.gain.value = 0;
  if (pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(sfxBus); } else g.connect(sfxBus);
  return g;
}
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function pluck(f, vol, d = 0.35, pan = 0, dt = 0, tine = 1) {
  const t = AC.currentTime + QD + dt, g = out(pan), lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(9000, f * 5); lp.connect(g);
  const o1 = AC.createOscillator(), o2 = AC.createOscillator(), g2 = AC.createGain();
  o1.type = 'triangle'; o1.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 4.01; g2.gain.value = 0.18 * tine;
  o1.connect(lp); o2.connect(g2); g2.connect(lp);
  g2.gain.setValueAtTime(0.25 * tine + 0.0001, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);   // bright tine attack
  env(g, t, 0.004, vol, d); o1.start(t); o2.start(t); o1.stop(t + d + 0.05); o2.stop(t + d + 0.05);
}
function bell(f, vol, d = 0.9, pan = 0, dt = 0, ratio = 3.5) {
  const t = AC.currentTime + QD + dt, g = out(pan), c = AC.createOscillator(), m = AC.createOscillator(), mg = AC.createGain();
  c.type = 'sine'; c.frequency.value = f; m.type = 'sine'; m.frequency.value = f * ratio;
  mg.gain.setValueAtTime(f * 2.2, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + d * 0.7);
  m.connect(mg); mg.connect(c.frequency); c.connect(g);
  env(g, t, 0.003, vol, d); c.start(t); m.start(t); c.stop(t + d + 0.05); m.stop(t + d + 0.05);
}
function whoosh(f0, f1, d, vol, pan = 0, q = 1.2) {
  if (!noiseBuf) return;
  const t = AC.currentTime + QD, src = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = out(pan);
  src.buffer = noiseBuf; bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + d);
  src.connect(bp); bp.connect(g); env(g, t, d * 0.3, vol, d * 0.7); src.start(t, Math.random()); src.stop(t + d + 0.05);
}
function popNoise(pan) {   // short filtered noise tap
  if (!noiseBuf) return;
  const t = AC.currentTime + QD, src = AC.createBufferSource(), bp = AC.createBiquadFilter(), g = out(pan);
  src.buffer = noiseBuf; bp.type = 'bandpass'; bp.Q.value = 1.4; bp.frequency.value = 900 + Math.random() * 300;
  src.connect(bp); bp.connect(g); env(g, t, 0.002, 0.05, 0.045); src.start(t, Math.random()); src.stop(t + 0.07);
}
let noteSlot = -1;
function killNote(s, pan) {
  const g = gridStep(0.26), slot = Math.round((AC.currentTime + g.delay) / g.step); if (slot === noteSlot) return; noteSlot = slot;
  const st = ((Math.round(s) % 12) + 12) % 12, k = PEN.reduce((a, v) => Math.abs(v - st) < Math.abs(a - st) ? v : a, 0);   // the streak's note, folded into one octave of the scale
  const q = QD; QD = save.music !== false ? g.delay : 0; pluck(pf(k - 12), 0.055, 0.28, pan, 0, 0); QD = q;
}
function thump(f0, f1, d, vol, pan = 0, dt = 0) {
  const t = AC.currentTime + QD + dt, o = AC.createOscillator(), g = out(pan);
  o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(g);
  env(g, t, 0.004, vol, d); o.start(t); o.stop(t + d + 0.05);
}
function horn(f, d, vol, dt = 0) {
  const t = AC.currentTime + QD + dt, o = AC.createOscillator(), lp = AC.createBiquadFilter(), g = out(0), lfo = AC.createOscillator(), lg = AC.createGain();
  o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.linearRampToValueAtTime(900, t + d * 0.4); lp.frequency.linearRampToValueAtTime(400, t + d);
  lfo.frequency.value = 5.5; lg.gain.value = f * 0.012; lfo.connect(lg); lg.connect(o.frequency);
  o.connect(lp); lp.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.06); g.gain.setValueAtTime(vol, t + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.start(t); lfo.start(t); o.stop(t + d + 0.05); lfo.stop(t + d + 0.05);
}
function arp(steps, vol, gap, voice = bell, d = 0.8) { steps.forEach((k, i) => voice(pf(penta(k)), vol, d, 0, i * gap)); }
// music ducks under big moments so rewards are heard clearly
function duck(depth = 0.45, hold = 0.9) {
  if (!musBus) return; const t = AC.currentTime, v = save.music === false ? 0 : save.vol.music * 0.85;
  musBus.gain.cancelScheduledValues(t); musBus.gain.setTargetAtTime(v * depth, t, 0.04); musBus.gain.setTargetAtTime(v, t + hold, 0.35);
}
const SYN = {
  shoot: [() => {}, 0.55],
  throw2: [() => {}, 0.5],
  throw_magic: [() => {}, 0.5],
  throw_fire: [() => {}, 0.6],
  hit: [() => {}, 0.8], hit2: [() => {}, 0.8], hit3: [() => {}, 0.8],
  hit_ice: [() => {}, 0.8], hit_fire: [() => {}, 0.8], crit: [() => {}, 0.8],
  // a kill: the pack's sample with a soft low pop under it (no melody: in a horde it piled up into noise)
  kill: [(s, p) => { thump(150, 60, 0.06, 0.04, p); }, 0.5],
  coin: [() => {}, 0.6],
  tick: [(s, p) => bell(pf(s - 5), 0.022, 0.16, p, 0, 2), 0],
  gem: [() => { bell(pf(12), 0.07, 0.9); bell(pf(19), 0.05, 0.9, 0, 0.07); duck(0.7, 0.4); }, 0],
  buy: [(s) => { pluck(pf(penta(Math.floor(s / 2.4))), 0.08, 0.22); thump(400, 200, 0.03, 0.03); }, 0],
  no: [() => { pluck(pf(-12 + 3), 0.06, 0.12); pluck(pf(-12), 0.06, 0.2, 0, 0.08); }, 0],
  click: [() => { pluck(pf(0) * 2, 0.035, 0.05); }, 0],
  open: [() => { pluck(pf(0), 0.05, 0.12); pluck(pf(7), 0.05, 0.18, 0, 0.05); }, 0],
  close: [() => { pluck(pf(7), 0.045, 0.1); pluck(pf(0), 0.045, 0.16, 0, 0.05); }, 0],
  accept: [() => { pluck(pf(4), 0.06, 0.2); pluck(pf(9), 0.06, 0.3, 0, 0.06); }, 0],
  bonus: [() => { arp([5, 7, 9, 10], 0.05, 0.06); duck(0.8, 0.5); }, 0],
  stage: [() => { bell(pf(0), 0.04, 0.6); bell(pf(7), 0.035, 0.7, 0, 0.09); }, 0],
  treasure: [() => { arp([5, 6, 7, 8, 9, 10, 12], 0.04, 0.045, bell, 0.5); }, 0.5],
  win: [() => { duck(0.75, 0.8); thump(110, 45, 0.35, 0.12); [0, 4, 7, 12].forEach((st, i) => bell(pf(st), 0.07, 1.4, (i - 1.5) * 0.2, i * 0.09)); pluck(pf(-12), 0.08, 1.2, 0, 0.36); pluck(pf(-5), 0.06, 1.2, 0, 0.36); }, 0],
  fail: [() => { duck(0.75, 0.8); [7, 3, 0].forEach((st, i) => pluck(pf(st - 12), 0.07, 0.5, 0, i * 0.16)); thump(90, 40, 0.4, 0.07, 0, 0.32); }, 0],
  boss: [() => { duck(0.8, 0.7); thump(85, 38, 0.6, 0.16); thump(85, 38, 0.6, 0.12, 0, 0.32); bell(110, 0.06, 2.2, 0, 0, 1.4); horn(73.4, 1.1, 0.05, 0.1); }, 0.5],
  elite: [() => { horn(146.8, 0.45, 0.04); }, 0.4],
  skill: [() => { arp([7, 9, 12, 14], 0.035, 0.05, bell, 0.6); whoosh(600, 3000, 0.4, 0.05); }, 0.5],
  magic: [(s, p) => { bell(pf(penta(8 + Math.floor(Math.random() * 6)) + s * 0), 0.025, 0.4, p); }, 0.6],
  gold: [() => { arp([0, 2, 4, 5, 7], 0.04, 0.04, bell, 0.45); }, 0.5],
  boom: [(s, p) => thump(120, 35, 0.25, 0.1, p), 0.8],
};
// combat sounds from the retro collection (tools/build_sfx.py) play their recording alone
for (const k of ['boom']) SYN[k] = [() => {}, 1];   // purchases, menus and rewards keep their original sounds
for (const k of ['shoot', 'throw2', 'throw_fire', 'throw_magic']) SYN[k] = [() => {}, 0.5];   // throws sit under the hits
for (const k of ['hit', 'hit2', 'hit3', 'hit_ice', 'hit_fire']) SYN[k] = [() => {}, 0.7];
SYN.kill = [() => {}, 0.45];

// soft synthesized footstep (filtered noise tap) for the march
function step(x) {
  if (!AC || save.sound === false || !noiseBuf) return;
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), t = AC.currentTime;
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = 380 + Math.random() * 120;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t, Math.random()); s.stop(t + 0.1);
}
const AMB = { forest: [520, 0.022], grass: [620, 0.02], sand: [300, 0.026], snow: [1300, 0.024], ash: [180, 0.03], blossom: [560, 0.02], coast: [420, 0.036], town: [260, 0.018], swamp: [360, 0.022], sky: [900, 0.03] };
const tracks = {};
let musicKey = null, muffled = null;
function musicUpdate() {
  // the zone's song plays straight through boss fights: cutting to a boss theme read as the music stopping
  const want = (save.music !== false && !R.mute && AC && !document.hidden) ? biome().ground : null;   // R.mute: a video ad is playing (never written to the save: an app closed during an ad used to stay silent)
  if (want !== musicKey) {
    musicKey = want;
    if (want && MUSIC[want]) { const r = MUSIC[want].root; KEY = 523.25 * Math.pow(2, r / 12); }
    if (want) track(want);
  }
}
function track(k) {
  if (tracks[k]) return tracks[k];
  const a = new Audio('assets/music/' + k + '.mp3'); a.loop = true; a.volume = 0; a.preload = 'auto'; a.fade = 0; tracks[k] = a;
  if (routed) { try { AC.createMediaElementSource(a).connect(musBus); a.routed = true; } catch (e) { a.routed = false; } }
  return a;
}
function musicTick(dt) {
  musicUpdate();
  if (!AC) return;
  for (const k in tracks) {
    const a = tracks[k], target = k === musicKey ? 1 : 0, sp = musicKey === 'boss' || k === 'boss' ? 1.6 : 0.35;   // quick cut into / out of the boss theme
    a.fade = clamp(a.fade + clamp(target - a.fade, -dt * sp, dt * sp), 0, 1);
    if (k === 'boss' && target > 0 && a.fade < 0.05 && a.currentTime > 1) a.currentTime = 0;   // every boss starts its theme from the top
    a.volume = clamp(a.routed ? a.fade : a.fade * save.vol.music * save.vol.master * 0.5, 0, 1);
    if (target > 0 && a.paused && !a.pending) { a.pending = true; a.play().then(() => { a.pending = false; }, () => { a.pending = false; a.blocked = true; }); }   // a refused start is retried on the next tap
    if (target === 0 && a.fade <= 0.001 && !a.paused) a.pause();
  }
  const muff = panelOpen() || (R.sq && R.sq.ko > 0);
  if (muff !== muffled) { muffled = muff; musFilter.frequency.setTargetAtTime(muff ? 2200 : 16000, AC.currentTime, 0.25); }
  const am = AMB[biome().ground] || AMB.forest, sw = 0.6 + 0.4 * Math.sin(R.t * 0.21) * Math.sin(R.t * 0.13 + 1);
  ambFilter.frequency.setTargetAtTime(am[0] * (0.85 + 0.3 * sw), AC.currentTime, 0.5);
  ambGain.gain.setTargetAtTime(save.eco ? 0 : am[1] * sw, AC.currentTime, 0.5);
}

// ================================================================ runtime state
const R = { fx: 0, en: [], bul: [], eb: [], parts: [], txt: [], coins: [], boss: null, t: 0, shake: 0, flash: 0, hurt: 0, earned: 0, earnT: 0, retryT: 0,
  heroes: [], amb: [], nextId: 1, walletPop: 0, leavingBoss: null, lobGap: 0, sq: null, joy: null,
  cam: 0, phase: 'advance', advLeft: 120, advSpd: 160, waveT: 0, toSpawn: 0, spawnT: 0, bioEdge: -1e9, oldBio: null, manual: false, ctrlT: 0, hintT: 0, ult: 0, ultT: 0, ultFull: 0, combo: 0, comboT: 0, coinN: 0, coinT: 0, buyN: 0, buyT: 0, bossFails: 0, stepF: 0, stop: 0, bolts: [], decals: [], specs: [], specT: 3, cheerT: 0, corpses: [], swish: [], ghosts: [], ghostT: 0, emos: [] };
MODS.rate.push(() => onField(1) ? 1.1 + 0.01 * (hlv(1) - 1) : 1);
MODS.money.push(() => onField(2) ? 1.2 + 0.02 * (hlv(2) - 1) : 1);
MODS.hp.push(() => 1 + 0.04 * (hlv(0) - 1));
const critChance = () => 0.1 + (onField(4) ? 0.06 + 0.005 * (hlv(4) - 1) : 0) + modAdd('crit');
const sqMaxHp = () => Math.round((100 + 12 * (save.stage - 1)) * (1 + 0.1 * (save.team - 1)) * modMul('hp'));
const hpBase = () => 100 + 12 * (save.stage - 1);
function slotPos(i, p) { const s = SLOTS[i]; return along(p, s[1] * 84 * U, s[0] * F.pathW * 0.46); }
function setupHeroes() {
  const hb = heroBox();
  if (!R.sq) { lidNow(); const mh = sqMaxHp(); R.sq = { x: F.S.x, y: F.S.y, vx: 0, vy: 0, hp: mh, maxHp: mh, lag: mh, ko: 0, inv: 0, hit: 0, calm: 9 }; }
  const p = clampBox(R.sq, hb); R.sq.x = p.x; R.sq.y = p.y;
  const old = R.heroes;
  // i: the ninja (TEAM index: look, skill, level); slot: its place in the formation
  R.heroes = fieldIdx().map((i, slot) => {
    const o = old.find(h => h.i === i);
    if (o) { o.id = heroId(i); o.slot = slot; if (i === 0) { o.x = p.x; o.y = p.y; } return o; }
    const pos = clampBox(slotPos(slot, R.sq), followBox());
    if (old.length) puff(pos.x, pos.y, 1);
    return { id: heroId(i), x: pos.x, y: pos.y, fireT: rand(0, 0.6), atk: 0, wind: 0, recoil: 0, pt: null, ang: -Math.PI / 2, dir: 'u', ph: rand(0, 6), i, slot, walk: 0, moving: false, spd: 0, dust: 0, idleT: 0, fid: '', fidT: 0, fidGap: rand(0.8, 2) };
  });
}
function followBox() { return boxes().follow; }
const dirOf = (dx, dy) => Math.abs(dy) > Math.abs(dx) * 0.8 ? (dy > 0 ? 'd' : 'u') : (dx > 0 ? 'r' : 'l');

// ================================================================ scrolling ground: endless tile map in cached chunks
// World row r sits at screen y = r*T + R.cam; R.cam grows while the squad advances, so the ground slides down.
const CH = 10;   // tile rows per chunk
const chunks = new Map();
// the world's own pictures (tools/build_world.py): for every region a strip of ground that repeats from top to bottom, its
// road down the middle, and a sheet with what stands beside the road. A region's two pictures load when the road nears it
const WORLD = window.WORLD || { _: { w: 256, h: 640, cx: 128 } }, WM = WORLD._, worlds = {};
function world(bi) {
  const g = BIOMES[bi].ground; let w = worlds[g]; if (w) return w;
  w = worlds[g] = { d: WORLD[g], ready: false, sheet: new Image(), ground: new Image(), lean: new Map() };
  // its light and weather come after, the game does not wait for them
  const later = k => { const i = new Image(); i.onload = () => { w[k] = i; if (k === 'glow') chunks.clear(); }; i.src = `assets/world/${g}_${k}.png?f=${WM.v || 0}`; };
  w.done = new Promise(r => { let n = 2; const one = () => { if (--n) return; w.ready = w.ground.naturalWidth > 0 && w.sheet.naturalWidth > 0; for (const [c, ch] of chunks) if (BIOMES[ch.bi].ground === g) chunks.delete(c); r(); snow(g, w); later('air'); if (w.d && w.d.glow) later('glow'); }; for (const [k, f] of [['sheet', ''], ['ground', '_ground']]) { w[k].onload = w[k].onerror = one; w[k].src = `assets/world/${g}${f}.png?f=${WM.v || 0}`; } });
  return w;
}
// the New Year event (features/newyear.js): while it runs R.holiday is a sheet of its own, { ready, d, sheet, lean, lands }. The
// snow of a region (tools/build_winter.py) is laid once over its two pictures; what the holiday brings stands by the road
function snow(g, w) {
  if (!R.holiday || w.snow || !w.ready || !R.holiday.lands.includes(g)) return; w.snow = true;
  for (const [k, f] of [['sheet', 'snow'], ['ground', 'fall']]) {
    const i = new Image(); i.onload = () => {
      const b = w[k], c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.naturalWidth = b.naturalWidth; c.height = c.naturalHeight = b.naturalHeight; x.drawImage(b, 0, 0); x.drawImage(i, 0, 0);
      w[k] = c; w.lean.clear(); chunks.clear(); snowV++;
    }; i.src = `assets/world/${g}_${f}.png?f=${WM.v || 0}`;
  }
}
let snowV = 0;   // counts the pictures that were changed (features/sides.js paints anew)
function dress() { for (const g in worlds) snow(g, worlds[g]); chunks.clear(); snowV++; }
const strip0 = c => { const rows = CH * 16, n = WM.h / rows; return ((c % n) + n) % n * rows; };   // where in the repeating strip a chunk begins
const chunkBio = c => (c < R.bioEdge || R.oldBio === null) ? bioIdx() : R.oldBio;
// what stands beside the road in one chunk, from the back to the front, always the same for the same chunk. Groves overlap;
// landmarks stand a step nearer the road, in a clearing of their own
function things(c) {
  const bi = chunkBio(c), w = world(bi), out = []; if (!w.ready) return out;
  const D = w.d, rows = CH * 16, half = W / P / 2, rnd = mulberry32(c * 7919 + bi * 104729 + 71), rr = (a, z) => a + rnd() * (z - a), rp = a => a[Math.floor(rnd() * a.length)];
  const N = R.holiday && R.holiday.ready ? R.holiday : null, wet = b => b === 'coast' || b === 'swamp', near = wet(BIOMES[bi].ground);
  const sy = strip0(c), put = (n, ax, y, flip, live, V = w) => {
    const f = V.d.frames[n]; if (!f) return; if (D.wet) for (const [a, z] of D.wet) { const r = (sy + y) % WM.h; if (r > a && r < z) { if (!live) return; y += z - r; } }   // nothing stands in the brook
    const own = V === w; out.push({ n, f, w: V, x: W / 2 + ax * P, y: y * P, flip, live: own && live && (!!D.sway || !!D.drift), lean: own && !!D.sway && D.sway.includes(n), drift: own && !!D.drift && live });
  };
  for (const side of [-1, 1]) {
    let y = rr(4, 40), k = Math.floor(rnd() * 9), last = false;
    while (y < rows) {
      if (N && !last && y > 50 && rnd() < 0.34) { put(rp(N.d.rare), side * (near ? rr(35, 39) : Math.min(half - 14, rr(46, 58))), y, side > 0, false, N); last = true; y += 58 + rr(0, 16); continue; }   // on the sea and the bog it keeps to the edge of the road
      if (!last && rnd() < 0.22) { put(rp(D.rare), side * Math.min(half - 16, rr(54, 64)), y, side > 0, true); last = true; y += 74 + rr(0, 16); continue; }   // the next grove starts far enough below not to hide it
      put(D.edge[k++ % D.edge.length], side * (half - rr(-8, 6)), y, rnd() < 0.5, true); last = false; y += rr(D.gap ? D.gap[0] : 34, D.gap ? D.gap[1] : 54);
    }
  }
  for (let i = 0; i < 6; i++) put(rp(D.small), rr(36, half - 6) * (rnd() < 0.5 ? -1 : 1), rr(0, rows), rnd() < 0.5, false);
  return out.sort((p, q) => p.y - q.y);
}
function makeChunk(c) {
  const bi = chunkBio(c), b = BIOMES[bi], w = world(bi), T = 16 * P, hgt = CH * T, HP = CH * 32;   // one art pixel is two canvas pixels
  const rnd = mulberry32(c * 7919 + bi * 104729 + 17);
  const g = document.createElement('canvas'); g.width = BW; g.height = HP; const x2 = g.getContext('2d'); x2.imageSmoothingEnabled = false;
  if (!w.ready) { x2.fillStyle = b.base; x2.fillRect(0, 0, BW, HP); return { cv: g, deco: [], bi }; }
  const rows = CH * 16, sy = strip0(c), x0 = Math.round(BW / 2) - WM.cx * 2;
  const strip = (img, y, dy, h) => { for (let k = -Math.ceil(Math.max(0, x0) / (WM.w * 2)); x0 + k * WM.w * 2 < BW; k++) { x2.save(); x2.translate(x0 + k * WM.w * 2, 0); if (k % 2) { x2.translate(WM.w * 2, 0); x2.scale(-1, 1); } x2.drawImage(img, 0, y, WM.w, h, 0, dy * 2, WM.w * 2, h * 2); x2.restore(); } };
  strip(w.ground, sy, 0, rows);
  // where a region ends, the one below reaches into it with a ragged edge
  const bj = chunkBio(c + 1), v = bj !== bi ? world(bj) : null;
  if (v && v.ready) {
    x2.save(); x2.beginPath(); let hh = 14; for (let x = 0; x < BW; x += 6) { hh = clamp(hh + (rnd() - 0.5) * 9, 5, 26); x2.rect(x, HP - Math.round(hh) * 2, 6, Math.round(hh) * 2); } x2.clip();
    strip(v.ground, sy, 0, rows); x2.restore();
  }
  let glow = null;
  if (w.glow) { glow = document.createElement('canvas'); glow.width = BW; glow.height = HP; const g2 = glow.getContext('2d'); g2.imageSmoothingEnabled = false; g2.drawImage(w.glow, 0, sy, WM.w, rows, x0, 0, WM.w * 2, HP); }
  // what does not move is painted into the ground once: this chunk's own things, then the tops of the next chunk's that
  // reach up into it. What sways in the wind is drawn every frame
  const own = things(c); for (const [list, dy] of [[own, 0], [things(c + 1), hgt]]) for (const d of list) if (!d.live) { const f = d.f; x2.save(); x2.translate(Math.round(d.x / P) * 2, Math.round((d.y + dy) / P) * 2 - f[5] * 2); if (d.flip) x2.scale(-1, 1); x2.drawImage(d.w.sheet, f[0], f[1], f[2], f[3], -f[4] * 2, 0, f[2] * 2, f[3] * 2); x2.restore(); }
  const deco = own.filter(d => d.live), lamps = [];   // lamps: [x, y, radius] of what gives light here (features/visuals.js)
  for (const d of own) for (const [lx, lh, lr] of (d.w.d.lights || {})[d.n] || []) lamps.push([d.x + (d.flip ? -lx : lx) * P, d.y - lh * P, lr * P]);
  return { cv: g, deco, all: own, bi, glow, lamps };
}
// for what walks beside the road (features/wildlife.js). How much of something w x h art pixels large, its feet at (x, y) on
// the screen, is hidden behind the things in front of it: 0 = in the open, 1 = nowhere to stand (the brook, a trunk, a wall)
const thingsOf = k => { const ch = chunks.get(k); return ch && ch.all ? ch.all : things(k); };
function hiddenBy(x, y, w, h) {
  const CHT = CH * 16 * P, wy = y - R.cam, c = Math.floor(wy / CHT), D = world(chunkBio(c)).d, r = ((wy / P) % WM.h + WM.h) % WM.h; if (D && D.wet) for (const [a, z] of D.wet) if (r > a - 2 && r < z + 4) return 1;
  let s = 0; for (let k = c - 1; k <= c + 1; k++) for (const d of thingsOf(k)) {
    const f = d.f, foot = k * CHT + d.y, hw = f[2] * P / 2, cx = d.x + (d.flip ? f[4] - f[2] / 2 : f[2] / 2 - f[4]) * P; if (f[3] > 9 && Math.abs(foot - wy) < 5 * P && Math.abs(x - d.x) < hw * 0.5 + w * P * 0.4) return 1;
    if (foot <= wy) continue; const ox = Math.min(x + w * P / 2, cx + hw * 0.84) - Math.max(x - w * P / 2, cx - hw * 0.84), oy = Math.min(wy, foot + (f[3] - f[5]) * P) - Math.max(wy - h * P, foot - f[5] * P * 0.92); if (ox > 0 && oy > 0) s += ox * oy / (w * h * P * P);
  }
  return Math.min(1, s);
}
// ...and what stands in front of it is drawn once more over it, in exactly the same place
function coverThings(x, y, w, h) {
  const CHT = CH * 16 * P, c = Math.floor((y - R.cam) / CHT);
  for (let k = c; k <= c + 1; k++) for (const d of thingsOf(k)) {
    const f = d.f, y0 = k * CHT + R.cam, foot = y0 + d.y, l = d.x - (d.flip ? f[2] - f[4] : f[4]) * P; if (foot <= y || foot - f[5] * P > y || foot + (f[3] - f[5]) * P < y - h * P || l > x + w * P / 2 || l + f[2] * P < x - w * P / 2) continue;
    if (d.live) { drawThing(d, foot); continue; }
    ctx.save(); ctx.translate(Math.round(d.x / P) * 2 * L, snap(y0) + (Math.round(d.y / P) - f[5]) * 2 * L); if (d.flip) ctx.scale(-1, 1); ctx.drawImage(d.w.sheet, f[0], f[1], f[2], f[3], -f[4] * 2 * L, 0, f[2] * 2 * L, f[3] * 2 * L); ctx.restore();
  }
}
// every lamp on the screen: fn(x, y, radius)
function eachLamp(fn) { const CHT = CH * 16 * P; for (const [c, ch] of chunks) { if (!ch.lamps || !ch.lamps.length) continue; const y0 = c * CHT + R.cam; for (const l of ch.lamps) { const y = y0 + l[1]; if (y > -l[2] && y < H + l[2]) fn(l[0], y, l[2]); } } }
// a window onto a region's ground for menus and pictures: (x, y, w, h) in the target's units, s units to an art pixel. The
// road's middle falls on cx (left out: a stretch of open ground beside the road)
function paintGround(c2, bi, x, y, w, h, s, cx) {
  const r = world(bi), im = r.ground; c2.save(); c2.beginPath(); c2.rect(x, y, w, h); c2.clip(); c2.fillStyle = BIOMES[bi].base; c2.fillRect(x, y, w, h);
  if (r.ready) { c2.imageSmoothingEnabled = false; const x0 = cx === undefined ? x - 4 * s : cx - WM.cx * s, w1 = cx === undefined ? 74 : WM.w; for (let yy = y; yy < y + h; yy += WM.h * s) for (let k = 0, xx = x0; xx < x + w; k++, xx += w1 * s) { c2.save(); c2.translate(xx, yy); if (k % 2) { c2.translate(w1 * s, 0); c2.scale(-1, 1); } c2.drawImage(im, cx === undefined ? 14 : 0, 0, w1, WM.h, 0, 0, w1 * s, WM.h * s); c2.restore(); } }
  c2.restore(); return r;
}
// wind: tall things lean with the gusts, the foot stays put. A lean takes five values, each baked once per sprite: rows
// shifted a little more toward the top
function leant(d, k) {
  const key = d.n + k; let c = d.w.lean.get(key); if (c) return c;
  const f = d.f; c = document.createElement('canvas'); c.width = f[2] + 4; c.height = f[3]; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  let y = 0; while (y < f[3]) { const o = Math.round(k * Math.pow(1 - y / f[3], 1.4)); let h = 1; while (y + h < f[3] && Math.round(k * Math.pow(1 - (y + h) / f[3], 1.4)) === o) h++; g.drawImage(d.w.sheet, f[0], f[1] + y, f[2], h, 2 + o, y, f[2], h); y += h; }
  d.w.lean.set(key, c); return c;
}
function drawThing(d, y) {
  const f = d.f, gust = Math.sin(R.t * 0.7) * 0.6 + Math.sin(R.t * 0.23 + 1.7) * 0.5, k = d.lean && !save.eco && !R.fx ? clamp(Math.round((Math.sin(R.t * 1.3 + d.x * 0.013 + d.y * 0.007) * 0.8 + gust) * 1.1), -2, 2) : 0;
  const c = leant(d, d.flip ? -k : k), w = c.width * P, h = f[3] * P, ax = (f[4] + 2) * P, x = snap(d.x), yy = snap(y - f[5] * P + (d.drift && !save.eco ? Math.sin(R.t * 0.9 + d.x * 0.05 + d.y * 0.03) * 2.4 * P : 0));   // islands bob in the air
  if (!d.flip) { ctx.drawImage(c, x - snap(ax), yy, w, h); return; }
  ctx.save(); ctx.translate(x * 2, 0); ctx.scale(-1, 1); ctx.drawImage(c, x - snap(ax), yy, w, h); ctx.restore();
}
function drawGroundTiles() {
  const CHT = CH * 16 * P, c0 = Math.floor(-R.cam / CHT), c1 = Math.floor((H - R.cam) / CHT);
  for (let c = c0; c <= c1; c++) {
    let ch = chunks.get(c);
    if (!ch || ch.bi !== chunkBio(c)) { ch = makeChunk(c); chunks.set(c, ch); }
    ctx.drawImage(ch.cv, 0, snap(c * CHT + R.cam), ch.cv.width * L, ch.cv.height * L);
    if (ch.glow && !save.eco && R.fx < 2) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4 + 0.18 * Math.sin(R.t * 1.7) + 0.08 * Math.sin(R.t * 4.3); const sw = Math.floor(BW * 0.36), gy = snap(c * CHT + R.cam); ctx.drawImage(ch.glow, 0, 0, sw, ch.glow.height, 0, gy, sw * L, ch.glow.height * L); ctx.drawImage(ch.glow, BW - sw, 0, sw, ch.glow.height, (BW - sw) * L, gy, sw * L, ch.glow.height * L); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
  }
  for (const [c] of chunks) if (c < c0 - 2 || c > c1 + 2) chunks.delete(c);
  runHooks('floor', ctx);   // what lies on the ground under the trees and the gates (features/survival.js)
  for (let c = c0; c <= c1 + 1; c++) {   // tall things of the chunk below reach up into the screen
    let ch = chunks.get(c); if (!ch) { ch = makeChunk(c); chunks.set(c, ch); }
    const y0 = c * CHT + R.cam; for (const d of ch.deco) { const y = y0 + d.y; if (y < -6 * P || y - d.f[3] * P > H) continue; drawThing(d, y); }
  }
}

// the boss's bar at the top; the side buttons move down below its fuse (html.bossing, ui/hud.css)
const bossUi = on => { if (on) $('toast').classList.remove('show'); $('bossHud').classList.toggle('hidden', !on); document.documentElement.classList.toggle('bossing', on); };
// ================================================================ waves: advance (scroll) → fight → advance ...
function startAdvance(dist, spd) { if (R.mode) return; R.phase = 'advance'; R.advLeft = dist; R.advSpd = spd; }   // an Arena run keeps the field: a march planned by the boss that has just fallen does not end it
function startWave() {
  R.phase = 'fight'; R.waveT = 0;
  // every so often a horde: twice the crowd, each one frailer, pouring in fast
  // the crowd grows with the stage: ~12 at the start, ~25 by stage 15; hordes (1 in 4) bring 30-60 frail ones
  R.horde = save.stage >= 2 && Math.random() < TUNE.hordeChance;
  const cw = crowd();   // step 1 .. 5 of the stage: x1 .. x2.2
  R.toSpawn = R.horde ? Math.round((28 + Math.min(48, Math.floor(save.stage * 1.6)) + Math.floor(Math.random() * 10)) * (1 + 0.2 * (save.sub - 1) * crowdRamp()))
    : Math.round((Math.min(Math.round(TUNE.waveBase), 9 + save.stage) + Math.floor(Math.random() * 4) + Math.min(Math.round(TUNE.waveMax), Math.floor(save.stage * TUNE.waveGrow))) * cw);
  R.spawnT = 0.1; R.eliteN = 0;
  if (R.horde) { banner2('SÜRÜ!'); sfx('elite', 0); R.shake = 3; }
  if (save.stage >= 2 && Math.random() < ((save.boost && save.boost.treasureEnd > now() ? 0.2 : 0.05) + modAdd('treasure')) * clamp(R.toSpawn / 12, 1, 2)) setTimeout(spawnTreasure, 1200);   // bigger waves a little more often, not in proportion (the waves grew x3)
}
function newBiomeAhead() {   // the next region starts just above the screen and scrolls in during the advance
  const CHT = CH * 16 * P;
  R.oldBio = chunkBio(Math.floor((H - R.cam) / CHT));
  R.bioEdge = Math.floor(-R.cam / CHT);
  const edgeY = R.bioEdge * CHT + R.cam;
  startAdvance(Math.max(200 * U, H * 0.8 - edgeY), 240 * U);
}

// ================================================================ combat
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// where an enemy walks to. Written into one shared point (read at once by the caller): no new object per enemy
// per frame
const GOAL = { x: 0, y: 0 };
function enemyGoal(e) {
  // stand distance adapts to the screen: on short screens enemies hold the middle of the field, not the HUD edge
  // depth: a big crowd stands in several ranks (each enemy keeps its own row), so a horde fills the field instead of
  // packing into one line in front of the squad
  const eb = enemyBox(), sq = R.sq, st = clamp((sq.y - eb.y0) * 0.6, 140 * U, STAND * U) + e.depth * Math.min(130 * U, Math.max(0, sq.y - eb.y0 - 150 * U) * 0.5), side = e.lane * F.pathW * 0.8;
  let gx = clamp(sq.x + F.dir.x * st + F.perp.x * side, eb.x0, eb.x1), gy = clamp(sq.y + F.dir.y * st + F.perp.y * side, eb.y0, eb.y1);
  if (hyp(gx - sq.x, gy - sq.y) < st * 0.85) {
    const dx = e.x - sq.x, dy = e.y - sq.y, d = hyp(dx, dy) || 1;
    gx = clamp(sq.x + dx / d * st, eb.x0, eb.x1); gy = clamp(sq.y + dy / d * st, eb.y0, eb.y1);
  }
  GOAL.x = gx; GOAL.y = gy; return GOAL;
}
function spawnEnemy(forceVr) {
  const b = biome(), type = pick(b.pool), d = EDEF[type];
  const big = R.toSpawn + aliveN() > 30, lane = R.horde || big ? rand(-0.62, 0.62) : rand(-0.45, 0.45);
  const x = clamp(W / 2 + lane * F.pathW * 1.1, 60 * U, W - 60 * U), y = 120 + rand(-20, 20) * U;
  const elite = !R.horde && save.stage >= 2 && (R.eliteN || 0) < 2 + save.sub && Math.random() < Math.min(TUNE.eliteMax, 0.08 + 0.004 * save.stage), hm = (R.horde ? 0.5 : 1);   // 10% early, 20% from stage 30, a few per wave at most
  if (elite) R.eliteN = (R.eliteN || 0) + 1;
  const ck = R.mode ? 1 : CROWD_HP(save.sub), cg = R.mode ? 1 : CROWD_GOLD(save.sub);   // the bigger the step's crowd, the frailer each one
  // variants (from stage 4): shield / splitter / healer / runner — they make weapon choice and target order matter
  const vr = forceVr === 'none' ? null : forceVr || !elite && !R.horde && save.stage >= 4 && Math.random() < Math.min(0.35, 0.15 + 0.005 * save.stage) ? pick(VARIANTS) : null, vd = vr ? VAR[vr] : null;
  const hp = enemyHp() * EHP * hm * ck * (d.hp || 1) * (elite ? 4 : 1) * (vd ? vd.hp : 1);
  R.en.push(mkEnemy({ id: R.nextId++, type, d, x, y, lane, hp, maxHp: hp, sp: 105 * U * (d.spd || 1) * (elite ? 0.8 : 1) * (vd ? vd.spd : 1), flash: 0, anim: rand(0, 1), knock: 0, kx: 0, ky: 0, kb: 0, age: 0,
    depth: big ? Math.pow(Math.random(), 1.4) : Math.random() * 0.25,
    ranged: !!d.ranged && vr !== 'runner', stopped: false, atk: rand(1.4, 2.6), wind: 0, dir: 'd', elite, sc: elite ? 1.5 : 1, gold: EGOLD * hm * cg * (d.hp || 1) * (elite ? 4 : 1) * (vd ? vd.gold : 1), vr, healT: rand(1, 2) }));
  if (elite) sfx('elite', 0, x);
  if (vr && !(save.varSeen || {})[vr]) { save.varSeen = save.varSeen || {}; save.varSeen[vr] = 1; toast(vd.tip); }
}
const VAR = {
  shield: { hp: 1.3, spd: 0.85, gold: 1.5, rim: '#8feff1', tip: 'Kalkanlı düşman: delen ve patlayan silahlar kalkanı aşar' },
  split: { hp: 1.1, spd: 1, gold: 0.8, rim: '#d3a2c0', tip: 'Bölünen düşman: ölünce ikiye ayrılır' },
  healer: { hp: 0.9, spd: 0.9, gold: 1.6, rim: '#a9d16a', tip: 'Şifacı: yanındakileri iyileştirir, önce onu vur!' },
  runner: { hp: 0.6, spd: 2.1, gold: 1.2, rim: '#ffe18d', tip: 'Koşucu: hızlı ama kırılgan' },
};
const VARIANTS = Object.keys(VAR);
// golden racoon: runs across the field, never attacks; catch it for gems and a shower of gold
function spawnTreasure(o) {   // o: another monster in its place (the New Year's snowman)
  if (R.boss || R.phase !== 'fight') return false;
  const fromL = Math.random() < 0.5, hp = enemyHp() * 5;
  R.en.push(mkEnemy({ id: R.nextId++, type: 'GoldRacoon', d: { runner: 1 }, x: fromL ? -20 : W + 20, y: rand(230, 320) * U + 40, lane: 0, hp, maxHp: hp, sp: 95 * U, vx: fromL ? 1 : -1,
    flash: 0, anim: 0, knock: 0, kx: 0, ky: 0, kb: 0, age: 0, ranged: false, stopped: false, atk: 9, wind: 0, dir: fromL ? 'r' : 'l', sc: 1, gold: 10, treasure: true, spark: 0, ...o }));
  if (!o) toast('Hazine canavarı! Kaçmadan yakala'); sfx('treasure', 0); return true;
}
// ex: a special fight (Kule floor) {key, hp, time, sub, rage, spd, sig} — does not touch stage progress
function startBoss(ex) {
  // R.reborn: the rebirth ceremony is playing (features/rebirth.js); R.mode: an Arena run; 'wait': the last boss is just falling
  if (R.boss || R.reborn || R.mode || (ex ? R.phase === 'wait' : !save.bossReady) || (R.sq && R.sq.ko > 0)) return false;
  const key = ex ? ex.key : bossKey(), bd = BOSSES[key];
  for (const e of R.en) { e.dead = true; puff(e.x, e.y, 1); }
  R.eb.length = 0; R.phase = 'fight'; R.toSpawn = 0;
  const p = along(F.A, 40 * U, 0), hp = ex ? ex.hp : bossHp();
  R.boss = { x: p.x, y: p.y, hp, maxHp: hp, t: ex ? ex.time : bossTime(), flash: 0, anim: 0, key, name: bd.name, col: bd.col, arrive: 0, leaving: 0, atkT: 1.6, seq: 0, tele: 0, teleK: '', burst: [], ex: ex || null, spd: ex && ex.spd || 1 };
  if (ex && ex.rage) R.boss.rage = true;
  $('bossImg').src = `assets/ui/boss_${key}.png`;
  bossUi(true); hushCall();   // SÜRÜ! of the wave that just began does not stand on the boss's card
  putT($('bossName'), bd.name); putW($('bossFuse'), '100%');
  const card = $('bossCard'); if (card) { card.querySelector('img').src = `assets/ui/boss_${key}.png`; card.querySelector('b').textContent = bd.name; card.querySelector('span').textContent = ex ? ex.sub : `${guardian() ? 'Bölge Muhafızı' : biome().name} · ${Math.round(bossTime())} saniye`; card.classList.remove('show'); void card.offsetWidth; card.classList.add('show'); cardUntil = performance.now() + 2300; requestAnimationFrame(() => fitTitle(card.querySelector('b'))); }
  sfx('boss', 0); R.shake = 5; uiKey = '';
  if (!ex && guardian()) R.boss.guard = true;   // the region's last boss: stronger, more time, more gems (its card says so)
  runHooks('bossStart', R.boss);
  return true;
}
// shared clean-up when a special fight ends (win or lose): back to the normal march
function endSpecial(b, won) {
  R.boss = null; R.eb.length = 0; bossUi(false); toastQ.length = 0; hushCall();
  for (const e of R.en) if (e.summoned && !e.dead) { e.dead = true; puff(e.x, e.y, 1); }
  if (won) { bossDie(b); for (let i = 0; i < 6; i++) setTimeout(() => boom(b.x + rand(-50, 50) * U, b.y - rand(10, bossH(b) * 0.8), 1), i * 110); R.stop = 0.15; R.cheerT = 2; sfx('win', 0); }
  else { b.dash = b.leap = b.mv = null; b.z = b.veil = 0; b.leaving = 0.01; b.party = 2.2; b.act = { k: 'party', t: 0, dur: 2.2 }; b.tele = 0; R.leavingBoss = b; sfx('fail', 0); }
  R.phase = 'wait'; uiKey = '';
  try { b.ex.done(won, b); } catch (e) { console.error(e); }
  setTimeout(() => { if (!R.boss) startAdvance(160 * U, 110 * U); }, won ? 1100 : 600);
}
const bossH = b => frameH(`b_${b.key}_0`);
// Where a boss stands: 352 steps down the road, or lower when its head would be behind the top bar. A camera hole pushes that
// bar down, and in December 2026 most phones hid the faces of the tall ones (Raiden, Orochi, the dragon) behind it.
// BOSS_AIR: rows of the picture that are empty over the head while it stands (tools/tests/bossroom.js compares them)
const BOSS_AIR = { TenguRed: 25, GiantSlime2: 23, TenguBlue: 18, DemonCyclop: 10, Kyubi: 8, GiantFrog: 7, GiantBamboo: 5, GiantRacoon: 4, GiantRacoonGold: 4, GiantSpirit: 3, GiantFlam: 3, Heike: 2, Daruma: 2, Ryu: 2, Lotus: 1 };
const bossTall = b => bossH(b) - (BOSS_AIR[b.key] || 0) * P, uiZoom = () => (window.SS && window.SS.uz) || 1;
const bossFoot = b => { if (b.sink === undefined) b.sink = Math.max(0, lidNow() + 6 * P + bossTall(b) - F.A.y - 352 * U); return F.A.y + 352 * U + b.sink; };
// Words of a boss fight stand at its feet, not over its face, one at a time: the boss's own (features/story.js), the news,
// the big calls (rage, a weapon's special move), which send the other two aside
// feet(h, foot): where a text of height h begins; on a short screen it moves up a little, clear of the squad's health bar
const feet = (h, foot = bossFoot(R.boss)) => { const z = uiZoom(), L0 = R.heroes[0]; return Math.round(Math.max(foot / z + 5, Math.min(foot / z + 14, (L0 ? L0.y - 34 * P : H) / z - h))); };
// the beaten boss does not just vanish: it blinks white and shudders through the hit-stop, then swells, bleaches
// and fades upward while the explosions go off (drawn by render, timed in game seconds)
function bossDie(b) { if (b) R.bossDie = { key: b.key, x: b.x, y: b.y - (b.z || 0), anim: b.anim || 0, t: 0 }; }

// ================================================================ boss acting
// Over the pack's frames every boss acts: it grooves to the zone's song all fight, breaks into its own dance every few
// attacks (a free hit window, with music notes), roars after landing, crouches before an attack and springs out of it,
// wobbles like jelly when hit hard, puffs up in rage, spins into phase two, sweats when nearly beaten, and when it wins
// it dances a victory dance before it leaves. Each boss has its own dance (DANCE); the pose is a transform around its
// feet, worked out per frame from the beat (beatNow) and the boss's state.
const DANCE = { GiantSlime2: 'jelly', GiantFrog: 'hop', GiantBamboo: 'sway', GiantRacoon: 'stomp', DemonCyclop: 'spin',
  GiantRacoonGold: 'strut', GiantSpirit: 'float', TenguBlue: 'glide', GiantFlam: 'flame', TenguRed: 'headbang',
  Daruma: 'rock', Kyubi: 'sway', Heike: 'strut', Kraken: 'jelly', Nekomata: 'glide', Hortlak: 'swing', Orochi: 'sway', Lotus: 'jelly', Ryu: 'float', Raiden: 'stomp' };
// choreography for a dance break (one step per beat, then again from the top): 'sig' = the boss's own move,
// L / R = a side step leaning that way, spin = a full turn, hop = a big jump, pose = the finishing freeze
const ROUTINE = {
  GiantSlime2: ['sig', 'L', 'R', 'pose'], GiantFrog: ['hop', 'hop', 'spin', 'pose'], GiantBamboo: ['sig', 'L', 'R', 'pose'],
  GiantRacoon: ['sig', 'sig', 'sig', 'pose'], DemonCyclop: ['hop', 'spin', 'hop', 'pose'], GiantRacoonGold: ['L', 'R', 'spin', 'pose'],
  GiantSpirit: ['sig', 'spin', 'sig', 'pose'], TenguBlue: ['sig', 'sig', 'spin', 'pose'], GiantFlam: ['sig', 'hop', 'sig', 'pose'],
  TenguRed: ['sig', 'sig', 'spin', 'pose'],
  Daruma: ['sig', 'sig', 'hop', 'pose'], Kyubi: ['L', 'R', 'hop', 'pose'], Heike: ['L', 'L', 'R', 'pose'], Kraken: ['sig', 'L', 'R', 'pose'], Nekomata: ['sig', 'sig', 'spin', 'pose'],
  Hortlak: ['sig', 'spin', 'sig', 'pose'], Orochi: ['sig', 'L', 'R', 'pose'], Lotus: ['sig', 'sig', 'hop', 'pose'], Ryu: ['sig', 'L', 'R', 'pose'], Raiden: ['sig', 'sig', 'sig', 'pose'],
};
function beatNow() {
  const c = beatClock(); let spb = c.spb; if (c.bpm > 125) spb *= 2;   // fast songs: one dance step every other beat
  const t = AC && AC.state === 'running' ? c.t : R.t, x = t / spb, n = Math.floor(x);
  return { n, p: x - n, spb };
}
// a pose: dx / dy (CSS px), sx / sy (scale), rot (a lean, drawn as a pixel shear: top rows slide, the feet stay),
// wave(v) = extra sideways shift in art pixels for the row at height v (0 top .. 1 feet): the body bends
function dancePose(style, p, n, A) {
  const s = Math.sin, PI = Math.PI, bump = Math.abs(s(PI * p)), land = Math.max(0, 1 - p * 5), T = R.t, o = { dx: 0, dy: 0, sx: 1, sy: 1, rot: 0, wave: null };
  switch (style) {
    case 'jelly': o.dy = -5 * P * A * bump; o.sx = 1 + 0.13 * A * Math.cos(2 * PI * p); o.sy = 1 - 0.13 * A * Math.cos(2 * PI * p); o.wave = v => 2.6 * A * s(2 * PI * p + v * 5); break;   // a ripple runs through the jelly
    case 'hop': o.dy = -11 * P * A * bump; o.sx = 1 + 0.16 * A * land - 0.05 * A * bump; o.sy = 1 - 0.16 * A * land + 0.08 * A * bump; break;
    case 'sway': { const w = s(PI * (n + p)); o.rot = 0.08 * A * w; o.dx = 4 * P * A * w; o.dy = -2 * P * A * bump; o.wave = v => 7 * A * w * (1 - v) * (1 - v); break; }   // the crown bends further than the trunk
    case 'stomp': { const side = n % 2 ? 1 : -1; o.rot = 0.1 * A * side * (1 - p); o.dy = -5 * P * A * s(PI * Math.min(1, p * 1.4)); o.sx = 1 + 0.14 * A * land; o.sy = 1 - 0.12 * A * land; break; }
    case 'spin': o.dy = -6 * P * A * bump; o.sx = 1 + 0.08 * A * land; o.sy = 1 - 0.08 * A * land; break;
    case 'strut': { const w = s(PI * (n + p)); o.rot = 0.1 * A * w; o.dx = 6 * P * A * w; o.dy = -3 * P * A * bump; if (n % 4 >= 2 && A >= 0.9) o.sx = -1; break; }
    case 'float': { const w = s(PI * (n + p) / 2); o.dy = -7 * P * A * (0.5 + 0.5 * w); o.rot = 0.05 * A * s(PI * (n + p)); o.sx = o.sy = 1 + 0.04 * A * w; o.wave = v => 3.2 * A * s(T * 5 + v * 6) * v * v; break; }   // the ghost's tail waves
    case 'glide': { const w = s(PI * (n + p) / 2), v0 = Math.cos(PI * (n + p) / 2); o.dx = 12 * P * A * w; o.dy = -2 * P * A * bump; if (A >= 0.9) o.sx = v0 > 0 ? -1 : 1; o.wave = v => 1.4 * A * s(T * 7 + v * 4); break; }   // moonwalk: faces away from the slide
    case 'flame': { const f = Math.abs(s(2 * PI * p)); o.sy = 1 + 0.16 * A * f; o.sx = 1 - 0.08 * A * f; o.dy = -2 * P * A * bump; o.wave = v => (1 + 2.4 * A) * s(T * 13 + v * 9) * (1 - v); break; }   // flames lick at the top
    case 'rock': { const w = s(PI * (n + p)); o.rot = 0.24 * A * w; o.dx = 6 * P * A * w; o.dy = -1.5 * P * A * bump; break; }   // a doll that cannot fall over
    case 'swing': { const w = s(PI * (n + p)); o.dy = -3 * P * A * bump; o.wave = v => 7 * A * w * v * v; break; }   // hangs from its cord: the foot swings
    case 'headbang': { const k = (1 - p) * (1 - p); o.rot = 0.18 * A * k; o.dy = 4 * P * A * k; o.sx = 1 + 0.1 * A * k; o.sy = 1 - 0.08 * A * k; break; }
  }
  return o;
}
// one step of a routine on top of the boss's own style
function stepPose(step, style, p, n, A) {
  const s = Math.sin, PI = Math.PI, bump = Math.abs(s(PI * p)), land = Math.max(0, 1 - p * 5), ease = 1 - (1 - p) * (1 - p);
  if (step === 'sig') return dancePose(style, p, n, A);
  const o = dancePose(style, p, n, A * 0.35);   // the style still shimmers under every step
  if (step === 'L' || step === 'R') { const d = step === 'L' ? -1 : 1; o.dx += d * 9 * P * A * s(PI * ease * 0.5); o.rot += d * 0.14 * A * s(PI * p); o.dy -= 4 * P * A * bump; o.sx *= 1 + 0.08 * A * land; o.sy *= 1 - 0.08 * A * land; }
  else if (step === 'spin') { o.sx *= Math.cos(2 * PI * ease); o.dy -= 8 * P * A * bump; }
  else if (step === 'hop') { o.dy -= 16 * P * A * bump; o.sx *= 1 + 0.18 * A * land - 0.06 * A * bump; o.sy *= 1 - 0.18 * A * land + 0.1 * A * bump; }
  else if (step === 'pose') { const k = Math.min(1, p * 6); o.sx *= 1 - 0.06 * k; o.sy *= 1 + 0.12 * k; o.dy -= 5 * P * k; o.rot = 0; o.wave = null; o.posed = true; }   // the freeze
  return o;
}
const dancing = b => b.act && ((b.act.k === 'intro' && b.act.t > 0.5) || b.act.k === 'break' || b.act.k === 'party');
function bossPose(b) {
  const bt = beatNow(), act = b.act, style = DANCE[b.key] || 'jelly';
  let A = 0.22;   // a light groove all fight long
  if (b.arrive < 1) A = 0.5;   // marching in
  if (dancing(b)) A = act.k === 'party' ? 1.5 : act.k === 'break' ? 1.35 : 1.15;   // the real dance: big moves
  if (b.tele > 0 || b.dash || b.leap || b.mv || save.eco) A = save.eco ? 0 : A * 0.2;
  let o;
  if (dancing(b) && !save.eco) {   // follow the routine: one step per beat from where the dance began
    if (act.n0 === undefined) act.n0 = bt.n;
    const rt = ROUTINE[b.key] || ['sig', 'sig', 'spin', 'pose'], i = bt.n - act.n0;
    o = stepPose(rt[((i % rt.length) + rt.length) % rt.length], style, bt.p, bt.n, A); o.step = i;
  } else o = dancePose(style, bt.p, bt.n, A);
  if (act && act.k === 'intro' && act.t < 0.5) { const k = Math.sin(Math.PI * act.t / 0.5); o.sx *= 1 + 0.16 * k; o.sy *= 1 + 0.2 * k; o.dx += rand(-1.5, 1.5) * P * k; }   // the roar
  if (act && act.k === 'angry') { const k = 1 - act.t / act.dur; o.sx *= 1 + 0.12 * k; o.sy *= 1 + 0.12 * k; o.dx += rand(-2, 2) * P * k; }   // rage: swell and tremble
  if (act && act.k === 'turn') { const k = act.t / act.dur; o.sx *= Math.cos(6 * Math.PI * k); o.dy -= 12 * P * Math.sin(Math.PI * k); }   // phase two: three turns in the air
  if (b.tele > 0 && b.teleMax) { const k = 1 - b.tele / b.teleMax; o.sx *= 1 + 0.1 * k; o.sy *= 1 - 0.12 * k; o.dx += rand(-0.6, 0.6) * P * k; }   // wind-up: crouch
  if (b.rel > 0) { const k = b.rel / 0.25; o.sx *= 1 - 0.08 * k; o.sy *= 1 + 0.16 * k; }   // ...and spring out
  if (b.dash) { const k = b.dash.t < 0.55 ? 1 : 0.4; o.sx *= 1 - 0.08 * k; o.sy *= 1 + 0.12 * k; }   // stretched in the rush
  if (b.land > 0) { const k = b.land / 0.3; o.sx *= 1 + 0.2 * k; o.sy *= 1 - 0.18 * k; }   // landing from a leap
  if (b.wob > 0) { const w = Math.sin(R.t * 42) * b.wob, w0 = o.wave; o.sx *= 1 + 0.08 * w; o.sy *= 1 - 0.08 * w; o.wave = v => (w0 ? w0(v) : 0) + 2.5 * b.wob * Math.sin(R.t * 42 + v * 7); }   // jelly ripple after a hard hit
  if (b.hp < b.maxHp * 0.2 && !b.leaving && !b.party) o.dx += Math.sin(R.t * 60) * P * 0.5;   // nearly beaten: nervous
  return o;
}
// a boss frame drawn in 2-art-pixel strips, each slid sideways by the pose's lean (a shear: the feet stay, the top
// leans, pixels stay square) plus its wave: the body bends instead of the whole picture tilting
function sprBend(name, x, y, tint, lean, wave) {
  const f = AF[name]; if (!f) return;
  if (!lean && !wave) { spr(name, x, y, 1, 0.5, 1, false, 0, tint); return; }
  const src = tint ? tinted(name, tint) : atlasImg, sx = tint ? 0 : f[0], sy = tint ? 0 : f[1], w = f[2], h = f[3];
  for (let r = 0; r < h; r += 2) {
    const hh = Math.min(2, h - r), v = (r + hh / 2) / h, off = Math.round(lean * (1 - v) + (wave ? wave(v) : 0)) * P;
    ctx.drawImage(src, sx, sy + r, w, hh, snap(x - w * P / 2 + off), snap(y - h * P + r * P), w * P, hh * P);
  }
}
function outlineBend(name, x, y, col, a, lean, wave) {
  const ga = ctx.globalAlpha; ctx.globalAlpha = ga * a;
  for (const [ox, oy] of [[-P, 0], [P, 0], [0, -P], [0, P]]) sprBend(name, x + ox, y + oy, col, lean, wave);
  ctx.globalAlpha = ga;
}
// per-frame acting timers, the beat-driven notes and the sweat drops
function bossActs(b, dt) {
  if (b.act) { b.act.t += dt; if (b.act.t >= b.act.dur) b.act = null; }
  if (b.wob > 0) b.wob = Math.max(0, b.wob - dt * 2.2);
  if (b.rel > 0) b.rel -= dt; if (b.land > 0) b.land -= dt;
  const bt = beatNow(), dz = dancing(b) && !save.eco;
  if (dz && b.act.n0 === undefined) b.act.n0 = bt.n;
  const rt = ROUTINE[b.key] || ['sig'], step = dz ? rt[(((bt.n - b.act.n0) % rt.length) + rt.length) % rt.length] : '';
  if (bt.n !== b.beat) {
    b.beat = bt.n;
    if (dz) {
      const px = b.x + (b.pose ? b.pose.dx : 0), mid = b.y - bossH(b) * 0.5;
      if (step === 'pose') {   // the finishing freeze: a flash of light, stars, a small camera punch
        vfx('burst', b.act.k === 'party' ? 'magic' : 'gold', px, mid, 1.2, 0.35); vfx('ring', 'gold', px, b.y - 2 * P, 1.4, 0.4);
        for (let i = 0; i < 3; i++) emote(b, b.act.k === 'party' ? 'heart' : 'star');
        if (R.boss === b) { R.kickY = -2 * P; R.flash = Math.max(R.flash, 0.08); }
      } else emote(b, b.act.k === 'party' && bt.n % 2 ? 'heart' : 'note');
      if (step === 'hop' || (step === 'sig' && (DANCE[b.key] === 'stomp' || DANCE[b.key] === 'hop'))) {   // feet hit the floor: dust both sides
        puff(px - 18 * U, b.y, 1); puff(px + 18 * U, b.y, 1);
        if (DANCE[b.key] === 'stomp' && R.boss === b) R.shake = Math.max(R.shake, 2);
      }
    }
  }
  // afterimages: while spinning, rushing or leaping, leave a fading silhouette every few hundredths of a second
  b.ghosts = (b.ghosts || []).filter(g => (g.life -= dt) > 0);
  if (!save.eco && (b.dash || b.leap || b.mv || step === 'spin' || (b.act && b.act.k === 'turn')) && (b.ghT = (b.ghT || 0) - dt) <= 0 && b.pose) {
    b.ghT = 0.05; const ps = b.pose;
    b.ghosts.push({ name: bossPic(b), x: b.x + ps.dx, y: b.y - (b.z || 0) + ps.dy, sx: ps.sx, sy: ps.sy, life: 0.26, col: b.rage ? '#ff9aa0' : '#fce2ca' });
    if (b.ghosts.length > 6) b.ghosts.shift();
  }
  if (b.hp < b.maxHp * 0.25 && !b.party && !b.leaving) { b.sweatT = (b.sweatT || 0) - dt; if (b.sweatT <= 0) { b.sweatT = 1.3; emote(b, 'sweat'); } }
}
function emote(b, k) {
  if (!R.emos || R.emos.length > 24 || save.eco) return;
  const top = b.y - (b.z || 0) - bossH(b) * 0.9;
  R.emos.push({ k, x: b.x + rand(-22, 22) * U, y: top + rand(-6, 6) * U, vx: rand(-16, 16) * U, vy: (k === 'anger' ? -8 : k === 'sweat' ? 18 : rand(-58, -38)) * U, life: k === 'anger' ? 1.1 : 1.2, max: k === 'anger' ? 1.1 : 1.2 });
}
// little pixel icons drawn with an ink rim: music note, anger mark, sweat drop, star (the heart comes from the pack)
const EMO = {
  note: ['...yy', '...yy', '...y.', '...y.', '.yyy.', 'yyyy.', '.yy..'],
  anger: ['rr.rr', 'r...r', '.....', 'r...r', 'rr.rr'],
  sweat: ['..b..', '.bbb.', 'bbwbb', 'bbbbb', '.bbb.'],
  star: ['..y..', '.yyy.', 'yyyyy', '.yyy.', '.y.y.'],
};
const EMOC = { y: '#ffe18d', r: '#e0394c', b: '#8feff1', w: '#ffffff' };
function drawEmo(k, x, y) {
  if (k === 'heart') { spr('heart', x, y, 1, 0.5, 0.5); return; }
  const m = EMO[k]; if (!m) return;
  const q = P, w = m[0].length * q, h = m.length * q, x0 = snap(x - w / 2), y0 = snap(y - h / 2);
  for (let j = 0; j < m.length; j++) for (let i = 0; i < m[j].length; i++) if (m[j][i] !== '.') prect(x0 + (i - 1) * q, y0 + (j - 1) * q, 3 * q, 3 * q, INK);
  for (let j = 0; j < m.length; j++) for (let i = 0; i < m[j].length; i++) { const c = m[j][i]; if (c !== '.') prect(x0 + i * q, y0 + j * q, q, q, EMOC[c]); }
}
function bossWin() {
  if (R.boss && R.boss.ex) return endSpecial(R.boss, true);
  const left = R.boss ? clamp(R.boss.t / bossTime(), 0, 1) : 0; ddaAfterBoss(true, left); R.lastLeft = left;
  const b = R.boss; R.boss = null; R.eb.length = 0; bossDie(b); toastQ.length = 0; $('toast').classList.remove('show');   // tips of the fight are stale now, the one on screen too
  for (const e of R.en) if (e.summoned && !e.dead) { e.dead = true; puff(e.x, e.y, 1); }
  hushCall(); lootOpen();
  runHooks('bossWin', b);
  for (let i = 0; i < 5; i++) setTimeout(() => boom(b.x + (i % 2 ? 1 : -1) * rand(14, 60) * U, b.y - rand(10, bossH(b) * 0.8), 1), 420 + i * 100);   // after the cut has been seen
  // gems only for a stage beaten for the first time (replaying after a rebirth pays gold, not gems)
  const first = save.stage >= (save.best || 1), gems = first ? Math.round((3 + Math.floor(save.stage / 4)) * (guardian() ? 1.5 : 1)) : 0, cash = reward() * 25 * moneyMul() * (guardian() ? 1.5 : 1);   // the region guardian pays half as much again
  save.gems += gems; addMoney(cash, b.x, b.y - bossH(b) / 2, 16);
  if (gems) lootAdd('gem', `+${gems}`, 'gems'); lootAdd('coin', `+${fmt(cash)}`);
  setTimeout(() => giveScroll(first ? 2 : 1), 700);
  setTimeout(() => { const mon = window.SS && window.SS.mon; if (mon) mon.bossReward(gems); }, 1400);
  R.bossFails = 0; R.stop = 0.32; R.cheerT = 2; R.flash = 0.35; R.shake = 8;   // the kill blow freezes for a beat
  save.stage++; save.sub = 1; save.kills = 0; save.bossReady = false; save.best = Math.max(save.best, save.stage);
  bossUi(false);
  banner('ZAFER!', `${canvasT('Bölüm ' + (save.stage - 1))} ✓`, 'win'); sfx('win', 0);
  persist();
  setTimeout(() => { newBiomeAhead(); musicUpdate(); }, 1100);
  if ((save.stage - 1) % REGION === 0) setTimeout(regionCardSoon, 3600);   // a new region scrolls in: named once the card pick is done
  R.phase = 'wait';
}
function regionCardSoon(n = 0) { if (R.mode || document.querySelector('.pk-ov') && n < 60) { setTimeout(() => regionCardSoon(R.mode ? 0 : n + 1), 300); return; } regionCard(); }
// ---------------- victory strip: what a won boss gives, in one row under the banner, item by item (it used to
// arrive as five separate notes and cards). Systems add to it with SS.loot(icon, text) while it is open (3.4 s);
// an id updates an item in place (the free x2 doubles the gem item).
let loot = null, lootTm = 0;
function lootOpen() {
  const box = $('loot'); if (!box) return; box.innerHTML = ''; box.className = 'show'; loot = box;
  clearTimeout(lootTm); lootTm = setTimeout(() => { box.classList.replace('show', 'out'); loot = null; }, 3400);
}
function lootAdd(icon, text, id) {
  if (!loot) return false;
  let c = id && loot.querySelector(`[data-id="${id}"]`);
  if (c) { c.querySelector('span').textContent = text; c.classList.remove('up'); void c.offsetWidth; c.classList.add('up'); return true; }
  c = el(`<div class="lt"><img src="assets/ui/${icon}.png" alt=""><span></span></div>`); c.querySelector('span').textContent = text;
  if (id) c.dataset.id = id; c.style.animationDelay = (loot.children.length * 0.09) + 's'; loot.appendChild(c);
  requestAnimationFrame(() => { if (loot && loot.offsetTop + loot.offsetHeight > dockY / uiZoom() - 3) loot.classList.add('sm'); });   // a long list on a short screen: smaller plates, so that it ends above the cards
  return true;
}
function regionCard() {
  const b = biome(), n = regionNo(), a = save.stage, z = a + REGION - 1;
  banner(b.name.toLocaleUpperCase('tr'), `${n}. Bölge · Bölüm ${a}-${z}`, 'region'); sfx('stage', 0); runHooks('region');
}
// The player leaves the stage's boss for another fight (the Arena, a floor of the tower, the weekly boss) or for a rebirth: it
// goes off in a cloud of smoke and waits at the end of the road as before. Nothing is lost, nothing is counted. Until December
// 2026 those buttons only said "first finish this fight"; a player at a wall is in a boss fight most of the time, and to them
// the Arena did not work. A fight that has cost a try (b.ex) is fought to its end. True: the field is free
function bossAside() {
  const b = R.boss; if (!b) return true; if (b.ex) return false;
  for (const e of R.en) if (e.summoned && !e.dead) { e.dead = true; puff(e.x, e.y, 1); }
  for (let i = 0; i < 7; i++) puff(b.x + rand(-28, 28) * U, b.y - rand(0, bossH(b) * 0.85), 2);
  R.boss = R.leavingBoss = null; R.eb.length = 0; toastQ.length = 0; cardUntil = 0; hushCall(); bossUi(false); { const c = $('bossCard'); if (c) c.classList.remove('show'); }
  uiKey = ''; R.retryT = 6; startAdvance(160 * U, 110 * U); runHooks('bossAside', b);
  return true;
}
function bossFail() {
  const b = R.boss; if (!b) return;
  if (b.ex) return endSpecial(b, false);
  for (const e of R.en) if (e.summoned && !e.dead) { e.dead = true; puff(e.x, e.y, 1); }
  b.dash = b.leap = b.mv = null; b.z = b.veil = 0;
  b.leaving = 0.01; b.party = 2.2; b.act = { k: 'party', t: 0, dur: 2.2 }; b.tele = 0; R.boss = null; R.leavingBoss = b; R.eb.length = 0; toastQ.length = 0; hushCall();
  bossUi(false);
  const left = Math.max(1, Math.round(b.hp / b.maxHp * 100));
  ddaAfterBoss(false, 0); R.lastLeft = 0;
  banner('BOSS KAÇTI!', `Canı %${left} kaldı · güçlen, tekrar dene`); sfx('fail', 0);
  R.retryT = 12; startAdvance(160 * U, 110 * U);
  R.bossFails++; runHooks('bossFail', b);
  setTimeout(() => bossTip(left), 2300);
  uiKey = '';
}
// after a lost boss: point at the one thing that helps most right now (a weapon the gems already pay for, a ninja the
// gold pays for, a rebirth) and make its button bounce, so the wall is never a mystery
// after a lost boss: point at the one purchase that helps most. The button keeps a gold ring until it is tapped
// (or 25 s pass); the same tip is not written again for 2 minutes (it used to repeat after every lost fight).
const tipAt = {};
function bossTip(left) {
  const SSx = window.SS, can = k => !SSx || !SSx.unlocked || SSx.unlocked(k);
  const ring = sel => {
    for (const x of document.querySelectorAll('.boss-hint')) x.classList.remove('boss-hint');
    const e = document.querySelector(sel); if (!e) return;
    e.classList.add('boss-hint'); const off = () => e.classList.remove('boss-hint');
    e.addEventListener('pointerdown', off, { once: true }); setTimeout(off, 25000);
  };
  const say = (k, t) => { if (performance.now() - (tipAt[k] || -1e9) > 120000) { tipAt[k] = performance.now(); toast(t); } };
  const nx = save.wbest + 1;
  if (can('guns') && nx < LINE_N && save.gems >= GUNS[nx].cost) { say('gun', `İpucu: ${GUNS[nx].name} alabilirsin (x${GUNS[nx].mult} hasar)!`); ring('[data-open="guns"]'); }
  else if (can('team') && save.team < TEAM.length && teamOpen(save.team) && save.money >= teamCost(save.team)) { say('team', 'İpucu: Takıma yeni bir ninja katabilirsin!'); ring('[data-open="team"]'); }
  else if (R.bossFails >= 2 && rebirthGain() > 0) { say('reb', 'İpucu: Doğuş ile kalıcı güç kazan!'); ring('[data-open="rebirth"]'); }
  else { if (left <= 20) say('near', 'Çok yaklaştın! Birkaç yükseltme yeter.'); if (save.money >= COST.power(save.lv.power)) ring('.ucard[data-up="power"]'); }
}
function damage(target, dmg, crit, isBoss) {
  if (target.dead) return;
  if (isBoss) dmg *= modMul('boss');
  target.hp -= dmg; target.hitAt = R.t;
  if (!(target.flashCd > 0)) { target.flash = 0.05; target.flashCd = 0.16; }   // blink, not a white glow under constant fire
  if (crit) target.sqT = 0.1;
  if (isBoss) target.wob = Math.min(1, (target.wob || 0) + (crit ? 0.45 : 0.08));
  if (!isBoss && target.y > enemyBox().y0 + 50 * U) { const dx = target.x - R.sq.x, dy = target.y - R.sq.y, d = Math.hypot(dx, dy) || 1; target.kx = dx / d; target.ky = dy / d; target.knock = Math.max(target.knock || 0, (crit ? 7 : 2) * U); }
  const top = isBoss ? Math.min(bossTall(target), target.y - lid - 23 * U - 5 * P) : 18 * P * (target.sc || 1);   // a boss: over its head, but never so high that the number would rise behind the top bar
  // one number per target that adds up and pops, instead of a pile of separate numbers; crits stay their own
  const tx = !crit && target.dmgT && target.dmgT.life > target.dmgT.max - 0.35 && R.txt.includes(target.dmgT) ? target.dmgT : null;
  if (tx) { tx.v += dmg; tx.s = tx.d = num(fmt(tx.v)); tx.w = textW(tx.d, 0.5); tx.pop = 0.09; tx.life = tx.max; const x = target.x + tx.dx, y = target.y - top - 2 * U; if (!crowded(tx, x, y)) { tx.x = x; tx.y = y; } }
  else if (crit || isBoss || (R.hd || 0) < 14) { const t = addText(target.x + rand(-14, 14) * U, target.y - top - 2 * U + rand(-6, 6) * U, fmt(dmg), crit ? 'crit' : 'dmg'); if (t && !crit) { t.v = dmg; t.dx = t.x - target.x; target.dmgT = t; } }   // a dense fight shows only crits and boss hits
  if (target.hp <= 0) { if (isBoss) bossWin(); else kill(target); }
}
function kill(e) {
  e.dead = true;
  if (e.vr === 'split' && !e.half) for (const s of [-1, 1]) {
    const hp = e.maxHp * 0.35; R.en.push(mkEnemy({ ...e, id: R.nextId++, dead: false, half: true, vr: null, x: e.x + s * 14 * U, y: e.y + rand(-4, 4) * U, hp, maxHp: hp, sc: 1, gold: e.gold * 0.3, flash: 0.1, age: 0.2, kx: s, ky: 0, knock: 10 * U, pend: 0 }));
    puff(e.x + s * 14 * U, e.y, 1);
  }
  if (R.corpses.length < 14) { const fly = e.d && e.d.fly; R.corpses.push({ n: `m_${e.type}_${e.dir}${Math.floor(e.anim * 8) % 4}`, x: e.x, y: e.y - (fly ? 5 * P : 0), sc: e.sc || 1, t: 0, id: e.id }); }
  const prize = e.treasure; if (e.toll) e.treasure = false;   // the New Year's snowman pays like a treasure monster, but what is asked about treasure does not count him
  runHooks('kill', e); e.treasure = prize;
  puff(e.x, e.y, e.elite ? 3 : 2); bits(e.x, e.y - 8 * P, biome().bits, e.elite ? 7 : 4);
  R.combo = R.comboT > 0 ? R.combo + 1 : 0; R.comboT = 1.5; R.comboPop = 0.18;
  addMoney(reward() * 0.5 * (e.gold || 1) * moneyMul() * goldK() * (1 + Math.min(R.combo, 50) * 0.01), e.x, e.y - 10 * P, e.treasure ? 14 : e.elite ? 6 : 2);
  // hordes reach x10 every wave: only real streaks are called out
  if (R.combo === 25 || R.combo === 50 || (R.combo > 50 && R.combo % 100 === 0)) { banner2(`KOMBO x${R.combo}!`); sfx('bonus', 0); R.shake = Math.max(R.shake, 3); for (const h of R.heroes) vfx('burst', 'gold', h.x, h.y - 10 * P, 0.5, 0.3); }
  sfx('kill', 0, e.x, penta(R.combo % 10));
  if (e.elite || e.treasure) R.stop = 0.07;
  if (e.elite && Math.random() < 0.04) giveScroll(1, e.x, e.y - 24 * P);
  if (e.treasure) { const g = caps.take('treasure', 1 + (save.stage >= 25 ? 1 : 0)); if (g) { save.gems += g; addText(e.x, e.y - 30 * P, '+' + g, 'gem'); sfx('gem', 0); } fx('fx_circlew', e.x, e.y - 8 * P, 1, 0.3); }
  if (!R.boss && !save.bossReady && !R.mode) {
    save.kills++;
    if (save.kills >= killsNeed()) {
      if (save.sub < SUBS) { ddaStepDone(R.stepT || 0, save.sub); R.stepT = 0; save.sub++; save.kills = 0; stepFlash(); sfx('stage', 0); runHooks('stage'); }
      else { ddaStepDone(R.stepT || 0, save.sub); R.stepT = 0; save.kills = killsNeed(); save.bossReady = true; R.retryT = 0; }
    }
  }
}
function addMoney(v, x, y, n) {
  save.money += v; R.earned += v;
  goldText(x, y - 12 * U, v);
  for (let i = 0; i < n && R.coins.length < 60; i++) {
    const a = rand(-Math.PI * 0.85, -Math.PI * 0.15);
    R.coins.push({ x, y, vx: Math.cos(a) * rand(60, 170) * U, vy: Math.sin(a) * rand(140, 260) * U, t: 0, ph: rand(0, 4) });
  }
  sfx('coin');
}
const num = s => save.lang !== 'tr' && s.endsWith('Mr') ? canvasT(s) : s;   // milyar: each language's own letter
// Numbers do not stand on each other. A new one takes the first free place around its enemy (`SPOTS`, in its own widths
// and heights), free for as long as both are seen: each rises quickly at first and slowly later, so one born right under
// another would run into it (`rise`: how far a number still goes in the next s seconds). Without a free place a plain hit
// is not written at all; a crit, gold, gems and the squad's own wounds take the first place and the plain hits there go.
const SPOTS = [[0, 0], [0, -1.15], [-0.56, -0.3], [0.56, -0.3], [0, -2.3], [-0.56, -1.5], [0.56, -1.5], [0, -3.5], [-1.1, -0.6], [1.1, -0.6], [-0.7, -2.7], [0.7, -2.7], [0, -4.7], [-1.2, -1.9], [1.2, -1.9], [0, -5.9]], SPOTS_LOW = SPOTS.map(([a, b]) => [a, -b]), TSC = { crit: 0.75, gem: 1, fen: 0.75, bell: 0.75 }, TICO = { gem: ['gem_icon', 1], fen: ['lantern_icon', 1], bell: ['bell_icon', 1] };   // sizes of the numbers (0.5 when not named here) and the pictures before them
function rise(t, s) { const k = t.life / t.max, e = Math.max(0, k - s / t.max); return t.sp * (0.4 * s + 0.6 * t.max * (k * k * k - e * e * e)); }
function near(t, n, x, y) {   // does t come in the way of n standing at x, y?
  if (t === n || !(t.life > 0) || Math.abs(x - t.x) >= (n.w + t.w) / 2) return false;
  const hh = (n.h + t.h) / 2, s = Math.min(t.life, n.life), d0 = y - t.y, d1 = d0 - rise(n, s) + rise(t, s);
  return Math.min(d0, d1) < hh && Math.max(d0, d1) > -hh;
}
// what is drawn over the numbers and stands still: the streak counter, the squad's health, the buttons at the two sides, the top bar
const STILL = [0, 0, 0, 0, 0].map(() => ({ x: 0, y: 0, w: 0, h: 0, sp: 0, life: 0, max: 9 })), stand = (i, on, x, y, w, h) => { const b = STILL[i]; b.life = on ? 9 : 0; b.x = x; b.y = y; b.w = w; b.h = h; };
function standing() {
  const L0 = R.heroes[0], m = 35.5 * P;
  stand(0, R.combo >= 3 && R.comboT > 0, W - 52, comboY(), textW('x' + (R.combo + 1), 1.5), 14 * P);
  stand(1, L0 && (R.sq.showT > 0 || R.sq.hp < R.sq.maxHp), L0 ? clamp(L0.x, m / 2 + 3 * P, W - m / 2 - 3 * P) : 0, L0 ? L0.y - 29.5 * P : 0, m, 7 * P);
  for (let i = 0; i < 2; i++) { const r = sideRects[i]; if (r) stand(2 + i, 1, (r.left + r.right) / 2, (r.top + r.bottom) / 2, r.width, r.height); else STILL[2 + i].life = 0; }
  stand(4, lid > 0, W / 2, lid / 2, W * 2, lid);
}
function crowded(n, x, y) {
  if (x - n.w / 2 < 0 || x + n.w / 2 > W) return true;
  for (let i = 0; i < STILL.length; i++) if (near(STILL[i], n, x, y)) return true;
  for (let i = 0; i < R.txt.length; i++) if (near(R.txt[i], n, x, y)) return true;
  return false;
}
// gold won side by side at about the same time is one number that grows, not a pile of small ones
function goldText(x, y, v) {
  for (let i = R.txt.length - 1; i >= 0; i--) { const t = R.txt[i];
    if (t.kind !== 'money' || t.life < t.max - 0.45 || R.t - t.born > 1.1 || Math.abs(t.x - x) > 44 * U || Math.abs(t.y - y) > 30 * U) continue;
    t.v += v; t.s = fmt(t.v); t.d = '+' + num(t.s); t.w = textW(t.d, 0.5); t.pop = 0.09; t.life = Math.max(t.life, t.max * 0.8); return;
  }
  const t = addText(x, y, fmt(v), 'money'); if (t) t.v = v;
}
function addText(x, y, s, kind) {
  if (R.noText) return null;   // store screenshots: stills without number pop-ups (tools/store_shots.js)
  if (kind === 'dmg' && R.txt.length > 10) return null;
  if (kind === 'money' && R.txt.length > 14) { let c = 0; for (let i = 0; i < R.txt.length; i++) if (R.txt[i].kind === 'money') c++; if (c > 8) return null; }   // a horde's kills: a few gold numbers, not a wall of them
  if (kind === 'crit') { let c = 0; for (let i = 0; i < R.txt.length; i++) if (R.txt[i].kind === 'crit') c++; if (c > 2) return null; }
  if (kind === 'word') {   // a word, not a number: translated, at most two at once
    let c = 0; for (let i = 0; i < R.txt.length; i++) if (R.txt[i].kind === 'word') c++; if (c > 1) return null;
    s = canvasT(s) + '!';
  }
  if (R.txt.length > 50) R.txt.shift();
  const life = kind === 'money' ? 1.0 : kind === 'word' ? 0.95 : 0.7;
  const d = kind === 'crit' ? num(s) + '!' : kind === 'money' ? '+' + num(s) : num(s), sc = TSC[kind] || 0.5, ic = TICO[kind], f = ic && AF[ic[0]], iw = f ? (f[2] * ic[1] + 1) * P : 0,   // d: the text as drawn; iw: the room its picture takes
    w = kind === 'word' ? wordPic(s).width * P : textW(d, sc) + iw, h = kind === 'word' ? wordPic(s).height * P : Math.max(9 * sc, f ? f[3] * ic[1] : 0) * P;
  const t = { x, y, s, d, kind, w, h, iw, life, max: life, sp: (kind === 'money' ? 40 : 30) * U, born: R.t, pop: kind === 'crit' || kind === 'word' ? 0.14 : 0.09, v: 0, dx: 0, min: 0 };
  x = t.x = clamp(x, w / 2 + 2 * P, Math.max(w / 2 + 2 * P, W - w / 2 - 2 * P)); standing();   // never cut by the screen's edge
  const n = kind === 'dmg' ? 8 : SPOTS.length;   // the wider places are for what must be seen
  const S = y - lid < 40 * U ? SPOTS_LOW : SPOTS;   // close under the top bar there is no room above: beside and below instead
  let at = 0; while (at < n && crowded(t, x + S[at][0] * w, y + S[at][1] * h)) at++;
  if (at < n) { t.x += S[at][0] * w; t.y += S[at][1] * h; }
  else { if (kind === 'dmg') return null; for (let i = 0; i < R.txt.length; i++) if (R.txt[i].kind === 'dmg' && near(R.txt[i], t, x, y)) R.txt[i].life = 0; }
  t.min = t.y - h / 2 > lid ? lid + h / 2 + 1 : -1e9;   // it never rises behind the top bar
  R.txt.push(t); return t;
}
// particles: anim = pack fx sheet played once; bit = physical chip with gravity; float = drifting trail mote
const busy = () => Math.min(1, 12 / Math.max(1, R.bul.length)) * Math.min(1, 110 / Math.max(1, R.parts.length));
// Every enemy and every particle is built from one template with all fields in one order. Objects of many shapes
// made the hot loops fall back from optimised code again and again (V8 "wrong map" deopts) and slow code boxes every
// fractional number it computes - most of the garbage the phone had to sweep. Particles are also recycled.
const EN_DEF = { id: 0, type: '', d: null, x: 0, y: 0, lane: 0, hp: 0, maxHp: 0, sp: 0, flash: 0, anim: 0, knock: 0, kx: 0, ky: 0, kb: 0, age: 0,
  ranged: false, stopped: false, atk: 0, wind: 0, dir: 'd', elite: false, sc: 1, gold: 1, vr: null, healT: 0, summoned: false, treasure: false,
  vx: 0, spark: 0, dead: false, half: false, pend: 0, lw: 0, lunge: 0, rush: false, lt: 0, hitT: 0, dmg: 0, slow: 0, burn: 0, burnD: 0, burnT: 0, ven: 0, venS: 0, venD: 0,
  hl: 1, flashCd: 0, sqT: 0, dmgT: null, _rk: 0, flyY: 0, hitAt: -9, depth: 0, toll: 0 };
function mkEnemy(o) { return Object.assign(Object.assign({}, EN_DEF), o); }
const P_DEF = { k: '', a: '', f: '', x: 0, y: 0, vx: 0, vy: 0, s: 1, life: 0, max: 1, ay: 0.5, alpha: 0, flip: false, len: 0, ramp: null, add: false, r: 0, col: '', ref: null, ox: 0, oy: 0 };
const partPool = [];
function mkPart(o) { const p = partPool.pop() || Object.assign({}, P_DEF); Object.assign(p, P_DEF); return Object.assign(p, o); }
const K_PART = p => { if (p.life > 0) return true; if (partPool.length < 400) partPool.push(p); return false; };
function part(p) { if ((save.eco || R.fx >= 2) && p.k !== 'anim' && Math.random() < 0.6) return; if (p.k !== 'anim' && Math.random() > busy()) return; if (R.parts.length < 200) R.parts.push(mkPart(p)); }
let fxGate = 0;
const gate = (gap) => { if (R.t - fxGate < gap) return false; fxGate = R.t; return true; };
function puff(x, y, s = 1) { part({ k: 'anim', a: 'fx_smoke', x, y: y + 2 * P, s: s * 0.5, life: 0.4, max: 0.4, ay: 1, alpha: 0.85 }); }
function fx(a, x, y, s = 0.5, life = 0.25, ay = 0.5) { part({ k: 'anim', a, x, y, s, life, max: life, ay }); }
function bits(x, y, set, n) {
  const m = AN[set] || 1;
  for (let i = 0; i < n; i++) { const a = rand(-Math.PI * 0.9, -Math.PI * 0.1), s = rand(70, 200) * U; part({ k: 'bit', f: `${set}_${Math.floor(Math.random() * m)}`, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.45, 0.8), max: 0.8, flip: Math.random() < 0.5 }); }
}
function confetti(x, y, col, n) { bits(x, y, biome().bits, Math.min(8, n)); }
// small blasts (weapon splash, the Bombacı perk) happen many times a second late in the game: they stay small and
// light (a ring and a few embers, no smoke, a shake and a sound at most every few tenths of a second); only real
// explosions (s >= 1: boss blows, specials) get the smoke, the light flash and the full shake
function boom(x, y, s = 1) {
  const big = s >= 1;
  const burst = () => { if (R.parts.length < 192) R.parts.push(mkPart({ k: 'anim', a: 'sxc_fire', x, y, s: 1, life: 0.24, max: 0.24, ay: 0.5 })); };
  if (!big && R.t - (R.boomT || 0) < 0.1) { burst(); return; }
  if (!big) R.boomT = R.t;
  if (R.flashes && R.flashes.length < (big ? 12 : 4)) R.flashes.push({ x, y, r: 70 * s, life: 0.25, max: 0.25 });   // light flash (features/visuals.js)
  if (big) { vfx('ring', 'fire', x, y, s, 0.35); fx('fx_circle', x, y, s, 0.32); part({ k: 'anim', a: 'fx_smoke', x, y: y + 6 * P * s, s, life: 0.5, max: 0.5, ay: 1, alpha: 0.85 }); }
  else { burst(); fx('fx_circle', x, y, 1, 0.22); }   // small blasts: art-pixel burst and ring, no smoke
  bits(x, y, 'q_Fire', big ? 4 : 2);
  if (big) { R.shake = Math.max(R.shake, 4); sfx('boom'); }
  else if (R.t - (R.boomS || 0) > 0.3) { R.boomS = R.t; R.shake = Math.max(R.shake, 1.5); sfx('boom'); }
}
// ================================================================ projectile look (per weapon)
// A throw is drawn in layers, all on the art-pixel grid: a soft ground shadow (it flies at hand height), a crisp
// streak in hard colour bands, two afterimages of the projectile itself (speed and spin), an additive glow for
// energy weapons, the sprite, and a glint on steel. The release flash, the impact spark (aimed by the throw's
// direction) and the crit burst are hand-set pixel frames (tools/shotfx.py) shown at scale 1. A spent shuriken is
// knocked off spinning, a kunai or arrow stays in the enemy for a moment. Budgeted by R.fx and the hit density.
// ramp: streak colours, white-hot core first, darkest (edge) last; w: streak width at the head (art px, 1-3);
// len: streak length (CSS px at U=1); add: additive light (energy); motes: particles shed in flight (elements);
// pal: spark palette (tools/shotfx.py); ghost: afterimage colour; spent: after the last hit ('tumble' / 'stick');
// glint: steel shine; sparks: debris pixels on impact
const PSTYLE = {
  Shuriken:      { ramp: ['#ffffff', '#e6eeff', '#9fb3d6', '#56688f'], w: 2, len: 46, add: false, sparks: 3, sc: 1, pal: 'steel', ghost: '#cfdcf5', spent: 'tumble', glint: 1 },
  Kunai:         { ramp: ['#ffffff', '#cfe8ff', '#6fa8dc', '#2d4f8c'], w: 2, len: 70, add: false, sparks: 3, sc: 1.5, cut: 1, pal: 'steel', ghost: '#cfe8ff', spent: 'stick', glint: 1 },
  Arrow:         { ramp: ['#ffffff', '#fff1cc', '#d9b27a', '#7a4f1e'], w: 1, len: 64, add: false, sparks: 2, sc: 1.5, pal: 'wood', ghost: '#fff1cc', spent: 'stick' },
  BigKunai:      { ramp: ['#ffffff', '#f2d6f0', '#c98ae0', '#6b3fa0'], w: 3, len: 84, add: true, sparks: 4, sc: 0.75, pal: 'magic', ghost: '#e8c8f5', spent: 'stick', glint: 1 },
  ShurikenMagic: { ramp: ['#ffffff', '#ffe1f4', '#d3a2c0', '#8a5cf0'], w: 2, len: 56, add: true, motes: 'q_Spark', mp: 0.3, sparks: 4, sc: 1, pal: 'magic', ghost: '#ffd1f0' },
  IceSpike:      { ramp: ['#ffffff', '#d9fbff', '#8feff1', '#3b8fb0'], w: 2, len: 64, add: true, motes: 'q_Snow', mp: 0.3, sparks: 4, sc: 1.25, pal: 'ice', ghost: '#bdf2ff' },
  Fireball:      { ramp: ['#fff8d0', '#ffe18d', '#ff9554', '#d14b34', '#6b3a3a'], w: 3, len: 56, add: true, motes: 'q_Fire', mp: 0.25, sparks: 4, sc: 1.25, pal: 'fire', ghost: '#ffd56a' },
  BigEnergyBall: { ramp: ['#ffffff', '#d9fbff', '#8feff1', '#6fb6ff', '#3b3aa6'], w: 3, len: 56, add: true, jitter: 1, motes: 'q_Spark', mp: 0.3, sparks: 4, sc: 1, pal: 'spirit', ghost: '#a6e4ff' },
  Plasma:        { ramp: ['#ffffff', '#d9fbff', '#3fd0e8', '#ff4fb0'], w: 2, len: 50, add: true, motes: 'fxp_bit', mp: 0.1, sparks: 4, sc: 1, pal: 'neon', ghost: '#a2f4ff' },
  Laser:         { ramp: ['#ffffff', '#ffd6ef', '#ff4fb0', '#7a1f5c'], w: 2, len: 130, add: true, sparks: 3, sc: 1, cut: 1, pal: 'laser', ghost: '#ffb3df' },
  Katana:        { ramp: ['#ffffff', '#d9fbff', '#3fd0e8', '#1b5f8c'], w: 2, len: 34, add: true, motes: 'fxp_bit', mp: 0.2, sparks: 4, sc: 1, pal: 'neon', ghost: '#a8f6ff' },
  Rail:          { ramp: ['#ffffff', '#d9fbff', '#3fd0e8', '#1b5f8c'], w: 2, len: 120, add: true, sparks: 3, sc: 1, pal: 'neon', ghost: '#a8f6ff' },
  Drone:         { ramp: ['#ffffff', '#ffd6ef', '#ff4fb0', '#7a1f5c'], w: 2, len: 56, add: true, motes: 'fxp_bit', mp: 0.2, sparks: 3, sc: 1, pal: 'laser', ghost: '#ffb3df' },
  Kusari:        { ramp: ['#ffffff', '#ffe0d6', '#ff7a6e', '#8a1f2c'], w: 2, len: 52, add: false, sparks: 4, sc: 1, pal: 'steel', ghost: '#ffd0c8', spent: 'tumble', glint: 1 },
  Dragon:        { ramp: ['#fff8d0', '#ffe18d', '#ff7a2e', '#c0302a', '#5c1414'], w: 3, len: 64, add: true, motes: 'q_Fire', mp: 0.3, sparks: 5, sc: 1, pal: 'fire', ghost: '#ffb46a' },
  Raijin:        { ramp: ['#ffffff', '#fff2c2', '#6fd8ff', '#2a5ea8'], w: 2, len: 120, add: true, jitter: 1, motes: 'fxp_bolt', mp: 0.15, sparks: 4, sc: 1, cut: 1, pal: 'gold', ghost: '#bdefff', spent: 'stick', glint: 1 },
  Chakram:       { ramp: ['#ffffff', '#eef0ff', '#a7aef0', '#4a5280'], w: 2, len: 48, add: true, sparks: 4, sc: 1, pal: 'spirit', ghost: '#dfe3ff', spent: 'tumble', glint: 1 },
  Void:          { ramp: ['#ffffff', '#efe4ff', '#9a6cff', '#3c1f80', '#140a28'], w: 3, len: 60, add: true, jitter: 1, motes: 'fxp_bit', mp: 0.2, sparks: 4, sc: 1, pal: 'void', ghost: '#c8a8ff' },
  Ryujin:        { ramp: ['#ffffff', '#fff6d6', '#ffcf5a', '#b0701c'], w: 2, len: 52, add: true, motes: 'fxp_ember', mp: 0.2, sparks: 5, sc: 1, pal: 'gold', ghost: '#ffe6a0', spent: 'tumble', glint: 1 },
  Sakura:        { ramp: ['#ffffff', '#ffe6f0', '#ff8ab8', '#a03468'], w: 2, len: 40, add: true, motes: 'fxp_petal', mp: 0.35, sparks: 4, sc: 1, pal: 'sakura', ghost: '#ffc8de' },
  Scythe:        { ramp: ['#ffffff', '#d8ffee', '#3fe09a', '#0f5a3e'], w: 2, len: 56, add: true, motes: 'fxp_bit', mp: 0.15, sparks: 4, sc: 1, pal: 'jade', ghost: '#a8f5d0', spent: 'tumble' },
};
// cosmetic trails (Ninja Yolu / costumes) recolour the spark too
const COS_PAL = { gold: 'gold', magic: 'magic', fire: 'fire', ice: 'ice', leaf: 'wood', ink: 'steel', neon: 'neon', laser: 'laser', dragon: 'fire', lotus: 'spirit', sakura: 'magic', moon: 'spirit' };
const sparkPal = q => { const c = q.pg || (save.cos && save.cos.trail); return (c && COS_PAL[c]) || pstyle(q.g).pal || 'steel'; };
const D8 = a => ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;   // shot angle -> one of the 8 drawn directions
const pstyle = g => PSTYLE[g.spr] || PSTYLE.Shuriken;
// hand-lit projectile frames from tools/projectiles.py: 16 pre-drawn directions (no run-time rotation, so the
// pixels stay clean at every angle) or spin steps. Returns the frame name, or null to fall back to the pack sprite.
const SPIN_FPS = { Shuriken: 26, ShurikenMagic: 20, BigEnergyBall: 10, Plasma: 26, Kusari: 22, Chakram: 30, Void: 12, Ryujin: 26, Scythe: 22 };
function pName(base, age, ang) {
  const nS = AN[pj('pps_', base)]; if (nS) return nm(pj(pj('pps_', base), '_'), Math.floor(age * (SPIN_FPS[base] || 20)) % nS);
  const nD = AN[pj('ppd_', base)]; if (nD) { const d = ((Math.round(ang / (TAU / 16)) % 16) + 16) % 16; return nm(pj(nm(pj(pj('ppd_', base), '_'), d), '_'), Math.floor(age * 12) % nD); }
  return null;
}
const HXA = new Map();   // colour + alpha -> css string, made once (called per particle per frame)
const hexA = (h, a) => { let m = HXA.get(h); if (m === undefined) { m = new Map(); HXA.set(h, m); } let s = m.get(a); if (s === undefined) { const n = parseInt(h.slice(1), 16); s = `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; m.set(a, s); } return s; };
const ramp = (r, t) => r[Math.min(r.length - 1, Math.max(0, Math.floor(t * r.length)))];
// a filled disk on the pixel grid (rows of whole pixels, so it stays crisp)
function pdisk(x, y, r, col) {
  const n = Math.max(1, Math.round(r / P)), cx = snap(x), cy = snap(y);
  for (let j = -n; j <= n; j++) { const w = Math.round(Math.sqrt(Math.max(0, n * n - j * j))); prect(cx - w * P, cy + j * P, (2 * w + 1) * P, P, col); }
}
// tapered ribbon along the trail points: wide hot head, thin dark tail; electric styles jitter sideways.
// Two passes: a darker edge (normal blend, 1 px wider each side) so the trail reads on snow as well as on dark
// ground, then the bright core (additive for energy weapons).
// projectile trail: a ring of the last TRN positions (newest at h), reused from a pool. It was an array of
// {x, y} that every projectile grew with unshift() several hundred times a second - the biggest garbage source
const TRN = 80, trPool = [];
function newTrail() { const t = trPool.pop() || { x: new Float32Array(TRN), y: new Float32Array(TRN), h: 0, n: 0 }; t.h = 0; t.n = 0; return t; }
function freeTrail(t) { if (t && t.x && trPool.length < 200) trPool.push(t); }
// add the projectile's position when it has moved ~2 px, then keep only as many points as span `max` px
function trailPush(t, x, y, max) {
  if (t.n && hyp(x - t.x[t.h], y - t.y[t.h]) <= 2 * U) return;
  t.h = (t.h + 1) % TRN; t.x[t.h] = x; t.y[t.h] = y; if (t.n < TRN) t.n++;
  let d = 0;
  for (let i = 1; i < t.n; i++) { const a = (t.h - i + 1 + TRN) % TRN, b = (t.h - i + TRN) % TRN; d += hyp(t.x[a] - t.x[b], t.y[a] - t.y[b]); if (d > max) { t.n = i + 1; break; } }
}
// drop finished items from a list in place (the per-frame .filter() copies made a new array for every list, every
// frame); the tests are fixed functions, not new closures each call
function prune(a, keep) { let j = 0; for (let i = 0; i < a.length; i++) { const v = a[i]; if (keep(v)) a[j++] = v; } a.length = j; }
const K_ALIVE = o => !o.dead, K_LIFE = o => o.life > 0, CUT_T = 0.36, K_CORPSE = c => c.t < CUT_T;
const K_BUL = q => { if (!q.dead) return true; freeTrail(q.trail); q.trail = null; return false; };
// ---------------- flight trails
// Every weapon family leaves its own trail, drawn in hard pixels on the art grid: a tapered ribbon (dark edge under a
// bright head, cooling to a tail that fades) plus the family's touch - short wind streaks beside a steel blade, a flickering
// flame with embers, twinkling frost, a double helix of magic, a neon beam, forking lightning, a dark void core with
// violet edges, gold glitter, a soul wisp. All the trails of a frame are queued as rectangles in buckets (one per
// colour, blend and opacity) and filled together, so a screen full of throws costs a few dozen fills instead of a
// fill (and a colour change) per pixel. A per-frame rectangle budget (lower on slow phones, R.fx) keeps a crowd
// cheap: the leader's throws are drawn first and in full, the squad's get shorter, coarser trails without the
// extras once the budget runs low, and the newest throws of a huge crowd fall back to a plain core line.
const TRAIL_STYLE = { Shuriken: 'blade', Kunai: 'blade', Arrow: 'blade', BigKunai: 'blade', Kusari: 'blade', ShurikenMagic: 'helix', BigEnergyBall: 'helix',
  Chakram: 'helix', IceSpike: 'frost', Fireball: 'flame', Dragon: 'flame', Plasma: 'neon', Katana: 'neon', Drone: 'neon', Laser: 'beam', Rail: 'beam',
  Raijin: 'storm', Void: 'void', Ryujin: 'gold', Sakura: 'petal', Scythe: 'soul' };
const TB = new Map(); let tbN = 0;
const TA = [1, 0.7, 0.45, 0.25];   // the four opacities a trail uses (bucket keys stay few)
function tbRect(x, y, w, col, ai, add) {   // a w x w art-pixel square centred on (x, y)
  const k = (add ? 'L' : 'S') + ai + col; let b = TB.get(k);
  if (b === undefined) { b = { add, a: TA[ai], col, p: new Path2D(), n: 0 }; TB.set(k, b); }
  const h = Math.floor(w / 2) * P; b.p.rect(snap(x) - h, snap(y) - h, w * P, w * P); b.n++; tbN++;
}
function tbFlush() {
  if (!tbN) return;
  for (let pass = 0; pass < 2; pass++) for (const b of TB.values()) {   // normal blend (edges, dark cores) first, then light
    if (b.add !== (pass === 1) || !b.n) continue;
    ctx.globalCompositeOperation = b.add ? 'lighter' : 'source-over'; ctx.globalAlpha = b.a; ctx.fillStyle = b.col; ctx.fill(b.p);
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; TB.clear(); tbN = 0;
}
const TS = new Float32Array(5 * 1024);   // samples: t (0 head .. 1 tail), x, y, normal x, normal y
const hash = n => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); };
// tier: 2 = full (style extras, every art pixel), 1 = ribbon only, coarser, 0 = a thin core line
function drawTrail(q, S, rp, tier, lenK, spr = q.g.spr) {
  const tr = q.trail; if (!tr || !tr.n) return;
  const PX = i => i === 0 ? q.x : tr.x[(tr.h - i + 1 + TRN) % TRN], PY = i => i === 0 ? q.y : tr.y[(tr.h - i + 1 + TRN) % TRN], np = tr.n + 1;
  let D = 0; for (let i = 1; i < np; i++) D += hyp(PX(i) - PX(i - 1), PY(i) - PY(i - 1));
  if (D < 3 * P) return;
  const st = TRAIL_STYLE[spr] || 'blade', Dk = D * lenK, step = (tier === 2 ? 1 : 2) * P;
  const od = q.od || 0, g0 = Math.floor(od / step);   // samples are numbered by distance flown, so sparkles stay put
  let ns = 0, d = 0;
  for (let i = 1; i < np && ns < 1023 && d < Dk; i++) {
    const ax = PX(i - 1), ay = PY(i - 1), bx = PX(i), by = PY(i), seg = hyp(bx - ax, by - ay); if (seg < 0.01) continue;
    const nx = -(by - ay) / seg, ny = (bx - ax) / seg;
    for (let s0 = 0; s0 < seg && ns < 1023; s0 += step) {
      const t = (d + s0) / Dk; if (t > 1) break;
      const j = (S.jitter || st === 'storm') && t > 0.1 ? Math.round(Math.sin((g0 - ns) * 12.9898 + q.age * 37) * 1.5) * P : 0;
      const o = ns * 5; TS[o] = t; TS[o + 1] = ax + (bx - ax) * s0 / seg + nx * j; TS[o + 2] = ay + (by - ay) * s0 / seg + ny * j; TS[o + 3] = nx; TS[o + 4] = ny; ns++;
    }
    d += seg;
  }
  if (!ns) return;
  // colours: the ramp from the head (hot) to the tail (cool); trails are drawn in their own colours (normal blend) so
  // they read on grass, sand and snow alike - only the hot core and the small sparks add light
  const add = !!S.add, nr = rp.length, edge = rp[nr - 1], w0 = Math.max(tier === 2 ? 2 : 1, Math.min(4, (S.w || 2) + 1 + ((q.sc || 1) >= 1.5 ? 1 : 0) - (tier === 2 ? 0 : 1)));
  const col = t => rp[Math.min(nr - 1, 1 + Math.floor(t * (nr - 1)))];
  if (tier === 0) {   // a crowd's newest throws: a short plain core
    for (let i = 0; i < ns; i++) { const o = i * 5, t = TS[o]; if (t > 0.5) break; tbRect(TS[o + 1], TS[o + 2], 2, col(t), t < 0.3 ? 1 : 2, false); }
    return;
  }
  const dark = st === 'void', ai0 = tier === 2 ? 0 : 1, flame = st === 'flame', thin = tier === 2 ? 1 : 2;   // thin: the coarser ribbon takes every second pixel, so its narrow part is two wide
  for (let i = 0; i < ns; i++) {
    const o = i * 5, t = TS[o], x = TS[o + 1], y = TS[o + 2], gi = g0 - i;
    let w = t < 0.32 ? Math.max(thin, w0) : t < 0.6 ? Math.max(thin, w0 - 1) : thin;                    // tapered in steps
    if (flame && t < 0.7) w = Math.max(1, w + Math.round(Math.sin(gi * 0.7 + q.age * 42) * 0.8));      // flicker
    if (t < 0.45) tbRect(x, y, w + 2, edge, 2, false);                                                   // dark edge (reads on snow and sand)
    if (t < 0.75) tbRect(x, y, w, dark ? edge : col(t), ai0, false);                                     // body (void: a dark core)
    else tbRect(x, y, thin, col(t), t < 0.84 ? ai0 + 1 : t < 0.92 ? 2 : 3, false);                       // the tail fades out (cut into dashes it looked like a seam)
    if (w0 >= 2 && t < 0.3 && !dark) tbRect(x, y, 1, rp[0], 0, add);                                   // white-hot core
  }
  if (tier < 2) return;
  for (let i = 0; i < ns; i += 2) { const o = i * 5, t = TS[o]; if (t < 0.65 && !dark) tbRect(TS[o + 1], TS[o + 2], w0 + 3, rp[Math.min(2, nr - 1)], 3, false); }   // soft wide band
  // ---- the family's touch (full tier only)
  for (let i = 0; i < ns; i++) {
    const o = i * 5, t = TS[o], x = TS[o + 1], y = TS[o + 2], nx = TS[o + 3], ny = TS[o + 4], gi = g0 - i;
    if (st === 'blade') {   // a few short streaks of torn air, now on one side, now on the other (two dotted lines all along looked like a seam)
      if (t > 0.06 && t < 0.62) { const m = ((gi % 26) + 26) % 26, side = m < 7 ? 1 : m >= 13 && m < 18 ? -1 : 0; if (side) { const s = (w0 / 2 + 2.5 + t * 3) * P * side; tbRect(x + nx * s, y + ny * s, 1, rp[1], t < 0.3 ? 1 : t < 0.46 ? 2 : 3, false); } }
    } else if (flame) {   // a warm halo and embers peeling off upward
      if (t < 0.5) tbRect(x, y, w0 + 2, rp[2], 3, false);
      if (gi % 4 === 0 && t > 0.12 && t < 0.95) { const s = (hash(gi) - 0.5) * 8 * P * t, up = t * 7 * P; tbRect(x + nx * s, y + ny * s - up, 1, t < 0.45 ? rp[1] : rp[2], t < 0.6 ? 0 : 1, t < 0.45); }
    } else if (st === 'frost') {   // twinkling crystals left in the air
      if (gi % 6 === 0 && t > 0.1) { const s = (hash(gi) - 0.5) * 6 * P, tw = (Math.floor(q.age * 14) + gi) % 4; if (tw < 2) { const cx = x + nx * s, cy = y + ny * s, a = tw ? 1 : 0;
        tbRect(cx, cy, 1, '#ffffff', a, true); tbRect(cx + P, cy, 1, rp[2], a + 1, false); tbRect(cx - P, cy, 1, rp[2], a + 1, false); tbRect(cx, cy + P, 1, rp[2], a + 1, false); tbRect(cx, cy - P, 1, rp[2], a + 1, false); } }
    } else if (st === 'helix' || st === 'soul') {   // two strands wound round the path
      if (t < 0.9) { const amp = (w0 + 1.5) * P * (1 - t * 0.5) * (st === 'soul' ? 1.3 : 1), ph = gi * 0.42 + q.age * 12, s = Math.sin(ph) * amp, ai = t < 0.5 ? 0 : 1, front = Math.cos(ph) > 0;
        tbRect(x + nx * s, y + ny * s, 1, front ? rp[1] : rp[2], ai, false); tbRect(x - nx * s, y - ny * s, 1, front ? rp[2] : rp[1], ai + 1, false);
        if (front && (gi & 3) === 0 && t < 0.5) tbRect(x + nx * s, y + ny * s, 1, rp[0], 0, true); }
    } else if (st === 'neon') {   // a glow sleeve and drifting bits
      if (t < 0.5) tbRect(x, y, w0 + 2, rp[2], 3, false);
      if (gi % 7 === 0 && t > 0.2) { const s = (hash(gi) - 0.5) * 7 * P; tbRect(x + nx * s, y + ny * s, 1, (gi & 8) ? rp[2] : rp[nr - 1], 0, false); }
    } else if (st === 'beam') {   // a long straight light beam: a full-length core and a soft sleeve at the head
      if (t >= 0.3 && t < 0.9) tbRect(x, y, 1, rp[1], t < 0.6 ? 1 : t < 0.75 ? 2 : 3, false);
      if (t < 0.4) tbRect(x, y, w0 + 3, rp[2], 3, false);
    } else if (st === 'storm') {   // short branches forking off the bolt
      if (gi % 9 === 0 && t > 0.08 && t < 0.8) { const sg = hash(gi) > 0.5 ? 1 : -1; for (let k = 1; k <= 3; k++) tbRect(x + nx * sg * k * P, y + ny * sg * k * P, 1, k < 2 ? rp[1] : rp[2], k < 3 ? 0 : 1, k < 2); }
      if (t < 0.45) tbRect(x, y, w0 + 2, rp[2], 3, false);
    } else if (dark) {   // violet edges round the dark core and motes falling into it
      if (t < 0.8) { const s = (w0 / 2 + 1) * P * (1 - t * 0.4); tbRect(x + nx * s, y + ny * s, 1, rp[2], t < 0.4 ? 0 : 1, false); tbRect(x - nx * s, y - ny * s, 1, rp[2], t < 0.4 ? 0 : 1, false); }
      if (gi % 6 === 0 && t > 0.15) { const s = (hash(gi) - 0.5) * 9 * P * (1 - t); tbRect(x + nx * s, y + ny * s, 1, rp[1], 0, true); }
    } else if (st === 'gold' || st === 'petal') {   // glitter: sparks that blink on and off along the ribbon
      if (gi % 4 === 0 && t > 0.05 && t < 0.9 && (Math.floor(q.age * 16) + gi) % 3 === 0) { const s = (hash(gi) - 0.5) * 7 * P; tbRect(x + nx * s, y + ny * s, 1, (gi & 4) ? rp[0] : rp[2], t < 0.5 ? 0 : 1, !!(gi & 4)); }
      if (t < 0.45) tbRect(x, y, w0 + 2, rp[2], 3, false);
    }
  }
}
// all trails of the frame, under every projectile: the leader's first (full), then the squad's within the budget
// ---------------- what a throw leaves behind
// Besides its ribbon, every weapon leaves its own marks in the air that stay a moment after it has passed: steel
// and kunai glints, drifting feathers, violet motes, pink stars, falling snow, rising embers and smoke,
// crackling sparks, digital bits, a lingering laser line, crescent echoes, exhaust puffs, gold links, dragon scales,
// lightning shards, moonlight crescents, void motes falling inward, gold glitter, sakura petals, soul wisps. They
// live in one fixed pool of typed arrays (no objects, no garbage), are emitted by distance flown (the leader's
// throws at full rate, the squad's at a fraction, none for a huge crowd), and are drawn as pixel squares through
// the same buckets as the ribbons - one fill per colour for all of them.
const RS_N = 1600;
const RS = { n: 0, x: new Float32Array(RS_N), y: new Float32Array(RS_N), vx: new Float32Array(RS_N), vy: new Float32Array(RS_N), dx: new Float32Array(RS_N), dy: new Float32Array(RS_N),
  life: new Float32Array(RS_N), max: new Float32Array(RS_N), g: new Float32Array(RS_N), k: new Uint8Array(RS_N), c: new Uint8Array(RS_N), c2: new Uint8Array(RS_N), add: new Uint8Array(RS_N), sz: new Uint8Array(RS_N) };
const RS_ARR = [RS.x, RS.y, RS.vx, RS.vy, RS.dx, RS.dy, RS.life, RS.max, RS.g, RS.k, RS.c, RS.c2, RS.add, RS.sz];
const RCOL = [], RCI = new Map();
const rc = col => { let i = RCI.get(col); if (i === undefined) { i = RCOL.length; RCOL.push(col); RCI.set(col, i); } return i; };
const RS_CAP = [1600, 900, 380];   // by R.fx
// kinds: 0 dot, 1 big dot (2 px), 2 twinkle star, 3 petal / feather, 4 line along (dx, dy), 5 smoke puff, 6 crescent across (dx, dy), 7 bit (blinks)
function rEmit(x, y, vx, vy, life, col, kind, g = 0, add = 0, dx = 0, dy = 0, sz = 1, col2 = col) {
  if (RS.n >= RS_CAP[R.fx]) return;
  const i = RS.n++;
  RS.x[i] = x; RS.y[i] = y; RS.vx[i] = vx; RS.vy[i] = vy; RS.dx[i] = dx; RS.dy[i] = dy; RS.life[i] = life; RS.max[i] = life; RS.g[i] = g;
  RS.k[i] = kind; RS.c[i] = rc(col); RS.c2[i] = rc(col2); RS.add[i] = add; RS.sz[i] = sz;
}
function updateResidue(dt) {
  let n = RS.n;
  for (let i = 0; i < n; i++) {
    RS.life[i] -= dt;
    if (RS.life[i] <= 0) {   // swap the last one in
      n--; if (i < n) for (let a = 0; a < RS_ARR.length; a++) RS_ARR[a][i] = RS_ARR[a][n];
      i--; continue;
    }
    RS.x[i] += RS.vx[i] * dt; RS.y[i] += RS.vy[i] * dt; RS.vy[i] += RS.g[i] * dt;
    RS.vx[i] *= 0.985; if (RS.g[i] === 0) RS.vy[i] *= 0.985;
  }
  RS.n = n;
}
function drawResidue() {
  const n = RS.n, t = R.t;
  for (let i = 0; i < n; i++) {
    const x = RS.x[i], y = RS.y[i], col = RCOL[RS.c[i]], col2 = RCOL[RS.c2[i]], k = RS.k[i];
    const f = RS.life[i] / RS.max[i], ai = f > 0.66 ? 0 : f > 0.4 ? 1 : f > 0.18 ? 2 : 3, add = RS.add[i] === 1 && col === '#ffffff';   // own colours; only white centres add light
    if (k === 0) tbRect(x, y, 1, col, ai, add);
    else if (k === 1) tbRect(x, y, f > 0.5 ? RS.sz[i] + 1 : RS.sz[i], col, ai, add);
    else if (k === 2) {   // a star that twinkles: full cross on the beat, a dot between
      const on = ((t * 14 + i * 0.37) % 1) < 0.5;
      tbRect(x, y, 1, col, ai, add);
      if (on && f > 0.25) { tbRect(x + P, y, 1, col2, ai + 1 > 3 ? 3 : ai + 1, add); tbRect(x - P, y, 1, col2, ai + 1 > 3 ? 3 : ai + 1, add); tbRect(x, y + P, 1, col2, ai + 1 > 3 ? 3 : ai + 1, add); tbRect(x, y - P, 1, col2, ai + 1 > 3 ? 3 : ai + 1, add); }
    } else if (k === 3) {   // petal / feather: three pixels turning as it falls, swaying sideways
      const sw = Math.sin(RS.life[i] * 7 + i) * 2 * P, ph = Math.floor(RS.life[i] * 6 + i) & 3, ox = ph & 1 ? P : 0, oy = ph & 2 ? P : 0;
      tbRect(x + sw, y, 1, col, ai, false); tbRect(x + sw + P - ox, y + oy, 1, col, ai, false); tbRect(x + sw + ox, y + P - oy, 1, col2, ai, false);
    } else if (k === 4) {   // a line segment (cut, beam, lightning shard)
      const m = RS.sz[i]; for (let j = 0; j < m; j++) tbRect(x + RS.dx[i] * j * P, y + RS.dy[i] * j * P, 1, j === 0 || j === m - 1 ? col2 : col, ai, add);
    } else if (k === 5) {   // smoke: grows and thins
      const w = RS.sz[i] + (f < 0.5 ? 1 : 0); tbRect(x, y, w, col, ai < 2 ? 2 : 3, false);
    } else if (k === 6) {   // crescent echo across the path
      const m = RS.sz[i], h = (m - 1) / 2; for (let j = 0; j < m; j++) { const o = j - h, bend = (o * o) / (h * h + 0.01) * 1.5 * P; tbRect(x + RS.dx[i] * o * P - RS.dy[i] * bend, y + RS.dy[i] * o * P + RS.dx[i] * bend, 1, Math.abs(o) < 1 ? col2 : col, ai, add); }
    } else if (k === 7) {   // a digital bit that blinks
      if (((t * 10 + i) | 0) % 3) tbRect(x, y, RS.sz[i], ((t * 6 + i) | 0) & 1 ? col : col2, ai, add);
    }
  }
}
// per weapon: how far it flies between two marks (art px) and what it leaves (q, head x, y, direction ux, uy, the way since its last mark)
const rnd = (a, b) => a + Math.random() * (b - a);
// a line that stays in the air: from the last mark to this one, so it has no gaps however fast the throw is
const rLine = (x, y, ux, uy, d, life, col) => rEmit(x - ux * d, y - uy * d, 0, 0, life, col, 4, 0, 0, ux, uy, Math.min(20, Math.ceil(d / P) + 1), col);
const RES = {
  Shuriken: [9, (q, x, y, ux, uy) => { const s = rnd(-5, 5) * P; rEmit(x - uy * s, y + ux * s, -ux * 15 * U, -uy * 15 * U, 0.6, '#ffffff', 2, 0, 1, 0, 0, 1, '#9fb3d6'); if (Math.random() < 0.5) rEmit(x, y, rnd(-20, 20) * U, rnd(-20, 20) * U, 0.4, '#cfdcf5', 1, 0, 0, 0, 0, 1); }],
  Kunai: [7, (q, x, y, ux, uy) => { const s = rnd(-4, 4) * P; rEmit(x - uy * s, y + ux * s, -ux * 22 * U, -uy * 22 * U, rnd(0.28, 0.5), '#cfe8ff', Math.random() < 0.4 ? 2 : 0, 0, 1, 0, 0, 1, '#6fa8dc'); }],
  Arrow: [13, (q, x, y, ux, uy) => rEmit(x, y, rnd(-30, 30) * U, rnd(-20, 10) * U, 0.8, '#f7fbd2', 3, 90 * U, 0, 0, 0, 1, '#adbc3a')],
  BigKunai: [9, (q, x, y, ux, uy) => { const s = rnd(-5, 5) * P; rEmit(x - uy * s, y + ux * s, -ux * 20 * U, -uy * 20 * U, 0.5, '#c98ae0', Math.random() < 0.3 ? 2 : 0, 0, 1, 0, 0, 1, '#f2d6f0'); }],
  ShurikenMagic: [9, (q, x, y, ux, uy) => { const s = rnd(-1, 1), v = 28 * U; rEmit(x, y, -uy * s * v, ux * s * v, 0.55, Math.random() < 0.4 ? '#ffffff' : '#ffb6e6', 2, 0, 1, 0, 0, 1, '#d36fb8'); }],
  IceSpike: [9, (q, x, y, ux, uy) => { const s = rnd(-5, 5) * P; rEmit(x - uy * s, y + ux * s, rnd(-8, 8) * U, 0, 0.8, '#ffffff', Math.random() < 0.5 ? 2 : 0, 70 * U, 0, 0, 0, 1, '#8feff1'); }],
  Fireball: [6, (q, x, y, ux, uy) => { rEmit(x + rnd(-3, 3) * P, y + rnd(-3, 3) * P, rnd(-15, 15) * U, rnd(-70, -30) * U, rnd(0.3, 0.5), Math.random() < 0.5 ? '#ffe18d' : '#ff9554', 1, 0, 1, 0, 0, 1); if (Math.random() < 0.35) rEmit(x, y, rnd(-10, 10) * U, -25 * U, 0.7, '#4a3e3c', 5, 0, 0, 0, 0, 2); }],
  BigEnergyBall: [10, (q, x, y, ux, uy) => { const a = Math.random() * TAU; rEmit(x + rnd(-5, 5) * P, y + rnd(-5, 5) * P, 0, 0, 0.16, '#a6e4ff', 4, 0, 1, Math.cos(a), Math.sin(a), 3, '#ffffff'); }],
  Plasma: [11, (q, x, y, ux, uy) => { const s = rnd(-5, 5) * P; rEmit(snap(x - uy * s), snap(y + ux * s), 0, 0, 0.5, '#3fd0e8', 7, 0, 1, 0, 0, 1, '#ff4fb0'); }],
  Laser: [5, (q, x, y, ux, uy, d) => rLine(x, y, ux, uy, d, 0.24, '#ff4fb0')],
  Katana: [16, (q, x, y, ux, uy) => rEmit(x - ux * 3 * P, y - uy * 3 * P, 0, 0, 0.26, '#3fd0e8', 6, 0, 1, -uy, ux, 9, '#ffffff')],
  Rail: [5, (q, x, y, ux, uy, d) => { rLine(x, y, ux, uy, d, 0.24, '#3fd0e8'); if (Math.random() < 0.15) for (let k = 0; k < 4; k++) { const a = k * TAU / 4; rEmit(x, y, Math.cos(a) * 60 * U, Math.sin(a) * 60 * U, 0.25, '#ff4fb0', 0, 0, 1); } }],
  Drone: [8, (q, x, y, ux, uy) => { rEmit(x - ux * 6 * P, y - uy * 6 * P, -ux * 30 * U, -uy * 30 * U, 0.35, '#ffd6ef', 5, 0, 0, 0, 0, 1); if (Math.random() < 0.4) rEmit(x + rnd(-4, 4) * P, y + rnd(-4, 4) * P, 0, 0, 0.4, '#ff4fb0', 7, 0, 1, 0, 0, 1, '#ffffff'); }],
  Kusari: [8, (q, x, y, ux, uy) => { rEmit(x, y, 0, 0, 0.35, '#ffd36b', 1, 0, 0, 0, 0, 1); if (Math.random() < 0.25) rEmit(x, y, rnd(-40, 40) * U, rnd(-40, 0) * U, 0.3, '#ff7a6e', 0, 120 * U, 1); }],
  Dragon: [5, (q, x, y, ux, uy) => { rEmit(x + rnd(-4, 4) * P, y + rnd(-4, 4) * P, rnd(-20, 20) * U, rnd(-80, -35) * U, rnd(0.35, 0.6), Math.random() < 0.5 ? '#ffe18d' : '#ff7a2e', 1, 0, 1, 0, 0, 1); if (Math.random() < 0.3) rEmit(x, y, rnd(-12, 12) * U, -30 * U, 0.8, '#3e2a2a', 5, 0, 0, 0, 0, 2); if (Math.random() < 0.2) rEmit(x, y, rnd(-30, 30) * U, rnd(-30, 0) * U, 0.6, '#ffd36b', 2, 60 * U, 1, 0, 0, 1, '#c0302a'); }],
  Raijin: [7, (q, x, y, ux, uy) => { const a = Math.atan2(uy, ux) + rnd(-1.2, 1.2); rEmit(x - ux * 3 * P, y - uy * 3 * P, 0, 0, 0.14, '#bdefff', 4, 0, 1, Math.cos(a), Math.sin(a), 4, '#ffffff'); if (Math.random() < 0.2) rEmit(x, y, 0, 0, 0.3, '#ffe18d', 2, 0, 1, 0, 0, 1, '#fff2c2'); }],
  Chakram: [10, (q, x, y, ux, uy) => { rEmit(x, y, 0, 0, 0.3, '#a7aef0', 6, 0, 1, -uy, ux, 5, '#ffffff'); if (Math.random() < 0.3) rEmit(x + rnd(-5, 5) * P, y + rnd(-5, 5) * P, 0, 0, 0.45, '#eef0ff', 2, 0, 1, 0, 0, 1, '#a7aef0'); }],
  Void: [7, (q, x, y, ux, uy) => { const s = (Math.random() < 0.5 ? -1 : 1) * rnd(5, 9) * P, v = 50 * U; rEmit(x - uy * s, y + ux * s, uy * s / P * v / 7, -ux * s / P * v / 7, 0.4, Math.random() < 0.6 ? '#9a6cff' : '#2c1656', 1, 0, 0, 0, 0, 1); }],
  Ryujin: [8, (q, x, y, ux, uy) => rEmit(x + rnd(-4, 4) * P, y + rnd(-4, 4) * P, rnd(-15, 15) * U, rnd(-25, 0) * U, 0.65, Math.random() < 0.5 ? '#fff6d6' : '#ffcf5a', 2, 45 * U, 1, 0, 0, 1, '#b0701c')],
  Sakura: [9, (q, x, y, ux, uy) => rEmit(x + rnd(-4, 4) * P, y + rnd(-4, 4) * P, rnd(-25, 25) * U, rnd(-15, 5) * U, 1.0, Math.random() < 0.6 ? '#ff8ab8' : '#ffe6f0', 3, 40 * U, 0, 0, 0, 1, '#a03468')],
  Scythe: [9, (q, x, y, ux, uy) => rEmit(x + rnd(-5, 5) * P, y + rnd(-5, 5) * P, rnd(-10, 10) * U, rnd(-45, -20) * U, 0.75, Math.random() < 0.5 ? '#3fe09a' : '#a8f5d0', Math.random() < 0.3 ? 2 : 1, 0, 1, 0, 0, 1, '#0f5a3e')],
};
// called for every projectile after it moved: marks by distance; the squad's throws leave fewer, a big crowd none
function residueFor(q, dist) {
  if (save.eco || R.fx >= 2 && q.from && q.from.i !== 0) return;
  const r = RES[q.g.spr]; if (!r) return;
  const lead = q.special || !q.from || q.from.i === 0, n = R.bul.length;
  if (!lead && n > 40) return;
  const step = r[0] * P * (lead ? 0.6 : n > 16 ? 3 : 2);
  q.rd = (q.rd || 0) + dist;
  if (q.rd < step) return;
  const d = q.rd; q.rd %= step;
  if (RS.n >= RS_CAP[R.fx] * (lead ? 1 : 0.7)) return;
  r[1](q, q.x, q.y, Math.cos(q.a), Math.sin(q.a), d);
}
const TQ = [];
function drawTrails() {
  if (!R.bul.length && !RS.n) return;
  if (!save.eco) drawResidue();   // the marks left in the air first, under the ribbons (not in eco mode)
  const n = R.bul.length, cap = R.fx >= 2 ? 900 : R.fx >= 1 ? 1900 : 3400, cosT = save.cos && save.cos.trail;
  TQ.length = 0;
  for (let i = 0; i < n; i++) { const q = R.bul[i]; if (q.special || !q.from || q.from.i === 0) TQ.push(q); }
  const nl = TQ.length;
  for (let i = 0; i < n; i++) { const q = R.bul[i]; if (!(q.special || !q.from || q.from.i === 0)) TQ.push(q); }
  for (let i = 0; i < TQ.length; i++) {
    const q = TQ[i], S = pstyle(q.g), tint = q.pg ? TRAIL_COL[q.pg] : cosT ? TRAIL_COL[cosT] : null, rp = tint ? tramp(tint) : S.ramp;
    const lead = i < nl, left = cap - tbN;
    if (save.eco && !lead) break;   // eco mode: the captain's throws keep a plain ribbon, the squad's none
    // the captain's throws always get the full trail (a handful of them: cheap even on a slow phone)
    let tier = save.eco ? 1 : lead ? 2 : n <= 12 && R.fx < 1 ? 2 : 1;
    if (left < cap * 0.35) tier = Math.min(tier, 1);
    if (left < cap * 0.12) tier = 0;
    if (left <= 0) break;
    drawTrail(q, S, rp, tier, lead ? 1 : n > 40 ? 0.55 : 0.75);
  }
  tbFlush();
}
// a point `dist` behind the projectile along its trail, into TAP (reused); false if the trail is shorter
const TAP = { x: 0, y: 0 };
function trailAt(q, dist) {
  const tr = q.trail; if (!tr || !tr.n) return false;
  let px = q.x, py = q.y, d = 0;
  for (let i = 1; i <= tr.n; i++) {
    const k = (tr.h - i + 1 + TRN) % TRN, x = tr.x[k], y = tr.y[k], seg = hyp(x - px, y - py);
    if (d + seg >= dist) { const f = seg > 0 ? (dist - d) / seg : 0; TAP.x = px + (x - px) * f; TAP.y = py + (y - py) * f; return true; }
    d += seg; px = x; py = y;
  }
  return false;
}
// soft ground shadow: the throw flies at hand height, a dark oval on the ground under it gives it weight
function shotShadow(q, big) {
  const cx = snap(q.x), cy = snap(q.y + 11 * P), w = big ? 3 : 2;
  prect(cx - (w - 1) * P, cy - P, (2 * w - 1) * P, P, INK); prect(cx - w * P, cy, (2 * w + 1) * P, P, INK); prect(cx - (w - 1) * P, cy + P, (2 * w - 1) * P, P, INK);
}
// one projectile: streak, afterimages, glow, sprite, glint. Also used by the weapon preview (q without from / sc).
function drawShot(q, g, S, rp, lead, many, tint) {
  const k = (q.sc || g.sc || 1) / (g.sc || 1), sc = (q.sc || g.sc || 1) * (S.sc || 1);
  // energy weapons leave afterimages of themselves in their own saturated colour (added light, or the pale ghost
  // colour, washed out into white smudges on sand and grass); steel and wood stay a clean sprite over the streak
  if (S.add && !save.eco && R.fx < 2 && (lead || !many)) {
    for (let j = 1; j <= (lead ? 2 : 1); j++) {
      if (!trailAt(q, j * 8 * P * k)) break;
      const gn = pName(g.spr, Math.max(0, q.age - j * 0.03), q.a);
      if (gn) { ctx.globalAlpha = (j === 1 ? 0.42 : 0.2) * (lead ? 1 : 0.7); spr(gn, TAP.x, TAP.y, k, 0.5, 0.5, false, 0, tint || rp[Math.min(2, rp.length - 1)]); }
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  const awk = q.from && awakened();
  if ((S.add || q.pg || q.special) && (lead || !many)) {   // soft additive core glow (energy weapons, cosmetic trails, specials)
    // a tint, not added light: added light turned every glow lime-yellow on grass and white on snow
    ctx.globalAlpha = (0.26 + 0.06 * Math.sin(q.age * 20)) * (lead ? 1 : 0.5);
    spr(pj(q.special || sc >= 1.5 ? 'vx_glow40_' : 'vx_glow24_', q.pg || (save.cos && save.cos.trail) || g.glow || 'gold'), q.x, q.y, 1, 0.5, 0.5);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  const pn = pName(g.spr, q.age, q.a);
  if (pn && q.rim && !save.eco) {   // the captain's evolved blade: a one-pixel rim in the weapon's colour (gold once awakened)
    const o = P * k; spr(pn, q.x - o, q.y, k, 0.5, 0.5, false, 0, q.rim); spr(pn, q.x + o, q.y, k, 0.5, 0.5, false, 0, q.rim); spr(pn, q.x, q.y - o, k, 0.5, 0.5, false, 0, q.rim); spr(pn, q.x, q.y + o, k, 0.5, 0.5, false, 0, q.rim);
  }
  if (pn) spr(pn, q.x, q.y, k, 0.5, 0.5);
  else {
    const n = AN[pj('p_', g.spr)] || 1, name = nm(pj(pj('p_', g.spr), '_'), Math.floor(q.age * (g.spin ? 20 : 12)) % n);
    spr(name, q.x, q.y, sc, 0.5, 0.5, false, g.spin ? 0 : Math.round((q.a - (g.ori || 0)) / (Math.PI / 8)) * (Math.PI / 8));
  }
  if ((S.glint || awk) && lead && !save.eco) {   // a steel (or awakened) blade catches the light now and then (on its lit, top-left side)
    const ph = (q.age * 2.4 + (q.wob || 0)) % 1;
    if (ph < 0.15) spr(nm('sxg_', Math.min(2, Math.floor(ph / 0.05))), q.x - 3 * P * k, q.y - 3 * P * k, 1, 0.5, 0.5);
  }
}
// impact: the aimed spark (white-hot core, rays sprayed back toward the thrower), a crit burst for crits and heavy
// hits, and a few hard debris pixels. R.hd: recent hits (decays ~4x a second): the busier the field, the fewer
// ordinary sparks, so a late-game stream of hits stays a crisp sparkle instead of a haze; crits always get theirs.
function impactFx(q, x, y, big) {
  R.hd = (R.hd || 0) + 1;
  const S = pstyle(q.g), pal = sparkPal(q), lead = !q.from || q.from.i === 0 || q.special;
  const loud = big || q.crit, calm = loud ? 1 : clamp(1.4 - R.hd / 12, 0.25, 1);
  if (R.parts.length < 192 && (loud || lead || Math.random() < calm)) R.parts.push(mkPart({ k: 'anim', a: nm(pj(pj('sxh_', pal), '_'), D8(q.a)), x, y, s: 1, life: 0.14, max: 0.14, ay: 0.5 }));
  if (save.eco) return;
  // crit burst: every heavy hit and the leader's crits; the squad's crits at most ~8 a second, so a crowd fight
  // keeps a few bold flares instead of a field of them
  if (loud && R.parts.length < 192 && (big || lead || R.t - (R.critFxT || 0) > 0.12)) {
    if (!big && !lead) R.critFxT = R.t;
    R.parts.push(mkPart({ k: 'anim', a: pj('sxc_', pal), x, y, s: 1, life: big ? 0.24 : 0.2, max: big ? 0.24 : 0.2, ay: 0.5 }));
  }
  const budget = R.fx >= 2 ? 0.35 : R.fx >= 1 ? 0.6 : 1, n = Math.round((S.sparks + (loud ? 2 : 0)) * budget * (lead ? 1 : 0.5) * calm);
  for (let i = 0; i < n && R.parts.length < 195; i++) {
    const a = q.a + Math.PI + rand(-1.1, 1.1), sp = rand(150, 300) * U * (big ? 1.3 : 1);
    R.parts.push(mkPart({ k: 'streak', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, len: rand(2, 4) * P, ramp: S.ramp, life: rand(0.12, 0.22), max: 0.22, add: S.add }));
  }
}
// release flash at the hand, aimed along the throw
function muzzleFx(q) {
  if (save.eco || R.fx >= 2 || R.parts.length > 180) return;
  R.parts.push(mkPart({ k: 'anim', a: nm(pj(pj('sxr_', sparkPal(q)), '_'), D8(q.a)), x: q.x + Math.cos(q.a) * 3 * P, y: q.y + Math.sin(q.a) * 3 * P, s: 1, life: 0.1, max: 0.1, ay: 0.5 }));
}
// after its last hit a shuriken is knocked off spinning and falls away; a kunai or arrow stays in the enemy a moment
// (it falls out when the enemy dies). Bosses only knock blades off. The leader's throws always, the squad's sometimes.
function spentFx(q, c) {
  const S = pstyle(q.g); if (!S.spent || save.eco || R.fx >= 2 || R.parts.length > 170) return;
  if (!(!q.from || q.from.i === 0) && Math.random() < 0.6) return;
  const k = (q.sc || q.g.sc || 1) / (q.g.sc || 1);
  if (S.spent === 'stick' && c && c !== R.boss && !c.dead) {
    R.parts.push(mkPart({ k: 'stuck', a: q.g.spr, x: q.x, y: q.y, ref: c, ox: q.x - c.x - Math.cos(q.a) * 5 * P * k, oy: q.y - c.y - Math.sin(q.a) * 5 * P * k, len: q.a, s: k, life: 0.4, max: 0.4 }));
  } else {
    const side = Math.random() < 0.5 ? -1 : 1;   // knocked back and off to one side, up, then down
    R.parts.push(mkPart({ k: 'tumble', a: q.g.spr, x: q.x, y: q.y, vx: (-Math.cos(q.a) * rand(30, 70) + side * rand(90, 150)) * U, vy: -rand(210, 270) * U, len: q.a, s: k, r: q.age, flip: side < 0, life: 0.46, max: 0.46 }));
  }
}
function hitFx(q, t, lethal) {
  const g = q.g, x = q.x, y = q.y;
  impactFx(q, x, y, t === R.boss || !!g.boom);
  switch (g.hit) {
    // the aimed pixel spark (impactFx) is every weapon's hit; the element adds its own touch on top
    case 'ice': bits(x, y, 'q_Snow', 2); break;
    case 'fire': bits(x, y, 'q_Fire', 1); break;
    case 'thunder': fx('fx_thunder', x, y, 1, 0.22); break;
    case 'plasma': case 'wave': if (q.crit) bits(x, y, 'fxp_bit', 2); break;
  }
  // weapon chips (arrow splinters): on crits, otherwise at most every 0.2 s - two per hit littered the field with wood
  if (g.bits && (q.crit || R.t - (R.bitsT || 0) > 0.2)) { R.bitsT = R.t; bits(x, y, g.bits, 1); }
  // impact feel: a one-pixel camera kick along the throw; a short hit-stop only on a boss crit, at most every 0.7 s
  // (on every crit the game froze about once a second late in the game and felt like it stuttered)
  if (q.crit && R.t - (R.critT || 0) > 0.22) {
    R.critT = R.t;
    if (t === R.boss && R.t - (R.critStopT || 0) > 0.7) { R.critStopT = R.t; R.stop = Math.max(R.stop, 0.04); }
    R.kickX = Math.cos(q.a) * P * (t === R.boss ? 2 : 1); R.kickY = Math.sin(q.a) * P * (t === R.boss ? 2 : 1);
  }
  if (!q.crit && evolved() && gate(0.12) && R.parts.length < 190) R.parts.push(mkPart({ k: 'anim', a: pj('sxc_', sparkPal(q)), x, y, s: 1, life: 0.2, max: 0.2, ay: 0.5 }));   // an evolved weapon's hits flare now and then
  if (g.boom) boom(x, y, t === R.boss ? 1 : 0.5); else if (!lethal) sfx(q.crit ? 'crit' : g.hsnd || 'hit', 0, x);
  if (onField(3) && t !== R.boss && Math.random() < 0.2 + 0.01 * (hlv(3) - 1)) {   // Bombacı perk: splash
    boom(x, y, 0.5);
    const near = gridQuery(x, y + 8 * P, 60 * U + 4 * P);
    for (let i = 0; i < near.length; i++) { const e = near[i]; if (e !== t && !e.dead && Math.hypot(e.x - x, e.y - 8 * P - y) < 60 * U) damage(e, q.dmg * 0.6, false, false); }
    gridDone();
  }
}
// spread the squad's fire: prefer the nearest enemy that is not already going to die from shots in the air
function nearestTarget(h) {
  if (R.boss && R.boss.arrive >= 1) return R.boss;
  let best = null, bd = 1e9, any = null, ad = 1e9; const top = enemyBox().y0 - 10 * U;
  for (let _i8 = 0; _i8 < R.en.length; _i8++) { const e = R.en[_i8];
    if (e.dead || e.y < top) continue;
    const d = hyp(e.x - h.x, e.y - h.y);
    if (d < ad) { ad = d; any = e; }
    const dd = e.vr === 'healer' ? d * 0.45 : d;   // healers are shot first
    if ((e.pend || 0) < e.hp && dd < bd) { bd = dd; best = e; }
  }
  return best || any;
}
const aimY = t => t === R.boss ? t.y - bossH(t) * 0.5 : t.y - 8 * P * (t.sc || 1) - (t.d && t.d.fly ? 5 * P : 0);
// hand position (art-pixel offsets from the feet) for each facing
// heroes are drawn at 1.25x so the squad reads clearly on a phone without crowding the field
const HS = 1.25;
const FIDGETS = ['look', 'look', 'hop', 'face'], SPIN = ['d', 'r', 'u', 'l'];   // a standing ninja's small moves; a celebration spin
// hand anchors measured on the pack's ninja frames, in art pixels from the feet: idle (sleeve) and attack (arm out)
const HAND = { u: [-3.5, -15], d: [5, -5], l: [-7, -4], r: [6.5, -4] };
const HAND_IDLE = { u: [7, -7], d: [5, -5], l: [-4, -5], r: [4, -5] };
const handPos = h => { const o = HAND[h.dir] || HAND.u; return { x: h.x + o[0] * P * HS, y: h.y + o[1] * P * HS }; };
// wind-up: the ninja turns, raises the weapon for a moment, then releases it
function fire(h, tgt) {
  h.pt = tgt;
  const hx = h.x, hy = h.y - 12 * P;
  h.ang = Math.atan2(aimY(tgt) - hy, tgt.x - hx);
  // fighting ninjas turn sideways toward the target: the side frames show the face and the throwing arm
  // (the back view read as a faceless blob). A target straight above keeps the side the ninja already faces.
  const dx = tgt.x - hx; h.dir = Math.abs(dx) < 6 * P && (h.dir === 'l' || h.dir === 'r') ? h.dir : dx < 0 ? 'l' : 'r';
  h.atk = 0.2; h.wind = 0.07;
}
// the k enemies nearest to the hand (besides the main target), nearest first, into TG[1..]: a short insertion list
const TG = [], TGD = [];
function nearestFew(t, o, k) {
  const y0 = enemyBox().y0 - 10 * U; TGD.length = 1; TGD[0] = 0;
  for (let i = 0; i < R.en.length; i++) {
    const e = R.en[i]; if (e === t || e.dead || e.y <= y0) continue;
    const dx = e.x - o.x, dy = e.y - o.y, d = dx * dx + dy * dy;
    let j = TG.length; if (j > k && d >= TGD[j - 1]) continue;
    if (j <= k) { TG.push(e); TGD.push(d); } else { TG[j - 1] = e; TGD[j - 1] = d; }
    j = TG.length - 1; while (j > 1 && TGD[j - 1] > d) { TG[j] = TG[j - 1]; TGD[j] = TGD[j - 1]; j--; } TG[j] = e; TGD[j] = d;
  }
}
function throwNow(h) {
  let t = h.pt;
  if (!t || t.dead || (t !== R.boss && !R.en.includes(t))) { t = nearestTarget(h); if (!t) return; }
  const g = GUNS[save.gun], o = handPos(h);
  h.ang = Math.atan2(aimY(t) - o.y, t.x - o.x); h.recoil = 0.09; h.empty = 0.16;
  const base = shotsOf(g), ns = shotCount(g), crit = Math.random() < critChance(), total = dmgPerShot() * (h.i > 0 ? supportDmg(h.i) : heroMul(0)) * (crit ? 3 + modAdd('critDmg') : 1) * (h.over || 1);
  const dmg = total / base * (base + EXTRA_HIT * (ns - base)) / ns;   // the weapon's own blades share its hit; each extra adds 60% of one
  const tg = TG; tg.length = 1; tg[0] = t;
  if (ns > 1 && t !== R.boss) nearestFew(t, o, ns - 1);
  for (let k = 0; k < ns; k++) {
    const tk = tg[k % tg.length];
    let a = (k < tg.length ? Math.atan2(aimY(tk) - o.y, tk.x - o.x) : h.ang) + (ns > 1 ? (k - (ns - 1) / 2) * (g.spread || 0.14) : 0);
    if (g.curve) a += (h.slot % 2 ? 1 : -1) * g.curve * 0.7;   // a steady arc per ninja (left / right), not a random swerve
    R.bul.push({ x: o.x, y: o.y, a, sp: g.sp * U, tgt: tk, dmg, crit, g, age: rand(0, 1), life: g.boomer ? 2.4 : 1.3, trail: newTrail(), tt: 0,
      hits: new Set(), pierce: (g.pierce || 0) + (evolved() && g.pierce ? 1 : 0) + modAdd('pierce'), bounce: (g.bounce || 0) + (evolved() && g.bounce ? 1 : 0) + modAdd('bounce'), sc: g.sc || 1, rim: h.i === 0 ? (awakened() ? '#ffe18d' : evolved() ? TRAIL_COL[g.glow] || '#ffe18d' : null) : null, home: true, from: h, dist: 0, back: false, wob: rand(0, 6), settled: false });
    if (tk !== R.boss) tk.pend = (tk.pend || 0) + dmg;
    runHooks('shot', R.bul[R.bul.length - 1]);
  }
  if (h.i === 0 || Math.random() < 0.35) muzzleFx(R.bul[R.bul.length - 1]);
  if (!save.eco && R.swish.length < 10) R.swish.push({ x: o.x, y: o.y, a: h.ang, life: 0.14, col: (save.cos && save.cos.trail && TRAIL_COL[save.cos.trail]) || pstyle(g).ramp[1] });   // the throw's smear in the weapon's own trail colour
  if (h.i === 0) sfx(g.snd || 'shoot', 0.18, o.x);   // only the captain's throw is heard: a squad firing at once was a wall of ticks
}
const turn = (a, want, k) => { let da = want - a; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; return a + da * Math.min(1, k); };
// a projectile touches something: effects, status, damage, then decide whether it keeps flying
function onHit(q, c) {
  q.hits.add(c);
  const g = q.g, isB = c === R.boss;
  if (c === q.tgt && !q.settled) { q.settled = true; c.pend = Math.max(0, (c.pend || 0) - q.dmg); }
  let dmg = q.hits.size > 1 && !g.boomer ? q.dmg * 0.8 : q.dmg;
  const shielded = c.vr === 'shield' && !(g.pierce || q.pierce > 0 || g.boom || g.chain || q.special);
  if (shielded) dmg *= 0.3;
  // the blow that kills is heard as the kill only (a hit and a kill sound on the same frame doubled every death)
  hitFx(q, c, !isB && c.hp - dmg * (isB ? modMul('boss') : 1) <= 0);
  if (shielded && gate(0.15)) { fx('fx_spark', q.x, q.y, 0.5, 0.15); sfx('hit_ice', 0, q.x); }
  if (!isB) {
    if (g.push) c.knock = 16 * U;
    if (g.freeze) { c.slow = 2; if (g.freeze !== 2) fx('fx_ice', c.x, aimY(c), 0.5, 0.4); }   // 2: gravity (Boşluk Küresi), no ice
    if (g.burn) { c.burn = 2.2; c.burnD = q.dmg * 0.12; c.burnT = 0.4; }
  }
  if (g.boom) { const near = gridQuery(q.x, q.y + 10 * P, 58 * U + 12 * P);
    for (let i = 0; i < near.length; i++) { const e = near[i]; if (e !== c && !e.dead && Math.hypot(e.x - q.x, aimY(e) - q.y) < 58 * U) { damage(e, q.dmg * 0.5, false, false); if (g.burn) { e.burn = 1.5; e.burnD = q.dmg * 0.08; e.burnT = 0.4; } } }
    gridDone(); }
  if (g.chain) chainBolt(c, q.dmg * 0.6, g.chain);
  runHooks('hit', q, c, isB);
  damage(c, dmg, q.crit, isB);
  if (g.boomer) return;
  if (q.bounce > 0) {
    let best = null, bd = 190 * U;
    for (const e of R.en) { if (e.dead || q.hits.has(e)) continue; const d = Math.hypot(e.x - c.x, e.y - c.y); if (d < bd) { bd = d; best = e; } }
    if (best) { q.bounce--; q.tgt = best; q.home = true; q.settled = true; q.a = Math.atan2(aimY(best) - q.y, best.x - q.x); q.life = Math.max(q.life, 0.7); sfx('tick', 0, q.x, 12); return; }
  }
  if (q.pierce > 0) { q.pierce--; q.home = false; return; }
  spentFx(q, c);
  q.dead = true;
}
function chainBolt(from, dmg, n) {
  let cur = from; const hit = new Set([from]);
  for (let i = 0; i < n; i++) {
    let best = null, bd = 160 * U;
    for (const e of R.en) { if (e.dead || hit.has(e)) continue; const d = Math.hypot(e.x - cur.x, e.y - cur.y); if (d < bd) { bd = d; best = e; } }
    if (!best) break;
    hit.add(best);
    R.bolts.push({ x0: cur.x, y0: aimY(cur), x1: best.x, y1: aimY(best), life: 0.24 });
    fx('fx_thunder', best.x, aimY(best), 0.5, 0.25);
    damage(best, dmg, false, false); cur = best;
  }
  if (hit.size > 1) sfx('magic', 0.1, from.x, 7);
}
// a missed blade / arrow drops and sticks in the ground for a moment
function stickDecal(q) {
  const g = q.g, rot = g.spin ? 0 : Math.round((q.a - (g.ori || 0)) / (Math.PI / 8)) * (Math.PI / 8);
  if (R.decals.length > 24) R.decals.shift();
  R.decals.push({ f: `p_${g.spr}_0`, x: q.x, y: q.y, rot, sc: g.sc || 1, life: 1.6 });
  bits(q.x, q.y, 'q_Rock', 1);
}

// ================================================================ evolved weapons: special attacks
// Every few seconds in a fight an evolved (5-star) weapon fires its signature attack. Each spec is a small
// object with its own update/draw so the effects stay readable and independent.
const specDmg = k => dmgPerShot() * teamPower() * k;
function densest(radius) {   // enemy with the most neighbours
  let best = null, bn = -1;
  const y0 = enemyBox().y0 - 10 * U;
  for (const e of R.en) { if (e.dead || e.y < y0) continue; const near = gridQuery(e.x, e.y, radius); let n = 0; for (let i = 0; i < near.length; i++) { const o = near[i]; if (Math.hypot(o.x - e.x, o.y - e.y) < radius) n++; } gridDone(); if (n > bn) { bn = n; best = e; } }
  return best || (R.boss && R.boss.arrive >= 1 ? R.boss : null);
}
const liveTargets = () => R.en.filter(e => !e.dead && e.y > enemyBox().y0 - 10 * U).concat(R.boss && R.boss.arrive >= 1 ? [R.boss] : []);
function areaHit(x, y, r, dmg, onEach) {
  const near = gridQuery(x, y + 10 * P, r + 14 * P);
  for (let i = 0; i < near.length; i++) { const e = near[i]; if (!e.dead && Math.hypot(e.x - x, (aimY(e) - y) * 1.2) < r) { if (onEach) onEach(e); damage(e, dmg, false, false); } }
  gridDone();
  const b = R.boss; if (b && b.arrive >= 1 && Math.hypot(b.x - x, (aimY(b) - y) * 0.8) < r + 50 * U) damage(b, dmg, false, true);
}
function vfx(kind, col, x, y, s = 1, life = 0.35) { fx(`vx_${kind}_${col}`, x, y, s, life); }
function castSpecial() {
  const g = GUNS[save.gun], L0 = R.heroes[0], T = liveTargets(); if (!L0 || !T.length) return false;
  const sp = g.evo.sp, own = !!(g.neo || g.leg || g.excl);   // late weapons use their own art in the special
  banner2(g.evo.name);
  if (sp === 'orbit') {
    const tgt = densest(90 * U) || pick(T);
    R.specs.push({ k: 'orbit', spr: own ? g.spr : 'Shuriken', glow: own ? g.glow : 'gold', x: L0.x, y: L0.y - 10 * P, sx: L0.x, sy: L0.y - 10 * P, tx: tgt.x, ty: aimY(tgt), t: 0, T: 3.2, hit: new Map(), dmg: specDmg(0.22) });
    sfx('throw_magic', 0); sfx('skill', 0);
  } else if (sp === 'rain') {
    for (let i = 0; i < 16; i++) { const e = pick(T); R.specs.push({ k: 'drop', spr: own ? `p_${g.spr}_0` : 'p_Kunai_0', ori: 0, sc: 1, x: e.x + rand(-30, 30) * U, y: (e === R.boss ? e.y : e.y) + rand(-10, 10) * U, z: 320 * U, vz: 1100 * U, delay: i * 0.07, r: 26 * U, dmg: specDmg(0.18), land: 'cut', stick: 1 }); }
    sfx('throw2', 0);
  } else if (sp === 'volley') {
    for (let i = 0; i < 14; i++) { const e = pick(T), h = pick(R.heroes); R.specs.push({ k: 'arc', spr: own ? `p_${g.spr}_0` : 'p_Arrow_0', sx: h.x, sy: h.y - 10 * P, tx: e.x + rand(-26, 26) * U, ty: e.y + rand(-8, 8) * U, t: -i * 0.05, T: 0.85, hgt: 240 * U, dmg: specDmg(0.18), r: 28 * U }); }
    sfx('throw2', 0);
  } else if (sp === 'column') {
    const e = densest(40 * U) || pick(T);
    R.specs.push({ k: 'column', spr: own ? `p_${g.spr}_0` : 'p_BigKunai_0', col: own ? TRAIL_COL[g.glow] : '#d3a2c0', glow: own ? g.glow : 'magic', x: e.x, t: 0, tele: 0.35, y: H, hit: new Set(), dmg: specDmg(0.9) });
    sfx('elite', 0);
  } else if (sp === 'galaxy') {
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i - 1) * 0.7, tgt = pick(T);
      R.bul.push({ x: L0.x, y: L0.y - 10 * P, a, sp: 700 * U, tgt, dmg: specDmg(0.3), crit: false, g, age: rand(0, 1), life: 2.6, trail: newTrail(), tt: 0, hits: new Set(), pierce: 0, bounce: 0, home: true, from: L0, dist: 0, back: false, wob: 0, settled: true, sc: 2, special: 1 });
    }
    sfx('throw_magic', 0); sfx('magic', 0);
  } else if (sp === 'bloom') {
    const e = densest(90 * U) || pick(T);
    R.specs.push({ k: 'bloom', x: e.x, y: e.y, t: 0, tele: 0.35, done: false, dmg: specDmg(0.8) });
  } else if (sp === 'meteor') {
    for (let i = 0; i < 4; i++) { const e = T[i % T.length]; R.specs.push({ k: 'meteor', spr: own ? g.spr : 'Fireball', x: e.x + rand(-12, 12) * U, y: e.y + rand(-6, 6) * U, t: -i * 0.3, T: 0.75, dmg: specDmg(0.6) }); }
    sfx('throw_fire', 0);
  } else if (sp === 'thunder') {
    const order = T.slice().sort(() => Math.random() - 0.5).slice(0, 6);
    order.forEach((e, i) => R.specs.push({ k: 'strike', tgt: e, t: -i * 0.13, tele: 0.18, dmg: specDmg(0.45), done: false }));
  } else if (sp === 'vortex') {   // a black hole opens on the thickest crowd, drags enemies in, then collapses
    const e = densest(100 * U) || pick(T);
    R.specs.push({ k: 'vortex', spr: g.spr, glow: g.glow, col: TRAIL_COL[g.glow] || '#9a6cff', x: e.x, y: aimY(e), t: 0, T: 2.6, tick: 0, dmg: specDmg(0.16), done: false });
    sfx('elite', 0); sfx('magic', 0, e.x, -7);
  }
  return true;
}
let callNo = 0;
const hushCall = () => { callNo++; const b = $('evoTag'); if (b) b.classList.remove('show'); };   // the fight is over: a call from it (phase two, rage) does not stand on what comes next
function banner2(name, cls = '') {
  const b = $('evoTag'), no = ++callNo; if (!b) return; b.style.top = ''; if (R.boss && !panelOpen()) { holdNotes(1900); noteAside(); if (SS.story) SS.story.hush(); }
  b.innerHTML = '<span></span>'; b.firstChild.textContent = name; b.className = cls;
  requestAnimationFrame(() => {   // measured once translated, and only then shown (unless the fight ended meanwhile): a line so long that it would run over the buttons at one side stands below them
    if (no !== callNo) return;
    const low0 = R.boss && !panelOpen(); if (low0) { b.classList.add('feet'); if (b.offsetHeight > parseFloat(getComputedStyle(b).fontSize) * 1.6) b.classList.add('sm'); b.style.top = feet(b.offsetHeight) + 'px'; }   // in a boss fight at its feet, in one line if smaller letters do it; it grows and leaves downwards there
    const W0 = b.offsetWidth, w = b.firstChild ? b.firstChild.offsetWidth : 0, l = (W0 - w) / 2, h = b.offsetHeight; let y0 = b.offsetTop;
    if (low0) {   // its letters reach a little below their line: with only the edge of a button in the way it moves up a few pixels, as far as the boss's feet allow
      const near = [...document.querySelectorAll('#ui .side .sbtn')].filter(e => e.offsetWidth).map(uiRect).filter(r => l < r.left + r.width && l + w > r.left && y0 < r.top && y0 + h + 4 > r.top).map(r => r.top - h - 4), y = Math.floor(Math.min(...near));
      if (near.length && y >= bossFoot(R.boss) / uiZoom() + 5) { y0 = y; b.style.top = y + 'px'; }
    }
    const y1 = y0 + h, up = low0 ? 0 : Math.max(8, (y1 - y0) * 0.35), dn = (y1 - y0) * (low0 ? 0.7 : 0.35); let low = 0, half = W0 / 2 - 4;
    for (const s of document.querySelectorAll('#ui .side')) {
      const q = [...s.querySelectorAll('.sbtn,.sbtn>span')].filter(e => e.offsetWidth).map(uiRect);
      if (q.some(r => l < r.left + r.width && l + w > r.left && y0 - Math.min(up, 8) < r.bottom && y1 + (low0 ? 3 : 0) > r.top)) low = Math.max(low, ...q.map(r => r.bottom));
      else for (const r of q) if (y0 - up < r.bottom && y1 + dn > r.top) half = Math.min(half, r.left < W0 / 2 ? W0 / 2 - r.left - r.width : r.left - W0 / 2);
    }
    b.style.setProperty('--pop', Math.max(1, Math.min(1.6, 2 * half / (w || 1))).toFixed(2));   // it lands from above: no wider than the screen, nor over a button
    if (low) {   // below the buttons of one side it can meet those of the other (Festival at the right, Yılbaşı at the left): looked at again until it is free
      const Q = [...document.querySelectorAll('#ui .side .sbtn,#ui .side .sbtn>span')].filter(e => e.offsetWidth).map(uiRect).filter(r => l < r.left + r.width && l + w > r.left).sort((a, c) => a.top - c.top);
      for (const r of Q) if (low + 6 < r.bottom && low + 6 + y1 - y0 + dn > r.top) low = r.bottom;   // with the room it needs while it grows
      b.style.top = low + 6 + 'px';
    }
    void b.offsetWidth; b.classList.add('show');
  });
}
// a stage step: the progress bar flashes and its label pops (it used to be a note in the middle of the screen)
function stepFlash() { uiKey = ''; }   // the knot of the finished step is tied in updateUI
function updateSpecs(dt) {
  for (const sp of R.specs) {
    sp.t += dt;
    if (sp.k === 'orbit') {
      const k = sp.t / sp.T, go = Math.min(1, sp.t / 0.7), back = Math.max(0, (sp.t - (sp.T - 0.7)) / 0.7);
      const cx = lerp(lerp(sp.sx, sp.tx, go), R.heroes[0] ? R.heroes[0].x : sp.sx, back), cy = lerp(lerp(sp.sy, sp.ty, go), R.heroes[0] ? R.heroes[0].y - 10 * P : sp.sy, back);
      sp.x = cx; sp.y = cy; sp.rad = (34 + 18 * Math.sin(sp.t * 3)) * U;
      for (const [e, cd] of sp.hit) if (cd - dt <= 0) sp.hit.delete(e); else sp.hit.set(e, cd - dt);
      for (const e of R.en) if (!e.dead && !sp.hit.has(e) && Math.hypot(e.x - cx, aimY(e) - cy) < sp.rad + 14 * U) { sp.hit.set(e, 0.3); damage(e, sp.dmg, false, false); fx('fx_spark', e.x, aimY(e), 0.5, 0.15); sfx('hit', 0.05, e.x); }
      const b = R.boss; if (b && b.arrive >= 1 && !sp.hit.has(b) && Math.hypot(b.x - cx, aimY(b) - cy) < sp.rad + 60 * U) { sp.hit.set(b, 0.25); damage(b, sp.dmg, false, true); }
      if (k >= 1) sp.dead = true;
    } else if (sp.k === 'drop') {
      if (sp.t < sp.delay) continue;
      sp.z -= sp.vz * dt;
      if (sp.z <= 0) { sp.dead = true; areaHit(sp.x, sp.y - 6 * P, sp.r, sp.dmg); fx('fx_cut', sp.x, sp.y - 4 * P, 0.5, 0.18); puff(sp.x, sp.y, 1); if (sp.stick && R.decals.length < 30) R.decals.push({ f: sp.spr, x: sp.x, y: sp.y - 3 * P, rot: Math.PI / 2, sc: 1, life: 1.4 }); sfx('hit2', 0.05, sp.x); }
    } else if (sp.k === 'arc') {
      if (sp.t < 0) continue;
      if (sp.t >= sp.T) { sp.dead = true; areaHit(sp.tx, sp.ty - 6 * P, sp.r, sp.dmg); vfx('burst', 'leaf', sp.tx, sp.ty - 6 * P, 0.5, 0.25); puff(sp.tx, sp.ty, 1); if (R.decals.length < 30) R.decals.push({ f: sp.spr, x: sp.tx, y: sp.ty - 3 * P, rot: Math.PI / 2 - 0.4, sc: 1, life: 1.4 }); sfx('hit3', 0.05, sp.tx); }
    } else if (sp.k === 'column') {
      if (sp.t < sp.tele) continue;
      const v = 2600 * U; sp.y -= v * dt;
      for (const e of R.en) if (!e.dead && !sp.hit.has(e) && Math.abs(e.x - sp.x) < 30 * U && e.y > sp.y) { sp.hit.add(e); e.knock = 20 * U; damage(e, sp.dmg, true, false); vfx('burst', sp.glow || 'magic', e.x, aimY(e), 0.5, 0.25); }
      const b = R.boss; if (b && !sp.hit.has(b) && Math.abs(b.x - sp.x) < 70 * U && b.y > sp.y) { sp.hit.add(b); damage(b, sp.dmg, true, true); }
      if (!sp.fx) { sp.fx = 1; R.flash = 0.25; R.shake = 7; sfx('boom', 0); }
      if (sp.y < -80) sp.dead = true;
      sp.life = (sp.life || 0) + dt;
    } else if (sp.k === 'bloom') {
      if (!sp.done && sp.t >= sp.tele) {
        sp.done = true; R.flash = 0.15; R.shake = 5; sfx('hit_ice', 0, sp.x); sfx('magic', 0, sp.x, -5);
        vfx('ring', 'ice', sp.x, sp.y - 6 * P, 2.5, 0.5); vfx('burst', 'ice', sp.x, sp.y - 6 * P, 1.5, 0.4);
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; fx('fx_ice', sp.x + Math.cos(a) * 55 * U, sp.y + Math.sin(a) * 30 * U - 6 * P, 0.5, 0.5); }
        areaHit(sp.x, sp.y - 6 * P, 95 * U, sp.dmg, e => { e.slow = 3.5; });
      }
      if (sp.t > 0.9) sp.dead = true;
    } else if (sp.k === 'meteor') {
      if (sp.t >= sp.T) {
        sp.dead = true; R.shake = Math.max(R.shake, 6); sfx('boom', 0, sp.x); sfx('hit_fire', 0, sp.x);
        vfx('burst', 'fire', sp.x, sp.y - 8 * P, 1.5, 0.4); vfx('ring', 'fire', sp.x, sp.y - 4 * P, 1.5, 0.45);
        part({ k: 'anim', a: 'fx_smoke', x: sp.x, y: sp.y + 4 * P, s: 1.5, life: 0.6, max: 0.6, ay: 1, alpha: 0.85 }); bits(sp.x, sp.y - 6 * P, 'q_Fire', 7);
        areaHit(sp.x, sp.y - 6 * P, 70 * U, sp.dmg, e => { e.burn = 2.5; e.burnD = sp.dmg * 0.1; e.burnT = 0.4; });
      }
    } else if (sp.k === 'vortex') {
      const r = 115 * U * Math.min(1, sp.t / 0.4);
      if (sp.t < sp.T) {
        for (const e of R.en) {   // the pull: everything near slides toward the centre and is slowed
          if (e.dead) continue; const dx = sp.x - e.x, dy = sp.y - aimY(e), d = Math.hypot(dx, dy);
          if (d < r * 1.25 && d > 6 * U) { const k = Math.min(1, dt * 2.4); e.x += dx * k * 0.6; e.y += dy * k * 0.35; e.slow = Math.max(e.slow || 0, 0.4); }
        }
        sp.tick -= dt;
        if (sp.tick <= 0) { sp.tick = 0.22; areaHit(sp.x, sp.y, r, sp.dmg); if (gate(0.3)) sfx('magic', 0.05, sp.x, -10); }
        if (R.parts.length < 170 && Math.random() < 0.8) {   // matter streaming in
          const a = rand(0, TAU), d = rand(60, 120) * U, x = sp.x + Math.cos(a) * d, y = sp.y + Math.sin(a) * d * 0.6;
          R.parts.push(mkPart({ k: 'streak', x, y, vx: (sp.x - x) * 2.6, vy: (sp.y - y) * 2.6, len: 3 * P, ramp: [sp.col, sp.col, '#ffffff'], life: 0.3, max: 0.3, add: true }));
        }
      } else if (!sp.done) {   // collapse
        sp.done = true; R.flash = 0.2; R.shake = Math.max(R.shake, 8); sfx('boom', 0, sp.x); sfx('elite', 0);
        vfx('ring', sp.glow, sp.x, sp.y, 2.6, 0.5); vfx('burst', sp.glow, sp.x, sp.y, 1.8, 0.4);
        areaHit(sp.x, sp.y, 130 * U, sp.dmg * 5);
      }
      if (sp.t > sp.T + 0.35) sp.dead = true;
    } else if (sp.k === 'strike') {
      if (!sp.done && sp.t >= sp.tele) {
        sp.done = true; const e = sp.tgt; if (!e || e.dead) { sp.dead = true; continue; }
        sp.x = e.x; sp.y = aimY(e); R.flash = Math.max(R.flash, 0.12); sfx('magic', 0.05, e.x, 5);
        vfx('burst', 'ice', sp.x, sp.y, 1, 0.3); fx('fx_thunder', sp.x, sp.y, 0.5, 0.3);
        damage(e, sp.dmg, false, e === R.boss); if (e !== R.boss) chainBolt(e, sp.dmg * 0.5, 2);
      }
      if (sp.t > sp.tele + 0.22) sp.dead = true;
    }
  }
  prune(R.specs, K_ALIVE);
}
function drawSpecs(t) {
  for (const sp of R.specs) {
    if (sp.k === 'orbit') {
      const n = 6;
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22; spr(`vx_glow40_${sp.glow || 'gold'}`, sp.x, sp.y, 1, 0.5, 0.5); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      for (let i = 0; i < n; i++) {
        const a = sp.t * 7 + i / n * TAU, x = sp.x + Math.cos(a) * sp.rad, y = sp.y + Math.sin(a) * sp.rad * 0.7;
        for (let k = 1; k <= 2; k++) { const a2 = a - k * 0.25; ctx.globalAlpha = 0.35 / k; spr(pName(sp.spr || 'Shuriken', t - k * 0.04, 0) || `p_${sp.spr || 'Shuriken'}_0`, sp.x + Math.cos(a2) * sp.rad, sp.y + Math.sin(a2) * sp.rad * 0.7, 1, 0.5, 0.5, false, 0, '#fce2ca'); }
        ctx.globalAlpha = 1; { const pn = pName(sp.spr || 'Shuriken', t + i * 0.05, 0); spr(pn || `p_${sp.spr || 'Shuriken'}_${Math.floor(t * 20 + i) % 2}`, x, y, 1, 0.5, 0.5); }
      }
    } else if (sp.k === 'drop') {
      if (sp.t < sp.delay) { ctx.globalAlpha = 0.5; ellipse(sp.x, sp.y, 7 * P, 3 * P); ctx.fillStyle = 'rgba(19,27,27,0.35)'; ctx.fill(); ctx.globalAlpha = 1; continue; }
      ctx.fillStyle = 'rgba(19,27,27,0.35)'; ellipse(sp.x, sp.y, 6 * P * (1 - sp.z / (400 * U)), 2.5 * P, 0, 0, TAU); ctx.fill();
      for (let k = 1; k <= 6; k++) { ctx.globalAlpha = 0.5 * (1 - k / 7); prect(sp.x - P / 2, sp.y - sp.z - k * 4 * P, P, 3 * P, '#fce2ca'); }
      ctx.globalAlpha = 1;
      { const pn = pName(sp.spr.replace(/^p_|_0$/g, ''), sp.t, Math.PI / 2); if (pn) spr(pn, sp.x, sp.y - sp.z, 1, 0.5, 0.5); else spr(sp.spr, sp.x, sp.y - sp.z, sp.sc, 0.5, 0.5, false, Math.PI / 2); }
    } else if (sp.k === 'arc') {
      if (sp.t < 0) continue;
      const u = sp.t / sp.T, x = lerp(sp.sx, sp.tx, u), gy = lerp(sp.sy, sp.ty, u), y = gy - Math.sin(Math.PI * u) * sp.hgt;
      const u2 = Math.min(1, u + 0.02), x2 = lerp(sp.sx, sp.tx, u2), y2 = lerp(sp.sy, sp.ty, u2) - Math.sin(Math.PI * u2) * sp.hgt;
      ctx.fillStyle = 'rgba(19,27,27,0.3)'; ellipse(x, gy, 5 * P, 2 * P); ctx.fill();
      { const ang = Math.atan2(y2 - y, x2 - x), pn = pName(sp.spr.replace(/^p_|_0$/g, ''), sp.t, ang); if (pn) spr(pn, x, y, 1, 0.5, 0.5); else spr(sp.spr, x, y, 1, 0.5, 0.5, false, Math.round(ang / (Math.PI / 8)) * (Math.PI / 8)); }
    } else if (sp.k === 'column') {
      if (sp.t < sp.tele) {   // telegraph: thin blinking guide line
        if (Math.floor(t * 20) % 2) for (let y = 140; y < H - 170; y += 4 * P) prect(sp.x - P / 2, y, P, 2 * P, sp.col || '#d3a2c0');
        continue;
      }
      const a = clamp(1 - (sp.life || 0) / 0.5, 0, 1);
      ctx.globalAlpha = a * 0.55; prect(sp.x - 9 * P, sp.y, 18 * P, H - sp.y, sp.col || '#d3a2c0'); ctx.globalAlpha = a; prect(sp.x - 3 * P, sp.y, 6 * P, H - sp.y, '#ffffff'); ctx.globalAlpha = 1;
      { const b = sp.spr || 'p_BigKunai_0', pn = pName(b.replace(/^p_|_0$/g, ''), sp.t, -Math.PI / 2); if (pn) spr(pn, sp.x, sp.y, 2, 0.5, 0.5); else spr(b, sp.x, sp.y, 1, 0.5, 0.5, false, -Math.PI / 2); }   // the giant blade at a whole 2x
    } else if (sp.k === 'bloom') {
      if (sp.t < sp.tele) { const k = sp.t / sp.tele; ctx.lineWidth = P; ctx.strokeStyle = Math.floor(t * 20) % 2 ? '#8feff1' : '#ffffff'; ellipse(sp.x, sp.y, 95 * U * k, 50 * U * k); ctx.stroke(); }
    } else if (sp.k === 'meteor') {
      const u = clamp(sp.t / sp.T, 0, 1);
      if (sp.t > -0.3) {   // landing marker
        const pulse = Math.floor(t * 14) % 2;
        ctx.lineWidth = P; ctx.strokeStyle = pulse ? '#e0394c' : '#ffe18d'; ellipse(sp.x, sp.y, 30 * U, 14 * U); ctx.stroke();
        ctx.fillStyle = `rgba(224,57,76,${0.12 + 0.2 * u})`; ellipse(sp.x, sp.y, 30 * U * u, 14 * U * u); ctx.fill();
      }
      if (sp.t >= 0) {
        const mx = sp.x + (1 - u) * 160 * U, my = sp.y - 8 * P - (1 - u) * 420 * U;
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; spr(sp.spr === 'Dragon' ? 'vx_glow40_dragon' : 'vx_glow40_fire', mx, my, 1, 0.5, 0.5); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        { const pn = pName(sp.spr || 'Fireball', t, Math.atan2(420, -160)); if (pn) spr(pn, mx, my, 2, 0.5, 0.5); else spr(`p_Fireball_${Math.floor(t * 12) % 4}`, mx, my, 2, 0.5, 0.5, false, Math.round((Math.atan2(420, -160) - (-Math.PI / 4)) / (Math.PI / 8)) * (Math.PI / 8)); }   // the hand-lit fireball, falling
        if (Math.random() < 0.7) part({ k: 'float', f: `q_Fire_${Math.floor(Math.random() * (AN.q_Fire || 1))}`, x: mx + rand(-6, 6) * U, y: my + rand(-6, 6) * U, vx: rand(10, 40) * U, vy: rand(-60, -20) * U, life: 0.4, max: 0.4 });
      }
    } else if (sp.k === 'vortex') {
      const grow = Math.min(1, sp.t / 0.4), fade = sp.t > sp.T ? Math.max(0, 1 - (sp.t - sp.T) / 0.35) : 1, R0 = 115 * U * grow;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (0.35 + 0.1 * Math.sin(t * 9)) * fade; spr(`vx_glow40_${sp.glow}`, sp.x, sp.y, 3 * grow, 0.5, 0.5);
      for (let k = 0; k < 4; k++) {   // spiral arms in hard pixels, turning inward
        for (let j = 1; j <= 14; j++) {
          const u = j / 14, rr = R0 * u, a = -t * 5.5 + k * TAU / 4 + u * 3.2;
          ctx.globalAlpha = fade * (0.25 + 0.75 * (1 - u));
          prect(snap(sp.x + Math.cos(a) * rr) - P, snap(sp.y + Math.sin(a) * rr * 0.55) - P, 2 * P, 2 * P, u < 0.35 ? '#ffffff' : sp.col);
        }
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = fade;
      ctx.fillStyle = 'rgba(8,4,15,0.85)'; ellipse(sp.x, sp.y, 16 * P * grow, 9 * P * grow); ctx.fill();   // the hole
      ctx.lineWidth = P; ctx.strokeStyle = Math.floor(t * 16) % 2 ? sp.col : '#ffffff'; ellipse(sp.x, sp.y, 17 * P * grow, 10 * P * grow); ctx.stroke();
      { const pn = pName(sp.spr, t, 0); if (pn) spr(pn, sp.x, sp.y, 2, 0.5, 0.5); }
      ctx.globalAlpha = 1;
    } else if (sp.k === 'strike') {
      const e = sp.tgt; if (!e) continue;
      const x = sp.done ? sp.x : e.x, y = sp.done ? sp.y : aimY(e);
      if (!sp.done) { if (sp.t > -0.05 && Math.floor(t * 24) % 2) { ctx.lineWidth = P; ctx.strokeStyle = '#8feff1'; ellipse(x, y + 8 * P, 12 * P, 5 * P); ctx.stroke(); } continue; }
      const pts = [[x + rand(-10, 10) * U, 120]]; const seg = 7;
      for (let i = 1; i < seg; i++) pts.push([x + rand(-16, 16) * U, lerp(120, y, i / seg)]);
      pts.push([x, y]);
      for (const [col, sz] of [['#548789', 4], ['#8feff1', 2], ['#ffffff', 1]]) for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) / P);
        for (let k = 0; k <= n; k++) prect(lerp(ax, bx, k / n) - sz * P / 2, lerp(ay, by, k / n) - sz * P / 2, sz * P, sz * P, col);
      }
    }
  }
}

// ================================================================ ultimate: Shuriken Storm (charges with kills)
function useUlt() {
  if (R.ult < 1 || R.ultT > 0 || !R.sq || R.sq.ko > 0) return;
  R.ult = 0; R.ultT = 5; R.ultFull = 0; R.flash = 0.25; R.shake = 4;
  for (const h of R.heroes) { fx('fx_circlew', h.x, h.y - 8 * P, 1, 0.35); fx('fx_aura', h.x, h.y, 1, 0.4, 1); }
  banner('FIRTINA!', '5 saniye x3 atış hızı'); sfx('skill', 0); uiKey = ''; runHooks('ult');
  if (save.tut) save.tut.ult = true;
}

// ================================================================ squad: input, AI steering, health
const keys = {};
const KEYMAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
const typing = e => e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
window.addEventListener('keydown', e => { const k = KEYMAP[e.code]; if (!k || typing(e)) return; keys[k] = true; e.preventDefault(); });
window.addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; R.joy = null; });
const JOY_R = 52;
const panelOpen = () => !$('panel').classList.contains('hidden');
cv.addEventListener('pointerdown', e => {
  if (R.joy || panelOpen() || e.clientY < 130 || e.clientY > H - 150) return;
  e.preventDefault(); audioInit();
  R.joy = { id: e.pointerId, ox: e.clientX - GX, oy: e.clientY, x: e.clientX - GX, y: e.clientY, t: 0 };
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
});
window.addEventListener('pointermove', e => {
  const j = R.joy; if (!j || e.pointerId !== j.id) return;
  j.x = e.clientX - GX; j.y = e.clientY;
  const dx = j.x - j.ox, dy = j.y - j.oy, d = Math.hypot(dx, dy), m = JOY_R * 1.25;
  if (d > m) { j.ox = j.x - dx / d * m; j.oy = j.y - dy / d * m; }
});
const joyEnd = e => { if (R.joy && e.pointerId === R.joy.id) R.joy = null; };
window.addEventListener('pointerup', joyEnd); window.addEventListener('pointercancel', joyEnd);
function moveInput() {
  let x = 0, y = 0;
  const j = R.joy;
  if (j) { const dx = j.x - j.ox, dy = j.y - j.oy, d = Math.hypot(dx, dy); if (d > JOY_R * 0.12) { const m = Math.min(1, d / JOY_R); x = dx / d * m; y = dy / d * m; } }
  const kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), ky = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
  if (kx || ky) { const d = Math.hypot(kx, ky); x = kx / d; y = ky / d; }
  return { x, y };
}
// autopilot: drift to a calm spot under the enemies, step out of lob landing zones, sidestep incoming orbs,
// keep clear of the boss body and walk into the safe gap of a boss shockwave. It is a decent dodger, not a perfect
// one (it reacts late and only half-heartedly), so some hits land and steering by hand pays off.
const AI_DODGE = 0.5, STEER = { x: 0, y: 0 };
function aiSteer() {
  const sq = R.sq, b = R.boss;
  let tx = F.S.x + Math.sin(R.t * 0.45) * 36 * U, ty = F.S.y + (b && b.sink ? Math.min(b.sink * 0.5, Math.max(0, dockY - 36 * U - F.S.y)) : 0);   // a boss that stands lower: the squad gives way, but not behind the cards
  if (R.phase === 'fight' && R.en.length) { let cx = 0; for (const e of R.en) cx += e.x; tx = lerp(tx, cx / R.en.length, 0.35); }
  // rings: the gap nearest to the squad, in the next ring that has not passed it yet
  let gaps = b && b.tele > 0 && b.teleK === 'slam' ? b.gaps : null, wr = -1e9;
  if (b && b.arrive >= 1) { const d0 = Math.hypot(sq.x - b.x, (sq.y - b.y) / 0.6); for (const p of R.eb) if (p.k === 'wave' && !p.dead && p.r < d0 + 16 * U) { const at = p.r - (p.wait || 0) * p.sp; if (at > wr) { wr = at; gaps = p.gaps; } } }
  if (b && b.arrive >= 1 && gaps) {
    const a = Math.atan2((sq.y - b.y) / 0.6, sq.x - b.x), d = Math.max(170 * U, Math.hypot(sq.x - b.x, (sq.y - b.y) / 0.6));
    let best = gaps[0], bd = 9;
    for (const g of gaps) { let dd = Math.abs(((g - a) % TAU + TAU + Math.PI) % TAU - Math.PI); if (dd < bd) { bd = dd; best = g; } }
    tx = b.x + Math.cos(best) * d; ty = b.y + Math.sin(best) * d * 0.6;
  }
  let vx = tx - sq.x, vy = ty - sq.y; const dd = Math.hypot(vx, vy), k = 1 / Math.max(dd, 70 * U);
  vx *= k; vy *= k;
  if (R.mode) for (const e of R.en) { if (e.dead || !e.rush) continue; const dx = sq.x - e.x, dy = sq.y - e.y, d = Math.hypot(dx, dy) || 1, r0 = 110 * U; if (d < r0) { const w = (1 - d / r0) * 2.4; vx += dx / d * w; vy += dy / d * w; } }
  for (const p of R.eb) {
    if (p.k === 'lob') {
      const dx = sq.x - p.tx, dy = sq.y - p.ty, d = Math.hypot(dx, dy) || 1, r0 = 80 * U;
      if (d < r0 && p.t > p.T * 0.45) { const w = (1 - d / r0) * 3.2 * AI_DODGE; vx += dx / d * w; vy += dy / d * w; }
    } else if (p.k !== 'orb' && MOVES[p.k] && MOVES[p.k].steer) { STEER.x = STEER.y = 0; MOVES[p.k].steer(p, sq, STEER); vx += STEER.x * AI_DODGE; vy += STEER.y * AI_DODGE; }
    else if (p.k === 'orb' || p.vx) {
      const rx = sq.x - p.x, ry = sq.y - 8 * P - p.y, v2 = p.vx * p.vx + p.vy * p.vy || 1;
      const tc = clamp((rx * p.vx + ry * p.vy) / v2, 0, 0.9), cx = rx - p.vx * tc, cy = ry - p.vy * tc, cd = Math.hypot(cx, cy) || 1, r0 = 52 * U;
      if (cd < r0) { const w = (1 - cd / r0) * 2.6 * AI_DODGE; vx += cx / cd * w; vy += cy / cd * w; }
    }
  }
  if (b && b.arrive >= 1) { const dx = sq.x - b.x, dy = (sq.y - b.y) / 0.6, d = Math.hypot(dx, dy) || 1; if (d < 150 * U) { vx += dx / d * 1.5; vy += dy / d * 1.5; } }
  // columns (beam / charge): step sideways out of the marked lane, toward the roomier side
  const lane = b && ((b.tele > 0 && (b.teleK === 'beam' || b.teleK === 'charge')) || b.dash) ? b.lineX : null;
  const beam = R.eb.find(p => p.k === 'beam');
  for (let li = 0; li < 2; li++) {   // the lane and the beam, without an array per frame
    const lx = li === 0 ? lane : beam ? beam.x : null;
    if (lx === null || lx === undefined) continue;
    const dx = sq.x - lx; if (Math.abs(dx) < 75 * U) { const dir = Math.abs(dx) > 4 * U ? Math.sign(dx) : (lx < W / 2 ? 1 : -1); vx += (dir * 3.5 * (1 - Math.abs(dx) / (75 * U)) + dir * 0.6) * AI_DODGE; }
  }
  const m = Math.hypot(vx, vy); if (m > 1) { vx /= m; vy /= m; }
  return { x: vx * 0.85, y: vy * 0.85 };
}
function hurtSquad(dmg, x, y) {
  const sq = R.sq;
  if (!sq || sq.ko > 0 || sq.inv > 0) return false;
  for (const f of HOOKS.block) if (f(dmg, x, y)) { sq.inv = 0.7; return false; }   // a shield took the blow
  dmg = Math.max(1, Math.round(dmg * modMul('taken') * (1 + Math.min(0.6, (ddaK() - 1) / 3))));   // adaptive: at most +60%
  sq.hp -= dmg; sq.inv = 0.7; sq.hit = 0.25; sq.calm = 0;
  R.shake = Math.max(R.shake, 4); R.hurt = 0.35;
  const L0 = R.heroes[0];
  addText(clamp((L0 ? L0.x : x) + rand(-10, 10) * U, 40 * U, W - 40 * U), (L0 ? L0.y : y) - 30 * P, '-' + dmg, 'hurt');
  fx('fx_cut', x || 0, y || 0, 0.5, 0.2);
  sfx('hurt', 0, x); sfx('voice', 0, x, rand(-2, 2));
  runHooks('hurt', dmg);
  if (sq.hp <= 0) knockout();
  else if (!R.mode && save.tut && !save.tut.hp && sq.hp < sq.maxHp * 0.6) { save.tut.hp = 1; toast('Can biterse bir aşama geri düşersin: güçlen ya da parmağınla kaç!'); }
  return true;
}
function knockout() {
  const sq = R.sq;
  sq.hp = 0; sq.ko = 3; sq.vx = sq.vy = 0; R.joy = null;
  R.eb.length = 0;
  for (const e of R.en) e.kb = 240 * U;
  for (const h of R.heroes) puff(h.x, h.y, 2);
  R.shake = 6;
  if (R.mode) { /* survival etc. end through HOOKS.ko */ }
  else if (R.boss) bossFail();
  else {
    // a knockout costs one step of the stage (the boss gate too), so a low health bar is worth reacting to
    R.koPrev = { sub: save.sub, kills: save.kills, ready: save.bossReady, stage: save.stage };
    if (save.bossReady) save.bossReady = false; else if (save.sub > 1) save.sub--;
    save.kills = 0; R.koN = (R.koN || 0) + 1;
    sfx('fail', 0); koCard();
  }
  uiKey = '';
  runHooks('ko');
}
// the knockout card: what was lost and the quickest ways to get stronger (closes itself after a few seconds)
function koCard() {
  const old = document.getElementById('koCard'); if (old) old.remove();
  if (R.psave) return;   // nobody is looking: the power-save screen keeps its calm summary
  if (panelOpen()) { toast(`Bir aşama geri: ${save.stage}-${save.sub}`); return; }   // reading or buying: the menu stays (it used to be shut by this card)
  const SSx = window.SS, can = k => !SSx || !SSx.unlocked || SSx.unlocked(k), gunIco = ($('gunIcoImg') || document.querySelector('.gunico') || {}).src || 'assets/ui/wi_Shuriken.png';
  const c = el(`<div id="koCard" class="ko-card"><b>YENİLDİN!</b><span>Bir aşama geri: ${save.stage}-${save.sub}</span>
    <small>Düşmanlar seni geçti. Biraz güçlen, sonra devam!</small>
    <div class="ko-acts"><button class="btn green" data-k="power"><img src="assets/ui/kit/i_sword.png" alt="">Güç</button>${can('guns') ? `<button class="btn blue" data-k="guns"><img src="assets/ui/kit/i_shuriken.png" alt="">Silah</button>` : ''}${can('team') ? '<button class="btn purple" data-k="team"><img src="assets/ui/kit/i_hood.png" alt="">Takım</button>' : ''}</div></div>`);
  // get back up at once and keep the step (rewarded ad; in the ad-free release it is simply given)
  const Ads = SSx && SSx.Ads, prev = R.koPrev;
  if (Ads && Ads.available && Ads.available('revive') && prev) {
    const rv = el('<button class="btn yellow ko-rev"><img src="assets/ui/play.png" alt="">HEMEN KALK<small>Aşama ilerlemen gitmesin</small></button>');
    c.appendChild(rv);
    rv.onclick = async () => {
      c.remove(); R.paused = true;
      const ok = await Ads.show('revive'); R.paused = false; last = performance.now();
      if (ok && R.sq && save.stage === prev.stage) { R.sq.ko = 0.01; save.sub = prev.sub; save.kills = prev.kills; save.bossReady = prev.ready; banner('GERİ DÖNDÜN!', 'İlerleme korundu'); sfx('skill', 0); uiKey = ''; persist(); }
    };
  }
  document.body.appendChild(c);
  const close = () => { c.classList.add('out'); setTimeout(() => c.remove(), 250); };
  c.querySelectorAll('button[data-k]').forEach(b => b.onclick = () => {
    sfx('click'); close();
    if (b.dataset.k === 'power') { const u = document.querySelector('.ucard[data-up="power"]'); if (u) { u.classList.remove('ko-hint'); void u.offsetWidth; u.classList.add('ko-hint'); setTimeout(() => u.classList.remove('ko-hint'), 2600); } }
    else PANELS[b.dataset.k]();
  });
  setTimeout(() => { if (c.isConnected) close(); }, 6000);
}
function updateSquad(dt) {
  const sq = R.sq; if (!sq) return;
  sq.maxHp = sqMaxHp();
  if (sq.inv > 0) sq.inv -= dt; if (sq.hit > 0) sq.hit -= dt; sq.calm += dt;
  if (sq.ko > 0) {
    sq.ko -= dt; sq.hp = sq.maxHp * clamp(1 - sq.ko / 3, 0, 1);
    if (sq.ko <= 0) { sq.ko = 0; sq.hp = sq.maxHp; sq.inv = 1.5; for (const h of R.heroes) puff(h.x, h.y, 2); }
  } else if (sq.calm > 4 && sq.hp < sq.maxHp) sq.hp = Math.min(sq.maxHp, sq.hp + sq.maxHp * TUNE.regen * dt);   // health comes back slowly, so waves add up
  sq.hp = Math.min(sq.hp, sq.maxHp);
  sq.lag = sq.lag > sq.hp ? Math.max(sq.hp, sq.lag - sq.maxHp * 0.5 * dt) : sq.hp;
  // control: your finger always wins; 0.7 s after you let go the autopilot takes over again
  let inp = { x: 0, y: 0 };
  if (sq.ko <= 0) {
    const man = moveInput();
    if (man.x || man.y) { inp = man; R.ctrlT = 0.7; if (!R.manual) { R.manual = true; ctrlBadge(); } }
    else if (R.ctrlT > 0) R.ctrlT -= dt;
    else { if (R.manual) { R.manual = false; ctrlBadge(); } inp = aiSteer(); }
  }
  if (sq.mire > 0) sq.mire -= dt;
  const SPD = 210 * U * (sq.mire > 0 ? 0.5 : 1), k = Math.min(1, dt * (R.manual ? 12 : 6));
  sq.vx = lerp(sq.vx, inp.x * SPD, k); sq.vy = lerp(sq.vy, inp.y * SPD, k);
  if (Math.abs(sq.vx) < 2 && !inp.x) sq.vx = 0; if (Math.abs(sq.vy) < 2 && !inp.y) sq.vy = 0;
  const hb = heroBox();
  sideT -= dt;
  if (sideT <= 0) { sideT = 0.5; lidNow(); sideRects = Array.from(document.querySelectorAll('#ui .side')).map(el => el.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0).map(r => ({ left: r.left - GX, right: r.right - GX, top: r.top, bottom: r.bottom, width: r.width, height: r.height })); }
  sq.x = clamp(sq.x + sq.vx * dt, hb.x0, hb.x1); sq.y = clamp(sq.y + sq.vy * dt, hb.y0, hb.y1);
  avoidSides(sq, 24 * U);
  const b = R.boss;
  if (b && b.arrive >= 1 && sq.ko <= 0 && !b.mv) {
    const dx = sq.x - b.x, dy = (sq.y - b.y) / 0.6, d = Math.hypot(dx, dy), rr = 100 * U;
    if (d < rr) { const n = d || 1; sq.x = clamp(b.x + dx / n * rr, hb.x0, hb.x1); sq.y = clamp(b.y + dy / n * rr * 0.6, hb.y0, hb.y1); hurtSquad(hpBase() * 0.12, sq.x, sq.y - 8 * P); }
  }
  const adv = R.phase === 'advance' || R.phase === 'wait' && false;
  const fb = followBox();
  for (const h of R.heroes) {
    const ox = h.x, oy = h.y;
    if (h.i === 0) { h.x = sq.x; h.y = sq.y; }
    else if (sq.ko <= 0) { const t = avoidSides(clampBox(slotPos(h.slot, sq), fb), 20 * U), f = Math.min(1, dt * 7); h.x = lerp(h.x, t.x, f); h.y = lerp(h.y, t.y, f); }
    const sp = Math.hypot(h.x - ox, h.y - oy) / Math.max(dt, 1e-4);
    h.spd = lerp(h.spd || 0, sp, Math.min(1, dt * 10));
    if (h.atk > 0) h.atk -= dt;
    const walking = h.spd > 30 * U || (adv && sq.ko <= 0);
    h.moving = walking;
    if (walking) {
      const wf = Math.floor(h.walk); h.walk += dt * 8; if (h.i === 0 && Math.floor(h.walk) !== wf && Math.floor(h.walk) % 2 === 0) step(h.x);
      if (h.atk <= 0) h.dir = h.spd > 30 * U ? dirOf(h.x - ox, h.y - oy) : 'u';
      h.dust = (h.dust || 0) - dt;
      if (h.dust <= 0) { h.dust = 0.45; part({ k: 'anim', a: 'fx_smoke', x: h.x, y: h.y + 2 * P, s: 0.5, life: 0.3, max: 0.3, ay: 1, alpha: 0.25 }); }
    } else if (h.atk <= 0 && R.phase === 'advance') h.dir = 'u';
    else if (h.atk <= 0 && (h.dir === 'u' || h.dir === 'd') && R.phase !== 'advance') h.dir = h.x < W / 2 ? 'r' : 'l';   // standing: guard stance, facing the middle
    // a quiet moment (no throw, no step for a while): now and then a ninja looks to the other side, hops or glances
    // at you; a throw, a step or a celebration ends it at once
    if (walking || h.atk > 0 || sq.ko > 0 || R.cheerT > 0 || R.ultT > 0) { h.idleT = 0; h.fid = ''; }
    else if (h.fid) { h.fidT -= dt; if (h.fidT <= 0) { h.fid = ''; h.idleT = 0; h.fidGap = rand(1.5, 3.5); } }   // standing still is short in this game: the boss walking in, the end of a wave
    else if ((h.idleT = (h.idleT || 0) + dt) > (h.fidGap || 1.5)) { h.fid = FIDGETS[Math.floor(Math.random() * FIDGETS.length)]; h.fidT = h.fid === 'hop' ? 0.42 : 0.9; }
  }
}

// ================================================================ enemy & boss attacks
function lob(e) {
  const L0 = R.heroes[0]; if (!L0) return;
  const tx = L0.x + rand(-14, 14) * U + R.sq.vx * 0.25, ty = L0.y + rand(-8, 8) * U + R.sq.vy * 0.25;
  R.eb.push({ k: 'lob', sx: e.x, sy: e.y - 10 * P, tx, ty, t: 0, T: 1.3, r: 6 * P, dmg: hpBase() * 0.09, spr: e.d.shot });
  sfx('lob');
}
function orb(x, y, a, sp, dmg, r = 5, sprite) { R.eb.push({ k: 'orb', x, y, a, vx: Math.cos(a) * sp * U, vy: Math.sin(a) * sp * U, r: r * P, dmg, life: 7, age: rand(0, 1), spr: sprite || biome().orb }); }
function bossAttack(b, kind, q) {
  const L0 = R.heroes[0]; if (!L0) return;
  const cx = b.x, cy = b.y - bossH(b) * 0.5, dmg = hpBase() * 0.1, rage = b.rage || b.hp < b.maxHp * 0.5;
  if (MOVES[kind]) { MOVES[kind].start(b, { cx, cy, dmg, rage }, q); return; }
  if (kind === 'fan') {
    const a0 = Math.atan2(L0.y - 8 * P - cy, L0.x - cx), n = rage ? 7 : 5;
    for (let i = 0; i < n; i++) orb(cx, cy, a0 + (i - (n - 1) / 2) * 0.2, 230, dmg);
    b.burst.push({ t: 0.45, k: 'aim' }); sfx('lob', 0);
  } else if (kind === 'aim') {
    orb(cx, cy, Math.atan2(L0.y - 8 * P - cy, L0.x - cx), 300, dmg, 6);
  } else if (kind === 'ring') {
    const n = rage ? 18 : 14, off = rand(0, TAU);
    for (let i = 0; i < n; i++) orb(cx, cy, off + i / n * TAU, 150, dmg);
    if (rage) b.burst.push({ t: 0.5, k: 'ring2', off: off + Math.PI / n });
    sfx('magic', 0);
  } else if (kind === 'spiral') {   // phase 2: a rotating stream of orbs from two arms
    for (const off of [0, Math.PI]) orb(cx, cy, (b.spAng || 0) + off, 160, dmg * 0.7, 4);
    b.spAng = (b.spAng || 0) + 0.42; sfx('lob', 0.06, cx);
  } else if (kind === 'ring2') {
    const n = 18; for (let i = 0; i < n; i++) orb(cx, cy, b.burstOff + i / n * TAU, 150, dmg);
  } else if (kind === 'summon') {
    const n = rage ? 4 : 3, pool = SUMMON[b.key] || biome().pool;
    for (let i = 0; i < n; i++) {
      const type = pick(pool), d = EDEF[type], x = clamp(b.x + (i - (n - 1) / 2) * 50 * U, 70 * U, W - 70 * U), y = b.y + rand(10, 40) * U, hp = enemyHp() * 1.5;
      R.en.push(mkEnemy({ id: R.nextId++, type, d, x, y, lane: (x - W / 2) / F.pathW, hp, maxHp: hp, sp: 90 * U, flash: 0, anim: 0, knock: 0, kx: 0, ky: 0, kb: 0, age: 0, ranged: !!d.ranged, stopped: false, atk: rand(1.5, 2.5), wind: 0, dir: 'd', sc: 1, gold: 0.5, summoned: true }));
      puff(x, y, 2); vfx('ring', 'magic', x, y - 6 * P, 0.5, 0.3);
    }
    sfx('elite', 0);
  } else if (kind === 'rain') {
    const n = rage ? 8 : 6, spr = RAIN_SPR[b.key] || 'SpriteSheetRock';
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), r = i === 0 ? 0 : rand(30, 95) * U;
      R.eb.push({ k: 'lob', sx: b.x + rand(-20, 20) * U, sy: b.y - bossH(b) * 0.6, tx: clamp(L0.x + Math.cos(a) * r, 30 * U, W - 30 * U), ty: L0.y + Math.sin(a) * r * 0.6, t: -i * 0.14, T: 1.05, r: 6 * P, dmg: dmg * 0.9, spr });
    }
    sfx('lob', 0);
  } else if (kind === 'beam') {
    R.eb.push({ k: 'beam', x: b.lineX, y0: b.y - bossH(b) * 0.45, t: 0, T: 0.55, w: 12 * P, col: b.col, dmg: dmg * 1.6, hit: false });
    R.shake = 5; R.flash = 0.12; sfx('hit_fire', 0, b.lineX); sfx('magic', 0, b.lineX, -7);
  } else if (kind === 'charge') {
    b.dash = { x0: b.x, y0: b.y, x1: b.lineX, y1: Math.min(L0.y - 40 * U, H - 230), t: 0 };
    sfx('elite', 0); R.shake = 4;
  } else if (kind === 'leap') {
    b.leap = { x0: b.x, x1: clamp(b.lineX, 90 * U, W - 90 * U), t: 0, T: 0.6 };
    sfx('throw2', 0); sfx('voice', 0, b.x, -12);
  } else if (kind === 'slam') {
    R.eb.push({ k: 'wave', x: b.x, y: b.y, r: 40 * U, sp: 290 * U, max: 560 * U, w: 4 * P, col: b.col, dmg: hpBase() * 0.16, gaps: b.gaps, hit: false });
    R.shake = 6; sfx('boom', 0); puff(b.x - 40 * U, b.y, 2); puff(b.x + 40 * U, b.y, 2);
  }
}
const angIn = (a, c, w) => { let d = a - c; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return Math.abs(d) < w; };
function updateBossMoves(b, dt) {
  if (b.veil > 0) b.veil -= dt;
  if (b.mv) { if (!MOVES[b.mv.k].move(b, dt)) { b.mv = null; b.z = 0; } return true; }
  if (b.dash) {   // charge: rush down the marked column and back
    const d = b.dash; d.t += dt;
    const k = d.t < 0.35 ? d.t / 0.35 : d.t < 0.55 ? 1 : Math.max(0, 1 - (d.t - 0.55) / 0.45);
    b.x = lerp(d.x0, d.x1, k); b.y = lerp(d.y0, d.y1, k);
    if (d.t < 0.35 && Math.random() < 0.6) puff(b.x + rand(-20, 20) * U, b.y, 1);
    if (d.t >= 1) { b.x = d.x0; b.y = d.y0; b.dash = null; }
    return true;
  }
  if (b.leap) {   // leap: arc to the marked spot, land with a shockwave
    const l = b.leap; l.t += dt; const k = Math.min(1, l.t / l.T);
    b.x = lerp(l.x0, l.x1, k); b.z = Math.sin(Math.PI * k) * 90 * U;
    if (k >= 1) {
      b.leap = null; b.z = 0; b.homeX = b.x; b.land = 0.3;
      const L0 = R.heroes[0], a = L0 ? Math.atan2((L0.y - b.y) / 0.6, L0.x - b.x) : 2.4;
      b.gaps = [a + rand(0.7, 1.0) * (Math.random() < 0.5 ? -1 : 1), a + Math.PI * rand(0.8, 1.2)];
      bossAttack(b, 'slam'); vfx('ring', 'ink', b.x, b.y - 4 * P, 2, 0.45);
    }
    return true;
  }
  return false;
}
function updateBossAI(b, dt) {
  if (!b.p2 && b.hp < b.maxHp * 0.3) {
    b.p2 = true; b.rage = true; b.spd = (b.spd || 1) * 1.25; b.spAng = rand(0, TAU); b.act = { k: 'turn', t: 0, dur: 1 }; for (let i = 0; i < 3; i++) emote(b, 'star');
    banner2('2. AŞAMA! ' + b.name + ' gerçek gücünü gösteriyor', 'hot'); sfx('boss', 0); R.shake = 9; R.flash = 0.3; R.stop = 0.15;
    vfx('ring', 'magic', b.x, b.y - bossH(b) * 0.5, 2, 0.6); vfx('burst', 'magic', b.x, b.y - bossH(b) * 0.5, 2, 0.5);
    for (let i = 0; i < 16; i++) b.burst.push({ t: 0.6 + i * 0.07, k: 'spiral' });
  }
  if (b.p2) { b.spT = (b.spT || 4) - dt; if (b.spT <= 0) { b.spT = 5.5; for (let i = 0; i < 14; i++) b.burst.push({ t: i * 0.08, k: 'spiral' }); } }
  if (!b.rage && b.hp < b.maxHp * 0.5) { b.rage = true; b.act = { k: 'angry', t: 0, dur: 0.9 }; emote(b, 'anger'); banner2('ÖFKE! ' + b.name + ' hızlandı', 'hot'); sfx('elite', 0); R.shake = 7; R.flash = 0.2; vfx('ring', 'fire', b.x, b.y - bossH(b) * 0.5, 2, 0.5); }
  if (b.act && (b.act.k === 'intro' || b.act.k === 'break')) return;   // roaring / dancing: no attacks meanwhile
  if (updateBossMoves(b, dt)) return;
  for (const q of b.burst) { q.t -= dt; if (q.t <= 0) { if (q.k === 'ring2') b.burstOff = q.off; bossAttack(b, q.k, q); } }
  b.burst = b.burst.filter(q => q.t > 0);
  if (b.tele > 0) { b.tele -= dt; if (b.tele <= 0) { b.rel = 0.25; bossAttack(b, b.teleK); } return; }
  b.atkT -= dt;
  if (b.atkT <= 0) {
    // every fourth turn the boss breaks into its dance instead of attacking: a moment to enjoy, and to hit it
    b.turns = (b.turns || 0) + 1;
    if (b.turns % 4 === 0 && !(b.ex && b.ex.noDance)) { b.act = { k: 'break', t: 0, dur: Math.max(1.6, beatNow().spb * 4) }; b.atkT = 0.35; return; }
    const rage = b.rage || b.hp < b.maxHp * 0.5, sig = (b.ex && b.ex.sig) || BOSS_SIG[b.key] || ['slam', 'ring'];
    const seq = ['fan', sig[0], 'ring', sig[1], 'slam', sig[0]];
    const k = seq[b.seq++ % seq.length];
    b.teleK = k; b.tele = { slam: 0.9, beam: 0.95, charge: 0.85, leap: 0.6, rain: 0.5, summon: 0.6 }[k] || (MOVES[k] && MOVES[k].tele) || 0.45; b.teleMax = b.tele;
    const L0 = R.heroes[0]; if (L0) b.lineX = clamp(L0.x, 40 * U, W - 40 * U);
    if (k === 'slam') { const L0 = R.heroes[0], a = L0 ? Math.atan2((L0.y - b.y) / 0.6, L0.x - b.x) : 2.4; b.gaps = [a + rand(0.6, 1.0) * (Math.random() < 0.5 ? -1 : 1), a + Math.PI * rand(0.8, 1.2)]; }
    b.atkT = ((rage ? 1.7 : 2.3) + b.tele) / (b.spd || 1);
  }
}
function updateEnemyShots(dt) {
  const sq = R.sq, hs = R.heroes;
  for (const p of R.eb) {
    if (p.k === 'lob') {
      p.t += dt;
      if (p.t >= p.T) {
        p.dead = true; puff(p.tx, p.ty, 1); bits(p.tx, p.ty - 2 * P, p.spr === 'Fireball' ? 'q_Fire' : 'q_Rock', 3); if (p.spr) { vfx('burst', LAND_COL[p.spr] || 'ink', p.tx, p.ty - 3 * P, 0.5, 0.25); sfx('hit', 0.05, p.tx); }
        if (p.pud && SS.puddle) SS.puddle(p.pud, p.tx, p.ty, p.dmg);
        for (const h of hs) { const dx = h.x - p.tx, dy = (h.y - p.ty) / 0.6; if (Math.hypot(dx, dy) < 36 * U) { hurtSquad(p.dmg, p.tx, p.ty - 8 * P); break; } }
      }
    } else if (p.k === 'orb') {
      p.life -= dt; p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.life <= 0 || p.x < -60 || p.x > W + 60 || p.y < -60 || p.y > H + 60) p.dead = true;
      else for (const h of hs) if (Math.hypot(h.x - p.x, h.y - 12 * P - p.y) < p.r + 5 * P) { if (hurtSquad(p.dmg, p.x, p.y)) p.dead = true; break; }
    } else if (p.k === 'beam') {
      p.t += dt; if (p.t >= p.T) p.dead = true;
      if (!p.hit) for (const h of hs) if (Math.abs(h.x - p.x) < p.w / 2 + 6 * U && h.y > p.y0) { p.hit = true; hurtSquad(p.dmg, h.x, h.y - 8 * P); break; }
    } else if (MOVES[p.k]) MOVES[p.k].step(p, dt, sq, hs);
    else if (p.k === 'wave') {
      if (p.wait > 0) { p.wait -= dt; if (p.wait <= 0) { sfx('boom', 0); R.shake = Math.max(R.shake, 5); } continue; }   // a drum roll: this beat has not come yet
      p.r += p.sp * dt; if (p.r > p.max) p.dead = true;
      if (!p.hit) for (const h of hs) {
        const dx = h.x - p.x, dy = (h.y - p.y) / 0.6, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
        if (Math.abs(d - p.r) < p.w + 8 * U && !p.gaps.some(g => angIn(a, g, 0.4))) { p.hit = true; hurtSquad(p.dmg, h.x, h.y - 4 * P); break; }
      }
    }
  }
  prune(R.eb, K_ALIVE);
  if (sq.ko > 0) R.eb.length = 0;
}

// ================================================================ update
const HOOKS = { update: [], render: [], kill: [], block: [], region: [], bossWin: [], bossStart: [], bossFail: [], bossAside: [], buy: [], stage: [], hurt: [], ko: [], purchase: [], ult: [], star: [], rebirth: [], shot: [], hit: [], tower: [], perk: [], floor: [], ground: [], air: [], light: [], panelOpen: [], panelClose: [] };
const runHooks = (k, ...a) => { for (const f of HOOKS[k]) { try { f(...a); } catch (err) { console.error('hook', k, err); } } };
// the hot loops live in functions of their own: one huge update() kept dropping out of optimised code whenever a
// rarely used branch ran for the first time (a boss, a treasure, a knockout), and slow code boxes every number
// ---------------- spatial grid of the live enemies
// Rebuilt twice a frame (before and after the enemies move). Every "who is near this point" question - enemies
// keeping apart, a projectile touching an enemy, blasts and area hits, the densest spot - looks only at the few
// cells around the point instead of every enemy on the field, so a 100-strong horde costs about what 20 did.
// Queries hand back a pooled list; nested queries (a blast whose kill sets off another blast) each get their own.
const GRID = { c: 0, w: 0, h: 0, cells: [], n: 0 }, GQP = []; let gqd = 0;
const gix = x => clamp(Math.floor((x + 120) / GRID.c), 0, GRID.w - 1), giy = y => clamp(Math.floor((y + 120) / GRID.c), 0, GRID.h - 1);
function gridBuild() {
  const c = 48 * U, gw = Math.ceil((W + 240) / c) + 1, gh = Math.ceil((H + 240) / c) + 1;
  if (GRID.c !== c || GRID.w !== gw || GRID.h !== gh) { GRID.c = c; GRID.w = gw; GRID.h = gh; GRID.cells = []; for (let i = 0; i < gw * gh; i++) GRID.cells.push([]); }
  const cells = GRID.cells; for (let i = 0; i < cells.length; i++) cells[i].length = 0;
  let n = 0;
  for (let i = 0; i < R.en.length; i++) { const e = R.en[i]; if (e.dead) continue; if (!e.treasure) n++; cells[gix(e.x) + giy(e.y) * GRID.w].push(e); }
  GRID.n = n;
}
// live enemies whose feet are in a cell touching the box (x +- r, y +- r); the caller checks the exact distance and
// calls gridDone() when finished with the list
function gridQuery(x, y, r) {
  const out = GQP[gqd] || (GQP[gqd] = []); gqd++; out.length = 0;
  if (!GRID.c) return out;
  const x0 = gix(x - r), x1 = gix(x + r), y0 = giy(y - r), y1 = giy(y + r), cells = GRID.cells, w = GRID.w;
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) { const a = cells[cx + cy * w]; for (let i = 0; i < a.length; i++) if (!a[i].dead) out.push(a[i]); }
  return out;
}
const gridDone = () => { if (gqd > 0) gqd--; };
const aliveN = () => { let n = 0; for (let i = 0; i < R.en.length; i++) { const e = R.en[i]; if (!e.dead && !e.treasure) n++; } return n; };
function updateEnemies(dt, ko, L0) {
  gridBuild();
  // in a big crowd the enemies stand closer, so the horde fits the field instead of jostling at its edges
  const rr = 46 * U * clamp(Math.sqrt(38 / Math.max(1, GRID.n)), 0.62, 1), rr2 = rr * rr;
  let lunging = 0; for (const e of R.en) if (!e.dead && (e.lw > 0 || e.lunge > 0)) lunging++;
  for (let _i1 = 0; _i1 < R.en.length; _i1++) { const e = R.en[_i1];
    if (e.dead) continue;
    e.age += dt; e.anim += dt; if (e.flash > 0) e.flash -= dt; if (e.flashCd > 0) e.flashCd -= dt; if (e.sqT > 0) e.sqT -= dt;
    if (e.treasure) {
      if (e.slow > 0) e.slow -= dt;
      e.x += e.vx * e.sp * (e.slow > 0 ? 0.45 : 1) * dt; e.spark -= dt;
      if (e.spark <= 0) { e.spark = 0.25; fx('fx_spark', e.x + rand(-10, 10) * U, e.y - rand(4, 16) * P, 0.5, 0.2); }
      if (e.x < -40 || e.x > W + 40) { e.dead = true; toast(e.toll ? 'Kardan ninja kaçtı!' : 'Hazine kaçtı!'); }
      continue;
    }
    if (e.slow > 0) e.slow -= dt;
    if (e.vr === 'healer' && !ko) { e.healT -= dt; if (e.healT <= 0) { e.healT = 2.2; let n = 0; for (const o of R.en) if (!o.dead && o !== e && !o.treasure && Math.hypot(o.x - e.x, o.y - e.y) < 95 * U && o.hp < o.maxHp) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.12); n++; fx('fx_spark', o.x, o.y - 10 * P, 0.5, 0.25); } if (n) { vfx('ring', 'leaf', e.x, e.y - 6 * P, 1, 0.35); sfx('magic', 0.2, e.x, -5); } } }
    if (e.burn > 0) {
      e.burn -= dt; e.burnT -= dt;
      if (e.burnT <= 0) { e.burnT = 0.4; bits(e.x, e.y - 10 * P, 'q_Fire', 1); damage(e, e.burnD, false, false); if (e.dead) continue; }
    }
    // melee enemies that are left standing in front of the squad lunge at it (a red "!" warns first): the squad only
    // takes hits when it is not killing fast enough, so the health bar tells the player when to upgrade
    if (!R.mode && !e.ranged && !ko && !e.summoned) {
      if (e.lunge) {
        e.lunge -= dt;
        if (e.lunge <= 0 || !e.rush) { e.rush = false; e.lunge = 0; e.lt = -rand(1.5, 3); }
      } else if (e.lw > 0) {
        e.lw -= dt;
        if (e.lw <= 0) { e.rush = true; e.lunge = 2.2; e.hitT = 0; e.dmg = hpBase() * TUNE.lungeDmg * (e.elite ? 1.5 : 1); sfx('lob', 0.2, e.x); }
      } else if (!R.boss && e.age > 1) {
        e.lt = (e.lt || 0) + dt;
        if (e.lt > 2.2 && lunging < Math.min(4, 2 + Math.floor(save.stage / 10))) { e.lw = 0.5; e.lt = 0; lunging++; }
      }
    }
    const goal = e.rush ? (GOAL.x = R.sq.x, GOAL.y = R.sq.y - 4 * P, GOAL) : enemyGoal(e);
    if (e.rush && !ko) { e.hitT = (e.hitT || 0) - dt; if (e.hitT <= 0 && Math.hypot(e.x - R.sq.x, (e.y - R.sq.y) * 1.3) < 26 * U * (e.sc || 1)) { e.hitT = 0.8; hurtSquad(e.dmg || hpBase() * 0.05, e.x, e.y - 8 * P); if (e.lunge) { e.rush = false; e.kb = 120 * U; } } }
    const dx = goal.x - e.x, dy = goal.y - e.y, d = hyp(dx, dy);
    if (e.vr === 'runner' && !e.stopped && Math.random() < 0.15) part({ k: 'anim', a: 'fx_smoke', x: e.x, y: e.y + 2 * P, s: 0.5, life: 0.25, max: 0.25, ay: 1, alpha: 0.35 });
    if (e.rush ? d > 4 * U : e.stopped ? d > 30 * U : d > 6 * U) { e.stopped = false; const m = Math.min(d, (e.lunge ? Math.max(e.sp * 2.6, 300 * U) : e.sp) * (e.slow > 0 ? 0.45 : 1) * dt); e.x += dx / d * m; e.y += dy / d * m; }
    else e.stopped = true;
    if (L0) e.dir = e.stopped ? dirOf(L0.x - e.x, L0.y - e.y) : dirOf(dx, dy);
    if (e.knock > 0) { const eb = enemyBox(); e.x = clamp(e.x + e.kx * e.knock, eb.x0 - 20 * U, eb.x1 + 20 * U); e.y = Math.max(e.y + e.ky * e.knock, Math.min(e.y, eb.y0 + 20 * U)); e.knock *= 0.5; if (e.knock < 0.3) e.knock = 0; }
    if (e.kb > 0) {
      const ax = e.x - R.sq.x, ay = e.y - R.sq.y, n = Math.hypot(ax, ay) || 1, m = Math.min(e.kb, 700 * U * dt);
      const eb = enemyBox(); e.x = clamp(e.x + ax / n * m, eb.x0, eb.x1); e.y = clamp(e.y + ay / n * m, eb.y0, eb.y1); e.kb -= m;
    }
    { const near = gridQuery(e.x, e.y, rr);   // keep apart from the neighbours (grid: only nearby cells)
      for (let _i2 = 0; _i2 < near.length; _i2++) { const o = near[_i2];
        if (o === e) continue;
        const sx = e.x - o.x, sy = e.y - o.y, d2 = sx * sx + sy * sy;
        if (d2 >= rr2 || d2 < 0.0001) continue;
        const sd = Math.sqrt(d2), push = (rr - sd) * 0.5 * Math.min(1, dt * 8); e.x += sx / sd * push; e.y += sy / sd * push;
      }
      gridDone(); }
    if (e.ranged && e.stopped && !ko) {
      if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { lob(e); e.atk = rand(3, 4); } }
      else { e.atk -= dt; if (e.atk <= 0 && R.lobGap <= 0 && R.eb.length < 3 + Math.floor(save.stage / 2)) { e.wind = 0.4; R.lobGap = 0.8; } }
    }
  }
}
function updateBullets(dt) {
  for (let _i3 = 0; _i3 < R.bul.length; _i3++) { const q = R.bul[_i3];
    q.life -= dt; q.age += dt; q.tt -= dt;
    const g = q.g;
    if (q.tt <= 0) {   // trail: ghost copies + element motes
      q.tt = 0.03;
      const S = pstyle(g);
      if (!save.eco && S.motes && Math.random() < S.mp) {
        const set = S.motes, m = AN[set] || 1;
        part({ k: 'float', f: nm(pj(set, '_'), Math.floor(Math.random() * m)), x: q.x + rand(-4, 4) * U, y: q.y + rand(-4, 4) * U, vx: rand(-20, 20) * U, vy: (set === 'q_Fire' ? rand(-50, -15) : rand(-20, 20)) * U, life: 0.35, max: 0.35 });
      }
    }
    const t = q.tgt, alive = t && !t.dead && (t === R.boss || R.en.includes(t));
    if (g.boomer) {
      q.dist += q.sp * dt;
      if (!q.back && (q.dist > 330 * U || (!alive && q.dist > 120 * U))) { q.back = true; q.hits.clear(); }
      if (q.back) {
        const h = q.from, dx = h.x - q.x, dy = h.y - 12 * P - q.y;
        // turn harder the closer it gets, so a returning blade lands in the hand instead of orbiting the squad
        const dd = hyp(dx, dy);
        q.a = turn(q.a, Math.atan2(dy, dx), dt * (9 + 40 * Math.max(0, 1 - dd / (160 * U)))); q.sp = Math.min(q.sp * (1 + dt * 1.5), 1100 * U);
        if (dd < 30 * U || !R.heroes.includes(h) || (q.back && q.life < 0.6)) { q.dead = true; fx('fx_spark', q.x, q.y, 0.5, 0.15); }
      } else if (alive) q.a = turn(q.a, Math.atan2(aimY(t) - q.y, t.x - q.x), dt * 5);
    } else if (alive && q.home) q.a = turn(q.a, Math.atan2(aimY(t) - q.y, t.x - q.x), dt * (g.curve ? 7 : g.shots > 1 ? 7 : 16));
    q.x += Math.cos(q.a) * q.sp * dt; q.y += Math.sin(q.a) * q.sp * dt; q.od = (q.od || 0) + q.sp * dt; residueFor(q, q.sp * dt);
    trailPush(q.trail, q.x, q.y, pstyle(g).len * 1.7 * U);   // ribbon points: a new one every ~2 px, trimmed to the style's length
    if (g.wobble) { const w = Math.cos(q.age * 16 + q.wob) * 70 * U * dt; q.x -= Math.sin(q.a) * w; q.y += Math.cos(q.a) * w; }
    if (!q.dead && R.boss && R.boss.arrive >= 1 && !q.hits.has(R.boss)) { const bx = R.boss.x - q.x, by = aimY(R.boss) - q.y, br = 60 * U; if (bx * bx + by * by < br * br) onHit(q, R.boss); }
    if (!q.dead) { const near = gridQuery(q.x, q.y + 12 * P, 30 * U + 12 * P);   // only the enemies in the cells around the projectile
      for (let _i4 = 0; _i4 < near.length; _i4++) { const c = near[_i4];
        if (c.dead || q.hits.has(c)) continue;
        const cx = c.x - q.x, cy = aimY(c) - q.y, cr = 20 * U * (c.sc || 1);
        if (cx * cx + cy * cy < cr * cr) { onHit(q, c); if (q.dead) break; }
      }
      gridDone(); }
    if (!q.dead && g.stick && !alive && !g.boomer) { q.fall = (q.fall || 0) + dt; if (q.fall > 0.2) { q.dead = true; stickDecal(q); } }
    if (q.life <= 0 || q.x > W + 100 || q.x < -100 || q.y < -100 || q.y > H + 100) q.dead = true;
    if (q.dead && !q.settled && q.tgt && q.tgt !== R.boss) { q.settled = true; q.tgt.pend = Math.max(0, (q.tgt.pend || 0) - q.dmg); }
  }
}
function updateFx(dt) {
  updateResidue(dt);
  for (let _i5 = 0; _i5 < R.parts.length; _i5++) { const p = R.parts[_i5];
    p.life -= dt;
    if (p.k === 'bit') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 700 * U * dt; p.vx *= 0.98; }
    else if (p.k === 'streak') { p.x += p.vx * dt; p.y += p.vy * dt; const k = Math.pow(0.02, dt); p.vx *= k; p.vy *= k; }
    else if (p.k === 'float') { p.x += p.vx * dt; p.y += p.vy * dt; }
    else if (p.k === 'tumble') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 1500 * U * dt; p.vx *= Math.pow(0.4, dt); p.r += dt; }
    else if (p.k === 'stuck') {
      const e = p.ref;
      if (!e || e.dead) { p.k = 'tumble'; p.ref = null; p.vx = rand(-90, 90) * U; p.vy = -rand(150, 200) * U; p.r = 0; p.life = Math.min(p.life, 0.36); p.max = 0.46; }   // the enemy fell: the blade drops out
      else { p.x = e.x + p.ox; p.y = e.y + p.oy; }
    }
  }
  for (let _i6 = 0; _i6 < R.txt.length; _i6++) { const t = R.txt[_i6]; t.life -= dt; t.pop -= dt; const k = t.life / t.max; t.y = Math.max(t.min, t.y - t.sp * dt * (0.4 + 1.8 * k * k)); }
  for (let _i7 = 0; _i7 < R.coins.length; _i7++) { const m = R.coins[_i7];
    m.t += dt;
    if (m.t < 0.4) { m.x += m.vx * dt; m.y += m.vy * dt; m.vy += 600 * U * dt; }
    else { const dx = F.wallet.x - m.x, dy = F.wallet.y - m.y, d = Math.hypot(dx, dy), sp = (700 + m.t * 900) * U; if (d < 16) { m.dead = true; R.walletPop = 0.12; R.coinT = 0.5; sfx('tick', 0.03, F.wallet.x, PENTA[Math.min(R.coinN++, PENTA.length - 1)] + 7); } else { const k = Math.min(d, sp * dt); m.x += dx / d * k; m.y += dy / d * k; } }
  }
}
function update(dt) {
  R.t += dt;
  updateSquad(dt);
  const ko = R.sq.ko > 0;
  if (R.lobGap > 0) R.lobGap -= dt;
  if (R.retryT > 0) R.retryT -= dt;
  R.waveT += dt;
  if (R.phase === 'fight' && !R.boss && !R.mode) R.stepT = (R.stepT || 0) + dt;   // fighting time of this step (ddaStepDone)
  R.gearT = (R.gearT || 0) - dt; if (R.gearT <= 0) { R.gearT = 0.5; ddaGearCheck(); }
  if (R.comboT > 0) R.comboT -= dt; if (R.comboPop > 0) R.comboPop -= dt; if (R.coinT > 0) R.coinT -= dt; else R.coinN = 0; if (R.buyT > 0) R.buyT -= dt; else R.buyN = 0;
  if (R.ultT > 0) { R.ultT -= dt; if (Math.random() < 0.5) for (const h of R.heroes) if (Math.random() < 0.3) fx('fx_aura', h.x, h.y, 0.5, 0.3, 1); if (R.ultT <= 0) uiKey = ''; }
  // the march: scroll the world while advancing, then hold for the wave
  if (!R.boss) {
    if (R.phase === 'advance' && !ko) {
      const d = R.advSpd * dt; R.cam += d; R.advLeft -= d;
      for (const m of R.amb) m.y += d;
      for (const dc of R.decals) dc.y += d;
      for (const p of R.parts) if (p.k === 'bit' || p.k === 'anim' || p.k === 'tumble') p.y += d;
      if (R.advLeft <= 0) {
        if (save.bossReady && R.retryT <= 0 && !R.mode && $('panel').classList.contains('hidden') && !(window.SS && window.SS.busy && window.SS.busy())) startBoss();   // not behind an open menu
        else startWave();
      }
    } else if (R.phase === 'fight' && !ko) {
      if (R.toSpawn > 0) { R.spawnT -= dt; if (R.spawnT <= 0) {   // packs of 3-5 (hordes 5-8), so the field fills up; never past the alive cap
        const room = ALIVE_MAX[R.fx] - aliveN(), k = Math.min(R.toSpawn, room, R.horde ? 5 + Math.floor(Math.random() * 4) : 3 + Math.floor(Math.random() * 3));
        for (let i = 0; i < k; i++) spawnEnemy(); if (k > 0) R.toSpawn -= k; R.spawnT = k > 0 ? (R.horde ? rand(0.1, 0.18) : rand(0.22, 0.4)) : 0.15; } }
      else if (R.en.length <= 2 && !R.eb.length && R.toSpawn <= 0 && (R.en.length === 0 || R.waveT > 4)) startAdvance(rand(110, 170) * U, 160 * U);
    }
  }
  const L0 = R.heroes[0];
  updateEnemies(dt, ko, L0);
  gridBuild();   // where everyone stands now: projectiles and blasts below ask the grid
  const b = R.boss;
  if (b) {
    b.anim += dt; if (b.flash > 0) b.flash -= dt; if (b.flashCd > 0) b.flashCd -= dt; bossActs(b, dt);
    if (b.arrive < 1) { b.arrive = Math.min(1, b.arrive + dt / 1.4); const p = along(F.A, lerp(40 * U, F.A.y - bossFoot(b), b.arrive), 0); b.x = p.x; b.y = p.y; if (b.arrive >= 1) { R.shake = 5; puff(b.x - 30 * U, b.y, 2); puff(b.x + 30 * U, b.y, 2); b.act = { k: 'intro', t: 0, dur: 2.1 }; b.land = 0.3; emote(b, 'star'); } }
    else {
      b.t -= dt;
      if (b.t <= 0) {
        const mon = window.SS && window.SS.mon;
        if (!b.cont && !b.ex && !R.psave && $('panel').classList.contains('hidden') && mon && mon.canContinue() && b.hp < b.maxHp * 0.6) {   // only when the win is in reach; never behind the power-save screen, never in place of a page the player is reading
          b.cont = true; b.t = 0; R.paused = true;
          mon.offerContinue(ok => { R.paused = false; last = performance.now(); if (ok && R.boss === b) { b.t = 15; banner('+15 SN!', 'Bitir şunu!'); sfx('skill', 0); uiKey = ''; } else if (R.boss === b) bossFail(); });
        } else bossFail();
      } else if (!ko) updateBossAI(b, dt);
    }
  }
  if (R.leavingBoss) {
    const lb = R.leavingBoss; lb.anim += dt; bossActs(lb, dt);
    if (lb.party > 0) lb.party -= dt;   // the victory dance first, then off it goes
    else { lb.leaving += dt; lb.x += F.dir.x * 300 * U * dt; lb.y += F.dir.y * 300 * U * dt; if (lb.leaving > 2) R.leavingBoss = null; }
  }
  if (R.emos.length) { for (const e of R.emos) { e.life -= dt; e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= Math.pow(0.3, dt); } prune(R.emos, K_LIFE); }
  // throws you can follow: past VIS_RATE a ninja does not throw more often, each throw carries the extra rate as
  // damage instead (same damage per second, a readable rhythm instead of a blur of blades); Fırtına lifts the cap
  const rate = fireRate(), vis = Math.min(rate, R.ultT > 0 ? 9 : VIS_RATE);
  for (const h of R.heroes) {
    h.fireT -= dt; if (h.recoil > 0) h.recoil -= dt; if (h.empty > 0) h.empty -= dt;
    if (h.wind > 0) { h.wind -= dt; if (h.wind <= 0 && !ko) throwNow(h); }
    const tgt = ko ? null : nearestTarget(h);
    if (tgt && h.fireT <= 0 && !(h.wind > 0)) { h.fireT = 1 / vis; h.over = rate / vis; fire(h, tgt); }
  }
  updateBullets(dt);
  for (const c of R.corpses) c.t += dt; prune(R.corpses, K_CORPSE);
  if (R.bossDie && (R.bossDie.t += dt) > 0.9) R.bossDie = null;
  if (R.hd) R.hd *= Math.exp(-dt * 4);
  for (const w of R.swish) w.life -= dt; prune(R.swish, K_LIFE);
  for (const g of R.ghosts) g.life -= dt; prune(R.ghosts, K_LIFE);
  { const L0 = R.heroes[0]; R.ghostT -= dt;   // afterimages while you steer the squad fast
    if (L0 && R.manual && !save.eco && Math.hypot(R.sq.vx, R.sq.vy) > 150 * U && R.ghostT <= 0) { R.ghostT = 0.045; for (const h of R.heroes) R.ghosts.push({ n: pj(pj(pj(pj('h_', h.id), '_'), h.dir), Math.floor(h.walk) % 4), x: h.x, y: h.y, life: 0.18 }); } }
  for (const b of R.bolts) b.life -= dt;
  prune(R.bolts, K_LIFE);
  for (const d of R.decals) d.life -= dt;
  prune(R.decals, K_LIFE);
  updateSpecs(dt);
  if (evolved() && !ko && (R.en.length || (R.boss && R.boss.arrive >= 1))) { R.specT -= dt; if (R.specT <= 0) R.specT = castSpecial() ? 5.5 : 1; }
  if (R.cheerT > 0) R.cheerT -= dt;
  updateEnemyShots(dt);
  updateFx(dt);
  prune(R.en, K_ALIVE); prune(R.bul, K_BUL); prune(R.parts, K_PART);
  prune(R.txt, K_LIFE); prune(R.coins, K_ALIVE);
  if (R.shake > 0) R.shake = Math.max(0, R.shake - dt * 30);
  if (R.kickX || R.kickY) { const k = Math.pow(0.0005, dt); R.kickX = Math.abs(R.kickX * k) < 0.3 ? 0 : R.kickX * k; R.kickY = Math.abs(R.kickY * k) < 0.3 ? 0 : R.kickY * k; }
  if (R.flash > 0) R.flash = Math.max(0, R.flash - dt * 2);
  if (R.hurt > 0) R.hurt = Math.max(0, R.hurt - dt);
  if (R.joy) R.joy.t += dt;
  if (R.walletPop > 0) R.walletPop -= dt;
  musicTick(dt);
  runHooks('update', dt);
  R.earnT += dt; if (R.earnT >= 10) { save.rate = lerp(save.rate || 0, R.earned / R.earnT, 0.5); R.earned = 0; R.earnT = 0; }
}

// ================================================================ drawing (all in CSS px; the canvas transform maps to low-res pixels)
// render()'s hot loops, each in its own function (see updateEnemies)
// a boss's picture now: its breathing, and while it winds up for a blow (and just after) the two of the later bosses' blow
const bossPic = o => { const k = pj('b_', o.key), w = (o.tele > 0 && !o.leaving) || o.rel > 0 || o.mv; return w && AF[pj(k, '_t0')] ? nm(pj(k, '_t'), Math.floor(o.anim * 9) % 2) : nm(pj(k, '_'), Math.floor(o.anim * (o.rage ? 11 : 7)) % (AN[k] || 1)); };
const NOPOSE = Object.freeze({ dx: 0, dy: 0, sx: 1, sy: 1, rot: 0 });
function drawEntities(list, t) {
  for (let _i9 = 0; _i9 < list.length; _i9++) { const o = list[_i9];
    if (o._rk === 0) {
      const fly = o.d.fly, n = Math.floor(o.anim * (o.stopped ? 4 : 8)) % 4;
      const name = nm(pj(pj('m_', o.type), pj('_', o.dir)), n), lift = fly ? (5 + (Math.floor(t * 3 + o.id) % 2)) * P : 0;
      if (o.age < 0.2) ctx.globalAlpha = o.age / 0.2;
      const es = o.sc || 1, sq = o.sqT > 0 && !save.eco;
      if (sq) { const q = o.sqT / 0.1; ctx.save(); ctx.translate(o.x, o.y - lift); ctx.scale(1 + 0.14 * q, 1 - 0.12 * q); ctx.translate(-o.x, -(o.y - lift)); }
      if (o.treasure) outline(name, o.x, o.y - lift, Math.floor(t * 8) % 2 ? '#ffe18d' : '#f1c471', es);
      else if (o.elite) outline(name, o.x, o.y - lift, '#e0394c', es, 0.9);
      else if (o.vr) outline(name, o.x, o.y - lift, VAR[o.vr].rim, es, 0.9);
      spr(name, o.x, o.y - lift, es);
      if (o.flash > 0) { ctx.globalAlpha = 0.62; spr(name, o.x, o.y - lift, es, 0.5, 1, false, 0, '#ffffff'); ctx.globalAlpha = 1; }   // a blink through which the face still shows: a crowd under fire is not a wall of white blocks
      else if ((o.wind > 0 || o.lw > 0) && Math.floor(t * 16) % 2) { ctx.globalAlpha = 0.62; spr(name, o.x, o.y - lift, es, 0.5, 1, false, 0, '#fce2ca'); ctx.globalAlpha = 1; }
      if (o.slow > 0) { ctx.globalAlpha = 0.5; spr(name, o.x, o.y - lift, es, 0.5, 1, false, 0, '#b8dce5'); }
      if (sq) ctx.restore();
      ctx.globalAlpha = 1;
      if (o.burn > 0) spr(nm('q_Fire_', Math.floor(t * 10 + o.id) % (AN.q_Fire || 1)), o.x + 3 * P, o.y - lift - 15 * P * es, 1, 0.5, 1);
      if (o.lw > 0) btext('!', o.x, o.y - lift - (16 * es + 10) * P + (Math.floor(t * 12) % 2) * P, 'r', 1.2);
      if (o.elite || o.treasure || (o.hp < o.maxHp && (GRID.n < 40 || R.t - o.hitAt < 1.2))) { const fh = o.hp / o.maxHp; o.hl = Math.max(fh, (o.hl === undefined ? 1 : o.hl) - 0.025); drawBar(o.x, o.y - lift - (16 * es + 3) * P, o.elite ? 20 : o.treasure ? 16 : 12, fh, o.elite || o.treasure ? '#f1c471' : '#e0394c', o.hl, o.elite || o.treasure ? 4 : 3); }   // ordinary enemies: a slimmer bar, so a crowd is not a wall of red
    } else if (o._rk === 1) {
      const name = bossPic(o), by = o.y - (o.z || 0);
      const ps = o.pose || NOPOSE;   // the dance / acting transform, around the feet
      if (dancing(o) && !save.eco) {
        const bt = beatNow(), col = ['magic', 'gold', 'ice', 'sakura'][((bt.n % 4) + 4) % 4];
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22 + 0.3 * (1 - bt.p);
        ctx.save(); ctx.translate(o.x + ps.dx, o.y + P); ctx.scale(1, 0.38); spr(pj('vx_glow40_', col), 0, 0, 1.8, 0.5, 0.5); ctx.restore();   // a flat spot on the floor
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      }
      // afterimages of a spin, a charge or a leap: fading silhouettes in the boss's last places
      if (o.ghosts && o.ghosts.length && R.fx < 2) for (const gh of o.ghosts) {
        ctx.save(); ctx.globalAlpha = 0.32 * gh.life / 0.26; ctx.translate(gh.x, gh.y); ctx.scale(gh.sx, gh.sy); spr(gh.name, 0, 0, 1, 0.5, 1, false, 0, gh.col); ctx.restore();
      }
      const low = R.fx >= 2, fh = AF[name] ? AF[name][3] : 40, lean = low ? 0 : Math.tan(ps.rot || 0) * fh, wv = low ? null : ps.wave;   // lean: art pixels the top row slides (slow phones: whole-sprite moves only)
      ctx.save(); ctx.translate(o.x + ps.dx, by + ps.dy); ctx.scale(ps.sx, ps.sy); ctx.translate(-o.x, -by);
      ctx.globalAlpha = o.leaving && !(o.party > 0) ? Math.max(0, 1 - o.leaving / 2) : o.veil > 0 ? 0.35 : 1;
      if (ps.posed) outlineBend(name, o.x, by, Math.floor(t * 12) % 2 ? '#ffffff' : '#ffe18d', 1, lean, wv);   // the finishing pose shines
      else if (o.p2 && !o.leaving) outlineBend(name, o.x, by, Math.floor(t * 8) % 2 ? '#d3a2c0' : '#a5608b', 1, lean, wv);
      else if (o.rage && !o.leaving) outlineBend(name, o.x, by, Math.floor(t * 6) % 2 ? '#e0394c' : '#8f3e56', 0.85, lean, wv);
      sprBend(name, o.x, by, null, lean, wv);
      if (o.flash > 0) { ctx.globalAlpha *= 0.55; sprBend(name, o.x, by, '#ffffff', lean, wv); }
      else if (o.rage && Math.floor(t * 3) % 2) { ctx.globalAlpha = 0.22; sprBend(name, o.x, by, '#e0394c', lean, wv); }
      if (o.tele > 0 && Math.floor(t * 12) % 2) { ctx.globalAlpha = 0.45; sprBend(name, o.x, by, '#e0394c', lean, wv); }
      ctx.restore(); ctx.globalAlpha = 1;
    } else {
      if (R.vanish && o.i === 0) continue;   // the captain is in the shadows (features/motion.js, the flurry)
      const sq = R.sq, ko = sq.ko > 0, free = o.atk <= 0 && !ko;
      let dir = o.dir, fr = o.atk > 0 ? 'a' : o.moving ? String(Math.floor(o.walk) % 4) : '0', lift = 0;
      if (R.rise > 0 && !ko) { dir = 'd'; fr = 'j'; lift = Math.round(R.rise / P) * P; }   // the rebirth ceremony lifts the squad into the light (features/rebirth.js)
      else if (R.cheerT > 0 && free) {
        // a won fight: each ninja celebrates its own way - hops, a spin on the spot, fist pumps
        const k = o.i % 3, w = Math.abs(Math.sin(t * 7 + o.ph));
        if (k === 1) { dir = SPIN[Math.floor(t * 10 + o.ph) % 4]; fr = '0'; lift = Math.round(w * 3) * P; }
        else if (k === 2) { const up = Math.floor(t * 6 + o.ph) % 2 === 1; dir = 'd'; fr = up ? 'j' : 'a'; lift = up ? 5 * P : 0; }
        else { dir = 'd'; fr = 'j'; lift = Math.round(w * 6) * P; }
      } else if (R.ultT > 0 && !ko) { if (free) fr = 'j'; lift = Math.round(Math.abs(Math.sin(t * 7 + o.ph)) * 6) * P; }
      else if (o.fid && fr === '0') {
        // a quiet moment: a look to the other side, a hop, a glance at the player
        if (o.fid === 'face') dir = 'd';
        else if (o.fid === 'look') dir = o.dir === 'l' ? 'r' : o.dir === 'r' ? 'l' : o.ph > 3 ? 'l' : 'r';
        else { fr = 'j'; lift = Math.round(Math.sin(clamp(1 - o.fidT / 0.42, 0, 1) * Math.PI) * 5) * P; }
      }
      if (!lift && fr === '0' && R.cheerT <= 0 && Math.floor(t * 1.6 + o.ph) % 2) lift = P * HS;   // standing: a breath, one pixel
      const name = pj(pj(pj(pj('h_', o.id), '_'), dir), fr);
      // recoil: one art pixel back, away from the throw
      const rx = o.recoil > 0 ? -Math.round(Math.cos(o.ang)) * P * HS : 0, ry = o.recoil > 0 ? -Math.round(Math.sin(o.ang)) * P * HS : 0;
      const hx = o.x + rx, hy = o.y + ry - lift;
      ctx.globalAlpha = ko ? 0.4 : (sq.inv > 0 && Math.floor(t * 14) % 2 === 0) ? 0.5 : 1;
      const g0 = GUNS[save.gun], rim = ko ? null : R.rise > 0 ? (Math.floor(t * 10 + o.i) % 2 ? '#fff1fb' : '#d3a2c0') : R.ultT > 0 ? (Math.floor(t * 10 + o.i) % 2 ? '#ffe18d' : '#ff9554') : evolved() ? TRAIL_COL[g0.glow] : (o.i === 0 && R.manual) ? '#fce2ca' : null;
      const behind = false;   // weapons are always drawn in front so they stay visible (the squad mostly faces up)
      if (behind) drawHeld(o, hx, hy);
      if (rim) outline(name, hx, hy, rim, HS, R.ultT > 0 ? 1 : 0.8);
      spr(name, hx, hy, HS);
      if (sq.hit > 0 && !ko) { const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.62; spr(name, hx, hy, HS, 0.5, 1, false, 0, '#ffffff'); ctx.globalAlpha = ga; }
      if (!behind) { const d0 = o.dir; o.dir = dir; drawHeld(o, hx, hy); o.dir = d0; }   // the weapon follows the facing shown
      ctx.globalAlpha = 1;
    }
  }
}
const TRAMP = new Map(), tramp = c => { let r = TRAMP.get(c); if (r === undefined) { r = ['#ffffff', c, c, '#46402e']; TRAMP.set(c, r); } return r; };   // trail colour ramps, one per colour
function drawBullets() {
  const many = R.bul.length > 24, cosT = save.cos && save.cos.trail;
  if (!save.eco && R.bul.length) {   // ground shadows, one pass under everything thrown
    ctx.globalAlpha = 0.28;
    for (let i = 0; i < R.bul.length; i++) { const q = R.bul[i]; shotShadow(q, (q.sc || 1) >= 1.5 || pstyle(q.g).w >= 3); }
    ctx.globalAlpha = 1;
  }
  const pf = R.prof, p0 = pf ? performance.now() : 0;   // R.prof = { t: 0, n: 0 } times this pass (test panel / tests)
  drawTrails();   // every trail first, under all the projectiles
  for (let _i12 = 0; _i12 < R.bul.length; _i12++) { const q = R.bul[_i12];
    const g = q.g, S = pstyle(g), tint = q.pg ? TRAIL_COL[q.pg] : cosT ? TRAIL_COL[cosT] : null;
    const lead = q.special || !q.from || q.from.i === 0 || R.bul.length < 10;   // visual hierarchy: the leader's throws are the loud ones
    drawShot(q, g, S, tint ? tramp(tint) : S.ramp, lead, many, tint);
  }
  if (pf) { pf.t += performance.now() - p0; pf.n++; pf.b = Math.max(pf.b || 0, R.bul.length); }
}
function drawParts() {
  for (let _i10 = 0; _i10 < R.parts.length; _i10++) { const p = R.parts[_i10];
    const a = clamp(p.life / p.max, 0, 1);
    if (p.k === 'flash') {   // one-frame white-hot pop
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
      pdisk(p.x, p.y, p.r * (0.6 + 0.4 * a), '#ffffff'); pdisk(p.x, p.y, p.r * (1.1 + 0.5 * (1 - a)), hexA(p.col, 0.45));
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; continue;
    }
    if (p.k === 'streak') {   // a spark: short pixel line along its motion, hot head, cooling tail
      const v = hyp(p.vx, p.vy) || 1, ux = p.vx / v, uy = p.vy / v, len = Math.max(P, p.len * a), m = Math.ceil(len / P);
      if (p.add) ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < m; k++) { ctx.globalAlpha = a * (1 - k / (m + 1)); prect(snap(p.x - ux * k * P) - P / 2, snap(p.y - uy * k * P) - P / 2, P, P, ramp(p.ramp, (1 - a) * 0.6 + k / m * 0.4)); }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; continue;
    }
    if (p.k === 'tumble' || p.k === 'stuck') {   // a spent blade: spinning off, or stuck in its enemy; blinks out at the end
      const end = p.k === 'tumble' ? 0.3 : 0.25;
      ctx.globalAlpha = a > end ? 1 : Math.floor(p.life * 30) % 2 ? 0.85 : 0.3;
      const pn = p.k === 'tumble' ? pName(p.a, p.r * 0.6, p.len + p.r * 16 * (p.flip ? -1 : 1)) : pName(p.a, 0, p.len);
      if (pn) spr(pn, p.x, p.y, p.s, 0.5, 0.5);
      ctx.globalAlpha = 1; continue;
    }
    if (p.k === 'anim') {
      const n = AN[p.a] || 1, f = Math.min(n - 1, Math.floor((1 - a) * n));
      if (p.alpha) ctx.globalAlpha = p.alpha;
      spr(nm(pj(p.a, '_'), f), p.x, p.y, p.s, 0.5, p.ay);
      ctx.globalAlpha = 1;
    } else { ctx.globalAlpha = Math.min(1, a * 2); spr(p.f, p.x, p.y, 1, 0.5, 0.5, p.flip); ctx.globalAlpha = 1; }
  }
}
function drawTexts() {
  for (let _i11 = 0; _i11 < R.txt.length; _i11++) { const tx = R.txt[_i11];
    ctx.globalAlpha = Math.min(1, tx.life * 4);
    const big = tx.kind === 'crit';
    if (big && tx.pop > 0.05 && R.fx < 2) { const q = 5 * P; prect(tx.x - q * 2.4, tx.y - P / 2, q * 4.8, P, '#ffffff'); prect(tx.x - P / 2, tx.y - q * 1.5, P, q * 3, '#ffffff'); }   // a glint where the blade bit
    const ic = TICO[tx.kind]; if (ic) spr(ic[0], tx.x - tx.w / 2 + (tx.iw - P) / 2, tx.y, ic[1], 0.5, 0.5);
    // pop: born (or hit again) a size larger, snapping back in a few frames
    const pk = Math.max(0, tx.pop || 0) / (big || tx.kind === 'word' ? 0.14 : 0.09);
    if (tx.kind === 'word') { const c = wordPic(tx.d), k = P * (1 + 0.35 * pk); ctx.drawImage(c, snap(tx.x - c.width * k / 2), snap(tx.y - c.height * k / 2), c.width * k, c.height * k); continue; }
    const base = TSC[tx.kind] || 0.5;
    btext(tx.d, tx.x + tx.iw / 2, tx.y, tx.kind === 'money' ? 'y' : big ? 'o' : tx.kind === 'hurt' ? 'r' : 'w', base * (1 + (big ? 0.35 : 0.5) * pk));
  }
}
const RL = [];   // render(): the draw-order list, reused
// a beaten enemy comes apart along one clean line: a white blink, then the upper half slides one way and the lower the
// other while both sink and fade (low graphics: the blink and a fade)
function drawCorpses() {
  const lowG = R.fx >= 2 || save.eco;
  for (const c of R.corpses) {
    const f = AF[c.n]; if (!f) continue;
    const k = Math.min(1, c.t / CUT_T);
    if (c.t < 0.05 || lowG) { ctx.globalAlpha = c.t < 0.05 ? 1 : 1 - k; spr(c.n, c.x, c.y, c.sc, 0.5, 1, false, 0, '#ffffff'); continue; }
    const s = P * c.sc, w = f[2] * s, e = 1 - (1 - k) * (1 - k), side = c.id & 1 ? 1 : -1, hc = Math.round(f[3] * (0.42 + (c.id % 3) * 0.07));
    const x = c.x - w / 2, y = c.y - f[3] * s, slide = snap(side * e * 6 * P);
    ctx.globalAlpha = k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55;
    ctx.drawImage(atlasImg, f[0], f[1], f[2], hc, snap(x) + slide, snap(y - e * 4 * P + k * k * 9 * P), w, hc * s);
    ctx.drawImage(atlasImg, f[0], f[1] + hc, f[2], f[3] - hc, snap(x) - snap(slide * 0.6), snap(y + hc * s + e * 1.5 * P), w, (f[3] - hc) * s);
    if (c.t < 0.13) prect(c.x - w * 0.8, y + hc * s - P / 2 - side * P, w * 1.6, P, '#ffffff');
  }
  ctx.globalAlpha = 1;
}
function render() {
  ctx.setTransform(1 / L, 0, 0, 1 / L, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = INK; ctx.fillRect(0, 0, W + L, H + L);
  const sh = Math.round(R.shake / P), sx = (sh ? Math.round(rand(-sh, sh)) * P : 0) + Math.round((R.kickX || 0) / P) * P, sy = (sh ? Math.round(rand(-sh, sh)) * P : 0) + Math.round((R.kickY || 0) / P) * P;
  ctx.translate(sx, sy);
  const t = R.t;
  drawGroundTiles();
  runHooks('ground', ctx);   // what walks beside the road (features/wildlife.js)
  drawGround(t);
  for (const d of R.decals) { ctx.globalAlpha = Math.min(1, d.life * 2); spr(d.f, d.x, d.y, d.sc, 0.5, 0.5, false, d.rot); }
  ctx.globalAlpha = 1;
  for (const g of R.ghosts) { ctx.globalAlpha = g.life / 0.18 * 0.35; spr(g.n, g.x, g.y, HS, 0.5, 1, false, 0, '#fce2ca'); }
  drawCorpses();
  if (R.bossDie) {
    const d = R.bossDie, k = d.t / 0.9, n = AN['b_' + d.key] || 1, name = `b_${d.key}_${Math.floor(d.anim * 7) % n}`;
    const hold = k < 0.3, jx = hold || k < 0.55 ? Math.round(rand(-2, 2)) * P : 0, f = hold ? 0 : (k - 0.3) / 0.7;
    ctx.globalAlpha = 1 - f * f;
    if (hold || d.cut === undefined) spr(name, d.x + jx, d.y - (hold ? 0 : f * 16 * P), 1 + (hold ? 0 : 0.3 * f), 0.5, 1, false, 0, hold ? (Math.floor(d.t * 40) % 2 ? '#ffffff' : undefined) : '#fce2ca');
    else for (const up of [1, -1]) {   // the great cut (features/motion.js): the halves slide off each other along the line
      const bh = frameH(name), my = d.y - bh * 0.5, e = 1 - (1 - f) * (1 - f), dx = Math.cos(d.cut) * e * 26 * P * up, dy = Math.sin(d.cut) * e * 26 * P * up + f * f * 26 * P * (up > 0 ? 0.6 : 1);
      ctx.save(); ctx.translate(snap(dx), snap(dy)); ctx.translate(d.x, my); ctx.rotate(d.cut); ctx.beginPath(); ctx.rect(-W, up > 0 ? -W : 0, 2 * W, W); ctx.clip(); ctx.rotate(-d.cut); ctx.translate(-d.x, -my);
      spr(name, d.x, d.y, 1); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  // draw order by height on screen: one list reused every frame, each entry the thing itself (_rk = enemy 0,
  // boss 1, ninja 2) - it used to be a new array of new wrapper objects every frame
  const list = RL; list.length = 0;
  for (const e of R.en) { e._rk = 0; list.push(e); }
  if (R.boss) { R.boss._rk = 1; list.push(R.boss); }
  if (R.leavingBoss) { R.leavingBoss._rk = 1; list.push(R.leavingBoss); }
  for (const h of R.heroes) { h._rk = 2; list.push(h); }
  for (let i = 1; i < list.length; i++) { const v = list[i], y = v.y; let j = i - 1; while (j >= 0 && list[j].y > y) { list[j + 1] = list[j]; j--; } list[j + 1] = v; }
  ctx.globalAlpha = 0.8;
  if (R.boss) R.boss.pose = bossPose(R.boss); if (R.leavingBoss) R.leavingBoss.pose = bossPose(R.leavingBoss);   // this frame's dance pose
  let shp = null;   // every small shadow goes into one path, filled once (a crowd used to cost a draw per shadow)
  for (const o of list) {
    if (o._rk === 1) {   // boss: soft two-step pixel ellipse sized to the sprite, shrinking while it is airborne or hopping
      const f = AF[`b_${o.key}_0`], lift = (o.z || 0) + Math.max(0, -(o.pose ? o.pose.dy : 0)), w = (f ? f[2] : 50) * P * 0.36 * (1 - Math.min(0.5, lift / (180 * U)));
      ctx.fillStyle = 'rgba(19,27,27,0.22)'; ellipse(snap(o.x), snap(o.y + P), w, w * 0.32); ctx.fill();
      ctx.fillStyle = 'rgba(19,27,27,0.25)'; ellipse(snap(o.x), snap(o.y + P), w * 0.72, w * 0.22); ctx.fill();
    } else { if (!shp) shp = new Path2D(); shadowRuns(shp, o.x, o.y + P, o._rk === 2 ? HS : o.sc || 1); }
  }
  if (shp) { ctx.fillStyle = '#141b1b'; ctx.fill(shp); }
  ctx.globalAlpha = 1;
  drawEntities(list, t); barFlush();
  for (const e of R.emos) { ctx.globalAlpha = Math.min(1, e.life / e.max * 2.5); drawEmo(e.k, e.x, e.y); }
  ctx.globalAlpha = 1;
  drawShots(t);
  for (const w of R.swish) {   // throw smear: a short bent line of pixels from the hand
    const k = w.life / 0.14; ctx.globalAlpha = k;
    for (let i = 0; i < 5; i++) { const a = w.a + (i - 2) * 0.32, r = (9 + (1 - k) * 6) * P; prect(w.x + Math.cos(a) * r - P / 2, w.y + Math.sin(a) * r - P / 2, P, P, i === 2 ? '#ffffff' : w.col); }
  }
  ctx.globalAlpha = 1;
  drawSpecs(t);
  // chain lightning: pixel bolts (square dots along a jagged path, outer glow + white core)
  for (const b of R.bolts) {
    const seg = 6, pts = [[b.x0, b.y0]];
    for (let i = 1; i < seg; i++) { const k = i / seg, nx = -(b.y1 - b.y0), ny = b.x1 - b.x0, nl = Math.hypot(nx, ny) || 1, j = rand(-7, 7) * P; pts.push([lerp(b.x0, b.x1, k) + nx / nl * j, lerp(b.y0, b.y1, k) + ny / nl * j]); }
    pts.push([b.x1, b.y1]);
    for (const [col, sz] of [['#79b8ce', 2], ['#f2eaf1', 1]]) for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) / P);
      for (let k = 0; k <= n; k++) prect(lerp(ax, bx, k / n) - sz * P / 2, lerp(ay, by, k / n) - sz * P / 2, sz * P, sz * P, col);
    }
  }
  // thrown weapons: ribbon trail + glow + sprite (never freely rotated: spin = frame flip, else 16 directions)
  drawBullets(); drawParts();
  runHooks('air', ctx);   // what flies over the field
  runHooks('light', ctx);   // lighting / weather layer (features/visuals.js), drawn under the HUD-like overlays
  drawSquadHp();
  for (let i = 0; i < R.coins.length; i++) { const m = R.coins[i]; spr(nm('coin_', Math.floor(m.t * 10 + m.ph) % 4), m.x, m.y, 1, 0.5, 0.5); }
  drawTexts();
  ctx.globalAlpha = 1;
  if (R.combo >= 4 && R.comboT > 0) {
    ctx.globalAlpha = Math.min(1, R.comboT * 2);
    const big = R.comboPop > 0 ? 1.5 : 1, c = R.combo >= 50 ? 'o' : R.combo >= 25 ? 'r' : 'y';
    btext('x' + (R.combo + 1), W - 52, comboY(), c, big);
    ctx.globalAlpha = 1;
  }
  runHooks('render', ctx);
  drawAmbient(t);
  ctx.setTransform(1 / L, 0, 0, 1 / L, 0, 0);
  grade();
  if (R.flash > 0) { ctx.fillStyle = `rgba(252,226,202,${R.flash})`; ctx.fillRect(0, 0, W, H); }
  if (R.hurt > 0) {
    const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.7);
    gr.addColorStop(0, 'rgba(143,62,86,0)'); gr.addColorStop(1, `rgba(143,62,86,${Math.min(0.45, R.hurt * 1.2)})`);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  }
  drawJoystick();
}
// colour grade: a soft per-region light, plus stepped dark bands behind the HUD and the card tray for legibility
const GR_TOP = [[0, 70, 'rgba(19,27,27,0.32)'], [70, 120, 'rgba(19,27,27,0.22)'], [120, 150, 'rgba(19,27,27,0.12)'], [150, 170, 'rgba(19,27,27,0.05)']];
const GR_BOT = [[0, 'rgba(19,27,27,0.06)'], [12, 'rgba(19,27,27,0.14)'], [24, 'rgba(19,27,27,0.24)']];
function grade() {
  if (!save.eco) { ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.3; ctx.fillStyle = biome().tint; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
  for (let i = 0; i < GR_TOP.length; i++) { const g = GR_TOP[i]; prect(0, g[0], W, g[1] - g[0], g[2]); }
  const b0 = H - 175;
  for (let i = 0; i < GR_BOT.length; i++) prect(0, b0 + GR_BOT[i][0], W, 12, GR_BOT[i][1]);
  prect(0, b0 + 36, W, H - b0 - 36, 'rgba(19,27,27,0.32)');
}
// weapon in hand, always: bow / wand / book, or the blade that is thrown next (it leaves the hand on the throw
// and a fresh one is drawn a moment later). Idle: held at the sleeve pointing down / forward; attack: in the
// outstretched hand, pointing at the target (snapped to 45° so the pixels stay clean).
const HELD_ROT = { d: 0, u: Math.PI, l: Math.PI / 2, r: -Math.PI / 2 };
const FACE_ANG = { u: -Math.PI / 2, d: Math.PI / 2, l: Math.PI, r: 0 };
const HOLD = { Shuriken: 1, Kunai: 1, BigKunai: 0.5 };   // in-hand size of thrown weapons
function drawHeld(o, x, y) {
  if (R.sq.ko > 0) return;
  const g = GUNS[save.gun], atk = o.atk > 0, a = (atk ? HAND : HAND_IDLE)[o.dir] || HAND_IDLE.d;
  const px = x + a[0] * P * HS, py = y + a[1] * P * HS;
  if (g.held) {
    let rot = g.held === 'wh_Book' ? 0 : (HELD_ROT[o.dir] || 0);
    const bow = /Bow$/.test(g.held), stick = g.held === 'wh_Wand' || g.held === 'wh_Katana';
    if (bow && o.dir === 'u' && atk) { spr(g.held, x, y - 23 * P, 1, 0.5, 0.5); return; }   // bow raised over the head to shoot
    if (stick && !atk) rot = o.dir === 'l' ? -0.4 : 0.4;   // wand / katana rests tilted, tip up
    if (g.held === 'wh_Katana' && atk) rot = Math.round((o.ang + Math.PI / 2) / (Math.PI / 4)) * (Math.PI / 4);   // katana swings toward the target
    if (bow && !atk) rot = o.dir === 'l' ? -Math.PI / 2 : Math.PI / 2;   // bow carried upright at the side
    spr(g.held, px, py, g.held === 'wh_Wand' ? 1.5 : 1, 0.5, stick && !atk ? 0.9 : 0.5, false, rot);
    if (g.held !== 'wh_Book') drawFist(px, py);
    return;
  }
  if (o.empty > 0) return;
  const sc = HOLD[g.spr] || 0.5, snap45 = v => Math.round(v / (Math.PI / 4)) * (Math.PI / 4);
  // idle: guard stance, blade raised forward; attack: pointing at the target
  const ang = atk ? snap45(o.ang) : o.dir === 'l' ? -Math.PI * 0.75 : o.dir === 'r' ? -Math.PI * 0.25 : o.dir === 'u' ? -Math.PI / 2 : Math.PI / 2;
  const f = AF[`p_${g.spr}_0`], len = f ? f[2] * sc : 8, grip = g.spin ? 0 : len * 0.32;   // the hand holds the handle end
  const cx = px + Math.cos(ang) * grip * P, cy = py + Math.sin(ang) * grip * P;
  spr(`p_${g.spr}_0`, cx, cy, sc, 0.5, 0.5, false, g.spin ? 0 : ang - (g.ori || 0));
  drawFist(px, py);
}
// a small gloved fist (3x3 art px, ink outline) so every weapon is visibly held, not floating beside the body
function drawFist(x, y) {
  const q = P * HS * 0.8, x0 = snap(x - 1.5 * q), y0 = snap(y - 1.5 * q);
  prect(x0 - P, y0, 3 * q + 2 * P, 3 * q, INK); prect(x0, y0 - P, 3 * q, 3 * q + 2 * P, INK);
  prect(x0, y0, 3 * q, 3 * q, '#3d3247'); prect(x0, y0, 2 * q, q, '#5e5070');
}
// enemy health: ink frame with cut corners, dark trough, two-tone fill with a top highlight, white damage trail
const BAR_GOLD = ['#9c6a24', '#f1c471', '#fff2c2'], BAR_RED = ['#8f2233', '#e0394c', '#ff9aa0'];
// Enemy health bars: a crowd shows dozens, six rectangles each. They are queued per colour (the buckets fill in this
// order: frame, trough, damage trail, body, highlight, shade) and filled together after all the entities, so a full
// screen costs about ten fills instead of a few hundred; the bars sit on top of every sprite.
const BARQ = new Map([INK, '#241c1a', '#fce2ca', BAR_RED[1], BAR_RED[2], BAR_RED[0], BAR_GOLD[1], BAR_GOLD[2], BAR_GOLD[0]].map(c => [c, { p: null, n: 0 }]));
function qrect(x, y, w, h, col) {
  const b = BARQ.get(col), X = snap(x), Y = snap(y);
  if (!b.p) b.p = new Path2D(); b.p.rect(X, Y, snap(x + w) - X, snap(y + h) - Y); b.n++;
}
function barFlush() {
  for (const [col, b] of BARQ) { if (!b.n) continue; ctx.fillStyle = col; ctx.fill(b.p); b.p = null; b.n = 0; }
}
// the atlas 'shadow' sprite (12 x 7 art px, one colour) as its five row runs, added to a path at (x, y) like spr()
// would place it (centred, scale sc): overlapping shadows now share one tone instead of stacking darker
const SHADOW_RUNS = [[4, 0, 4, 1], [1, 1, 10, 1], [0, 2, 12, 3], [1, 5, 10, 1], [4, 6, 4, 1]];
function shadowRuns(p, x, y, sc) {
  const k = P * sc, x0 = snap(x - 6 * k), y0 = snap(y - 3.5 * k);
  for (let i = 0; i < 5; i++) { const r = SHADOW_RUNS[i], X = snap(x0 + r[0] * k), Y = snap(y0 + r[1] * k); p.rect(X, Y, snap(x0 + (r[0] + r[2]) * k) - X, snap(y0 + (r[1] + r[3]) * k) - Y); }
}
function drawBar(cx, y, w, f, col = '#e0394c', lag = 0, th = 4) {
  const pw = w * P, x = snap(cx - pw / 2), Q = P / 2, gold = col === '#f1c471';
  const fill = gold ? BAR_GOLD : BAR_RED;
  qrect(x + Q, y, pw - 2 * Q, th * P, INK); qrect(x, y + Q, pw, th * P - 2 * Q, INK);
  const ix = x + Q * 2, iy = y + Q * 2, iw = pw - Q * 4, ih = th * P - Q * 4;
  qrect(ix, iy, iw, ih, '#241c1a');
  const fw = Math.round(iw / Q * clamp(f, 0, 1)) * Q;
  if (lag > f) qrect(ix + fw, iy, Math.round(iw / Q * clamp(lag, 0, 1)) * Q - fw, ih, '#fce2ca');
  if (fw > 0) { qrect(ix, iy, fw, ih, fill[1]); qrect(ix, iy, fw, Q, fill[2]); qrect(ix, iy + ih - Q, fw, Q, fill[0]); }
  if (gold) { qrect(x - Q, y + P, Q, 2 * P, '#f1c471'); qrect(x + pw, y + P, Q, 2 * P, '#f1c471'); }
}
function drawAmbient(t) {
  const b = biome(); if (!b.amb || save.eco) return;
  const n = AN[b.amb] || 1, upward = b.amb === 'q_Fire' || b.amb === 'q_Lamp' || b.amb === 'q_Spore';
  while (R.amb.length < 10) R.amb.push({ x: Math.random() * W, y: Math.random() * H, s: rand(0.5, 1), ph: rand(0, 6), f: Math.floor(Math.random() * n) });
  ctx.globalAlpha = 0.75;
  for (const m of R.amb) {
    m.y += (upward ? -14 : 16) * m.s / 60; m.x += Math.sin(t * 0.8 + m.ph) * 0.35;
    if (m.y > H + 10) { m.y = -10; m.x = Math.random() * W; } if (m.y < -10) { m.y = H + 10; m.x = Math.random() * W; }
    spr(nm(pj(b.amb, '_'), (m.f + Math.floor(t * 3 + m.ph)) % n), m.x, m.y, 1, 0.5, 0.5);
  }
  ctx.globalAlpha = 1;
}
function ellipse(x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); }
function drawGround(t) {
  const sq = R.sq, L0 = R.heroes[0];
  if (L0 && sq.ko <= 0) {
    ctx.lineWidth = P; ctx.strokeStyle = R.manual ? 'rgba(255,225,141,0.8)' : 'rgba(252,226,202,0.5)'; ctx.setLineDash([3 * P, 2 * P]); ctx.lineDashOffset = -t * 10 * P;
    ellipse(snap(L0.x), snap(L0.y + P), 12 * P, 5 * P); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const p of R.eb) {
    if (p.k === 'lob') {
      const u = Math.max(0, p.t / p.T);
      ctx.fillStyle = `rgba(224,57,76,${0.1 + 0.18 * u})`; ellipse(p.tx, p.ty, 13 * P, 6 * P); ctx.fill();
      ctx.lineWidth = P; ctx.strokeStyle = `rgba(224,57,76,${0.6 + 0.4 * (Math.floor(t * 10) % 2)})`; ellipse(p.tx, p.ty, 13 * P * (0.5 + 0.5 * u), 6 * P * (0.5 + 0.5 * u)); ctx.stroke();
    } else if (p.k === 'wave' && !(p.wait > 0)) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, 0.6); ctx.lineCap = 'butt';
      ctx.globalAlpha = Math.max(0, 1 - p.r / p.max) * 0.6 + 0.4;
      for (const [lw, col] of [[p.w + 2 * P, INK], [p.w, p.col], [P, '#fce2ca']]) { ctx.lineWidth = lw; ctx.strokeStyle = col; arcsWithGaps(p.r, p.gaps, 0.4); ctx.stroke(); }
      ctx.restore(); ctx.globalAlpha = 1;
    }
  }
  for (const p of R.eb) if (MOVES[p.k] && MOVES[p.k].ground) MOVES[p.k].ground(p, t, ctx);
  for (const p of R.eb) if (p.k === 'beam') {   // the beam: a pixel column from the boss down the screen
    const a = 1 - p.t / p.T, w = p.w * (0.6 + 0.4 * a);
    ctx.globalAlpha = 0.5 * a + 0.3; prect(p.x - w / 2 - P, p.y0, w + 2 * P, H - p.y0, INK);
    ctx.globalAlpha = 1; prect(p.x - w / 2, p.y0, w, H - p.y0, p.col); prect(p.x - w / 6, p.y0, w / 3, H - p.y0, '#ffffff');
    if (Math.random() < 0.5) bits(p.x + rand(-w / 2, w / 2), rand(p.y0, H - 180), 'q_Spark', 1);
  }
  const b = R.boss;
  if (b && b.tele > 0 && (b.teleK === 'beam' || b.teleK === 'charge')) {   // telegraph: blinking danger column
    const on = Math.floor(t * 12) % 2, w = (b.teleK === 'beam' ? 12 : 30) * P / (b.teleK === 'beam' ? 1 : 2.5);
    ctx.globalAlpha = 0.18; prect(b.lineX - w / 2, b.y, w, H - b.y, '#e0394c'); ctx.globalAlpha = 1;
    if (on) for (let y = b.y; y < H - 170; y += 5 * P) { prect(b.lineX - w / 2, y, P, 3 * P, '#e0394c'); prect(b.lineX + w / 2 - P, y, P, 3 * P, '#e0394c'); }
  }
  if (b && ((b.tele > 0 && b.teleK === 'leap') || b.leap)) {   // landing marker
    const x = b.leap ? b.leap.x1 : clamp(b.lineX, 90 * U, W - 90 * U), on = Math.floor(t * 12) % 2;
    ctx.fillStyle = 'rgba(19,27,27,0.3)'; ellipse(x, b.y, 50 * U, 16 * U); ctx.fill();
    ctx.lineWidth = P; ctx.strokeStyle = on ? '#e0394c' : '#ffe18d'; ellipse(x, b.y, 50 * U, 16 * U); ctx.stroke();
  }
  if (b && b.tele > 0 && b.teleK === 'slam') {
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(1, 0.6);
    ctx.lineWidth = 2 * P; ctx.strokeStyle = `rgba(224,57,76,${0.35 + 0.35 * (Math.floor(t * 10) % 2)})`; ctx.setLineDash([5 * P, 3 * P]);
    for (const rr of [140, 260, 380]) { arcsWithGaps(rr * U, b.gaps, 0.4); ctx.stroke(); }
    ctx.setLineDash([]); ctx.restore();
  }
}
function arcsWithGaps(r, gaps, gw) {
  const g = gaps.map(a => ((a % TAU) + TAU) % TAU).sort((a, c) => a - c);
  ctx.beginPath();
  for (let i = 0; i < g.length; i++) {
    const s0 = g[i] + gw; const e0 = (i + 1 < g.length ? g[i + 1] : g[0] + TAU) - gw;
    if (e0 <= s0) continue;
    ctx.moveTo(Math.cos(s0) * r, Math.sin(s0) * r); ctx.arc(0, 0, r, s0, e0);
  }
}
function drawShots(t) {
  for (const p of R.eb) {
    if (MOVES[p.k]) { if (MOVES[p.k].draw) MOVES[p.k].draw(p, t, ctx); }
    else if (p.k === 'lob') {
      if (p.t < 0) continue;
      const u = p.t / p.T, x = lerp(p.sx, p.tx, u), y = lerp(p.sy, p.ty - 4 * P, u) - Math.sin(Math.PI * u) * 110 * U, sp = p.spr || 'SpriteSheetRock';
      if (p.spr === 'Fireball' || p.spr === 'EnergyBall' || p.spr === 'FoxFire') { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; spr(`vx_glow24_${p.spr === 'Fireball' ? 'fire' : 'ice'}`, x, y, 1, 0.5, 0.5); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
      spr(`p_${sp}_${Math.floor(p.t * 10) % (AN['p_' + sp] || 1)}`, x, y, 1, 0.5, 0.5, false, ORI[sp] !== undefined && p.t > 0 ? Math.round((Math.atan2(p.ty - y, p.tx - x) - ORI[sp]) / (Math.PI / 8)) * (Math.PI / 8) : 0);
    } else if (p.k === 'orb') {
      const n = AN['p_' + p.spr] || 1, o = ORI[p.spr];
      spr(`p_${p.spr}_${Math.floor(p.age * 10) % n}`, p.x, p.y, 1, 0.5, 0.5, false, o === undefined ? 0 : Math.round((p.a - o) / (Math.PI / 8)) * (Math.PI / 8));
    }
  }
}
// The widget is painted into a small bitmap, one bitmap pixel per Q (one canvas pixel), and only repainted when what
// it shows changes (fill, trail, the stripes' step, the heal glow, the low-health blink, the number, the heart beat);
// a frame then draws it with one call. Painted rect by rect on the screen it was ~200 fills a frame.
const HPC = document.createElement('canvas'); HPC.width = 76; HPC.height = 19;
const HPG = HPC.getContext('2d'); let hpKey = '';
const HP_PAL = [['#5f5a48', '#8e7c73', '#b9ad9c', '#d6cfc4'], ['#2f6b25', '#4f9a33', '#7cc847', '#c3f08a'], ['#8a5a14', '#c98f2f', '#f1c471', '#ffe9a8'], ['#6b1f2a', '#b0283a', '#e0394c', '#ff9aa0']];
const HEART_KO = { o: INK, h: '#d6cfc4', l: '#b9ad9c', r: '#8e7c73', d: '#5f5a48', c: INK }, HEART_ON = { o: INK, h: '#ffffff', l: '#ff8a8f', r: '#e0394c', d: '#9c1f33', c: '#e0394c' };
function drawSquadHp() {
  const sq = R.sq, L0 = R.heroes[0]; if (!L0) return;
  // squad health, drawn at half-art-pixel detail (Q = one canvas pixel):
  // a beating pixel heart, then a metal-framed bar with a three-tone glossy fill, moving energy
  // stripes, 10% notches, a bright leading edge, a damage trail (white flash, then orange), a green glint when
  // healing, and the current HP written in the middle. Colour follows health: green > 50% > gold > 25% > red.
  const Q = P / 2, t = R.t, BW = 62;
  const f = clamp(sq.hp / sq.maxHp, 0, 1), lag = clamp(sq.lag / sq.maxHp, 0, 1);
  const ko = sq.ko > 0, low = !ko && f <= 0.25, total = 9 + BW;
  // only on screen when it matters: hurt, healing, knocked out, a boss or a special mode; fades out 2.5 s after full
  if (f < 0.999 || ko || R.boss || R.mode || sq.lag < sq.maxHp * 0.999) sq.showT = 2.5; else sq.showT = (sq.showT || 0) - 1 / 60;
  const A = clamp(sq.showT / 0.5, 0, 1); if (A <= 0) return;
  const cx = clamp(L0.x, (total / 2 + 6) * Q, W - (total / 2 + 6) * Q);
  const x0 = snap(cx - total / 2 * Q), y0 = snap(L0.y - 33 * P);
  // healing glint (hp went up since last frame)
  if (sq.prevHp !== undefined && sq.hp > sq.prevHp + sq.maxHp * 0.004) sq.healT = 0.35;
  sq.prevHp = sq.hp; if (sq.healT > 0) sq.healT -= 1 / 60;
  const iw = BW - 6, fw = Math.round(iw * f), lw = Math.round(iw * lag), pi = ko ? 0 : f > 0.5 ? 1 : f > 0.25 ? 2 : 3;
  const off = ko ? 0 : Math.floor(t * 14) % 8, heal = sq.healT > 0 ? Math.ceil(sq.healT / 0.35 * 6) : 0, blink = low && Math.floor(t * 4) % 2 ? 1 : 0;
  const beat = ko ? 0 : (t * (low ? 3.2 : 1.2)) % 1 < 0.15 ? 1 : 0, hit = sq.hit > 0 ? 1 : 0, num = ko ? '' : fmt(Math.max(0, sq.hp));
  const key = pi + '|' + fw + '|' + lw + '|' + hit + '|' + off + '|' + heal + '|' + blink + '|' + beat + '|' + num;
  if (key !== hpKey) { hpKey = key; paintSquadHp(HPG, pi, fw, lw, hit, ko, off, heal, blink, beat, num); }
  if (beat && !save.eco) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (low ? 0.5 : 0.3) * A; spr('vx_glow24_fire', x0 + 6.5 * Q, y0 + 6 * Q, 0.5, 0.5, 0.45); ctx.globalCompositeOperation = 'source-over'; }
  ctx.globalAlpha = A; ctx.drawImage(HPC, x0 - Q, y0 - Q, HPC.width * Q, HPC.height * Q); ctx.globalAlpha = 1;
}
// paints the widget at one bitmap pixel per Q, its (0, 0) one pixel up and left of the heart's box
function paintSquadHp(g, pi, fw, lw, hit, ko, off, heal, blink, beat, num) {
  const BW = 62, BH = 14, BD = 14, bx = 9, by = (BD - BH) / 2, pal = HP_PAL[pi];
  g.clearRect(0, 0, HPC.width, HPC.height); g.globalAlpha = 1;
  const r = (a, b, c, d, col) => { g.fillStyle = col; g.fillRect(a + 1, b + 1, c, d); };
  const R2 = (a, b, c, d, col) => r(bx + a, by + b, c, d, col);
  // ---- bar (to the right of the badge)
  g.globalAlpha = 0.35; R2(1, 2, BW, BH, INK); g.globalAlpha = 1;                    // drop shadow
  R2(1, 0, BW - 2, BH, INK); R2(0, 1, BW, BH - 2, INK);                            // outline, cut corners
  R2(1, 1, BW - 2, 1, '#6f7d99'); R2(1, BH - 2, BW - 2, 1, '#262b3a');             // metal bevel
  R2(BW - 3, 2, 2, BH - 4, '#454f68'); R2(BW - 3, 2, 1, BH - 4, '#a6b4cc');         // end cap
  const ix = 2, iy = 2, iw = BW - 6, ih = BH - 4;
  R2(ix, iy, iw, ih, '#171411'); R2(ix, iy, iw, 1, '#0c0a08');                     // trough + inner shadow
  if (lw > fw) R2(ix + fw, iy, lw - fw, ih, hit ? '#ffffff' : '#ff9554');           // damage trail
  if (fw > 0) {
    R2(ix, iy, fw, ih, pal[1]);                                                     // body
    R2(ix, iy, fw, Math.ceil(ih / 2), pal[2]);                                      // upper half lighter
    R2(ix, iy, fw, 1, pal[3]);                                                      // top highlight
    R2(ix, iy + ih - 1, fw, 1, pal[0]);                                             // bottom shade
    if (!ko) {                                                                       // moving energy stripes
      g.globalAlpha = 0.16;
      for (let k = -ih; k < fw; k += 8) for (let j = 0; j < ih; j++) { const xx = k + off + (ih - j); if (xx >= 0 && xx < fw) R2(ix + xx, iy + j, 2, 1, '#ffffff'); }
      g.globalAlpha = 1;
    }
    R2(ix + fw - 1, iy, 1, ih, pal[3]);                                             // bright leading edge
    if (heal) { g.globalAlpha = heal / 6 * 0.6; R2(ix, iy, fw, ih, '#c3f08a'); g.globalAlpha = 1; }
  }
  for (let k = 1; k < 10; k++) { const xx = ix + Math.round(iw * k / 10); R2(xx, iy, 1, 1, 'rgba(19,27,27,0.55)'); R2(xx, iy + ih - 1, 1, 1, 'rgba(19,27,27,0.55)'); }
  if (blink) { R2(1, -1, BW - 2, 1, '#e0394c'); R2(1, BH, BW - 2, 1, '#e0394c'); }
  // HP number in the middle of the bar (the pack's bitmap digits, one glyph pixel per bitmap pixel)
  if (num) {
    let tw = 1; for (let i = 0; i < num.length; i++) { const fr = AF[nm('gw_', num.charCodeAt(i))]; tw += fr ? fr[2] - 1 : 3; }
    let cx = Math.round(bx + ix + iw / 2 - tw / 2) + 1;
    for (let i = 0; i < num.length; i++) { const fr = AF[nm('gw_', num.charCodeAt(i))]; if (fr) { g.drawImage(atlasImg, fr[0], fr[1], fr[2], fr[3], cx, Math.round(by + BH / 2 - fr[3] / 2) + 1, fr[2], fr[3]); cx += fr[2] - 1; } else cx += 3; }
  }
  // ---- heart (drawn last so it overlaps the bar's left end): a crisp hand-drawn pixel heart, one canvas pixel per dot,
  // lit from the top left; it beats (faster when low), turns grey with a crack while knocked out
  const hc = ko ? HEART_KO : HEART_ON, hy0 = (BD - HEART.length) / 2 - beat;
  for (let yy = 0; yy < HEART.length; yy++) {
    const row = HEART[yy];
    for (let xx = 0; xx < row.length; xx++) { const ch = row[xx]; if (ch !== '.') r(xx, hy0 + yy, 1, 1, hc[ch]); }
  }
  if (ko) { r(6, hy0 + 2, 1, 3, INK); r(5, hy0 + 5, 1, 2, INK); r(6, hy0 + 7, 1, 2, INK); }   // crack
}
const HEART = [
  '..ooo...ooo..',
  '.ollro.orrro.',
  'ohhlrrorrrrdo',
  'ohlrrrrrrrrdo',
  'olrrrrrrrrrdo',
  'orrrrrrrrrddo',
  '.orrrrrrrrdo.',
  '..orrrrrrdo..',
  '...orrrrdo...',
  '....orrdo....',
  '.....odo.....',
  '......o......',
];
function drawJoystick() {
  const j = R.joy; if (!j) return;
  ctx.globalAlpha = Math.min(1, j.t * 8);
  ctx.fillStyle = 'rgba(19,27,27,0.28)'; ellipse(j.ox, j.oy, JOY_R, JOY_R); ctx.fill();
  ctx.lineWidth = P; ctx.strokeStyle = 'rgba(252,226,202,0.6)'; ctx.stroke();
  let dx = j.x - j.ox, dy = j.y - j.oy; const d = Math.hypot(dx, dy), m = JOY_R * 0.6;
  if (d > m) { dx = dx / d * m; dy = dy / d * m; }
  const kx = j.ox + dx, ky = j.oy + dy, kr = 22;
  ctx.fillStyle = INK; ellipse(kx, ky + 3, kr + 3, kr + 3); ctx.fill();
  ctx.fillStyle = '#d78b4a'; ellipse(kx, ky + 2, kr, kr); ctx.fill();
  ctx.fillStyle = '#ffcb8d'; ellipse(kx, ky - 1, kr - 3, kr - 4); ctx.fill();
  ctx.globalAlpha = 1;
}

// ================================================================ HUD & UI
const cards = Array.from(document.querySelectorAll('.ucard'));
let uiKey = '', uiT = 0;
function ctrlBadge() {   // the Otomatik badge was removed: the squad just follows your finger and walks on its own
  const c = $('ctrl'); if (!c) return;
  c.classList.toggle('manual', R.manual);
  c.querySelector('span').textContent = R.manual ? 'Kontrol sende' : 'Otomatik';
  if (R.manual) { $('hint').classList.add('gone'); try { localStorage.setItem('ss_hint', '1'); } catch (e) { /* ignore */ } }
}
// HUD writes only when a value changes: rewriting the same text, width or image several times a second dirtied the
// page's styles and layout for nothing (and an <img> given its src again may decode and fire load once more)
const putT = (e, v) => { if (e && e.textContent !== v) e.textContent = v; };
// the land and the stage stand apart: a long name (Jardim das Cerejeiras on a narrow phone) first steps one size down, and only then gives way to the number
let stgK = '';
const fitStage = () => { const n = $('stgName'), l = $('stageLbl'); l.classList.remove('sm'); l.classList.toggle('sm', n.scrollWidth > n.clientWidth); };
const putStage = () => {
  const n = $('stgName'), no = `· ${save.stage}-${save.sub}`; putT(n, canvasT(biome().name)); putT($('stgNo'), no);
  const k = n.textContent + no.length; if (k !== stgK) { stgK = k; fitStage(); }
};
if (window.ResizeObserver) new ResizeObserver(fitStage).observe($('stageLbl').parentNode);   // the wallet beside it grows with the riches
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitStage);
// a card's value: measured only when its shape changes (1.23K -> 12.3K), so a wide one takes the smaller size
const putV = (e, v) => {
  if (!e) return; const k = v.replace(/\d/g, '0') + innerWidth; putT(e, v); if (e._k === k || !e.offsetWidth) return;
  e._k = k; requestAnimationFrame(() => { e.classList.remove('sm'); e.classList.toggle('sm', e.scrollWidth > e.clientWidth); });   // after the translator (Mr -> b)
};
const refitCards = () => { document.querySelectorAll('.val').forEach(e => { e._k = ''; }); uiKey = ''; if (window.SS && window.SS.fitLabels) window.SS.fitLabels(); };
const putW = (e, v) => { if (e && e.style.width !== v) e.style.width = v; };
const putSrc = (e, v) => { if (e && e.getAttribute('src') !== v) e.src = v; };
// where a part of the HUD is, in the HUD's own px: on wide windows it sits in the middle column and is enlarged as a whole
function uiRect(e) { const u = $('ui'), o = u.getBoundingClientRect(), z = o.width / (u.offsetWidth || o.width) || 1, r = e.getBoundingClientRect(); return { left: (r.left - o.left) / z, top: (r.top - o.top) / z, width: r.width / z, height: r.height / z, bottom: (r.bottom - o.top) / z }; }
function updateUI(dt) {
  uiT -= dt; if (uiT > 0 && uiKey) return; uiT = 0.12;
  const key = [Math.floor(save.money), save.gems, Math.floor(R.moneyHold || 0), Math.round(R.gemsHold || 0), R.bossFails, save.stage, save.sub, save.kills, save.bossReady, !!R.boss, R.boss ? Math.ceil(R.boss.hp) : 0, R.boss ? Math.ceil(R.boss.t) : 0, save.lv.power, save.lv.speed, save.lv.money, save.gun, save.team, save.auto, save.sound, R.phase].join('|');
  if (key === uiKey) return; uiKey = key;
  putT($('money'), fmt(Math.max(0, save.money - (R.moneyHold || 0))));   // a reward still flying to the wallet (features/feel.js) is not shown yet
  const gShown = Math.max(0, save.gems - Math.round(R.gemsHold || 0));
  if (gShown > (R.gemsShown ?? gShown) && !(R.gemsHold > 0)) { const ch = $('gems').parentNode; ch.classList.remove('gpop'); void ch.offsetWidth; ch.classList.add('gpop'); }   // a gem came in: the chip pops (flying gems pop it as they land)
  R.gemsShown = gShown; putT($('gems'), fmt(gShown));
  putStage();
  // the road through the stage: one stretch per step with a mark at its end, the boss at the end of the last
  const part = save.bossReady ? 1 : Math.min(1, save.kills / killsNeed()), road = $('nodes');
  if (!road.children.length) for (let i = 1; i <= SUBS; i++) road.append(el('<div class="seg"><i></i></div>'), el(i === SUBS ? '<div class="knot boss"><img src="assets/ui/kit/i_skull.png" alt=""></div>' : '<div class="knot"></div>'));
  for (let i = 1; i <= SUBS; i++) {
    const sg = road.children[i * 2 - 2], kn = road.children[i * 2 - 1], done = i < save.sub, now = i === save.sub;
    putW(sg.firstChild, done ? '100%' : now ? (part * 100).toFixed(1) + '%' : '0%'); sg.classList.toggle('now', now && part < 1);
    if (done && !kn.classList.contains('done') && R.t > 2) { kn.classList.remove('npop'); void kn.offsetWidth; kn.classList.add('npop'); }   // a step just done: its mark pops
    kn.classList.toggle('done', done); kn.classList.toggle('cur', now && i < SUBS);
  }
  road.classList.toggle('hot', save.bossReady);
  // the same way round the boss medal: 18 lights for the whole stage (a strip of 19 pictures, ui/hud.css)
  { const n = save.bossReady ? 18 : Math.floor((save.sub - 1 + part) / SUBS * 18), bb = $('bossBtn'); if (bb._n !== n) { const up = n > bb._n; bb._n = n; bb.style.setProperty('--n', n); if (up && !save.eco) { bb.classList.remove('lit'); void bb.offsetWidth; bb.classList.add('lit'); } } }   // one more light: the ring flashes once
  putSrc($('meFace'), `assets/ui/face_${heroId(0)}.png`);
  { const g = rebirthGain(); putV($('rbVal'), 'x' + fmt(1 + (save.rp + g) * 0.3)); putT($('rbTxt'), g ? '+' + fmt(g) : `Bölüm ${REBIRTH_MIN}`); document.querySelector('.rcard').classList.toggle('go', g > 0); }
  for (const c of cards) {
    const k = c.dataset.up, lv = save.lv[k], plan = buyPlan(k), cost = plan.cost, maxed = k === 'speed' && stat.speed(lv) >= SPEED_CAP;
    const bx = c.querySelector('.bx'); if (bx) putT(bx, !maxed && (save.buyX || 1) !== 1 ? '+' + plan.n : '');
    putT(c.querySelector('.lv'), String(lv));
    putV(c.querySelector('.val'), k === 'power' ? fmt(dmgPerShot()) : k === 'speed' ? fireRate().toFixed(2) : 'x' + fmt(moneyMul()));
    putT(c.querySelector('.cost b'), maxed ? 'MAKS' : fmt(cost));
    { const cant = maxed || save.money < cost, was = c.classList.contains('cant');
      if (cant && !was) c._cantAt = R.t;
      else if (!cant && was && R.t - (c._cantAt || 0) > 2.5 && !save.eco) { c.classList.remove('glint'); void c.offsetWidth; c.classList.add('glint'); }   // affordable again after a wait: one glint
      c.classList.toggle('cant', cant); }
    { const ce = c.querySelector('.cost'), pv = maxed ? '0' : Math.min(1, save.money / cost).toFixed(3); if (ce.style.getPropertyValue('--p') !== pv) ce.style.setProperty('--p', pv); }   // how close the next buy is
  }
  const bb = $('bossBtn');
  bb.classList.toggle('ready', save.bossReady && !R.boss); bb.classList.toggle('locked', !save.bossReady);
  putSrc($('bossBtnImg'), `assets/ui/boss_${bossKey()}.png`);
  if (R.boss) {
    const bf = Math.max(0, R.boss.hp / R.boss.maxHp * 100) + '%';
    putW($('bossFill'), bf); putW($('bossLag'), bf);   // the lag bar follows late (CSS transition delay): a damage trail
    $('bossHud').classList.toggle('p2', !!R.boss.p2);
    putT($('bossHpTxt'), fmt(Math.max(0, R.boss.hp)));
    const bt = $('bossTime'); putT(bt, String(Math.max(0, Math.ceil(R.boss.t)))); bt.classList.toggle('low', R.boss.t < 8);
    R.boss.t0 = Math.max(R.boss.t0 || 0, R.boss.t); putW($('bossFuse'), Math.max(0, R.boss.t / R.boss.t0 * 100).toFixed(1) + '%');   // the fuse burns down with the time
  }
  // red "something to do" dots: affordable weapon, team member, rebirth worth taking
  const note = (sel, on) => { const b = document.querySelector(sel); if (b) b.classList.toggle('notify', !!on); };
  note('[data-open="guns"]', (save.wbest < LINE_N - 1 && save.gems >= GUNS[save.wbest + 1].cost) || (star(save.gun) < 5 && save.gems >= starCost(save.gun, star(save.gun))));
  note('[data-open="team"]', (save.team < TEAM.length && teamOpen(save.team) && save.money >= teamCost(save.team)) || TEAM.some((h, i) => i < save.team && hlv(i) < HERO_MAX && (save.scrolls[i] || 0) >= scrollNeed(hlv(i)) && save.money >= heroCost(hlv(i))));
  note('[data-open="rebirth"]', (rebirthGain() > 0 && R.bossFails >= 2) || !!(window.SS && window.SS.tree && window.SS.tree.canBuy()));
  // first steps
  if (!save.tut) save.tut = {};
  const tp = $('tut');
  let tgt = null, txt = '';
  if (!save.tut.power && save.lv.power >= 3) save.tut.power = true;   // restored or older saves
  if (!save.tut.power && save.money >= COST.power(save.lv.power)) { tgt = document.querySelector('.ucard[data-up="power"]'); txt = 'Dokun: Güç al'; }
  // the bubble begins where its card begins (the first one: centred on it, a long sentence ran out of the screen) and its point is over the card's middle
  if (tgt) { const b = tp.lastElementChild; tp.querySelector('span').textContent = txt; tp.classList.remove('hidden'); tp.style.left = tgt.offsetLeft + 3 + 'px'; tp.style.top = tgt.offsetTop - 8 + 'px'; b.style.marginLeft = tgt.offsetWidth / 2 - 3 - b.offsetWidth / 2 + 'px'; }
  else tp.classList.add('hidden');
}
function buy(k, quiet) {
  const lv = save.lv[k], cost = COST[k](lv);
  if (k === 'speed' && stat.speed(save.lv.speed) >= SPEED_CAP) return false;
  if (save.money < cost) { if (!quiet) sfx('no'); return false; }
  save.money -= cost; save.lv[k]++; R.buyT = 0.6;
  if (quiet) { runHooks('buy', k); uiKey = ''; return true; }   // the rest of a x10 / MAKS tap: one sound and burst for all
  if (R.t - (R.buyFx || 0) > 0.25 && R.heroes.length) { R.buyFx = R.t; const h = pick(R.heroes); vfx('burst', k === 'money' ? 'gold' : k === 'speed' ? 'ice' : 'fire', h.x, h.y - 10 * P, 0.5, 0.25); } sfx('buy', 0, undefined, PENTA[Math.min(R.buyN++, 6)]); runHooks('buy', k); uiKey = '';
  if (save.tut && !save.tut.power && save.lv.power >= 3) save.tut.power = true;
  return true;
}
cards.forEach(c => {
  let timer = null, rep = null;
  const stop = () => { clearTimeout(timer); clearInterval(rep); timer = rep = null; };
  c.addEventListener('pointerdown', e => { e.preventDefault(); audioInit(); buyMany(c.dataset.up); stop(); timer = setTimeout(() => { rep = setInterval(() => { if (!buyMany(c.dataset.up)) stop(); }, (save.buyX || 1) === 1 ? 90 : 220); }, 380); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => c.addEventListener(ev, stop));
  c.addEventListener('contextmenu', e => e.preventDefault());
});
// x1 -> x10 -> MAKS chip
{ const bxBtn = $('buyX'); const paintBX = () => { bxBtn.textContent = save.buyX === 'max' ? 'MAKS' : 'x' + (save.buyX || 1); bxBtn.classList.toggle('on', (save.buyX || 1) !== 1); };
  if (bxBtn) { paintBX(); bxBtn.onclick = () => { audioInit(); sfx('click'); save.buyX = save.buyX === 10 ? 'max' : save.buyX === 'max' ? 1 : 10; paintBX(); uiKey = ''; persist(); }; } }
$('bossBtn').onclick = () => {
    audioInit(); const J = window.SS && window.SS.journey;
    if (R.mode) { sfx('no'); toast('Önce bu dövüşü bitir'); }   // an Arena run is on
    else if (R.boss) { sfx('click'); closePanel(); }   // its fight is on: from an open page back to it
    else if (save.bossReady) { closePanel(); startBoss(); }
    else if (J) { sfx('click'); if ($('pTitle').dataset.k === 'Yolculuk' && !$('panel').classList.contains('hidden')) closePanel(); else J.openMap(); }   // nothing to fight yet: the road ahead
  };
// kind 'win': a reward moment (gold title, turning light rays behind it); 'soul': the same in the rebirth's soul light
// (features/rebirth.css); 'region': a new region's name; default: plain announcement
// a title in the largest size at which it stays on one line: only sizes that draw every pixel of a letter as whole device
// pixels (a size in between makes the strokes uneven); past two thirds of the full size it takes two lines instead
function fitTitle(e) {
  const root = document.documentElement, cs = getComputedStyle(root), d = (window.devicePixelRatio || 1) * (root.classList.contains('uiz') ? parseFloat(cs.getPropertyValue('--uiz')) || 1 : 1);
  const n0 = Math.max(1, Math.round(parseFloat(cs.getPropertyValue('--t5')) / 10 * d)); e.style.whiteSpace = ''; let n = n0;
  for (; n >= n0 * 0.62; n--) { e.style.fontSize = (n * 10 / d).toFixed(3) + 'px'; if (e.scrollWidth <= e.clientWidth) return; }
  e.style.whiteSpace = 'normal'; e.style.fontSize = (Math.max(1, Math.round(n0 * 0.8)) * 10 / d).toFixed(3) + 'px';
}
function banner(text, sub = '', kind = '') { const b = $('banner'); R.sayAt = Date.now(); b.innerHTML = `<span class="bt">${text}</span>` + (sub ? `<small>${sub}</small>` : ''); requestAnimationFrame(() => { if (b.firstChild) fitTitle(b.firstChild); });   // measured once translated (features/i18n.js)
  b.classList.remove('show', 'win', 'region', 'soul'); void b.offsetWidth; if (kind === 'win' || kind === 'region' || kind === 'soul') b.classList.add(kind); b.classList.add('show'); }
// toasts take turns (at least 1.4 s each), the same text is never queued twice and at most 3 wait, so a burst of
// small news does not flicker over the fight
const toastQ = []; let toastAt = 0, toastTm = 0, cardUntil = 0;   // notes wait while the boss name card is on screen
// a line never begins with the dot between two parts: the space before it does not break (features/i18n.js knows it)
const dots = s => s.replace(/ · /g, '\u00a0· ');
const dotsIn = root => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.data.includes(' · ')) n.data = dots(n.data); };
let toastNow = '';
function toastShow(text) {
  toastNow = text;
  const t = $('toast'); t.textContent = dots(canvasT(text)); t.classList.remove('show');
  t.classList.toggle('nt', !panelOpen() && !!document.querySelector('.side .sbtn.is-new'));   // the "new" tag sticks out of its button
  t.classList.remove('sm'); t.style.paddingLeft = t.style.paddingRight = ''; t.classList.toggle('wide', !!R.boss && !panelOpen());   // at a boss's feet there are no buttons beside it: longer lines, fewer of them
  // never over the HUD: while the boss bar is up the top block is taller, so the note moves down below it
  t.style.top = ''; let low = 0;
  for (const sel of ['.top', '#goal', '.ko-card']) { const e = document.querySelector(sel); if (e && e.offsetParent !== null) low = Math.max(low, uiRect(e).bottom + 6); }   // below the HUD and a knockout card
  if (R.boss && !panelOpen()) low = Math.max(low, feet(t.offsetHeight));
  if (low > t.offsetTop) t.style.top = low + 'px';
  if (panelOpen()) { const b = document.querySelector('#panel .panel').offsetTop - t.offsetHeight - 4; if (t.offsetTop > b) t.style.top = Math.max(b, 60) + 'px'; }   // a page is open on a low screen: above its edge, not behind it
  // a long note may reach down to the labels of the side buttons, which are wider than the buttons: smaller letters first,
  // and narrower lines if it still does
  const labels = () => { let p = 0; const a = t.offsetTop, b = a + t.offsetHeight - 2, w = $('ui').offsetWidth; for (const e of document.querySelectorAll('.side .sbtn>span')) { if (!e.offsetWidth) continue; const r = uiRect(e); if (r.top < b && r.bottom > a) p = Math.max(p, r.left < w / 2 ? r.left + r.width : w - r.left); } return p; };
  if (!panelOpen() && labels()) { t.classList.add('sm'); const p = labels(); if (p) t.style.paddingLeft = t.style.paddingRight = p + 4 + 'px'; }
  void t.offsetWidth; t.classList.add('show'); toastAt = performance.now();
}
// something more urgent needs the place of a note: it steps aside and comes back afterwards, unless it was nearly over
const noteAside = () => { const t = $('toast'), on = t.classList.contains('show'), dt = performance.now() - toastAt; t.classList.remove('show'); if (on && dt < 1200) { toastQ.unshift(toastNow); toastAt = -9e9; if (!toastTm) toastTm = setTimeout(toastNext, toastWait()); } };
const toastWait = () => Math.max(0, 1400 - (performance.now() - toastAt), cardUntil - performance.now()), holdNotes = ms => { cardUntil = Math.max(cardUntil, performance.now() + ms); };   // a boss that speaks holds them too (features/story.js)
function toastNext() { toastTm = 0; if (!toastQ.length) return; const w = toastWait(); if (w > 0) { toastTm = setTimeout(toastNext, w); return; } toastShow(toastQ.shift()); if (toastQ.length) toastTm = setTimeout(toastNext, 1400); }
// The answer to a tap comes at once and what was being said steps aside: a refusal used to wait behind the news of the fight or
// behind a boss's words, for seconds, and the button looked dead. Only the first note of a tap, and never over a boss's name
// card on the open field. An answer that takes its time (an ad, a sign-in, the store) says so itself: toast(text, true)
let tapAt = -1e9; for (const ev of ['pointerdown', 'click']) document.addEventListener(ev, e => { if (e.target !== cv) tapAt = performance.now(); }, true);
function toast(text, answer) {
  if ((answer === true || performance.now() - tapAt < 90) && (panelOpen() || performance.now() >= cardUntil)) {
    tapAt = -1e9; const i = toastQ.indexOf(text); if (i >= 0) toastQ.splice(i, 1);
    if (toastNow !== text) noteAside(); toastShow(text); return;
  }
  if (!toastWait() && !toastQ.length) { toastShow(text); return; }
  if ((toastNow === text && performance.now() - toastAt < 1400) || toastQ.includes(text)) return;
  toastQ.push(text); if (toastQ.length > 3) toastQ.shift();
  if (!toastTm) toastTm = setTimeout(toastNext, toastWait());
}

// ---------------- panels (weapons, team, rebirth, offline)
function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }
function openPanel(title, color, build) {
  { const k = $('koCard'); if (k) k.remove(); }   // the knockout card does not lie over a page the player has gone to
  const same = $('pTitle').dataset.k === title && !$('panel').classList.contains('hidden'), y0 = same ? $('pBody').scrollTop : 0;
  $('pTitle').textContent = title; $('pTitle').dataset.k = title; $('pTitle').className = 'ribbon ' + (color || ''); $('pTitle').parentNode.className = 'panel pop' + (color ? ' t-' + color : '');   // data-k keeps the untranslated title for features
  const body = $('pBody'); body.innerHTML = ''; build(body); dotsIn(body);
  if ($('panel').classList.contains('hidden')) sfx('open', 0);
  $('panel').classList.remove('hidden');
  // a menu opened anew starts at its top (a hidden box ignores scrollTop and gets its old offset back when shown: set once
  // visible); the same menu drawn again (a purchase, a switch) stays where it was. Sections that features add to it come a
  // moment later: the place is taken again then, unless the menu went somewhere on purpose meanwhile
  body.scrollTop = y0; { const y1 = body.scrollTop; if (y1 !== y0) requestAnimationFrame(() => { if (body.scrollTop === y1 && $('pTitle').dataset.k === title) body.scrollTop = y0; }); }
  const imgs = [...body.querySelectorAll('img')].filter(im => im.complete && im.naturalWidth && !im.dataset.px), rs = imgs.map(im => im.getBoundingClientRect());
  imgs.forEach((im, i) => { if (rs[i].width) { im.dataset.r = rs[i].width + ',' + rs[i].height; snapImg(im); } });
  runHooks('panelOpen', title, body);   // features/nav.js: the open menu's place in the bar, the way back, the tilt of the field
}
function closePanel() { if (!$('panel').classList.contains('hidden')) { sfx('close', 0); runHooks('panelClose'); } $('panel').classList.add('hidden'); fieldPick = null; }
// A greyed button answers a tap too: what it does says why (its own handler checks that nothing is given), and the button shakes
// its head. It used to let the tap fall through (pointer-events:none), so half a page looked broken
let offTap = null;
const nope = b => { sfx('no'); b.classList.remove('m-shake'); void b.offsetWidth; b.classList.add('m-shake'); };
$('pBody').addEventListener('click', e => { offTap = e.target.closest('.btn.off,.btn.cant,.btn.fa-poor'); }, true);
$('pBody').addEventListener('click', () => { const b = offTap; offTap = null; if (b && b.isConnected) nope(b); });
const noGems = c => { const S = window.SS && window.SS.shop; if (S) S.need(c - save.gems); else { sfx('no'); toast('Yeterli elmas yok'); } };   // how many are missing, and the way to them (features/shop.js)
// a question inside the game's own frame (confirm() opens a grey system box with the page's address on it).
// ask({ title, text, ok, no, color, icon, link }) -> Promise<boolean>; a tap outside or Android's back button means no.
// link: the attributes of a link (SS.site.link), then the yes button is that link and opens the page itself
function ask(o) {
  return new Promise(res => {
    const ov = el(`<div class="mz-ov dlg-ov"><div class="panel mz-box dlg" role="dialog" aria-modal="true">${o.icon ? `<div class="dlg-ico"><img src="assets/ui/${o.icon}.png" alt=""></div>` : ''}<h4>${o.title}</h4>${o.text ? `<p>${o.text}</p>` : ''}
      <div class="btnrow"><button class="btn grey">${o.no || 'Vazgeç'}</button><${o.link ? 'a' : 'button'} class="btn ${o.color || 'green'}"${o.link || ''}>${o.ok || 'Evet'}</${o.link ? 'a' : 'button'}></div></div></div>`);
    let over = false; const done = v => { if (over) return; over = true; ov.remove(); sfx(v ? 'accept' : 'close', 0); res(v); };
    const [n, y] = ov.querySelectorAll('.btnrow .btn'); n.onclick = () => done(false); y.onclick = () => (o.link ? setTimeout(done, 0, true) : done(true));   // the browser follows the link first
    ov.onclick = e => { if (e.target === ov) done(false); };
    ov.shut = () => done(false);
    document.body.appendChild(ov); sfx('open', 0);
  });
}
$('pClose').onclick = () => closePanel();
$('panel').addEventListener('pointerdown', e => { if (e.target.id === 'panel') closePanel(); });
// new weapon: a short celebration so the upgrade is felt, not just read
function evolveMoment(g) {
  banner(`<img class="bimg" src="assets/ui/wi_${g.spr}.png" alt="">EVRİM!`, `${g.evo.name} · ${g.evo.desc}`, 'win');
  sfx('skill', 0); setTimeout(() => sfx('win', 0), 300);
  R.flash = 0.45; R.stop = 0.2; R.shake = 6; R.cheerT = 2; R.specT = 1.2;
  for (const h of R.heroes) { vfx('ring', g.glow || 'gold', h.x, h.y - 8 * P, 1.5, 0.6); vfx('burst', g.glow || 'gold', h.x, h.y - 10 * P, 1, 0.45); fx('fx_aura', h.x, h.y, 1, 0.6, 1); }
}
// Uyanış: the evolved weapon wakes up and throws one more blade - the biggest weapon moment in the game
function awakenMoment(g) {
  banner(`<img class="bimg" src="assets/ui/wi_${g.spr}.png" alt="">UYANIŞ!`, `${g.evo.name} · +1 atış`, 'win');
  sfx('skill', 0); setTimeout(() => sfx('win', 0), 300); setTimeout(() => sfx('bonus', 0), 700);
  R.flash = 0.55; R.stop = 0.25; R.shake = 8; R.cheerT = 2.4; R.specT = 1.4;
  for (const h of R.heroes) { vfx('ring', 'gold', h.x, h.y - 8 * P, 1.8, 0.7); R.parts.push(mkPart({ k: 'anim', a: 'sxc_gold', x: h.x, y: h.y - 10 * P, s: 1, life: 0.3, max: 0.3, ay: 0.5 })); fx('fx_aura', h.x, h.y, 1, 0.7, 1); }
}
// Silahlar page, over the live throw: how many blades a throw has now (5 pips: the weapon's own, extras in gold) and the
// three long roads to more, each lit once it is walked; a tap on one says where it comes from
function shotBlock(i) {
  const g = GUNS[i], awk = awakened(i), clone = !!(window.SS && SS.tree && SS.tree.lv('clone')), card = modAdd('shots') - (clone ? 1 : 0) > 0;
  const n = Math.min(SHOT_CAP, g.shots + (awk ? 1 : 0) + modAdd('shots'));
  const pips = [...Array(SHOT_CAP)].map((_, k) => `<i class="${k < g.shots ? 'on' : k < n ? 'on x' : ''}"></i>`).join('');
  const src = [['awk', 'ic_awake', 'Uyanış', awk, `Evrim'den sonra silahı uyandır: ${fmt(awakeCost(i))} elmas`], ['clone', 'ic_clone', 'Gölge Klonu', clone, 'Ruh Ağacı: üç dalın son düğümü dolunca açılır'], ['card', 'ic_twin', 'Çifte Bıçak', card, 'Efsanevi kart: boss sonrası kartlarda nadiren çıkar']];
  const b = el(`<div class="wshot"><b>Atış</b><span class="ws-pips">${pips}</span><em>${n} / ${SHOT_CAP}</em><span class="ws-src">${src.map(([k, ic, t, ok]) => `<button class="${ok ? 'ok' : ''}" data-k="${k}" aria-label="${t}"><img src="assets/ui/${ic}.png" alt=""></button>`).join('')}</span></div>`);
  b.querySelectorAll('.ws-src button').forEach((bt, k) => bt.onclick = () => { sfx('tick', 0); toast(src[k][3] ? `${src[k][2]} · +1 atış (%60 hasar)` : src[k][4]); });
  return b;
}
function unlockMoment(g) {
  banner(`<img class="bimg" src="assets/ui/wi_${g.spr}.png" alt="">YENİ SİLAH`, g.name + ' · ' + g.tags.join(' · '), 'win');
  sfx('bonus', 0); setTimeout(() => sfx('skill', 0), 250);
  R.flash = 0.3; R.stop = 0.1;
  for (const h of R.heroes) { fx('fx_circlew', h.x, h.y - 8 * P, 1, 0.4); fx('fx_aura', h.x, h.y, 1, 0.5, 1); h.atk = 0.4; h.dir = 'd'; }
}
// live weapon preview in the Silahlar panel: in the practice hall a ninja throws the selected weapon at one of the region's monsters
let prevRun = 0, dojoIm = null;
const dojoPic = () => dojoIm || (dojoIm = Object.assign(new Image(), { src: 'assets/ui/kit/dojo.png' }));
const gunView = (host, i) => { const n = gunStage(i); host.replaceChildren(n); startPreview(n.querySelector('canvas'), i); return n; };   // the chosen weapon on another page (features/shop.js)
function startPreview(canvas, gi) {
  // the range has a size of its own: the dojo's 58 art pixels, each a whole number of screen pixels and about two layout px
  // (px). The field's own pixel (P) grows with the window: measured with it, the floor was cut off on a PC and on wide phones.
  // A coarse screen shows a little less of the wall above, never less of the floor
  const run = ++prevRun, g = GUNS[gi], D = (window.devicePixelRatio || 1) * ((window.SS && SS.uz) || 1), px = 2 * Math.max(1, Math.round(D)) / D, WS = P / 2;   // WS: speeds were set for P = 2
  const room = canvas.parentElement.clientWidth - 8 * (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 2);   // between the two uprights of its cabinet
  const aw = Math.max(110, Math.floor((room > 0 ? room : (parseFloat(document.documentElement.style.getPropertyValue('--uiw')) || W) - 32) / px)), ah = Math.min(58, Math.floor(142 / px)), CW = aw * P, CH = ah * P, GY = (ah - 6) * P, TX = CW - 25 * P;   // TX: the training dummy
  canvas.width = aw * 2; canvas.height = ah * 2; canvas.style.width = aw * px + 'px'; canvas.style.height = ah * px + 'px';
  const pc = canvas.getContext('2d'); pc.imageSmoothingEnabled = false;
  const mon = biome().pool[0], hero = { x: 23 * P, y: GY, dir: 'r', atk: 0, wind: 0, recoil: 0, ang: 0, id: heroId(0), i: 0 }, PS = pstyle(g);
  let shots = [], parts = [], t = 0, next = 0.4, flash = 0, lastT = performance.now();
  const step = now => {
    if (run !== prevRun || !canvas.isConnected) return;
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; t += dt;
    next -= dt; if (hero.atk > 0) hero.atk -= dt; if (hero.recoil > 0) hero.recoil -= dt; if (flash > 0) flash -= dt;
    if (next <= 0) { hero.atk = 0.2; hero.wind = 0.07; next = 1.1; }
    if (hero.wind > 0) { hero.wind -= dt; if (hero.wind <= 0) { hero.recoil = 0.09; for (let k = 0; k < g.shots; k++) shots.push({ x: hero.x + 7 * P, y: hero.y - 8 * P, a: (g.shots > 1 ? (k - (g.shots - 1) / 2) * 0.12 : 0) + (g.curve ? -0.5 : 0), age: 0, trail: newTrail() });
      parts.push({ a: nm(pj(pj('sxr_', PS.pal || 'steel'), '_'), 0), x: hero.x + 10 * P, y: hero.y - 8 * P, life: 0.1, max: 0.1, s: 1 }); } }
    for (const q of shots) {
      q.age += dt;
      q.a = turn(q.a, Math.atan2(GY - 8 * P - q.y, TX - q.x), dt * (g.curve ? 6 : 12));
      const v = g.sp * 0.5 * WS * dt; q.x += Math.cos(q.a) * v; q.y += Math.sin(q.a) * v; q.od = (q.od || 0) + v;
      trailPush(q.trail, q.x, q.y, PS.len * 0.7 * U);
      if (g.wobble) q.y += Math.cos(q.age * 16) * 40 * WS * dt;
      if (q.x > TX - 3 * P) { q.dead = true; flash = 0.08;
        parts.push({ a: nm(pj(pj('sxh_', PS.pal || 'steel'), '_'), D8(q.a)), x: q.x, y: q.y, life: 0.16, max: 0.16, s: 1 }); if (g.boom) parts.push({ a: pj('sxc_', PS.pal || 'steel'), x: q.x, y: q.y, life: 0.24, max: 0.24, s: 1 });
        for (let i = 0; i < PS.sparks; i++) { const a = q.a + Math.PI + rand(-1.1, 1.1), sp = rand(120, 240) * U; parts.push({ k: 'streak', x: q.x, y: q.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.12, 0.22), max: 0.22 }); } }
    }
    prune(shots, K_BUL);
    for (const p of parts) { p.life -= dt; if (p.k === 'streak') { p.x += p.vx * dt; p.y += p.vy * dt; const k = Math.pow(0.02, dt); p.vx *= k; p.vy *= k; } } parts = parts.filter(p => p.life > 0);
    // draw with the shared sprite code on the preview canvas
    const keep = ctx; ctx = pc;
    try {
      ctx.setTransform(1 / L, 0, 0, 1 / L, 0, 0); ctx.imageSmoothingEnabled = false;
      const DJ = dojoPic(); if (DJ.naturalWidth) ctx.drawImage(DJ, 0, 0, DJ.naturalWidth, DJ.naturalHeight, Math.round((aw - DJ.naturalWidth) / 2) * P, (ah - DJ.naturalHeight) * P, DJ.naturalWidth * P, DJ.naturalHeight * P); else { ctx.fillStyle = '#3a2a34'; ctx.fillRect(0, 0, CW, CH); }
      ctx.globalAlpha = 0.8; spr('shadow', hero.x, hero.y + P); spr('shadow', TX, GY + P); ctx.globalAlpha = 1;
      spr(`m_${mon}_l${Math.floor(t * 4) % 4}`, TX, GY);
      if (flash > 0) spr(`m_${mon}_l0`, TX, GY, 1, 0.5, 1, false, 0, '#ffffff');
      const hx = hero.x - (hero.recoil > 0 ? P : 0), fr = hero.atk > 0 ? 'a' : '0';
      spr(`h_${hero.id}_r${fr}`, hx, hero.y);
      if (g.held) spr(g.held, hx + 7 * P, hero.y - 8 * P, 1, 0.5, 0.5, false, -Math.PI / 2);
      else if (hero.wind > 0) spr(`p_${g.spr}_0`, hx + 7 * P, hero.y - 8 * P, 0.5, 0.5, 0.5, false, g.spin ? 0 : -(g.ori || 0));
      ctx.globalAlpha = 0.28; for (const q of shots) shotShadow(q, PS.w >= 3); ctx.globalAlpha = 1;
      for (const q of shots) drawTrail(q, PS, PS.ramp, 2, 1, g.spr);
      tbFlush();
      for (const q of shots) drawShot(q, g, PS, PS.ramp, true, false, null);
      for (const p of parts) {
        const a = p.life / p.max;
        if (p.k === 'streak') { const v = Math.hypot(p.vx, p.vy) || 1; for (let k = 0; k < 3; k++) { ctx.globalAlpha = a > 0.5 ? 1 : 0.6; prect(snap(p.x - p.vx / v * k * P) - P / 2, snap(p.y - p.vy / v * k * P) - P / 2, P, P, PS.ramp[Math.min(PS.ramp.length - 1, k + 1)]); } ctx.globalAlpha = 1; continue; }
        const nn = AN[p.a] || 1, f = Math.min(nn - 1, Math.floor((1 - p.life / p.max) * nn)); spr(`${p.a}_${f}`, p.x, p.y, p.s, 0.5, 0.5);
      }
    } finally { ctx = keep; }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const GUN_LIGHT = { common: 'slate', rare: 'blue', epic: 'violet', legend: 'gold', mythic: 'red', excl: 'amber' };
const IAPx = () => { const I = window.SS && window.SS.IAP; return I && I.enabled ? I : null; };
// what stands on the board under a weapon: worn, its stars, its price, or a lock
function gunTag(i, own, next) {
  const g = GUNS[i];
  if (i === save.gun) return '<em class="cab-on"><img src="assets/ui/kit/i_check.png" alt=""></em>';
  if (own) return `<span class="cab-pips">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= star(i) ? 'on' : ''}"></i>`).join('')}</span>`;
  if (next) return `<img src="assets/ui/kit/gem_s.png" alt="">${fmt(g.cost)}`;
  if (g.excl) return IAPx() && IAPx().product(g.excl) ? IAPx().price(g.excl) : 'Mağaza';
  return '<img src="assets/ui/kit/lock_i.png" alt="">';
}
// the chosen weapon: what it is, what it does, and the one thing to do with it; under it the live throw with its blades
function gunStage(i) {
  const g = GUNS[i], own = gunOwned(i), next = !g.excl && i === save.wbest + 1, cur = i === save.gun, st = star(i), evo = evolved(i), awk = awakened(i), stone = save.inv && save.inv.star > 0;
  const nsh = Math.min(SHOT_CAP, g.shots + (awk ? 1 : 0) + modAdd('shots'));
  const say = !own ? (g.excl ? `Her zaman en iyi silahının x${g.rel} hasarı<br>` : '') + g.tags.join(' · ') : awk ? `<b class="evo">${g.evo.desc}</b>` : evo ? `<b class="evo">${g.evo.desc}</b> · Uyanış: +1 atış` : st === 4 ? `★5: Evrim → ${g.evo.name}` : `${g.tags.join(' · ')}<br>★${st + 1}: +%30 hasar`;
  let btn = '';
  if (cur && st < 5) btn = stone ? `<button class="btn purple up"><img src="assets/ui/ic_starstone.png" alt="">Taş (${save.inv.star})</button>` : `<button class="btn yellow up">★${st + 1}<img src="assets/ui/kit/gem_s.png" alt="">${starCost(i, st)}</button>`;
  else if (cur && !awk) btn = `<button class="btn yellow awk">Uyandır<img src="assets/ui/kit/gem_s.png" alt="">${fmt(awakeCost(i))}</button>`;
  else if (cur) btn = '<span class="cab-worn"><img src="assets/ui/kit/i_check.png" alt="">Uyanmış</span>';
  else if (own) btn = '<button class="btn green eq">TAK</button>';
  else if (next) btn = `<button class="btn yellow buy ${save.gems < g.cost ? 'cant' : ''}"><img src="assets/ui/kit/gem_s.png" alt="">${g.cost}</button>`;
  else if (g.excl) btn = IAPx() && IAPx().product(g.excl) ? `<button class="btn purple iap">${IAPx().price(g.excl)}</button>` : '<button class="btn grey off">MAĞAZA</button>';
  else btn = `<p class="far">Önce ${GUNS[save.wbest + 1].name} alınmalı</p>`;
  const e = el(`<div class="gun-stage"><div class="cab-stage l-${GUN_LIGHT[g.rar]}${own ? ' own' : ''}"><div class="cab-big"><img src="assets/ui/wb_${g.spr}.png" alt=""></div><div class="cab-info"><b>${evo ? g.evo.name : g.name}</b><div class="gun-line"><em class="rar r-${g.rar}">${RAR_TXT[g.rar] || ''}</em>${own ? `<span class="stars">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= st ? 'on' : ''}"></i>`).join('')}</span>` : ''}</div>
    <div class="cab-gives"><span><img src="assets/ui/ic_power.png" alt="">x${fmt(g.mult)} hasar${nsh > 1 ? ` · ${nsh} atış` : ''}</span></div><p>${say}</p>${btn}</div></div><div class="wprev"><canvas></canvas></div></div>`);
  if (evo && own) e.querySelector('.stars').classList.add('evo');
  e.querySelector('.wprev').appendChild(shotBlock(i));
  const b = e.querySelector('.cab-info .btn'); if (!b) return e;
  const has = c => b.classList.contains(c);
  if (has('up')) b.onclick = () => {
    const c = starCost(i, st);
    if (stone) save.inv.star--; else { if (save.gems < c) { noGems(c); return; } save.gems -= c; }
    save.wstar[i] = st + 1; persist(); uiKey = ''; runHooks('star');
    if (st + 1 >= 5) { closePanel(); evolveMoment(g); } else { sfx('buy', 0, undefined, PENTA[st + 2]); vfx('burst', g.glow || 'gold', W / 2, H / 2, 1, 0.3); PANELS.guns(i); }
  };
  if (has('awk')) b.onclick = async () => {
    const c = awakeCost(i);
    if (save.gems < c) { noGems(c); return; }
    if (!(await ask({ title: 'Silahı uyandır', text: `Her atışa +1 bıçak eklenir. Bedeli ${fmt(c)} elmas.`, ok: 'Uyandır', color: 'yellow', icon: 'wi_' + g.spr }))) return;
    if (save.gems < c || awakened(i)) return;
    save.gems -= c; save.wawake[i] = true; persist(); uiKey = ''; runHooks('star'); closePanel(); awakenMoment(g);
  };
  if (has('eq')) b.onclick = () => { save.gun = i; persist(); uiKey = ''; sfx('accept', 0); PANELS.guns(i); };
  if (has('buy')) b.onclick = () => {
    if (save.gems < g.cost) { noGems(g.cost); return; }
    save.gems -= g.cost; save.wbest = i; if (!GUNS[save.gun].excl) save.gun = i; persist(); uiKey = ''; closePanel(); unlockMoment(g);   // a store weapon stays equipped (it grows with the line)
  };
  if (has('iap')) b.onclick = async () => { if (await IAPx().buy(g.excl)) { if (gunOwned(i)) { save.gun = i; persist(); uiKey = ''; closePanel(); unlockMoment(g); } } };
  return e;
}
// Takım: the chosen ninja, its skill now and at the next level, its scrolls, and the buttons that belong to it
function teamStage(i, act, o) {
  const h = TEAM[i], own = i < Math.max(1, save.team), lv = hlv(i), max = lv >= HERO_MAX, have = save.scrolls[i] || 0, need = scrollNeed(lv), cost = heroCost(lv), on = own && fieldIdx().includes(i), ready = own && !max && have >= need, bonus = l => Math.round(0.08 * (l - 1) * 100);
  const skill = own && !(i === 0 && lv <= 1) ? PERK_TXT[i](lv) : h.perk;
  const e = el(`<div class="cab-stage l-${own ? on ? 'green' : 'slate' : o.hire(i) ? 'blue' : 'dim'} ${own || o.hire(i) ? '' : 'far'}"><div class="cab-big"></div><div class="cab-info"><b>${h.name}</b>${own ? `<div class="gun-line"><em class="rar">${max ? 'MAKS' : 'Seviye ' + lv}</em><span class="tm-seat ${on ? 'on' : ''}">${on ? 'Sahada' : 'Yedekte'}</span></div>` : ''}
    <p>${skill}</p>${own && !max ? `<div class="cab-now"><span>+%${bonus(lv)} hasar</span><i></i><span class="next">+%${bonus(lv + 1)}</span></div><div class="hl-bar ${have >= need ? 'full' : ''}"><i style="width:${Math.min(100, have / need * 100)}%"></i><span><img src="assets/ui/kit/scroll_s.png" alt="">${have} / ${need}</span></div>` : own ? `<div class="cab-now"><span>+%${bonus(lv)} hasar</span></div>` : ''}
    <div class="cab-btns">${own ? (max ? '' : `<button class="btn ${ready ? 'green' : 'grey off'} up"><img src="assets/ui/kit/coin_s.png" alt="">${fmt(cost)}</button>`) + (on || i === 0 ? '' : `<button class="btn blue fld">${fieldPick === i ? 'Vazgeç' : 'Sahaya al'}</button>`) : o.hire(i) ? `<button class="btn yellow hire ${save.money < teamCost(i) ? 'cant' : ''}"><img src="assets/ui/kit/coin_s.png" alt="">${fmt(teamCost(i))}</button>` : `<p class="far">${!teamOpen(i) ? `${h.st}. bölümde katılır` : `Önce ${TEAM[save.team].name} katılmalı`}</p>`}</div></div></div>`);
  const cv = window.SS.sprites && SS.sprites.alive(heroId(i), 'dress', 5, act); if (cv) e.querySelector('.cab-big').appendChild(cv);
  if (fieldPick === i) e.querySelector('.cab-info p').textContent = 'Kimin yerine? Raftan sahadaki bir ninjaya dokun.';
  const up = e.querySelector('.btn.up'), seat = e.querySelector('.fld'), hire = e.querySelector('.hire');
  if (hire) hire.onclick = () => {
    const c = teamCost(i); if (save.money < c) { sfx('no'); toast('Yeterli altın yok'); return; }
    // the new ninja walks onto the field; with the field full the earliest-unlocked pick goes to the bench
    const f = fieldIdx().slice(1);
    if (f.length >= FIELD - 1) { const out = Math.min(...f); f.splice(f.indexOf(out), 1); toast(`${h.name} sahada · ${TEAM[out].name} yedekte`); }
    f.push(i); save.field = f; save.money -= c; save.team++; teamCheer = { i, t: performance.now() }; teamLook = i;
    setupHeroes(); sfx('bonus', 0); persist(); uiKey = ''; PANELS.team();
  };
  if (seat) seat.onclick = () => { fieldPick = fieldPick === i ? null : i; sfx('tick', 0); o.redraw(); };
  if (up && ready) up.onclick = () => {
    if (save.money < cost) { sfx('no'); toast('Yeterli altın yok'); return; }
    save.money -= cost; save.scrolls[i] = have - need; save.hlv[i] = lv + 1; teamCheer = { i, t: performance.now() }; persist(); uiKey = '';
    sfx('buy', 0, undefined, PENTA[Math.min(lv, 10)]); sfx('skill', 0);
    const hh = R.heroes.find(x => x.i === i); if (hh) { vfx('ring', 'gold', hh.x, hh.y - 8 * P, 1, 0.45); vfx('burst', 'gold', hh.x, hh.y - 10 * P, 1, 0.4); fx('fx_aura', hh.x, hh.y, 1, 0.5, 1); }
    if (i === 0 && R.sq) R.sq.maxHp = sqMaxHp();
    PANELS.team(i);
  };
  return e;
}
const PANELS = {
  // the rack (features/cabinet.js): the chosen weapon large in the light of its rarity, thrown at a dummy below, and every
  // weapon there is on the shelves
  guns: (sel) => openPanel('Silahlar', 'blue', body => {
    let show = sel === undefined ? save.gun : sel, stage = null; const root = el('<div class="gun-page"></div>'), CB = window.SS.cabinet; body.appendChild(root);
    const draw = () => { const n = gunStage(show); if (stage) stage.replaceWith(n); else root.appendChild(n); stage = n; startPreview(n.querySelector('canvas'), show); };
    draw();
    const pick = i => { i = +i; if (i === show) return; show = i; sfx('tick', 0); draw(); CB.mark(root, i); if (stage.offsetTop < $('pBody').scrollTop) $('pBody').scrollTo({ top: Math.max(0, stage.offsetTop - 6), behavior: 'smooth' }); };
    const head = { neo: 'NEO NİNJA', leg: 'EFSANE SERİSİ', excl: 'MAĞAZAYA ÖZEL' };
    for (const k of ['', 'neo', 'leg', 'excl']) {
      const L = GUNS.map((g, i) => [g, i]).filter(([g]) => (g.neo ? 'neo' : g.leg ? 'leg' : g.excl ? 'excl' : '') === k);
      CB.rows(root, L.map(([g, i]) => { const own = gunOwned(i), next = !g.excl && i === save.wbest + 1; return { id: i, name: g.name, img: 'wb_' + g.spr, light: own || next || g.excl ? GUN_LIGHT[g.rar] : 'dim', cls: `r-${g.rar}${own ? ' own' : next || g.excl ? '' : ' far'}`, tag: gunTag(i, own, next), mark: awakened(i) ? '<img src="assets/ui/ic_awake.png" alt="">' : evolved(i) ? '<img src="assets/ui/kit/star_evo.png" alt="">' : '' }; }), pick, k === '' ? 4 : k === 'excl' ? 3 : 5, { title: head[k], cls: k + '-sec', note: `${L.filter(([, i]) => gunOwned(i)).length} / ${L.length}` });
    }
    CB.mark(root, show);
  }),
  // the squad: the chosen ninja large with its skill, its scrolls and its place, everyone on the shelves (green light = on
  // the field; those three are fighting in sight above the sheet)
  team: (sel) => openPanel('Takım', 'green', body => {
    const CB = window.SS.cabinet, own = Math.max(1, save.team), root = el('<div class="team-page"></div>'), cheer = performance.now() - teamCheer.t < 800 ? teamCheer.i : -1; body.appendChild(root);
    if (fieldPick !== null && !(fieldPick < own)) fieldPick = null;
    const canUp = i => i < own && hlv(i) < HERO_MAX && (save.scrolls[i] || 0) >= scrollNeed(hlv(i)) && save.money >= heroCost(hlv(i)), hire = i => i === save.team && teamOpen(i);
    if (sel === undefined) sel = teamCheer.i >= 0 && cheer >= 0 ? cheer : teamLook !== null ? teamLook : TEAM.findIndex((_, i) => canUp(i) || (hire(i) && save.money >= teamCost(i)));
    if (!(sel >= 0 && sel < TEAM.length)) sel = 0; teamLook = sel;
    const slot = el('<div class="team-shelf"></div>'); root.appendChild(slot);
    const shelf = () => {
      slot.innerHTML = ''; const fld = fieldIdx();
      CB.rows(slot, TEAM.map((h, i) => { const o = i < own, on = fld.includes(i), out = o && on && i > 0 && fieldPick !== null; return { id: i, name: h.name, light: out ? 'red' : o ? on ? 'green' : 'slate' : hire(i) ? 'blue' : 'dim', cls: (o ? 'own' : hire(i) ? '' : 'far') + (out ? ' out' : ''),
        tag: out ? '<em class="cab-on bad"><img src="assets/ui/kit/i_x.png" alt=""></em>' : o ? (hlv(i) >= HERO_MAX ? 'MAKS' : 'Sv.' + hlv(i)) : hire(i) ? `<img src="assets/ui/kit/coin_s.png" alt="">${fmt(teamCost(i))}` : `${h.st}. bölüm`, mark: canUp(i) ? '<i class="cab-up"></i>' : '', put: box => { const c = SS.sprites && SS.sprites.alive(heroId(i), 'wall', 3, cheer === i ? 'cheer' : null); if (c) box.appendChild(c); } }; }), pick);
      CB.mark(slot, sel);
    };
    let stage = null; const show = act => { const n = teamStage(sel, act, { hire, canUp, redraw: () => { shelf(); show(); } }); if (stage) stage.replaceWith(n); else root.insertBefore(n, slot); stage = n; };
    const pick = i => {
      i = +i; const f = fieldIdx();
      if (fieldPick !== null && i > 0 && f.includes(i)) {   // this one makes room for the one that was called
        const g = f.slice(1); g[g.indexOf(i)] = fieldPick; save.field = g; toast(`${TEAM[fieldPick].name} sahada · ${TEAM[i].name} yedekte`); teamCheer = { i: fieldPick, t: performance.now() }; teamLook = fieldPick; fieldPick = null;
        setupHeroes(); sfx('accept', 0); persist(); uiKey = ''; PANELS.team(); return;
      }
      if (fieldPick !== null) { fieldPick = null; sel = teamLook = i; sfx('tick', 0); shelf(); show('spin'); return; }
      if (i === sel) return; sel = teamLook = i; sfx('tick', 0); CB.mark(slot, i); show('spin');
    };
    shelf(); show(cheer === sel ? 'cheer' : null);
    root.appendChild(el('<p class="big-note">Sahada üç ninja savaşır: Kaptan ve seçtiğin iki kişi. Yedekler de hasara katkı verir ama yetenekleri yalnızca sahada çalışır. Seviyeler Doğuşta sıfırlanmaz.</p>'));
  }),
  rebirth: (tab) => openPanel('Yeniden Doğuş', 'purple', body => {
    const T = window.SS && window.SS.tree;
    if (T) {
      tab = tab || 'r';
      const tb = el(`<div class="dex-tabs"><button class="btn ${tab === 'r' ? 'purple' : 'grey'}" data-t="r">Doğuş</button><button class="btn ${tab === 't' ? 'purple' : 'grey'}" data-t="t">Ruh Ağacı${T.points() ? ` (${T.points()})` : ''}</button></div>`);
      tb.querySelectorAll('button').forEach(x => x.onclick = () => { sfx('tick', 0); PANELS.rebirth(x.dataset.t); });
      body.appendChild(tb);
      if (tab === 't') { T.build(body); return; }
    }
    const gain = rebirthGain(), souls = T ? T.soulGain() : 0, open = gain > 0;
    // the squad in soul light over the one number that matters: the bonus now and after this rebirth
    const hero = el(`<div class="rb-hero"><div class="rb-mult${open ? '' : ' solo'}"><div class="rb-v"><small>Şimdi</small><b>x${fmt(1 + save.rp * 0.3)}</b></div>${open ? `<i class="rb-arrow" aria-hidden="true"></i><div class="rb-v next"><small>Doğunca</small><b>x${fmt(1 + (save.rp + gain) * 0.3)}</b></div>` : ''}</div><p class="rb-cap">Kalıcı hasar ve altın bonusu</p></div>`);
    { const st = squadStage(); if (st) {   // soul motes drift up behind the squad (features/rebirth.css)
      st.classList.add('rb-stage');
      for (let i = 0; i < 7; i++) st.appendChild(el(`<i class="rb-mote" style="--l:${8 + i * 13 + (i % 2) * 4}%;--d:${-(i * 0.47).toFixed(2)}s;--s:${(2.4 + (i % 3) * 0.5).toFixed(1)}s"></i>`));
      hero.insertBefore(st, hero.firstChild); } }
    body.appendChild(hero);
    const get = (ic, v, t) => `<div class="rb-get"><span class="rb-i"><img src="assets/ui/${ic}.png" alt=""></span><b>+${v}</b><small>${t}</small></div>`;
    if (open) body.appendChild(el(`<div class="rb-gets">${get('ic_rebirth', fmt(gain), 'Doğuş puanı')}${rebirthGems(gain) ? get('gem', rebirthGems(gain), 'Elmas') : ''}${souls ? get('ic_soul', souls, 'Ruh') : ''}</div>`));
    else body.appendChild(el(`<div class="rb-lock"><div class="fa-bar"><i style="width:${Math.min(100, save.stage / REBIRTH_MIN * 100).toFixed(1)}%"></i><span>Bölüm ${save.stage} / ${REBIRTH_MIN}</span></div></div>`));
    const slot = el('<div class="rb-do"></div>'); body.appendChild(slot);   // the button's place: right under what it gives
    const li = (ic, t) => `<span><img src="assets/ui/${ic}.png" alt="">${t}</span>`;
    body.appendChild(el(`<div class="rb-cols"><div class="rb-col keep"><b>Kalır</b>${li('gem', 'Elmas')}${li('ic_weapon', 'Silahlar')}${li('ic_team', 'Takım ve ninja seviyeleri')}${li('ic_soul', 'Ruh Ağacı')}</div>
      <div class="rb-col lose"><b>Sıfırlanır</b>${li('ic_goal', 'Bölüm')}${li('ic_power', 'Güç, Hız, Altın seviyeleri')}${li('coin', 'Altın')}${li('ic_cards', 'Bu turun kartları')}</div></div>`));
    const pk = window.SS && window.SS.perks ? window.SS.perks.list() : [];
    if (pk.length) body.appendChild(el(`<div class="pk-have"><b>Bu turun kartları (Doğuşta sıfırlanır)</b><div>${pk.map(p => `<span class="${p.r}" title="${p.name}"><img src="assets/ui/${p.icon}.png" alt="">${p.n > 1 ? `<i>${p.n}</i>` : ''}</span>`).join('')}</div></div>`));
    const why = open ? rebirthGemsWhy() : '';
    if (why) slot.appendChild(el(`<p class="big-note rb-why"><img src="assets/ui/kit/gem_s.png" alt="">${why === 'day' ? 'Bugünkü 3 Doğuş elmasını aldın. Puan ve ruh yine gelir, elmas yarın.' : `Elmas ödülü ${rebirthGemStage()}. bölümden başlar (rekorunun %60'ı).`}</p>`));
    body.appendChild(el(`<p class="big-note rb-tip">${open ? 'Puan her bölümde %18 artar: ne kadar ileri gidersen o kadar değerli.' : `${REBIRTH_MIN}. bölüme ulaşınca açılır. Puan her bölümde %18 artar: ne kadar ileri gidersen o kadar değerli.`}</p>`));
    const btn = el(`<button class="btn purple wide ${open ? '' : 'off'}">YENİDEN DOĞ</button>`);
    btn.onclick = () => {
      if (R.reborn) return; if (!open) { sfx('no'); toast(`Doğuş ${REBIRTH_MIN}. bölümde açılır`); return; }
      if (rebirthGain() !== gain) { PANELS.rebirth(); toast('Değerler güncellendi'); return; }   // a boss was won behind the panel
      if (R.mode || !bossAside()) { sfx('no'); toast('Önce bu dövüşü bitir'); return; }   // an Arena run, a floor of the tower and the weekly boss end through their own path
      closePanel();
      const C = window.SS && window.SS.rebirthFx;   // the ceremony (features/rebirth.js) runs rebirthNow under its light
      if (C) C(gain, souls); else rebirthBanner(rebirthNow(gain), souls);
    };
    slot.appendChild(btn);
  }),
};
// the rebirth itself: points, gems and souls in, the run back to stage 1 (returns the gems given). hold: the
// ceremony starts the march itself once the squad has landed
function rebirthNow(gain, hold) {
  const rg = rebirthGems(gain); if (rg) { save.gems += rg; caps.take('rebirth'); } runHooks('rebirth', gain);
  save.rp += gain; save.rebirths++; save.stage = 1; save.sub = 1; save.kills = 0; save.bossReady = false; save.money = 0; save.lv = { power: 0, speed: 0, money: 0 };
  save.dda.k = Math.max(1, save.dda.k); R.lastLeft = 0;   // a rebirth is a stronger start: the adaptive factor does not stay at a wall's low
  R.en.length = 0; R.eb.length = 0; R.bul.length = 0; R.boss = null; bossUi(false); setupHeroes(); if (R.sq) R.sq.hp = R.sq.maxHp = sqMaxHp();
  persist(); R.bioEdge = -1e9; R.oldBio = null; chunks.clear();
  if (hold) R.phase = 'wait'; else startAdvance(150 * U, 110 * U);
  musicUpdate(); uiKey = '';
  return rg;
}
function rebirthBanner(rg, souls) { banner('YENİDEN DOĞDUN!', `Bonus x${fmt(1 + save.rp * 0.3)}${rg ? ` · +${rg} elmas` : ''}${souls ? ` · +${souls} ruh` : ''}`, 'soul'); sfx('win', 0); }
document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => { audioInit(); sfx('click'); PANELS[b.dataset.open](); }));
// AFK earnings: while the game is closed or in the background, the squad keeps earning at half its measured gold
// rate, up to the cap (8 h + Ruh Ağacı "Derin Uyku"). Shown on start and when the app comes back after 2+ min.
function offlineReward(owed) {
  if (!save.t || R.offOpen) return;
  // measured from the latest time the game has ever seen, so moving the device clock forward and back pays nothing extra
  const away = owed || (now() - (lastSeen || Math.max(save.t, save.tMax || 0))) / 1000; lastSeen = 0;
  if (away < 60 || !save.rate) return;
  const capH = 8 + modAdd('offH'), capS = capH * 3600, used = Math.min(away, capS);
  const gain = used * save.rate * TUNE.offEff;
  if (gain < 1) return;
  const ht = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h} sa ${m} dk` : `${m} dk`; };
  const SSx = window.SS, mine = SSx && SSx.mine && save.mine ? Math.floor(save.mine.stored || 0) : 0, full = away >= capS;
  R.offOpen = true;
  openPanel('Hoş geldin!', 'green', body => {
    const st = squadStage('all'); if (st) body.appendChild(st);   // the squad that kept fighting greets you
    body.appendChild(el(`<p class="big-note">Sen yokken (${ht(away)}) takımın savaşmaya devam etti:</p>`));
    body.appendChild(el(`<div class="big-num off-gold"><img src="assets/ui/coin.png" alt="">+${fmt(gain)}</div>`));
    body.appendChild(el(`<div class="off-cap ${full ? 'full' : ''}"><div class="fa-bar ${full ? 'full' : ''}"><i style="width:${Math.min(100, used / capS * 100).toFixed(1)}%"></i><span>${ht(used)} / ${capH} sa</span></div>
      ${full ? `<small>Sınır doldu: ${capH} saatten sonrası sayılmadı. Ruh Ağacı'ndaki Derin Uyku sınırı uzatır.</small>` : ''}</div>`));
    if (mine >= 1) body.appendChild(el(`<div class="off-mine"><img src="assets/ui/ic_mine.png" alt=""><span>Madende ${mine} elmas birikti</span></div>`));
    // twice the gold for a rewarded ad, three times a day; where there are no ads (the web page) there is only the plain amount
    const Ads = SSx && SSx.Ads, two = Ads && Ads.offer('offline');
    const row = el(`<div class="off-row">${two ? `<button class="btn yellow wide off-x2"><img src="assets/ui/play.png" alt="">${Ads.noads() ? 'x2 TOPLA' : 'İZLE · x2 TOPLA'}<small class="off-left">${Ads.remaining('offline')}/3</small></button>` : ''}<button class="btn green wide"><img src="assets/ui/kit/coin_s.png" alt="">TOPLA</button></div>`);
    // paid exactly once: the buttons lock on the first tap, and closing the panel any other way (X, backdrop, back
    // button) still pays the plain amount
    let paid = false, busy = false; const x2 = row.querySelector('.off-x2');
    const pay = mul => { if (paid) return; paid = true; R.offOpen = false; addMoney(gain * mul, W / 2, H / 2, mul > 1 ? 24 : 16); sfx('gold', 0); persist(); };
    const lock = on => { for (const b of row.children) b.classList.toggle('off', on); }, open = () => row.isConnected && !$('panel').classList.contains('hidden');
    row.querySelector('.btn.green').onclick = () => { if (paid || busy) return; audioInit(); lock(true); pay(1); closePanel(); };
    if (x2) x2.onclick = async () => {
      if (paid || busy) return; busy = true; audioInit(); lock(true);
      const ok = await Ads.show('offline'); busy = false;
      if (ok) { pay(2); if (open()) closePanel(); } else lock(false);   // no ad, or closed early: the choice stays (it used to pay the plain amount without a word)
    };
    body.appendChild(row); if (st && SSx.hub) requestAnimationFrame(() => {   // both ways to take the gold are in sight on a low screen as well: the picture gives way
      const h = st.offsetHeight, over = SSx.hub.fit(row.lastChild, body, [st], 42); if (over > 24) return st.remove();
      if (st.offsetHeight < h - 8) { const calm = squadStage(); calm.style.height = st.style.height; st.replaceWith(calm); }   // no room to jump in it
    });
    const watch = setInterval(() => { if (busy || open()) return; clearInterval(watch); pay(1); }, 300);
  });
}
// back from the background (phones pause the game when another app is in front): that time counts too. With a menu open, a
// boss or an Arena run on, or the sleep screen up it is owed until the field is calm (it used to be lost)
let hiddenAt = 0, owedS = 0, coming = 0;
function payAway() {
  if (!owedS) return;
  if (document.hidden || panelOpen() || document.querySelector('.pk-ov,.ch-ov,.mz-ov') || R.boss || R.mode || R.psave || R.paused || R.reborn) { setTimeout(payAway, 1000); return; }
  const s = owedS; owedS = 0; offlineReward(s);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = now(); return; }
  const from = hiddenAt; hiddenAt = 0;
  if (!from) return; coming++;
  clock.resume().then(() => { const s = (now() - from) / 1000; if (s > 120) { if (!owedS) setTimeout(payAway, 400); owedS += s; } }).finally(() => { coming--; });
});

// ================================================================ loop
let last = performance.now(), saveT = 0, popOn = false;
// adaptive quality: R.fx 0 = full, 1 = lighter (no swaying trees / cloud shadows / weather, coarser light map),
// 2 = eco. Measured on the real frame time; steps down quickly when a phone struggles, back up slowly.
let fxEma = 16, fxT = 0, fxGood = 0;
function adapt(ms) {
  if (document.hidden || ms > 250) return;
  fxEma = fxEma * 0.95 + ms * 0.05; fxT += ms;
  if (fxT < 2500) return; fxT = 0;
  if (save.gfx === 'high') { R.fx = 0; return; } if (save.gfx === 'low') { R.fx = 2; return; }
  if (fxEma > 21 && R.fx < 2) { R.fx++; fxGood = 0; }
  else if (fxEma < 15 && R.fx > 0) { if ((fxGood += 2.5) > 25) { R.fx--; fxGood = 0; } }
}
// high-refresh screens (120 / 144 Hz): the game updates and draws every other display frame (60 / 72 a second) - the
// same picture for half the work, heat and battery. The display's rate is measured from the first 40 frames; the
// "Yüksek" graphics setting keeps every frame.
let skipN = 1, skipK = 0; const hzT = [];
function frame(now) {
  if (hzT.length < 40) { hzT.push(now); if (hzT.length === 40) { const d = []; for (let i = 1; i < 40; i++) d.push(hzT[i] - hzT[i - 1]); d.sort((a, b) => a - b); skipN = d[19] > 0 && d[19] < 10 ? 2 : 1; } }
  if (skipN > 1 && save.gfx !== 'high' && (++skipK % skipN)) { requestAnimationFrame(frame); return; }
  adapt(now - last);
  let dt = Math.min(1 / 20, (now - last) / 1000); last = now;
  if (R.stop > 0) { R.stop -= dt; dt *= 0.12; }
  if (R.paused) dt = 0;
  else if (R.slowmo) dt *= 0.3;   // a choice on screen (the card pick after a boss): the world slows instead of freezing
  const fp = R.fprof, f0 = fp ? performance.now() : 0;   // R.fprof = { u: 0, r: 0, n: 0 }: update / draw time (tests)
  if (dt > 0) { const n = Math.max(1, Math.round(R.timeScale || 1)); for (let k = 0; k < n; k++) update(dt); }   // timeScale: test panel fast-forward
  const f1 = fp ? performance.now() : 0;
  if (!R.psave) { render(); updateUI(dt); }   // power-save screen (features/powersave.js): the fight goes on, nothing is drawn
  if (fp) { const f2 = performance.now(); fp.u += f1 - f0; fp.r += f2 - f1; fp.n++; fp.mx = Math.max(fp.mx || 0, f2 - f0); fp.sl = (fp.sl || 0) + (f2 - f0 > 10 ? 1 : 0); fp.en = Math.max(fp.en || 0, GRID.n); }
  const pop = R.walletPop > 0; if (pop !== popOn) { popOn = pop; $('money').parentNode.classList.toggle('pop', pop); }
  saveT += Math.min(0.25, (now - (frame.prev || now)) / 1000); frame.prev = now;   // real time, also while paused
  if (saveT > 5) { saveT = 0; persist(); }
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { persist(); for (const k in tracks) tracks[k].pause(); }
  else { last = performance.now(); if (AC && AC.state !== 'running') AC.resume().catch(() => {}); }   // Android suspends the audio graph in the background: without this the game stayed silent until the next tap
  musicUpdate();
});
window.addEventListener('pagehide', persist);
const fontReady = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('700 20px Shinobi'), document.fonts.load('400 20px Shinobi')]).catch(() => {}) : Promise.resolve();
Promise.resolve(fontReady).then(() => { if (window.SSBoot) window.SSBoot.fonts(); }, () => {});
// every feature's script has run by then too: from a fast disk the pictures can be there first, and the welcome-back would
// be worked out without the bonuses the features add (Derin Uyku, companions, costumes) and open without their menus
const allLoaded = new Promise(r => { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(r, 0), { once: true }); else r(); });
Promise.all([atlasReady, clock.ready, allLoaded, world(bioIdx()).done, Promise.race([fontReady, new Promise(r => setTimeout(r, 1500))])]).then(() => {
  resize();
  // behind the closed doors the field is drawn once, so it stands ready; the fight begins as they open (features/boot.js).
  // Drawing on behind them cost a slow phone its first seconds, and the player the beginning of the fight.
  update(1 / 60); render(); updateUI(1 / 60);
  const start = () => { last = performance.now(); requestAnimationFrame(frame); };
  if (window.SSBoot) window.SSBoot.done(start);
  else { const ld = $('loading'); ld.classList.add('out'); setTimeout(() => ld.classList.add('hidden'), 300); start(); }
  ctrlBadge();
  offlineReward();
  if (loadInfo.recovered && loadInfo.from === 'backup') setTimeout(() => banner('KAYIT KURTARILDI', 'Kayıt yedekten kurtarıldı'), 1200);
});
window.addEventListener('pointerdown', audioInit, { once: true });

// ---------------- pixel-perfect interface images
// UI PNGs are stored pre-scaled (portraits x3, everything else x4). Whatever size CSS asks for, each image is
// snapped to a whole multiple of its art pixels so no pixel is drawn wider than its neighbour.
function snapImg(im) {
  if (!im || !im.naturalWidth || im.dataset.px || !/assets\/ui\//.test(im.src)) return;
  // the kit's own drawings (one image pixel per art pixel): exactly --u per pixel, or what their place asks for with --px
  if (/\/kit\//.test(im.src)) { im.style.width = `calc(${im.naturalWidth}*var(--px,var(--u)))`; im.style.height = `calc(${im.naturalHeight}*var(--px,var(--u)))`; im.style.maxWidth = im.style.maxHeight = 'none'; im.dataset.px = '1'; return; }
  const f = /\/(face|mon|boss|wi|wb)_/.test(im.src) ? 3 : /lever/.test(im.src) ? 2 : 4, aw = im.naturalWidth / f, ah = im.naturalHeight / f;
  // measured in layout px (offsetWidth): a rect would include the panel's pop-in animation and snap the picture a
  // size too small or too large depending on the frame it was measured in
  const rr = im.dataset.r ? im.dataset.r.split(',').map(Number) : null, r = rr ? { width: rr[0], height: rr[1] } : { width: im.offsetWidth, height: im.offsetHeight }; if (!r.width) return;
  // the HUD and panels may be scaled as a whole on tablets (html.uiz, features/nav.js): device px per layout px
  const z = document.documentElement.classList.contains('uiz') && im.closest('#ui,#bar,#panel,.ko-card,.mz-box,.fa-adbox,#psave') ? (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--uiz')) || 1) : 1;
  // fit inside the box CSS gives (a wide chest in a square slot is limited by its width, not its height), in whole
  // device pixels per art pixel, rounding up only while it still fits
  const want = Math.min(r.width / aw, r.height / ah), dev = (window.devicePixelRatio || 1) * z;
  let n = Math.round(want * dev); if ((n / dev) * aw > r.width + 1 || (n / dev) * ah > r.height + 1) n = Math.floor(want * dev);
  const k = Math.max(1, n) / dev;
  im.style.width = aw * k + 'px'; im.style.height = ah * k + 'px'; im.style.maxWidth = 'none'; im.style.maxHeight = 'none'; im.style.objectFit = 'fill';
  im.dataset.px = '1';
}
function snapAll(root = document) { root.querySelectorAll('img').forEach(queueSnap); }
// only images that are new or whose file changed are measured (re-measuring every image on every DOM change was
// the main cost behind slow panel opening); reads happen before writes so layout is computed once per batch
let snapQ = new Set(), snapRaf = 0;
function queueSnap(im) { snapQ.add(im); if (!snapRaf) snapRaf = requestAnimationFrame(flushSnap); }
function flushSnap() {
  snapRaf = 0; const list = [...snapQ].filter(im => im.isConnected && im.complete && im.naturalWidth); snapQ.clear();
  const rects = list.map(im => [im.offsetWidth, im.offsetHeight]);
  // the kit's drawings need no measuring, so they get their size while still hidden (the close and back buttons)
  list.forEach((im, i) => { if (rects[i][0]) { im.dataset.r = rects[i][0] + ',' + rects[i][1]; snapImg(im); } else if (/\/kit\//.test(im.src)) snapImg(im); });
}
// a snapped image whose file or the window changes is measured again from its CSS size: every inline size the
// snap set is cleared first (leaving max-width: none behind let a new picture grow to its natural size and be
// snapped there - mission, mine and boost icons showed cropped and zoomed in after their picture changed)
const unsnap = im => { delete im.dataset.px; delete im.dataset.r; im.style.width = im.style.height = im.style.maxWidth = im.style.maxHeight = im.style.objectFit = ''; };
document.addEventListener('load', e => { const im = e.target; if (im && im.tagName === 'IMG' && im.dataset.nw !== String(im.naturalWidth)) { im.dataset.nw = im.naturalWidth; if (im.dataset.px) unsnap(im); queueSnap(im); } }, true);
// an image moved to a new place (built in one container, then put into a panel) is measured again there
const resnap = im => { if (im.dataset.px) unsnap(im); queueSnap(im); };
new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) { if (n.tagName === 'IMG') resnap(n); else if (n.querySelectorAll) n.querySelectorAll('img').forEach(resnap); } }).observe(document.body, { childList: true, subtree: true });
const resnapAll = () => { document.querySelectorAll('img[data-px]').forEach(unsnap); requestAnimationFrame(() => snapAll()); };
window.addEventListener('resize', resnapAll);
snapAll();   // the pictures that stand in index.html: some are loaded before this file runs and never send another 'load'. features/nav.js calls resnapAll once it has set the sizes: the captain's portrait stayed half as large on a PC

// ---------------- plugin API used by features/*.js
function addSideButton({ side = 'left', label, icon, color = 'blue', onClick, id }) {
  const b = el(`<button class="sbtn ${color}" ${id ? `id="${id}"` : ''}><img src="${icon}" alt=""><span>${label}</span></button>`);
  b.addEventListener('click', () => { audioInit(); sfx('click'); onClick(); });
  document.querySelector('.side.' + side).appendChild(b);
  return b;
}
window.SS = {
  duck, refitCards, resnapAll, holdNotes, noteAside, uiRect, gunView, gunTag, now, clock, allLoaded, newDay, caps, seenAt, colBox, moneyMul, earlyHp, gearPower, ddaStepDone, ddaGearCheck, LINE_N, gunOwned, RAR_TXT, TUNE, TUNE_DEF, setTune, ddaK, ddaAfterBoss, guardian, regionPos, frontier, killsNeed, teamCost, teamOpen, teamPower, fieldIdx, onField, supportDmg, save, R, F, GUNS, TEAM, VAR, giveScroll, hlv, spawnTreasure, spawnEnemy, startWave, offlineReward, bossWin, HERO_MAX, KILLS_PER_SUB, SUBS, BIOMES, BOSSES, BOSS_SIG, EDEF, MODS, HOOKS, PANELS, modMul, modAdd, rebirthGain, rebirthGems, rebirthGemStage, rebirthGemsWhy, REBIRTH_MIN, critChance, bossTime, nearestTarget, damage, onHit, aimY, vfx, fx, chainBolt, kill, liveTargets, areaHit, fmt, sfx, toast, banner, el, ask, openPanel, closePanel, persist, addMoney, addSideButton,
  shotCount, awakened, awakeCost, SHOT_CAP, throwNow,
  MOVES, eachLamp, hiddenBy, coverThings, ctx, orb, spr, sprT, rrect, prect, snap, AF, AN, atlasImg, INK, btext, textW, vfx, bossHp, bossTime, gridStep, beatClock, bossH, bossTall, bossFoot, feet, world: g => worlds[g], worldOf: world, dress, get snowV() { return snowV; }, spawnTreasure, tour, WM, gx: () => GX, paintGround, biome, biomeAt, bossKeyAt, regionNo, REGION, dmgPerShot, fireRate, moneyMul, enemyHp, reward, buy, startBoss, bossAside, setupHeroes, heroId,
  hurtSquad, knockout, sqMaxHp, heroBox, part, puff, confetti, bits, boom, addText, along, audioInit, musicUpdate, applyVol, useUlt,
  rebirthNow, rebirthBanner, startAdvance,
  get _audio() { return { AC, master, limiter, sfxBus, musBus, noiseBuf, tracks }; }, get saveState() { return saveState; }, loadInfo, SAVE_KEY,
  // the time away is worked out and paid: only now may something end the game (an update starts it again, features/native.js)
  get settled() { return !lastSeen && !R.offOpen && !owedS && !coming; },
  mkPart, mkEnemy, loot: (icon, text, id) => lootAdd(icon, text, id), get squad() { return R.sq; }, get leader() { return R.heroes[0]; },
  get U() { return U; }, get W() { return W; }, get H() { return H; }, get DPR() { return DPR; }, get P() { return P; },
  refreshUI() { uiKey = ''; }, get sounds() { return Object.keys(SND); }, get music() { return musicKey; },
};
window.SwarmSquad = { save, R, buy, startBoss, fmt };
})();

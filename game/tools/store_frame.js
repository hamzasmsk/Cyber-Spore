// Store screenshot frames: puts a raw in-game capture (1080x1920) into a 1080x1920 marketing frame — big two-line
// headline, a themed background, the gameplay in a pixel-notched frame and the game's own sprites breaking out of
// it. Used by tools/store_shots.js; every sprite is drawn at a whole-number scale with hard pixels.
const path = require('path'), { pathToFileURL } = require('url');
const G = path.resolve(__dirname, '..');
const fs = require('fs');
const url = f => pathToFileURL(f).href;
const pngW = f => fs.readFileSync(f).readUInt32BE(16);   // width from the PNG header

const TXT = {
  tr: [
    ['NİNJA TAKIMINI KUR,', 'SÜRÜLERİ BİÇ!', 'Takım kendi savaşır, sen güçlendir'],
    ['ZAYIF NOKTAYA DOKUN,', 'BOSSU DEVİR!', 'Her bossun kendi saldırıları var'],
    ['HER BOSSTAN SONRA', 'YENİ BİR YETENEK', 'Delen, seken, donduran, yakan atışlar'],
    ['13 SİLAH VE', 'NEO NİNJA SERİSİ', '5 yıldızda her silah evrimleşir'],
    ['EFEKT KAPLAMALARIYLA', 'GÖRSEL ŞÖLEN', 'Ejder alevi, yıldırım lotus, sakura'],
    ['DOĞUŞ YAP,', 'RUH AĞACINI BÜYÜT', 'Her doğuşta daha güçlü dön'],
    ['KULEYE TIRMAN:', 'HER KATTA YENİ KURAL', 'Arena ve haftalık boss da seni bekliyor'],
    ['SEN YOKKEN DE', 'TAKIMIN KAZANIR', 'Çevrimdışı altın, madende elmas'],
  ],
  en: [
    ['BUILD YOUR SQUAD,', 'MOW DOWN HORDES!', 'Your ninjas fight on their own'],
    ['TAP THE WEAK SPOT,', 'TOPPLE THE BOSS!', 'Every boss has its own attacks'],
    ['A NEW SKILL', 'AFTER EVERY BOSS', 'Piercing, bouncing, freezing, burning throws'],
    ['13 WEAPONS AND', 'THE NEO NINJA LINE', 'Every weapon evolves at 5 stars'],
    ['EFFECT SKINS', 'LIGHT UP EVERY THROW', 'Dragon flame, thunder lotus, sakura'],
    ['REBIRTH AND GROW', 'YOUR SOUL TREE', 'Come back stronger every time'],
    ['CLIMB THE TOWER:', 'A NEW RULE EACH FLOOR', 'Plus the Arena and a weekly boss'],
    ['YOUR SQUAD EARNS', "WHILE YOU'RE AWAY", 'Offline gold, gems from the mine'],
  ],
};

// s: a sprite from tools/store_sprites.py; ui: an icon from assets/ui drawn k times bigger
const THEME = [
  { top: '#3f8f52', bot: '#0e2418', glow: '200,255,150', hi: '#ffd75a', pops: [{ s: 'captain', x: 4, y: 1716 }, { s: 'red', x: 912, y: 1732 }, { s: 'shuriken', x: 898, y: 300 }] },
  { top: '#b03a55', bot: '#230a15', glow: '255,140,100', hi: '#ff9e5e', pops: [{ s: 'tengu_red', x: 790, y: 1548 }, { s: 'burst_gold', x: -40, y: 268 }] },
  { top: '#c47e2e', bot: '#2b160a', glow: '255,225,141', hi: '#ffe18d', pops: [{ ui: 'ic_magic', k: 2, x: -6, y: 1668 }, { ui: 'ic_fire', k: 2, x: 894, y: 1668 }, { ui: 'ic_pierce', k: 2, x: 894, y: 318 }] },
  { top: '#1f86a6', bot: '#09182a', glow: '120,230,255', hi: '#86ecff', pops: [{ ui: 'wi_Plasma', k: 2, x: -6, y: 318 }, { ui: 'wi_Laser', k: 2, x: 894, y: 318 }, { ui: 'wi_Rail', k: 2, x: -6, y: 1668 }, { ui: 'wi_Katana', k: 2, x: 894, y: 1668 }] },
  { top: '#bb4d8c', bot: '#280c2a', glow: '255,170,220', hi: '#ffb8dc', pops: [{ s: 'red', x: 4, y: 1732 }, { s: 'burst_sakura', x: 846, y: 262 }, { s: 'burst_dragon', x: 852, y: 1626 }] },
  { top: '#6d47b8', bot: '#150c2c', glow: '190,150,255', hi: '#d2b3ff', pops: [{ s: 'master', x: 4, y: 1732 }, { ui: 'ic_rebirth', k: 2, x: 894, y: 318 }, { s: 'spirit', x: 836, y: 1620 }] },
  { top: '#524c94', bot: '#111128', glow: '170,175,255', hi: '#ffd75a', pops: [{ s: 'tengu_blue', x: 776, y: 1532 }, { ui: 'cup', k: 4, x: 10, y: 330 }] },
  { top: '#2c5394', bot: '#091122', glow: '140,190,255', hi: '#ffe18d', pops: [{ ui: 'gem_big', k: 3, x: 894, y: 312 }, { ui: 'ic_moon', k: 2, x: -6, y: 318 }, { ui: 'ic_mine', k: 2, x: 894, y: 1668 }, { s: 'coin', x: 10, y: 1780 }, { s: 'coin', x: 70, y: 1716 }, { s: 'coin', x: 2, y: 1660 }] },
];

// stepped (pixel) corner notch, s = step in px
const notch = s => `polygon(${s * 2}px 0,calc(100% - ${s * 2}px) 0,calc(100% - ${s * 2}px) ${s}px,calc(100% - ${s}px) ${s}px,calc(100% - ${s}px) ${s * 2}px,100% ${s * 2}px,100% calc(100% - ${s * 2}px),calc(100% - ${s}px) calc(100% - ${s * 2}px),calc(100% - ${s}px) calc(100% - ${s}px),calc(100% - ${s * 2}px) calc(100% - ${s}px),calc(100% - ${s * 2}px) 100%,${s * 2}px 100%,${s * 2}px calc(100% - ${s}px),${s}px calc(100% - ${s}px),${s}px calc(100% - ${s * 2}px),0 calc(100% - ${s * 2}px),0 ${s * 2}px,${s}px ${s * 2}px,${s}px ${s}px,${s * 2}px ${s}px)`;

function stars(seed, n) {   // little pixel sparkles in the background, the same every run
  let r = seed; const rnd = () => ((r = (r * 1103515245 + 12345) % 2147483648) / 2147483648);
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = Math.round(rnd() * 1060), y = Math.round(rnd() * 1900), s = 6 * (1 + Math.floor(rnd() * 2)), a = (0.18 + rnd() * 0.4).toFixed(2);
    out += rnd() < 0.3
      ? `<i style="left:${x}px;top:${y}px;width:${s}px;height:${s * 3}px;opacity:${a}"></i><i style="left:${x - s}px;top:${y + s}px;width:${s * 3}px;height:${s}px;opacity:${a}"></i>`
      : `<i style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;opacity:${a}"></i>`;
  }
  return out;
}

function html(lang, i, raw, sprDir) {
  const [l1, l2, sub] = TXT[lang][i], t = THEME[i];
  const pops = t.pops.map(p => p.s
    ? `<img class="pop" src="${url(path.join(sprDir, p.s + '.png'))}" style="left:${p.x}px;top:${p.y}px">`
    : `<img class="pop" src="${url(path.join(G, 'assets/ui', p.ui + '.png'))}" style="left:${p.x}px;top:${p.y}px;width:${pngW(path.join(G, 'assets/ui', p.ui + '.png')) * p.k}px">`).join('');
  const font = f => url(path.join(G, 'assets/fonts', f));
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:P;font-weight:700;src:url(${font('pixelify-sans-latin-ext-700-normal.woff2')}) format("woff2");unicode-range:U+0100-02BA,U+1E00-1EFF}
@font-face{font-family:P;font-weight:700;src:url(${font('pixelify-sans-latin-700-normal.woff2')}) format("woff2");unicode-range:U+0000-00FF,U+0131,U+2000-206F}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:${t.bot}}
#bg{position:absolute;inset:0;background:
  radial-gradient(ellipse 62% 30% at 50% 9%,rgba(${t.glow},.42),transparent 72%),
  radial-gradient(ellipse 75% 40% at 50% 62%,rgba(${t.glow},.22),transparent 70%),
  repeating-conic-gradient(from 0deg at 50% 8%,rgba(255,255,255,.055) 0deg 7deg,transparent 7deg 20deg),
  repeating-linear-gradient(135deg,rgba(255,255,255,.035) 0 24px,transparent 24px 48px),
  linear-gradient(${t.top},${t.bot} 78%)}
#st i{position:absolute;background:#fff4d6}
#head{position:absolute;left:0;right:0;top:46px;text-align:center;font-family:P;font-weight:700;font-variant-ligatures:none}
#head b{display:table;margin:0 auto;white-space:nowrap;font-size:88px;line-height:94px;letter-spacing:1px;color:#fff4d6;-webkit-text-stroke:16px #131b1b;paint-order:stroke fill;text-shadow:0 10px 0 #131b1b,0 14px 0 rgba(0,0,0,.25)}
#head b+b{color:${t.hi}}
#head p{display:table;margin:14px auto 0;font-size:40px;line-height:44px;color:#fce2ca;-webkit-text-stroke:9px #131b1b;paint-order:stroke fill;white-space:nowrap}
#pan{position:absolute;left:115px;top:386px;filter:drop-shadow(0 16px 0 rgba(0,0,0,.4)) drop-shadow(0 0 40px rgba(${t.glow},.35))}
#pan .a{padding:6px;background:${t.hi};clip-path:${notch(8)}}
#pan .b{padding:8px;background:#131b1b;clip-path:${notch(6)}}
#pan .c{padding:3px;background:#fce2ca;clip-path:${notch(4)}}
#pan img{display:block;width:816px;height:1451px;clip-path:${notch(3)}}
.pop{position:absolute;image-rendering:pixelated;filter:drop-shadow(0 10px 0 rgba(0,0,0,.38))}
</style></head><body><div id="bg"></div><div id="st">${stars(7 + i * 31, 46)}</div>
<div id="pan"><div class="a"><div class="b"><div class="c"><img src="${url(raw)}"></div></div></div></div>
${pops}
<div id="head"><b>${l1}</b><b>${l2}</b><p>${sub}</p></div>
<script>
window.fit = () => { for (const el of document.querySelectorAll('#head b, #head p')) { let fs = parseFloat(getComputedStyle(el).fontSize); while (el.getBoundingClientRect().width > 1010 && fs > 40) { fs -= 2; el.style.fontSize = fs + 'px'; } } };
</script></body></html>`;
}

// renders shot i of lang from raw (an in-game 1080x1920 capture) into out
async function compose(browser, { lang, i, raw, out, sprDir }) {
  const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  // a file page, so the file:// images and fonts may load
  const page = path.join(path.dirname(raw), `frame_${i + 1}.html`);
  fs.writeFileSync(page, html(lang, i, raw, sprDir));
  await p.goto(url(page), { waitUntil: 'load' });
  await p.evaluate(async () => { await document.fonts.ready; window.fit(); await Promise.all([...document.images].map(im => im.complete ? 0 : new Promise(r => { im.onload = r; im.onerror = r; }))); });
  await p.waitForTimeout(150);
  await p.screenshot({ path: out });
  await ctx.close(); fs.rmSync(page);
}

module.exports = { compose, TXT };

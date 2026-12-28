// The game as a package for a web game site: one zip with index.html in it.
//   node tools/build-web.js itch|crazygames|claude [out dir] [n]      (default out dir: dist/, not in git)
// Writes <out>/<site>/ (the files, to look at) and <out>/shuriken-squad-<site>.zip (to upload).
//   itch        the shop shows what the Android app sells and leads there; links to Google Play carry utm_source=itch…
//   crazygames  their rules: no link to a store anywhere in the game, no ads and no purchases of one's own. Ad rewards are
//               simply given, the shop sells for gems only, there is no share button (features/site.js)
//   claude      the public copy on claude.ai: many files of one artifact, sent with the artifact tools, so there is no zip. At
//               most 512 files; scripts and styles carry ?v=<version><n>, so a new copy is not mixed with the browser's old
//               one (n: 0, then 1, 2… for another copy of the same version). Its test panel opens for the owner only
// All: no analytics, no world ranking of our own (it belongs to the app), no test panel for players; nothing is asked of any other
// server. The features are joined in one file and the styles in another, so the page asks for few files at the start.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { execFileSync } = require('child_process');
const G = path.join(__dirname, '..'), site = process.argv[2], OUT = path.resolve(process.argv[3] || path.join(G, 'dist'));
const SITES = { itch: "mode: 'preview'", crazygames: "mode: 'free'", claude: '' }, version = JSON.parse(fs.readFileSync(path.join(G, 'release.json'), 'utf8')).version_name; if (!(site in SITES)) { console.error('node tools/build-web.js ' + Object.keys(SITES).join('|') + ' [out dir]'); process.exit(1); }
const D = path.join(OUT, site), at = f => path.join(D, f), read = f => fs.readFileSync(at(f), 'utf8').replace(/\r\n/g, '\n');
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`${s.split(a).length - 1} times: ${a}`); return s.replace(a, () => b); };
execFileSync('node', [path.join(__dirname, 'build-www.js')], { cwd: G }); fs.rmSync(D, { recursive: true, force: true }); fs.cpSync(path.join(G, 'www'), D, { recursive: true });

if (SITES[site]) fs.writeFileSync(at('monetize.config.js'), swap(swap(read('monetize.config.js'), "mode: 'auto'", SITES[site]), 'devTools: true', 'devTools: false'));
fs.writeFileSync(at('version.js'), site === 'claude' ? `window.SS_VERSION = '${version} web';\n` : `window.SS_VERSION = '${version}';\nwindow.SS_SITE = '${site}';\n`);
let h = read('index.html');
for (const t of ['<script src="vendor/GameAnalytics.min.js"></script>\n', '<script src="analytics.config.js"></script>\n', '<script src="worldrank.config.js"></script>\n', '<link rel="manifest" href="manifest.webmanifest">\n']) h = swap(h, t, '');
h = h.replace(/<script>\nif \('serviceWorker'[\s\S]*?<\/script>\n/, ''); if (/serviceWorker/.test(h)) throw new Error('the service worker is still there');
for (const f of ['vendor', 'analytics.config.js', 'worldrank.config.js', 'manifest.webmanifest', 'sw.js']) fs.rmSync(at(f), { recursive: true, force: true });
const join = (list, into, tag) => { fs.writeFileSync(at(into), list.map(f => `/* ${f} */\n${read(f)}`).join(into.endsWith('.js') ? '\n;\n' : '\n')); list.forEach((f, i) => { fs.rmSync(at(f)); h = swap(h, tag(f), i ? '' : tag(into)); }); };
join([...h.matchAll(/<script src="(features\/[a-z0-9]+\.js)"><\/script>\n/g)].map(m => m[1]).filter(f => f !== 'features/boot.js'), 'features/all.js', f => `<script src="${f}"></script>\n`);   // boot.js runs before the game
join([...h.matchAll(/<link rel="stylesheet" href="([a-z]+\/[a-z]+\.css)">\n/g)].map(m => m[1]), 'ui/all.css', f => `<link rel="stylesheet" href="${f}">\n`);
if (h.indexOf('features/lang/load.js') > h.indexOf('features/all.js')) throw new Error('the dictionary comes after the game: every language but Turkish and English would be English');
if (site === 'claude') {   // the head an artifact page starts with, and what its search finds
  h = h.replace(/(<(?:script src|link rel="stylesheet" href)=")([^"?]+)(")/g, `$1$2?v=${version.replace(/\D/g, '')}${process.argv[4] || 0}$3`);
  h = '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>\n' + swap(h, '<title>Shuriken Squad</title>\n', '<title>Shuriken Squad</title>\n<meta name="claude:search" content="Shuriken Squad is a pixel-art idle action game played in portrait, on a phone or in a browser window. A ninja squad walks a painted road and throws shuriken at crowds of monsters by itself, while the player steers it, buys upgrades, evolves weapons and fights bosses. It has ten lands, a story, companions, a tower and an arena, and speaks eight languages. Other names: idle RPG, incremental game, horde shooter.">\n');
}
fs.writeFileSync(at('index.html'), h);

// ---- the zip: names with forward slashes (Windows' own tool writes backslashes, which a web server does not find), always the same bytes for the same files
const files = []; (function walk(d) { for (const f of fs.readdirSync(d).sort()) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else files.push(path.relative(D, p).replace(/\\/g, '/')); } })(D);
if (site === 'claude') { if (files.length > 512) throw new Error(files.length + ' files, an artifact holds 512'); console.log(`${D}: ${files.length} files`); process.exit(); }
const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = b => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const parts = [], dir = []; let pos = 0, size = 0;
for (const f of files) {
  const b = fs.readFileSync(at(f)), z = zlib.deflateRawSync(b, { level: 9 }), small = z.length < b.length, d = small ? z : b, name = Buffer.from(f), head = Buffer.alloc(26); size += b.length;
  head.writeUInt16LE(20, 0); head.writeUInt16LE(0x800, 2); head.writeUInt16LE(small ? 8 : 0, 4); head.writeUInt16LE(0, 6); head.writeUInt16LE(0x5c21, 8); head.writeUInt32LE(crc(b), 10); head.writeUInt32LE(d.length, 14); head.writeUInt32LE(b.length, 18); head.writeUInt16LE(name.length, 22);
  const end = Buffer.alloc(14); end.writeUInt32LE(pos, 10); parts.push(Buffer.from('PK\x03\x04', 'latin1'), head, name, d); dir.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), head, end, name); pos += 30 + name.length + d.length;
}
const list = Buffer.concat(dir), tail = Buffer.alloc(22); tail.write('PK\x05\x06', 'latin1'); tail.writeUInt16LE(files.length, 8); tail.writeUInt16LE(files.length, 10); tail.writeUInt32LE(list.length, 12); tail.writeUInt32LE(pos, 16);
const zip = path.join(OUT, `shuriken-squad-${site}.zip`); fs.writeFileSync(zip, Buffer.concat([...parts, list, tail]));
console.log(`${zip}: ${files.length} files, ${(size / 1e6).toFixed(1)} MB, zip ${(fs.statSync(zip).size / 1e6).toFixed(1)} MB, longest name ${Math.max(...files.map(f => f.length))}`);

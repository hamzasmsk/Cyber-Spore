// The playable ad for Google Ads (app campaigns, HTML5): the real game cut down to one boss fight, then the end card.
//   node tools/build-playable.js [out dir]      (default out dir: dist/, not in git)
// Writes <out>/playable/ and <out>/shuriken-squad-oynanabilir.zip. Google's rules: at most 5 MB and 512 files, everything inside the
// zip, ad.orientation in the head, ExitApi.exit() on the button. The words, the fight and the look: tools/playable/.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { execFileSync } = require('child_process');
const G = path.join(__dirname, '..'), OUT = path.resolve(process.argv.slice(2).find(a => !a.startsWith('--')) || path.join(G, 'dist')), D = path.join(OUT, 'playable'), P = path.join(__dirname, 'playable'), W = path.join(G, 'www');
execFileSync('node', [path.join(__dirname, 'build-www.js')], { cwd: G }); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(path.join(D, 'ad'), { recursive: true });
const read = f => fs.readFileSync(path.join(W, f), 'utf8').replace(/\r\n/g, '\n'), swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`${s.split(a).length - 1} times: ${a}`); return s.replace(a, () => b); };
// what a fight does not need: the start doors, other languages, everything that talks to a server or to Android, the test panel, the New Year event
const OUTSIDE = new Set(['boot', 'newyear', 'analytics', 'devtools', 'native', 'cloudsave', 'gpsave', 'worldrank'].map(n => `features/${n}.js`));
let h = read('index.html');
const js = [...h.matchAll(/<script src="(features\/[a-z0-9]+\.js)"><\/script>\n/g)].map(m => m[1]).filter(f => !OUTSIDE.has(f)), css = [...h.matchAll(/<link rel="stylesheet" href="([a-z]+\/[a-z]+\.css)">\n/g)].map(m => m[1]);
const font = n => 'data:font/woff2;base64,' + fs.readFileSync(path.join(W, 'assets/fonts', n)).toString('base64');
const style = (css.map(read).join('\n') + '\n' + fs.readFileSync(path.join(P, 'ad.css'), 'utf8')).replace(/\.\.\/assets\/fonts\/([a-z-]+\.woff2)/g, (_, n) => font(n)).replace(/\.\.\/assets\//g, 'assets/');
const mon = swap(swap(read('monetize.config.js'), "mode: 'auto'", "mode: 'free'"), 'devTools: true', 'devTools: false');
const code = [fs.readFileSync(path.join(P, 'before.js'), 'utf8'), read('assets/atlas.js'), read('assets/world.js'), read('assets/sfx.js'), mon, "window.SS_VERSION = 'ad'; window.SS_SITE = 'crazygames';", read('game.js'), ...js.map(read), fs.readFileSync(path.join(P, 'ad.js'), 'utf8')];
fs.writeFileSync(path.join(D, 'game.js'), code.join('\n;\n')); fs.writeFileSync(path.join(D, 'style.css'), style);
const body = h.slice(h.indexOf('<body>'), h.indexOf('</body>')).replace(/<script[\s\S]*?<\/script>\n?/g, '');
fs.writeFileSync(path.join(D, 'index.html'), `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="ad.orientation" content="portrait">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>Shuriken Squad</title>
<script src="https://tpc.googlesyndication.com/pagead/gadgets/html5/api/exitapi.js"></script>
<link rel="stylesheet" href="style.css">
</head>
${body}<script src="game.js"></script>
</body>
</html>
`);
const list = path.join(P, 'pictures.txt'), all = process.argv.includes('--all');   // --all: every picture, to find out which ones the fight asks for (tools/playable/try.js writes the list)
if (all || !fs.existsSync(list)) for (const d of ['ui', 'world']) fs.cpSync(path.join(W, 'assets', d), path.join(D, 'assets', d), { recursive: true }), fs.copyFileSync(path.join(W, 'assets/atlas.png'), path.join(D, 'assets/atlas.png'));
else for (const f of new Set([...fs.readFileSync(list, 'utf8').split(/\r?\n/).filter(Boolean), ...fs.readdirSync(path.join(W, 'assets/ui')).filter(n => /^(ic|rl)_/.test(n)).map(n => 'assets/ui/' + n)]))   /* what the boss drops is drawn by lot */ { fs.mkdirSync(path.dirname(path.join(D, f)), { recursive: true }); fs.copyFileSync(path.join(W, f), path.join(D, f)); }
fs.copyFileSync(path.join(G, 'store/covers/end-1080x1920.png'), path.join(D, 'ad/end.png')); fs.copyFileSync(path.join(P, 'hand.png'), path.join(D, 'ad/hand.png'));

// ---- the zip (as in tools/build-web.js: forward slashes, the same bytes for the same files)
const files = []; (function walk(d) { for (const f of fs.readdirSync(d).sort()) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else files.push(path.relative(D, p).replace(/\\/g, '/')); } })(D);
const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = b => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const parts = [], dir = []; let pos = 0;
for (const f of files) {
  const b = fs.readFileSync(path.join(D, f)), z = zlib.deflateRawSync(b, { level: 9 }), small = z.length < b.length, d = small ? z : b, name = Buffer.from(f), head = Buffer.alloc(26);
  head.writeUInt16LE(20, 0); head.writeUInt16LE(small ? 8 : 0, 4); head.writeUInt16LE(0x5c21, 8); head.writeUInt32LE(crc(b), 10); head.writeUInt32LE(d.length, 14); head.writeUInt32LE(b.length, 18); head.writeUInt16LE(name.length, 22);
  const end = Buffer.alloc(14); end.writeUInt32LE(pos, 10); parts.push(Buffer.from('PK\x03\x04', 'latin1'), head, name, d); dir.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), head, end, name); pos += 30 + name.length + d.length;
}
const cat = Buffer.concat(dir), tail = Buffer.alloc(22); tail.write('PK\x05\x06', 'latin1'); tail.writeUInt16LE(files.length, 8); tail.writeUInt16LE(files.length, 10); tail.writeUInt32LE(cat.length, 12); tail.writeUInt32LE(pos, 16);
const zip = path.join(OUT, 'shuriken-squad-oynanabilir.zip'); fs.writeFileSync(zip, Buffer.concat([...parts, cat, tail]));
const size = fs.statSync(zip).size; console.log(`${zip}: ${files.length} files, ${(size / 1e6).toFixed(2)} MB`); if (!all && (size > 5e6 || files.length > 512)) throw new Error('too big for Google Ads: 5 MB and 512 files');

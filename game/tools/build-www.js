// Copies the playable game into www/ for Capacitor (skips tooling, docs and native projects).
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'www');
const SKIP = new Set(['www', 'node_modules', 'ios', 'android', 'tools', '.git', '.gitignore', 'package.json', 'package-lock.json', 'capacitor.config.json', 'README.md', 'DESIGN.md', 'MONETIZATION.md', 'store', 'sw.js.bak', 'agents', 'release.json', 'dist']);
// drawn once, but no page shows them any more (tools/ still reads some): they stay out of the app and the web edition
const UNUSED = new Set(['gem_hoard', 'ic_auto', 'ic_boot', 'ic_eco', 'ic_fire', 'ic_luck', 'ic_magic', 'ic_orb', 'ic_psave', 'ic_stamp', 'ic_sun', 'ic_upq', 'ic_week', 'kit/spot_ice'].map(n => path.join(root, 'assets/ui', n + '.png')));
const old = s => UNUSED.has(s) || /[\\/]assets[\\/]ui[\\/]w_[A-Za-z]+\.png$/.test(s);
fs.rmSync(out, { recursive: true, force: true });
(function copy(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const n of fs.readdirSync(src)) {
    if (src === root && SKIP.has(n)) continue;
    const s = path.join(src, n), d = path.join(dst, n);
    if (fs.statSync(s).isDirectory()) copy(s, d); else if (!old(s)) fs.copyFileSync(s, d);
  }
})(root, out);
console.log('www/ ready');

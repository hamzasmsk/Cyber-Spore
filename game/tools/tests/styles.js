// The style files (no browser). (1) No colour gradient of three or more steps: the CI's emulator froze on the first one it
// drew (DESIGN.md, "Yapma"). A step is a stretch between two stops; in front of the first one and behind the last one the
// colour goes on, and that counts too. Hard edges are built of layers with two steps each, a fade in the middle of a band
// is a picture (kit/fade_*). (2) Every picture and font a style names is there.
const fs = require('fs'), path = require('path');
const G = path.resolve(__dirname, '../..'), list = (d, e) => fs.readdirSync(path.join(G, d)).filter(f => f.endsWith(e)).map(f => (d ? d + '/' : '') + f);
const css = [...list('ui', '.css'), ...list('features', '.css')], all = [...css, 'index.html', 'game.js', ...list('features', '.js')], errs = [];
const read = f => fs.readFileSync(path.join(G, f), 'utf8'), plain = f => /\.css$/.test(f) ? read(f).replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')) : read(f);
const cut = (s, sep) => { const out = []; let d = 0, t = ''; for (const c of s) { if (c === '(') d++; if (c === ')') d--; if (!d && sep.test(c)) { if (t.trim()) out.push(t.trim()); t = ''; } else t += c; } if (t.trim()) out.push(t.trim()); return out; };
const zero = p => /^0(%|px)?$/.test(p || '');
function steps(args, repeating) {
  const L = cut(args, /,/); if (!/^(#|rgba?\(|hsla?\(|var\(|transparent|currentcolor|white|black)/i.test(L[0])) L.shift();   // the direction or the shape
  const P = L.flatMap(s => { const at = cut(s, /\s/).slice(1); return at.length ? at : [null]; });
  let n = P[0] !== null && !zero(P[0]) ? 1 : 0;
  for (let i = 1; i < P.length; i++) if (!zero(P[i]) && !(P[i] !== null && P[i] === P[i - 1])) n++;
  const end = P[P.length - 1]; return n + (!repeating && end !== null && end !== '100%' ? 1 : 0);
}
for (const [s, n] of [['#a, #b', 1], ['#a 0 1px,#b 0', 2], ['90deg,#a,#b,#c', 2], ['#a 0 1px,#b 0 2px,#c 0', 3], ['90deg,transparent,#a 14% 86%,transparent', 3], ['105deg,transparent 38%,#a 50%,transparent 62%', 4], ['#a 30%,#b 30%', 2]]) if (steps(s) !== n) errs.push(`the count itself is wrong: ${s} has ${n} steps, not ${steps(s)}`);
let seen = 0;
for (const f of all) {
  const s = plain(f); let m; const re = /(repeating-)?(?:linear|radial|conic)-gradient\(/g;
  while ((m = re.exec(s))) {
    let d = 1, i = re.lastIndex; while (d && i < s.length) { if (s[i] === '(') d++; if (s[i] === ')') d--; i++; }
    const args = s.slice(re.lastIndex, i - 1), n = steps(args, !!m[1]); seen++;
    if (n > 2) errs.push(`${f}:${s.slice(0, m.index).split('\n').length} a gradient of ${n} steps: ${args.slice(0, 120)}`);
  }
}
let files = 0;
for (const f of css) for (const m of plain(f).matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) { if (/^(data:|#)/.test(m[1])) continue; files++; const p = path.join(G, path.dirname(f), m[1].split(/[?#]/)[0]); if (!fs.existsSync(p)) errs.push(`${f}: ${m[1]} is missing`); }
console.log(`${css.length} style files, ${seen} gradients, ${files} pictures and fonts named`);
if (seen < 20 || files < 40) errs.push('too few gradients or pictures found: does the search still work?');
console.log(errs.length ? 'errors ' + errs.join(' ; ') : 'errors none');
process.exitCode = errs.length ? 1 : 0;

// Language files (no browser): every English text of features/i18n.js has a translation in each features/lang/<code>.js,
// with the same {0} / {s} slots and the same numbers, and the loader knows every language. A new Turkish text with its
// English entry fails here until each language has it too.
const fs = require('fs'), path = require('path');
const G = path.resolve(__dirname, '../..');
const src = fs.readFileSync(path.join(G, 'features/i18n.js'), 'utf8');
const a = src.indexOf('const EN = {'), b = src.indexOf('\n  };', a);
const EN = eval('(' + src.slice(a + 11, b + 4).replace(/;\s*$/, '') + ')');
const want = [...new Set(Object.values(EN))];
const ph = s => (s.match(/\{(\d|s)\}/g) || []).sort().join(',');
const digits = s => (s.replace(/\{(\d|s)\}/g, '').match(/\d+/g) || []).sort().join(',');
const loader = fs.readFileSync(path.join(G, 'features/lang/load.js'), 'utf8');
const errs = [];
global.window = {};
const codes = fs.readdirSync(path.join(G, 'features/lang')).filter(f => /^[a-z]{2}\.js$/.test(f)).map(f => f.slice(0, 2));
if (codes.length < 6) errs.push('only ' + codes.length + ' language files');
for (const c of codes) {
  require(path.join(G, 'features/lang', c + '.js'));
  const L = window.SS_LANG[c];
  if (!L || !L.t) { errs.push(c + ': no dictionary'); continue; }
  if (!loader.includes(`'${c}'`)) errs.push(c + ': missing in features/lang/load.js');
  if (!src.includes(` ${c}: '`)) errs.push(c + ': missing in the LANGS list of features/i18n.js');
  let miss = 0, bad = 0;
  for (const e of want) {
    const t = L.t[e];
    if (t === undefined || !String(t).trim()) { if (miss++ < 5) errs.push(`${c}: missing «${e}»`); continue; }
    if (ph(t) !== ph(e) || digits(t) !== digits(e)) { if (bad++ < 5) errs.push(`${c}: «${e}» → «${t}» (slots or numbers differ)`); }
  }
  if (typeof L.plural === 'function' && L.plural('x') !== 'x') errs.push(c + ': plural changes plain text');
  console.log(`${c}: ${want.length - miss} / ${want.length} texts, ${miss} missing, ${bad} with other slots or numbers`);
  if (miss > 5) errs.push(`${c}: ${miss} texts missing in total`);
  if (bad > 5) errs.push(`${c}: ${bad} texts with other slots or numbers in total`);
}
// the loading screen stands before the dictionaries and has its own table: the same word in every language
const boot = fs.readFileSync(path.join(G, 'features/boot.js'), 'utf8'), say = eval('(' + (boot.match(/const SAY = (\{[^}]*\})/) || [, '{}'])[1] + ')'), tr = 'Yükleniyor…';
for (const c of ['tr', 'en', ...codes]) { const w = c === 'tr' ? tr : c === 'en' ? EN[tr] : window.SS_LANG[c].t[EN[tr]]; if (say[c] !== w) errs.push(`${c}: features/boot.js says «${say[c]}» while loading, the dictionary «${w}»`); }
console.log(errs.length ? 'errors ' + errs.join(' ; ') : 'errors none');
process.exitCode = errs.length ? 1 : 0;

// Every Turkish text in the code goes through the game's own translator, whether a scan of the menus happens to meet it or
// not: the daily tasks are drawn at random, and in December 2026 "Altın Rakun yakala" stood on the board as "Golden Raccoon
// yakala" in every language. A word that is left over and that no English text of the game uses is a leak.
//   node tools/tests/texts.js
let ts; try { ts = require('typescript'); } catch (e) { console.log('errors typescript is missing: npm install (it comes with the Capacitor packages)'); process.exit(1); }
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const G = path.resolve(__dirname, '../..'), src = fs.readFileSync(path.join(G, 'features/i18n.js'), 'utf8'), a = src.indexOf('const EN = {'), z = src.indexOf('\n  };', a), EN = eval('(' + src.slice(a + 11, z + 4).replace(/;\s*$/, '') + ')');
const tok = s => s.toLocaleLowerCase('en').match(/[\p{L}]+(?:'[\p{L}]+)?/gu) || [];
const eng = new Set(Object.values(EN).flatMap(tok)), tur = new Set(Object.keys(EN).flatMap(tok));
// names that never reach the screen: monsters, animals and voices by their key; and pieces put together by a function (what
// they become is listed in REAL and checked as a whole)
const KEYS = new Set(['Balon', 'Kardan', 'Koyun', 'Kedi', 'Fare', 'Karga', 'Sinek', 'Turna', 'Aslan', 'kelebek', 'geyik', 'sincap', 'tilki', 'cerboa', 'pamuk', 'm:Kedi', 'usta', 'rakun', 'kedi', 'kar', 'ray', 'henüz yok', '7 sn önce', '7 dk önce', 'Son kayıt: 7', 'elmas', 'ruh', '7 sa 7 dk', 'en', 'de', 'ok', 'lk', 'tut', 'Dda:K:7', 'Tune:Applied']);
const REAL = ['Son kayıt: henüz yok', 'Son kayıt: 5 sn önce', 'Son kayıt: 7 dk önce', '12 / 60 selam', '700 yenildi', '+300 elmas (ilk alım x2)', '7 elmas', '3 ruh'];
const CALLS = { pct: ['%7'], ht: ['7 sa 7 dk', '7 dk'], fmtT: ['7sa 7dk'], D_H: ['7g 7sa', '7sa 7dk'], hms: ['7:07:07'], 'IAP.price': ['$7.99'] };   // what these helpers write
const uniq = new Map(), used = new Set();
const add = (where, text) => { for (let t of text.split(/<[^>]*>/)) { t = t.replace(/&nbsp;|&#8203;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); if (t.length > 1 && !uniq.has(t)) uniq.set(t, where); } };
// what a piece of a template can be: the texts of a choice, what a helper writes, or a number
const vals = n => {
  if (ts.isParenthesizedExpression(n)) return vals(n.expression);
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) { used.add(n); return [n.text]; }
  if (ts.isConditionalExpression(n)) return [...vals(n.whenTrue), ...vals(n.whenFalse)].slice(0, 8);
  if (ts.isTemplateExpression(n)) { used.add(n); return tpl(n); }
  if (ts.isCallExpression(n) && CALLS[n.expression.getText()]) return CALLS[n.expression.getText()];
  if (ts.isBinaryExpression(n)) { const k = n.operatorToken.kind; if (k === ts.SyntaxKind.PlusToken) { const L = vals(n.left), R = vals(n.right), o = []; for (const l of L) for (const r of R) o.push(l + r); return o.slice(0, 8); } if (k === ts.SyntaxKind.BarBarToken || k === ts.SyntaxKind.QuestionQuestionToken) return [...vals(n.left), ...vals(n.right)].slice(0, 8); }
  return ['7'];
};
const tpl = n => { let o = [n.head.text]; for (const s of n.templateSpans) { const v = vals(s.expression), q = []; for (const x of o) for (const y of v) q.push(x + y + s.literal.text); o = q.slice(0, 24); } return o; };
for (const f of ['game.js', ...fs.readdirSync(path.join(G, 'features')).filter(f => f.endsWith('.js') && f !== 'i18n.js' && f !== 'devtools.js').map(f => 'features/' + f)]) {
  const sf = ts.createSourceFile(f, fs.readFileSync(path.join(G, f), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JS), at = n => f + ':' + (sf.getLineAndCharacterOfPosition(n.getStart()).line + 1);
  const walk = n => {
    if (!used.has(n)) {
      if (ts.isTemplateExpression(n)) tpl(n).forEach(t => add(at(n), t));
      else if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken && !(ts.isBinaryExpression(n.parent) && n.parent.operatorToken.kind === ts.SyntaxKind.PlusToken)) vals(n).forEach(t => add(at(n), t));
      else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) add(at(n), n.text);
    }
    ts.forEachChild(n, walk);
  };
  walk(sf);
}
const html = fs.readFileSync(path.join(G, 'index.html'), 'utf8'); add('index.html', html.slice(html.indexOf('<body')).replace(/<script[\s\S]*?<\/script>/g, ''));
// Turkish: a letter only Turkish has, or a word of the Turkish side of the dictionary that the English side does not know. Not a
// class name, a selector or a piece of a style
const turkish = t => !KEYS.has(t) && !/calc\(|var\(|[{};=]|^[.#[]/.test(t) && !(/^[\w:-]+( [\w:-]+)*$/.test(t) && /[-_:]/.test(t)) && (/[çğışöüÇĞİŞÖÜ]/.test(t) || tok(t).some(w => w.length > 1 && tur.has(w) && !eng.has(w)));
// and a text of several words with one that neither side knows ("Telefonunda oyna" has no Turkish letter and was missed)
const odd = t => !KEYS.has(t) && /^[A-Z0-9+x%]/.test(t) && /[ :]/.test(t) && !/calc\(|var\(|[{};=<>_@\\|]|^[.#[]|https?:|px|\.(png|js|ogg|mp3)|[a-z][A-Z]/.test(t) && tok(t).some(w => w.length > 2 && !eng.has(w));
const L = [...[...uniq].filter(([t]) => turkish(t) || odd(t)), ...REAL.map(t => [t, 'put together'])];
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ locale: 'en-US' })).newPage(); await p.goto('file://' + path.join(G, 'index.html')); await p.waitForFunction(() => window.SS && SS.t && SS.R.heroes.length > 0);
  const tr = await p.evaluate(L => L.map(t => SS.t(t)), L.map(x => x[0])); await b.close(); const bad = [];
  L.forEach(([t, where], i) => { const left = tok(tr[i]).filter(w => w.length > 1 && !eng.has(w)); if (left.length) bad.push(`${where} «${t.slice(0, 80)}» → «${tr[i].slice(0, 80)}» (${[...new Set(left)].slice(0, 4).join(', ')})`); });
  bad.forEach(x => console.log(x)); console.log(`${uniq.size} texts in the code, ${L.length} Turkish, ${bad.length} not translated`);
  if (L.length < 1200) bad.push('only ' + L.length + ' Turkish texts found: is the code still read?');
  console.log(bad.length ? 'errors ' + bad.length + ' texts' : 'errors none'); process.exitCode = bad.length ? 1 : 0;
})();

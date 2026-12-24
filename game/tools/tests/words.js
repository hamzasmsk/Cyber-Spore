// Words keep to their place: on a common narrow phone (360 wide), in every language, no text runs out of the box it stands
// in, lies on a button or on another text; also with every kind of daily task on the board, all of them finished (the seal,
// the button), and with prices as long as Google Play writes them in other currencies. What this found in December 2026: the
// red "first purchase" tags over each other in five languages, "améliorations" on the button beside it, the seal on the first
// letter of a line, and offers whose words had 40 pixels left beside "COP 219.900,00".
//   node tools/tests/words.js [lang ...]
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '../../index.html');
const LOC = { tr: 'tr-TR', en: 'en-US', es: 'es-ES', pt: 'pt-BR', de: 'de-DE', fr: 'fr-FR', id: 'id-ID', ru: 'ru-RU' };
const PRICE = { tr: '₺1.849,99', en: 'TZS 259,000.00', es: 'COP 219.900,00', pt: 'R$ 249,90', de: '109,99 €', fr: '109,99 €', id: 'Rp 1.499.000,00', ru: 'KZT 24 990,00' };   // with the space that does not break, as it comes from the store
const src = fs.readFileSync(path.resolve(__dirname, '../../features/missions.js'), 'utf8'), blk = src.slice(src.indexOf('const TYPES = {')), KINDS = [...blk.slice(0, blk.indexOf('\n  };')).matchAll(/^ {4}(\w+): \{/gm)].map(m => m[1]);
const PAGES = [['path', "document.getElementById('passBtn').click()"], ['deals', "SS.shop.open('deals')"], ['gems', "SS.shop.open('gems')"], ['arms', "SS.shop.open('arms')"], ['weapons', "SS.nav.go('guns')"], ['team', "SS.nav.go('team')"], ['outfits', "document.getElementById('skinBtn').click()"], ['bell', "SS.ny.open('b')"], ['no strokes', "SS.ny.state.have = 0; SS.ny.open('b')"], ['envelopes', "SS.ny.open('e')"], ['an open one', "SS.ny.unseal(5); SS.ny.open('e'); document.querySelectorAll('.ny-envs .cab-n')[5].click()"], ['one more', "document.querySelectorAll('.ny-envs .cab-n')[6].click()"], ['charms', 'SS.charms.open()'], ['daily', "document.getElementById('dailyBtn').click()"], ['boosts', "document.getElementById('boostBtn').click()"], ['arena', 'SS.survival.open()'], ['tower', 'SS.tower.open()'], ['awards', 'SS.ach.open()'], ['rank', 'SS.ranking.open()'], ['map', 'SS.journey.openMap()'], ['animals', "SS.collection.open('h')"], ['relics', "SS.collection.open('r')"], ['mine', "document.getElementById('mineBtn').click()"], ['piggy', "document.getElementById('piggyBtn').click()"], ['rebirth', 'SS.PANELS.rebirth()'], ['tree', "SS.PANELS.rebirth('t')"], ['settings', "document.getElementById('settingsTop').click()"], ['festival', 'SS.events.open()']];
async function scan(b, lang) {
  const out = new Map(), ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, locale: LOC[lang] }), p = await ctx.newPage(); p.on('pageerror', e => out.set('ERR ' + e.message, 'page'));
  await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && SS.IAP); await p.waitForTimeout(500);
  await p.evaluate(price => {
    SS.IAP.price = () => price; SS.forceEvent = true; SS.forceNy = 5; SS.ny.begin(); SS.ny.state.hello = 1; Object.assign(SS.save, { stage: 27, best: 34, team: 5, gems: 9120, rebirths: 2, rp: 39, money: 4e13, gun: 9, wbest: 12 }); SS.save.login.last = SS.clock.dayStr(); SS.setupHeroes(); SS.unlock.all(); SS.closePanel(); document.querySelectorAll('.un-card,.fl-card,.dlg-ov').forEach(x => x.remove()); SS.R.paused = true;
    window.faults = () => {
      const out = [], T = [], root = document.getElementById('pBody'), tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), q = document.createRange(), nm = e => '.' + (String(e.className).trim().split(/\s+/)[0] || e.tagName.toLowerCase() + ' in .' + String(e.parentElement.className).trim().split(/\s+/)[0]);
      const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1.5;
      for (let t; (t = tw.nextNode());) {
        const o = t.parentElement, cs = getComputedStyle(o); if (!t.data.trim() || cs.visibility === 'hidden' || +cs.opacity < 0.1 || o.closest('.lg-grid')) continue;
        let a = o; while (a !== root && getComputedStyle(a).display.startsWith('inline')) a = a.parentElement; const B = a.getBoundingClientRect(); q.selectNodeContents(t);
        for (const r of q.getClientRects()) { if (r.width < 3) continue; const over = Math.max(r.right - B.right, B.left - r.left); if (a !== root && over > 1.5) out.push(`«${t.data.trim().slice(0, 40)}» runs ${over.toFixed(0)} px out of ${nm(a)}`); T.push({ o, s: t.data.trim().slice(0, 30), left: r.left, right: r.right, top: r.top + r.height * 0.24, bottom: r.bottom - r.height * 0.2 }); }   // where the letters are, without the air of the line
      }
      const btn = [...root.querySelectorAll('button:not(.cab-n)')].filter(e => e.offsetWidth).map(e => [e, e.getBoundingClientRect()]);
      for (const x of T) for (const [e, r] of btn) if (!e.contains(x.o) && !x.o.contains(e) && hit(x, r)) out.push(`«${x.s}» lies on the button ${nm(e)}`);
      for (let i = 0; i < T.length; i++) for (let k = i + 1; k < T.length; k++) if (T[i].o !== T[k].o && !T[i].o.contains(T[k].o) && !T[k].o.contains(T[i].o) && hit(T[i], T[k])) out.push(`«${T[i].s}» and «${T[k].s}» lie on each other`);
      for (const n of root.querySelectorAll('.ms-note.fa-done')) { const c = getComputedStyle(n, '::after'), R = n.getBoundingClientRect(), bw = parseFloat(getComputedStyle(n).borderLeftWidth), left = R.left + bw + parseFloat(c.left), bottom = R.bottom - bw - parseFloat(c.bottom), s = { left, right: left + parseFloat(c.width), top: bottom - parseFloat(c.height), bottom }; for (const x of T) if (n.contains(x.o) && hit(x, s)) out.push(`the seal on «${x.s}»`); }
      for (const n of root.querySelectorAll('.sh-info')) if (n.clientWidth < 80) out.push(`«${n.textContent.trim().slice(0, 24)}…» has only ${n.clientWidth} px beside its button`);
      return [...new Set(out)];
    };
  }, PRICE[lang].replace(/ /g, '\u00a0'));
  const look = async tag => { await p.waitForTimeout(330); for (const x of await p.evaluate(() => faults())) if (!out.has(x)) out.set(x, tag); };
  // every kind of task, finished, with its usual numbers
  for (let i = 0; i < KINDS.length; i += 3) {
    const n = await p.evaluate(part => { const st = SS.missions.state(); part.forEach((t, k) => Object.assign(st.list[k], { type: t, goal: 45, p: 45, gems: 5, cash: t === 'kill' ? 4.56e8 : 0, done: false })); SS.missions.open(); return document.querySelectorAll('.ms-note').length; }, KINDS.slice(i, i + 3)); if (!n) out.set('no notes on the board', 'tasks'); await look('tasks');
  }
  await p.evaluate(() => { document.getElementById('passBtn').click(); document.querySelectorAll('#pBody .dex-tabs button')[1].click(); }); await look('path tasks'); await p.evaluate(() => document.querySelectorAll('#pBody .dex-tabs button')[0].click());
  for (const [tag, js] of PAGES) { await p.evaluate(js); await look(tag); }
  await ctx.close(); return out;
}
(async () => {
  if (KINDS.length < 10) { console.log('errors only ' + KINDS.length + ' kinds of tasks found in features/missions.js'); process.exit(1); }
  const b = await chromium.launch(), todo = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(LOC); let total = 0;
  const lane = async () => { for (let l; (l = todo.shift());) { const f = await scan(b, l); total += f.size; for (const [t, tag] of f) console.log(`${l} [${tag}] ${t}`); console.log(`${l}: ${f.size} words out of place`); } };
  await Promise.all([lane(), lane(), lane(), lane()]); await b.close();
  console.log(total ? `errors ${total} words out of place` : 'errors none'); process.exitCode = total ? 1 : 0;
})();

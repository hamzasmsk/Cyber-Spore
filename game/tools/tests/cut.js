// Words that do not fit: opens every menu and tab in every language on a small phone (360 wide) with big numbers and lists
// the texts that end in "…" or run out of their box. A name may give way to a number beside it, but no word of ours should
// be cut on a common phone. Four languages again in a low PC window, where the letters are a size larger.
//   node tools/tests/cut.js [lang | pc-lang ...]
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../index.html');
const L = { tr: 'tr-TR', en: 'en-US', es: 'es-ES', pt: 'pt-BR', de: 'de-DE', fr: 'fr-FR', id: 'id-ID', ru: 'ru-RU' };
const MID = { money: 5e9, gems: 9900, stage: 14, sub: 3, kills: 0, best: 20, lv: { power: 60, speed: 40, money: 45 }, gun: 4, wbest: 6, team: 5, rebirths: 2, rp: 30, tut: { power: true } };
async function scan(b, key) {
  const pc = key.startsWith('pc-'), lang = key.replace('pc-', ''), found = new Map(), ctx = await b.newContext(pc ? { viewport: { width: 1536, height: 730 }, deviceScaleFactor: 1.25, locale: L[lang] } : { viewport: { width: 360, height: 700 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: L[lang] }), page = await ctx.newPage();
  page.on('pageerror', e => found.set('ERR ' + e.message, 'page'));
  await page.goto(URL); await page.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
  await page.evaluate(m => { const s = SS.save; Object.assign(s, JSON.parse(JSON.stringify(m))); s.login.last = SS.clock.dayStr(); SS.unlock.all(); SS.setupHeroes(); SS.forceEvent = true; }, MID);
  await page.waitForTimeout(900);
  const look = async tag => {
    const r = await page.evaluate(() => {
      const out = [];
      for (const e of document.querySelectorAll('#ui *, #bar *, #pTitle, #pBody *, .dlg-ov *, .pk-ov *')) {
        if (e.closest('.hidden,#toast,#banner,#bossCard,#evoTag,#stgName,#goal.mini,.dv-grid')) continue;
        const own = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()); if (!own) continue;
        const cs = getComputedStyle(e), r = e.getBoundingClientRect(); if (cs.visibility === 'hidden' || cs.display === 'none' || r.width < 2) continue;
        const t = e.textContent.trim().replace(/\s+/g, ' ').slice(0, 60);
        if (cs.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1 && !/auto|scroll/.test(cs.overflowX)) { out.push(`${t}  (${e.scrollWidth} > ${e.clientWidth}, .${[...e.classList].join('.') || e.tagName.toLowerCase()} in .${[...e.parentElement.classList].join('.')})`); continue; }
        // a label wider than the button or tile that holds it
        const p = e.closest('button,.v-tile,.s-tile'); if (p && p !== e) { const q = p.getBoundingClientRect(); if (r.left < q.left - 2 || r.right > q.right + 2) { if (!e.matches('.fb-tag,.dot') && !p.matches('.side .sbtn,.medal')) out.push(`${t}  (sticks out of .${[...p.classList].join('.')} by ${Math.round(Math.max(q.left - r.left, r.right - q.right))})`); } }
      }
      return out;
    });
    r.forEach(t => { if (!found.has(t)) found.set(t, tag); });
  };
  const go = async (tag, js) => { await page.evaluate(js); await page.waitForTimeout(260); await look(tag); };
  await look('battle');
  for (const k of ['guns', 'team', 'rebirth', 'village', 'shop', 'skins', 'pass', 'daily', 'boosts', 'missions', 'mine', 'surv', 'tower', 'piggy', 'ach', 'dex', 'rank', 'map', 'settings']) {
    const ok = await page.evaluate(k => {
      SS.closePanel(); const q = { village: '#villageBtn', shop: '#shopBtn', skins: '#skinBtn', pass: '#passBtn', daily: '#dailyBtn', boosts: '#boostBtn', missions: '#missionsBtn', mine: '#mineBtn', piggy: '#piggyBtn', dex: '#dexBtn', settings: '#settingsTop' }[k];
      if (k === 'surv') SS.survival.open(); else if (k === 'tower') SS.tower.open(); else if (k === 'ach') SS.ach.open(); else if (k === 'rank') SS.ranking.open(); else if (k === 'map') SS.journey.openMap(); else { const e = q ? document.querySelector(q) : document.querySelector(`[data-open="${k}"]`); if (!e) return false; e.click(); }
      return !document.getElementById('panel').classList.contains('hidden');
    }, k);
    if (!ok) { found.set(`menu ${k} did not open`, k); continue; }
    await page.waitForTimeout(260); await look(k);
    const n = await page.evaluate(() => document.querySelectorAll('#pBody .dex-tabs:not(.pair-tabs) button, #pBody .tabs button').length);
    for (let i = 0; i < n; i++) { await page.evaluate(i => { const t = document.querySelectorAll('#pBody .dex-tabs:not(.pair-tabs) button, #pBody .tabs button')[i]; if (t) t.click(); }, i); await page.waitForTimeout(220); await look(`${k} tab ${i + 1}`); }
  }
  await go('charms', () => { SS.closePanel(); SS.charms && SS.charms.open(); });
  await go('soul tree', () => { SS.closePanel(); SS.PANELS.rebirth('t'); });
  await go('festival', () => { SS.closePanel(); SS.events && SS.events.open(); });
  await go('ask', () => { SS.closePanel(); SS.ask({ title: 'Oyundan çıkılsın mı?', text: 'Takımın sen yokken de savaşmaya devam eder.', ok: 'ÇIK', color: 'red', icon: 'ic_team' }); });
  await page.evaluate(() => { const d = document.querySelector('.dlg-ov'); if (d) d.shut(); });
  await go('cards', () => { SS.perks && SS.perks.offer && SS.perks.offer(); });
  await ctx.close(); return found;
}
(async () => {
  const b = await chromium.launch(), todo = process.argv.slice(2).length ? process.argv.slice(2) : [...Object.keys(L), 'pc-tr', 'pc-de', 'pc-ru', 'pc-fr']; let total = 0;
  const lane = async () => { for (let l; (l = todo.shift());) { const f = await scan(b, l); total += f.size; for (const [t, tag] of f) console.log(`${l} [${tag}] ${t}`); console.log(`${l}: ${f.size} cut`); } };
  await Promise.all([lane(), lane(), lane(), lane(), lane(), lane()]);
  console.log(total ? `errors ${total} cut texts` : 'errors none'); await b.close();
})();

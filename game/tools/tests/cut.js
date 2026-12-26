// Words that do not fit: opens every menu and tab in every language on a small phone (360 wide) with big numbers and lists
// the texts that end in "…" or run out of their box. A name may give way to a number beside it, but no word of ours should
// be cut on a common phone. Four languages again in a low PC window, where the letters are a size larger. Nothing may stand
// outside the screen either: in December 2026 two long button labels pushed the third skill card off it in five languages.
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
  // pages slide in from the side: measured once they stand (on a busy computer a fixed wait caught them on their way)
  const still = () => page.waitForFunction(() => !document.getAnimations().some(a => a.playState === 'running' && a.effect && a.effect.getComputedTiming().endTime < 1500 && a.effect.target && a.effect.target.closest('#panel,.pk-ov,.ko-card,.mz-ov,.ch-ov')), null, { timeout: 4000 }).catch(() => {});
  const look = async tag => {
    await still();
    const measure = () => page.evaluate(() => {
      const out = [], U = document.getElementById('ui').getBoundingClientRect();
      for (const e of document.querySelectorAll('.btn,.pk-card,.pk-title,.row-card,.sh-cell,.sh-info,.ko-card,.mz-box,.ch-box,.ch-item,.un-card,.big-num,h4,.dex-tabs,.sub-tabs button,.cab-info,.cab-info>b,.cab-t,.of-win,.of-say,.bo-card,.rl-prize')) {
        if (e.closest('.hidden,.dv-grid') || getComputedStyle(e).visibility === 'hidden') continue; const r = e.getBoundingClientRect(); if (r.width < 2) continue;
        const tall = e.matches('.ko-card,.mz-box,.ch-box') && (r.top < -1 || r.bottom > innerHeight + 1);
        if (r.left < U.left - 5 || r.right > U.right + 5 || tall) out.push(`${e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)}  (outside the screen: ${Math.round(r.left - U.left)}..${Math.round(r.right - U.left)} of ${Math.round(U.width)}${tall ? `, ${Math.round(r.top)}..${Math.round(r.bottom)} of ${innerHeight} high` : ''}, .${[...e.classList].join('.')})`);
      }
      for (const e of document.querySelectorAll('#ui *, #bar *, #pTitle, #pBody *, .dlg-ov *, .pk-ov *, .ko-card *, .mz-ov *')) {
        if (e.closest('.hidden,#toast,#banner,#bossCard,#evoTag,#stgName,#goal.mini,.dv-grid')) continue;
        const own = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()); if (!own) continue;
        const cs = getComputedStyle(e), r = e.getBoundingClientRect(); if (cs.visibility === 'hidden' || cs.display === 'none' || r.width < 2) continue;
        const t = e.textContent.trim().replace(/\s+/g, ' ').slice(0, 60);
        if (cs.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1 && !/auto|scroll/.test(cs.overflowX)) { out.push(`${t}  (${e.scrollWidth} > ${e.clientWidth}, .${[...e.classList].join('.') || e.tagName.toLowerCase()} in .${[...e.parentElement.classList].join('.')})`); continue; }
        // a label wider than the button or tile that holds it
        const p = e.closest('button,.v-tile,.sh-cell'); if (p && p !== e) { const q = p.getBoundingClientRect(); if (r.left < q.left - 2 || r.right > q.right + 2) { if (!e.matches('.fb-tag,.dot') && !p.matches('.side .sbtn,.medal')) out.push(`${t}  (sticks out of .${[...p.classList].join('.')} by ${Math.round(Math.max(q.left - r.left, r.right - q.right))})`); } }
      }
      return out;
    });
    // what it finds is measured once more when all is at rest: the fight goes on meanwhile, and a card that popped up by
    // itself between the wait and the look was a few pixels wider for that moment
    let r = await measure(); if (r.length) { await page.waitForTimeout(450); await still(); const again = new Set(await measure()); r = r.filter(t => again.has(t)); }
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
  await page.evaluate(() => { SS.perks && SS.perks.offer && SS.perks.offer(); }); await page.waitForTimeout(800); await look('cards');   // once they have been dealt
  // what comes by itself: knocked out, the clock ran out, welcome back, an offer, too few gems, a chest
  await go('knocked out', () => { document.querySelectorAll('.pk-ov').forEach(x => x.remove()); SS.R.slowmo = false; SS.R.boss = null; SS.closePanel(); SS.save.sub = 3; SS.R.sq.ko = 0; SS.knockout(); });
  await go('time is up', () => { document.querySelectorAll('.ko-card').forEach(x => x.remove()); SS.R.sq.ko = 0; SS.save.inv = { star: 1, ticket: 3 }; SS.mon.offerContinue(() => {}); });
  await go('welcome back', () => { SS.closePanel(); SS.save.rate = 1e6; SS.save.mine.stored = 12; SS.offlineReward(14 * 3600); });
  await go('offer', () => { SS.closePanel(); SS.mon.offerOpen('ss_rebirth_pack', { title: 'Doğuş Paketi', img: 'ic_rebirth.png' }); });
  await go('few gems', () => { SS.closePanel(); SS.shop.need(1240); });
  await page.evaluate(() => { const d = document.querySelector('.dlg-ov'); if (d) d.shut(); });
  await go('chest', () => { SS.chest([{ icon: 'gem', label: '40 elmas' }, { icon: 'ic_amulet', label: 'Tılsım Sv.2' }, { icon: 'ic_scroll', label: '4 parşömen' }], 'Haftalık sandık'); document.querySelector('.ch-chest').click(); });
  await page.waitForTimeout(1800); await look('chest open');
  await ctx.close(); return found;
}
(async () => {
  const b = await chromium.launch(), todo = process.argv.slice(2).length ? process.argv.slice(2) : [...Object.keys(L), 'pc-tr', 'pc-de', 'pc-ru', 'pc-fr']; let total = 0;
  const lane = async () => { for (let l; (l = todo.shift());) { const f = await scan(b, l); total += f.size; for (const [t, tag] of f) console.log(`${l} [${tag}] ${t}`); console.log(`${l}: ${f.size} cut`); } };
  await Promise.all([lane(), lane(), lane(), lane(), lane(), lane()]);
  console.log(total ? `errors ${total} cut texts` : 'errors none'); await b.close();
})();

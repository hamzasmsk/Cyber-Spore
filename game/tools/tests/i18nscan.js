// Every language except Turkish: open every panel/tab/overlay and list visible text that is still Turkish (and, for the
// languages translated from English, text still in English although the language has its own word for it).
//   node tools/tests/i18nscan.js            all languages
//   node tools/tests/i18nscan.js de ru      only some
// Each language starts on a fresh phone whose system language is that one (the game picks it by itself).
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../index.html');
const MID = { money: 5e9, gems: 900, stage: 14, sub: 3, kills: 0, best: 20, lv: { power: 60, speed: 40, money: 45 }, gun: 4, wbest: 6, team: 5, rebirths: 2, rp: 30, tut: { power: true } };
const LOCALES = { en: 'en-US', es: 'es-ES', pt: 'pt-BR', de: 'de-DE', fr: 'fr-FR', id: 'id-ID', ru: 'ru-RU' };
// Turkish: letters only Turkish uses (ç, ö, ü are fine in French, German, Portuguese), Turkish units after a number and common words
// a Turkish word must stand alone: not after or before another letter of any alphabet (\b only knows a-z, so the
// "ve" at the end of French "relève" counted as Turkish "ve")
const W0 = '(?<![\\p{L}\\p{M}])', W1 = '(?![\\p{L}\\p{M}])';
const TR_EN = new RegExp(`[çğıöşüÇĞİÖŞÜ]|\\d(?:sa|dk|sn|Mr)${W1}|${W0}(ve|ile|bir|için|düşman|elmas|altın|bölüm|kat|sn|dk|sa|gün|kalan|hasar|takım|yeni|ilk|her|kez|seviye)${W1}`, 'iu');
const TR_ANY = new RegExp(`[ğıĞİşŞ]|\\d(?:sa|dk|sn|Mr)${W1}|${W0}(ve|ile|bir|için|düşman|elmas|altın|bölüm|kalan|hasar|takım|yeni|seviye|gün)${W1}`, 'iu');
async function scan(b, lang) {
  const found = new Map();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: LOCALES[lang] });
  const page = await ctx.newPage();
  page.on('pageerror', e => found.set('ERR ' + e.message, 'pageerror'));
  await page.goto(URL); await page.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
  const got = await page.evaluate(() => SS.lang);
  if (got !== lang) found.set(`the game picked "${got}" on a ${lang} phone`, 'language');
  await page.evaluate(m => { const s = SS.save, d = new Date(); Object.assign(s, JSON.parse(JSON.stringify(m))); s.login.last = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; SS.unlock.all(); SS.setupHeroes(); SS.forceEvent = true; }, MID);
  await page.waitForTimeout(1500);
  const grab = async tag => {
    const r = await page.evaluate(([src, lang]) => {
      const re = new RegExp(src, 'iu'), out = [];
      // English texts this language translates differently (a leftover here means a text slipped past the translator)
      const L = window.SS_LANG && SS_LANG[lang], own = new Set(L ? Object.values(L.t) : []);   // a word this language itself uses (German Level) is fine
      const eng = new Set(L ? Object.entries(L.t).filter(([k, v]) => k !== v && !own.has(k) && /[a-z]{3}/i.test(k)).map(([k]) => k) : []);
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) {
        const p = n.parentElement; if (!p || p.closest('script,style,.dv-grid,.dv-h,.hidden,.lg-grid')) continue;
        const t = n.data.trim(); if (!t || /Dil \/ Language/.test(t)) continue;
        if (re.test(t)) out.push(t); else if (eng.has(t)) out.push('EN: ' + t);
      }
      return out;
    }, [(lang === 'en' ? TR_EN : TR_ANY).source, lang]);
    r.forEach(t => { if (!found.has(t)) found.set(t, tag); });
  };
  await grab('hud');
  const ids = await page.evaluate(() => [...document.querySelectorAll('.sbtn,[data-open],#settingsTop')].map(e => e.id || e.dataset.open).filter(Boolean));
  for (const id of [...new Set(ids)]) {
    await page.evaluate(id => { SS.closePanel(); const e = document.getElementById(id) || document.querySelector(`[data-open="${id}"]`); e && e.click(); }, id);
    await page.waitForTimeout(300); await grab(id);
    // click every tab-like button inside the panel once
    const n = await page.evaluate(() => document.querySelectorAll('#pBody .dex-tabs button, #pBody .hub-tabs button, #pBody .tabs button, #pBody .sub-tabs button').length);
    for (let i = 0; i < n; i++) { await page.evaluate(([id, i]) => { SS.closePanel(); const e = document.getElementById(id) || document.querySelector(`[data-open="${id}"]`); e && e.click(); const t = document.querySelectorAll('#pBody .dex-tabs button, #pBody .hub-tabs button, #pBody .tabs button, #pBody .sub-tabs button')[i]; t && t.click(); }, [id, i]); await page.waitForTimeout(250); await grab(id + ' tab' + i); }
  }
  await page.evaluate(() => { SS.closePanel(); SS.events && SS.events.open(); }); await page.waitForTimeout(300); await grab('events');
  await page.evaluate(() => { SS.closePanel(); SS.tree && SS.tree.open && SS.tree.open(); }); await page.waitForTimeout(300); await grab('tree');
  await page.evaluate(() => { SS.closePanel(); SS.perks && SS.perks.offer && SS.perks.offer(); }); await page.waitForTimeout(600); await grab('perks');
  await page.evaluate(() => { document.querySelectorAll('.pk-ov').forEach(x => x.remove()); SS.R.paused = false; SS.chest && SS.chest([{ icon: 'gem', label: '5 elmas' }], 'Boss sandığı'); }); await page.waitForTimeout(2500); await grab('chest');
  await page.evaluate(() => { document.querySelectorAll('.ch-ov').forEach(x => x.remove()); SS.R.paused = false; SS.offlineReward && SS.offlineReward(3600); }); await page.waitForTimeout(800); await grab('offline');
  // transient cards: knockout, boss time-out continue, boss reward
  await page.evaluate(() => { document.querySelectorAll('.ch-ov,.mz-card,.ko-card').forEach(x => x.remove()); SS.closePanel(); SS.R.paused = false; SS.save.sub = 3; SS.knockout(); }); await page.waitForTimeout(700); await grab('ko');
  await page.evaluate(() => { document.querySelectorAll('.ko-card').forEach(x => x.remove()); SS.mon && SS.mon.offerContinue(() => {}); }); await page.waitForTimeout(500); await grab('continue');
  await page.evaluate(() => { SS.closePanel(); SS.save.inv = SS.save.inv || {}; SS.save.inv.ticket = 2; SS.mon && SS.mon.offerContinue(() => {}); }); await page.waitForTimeout(500); await grab('continue-ticket');
  await page.evaluate(() => { SS.closePanel(); SS.mon && SS.mon.bossReward(5, 5); }); await page.waitForTimeout(800); await grab('bossReward');
  await ctx.close();
  return found;
}
(async () => {
  const pick = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(LOCALES);
  const b = await chromium.launch(); let total = 0;
  // four languages at a time: most of a scan is waiting for a menu to settle
  const todo = [...pick], one = async () => {
    for (let lang; (lang = todo.shift());) {
      const found = await scan(b, lang); total += found.size;
      for (const [t, tag] of found) console.log(`${lang} [${tag}] ${t}`);
      console.log(`${lang}: ${found.size} untranslated`);
    }
  };
  await Promise.all([one(), one(), one(), one()]);
  console.log('TOTAL', total); console.log(total ? `errors ${total} untranslated` : 'errors none');
  await b.close();
})();

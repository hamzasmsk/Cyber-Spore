// Big windows (a PC browser): the game sits in a centred portrait column and, when the window is tall enough, the
// HUD and panels are drawn at phone size and zoomed up (html.col.uiz). The HUD, its side buttons and an open panel
// must stay inside the column the canvas fills (they once kept the full column width before the zoom and ran ~60%
// past it).
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const OUT = path.resolve(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const URL = 'file://' + path.resolve(__dirname, '../../index.html');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  for (const [w, h] of [[2552, 1263], [1920, 969], [1366, 657], [1024, 1366]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: 'tr-TR' });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(`${w}x${h}: ${e.message}`));
    await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
    await p.evaluate(() => { const d = new Date(); Object.assign(SS.save, { stage: 18, best: 18, team: 3 }); SS.save.login.last = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; SS.unlock.all(); SS.closePanel(); });
    await p.waitForTimeout(800);
    await p.evaluate(() => SS.PANELS.rebirth()); await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const x = q => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, r: b.right }; };
      return { cls: document.documentElement.className, c: x('#c'), parts: { ui: x('#ui'), top: x('#ui .top'), cards: x('#ui .cards'), left: x('#ui .side.left'), right: x('#ui .side.right'), panel: x('#panel .panel') } };
    });
    for (const [k, v] of Object.entries(r.parts)) {
      if (!v) continue;
      const slack = k === 'panel' ? 24 : 2;   // a panel may be a little wider than a narrow column
      ok(v.l >= r.c.l - slack && v.r <= r.c.r + slack, `${w}x${h} (${r.cls}): ${k} ${Math.round(v.l)}-${Math.round(v.r)} outside the column ${Math.round(r.c.l)}-${Math.round(r.c.r)}`);
    }
    if (w === 1920) await p.screenshot({ path: path.join(OUT, 'desktop-1920.png') });
    await ctx.close();
  }
  // pictures have their final size from the start: a page nobody resizes looks like one that was (the captain's portrait
  // was measured before the sizes were set and stayed half as large on a PC)
  await Promise.all([[2552, 1263, 1], [390, 844, 3], [412, 915, 2.625]].map(async ([w, h, d]) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, locale: 'tr-TR' }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(`${w}x${h}: ${e.message}`));
    await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0); await p.waitForTimeout(700);
    const sizes = () => p.evaluate(() => [...document.querySelectorAll('.me img,.wallet img,.nav img,.medal img,.lbl img,.cost img')].filter(e => e.offsetWidth).map(e => (e.id || e.src.split('/').pop()) + ' ' + e.offsetWidth));
    const before = await sizes(); await p.evaluate(() => dispatchEvent(new Event('resize'))); await p.waitForTimeout(400); const after = await sizes();
    ok(before.length > 8 && before.join() === after.join(), `${w}x${h}: pictures change size with the first resize: ${before.filter((x, i) => x !== after[i]).join(', ')} -> ${after.filter((x, i) => x !== before[i]).join(', ')}`);
    await ctx.close();
  }));
  // every picture of every menu is enlarged by a whole number of device pixels, and so are the letters: anything else is drawn uneven
  await Promise.all([[2552, 1216, 1], [1536, 730, 1.25], [1920, 945, 1], [412, 915, 2.625], [390, 844, 3], [360, 640, 2], [360, 800, 3]].map(async ([w, h, d]) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, locale: 'tr-TR' }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(`${w}x${h}: ${e.message}`));
    await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
    await p.evaluate(() => { Object.assign(SS.save, { stage: 18, best: 20, team: 4, gems: 900, rebirths: 2 }); SS.save.login.last = SS.clock.dayStr(); SS.unlock.all(); SS.closePanel(); });
    const bad = new Set();
    for (const [n, js] of [['battle', ''], ['guns', "SS.nav.go('guns')"], ['team', "SS.nav.go('team')"], ['costumes', "document.getElementById('skinBtn').click()"], ['shop', "SS.shop.open('deals')"], ['gems', "SS.shop.open('gems')"], ['quests', 'SS.missions.open()'], ['map', 'SS.journey.openMap()'], ['tower', 'SS.tower.open()'], ['awards', 'SS.ach.open()'], ['daily', "document.getElementById('dailyBtn').click()"], ['pass', "document.getElementById('passBtn').click()"], ['tree', "SS.PANELS.rebirth('t')"], ['knocked out', 'SS.closePanel();SS.save.sub=3;SS.knockout()'], ['title', "SS.banner('YENİDEN DOĞDUN!','x3','win')"], ['long title', "SS.banner('10. KAT GEÇİLDİ!','x','win')"], ['settings', 'SS.settings.open()']]) {
      await p.evaluate(j => { eval(j); }, js); await p.waitForTimeout(420);
      for (const x of await p.evaluate(() => {
        const uz = document.documentElement.classList.contains('uiz') ? parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--uiz')) : 1, out = [];
        for (const im of document.querySelectorAll('#ui img,#bar img,#panel img,.ko-card img')) { if (!im.offsetWidth || !im.naturalWidth) continue; const f = /\/kit\//.test(im.src) ? 1 : /\/(face|mon|boss|wi|wb)_/.test(im.src) ? 3 : /lever/.test(im.src) ? 2 : 4, k = parseFloat(getComputedStyle(im).width) * uz * devicePixelRatio / (im.naturalWidth / f); if (Math.abs(k - Math.round(k)) > 0.04) out.push(im.src.split('/').pop() + ' x' + k.toFixed(2)); }
        // the ink edge of the letters is never wider than one pixel of the letters: a wider one leaves a gap between them
        for (const e of document.querySelectorAll('#ui *,#bar *,#panel *,.ko-card *')) { if (!e.offsetWidth || ![...e.childNodes].some(x => x.nodeType === 3 && x.nodeValue.trim())) continue; const cs = getComputedStyle(e), px = parseFloat(cs.fontSize) * uz * devicePixelRatio / 10; if (cs.visibility !== 'hidden' && !e.closest('.hidden') && Math.abs(px - Math.round(px)) > 0.05) out.push(`letters ${px.toFixed(2)} pixels to one: ${e.textContent.trim().slice(0, 14)}`); const m = /\) (-?[\d.]+)px 0px 0px/.exec(cs.textShadow); if (m && Math.abs(+m[1]) > parseFloat(cs.fontSize) / 10 + 0.06) out.push(`edge ${m[1]} on letters of ${cs.fontSize}: ${e.textContent.trim().slice(0, 12)}`); }
        return out; })) bad.add(`${n}: ${x}`);
    }
    ok(!bad.size, `${w}x${h}@${d}: ${bad.size} pictures or letters not on whole pixels: ${[...bad].slice(0, 8).join(', ')}`); await ctx.close();
  }));
  // the notes ("Yeni yoldaş: …") stand between the side buttons as well, on every screen scale: the buttons are measured in art
  // pixels and grow with them, a fixed margin did not (their first and last letter lay on the frames at 2.75 and 1.75)
  await Promise.all([[393, 851, 2.75, 'tr-TR'], [411, 731, 1.75, 'tr-TR'], [320, 658, 2.25, 'ru-RU'], [360, 640, 2, 'de-DE'], [1536, 730, 1.25, 'de-DE']].map(async ([w, h, d, locale]) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, locale }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(`${w}x${h}: ${e.message}`));
    await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
    const bad = await p.evaluate(async () => {
      SS.save.login.last = SS.clock.dayStr(); Object.assign(SS.save, { stage: 17, best: 17, team: 3 }); SS.setupHeroes(); SS.unlock.all(); SS.closePanel(); SS.R.paused = true;
      const wait = ms => new Promise(r => setTimeout(r, ms)), t = document.getElementById('toast'), out = [], u = 2 * parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) * (SS.uz || 1); await wait(900);
      const near = [...document.querySelectorAll('.side .sbtn,.side .sbtn>span')].filter(e => e.offsetWidth).map(e => { const r = e.getBoundingClientRect(), k = e.matches('.sbtn') ? u : 0; return { n: e.textContent.trim(), l: r.left - k, r: r.right + k, t: r.top - k, b: r.bottom + k }; });
      for (const text of ['Yeni yoldaş: Kelebek! (Kostüm panelinde)', 'Şifacı: yanındakileri iyileştirir, önce onu vur!', 'Kalkanlı düşman: delen ve patlayan silahlar kalkanı aşar', 'Can biterse bir aşama geri düşersin: güçlen ya da parmağınla kaç!', 'Boss üzerindeki hedefe dokun: büyük hasar!']) {
        t.textContent = ''; SS.toast(text); for (let i = 0; i < 80 && !t.textContent; i++) await wait(50);
        const q = document.createRange(); q.selectNodeContents(t); const ink = [...q.getClientRects()].filter(r => r.width > 1); if (!ink.length) out.push('not shown: ' + text);
        for (const r of ink) for (const s of near) if (r.left < s.r && r.right > s.l && r.top < s.b && r.bottom > s.t) out.push(`«${t.textContent.slice(0, 24)}» on ${s.n}`);
      }
      return near.length > 2 ? out : ['no side buttons']; });
    ok(!bad.length, `${w}x${h}@${d} ${locale}: a note between the side buttons: ${bad.length} (${bad.slice(0, 4).join(', ')})`); await ctx.close();
  }));
  // what a boss says stands between the side buttons and inside the column, its point at the boss (on a PC it was placed without
  // the enlargement, and in the other languages measured before its sentence was translated: it lay over the Boost button)
  await Promise.all([[2552, 1263, 1, 'tr-TR'], [390, 664, 3, 'de-DE'], [360, 640, 2, 'ru-RU']].map(async ([w, h, d, locale]) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, locale }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(`${w}x${h}: ${e.message}`));
    await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && SS.story);
    const bad = await p.evaluate(async () => {
      SS.save.login.last = SS.clock.dayStr(); Object.assign(SS.save, { stage: 17, best: 17, team: 3 }); SS.setupHeroes(); SS.unlock.all(); SS.closePanel(); SS.save.sub = SS.SUBS; SS.save.bossReady = true; SS.startBoss(); SS.R.paused = true;
      const wait = ms => new Promise(r => setTimeout(r, ms)), q = e => e.getBoundingClientRect(), out = [], B = SS.R.boss, y = B.y; await wait(900);
      for (const key of Object.keys(SS.story.SAYS)) for (const dx of [-60, 0, 60]) {
        const s = { key, x: SS.W / 2 + dx * SS.U, y: y - 120, dying: true }; SS.R.boss = s; SS.story.say(s, 0, 9000, 0); await wait(16); await new Promise(r => requestAnimationFrame(r)); SS.R.boss = B;
        const e = [...document.querySelectorAll('.bs-say')].pop(); if (!e) { out.push(key + ' silent'); continue; } const z = q(e), c = q(document.getElementById('c'));
        if (z.left < c.left || z.right > c.right) out.push(key + ' out of the column');
        if ([...document.querySelectorAll('.side .sbtn,.side .sbtn>span')].some(x => { const t = q(x); return t.width && z.left < t.right && z.right > t.left && z.top < t.bottom && z.bottom > t.top; })) out.push(key + ' over a button');
      }
      return out; });
    ok(!bad.length, `${w}x${h} ${locale}: a boss's words: ${bad.length} (${bad.slice(0, 4).join(', ')})`); await ctx.close();
  }));
  console.log(fail.length ? 'FAIL ' + fail.join(' | ') : 'all checks passed');
  console.log(errs.length || fail.length ? 'errors ' + [...fail, ...errs].join(' ; ') : 'errors none');
  await b.close();
  process.exit(fail.length || errs.length ? 1 : 0);
})();

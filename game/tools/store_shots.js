// Store screenshots from the real game: node tools/store_shots.js
// 1. plays the real game and captures 8 moments in each of the 8 languages (1080x1920, the phone screen itself);
// 2. puts each capture into a marketing frame (tools/store_frame.js: headline, themed background, the game's own
//    sprites) and writes store/screenshots/<lang>/1-8.png (1080x1920, 9:16).
//   node tools/store_shots.js [lang ...]      (default: all languages)
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const { compose } = require('./store_frame');
// STORE_RAW=<dir>: keep the raw captures there and reuse them (to work on the frames without replaying the game)
const KEEP = process.env.STORE_RAW, TMP = KEEP ? path.resolve(KEEP) : fs.mkdtempSync(path.join(os.tmpdir(), 'store-shots-')), SPR = path.join(TMP, 'sprites');
const LOC = { tr: 'tr-TR', en: 'en-US', es: 'es-ES', pt: 'pt-BR', de: 'de-DE', fr: 'fr-FR', id: 'id-ID', ru: 'ru-RU' };
const LANGS = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(LOC);
const HAVE = KEEP && LANGS.every(l => fs.existsSync(path.join(TMP, l, '8.png')));
const PY = process.platform === 'win32' ? ['py', ['-3.12']] : ['python3', []];
execFileSync(PY[0], [...PY[1], path.join(__dirname, 'store_sprites.py'), SPR], { cwd: __dirname, stdio: 'inherit' });
const URL = 'file://' + path.resolve(__dirname, '../index.html');
// green Bambu Vadisi (region 1: stages 1-5) with readable numbers; the best record keeps every menu open
const BASE = { money: 4.2e9, gems: 4200, stage: 3, sub: 3, best: 40, lv: { power: 34, speed: 30, money: 40 }, gun: 14, wbest: 17, team: 5, rebirths: 4, rp: 40, tut: { power: true } };
(async () => {
  const b = await chromium.launch();
  for (const lang of HAVE ? [] : LANGS) {
    const raw = path.join(TMP, lang); fs.mkdirSync(raw, { recursive: true });
    const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, locale: LOC[lang], isMobile: true, hasTouch: true });
    // shots show the game itself: no ad badges or test purchase buttons (the ad-free build's look)
    await ctx.route('**/monetize.config.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.resolve(__dirname, '../monetize.config.js'), 'utf8').replace("mode: 'auto'", "mode: 'free'").replace('devTools: true', 'devTools: false') }));
    const p = await ctx.newPage();
    await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
    await p.evaluate(s => { const d = new Date(); Object.assign(SS.save, JSON.parse(JSON.stringify(s))); SS.save.login.last = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; SS.save.wstar[14] = 5; SS.unlock.all(); SS.setupHeroes(); SS.save.mon.offers.ss_starter = { shown: 1 }; SS.save.mon.offers.ss_neo_pack = { shown: 1 }; SS.save.wsSeen = 1;
      SS.save.tree.souls = 46; Object.assign(SS.save.tree.lv, { blade: 6, hand: 3, gold: 5, hunt: 2, body: 3 }); SS.save.tower.best = 14; }, BASE);
    const clean = () => p.evaluate(() => { SS.closePanel(); document.querySelectorAll('.un-card,.fl-card,.pk-ov,.ch-ov,.mz-ov,#toast').forEach(x => x.classList.contains('show') ? x.classList.remove('show') : x.id !== 'toast' && x.remove()); SS.R.paused = false; });
    const shot = async (i) => {   // the raw phone screen, without toasts and banners
      await p.evaluate(() => { if (!document.getElementById('shotCss')) { const st = document.createElement('style'); st.id = 'shotCss'; st.textContent = '#toast,#banner,#goal,#evoTag,.fl-card,.un-card{visibility:hidden!important}'; document.head.appendChild(st); } });
      await p.screenshot({ path: path.join(raw, `${i + 1}.png`) });
      await p.evaluate(() => { const c = document.getElementById('shotCss'); if (c) c.remove(); });
    };
    // gold pop-ups stacked at the top of the field read as clutter in a still: cleared right before a field shot
    const tidy = () => p.evaluate(() => { SS.R.noText = true; SS.R.txt.length = 0; });   // damage and gold numbers: a wall of digits in a still
    // each shot shows another of the painted regions; the numbers stay those of an early stage, so they can be read
    const land = i => p.evaluate(async i => { await SS.worldOf(i).done; SS.tour(i); }, i);
    // 1 horde: a real horde spread over the field, the squad in the middle of it
    await clean(); await p.waitForTimeout(1500);
    await p.evaluate(() => { const R = SS.R; R.horde = true; for (let i = 0; i < 46; i++) { SS.spawnEnemy('none'); const e = R.en[R.en.length - 1]; e.y = 150 + Math.random() * 260; e.x = 40 + Math.random() * (SS.W - 80); e.age = 1; e.maxHp = e.hp = SS.dmgPerShot() * 60; } /* tough enough to still be there for the still: the Legend weapon would clear a stage-3 horde in a blink */ });
    await p.waitForTimeout(650); await clean(); await tidy(); await p.waitForTimeout(250); await shot(0); await p.evaluate(() => { SS.R.noText = false; });
    // 2 boss + weak spot. The squad holds its fire for a moment and the last blasts are cleared: they covered the boss
    await land(4); await p.evaluate(() => SS.startBoss({ key: 'TenguRed', hp: SS.dmgPerShot() * 900, time: 99, sub: '' })); await p.waitForFunction(() => SS.R.boss && SS.R.boss.arrive >= 1 && SS.weakspot.spot, null, { timeout: 15000 });
    await p.evaluate(() => { SS.R.hold = setInterval(() => { for (const h of SS.R.heroes) h.fireT = Math.max(h.fireT, 0.4); SS.R.specT = 5; }, 30); }); await p.waitForTimeout(350);
    await p.waitForFunction(() => SS.weakspot.spot && SS.weakspot.spot.life > 0.7, null, { timeout: 9000 }); await p.evaluate(() => { const R = SS.R; for (const k of ['parts', 'specs', 'bolts', 'eb', 'txt', 'decals', 'swish']) R[k].length = 0; }); await p.waitForTimeout(90); await shot(1); await p.evaluate(() => { clearInterval(SS.R.hold); });
    await p.evaluate(() => { if (SS.R.boss) SS.bossWin(); }); await p.waitForTimeout(1500); await clean();
    // 3 perks: the choice of cards after a boss
    await land(1); await p.evaluate(() => { SS.perks.offer(); }); await p.waitForSelector('.pk-ov .pk-card', { timeout: 12000 }); await p.waitForTimeout(700); await shot(2);
    await p.evaluate(() => { const c = document.querySelector('.pk-ov .pk-card'); if (c) c.click(); }); await p.waitForTimeout(1500); await clean();
    // 4 weapons (Legend section)
    await land(2); await p.evaluate(() => SS.PANELS.guns()); await p.waitForTimeout(400); await p.evaluate(() => { const h = document.querySelector('#pBody .leg-sec'); if (h) h.scrollIntoView({ block: 'start' }); }); await p.waitForTimeout(200); await shot(3); await clean();
    // 5 the flurry (features/motion.js), held still in the middle of its cuts
    await land(3);
    await p.waitForTimeout(1200);
    await p.evaluate(() => { const R = SS.R; for (let i = 0; i < 40; i++) { SS.spawnEnemy('none'); const e = R.en[R.en.length - 1]; e.y = 170 + Math.random() * 210; e.x = 50 + Math.random() * (SS.W - 100); e.age = 1; e.maxHp = e.hp = SS.dmgPerShot() * 60; } });
    await p.waitForTimeout(400); await tidy();
    await p.evaluate(() => new Promise(r => { SS.motion.flurry(); const t0 = SS.R.t; const w = () => { if (SS.R.t - t0 > 0.33) { SS.R.timeScale = 0.0001; r(); } else requestAnimationFrame(w); }; w(); }));
    await shot(4); await p.evaluate(() => { SS.R.timeScale = 1; SS.R.noText = false; });
    // 6 soul tree
    await land(1); await p.evaluate(() => SS.PANELS.rebirth('t')); await p.waitForTimeout(400); await shot(5); await clean();
    // 7 tower
    await land(2); await p.evaluate(() => SS.tower && SS.tower.open()); await p.waitForTimeout(400); await p.evaluate(() => { document.getElementById('pBody').scrollTop = 0; }); await p.waitForTimeout(100); await shot(6); await clean();
    // 8 offline reward
    // (tMax is the newest time the game has seen: both go back 4 hours, or no time counts as away)
    await land(0); await p.evaluate(() => { SS.save.t = SS.save.tMax = Date.now() - 4 * 3600e3; SS.R.offOpen = false; SS.save.rate = SS.save.rate || 1e12; SS.offlineReward(); }); await p.waitForTimeout(700); await shot(7);
    await ctx.close();
  }
  for (const lang of LANGS) {
    const dir = path.resolve(__dirname, `../store/screenshots/${lang}`); fs.mkdirSync(dir, { recursive: true });
    for (let i = 0; i < 8; i++) await compose(b, { lang, i, raw: path.join(TMP, lang, `${i + 1}.png`), out: path.join(dir, `${i + 1}.png`), sprDir: SPR });
  }
  await b.close(); if (!KEEP) fs.rmSync(TMP, { recursive: true, force: true }); console.log('screenshots done');
})();

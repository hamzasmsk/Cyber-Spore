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
// the ten lands on one sheet, each with its name on the colour of its ground (the signs of Yolculuk, ui/pages.css)
async function lands(b, dir, names) {
  const T = { forest: '#4f9a3c', blossom: '#e88aae', grass: '#2f7f72', coast: '#3aa0b4', sand: '#c8623a', town: '#6a4fb0', snow: '#5f8fc4', swamp: '#6f8a2c', ash: '#8c2f3c', sky: '#4f86d0' }, at = f => 'file:///' + f.replace(/\\/g, '/'), F = n => at(path.resolve(__dirname, '../assets/fonts', n));
  const p = await (await b.newContext({ viewport: { width: 1080, height: 1920 } })).newPage(), page = path.join(dir, 'lands.html');
  fs.writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:S;font-weight:700;src:url(${F('shinobi-bold.woff2')})}body{margin:0;background:#10111c;display:grid;grid-template-columns:540px 540px;grid-auto-rows:384px;font:700 50px/1 S;color:#fff}div{position:relative;overflow:hidden;box-shadow:inset 0 0 0 3px #10111c}img{width:540px;height:384px;image-rendering:pixelated;display:block}b{position:absolute;left:3px;top:3px;padding:7px 16px 9px 26px;box-shadow:0 5px 0 #10111c,5px 0 0 #10111c;text-shadow:5px 0 #10111c,-5px 0 #10111c,0 5px #10111c,0 -5px #10111c,5px 5px #10111c}</style>${names.map(([n, g], i) => `<div><img src="land${i}.png"><b style="background:${T[g]}">${n}</b></div>`).join('')}`);
  await p.goto(at(page)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200); await p.screenshot({ path: path.join(dir, '3.png') }); await p.context().close(); fs.rmSync(page);
}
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
    await clean(); await land(1); await p.waitForTimeout(1500);
    // n monsters in a field, none on top of another, too tough to fall before the still; whole() = unhurt, the blasts gone
    const horde = (n, y, h, gap = 34) => p.evaluate(([n, y, h, gap]) => { SS.save.gun = 0; const at = []; for (let k = 0; at.length < n && k < 4000; k++) { const x = 30 + Math.random() * (SS.W - 60), q = y + Math.random() * h; if (at.every(a => Math.hypot(a[0] - x, (a[1] - q) * 1.15) > gap)) at.push([x, q]); } for (const [x, q] of at) { SS.spawnEnemy('none'); const e = SS.R.en[SS.R.en.length - 1]; e.x = x; e.y = q; e.age = 1; e.maxHp = e.hp = 1e30; e.vr = null; } }, [n, y, h, gap]);
    const whole = () => p.evaluate(() => { const R = SS.R; for (const e of R.en) e.hp = e.maxHp; for (const k of ['parts', 'specs', 'txt', 'decals', 'swish']) R[k].length = 0; });
    const still = on => p.evaluate(on => { clearInterval(window.STILL); if (on) window.STILL = setInterval(() => { SS.R.combo = Math.min(SS.R.combo, 40); SS.R.sq.vx = SS.R.sq.vy = 0; SS.R.sq.x = SS.W / 2; }, 16); }, on);   // no flurry over the picture, the squad in the middle
    await still(true); await p.evaluate(() => { SS.R.horde = true; }); await horde(34, 165, 250);
    await p.waitForTimeout(500); await clean(); await tidy(); await p.waitForTimeout(150); await whole(); await p.waitForTimeout(40); await shot(0); await p.evaluate(() => { SS.R.noText = false; });
    // 2 boss + weak spot. The squad holds its fire for a moment and the last blasts are cleared: they covered the boss
    await land(9); await p.evaluate(() => SS.startBoss({ key: 'Ryu', hp: SS.dmgPerShot() * 900, time: 99, sub: '' })); await p.waitForFunction(() => SS.R.boss && SS.R.boss.arrive >= 1 && SS.weakspot.spot, null, { timeout: 15000 });
    await p.evaluate(() => { SS.R.hold = setInterval(() => { for (const h of SS.R.heroes) h.fireT = Math.max(h.fireT, 0.4); SS.R.specT = 5; }, 30); }); await p.waitForTimeout(350);
    // a fresh mark of the weak spot on the head, the boss neither hurt nor about to strike (both redden him); then the game stands still
    await p.waitForFunction(() => { const s = SS.weakspot.spot, b = SS.R.boss; const good = s && b && s.life > 1.1 && Math.abs(s.ox) < 26 && !(b.tele > 0) && !(b.flash > 0) && !b.rage && !b.leap && !b.dash && !b.mv && !b.act; if (s && !good) s.life = Math.min(s.life, 0.01); return good; }, null, { timeout: 40000, polling: 40 }); await p.evaluate(() => { const R = SS.R; for (const k of ['parts', 'specs', 'bolts', 'eb', 'txt', 'decals', 'swish']) R[k].length = 0; document.querySelectorAll('.bs-say').forEach(e => e.classList.remove('on')); }); await p.waitForTimeout(90); await p.evaluate(() => { SS.R.timeScale = 0.0001; }); await p.waitForTimeout(90); await shot(1); await p.evaluate(() => { SS.R.timeScale = 1; clearInterval(SS.R.hold); });
    await p.evaluate(() => { if (SS.R.boss) SS.bossWin(); }); await p.waitForTimeout(1500); await clean();
    // 3 the ten lands: the middle of the field in each of them, two beside each other, at half size (whole pixels)
    const names = [];
    for (let i = 0; i < 10; i++) {
      await land(i); await clean(); await p.waitForTimeout(500); await horde(8, 215, 110, 40); await p.waitForTimeout(350); await tidy(); await whole();
      await p.evaluate(() => { document.getElementById('ui').style.visibility = document.getElementById('bar').style.visibility = 'hidden'; }); await p.waitForTimeout(80);
      await p.screenshot({ path: path.join(raw, `land${i}.png`), clip: { x: 0, y: 190, width: 360, height: 256 } }); names.push(await p.evaluate(i => [SS.t(SS.BIOMES[i].name), SS.BIOMES[i].ground], i));
      await p.evaluate(() => { document.getElementById('ui').style.visibility = document.getElementById('bar').style.visibility = ''; SS.R.noText = false; });
    }
    await lands(b, raw, names);
    await still(false);
    // 4 perks: the choice of cards after a boss, three of the finest
    await land(5); await p.evaluate(() => { const P = SS.perks.PERKS, all = P.slice(); P.splice(0, P.length, ...['storm', 'maneki', 'bubble'].map(k => all.find(p => p.id === k))); SS.perks.offer(); P.splice(0, P.length, ...all); }); await p.waitForSelector('.pk-ov .pk-card', { timeout: 12000 }); await p.waitForTimeout(700); await shot(3);
    await p.evaluate(() => { const c = document.querySelector('.pk-ov .pk-card'); if (c) c.click(); }); await p.waitForTimeout(1500); await clean(); await p.evaluate(() => { SS.save.perks = {}; });   // the later pictures show the plain squad
    // 5 the flurry (features/motion.js), held still in the middle of its cuts
    await land(3); await p.waitForTimeout(1200); await horde(30, 180, 210); await p.waitForTimeout(300); await tidy(); await whole();
    await p.evaluate(() => new Promise(r => { SS.motion.flurry(); SS.R.timeScale = 0.3; const t0 = SS.R.t; const w = () => { if (SS.R.t - t0 > 0.33) { SS.R.timeScale = 0.0001; SS.R.coins.length = Math.min(SS.R.coins.length, 5); r(); } else requestAnimationFrame(w); }; w(); }));
    await shot(4); await p.evaluate(() => { SS.R.timeScale = 1; SS.R.noText = false; });
    // 6 the weapons: a legend on its shelf, thrown on the range
    await land(8); await p.evaluate(() => SS.PANELS.guns(14)); await p.waitForTimeout(1250); await shot(5); await clean();
    // 7 the costumes, standing still and facing us (a panda from behind is a sheep)
    await p.evaluate(() => { SS.skins.SKINS.forEach((s, i) => { if (i < 17 || i % 2) SS.save.skins.owned[s.id] = true; }); }); await land(6); await p.emulateMedia({ reducedMotion: 'reduce' }); await p.evaluate(() => document.querySelector('#skinBtn').click()); await p.waitForTimeout(600); await p.evaluate(() => { const c = document.querySelector('#pBody .cab-n[data-id="KnightGold"]') || document.querySelectorAll('#pBody .cab-n')[7]; if (c) c.click(); }); await p.waitForTimeout(500); await p.evaluate(() => { const B = document.getElementById('pBody'), s = B.querySelector('.cab-stage'); B.scrollTop = s ? s.offsetTop - 6 : 0; }); await p.waitForTimeout(200); await shot(6); await p.emulateMedia({ reducedMotion: null }); await clean();
    // 8 the village
    await land(0); await p.evaluate(() => document.querySelector('#villageBtn').click()); await p.waitForTimeout(900); await shot(7);
    await ctx.close();
  }
  for (const lang of LANGS) {
    const dir = path.resolve(__dirname, `../store/screenshots/${lang}`); fs.mkdirSync(dir, { recursive: true });
    for (let i = 0; i < 8; i++) await compose(b, { lang, i, raw: path.join(TMP, lang, `${i + 1}.png`), out: path.join(dir, `${i + 1}.png`), sprDir: SPR });
  }
  await b.close(); if (!KEEP) fs.rmSync(TMP, { recursive: true, force: true }); console.log('screenshots done');
})();

// Store / social video: node tools/trailer.js [tr|en] [out.mp4]
// Plays scripted scenes of the real game (ad-free build settings, no toasts or tutorial bubbles) in a 360x640 phone
// view, records it at 60 fps through the DevTools screencast, adds big captions in the game's own font and an end card,
// and encodes a 1080x1920 (9:16) H.264 file with ffmpeg (pixel-exact 3x scaling). ~24 s: fits a Play Store promo
// video (upload to YouTube, paste the link), TikTok / Reels / Shorts.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const LANG = process.argv[2] === 'en' ? 'en' : 'tr';
const OUT = path.resolve(process.argv[3] || `trailer-${LANG}.mp4`);
const TMP = fs.mkdtempSync(path.join(require('os').tmpdir(), 'trailer-'));
const CAP = LANG === 'en'
  ? { horde: 'MOW DOWN<br>THE HORDE', boss: 'GIANT<br>BOSSES', weak: 'HIT THE<br>WEAK SPOT!', perk: 'A NEW SKILL<br>AFTER EVERY BOSS', evo: 'EVOLVE YOUR<br>WEAPONS', pass: 'NEW COSTUMES<br><em>EVERY SEASON</em>', end1: 'Free on Google Play', end2: 'Your squad keeps fighting<br>even when you are away' }
  : { horde: 'SÜRÜLERİ<br>BİÇ!', boss: 'DEV<br>BOSSLAR', weak: 'ZAYIF NOKTAYA<br>VUR!', perk: 'HER BOSSTAN<br>YENİ YETENEK', evo: 'SİLAHLARINI<br>EVRİMLEŞTİR', pass: 'HER SEZON<br><em>YENİ KOSTÜMLER</em>', end1: "Google Play'de ücretsiz", end2: 'Sen yokken bile<br>takımın savaşır' };

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: LANG === 'en' ? 'en-US' : 'tr-TR' });
  // the ad-free release's settings: no "AD" badges, no test panel
  await ctx.addInitScript(() => { let m; Object.defineProperty(window, 'MONETIZE', { configurable: true, get: () => m, set: v => { m = Object.assign(v, { mode: 'free', devTools: false }); } }); });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('ERR', e.message));
  await page.goto('file://' + path.resolve(__dirname, '../index.html'));
  await page.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
  await page.addStyleTag({ content: `
    #toast,#tut,.goal,#goal,.side,.un-card,.mz-card,.fl-card,#evoTag,.hint,.tip,.dot,.badge-new,.notify::after{display:none!important}
    #cap{position:fixed;left:0;right:0;top:21%;z-index:9999;text-align:center;font:700 34px/1.05 "Pixelify Sans",monospace;color:#fff;letter-spacing:1px;
      text-shadow:3px 0 #1b1020,-3px 0 #1b1020,0 3px #1b1020,0 -3px #1b1020,3px 3px #1b1020,-3px 3px #1b1020,3px -3px #1b1020,-3px -3px #1b1020,0 6px #1b1020;
      transform:scale(.6);opacity:0;transition:transform .18s steps(3),opacity .12s;pointer-events:none}
    #cap.on{transform:scale(1);opacity:1} body.capon #banner,body.capon .pk-title{visibility:hidden} #cap em{font-style:normal;color:#ffd84a}
    #endc{position:fixed;inset:0;z-index:10000;background:radial-gradient(#2c4b2f,#10170f);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;
      font:700 20px/1.2 "Pixelify Sans",monospace;color:#fff;text-align:center;opacity:0;transition:opacity .3s}
    #endc.on{opacity:1} #endc img{width:132px;height:132px;image-rendering:pixelated;border-radius:24px;box-shadow:0 6px 0 #0006}
    #endc b{font-size:38px;color:#ffd84a;text-shadow:0 4px #1b1020} #endc small{font-size:16px;opacity:.85} #endc i{font-style:normal;background:#4caf3e;padding:8px 16px;border-radius:6px;box-shadow:0 4px 0 #23621b}` });
  const cap = async (html, top) => page.evaluate(([h, top]) => { let c = document.getElementById('cap'); if (!c) { c = document.createElement('div'); c.id = 'cap'; document.body.appendChild(c); } c.style.top = top || ''; document.body.classList.toggle('capon', !!h); if (!h) { c.classList.remove('on'); return; } c.innerHTML = h; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }, [html, top]);
  const setup = o => page.evaluate(o => {
    const s = SS.save, d = new Date(); s.login.last = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    Object.assign(s, { money: 3e8, gems: 300, team: 5, kills: 0, bossReady: false, auto: false }, o);
    s.wstar = s.wstar || []; if (o.star) s.wstar[o.gun] = o.star;
    SS.unlock.all(); SS.setupHeroes(); SS.refreshUI(); SS.closePanel();
    document.querySelectorAll('.pk-ov,.ch-ov,.ko-card').forEach(x => x.remove()); SS.R.paused = false;
    if (SS.R.sq) SS.R.sq.hp = SS.R.sq.maxHp;
  }, o);
  await setup({ stage: 9, sub: 2, best: 9, gun: 3, wbest: 3, lv: { power: 68, speed: 50, money: 50 } });
  await page.evaluate(() => SS.setTune && SS.setTune({ hordeChance: 0.6, waveBase: 22 }));
  await page.waitForTimeout(3500);

  // ---- record
  const cdp = await ctx.newCDPSession(page), frames = [];
  cdp.on('Page.screencastFrame', f => { frames.push({ t: f.metadata.timestamp, d: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 94, maxWidth: 360, maxHeight: 640, everyNthFrame: 1 });
  const W = ms => page.waitForTimeout(ms);
  // 1 horde
  await cap(CAP.horde); await W(1800); await cap(''); await W(2600);
  // 2 boss + weak spot taps
  await page.evaluate(() => { SS.save.sub = 5; SS.save.bossReady = true; SS.startBoss(); });
  await W(1200); await cap(CAP.boss); await W(1500); await cap('');
  for (let i = 0; i < 14; i++) {   // tap the weak spot whenever it shows
    await page.evaluate(() => { if (SS.weakspot && SS.weakspot.spot) SS.weakspot.hit(); });
    if (i === 3) await cap(CAP.weak); if (i === 8) await cap('');
    await W(260);
  }
  for (let i = 0; i < 40 && await page.evaluate(() => !!SS.R.boss); i++) { await page.evaluate(() => { const bb = SS.R.boss; if (bb) bb.hp = Math.min(bb.hp, bb.maxHp * 0.03); }); await W(150); }   // phase 2 refills it once
  // 3 the boss falls and offers its skill cards
  await page.waitForSelector('.pk-ov .pk-card', { timeout: 15000 }).catch(() => page.evaluate(() => SS.perks && SS.perks.offer && SS.perks.offer()));
  await W(700); await cap(CAP.perk); await W(1800);
  await page.evaluate(() => { const c = document.querySelectorAll('.pk-ov .pk-card')[1]; c && c.click(); });
  await cap(''); await W(900);
  // 4 evolved weapon, bigger squad, later zone
  await setup({ stage: 16, sub: 3, best: 16, gun: 4, wbest: 4, star: 5, lv: { power: 120, speed: 75, money: 80 } });
  const clear = () => page.evaluate(() => { document.querySelectorAll('.pk-ov,.ch-ov').forEach(x => x.remove()); SS.R.paused = false; });
  await clear(); await W(600); await clear(); await cap(CAP.evo); await W(1800); await cap(''); await W(2400);
  // 5 the season path: the costume of the season alive on its stage, your ninja on its stone, a reward taken
  await cap(CAP.pass); await W(1300); await cap('');   // the caption first, over the fight; then the panel, free of it
  await page.evaluate(() => { const ps = SS.save.pass; ps.xp = 2 * 450 + 200; ps.free = { 1: 1 }; ps.prem = { 1: 1 }; SS.pass.open('r'); });
  await W(120); await page.evaluate(() => { document.getElementById('pBody').scrollTop = 0; }); await W(1500);
  await page.evaluate(() => { const c = document.querySelector('#pBody .np-cell.ready'); if (c) { const r = c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); c.click(); } });
  await W(1600); await page.evaluate(() => SS.closePanel()); await W(400);
  // 6 end card
  await page.evaluate(([a, b]) => { const e = document.createElement('div'); e.id = 'endc'; e.innerHTML = `<img src="icon.png" alt=""><b>Shuriken Squad</b><small>${b}</small><i>${a}</i>`; document.body.appendChild(e); requestAnimationFrame(() => e.classList.add('on')); }, [CAP.end1, CAP.end2]);
  await W(2600);
  await cdp.send('Page.stopScreencast');
  await b.close();

  // ---- encode (each frame keeps its real duration; 3x nearest-neighbour keeps the pixel art sharp)
  let list = '';
  frames.forEach((f, i) => { const n = `${TMP}/${String(i).padStart(5, '0')}.jpg`; fs.writeFileSync(n, Buffer.from(f.d, 'base64')); const nx = frames[i + 1]; list += `file '${n}'\nduration ${(nx ? nx.t - f.t : 0.05).toFixed(4)}\n`; });
  list += `file '${TMP}/${String(frames.length - 1).padStart(5, '0')}.jpg'\n`;
  fs.writeFileSync(`${TMP}/list.txt`, list);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${TMP}/list.txt`,
    '-vf', 'scale=1080:1920:flags=neighbor,fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '17', '-preset', 'slow', '-movflags', '+faststart', OUT]);
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`${OUT}  (${frames.length} frames, ${((frames[frames.length - 1].t - frames[0].t)).toFixed(1)} s)`);
})();

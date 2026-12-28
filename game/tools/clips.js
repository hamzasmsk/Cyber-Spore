// Short videos of the real game for TikTok, Reels, Shorts and game sites.
//   node tools/clips.js <clip ...> [--lang tr] [--out dir] [--fps 60] [--from s --to s] [--sheet]
//   boss      the dragon, its weak spot, the great cut                       1080x1920, with sound
//   rise      from one ninja in the first stage to the whole squad           1080x1920, with sound
//   lands     ten lands, ten costumes, a cut on every second beat            1080x1920, with sound
//   wide/tall the silent preview a game site plays over the cover            1920x1080 / 1080x1620, no words, no pointer
// The page lives on a clock of its own: performance.now, Date, timers, animation frames, CSS animations and the sound all move one
// step, then one picture is taken. So every frame is there and in time, however long the computer needs for it, and the same clip
// comes out the same in every language (Math.random is seeded). The sound is the game's own mixer (game.js audioInit) run on an
// offline audio context on the same clock, with one song through its music channel.
// --sheet writes a page of small frames (four a second) beside the video, to look at without playing it. Needs ffmpeg.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process');
const G = path.resolve(__dirname, '..'), args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args.splice(i, 2)[1]; }, flag = n => { const i = args.indexOf('--' + n); if (i >= 0) args.splice(i, 1); return i >= 0; };
const LANG = opt('lang', 'tr'), OUT = path.resolve(opt('out', path.join(G, 'dist/clips'))), FPS = +opt('fps', 60), CRF = opt('crf', '18'), FROM = +opt('from', 0), TO = +opt('to', 1e9), SHEET = flag('sheet'), PLAN = path.resolve(opt('plan', path.join(__dirname, 'clips.plan.js'))), LOC = { tr: 'tr-TR', en: 'en-US', es: 'es-ES', pt: 'pt-BR', de: 'de-DE', fr: 'fr-FR', id: 'id-ID', ru: 'ru-RU' };
const COVERS = path.join(G, 'store/covers');

// ---------------- the clock (runs in the page before the game)
const CLOCK = seed => {
  const RD = Date, base = RD.now(), raf = window.requestAnimationFrame.bind(window), jobs = new Map(); let t = 0, n = 1, held = false, rafs = new Map(), a0 = 0;
  performance.now = () => t; window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(base + t); } static now() { return base + t; } };
  window.setTimeout = (f, ms, ...a) => { jobs.set(n, { at: t + Math.max(0.1, +ms || 0), f, a, n }); return n++; };   // never at once: a wait of a billionth of a second, asked for again and again, would hold the clock for ever window.setInterval = (f, ms, ...a) => { const e = Math.max(1, +ms || 0); jobs.set(n, { at: t + e, f, a, every: e, n }); return n++; };
  window.clearTimeout = window.clearInterval = i => { jobs.delete(i); }; window.requestAnimationFrame = f => { rafs.set(n, f); return n++; }; window.cancelAnimationFrame = i => { rafs.delete(i); };
  let s = seed; Math.random = () => { s = s + 0x6d2b79f5 | 0; let q = Math.imul(s ^ s >>> 15, 1 | s); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
  const run = (f, ...a) => { try { f(...a); } catch (e) { console.error('in the clip: ' + (e.stack || e.message)); } };
  const seen = new WeakMap(), anims = first => { for (const a of document.getAnimations()) { if (!seen.has(a)) seen.set(a, first ? t - (a.currentTime || 0) : t); if (a.playState === 'finished') continue; const c = t - seen.get(a); if (c >= a.effect.getComputedTiming().endTime) a.finish(); else { if (a.playState !== 'paused') a.pause(); a.currentTime = c; } } };
  const step = ms => {
    const end = t + ms; for (;;) { let q = null; for (const j of jobs.values()) if (j.at <= end && (!q || j.at < q.at || (j.at === q.at && j.n < q.n))) q = j; if (!q) break; t = Math.max(t, q.at); if (q.every) q.at += q.every; else jobs.delete(q.n); run(q.f, ...q.a); }
    t = end; const L = rafs; rafs = new Map(); for (const f of L.values()) run(f, t); if (held) anims();
  };
  const pump = () => { if (held) return; step(1000 / 60); raf(pump); }; raf(pump);
  // skip: the game plays on for a while that is neither filmed nor heard
  const skip = ms => { const S = window.SS && SS.save, was = S && S.sound; if (S) S.sound = false; for (let k = 0; k < ms; k += 1000 / 60) step(1000 / 60); a0 += ms; if (S) S.sound = was; };
  window.VT = { step, skip, get t() { return t; }, hold: () => { held = true; anims(true); }, secs: 30 };
  const Off = window.OfflineAudioContext; HTMLMediaElement.prototype.play = async () => {};
  window.AudioContext = window.webkitAudioContext = function () { const c = new Off(2, 48000 * VT.secs, 48000); Object.defineProperties(c, { currentTime: { get: () => Math.max(0, (t - a0) / 1000) }, state: { get: () => 'running' } }); c.resume = c.suspend = async () => {}; a0 = t; return VT.ac = c; };
};

// ---------------- what the clips share (runs in the page once the game is there)
const STAGE = () => {
  const css = document.createElement('style'); css.textContent = `
    .bm-tag,.notify::after,.dot,.side,#toast,#tut,.goal,#goal,.un-card,.mz-card,.fl-card,#evoTag,.hint,.tip,#koCard{display:none!important}
    #cap{position:fixed;left:0;right:0;top:20%;z-index:9999;pointer-events:none;text-align:center;font:700 23.3333px/1.2 Shinobi,monospace;color:#fff;padding:0 14px}   /* a letter's pixel is seven of the film's */
    #cap{text-shadow:3px 0 #10111c,-3px 0 #10111c,0 3px #10111c,0 -3px #10111c,3px 3px #10111c,-3px 3px #10111c,3px -3px #10111c,-3px -3px #10111c,0 6px #10111c,3px 6px #10111c,-3px 6px #10111c}
    #cap .in{animation:capIn .14s steps(3) both} @keyframes capIn{0%{opacity:0}100%{opacity:1}} body.noband #banner,body.noband .banner,body.bare #ui,body.bare #bar{visibility:hidden}
    body.capon #banner{visibility:hidden}
    #sign{position:fixed;left:0;right:0;margin:0 auto;width:fit-content;top:16.5%;z-index:9998;font:700 23.3333px/1 Shinobi,monospace;color:#fdf3dc;white-space:nowrap;background:#171a27;padding:9px 16px 10px;box-shadow:0 0 0 3px #10111c,inset 0 2px #ffd769,inset 0 -2px #b8741f}
    #tapr{position:fixed;z-index:9997;width:60px;height:60px;margin:-30px 0 0 -30px;pointer-events:none;border-radius:50%;border:5px solid #fff;box-shadow:0 0 0 3px #10111c,inset 0 0 0 3px #10111c;animation:tapR .32s steps(5) both} @keyframes tapR{0%{transform:scale(1.5);opacity:0}30%{transform:scale(.7);opacity:1}100%{transform:scale(1.25);opacity:0}}
    #flashw{position:fixed;inset:0;z-index:9990;background:#fff8e4;pointer-events:none;animation:flashW .22s steps(5) both} @keyframes flashW{0%{opacity:.9}100%{opacity:0}}
    #endc{position:fixed;inset:0;z-index:10000;background:#10111c;overflow:hidden} #endc img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;image-rendering:pixelated;animation:endI .3s steps(6) both} @keyframes endI{0%{transform:scale(1.12);opacity:.2}100%{transform:none;opacity:1}}
    #endc p{position:absolute;left:0;right:0;top:73.6%;margin:0;text-align:center;white-space:nowrap;font:700 20px/1.2 Shinobi,monospace} #endc p span{display:inline-block;background:#171a27;color:#ffd84a;padding:10px 18px 11px;box-shadow:0 0 0 3px #10111c,inset 0 2px #ffd769,inset 0 -2px #b8741f;animation:capIn .24s .35s steps(4) both}`;
  document.head.appendChild(css);
  const put = (id, html) => { const o = document.getElementById(id); if (o) o.remove(); if (html == null) return null; const e = document.createElement('div'); e.id = id; e.innerHTML = html; document.body.appendChild(e); return e; };
  const C = window.CLIP = {
    say: (html, top) => { const e = put('cap', html ? `<div class="in">${html}</div>` : null); if (e && top) e.style.top = top; document.body.classList.toggle('capon', !!html); SS.R.noText = !!html; },   // no numbers of the fight behind the words
    sign: html => put('sign', html), cover: src => { const e = put('endc', src ? `<img src="${src}" alt="" style="animation:none">` : null); if (e && C.view) { const [x, y, w, h] = C.view; e.style.cssText = `inset:auto;left:${x}px;top:${y}px;width:${w}px;height:${h}px`; } }, flash: () => put('flashw', ''), end: (src, words) => { C.say(); C.sign(); put('endc', `<img src="${src}" alt=""><p><span>${words}</span></p>`); },
    // a squad and its numbers; the field is empty and every window is gone afterwards
    set: async (land, o, skins) => {
      const s = SS.save; s.login.last = SS.clock.dayStr(); Object.assign(s, { money: 3e8, gems: 300, kills: 0, bossReady: false, auto: false, tut: { power: true } }, o); s.wstar = s.wstar || []; if (o.star) s.wstar[o.gun] = o.star; s.mon.offers.ss_starter = s.mon.offers.ss_neo_pack = { shown: 1 }; s.wsSeen = 1; s.story = Object.assign(s.story || {}, { from: 1 });
      if (skins) C.dress(skins); await SS.worldOf(land).done; if (!o.fresh) SS.unlock.all(); SS.setupHeroes(); SS.tour(land); SS.refreshUI(); SS.closePanel(); C.clear(); const q = SS.R.sq; if (q) { q.hp = q.maxHp; q.ko = 0; }
    },
    clear: () => { document.querySelectorAll('.pk-ov,.ch-ov,.ko-card,.ks-ov,.mz-ov,.un-card,.fl-card').forEach(x => x.remove()); SS.R.paused = false; SS.R.slowmo = false; },
    // monsters as strong as those a squad of this strength really meets (the levels of a clip are set by hand): k throws each;
    // they do not bite (a squad that has just been hit blinks), its health is full
    soft: k => { C.k = k; if (!C.hook) { C.hook = 1; SS.HOOKS.update.push(() => { for (const e of SS.R.en) { if (!e.soft) { e.soft = 1; e.hp = e.maxHp = SS.dmgPerShot() * C.k * (0.7 + Math.random() * 0.6); } e.hitT = 9; } const sq = SS.R.sq; if (sq && !SS.R.boss) { sq.hp = sq.maxHp; sq.inv = 0; } if (!SS.R.boss && !C.road) { SS.save.kills = Math.min(SS.save.kills, 2); SS.save.bossReady = false; } }); } },   // and the stage does not run on to its boss in the middle of a scene
    dress: id => { SS.save.skins.owned[id] = true; SS.skins.equip(id); },
    // n monsters spread over the upper field, none on top of another
    horde: (n, y, h, gap = 34, hp) => { const at = []; for (let k = 0; at.length < n && k < 4000; k++) { const x = 26 + Math.random() * (SS.W - 52), q = y + Math.random() * h; if (at.every(a => Math.hypot(a[0] - x, (a[1] - q) * 1.15) > gap)) at.push([x, q]); } for (const [x, q] of at) { SS.spawnEnemy('none'); const e = SS.R.en[SS.R.en.length - 1]; if (!e) break; e.x = x; e.y = q; if (hp) e.hp = e.maxHp = hp; } },
    boss: (key, throws) => { const s = SS.save; s.bossReady = true; SS.R.phase = 'fight'; const ok = SS.startBoss({ key, hp: SS.dmgPerShot() * throws, time: 99, sub: '' }); if (!ok) throw new Error('no boss'); },
    // a finger on the weak spot
    tap: () => { const p = SS.weakspot.spot, b = SS.R.boss; if (!p || !b) return false; const po = b.pose || {}, x = b.x + (po.dx || 0) + p.ox + (SS.colBox ? SS.colBox().x : 0), y = b.y - (b.z || 0) + (po.dy || 0) + p.oy; if (C.finger !== false) { const e = put('tapr', ''); e.style.left = x + 'px'; e.style.top = y + 'px'; } SS.weakspot.hit(); return true; },
  };
};

// ---------------- the clips: [second, what happens then (runs in the page)]; a function may also be a wait: [second, test, latest second]
const W = {
  tr: { spot: 'Zayıf noktası nerede?', here: 'İşte orası.', one: '1. bölümdeki takımım', hundred: '100. bölümdeki takımım', which: 'Sen hangisini seçerdin?', free: "Google Play'de ücretsiz" },
  en: { spot: "Where's its weak spot?", here: 'Right there.', one: 'my squad at stage 1', hundred: 'my squad at stage 100', which: 'Which one would you pick?', free: 'Free on Google Play' },
}[LANG];
if (!W) throw new Error('no words for ' + LANG);
const CLIPS = require(PLAN)(W);

// ---------------- the recorder
const MT = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
async function record(b, base, name) {
  const c = CLIPS[name]; if (!c) throw new Error('no clip ' + name); const { w, h, dpr, view: [vx, vy, vw, vh] = [0, 0, c.size.w, c.size.h] } = c.size, t0 = Date.now(), errs = []; let at = 'opening', alive = Date.now(); const did = q => { at = q; alive = Date.now(); };
  const watch = setInterval(() => { if (Date.now() - alive > 25000) { console.error(`${name}: nothing has happened for 25 s, at: ${at}`); process.exit(1); } }, 1000);
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: w < 700, hasTouch: w < 700, locale: LOC[LANG] }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/in the clip/.test(m.text())) errs.push(m.text()); });
  await ctx.route('**/monetize.config.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(G, 'monetize.config.js'), 'utf8').replace("mode: 'auto'", "mode: 'free'").replace('devTools: true', 'devTools: false') }));
  await p.addInitScript(CLOCK, c.seed || 7); await p.goto(base); did('starting'); await p.waitForFunction(() => window.SS && SS.R && SS.R.heroes.length > 0 && SS.share !== null, null, { polling: 100 }); did('fonts'); await p.evaluate(() => document.fonts.ready); did('stage'); await p.evaluate(STAGE); await p.evaluate(v => { CLIP.view = v; }, c.size.view || null);
  const inPage = (f, ...a) => p.evaluate(`(${f})(...${JSON.stringify(a)})`);
  await p.evaluate(() => VT.hold());   // from here on the page's time goes on only when it is told to (CSS animations too)
  if (c.before) for (const f of [].concat(c.before)) { did('before ' + f.slice(0, 70)); let on = true; const job = inPage(f).finally(() => { on = false; }); while (on) { await p.evaluate(() => VT.step(1000 / 60)); await new Promise(r => setTimeout(r, 4)); } await job; await new Promise(r => setTimeout(r, 200)); }   // what a function waits for may need the clock to go on
  did('sound'); if (c.song) { await p.evaluate(s => { VT.secs = s; SS.audioInit(); }, c.secs + 1); await new Promise(r => setTimeout(r, 1200)); did('song');
    await p.evaluate(async ([list, secs]) => { const A = VT.ac; for (const { track, at, from = 0, to = secs, loud = 1.2, muffled } of list) { const b = await A.decodeAudioData(await (await fetch(`assets/music/${track}.mp3`)).arrayBuffer()), s = A.createBufferSource(), g = A.createGain(), l = A.createBiquadFilter(); s.buffer = b; s.loop = true; l.type = 'lowpass'; l.frequency.value = muffled || 18000; g.gain.setValueAtTime(loud, from); if (to >= secs) VT.last = [g, loud]; s.connect(l); l.connect(g); g.connect(SS._audio.musBus); s.start(from, at); s.stop(to); } }, [c.song, c.secs]); }
  fs.mkdirSync(OUT, { recursive: true }); const file = path.join(OUT, `${name}-${LANG}`), vid = `${file}.v.mp4`, cdp = await ctx.newCDPSession(p), total = Math.round(Math.min(c.secs, TO) * FPS);
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', CRF, '-tune', 'animation', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-movflags', '+faststart', vid], { stdio: ['pipe', 'inherit', 'inherit'] }), done = new Promise((r, no) => ff.on('close', q => (q ? no(new Error('ffmpeg ' + q)) : r())));
  const plan = c.plan.map(x => ({ at: x[0], f: x[1], until: x[2] })); let i = 0, was = 0, stop = 0;   // '+1.5' = that long after the moment before it
  let k = 0; for (; k < total; k++) {
    const sec = k / FPS; did('second ' + sec.toFixed(2)); while (i < plan.length && sec + 1e-6 >= (typeof plan[i].at === 'string' ? was + +plan[i].at : plan[i].at)) { const q = plan[i]; if (q.f === 'stop') { stop = 1; break; } const r = await inPage(q.f); if (q.until && !r) { if (sec < q.until) break; errs.push('gave up waiting: ' + q.f.slice(0, 60)); } was = sec; i++; }
    if (stop) break;
    if (sec >= FROM) { const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, clip: { x: vx, y: vy, width: vw, height: vh, scale: dpr } }); if (!ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); }
    const n = Math.max(1, Math.round(60 / FPS)); await p.evaluate(([n, ms]) => { for (let i = 0; i < n; i++) VT.step(ms); }, [n, 1000 / FPS / n]);
  }
  did('last picture'); ff.stdin.end(); await done; did('sound of the film'); const out = `${file}.mp4`;
  if (c.song) {
    const len = await p.evaluate(async end => { if (VT.last) { const [g, v] = VT.last; g.gain.setValueAtTime(v, end - 0.9); g.gain.linearRampToValueAtTime(0.0001, end); } const r = await VT.ac.startRendering(), L = r.getChannelData(0), Q = r.getChannelData(1), o = new Int16Array(L.length * 2); let top = 0; for (let i = 0; i < L.length; i++) top = Math.max(top, Math.abs(L[i]), Math.abs(Q[i])); const k = 0.94 / (top || 1); for (let i = 0; i < L.length; i++) { o[2 * i] = L[i] * k * 32767; o[2 * i + 1] = Q[i] * k * 32767; } window.PCM = new Uint8Array(o.buffer); return PCM.length; }, k / FPS), parts = [];
    for (let at = 0; at < len; at += 3e6) parts.push(Buffer.from(await p.evaluate(([a, b]) => { let s = ''; const q = PCM.subarray(a, b); for (let i = 0; i < q.length; i += 8192) s += String.fromCharCode(...q.subarray(i, i + 8192)); return btoa(s); }, [at, at + 3e6]), 'base64'));
    fs.writeFileSync(`${file}.pcm`, Buffer.concat(parts)); execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', vid, '-ss', String(FROM), '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', `${file}.pcm`, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]); fs.rmSync(`${file}.pcm`); fs.rmSync(vid);
  } else fs.renameSync(vid, out);
  if (SHEET) { const n = Math.ceil((k / FPS - FROM) * 4), cols = w > h ? 6 : 12; execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', out, '-vf', `fps=4,scale=${w > h ? 320 : 162}:-1,tile=${cols}x${Math.ceil(n / cols)}`, '-frames:v', '1', `${file}.sheet.png`]); }
  clearInterval(watch); await ctx.close(); console.log(`${out}  ${k} pictures, ${(k / FPS).toFixed(1)} s, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB, ${((Date.now() - t0) / 1000).toFixed(0)} s${errs.length ? '  ERRORS ' + [...new Set(errs)].slice(0, 4).join(' | ') : ''}`);
}
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'), f = u.startsWith('/@covers/') ? path.join(COVERS, u.slice(9)) : path.join(G, u); fs.readFile(f, (e, x) => { r.writeHead(e ? 404 : 200, { 'content-type': MT[path.extname(u)] || 'application/octet-stream' }); r.end(x); }); }); await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch(); try { await Promise.all((args.length ? args : ['boss']).map(n => record(b, `http://127.0.0.1:${srv.address().port}/`, n))); } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });

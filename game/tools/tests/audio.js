// Audio mix guard: plays a dense fight with music off and measures the output. Effects must stay well under full
// scale (a broken per-effect gain once made every effect play 8-22 dB too loud and the mix clip) and the soft
// saturator at the end must stay idle.
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), fail = [], errs = [], ok = (c, m) => { if (!c) fail.push(m); };
  const page = await (await b.newContext({ viewport: { width: 360, height: 640 } })).newPage();
  page.on('pageerror', e => errs.push(e.message));
  await page.goto('file://' + path.resolve(__dirname, '../../index.html')); await page.waitForFunction(() => window.SS && SS.R.heroes.length > 0);
  await page.mouse.click(180, 400);
  await page.evaluate(() => { const s = SS.save; Object.assign(s, { team: 5, gun: 3, wbest: 3, stage: 9, sub: 2, best: 9, lv: { power: 58, speed: 45, money: 40 }, auto: false, music: false, sound: true }); s.vol = { master: 1, music: 1, sfx: 1 }; SS.unlock.all(); SS.setupHeroes(); SS.closePanel(); SS.audioInit(); SS.applyVol(); SS.setTune && SS.setTune({ hordeChance: 0.6 }); });
  await page.waitForTimeout(2000);
  const r = await page.evaluate(() => new Promise(res => { const { AC, limiter, master } = SS._audio, mk = n => { const a = AC.createAnalyser(); a.fftSize = 2048; n.connect(a); return a; }, out = mk(limiter), pre = mk(master), d = new Float32Array(2048); let pk = 0, ppk = 0, i = 0, sum = 0;
    const iv = setInterval(() => { out.getFloatTimeDomainData(d); let s = 0; for (const v of d) { pk = Math.max(pk, Math.abs(v)); s += v * v; } sum += s / 2048; pre.getFloatTimeDomainData(d); for (const v of d) ppk = Math.max(ppk, Math.abs(v)); if (++i >= 120) { clearInterval(iv); res({ peak: 20 * Math.log10(pk + 1e-9), prePeak: 20 * Math.log10(ppk + 1e-9), rms: 10 * Math.log10(sum / i + 1e-12) }); } }, 50); }));
  ok(r.prePeak < -4, `effects peak before the saturator ${r.prePeak.toFixed(1)} dB (should stay under -4 dB at full volume)`);
  ok(r.rms > -45 && r.rms < -16, `effects loudness ${r.rms.toFixed(1)} dB RMS (expected between -45 and -16)`);
  console.log(JSON.stringify({ peak: r.peak.toFixed(1), prePeak: r.prePeak.toFixed(1), rms: r.rms.toFixed(1) }));
  console.log(fail.length ? 'FAIL ' + fail.join(' | ') : 'all checks passed');
  console.log(errs.length || fail.length ? 'errors ' + [...fail, ...errs].join(' ; ') : 'errors none');
  await b.close();
})();

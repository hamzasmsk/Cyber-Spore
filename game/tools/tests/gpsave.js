// Cloud save in the Android app (features/gpsave.js) against a stand-in for the Play Games plugin: the game runs as
// if inside Capacitor on Android, the "cloud" lives in localStorage (it survives the reloads a restore causes).
// Checks: a fresh phone takes a cloud save that is further ahead; a phone with its own progress is asked; a phone
// ahead of the cloud uploads; a failed cloud read never uploads; a signed-out player gets the sign-in row.
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../index.html');
const KEY = 'swarmsquad_idle_v1';
const mk = (o) => JSON.stringify(Object.assign({ money: 1000, gems: 10, stage: 1, sub: 1, kills: 0, bossReady: false, lv: { power: 1, speed: 1, money: 1 }, gun: 0, team: 1, rebirths: 0, rp: 0, auto: true, sound: false, music: false, rate: 0, best: 1, t: Date.now() - 3600e3 }, o));

// the native side: Capacitor on Android, PlayGames as a stand-in, every other plugin answers politely
function stub(init) {
  const st = JSON.parse(localStorage.getItem('__pg') || 'null') || init.pg;
  const keep = () => localStorage.setItem('__pg', JSON.stringify(st));
  if (!sessionStorage.getItem('__booted')) { sessionStorage.setItem('__booted', '1'); localStorage.clear(); if (init.local) localStorage.setItem(init.key, init.local); keep(); }
  const PlayGames = {
    status: async () => ({ configured: true, ready: true, signedIn: st.signedIn }),
    signIn: async () => { if (st.decline) { st.decline--; keep(); return { signedIn: false }; } st.signedIn = true; keep(); return { signedIn: true }; },   // decline: the player says no to the first sign-in prompts
    loadSave: async () => { st.reads = (st.reads || 0) + 1; keep(); if (st.fail) throw new Error('open_failed'); return { data: st.cloud || '', modified: 1 }; },
    writeSave: async o => { st.writes = (st.writes || 0) + 1; st.cloud = o.data; keep(); },
    submitBestStage: async () => {}, showLeaderboard: async () => {},
  };
  const Preferences = { get: async () => ({ value: localStorage.getItem('__prefs') }), set: async o => { localStorage.setItem('__prefs', o.value); } };
  const polite = () => new Proxy({}, { get: (t, k) => k === 'then' ? undefined : k === 'addListener' ? (() => Promise.resolve({ remove() {} })) : (() => Promise.resolve({})) });
  const Plugins = new Proxy({ PlayGames, Preferences }, { get: (t, k) => t[k] || (t[k] = polite()) });
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins, registerPlugin: n => Plugins[n], isPluginAvailable: () => true };
}
async function run(b, name, init, check) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'tr-TR' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(stub, Object.assign({ key: KEY }, init));
  await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0, null, { timeout: 30000 });
  const out = await check(p);
  await ctx.close();
  return { name, errs, ...out };
}
const pg = p => p.evaluate(() => JSON.parse(localStorage.getItem('__pg')));
(async () => {
  const b = await chromium.launch(), fails = [], res = [];
  const cloudBig = mk({ stage: 40, best: 40, rebirths: 4, gems: 999, lv: { power: 90, speed: 60, money: 70 } });
  // 1. a fresh phone: the cloud save comes in by itself (one reload), then this phone keeps the cloud up to date
  res.push(await run(b, 'fresh phone takes the cloud', { pg: { signedIn: true, cloud: cloudBig } }, async p => {
    await p.waitForFunction(() => SS.save.best === 40, null, { timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(5000);
    const s = await p.evaluate(() => ({ best: SS.save.best, rebirths: SS.save.rebirths, prefs: !!localStorage.getItem('__prefs') && JSON.parse(localStorage.getItem('__prefs')).best }));
    const g = await pg(p);
    if (s.best !== 40 || s.rebirths !== 4) fails.push('fresh phone did not take the cloud save: ' + JSON.stringify(s));
    if (s.prefs !== 40) fails.push('the app copy (Preferences) was not updated with the cloud save');
    if (!(g.writes >= 1) || JSON.parse(g.cloud).best !== 40) fails.push('after the restore the cloud was not kept up to date: ' + JSON.stringify({ writes: g.writes }));
    return { s, writes: g.writes };
  }));
  // 2. both phones have progress, the cloud is ahead: the player is asked; keeping this phone's save uploads it
  res.push(await run(b, 'progress on both: asked', { local: mk({ stage: 20, best: 20, rebirths: 1, t: Date.now() - 1000 }), pg: { signedIn: true, cloud: cloudBig } }, async p => {
    // the daily reward greets first; the choice waits until it is closed
    await p.waitForFunction(() => { const k = document.getElementById('pTitle').dataset.k, open = !document.getElementById('panel').classList.contains('hidden'); if (open && k !== 'Bulut kaydı') SS.closePanel(); return open && k === 'Bulut kaydı'; }, null, { timeout: 15000, polling: 300 }).catch(() => {});
    const asked = await p.evaluate(() => document.getElementById('pTitle').dataset.k === 'Bulut kaydı');
    const before = await pg(p);
    if (!asked) fails.push('the choice panel did not open');
    if (before.writes) fails.push('the cloud was written before the player chose');
    await p.evaluate(() => { const b = [...document.querySelectorAll('#pBody .btn')].find(x => /KALSIN/.test(x.textContent)); b && b.click(); });
    await p.waitForTimeout(1500);
    const after = await pg(p);
    if (!(after.writes >= 1) || JSON.parse(after.cloud).best !== 20) fails.push('keeping this phone did not upload its save');
    return { asked, writes: after.writes };
  }));
  // 3. this phone is ahead: it uploads, nobody is asked
  res.push(await run(b, 'phone ahead uploads', { local: mk({ stage: 40, best: 40, rebirths: 4, t: Date.now() - 1000 }), pg: { signedIn: true, cloud: mk({ stage: 10, best: 10 }) } }, async p => {
    await p.waitForTimeout(6000);
    const g = await pg(p), panel = await p.evaluate(() => document.getElementById('pTitle').dataset.k);
    if (!(g.writes >= 1) || JSON.parse(g.cloud).best !== 40) fails.push('a phone ahead of the cloud did not upload');
    if (panel === 'Bulut kaydı') fails.push('asked although this phone was ahead');
    return { writes: g.writes };
  }));
  // 3b. started over on purpose on this phone: the old game in the cloud stays gone, the new one goes up
  res.push(await run(b, 'started over', { local: mk({ stage: 1, best: 1, startOver: Date.now() - 1000, t: Date.now() - 1000 }), pg: { signedIn: true, cloud: cloudBig } }, async p => {
    await p.waitForTimeout(6000);
    const g = await pg(p), best = await p.evaluate(() => SS.save.best);
    if (best > 3) fails.push('starting over was undone by the cloud save: ' + best);
    if (!(g.writes >= 1) || JSON.parse(g.cloud).best > 3) fails.push('the new game did not go up after starting over');
    return { best, writes: g.writes };
  }));
  // 4. the cloud can not be read: nothing is ever written (a fresh save must not replace a good one)
  res.push(await run(b, 'failed read never writes', { pg: { signedIn: true, fail: true, cloud: cloudBig } }, async p => {
    await p.waitForTimeout(7000);
    const g = await pg(p);
    if (g.writes) fails.push('wrote to the cloud after a failed read');
    if (JSON.parse(g.cloud).best !== 40) fails.push('the cloud save changed after a failed read');
    return { reads: g.reads, writes: g.writes || 0 };
  }));
  // 5. signed out: no reads or writes and no sign-in started by the game itself; Ayarlar offers the Play Games sign-in,
  // which then reads the cloud
  res.push(await run(b, 'signed out', { local: mk({ stage: 12, best: 12, t: Date.now() - 1000 }), pg: { signedIn: false, cloud: '' } }, async p => {
    await p.waitForTimeout(4500);
    const g0 = await pg(p);
    await p.evaluate(() => { SS.closePanel(); document.getElementById('settingsBtn').click(); });
    await p.waitForTimeout(600);
    const row = await p.evaluate(() => { const r = document.querySelector('#pBody .gp-cloud'); return r ? [r.querySelector('small').textContent, r.querySelector('.btn').textContent] : null; });
    if (!row || !/Google Play/.test(row[0])) fails.push('no sign-in row in Ayarlar: ' + JSON.stringify(row));
    if (g0.reads || g0.writes) fails.push('read or wrote while signed out');
    if (await p.evaluate(() => JSON.parse(localStorage.getItem('__pg') || '{}').signedIn)) fails.push('the game signed in by itself on start');
    await p.evaluate(() => document.querySelector('#pBody .gp-cloud .btn').click());
    await p.waitForTimeout(2500);
    const g1 = await pg(p);
    if (!(g1.reads >= 1) || !(g1.writes >= 1)) fails.push('signing in from Ayarlar did not start the cloud save');
    return { row, after: { reads: g1.reads, writes: g1.writes } };
  }));
  await b.close();
  for (const r of res) { console.log(JSON.stringify(r)); if (r.errs.length) fails.push(r.name + ': page errors ' + r.errs.join(' | ')); }
  console.log(fails.length ? 'errors ' + fails.join(' ; ') : 'errors none');
  process.exitCode = fails.length ? 1 : 0;
})();

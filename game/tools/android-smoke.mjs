// Runs the APK on a real Android (a CI emulator) and looks at it the way a player does.
//   node tools/android-smoke.mjs <app.apk> <outDir>
// Installs the app, opens it, takes screenshots while it starts, talks to the game inside the WebView (debug builds
// allow it over adb) and fails when something only a phone shows is wrong: Android's own title bar over the game (it
// was there until 1.0.63: the window was built with the launch theme), a page that never starts, script errors.
// Results are also printed as ::notice:: / ::error:: lines, so they show on the run's page.
import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [apk, out] = process.argv.slice(2), PKG = 'com.shurikensquad.game';
fs.mkdirSync(out, { recursive: true });
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 64e6 });
const tryAdb = (...a) => { try { return adb(...a); } catch (e) { return String(e.stdout || '') + String(e.stderr || ''); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const shot = name => { fs.writeFileSync(path.join(out, name + '.png'), execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64e6 })); };
const fails = [], notes = [];
// the emulator itself died: say so (and what its process did) instead of waiting for a device that is not there
function gone(when) {
  let ps = '', mem = ''; try { ps = execSync('ps aux | grep -c "[q]emu-system"', { encoding: 'utf8' }).trim(); } catch (e) { ps = '0'; } try { mem = execSync('free -m | sed -n 2p; sudo dmesg 2>/dev/null | grep -iE "segfault|qemu|oom" | tail -3 || true', { encoding: 'utf8' }).trim(); } catch (e) { /* no matter */ }
  console.log(`::error title=Android smoke::the emulator is gone ${when} (${Math.round((Date.now() - T0) / 1000)} s after the start; qemu processes ${ps}; memory ${mem.replace(/\s+/g, ' ').slice(0, 500)})`);
  fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify({ notes, fails: ['emulator gone ' + when] }, null, 1)); process.exit(1);
}
const T0 = Date.now();
const ok = (c, m) => { if (!c) fails.push(m); };

tryAdb('shell', 'settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed');
tryAdb('shell', 'settings', 'put', 'global', 'hide_error_dialogs', '1');   // a slow emulator: "Pixel Launcher isn't responding" over every picture
// one that came up while the emulator was still starting stays until it is told to go (the launcher's own, not the game's: ours would be in the log)
const quiet = () => { tryAdb('shell', 'am', 'force-stop', 'com.google.android.apps.nexuslauncher'); tryAdb('shell', 'am', 'broadcast', '-a', 'android.intent.action.CLOSE_SYSTEM_DIALOGS'); };
// a fresh emulator may refuse the first install while its services are still coming up
for (let i = 1; ; i++) {
  tryAdb('wait-for-device');
  const r = tryAdb('install', '-r', '-g', apk); if (/Success/.test(r)) break;
  console.log('install try ' + i + ': ' + r.trim().slice(0, 300));
  if (i >= 5) { console.log('::error title=Android smoke::the app could not be installed: ' + r.trim().split('\n').pop().slice(0, 200)); process.exit(1); }
  await sleep(8000);
}
tryAdb('shell', 'settings', 'put', 'system', 'font_scale', '1.3'); await sleep(2500);   // a phone set to large text, as many are: checked below
quiet(); tryAdb('logcat', '-c');
const t0 = Date.now();
adb('shell', 'am', 'start', '-n', `${PKG}/.MainActivity`);
for (const [ms, name] of [[700, '1-start'], [1800, '2-start'], [3500, '3-start'], [9000, '4-start']]) { await sleep(Math.max(0, ms - (Date.now() - t0))); shot(name); }

// ---- the window: no title bar of Android's own
const top = tryAdb('shell', 'dumpsys', 'activity', 'top');
fs.writeFileSync(path.join(out, 'window.txt'), top);
const mine = top.slice(top.indexOf(PKG));
const bar = /action_bar_container|ActionBarContainer/.test(mine);
notes.push('title bar: ' + (bar ? 'PRESENT' : 'none'));
ok(!bar, 'Android\'s title bar is on the screen (action_bar_container in the window)');

// ---- the game inside the WebView, over the debug bridge
// (the game's page: the ad SDK opens pages of its own in the same process)
async function page() {
  for (let i = 0; i < 40; i++) {
    if (i > 2 && /not found|no devices/.test(tryAdb('get-state'))) gone('while looking for the page');
    const pid = tryAdb('shell', 'pidof', PKG).trim().split(/\s+/)[0];
    if (pid) {
      tryAdb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
      try { const l = await (await fetch('http://127.0.0.1:9333/json')).json(); const p = l.find(x => x.type === 'page' && x.webSocketDebuggerUrl && /^https?:\/\/localhost/.test(x.url)); if (p) return p; } catch (e) { /* not up yet */ }
    }
    await sleep(1500);
  }
  return null;
}
const pg = await page();
ok(pg, 'the WebView never opened a page');
if (pg) {
  let ws, id = 0; const wait = new Map(), errs = [];
  // (again after "adb root", which restarts adb and drops the connection)
  async function reach() {
    const q = await page(), w = ws = new WebSocket(q.webSocketDebuggerUrl); await new Promise((r, j) => { w.onopen = r; w.onerror = j; }); w.onmessage = heard;
    // the line drops on its own when the page or the whole emulator dies (not when a step restarts adb: ws is null then)
    w.onclose = () => { if (w === ws) gone('in the middle of the game'); };
    await send('Runtime.enable');
  }
  const heard = m => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); };
  const send = (method, params = {}) => new Promise(r => { const n = ++id; wait.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
  const js = async expression => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) throw new Error((r.result.exceptionDetails.exception || {}).description || 'eval'); return r.result && r.result.result && r.result.result.value; };
  await reach();
  // half a minute of play first: what the phone's graphics make of it shows here, before anything else is tried
  let up = false; for (let i = 0; i < 60 && !up; i++) { up = await js('!!(window.SS && SS.R && SS.R.heroes.length && document.getElementById("loading").classList.contains("hidden"))').catch(() => false); if (!up) await sleep(1000); }
  ok(up, 'the game did not start');
  if (/isn't responding|Application Not Responding/.test(tryAdb('shell', 'dumpsys', 'window', 'windows'))) { quiet(); await sleep(1500); }
  shot('5-game');
  if (up) {
    const info = await js(`(() => { const r = e => { const q = document.querySelector(e); if (!q) return null; const b = q.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
      const cs = getComputedStyle(document.documentElement);
      return JSON.stringify({ version: window.SS_VERSION, view: innerWidth + 'x' + innerHeight + '@' + devicePixelRatio, ua: (navigator.userAgent.match(/Chrome\\/[0-9.]+/) || [])[0], mode: SS.mon && SS.mon.mode, safeT: cs.getPropertyValue('--safe-t'), top: r('#ui .top'), title: document.title }); })()`);
    notes.push(info);
    // full screen: the page is as tall as the glass, and it knows where the camera hole is
    const size = (tryAdb('shell', 'wm', 'size').match(/(\d+)x(\d+)/) || []).slice(1).map(Number), seen = await js('JSON.stringify([innerWidth * devicePixelRatio, innerHeight * devicePixelRatio, getComputedStyle(document.documentElement).getPropertyValue("--cut-t")])').then(JSON.parse);
    notes.push(`page ${seen[0].toFixed(0)}x${seen[1].toFixed(0)} on a ${size.join('x')} screen, camera hole ${seen[2] || 'unknown'}`);
    ok(Math.abs(seen[1] - size[1]) < 8, `the game does not fill the screen: ${seen[1].toFixed(0)} of ${size[1]} pixels`);
    // the letters keep their size on a phone set to large text (40 px high the game's name is 364 px long, on every screen)
    const long = await js(`(() => { const e = document.createElement('span'); e.style.cssText = 'position:absolute;white-space:nowrap;font:700 40px var(--font)'; e.textContent = 'Shuriken Squad'; document.body.append(e); const w = e.getBoundingClientRect().width; e.remove(); return w; })()`);
    notes.push(`letters at ${Math.round(long / 3.64)} % while the phone's text size is ${tryAdb('shell', 'settings', 'get', 'system', 'font_scale').trim()}`);
    ok(Math.abs(long - 364) < 8, `the phone's text size blows the letters up: ${Math.round(long / 3.64)} %`);
    // steps a build can bring along: tools/android-smoke.steps.js returns [[name, script], ...], each run and photographed
    const stepsFile = path.join(path.dirname(process.argv[1]), 'android-smoke.steps.js');
    if (fs.existsSync(stepsFile)) for (const [name, src, ms, shell, over] of eval(fs.readFileSync(stepsFile, 'utf8'))) {
      if (shell) { ws = null; tryAdb('root'); await sleep(1500); tryAdb('wait-for-device'); for (const c of shell) { const r = tryAdb('shell', c).trim(); if (r) console.log(name + ': ' + r); } await reach(); }
      try { const r = await js(`(async () => { ${src} })()`); if (typeof r === 'string') notes.push(r); } catch (e) { fails.push(`step ${name}: ${e.message.split('\n')[0]}`); }
      // a screen of Android's own that has to stand over the game now (the share sheet): Android is asked, not the page
      if (over) { let on = ''; for (let i = 0; i < 20; i++) { on = (tryAdb('shell', 'dumpsys', 'activity', 'activities').match(/(?:topResumedActivity|mResumedActivity|ResumedActivity)[=:][^\n]*/) || [''])[0].trim(); if (new RegExp(over, 'i').test(on)) break; await sleep(1000); } if (new RegExp(over, 'i').test(on)) notes.push('over the game: ' + (on.match(/[\w.]+\/[\w.$]+/) || [on])[0]); else fails.push(`step ${name}: over the game stands ${on || 'nothing'}`); }
      // its slow graphics are seconds behind: the picture is taken once a few frames have been drawn with the new page on them
      await js('new Promise(r => { let n = 10; const f = () => --n ? requestAnimationFrame(f) : r(); requestAnimationFrame(f); })').catch(() => {});
      await sleep(ms || 900); shot('step-' + name);
    }
    await sleep(4000); shot('9-end');
    ok(!errs.length, 'script errors: ' + errs.slice(0, 3).join(' | '));
  }
  const last = ws; ws = null; last.close();
}
const log = tryAdb('logcat', '-d', '-v', 'brief'); fs.writeFileSync(path.join(out, 'logcat.txt'), log);
ok(!/FATAL EXCEPTION/.test(log), 'the app crashed (FATAL EXCEPTION in logcat)');
ok(!new RegExp('ANR in ' + PKG.replace(/\./g, '\\.')).test(log), 'the app did not respond (ANR in logcat)');
for (const n of notes) console.log('  ' + n); console.log('::notice title=Android smoke::' + notes.map(n => String(n).replace(/%/g, '%25').replace(/\r?\n/g, ' ')).join('%0A'));   // one note: the run's page shows only the first ten
for (const f of fails) console.log('::error title=Android smoke::' + f);
fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify({ notes, fails }, null, 1));
process.exit(fails.length ? 1 : 0);

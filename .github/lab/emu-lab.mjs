// Temporary: finds what freezes the CI emulator's graphics: the same app with one part switched off, several fresh starts each.
//   node emu-lab.mjs patch <variant>                    (in game/) edits the built page (www/) before it goes into the app
//   node emu-lab.mjs run <variant> <apk> <out> <times>  opens the app on a fresh emulator again and again; counts the freezes
import { execFileSync, execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [mode, variant, apk, out, times = '6'] = process.argv.slice(2);
const A = '*,*::before,*::after';
const CSS = {
  noload: '#loading{display:none!important}', noui: '#ui,#bar,#panel,#loading{display:none!important}', nohud: '#ui,#bar,#panel{display:none!important}',
  nopix: `html,${A}{image-rendering:auto!important}`, noclip: `${A}{clip-path:none!important}`, nobox: `${A}{box-shadow:none!important}`, notextsh: `${A}{text-shadow:none!important}`,
  nofilter: `${A}{filter:none!important}`, noanim: `${A}{animation:none!important;transition:none!important}`, nowill: `${A}{will-change:auto!important}`, nofont: '*{font-family:sans-serif!important}',
  nobg: `${A}{background-image:none!important}`, noimg: 'img{visibility:hidden!important}',
};
// every linear-gradient(...) in the styles becomes "none"
function nograd(s) { for (let i; (i = s.search(/(repeating-)?linear-gradient\(/)) >= 0;) { let d = 0, j = s.indexOf('(', i); do { if (s[j] === '(') d++; if (s[j] === ')') d--; j++; } while (d); s = s.slice(0, i) + 'none' + s.slice(j); } return s; }
if (mode === 'patch') {
  if (CSS[variant]) { const f = 'www/index.html', s = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, s.replace('</head>', `<style>${CSS[variant]}</style></head>`)); }
  if (variant === 'nograd') for (const f of ['ui/hud.css', 'ui/sheet.css', 'ui/moments.css', 'ui/pages.css', 'features/boot.css']) fs.writeFileSync('www/' + f, nograd(fs.readFileSync('www/' + f, 'utf8')));
  if (variant === 'noadmob') { const f = 'www/features/monetize.js', s = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, s.replace("'use strict';", "'use strict'; if (window.Capacitor && window.Capacitor.Plugins) delete window.Capacitor.Plugins.AdMob;")); }
  if (variant === 'nocanvas') { const f = 'www/game.js', s = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, s.replace('function render() {', 'function render() { return;')); }
  console.log('patched', variant); process.exit(0);
}
const PKG = 'com.shurikensquad.game'; fs.mkdirSync(out, { recursive: true });
const adb = (ms, ...a) => { try { return execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 64e6, timeout: ms, killSignal: 'SIGKILL' }); } catch (e) { return String(e.stdout || '') + String(e.stderr || ''); } };
const sleep = ms => new Promise(r => setTimeout(r, ms)), sh = c => { try { return execSync(c, { encoding: 'utf8', timeout: 90000 }).trim(); } catch (e) { return String(e.stdout || ''); } };
const pid = () => sh('pgrep -f "[q]emu-system" | head -1');
async function fresh(k) {   // a new emulator, its data wiped
  sh('pkill -9 -f "[q]emu-system"; pkill -9 -f "[e]mulator/emulator"; sleep 2; rm -f ~/.android/avd/*.avd/*.lock; adb kill-server; adb start-server');
  const log = fs.openSync(path.join(out, `emu-${k}.txt`), 'w');
  spawn(process.env.ANDROID_HOME + '/emulator/emulator', ['-port', '5554', '-avd', 'test', '-no-window', '-gpu', 'swiftshader_indirect', '-noaudio', '-no-boot-anim', '-camera-back', 'none', '-no-snapshot', '-wipe-data'], { stdio: ['ignore', log, log], detached: true }).unref();
  for (let i = 0; i < 90; i++) { await sleep(2000); if (adb(5000, 'shell', 'getprop', 'sys.boot_completed').trim() === '1') return true; } return false;
}
const R = []; let bt = false;
for (let k = 1; k <= +times; k++) {
  if (k > 1 && !(await fresh(k))) { R.push('no boot'); continue; }
  adb(8000, 'shell', 'settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed'); adb(8000, 'shell', 'settings', 'put', 'global', 'hide_error_dialogs', '1');
  let ok = false; for (let i = 0; i < 5 && !ok; i++) { ok = /Success/.test(adb(60000, 'install', '-r', '-g', apk)); if (!ok) await sleep(4000); } if (!ok) { R.push('no install'); continue; }
  const live = fs.openSync(path.join(out, `log-${k}.txt`), 'w'), lc = spawn('adb', ['logcat', '-v', 'time'], { stdio: ['ignore', live, 'ignore'] });
  const t0 = Date.now(), at = () => Math.round((Date.now() - t0) / 1000); adb(15000, 'shell', 'am', 'start', '-n', `${PKG}/.MainActivity`);
  let miss = 0, since = 0, res = 'ok';
  while (at() < 75) {
    await sleep(2000); const good = adb(5000, 'shell', 'echo', 'fine').includes('fine');
    if (good) { miss = 0; continue; } if (!miss) since = at(); if (++miss < 3) continue;
    res = 'froze@' + since;
    // where does it hang? every thread of the frozen emulator, once
    if (!bt && pid()) { bt = true; sh('which gdb || sudo apt-get install -y gdb > /dev/null 2>&1'); fs.writeFileSync(path.join(out, `threads-${k}.txt`), sh(`sudo gdb -p ${pid()} -batch -ex "set pagination off" -ex "thread apply all bt 14" 2>&1`)); }
    break;
  }
  lc.kill(); R.push(res); console.log(variant, k, res);
  if (res === 'ok' && k === 1) { try { fs.writeFileSync(path.join(out, 'end.png'), execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64e6, timeout: 20000 })); } catch (e) { /* no matter */ } }
}
const bad = R.filter(x => /froze/.test(x)).length, good = R.filter(x => x === 'ok').length;
console.log(`::${bad ? 'error' : 'notice'} title=lab ${variant}::${variant}: ${bad} of ${bad + good} froze (${R.join(' ')})`);
sh('pkill -9 -f "[q]emu-system"'); process.exit(0);

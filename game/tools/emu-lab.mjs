// Finds what in the interface kills the CI emulator's graphics: the same app with one part switched off at a time.
//   node tools/emu-lab.mjs patch <variant>          edits the built page (www/) before it goes into the app
//   node tools/emu-lab.mjs run <variant> <apk> <out> opens the app and watches the emulator for a minute and a half
import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [mode, variant, apk, out] = process.argv.slice(2);
const CSS = {
  noui: '#ui,#bar,#panel,#loading{display:none!important}',
  noload: '#loading{display:none!important}',
  noclip: '*,*::before,*::after{clip-path:none!important}',
  noanim: '*,*::before,*::after{animation:none!important;transition:none!important}',
  nosvg: 'svg{display:none!important}',
  noborderimg: '*,*::before,*::after{border-image:none!important}',
  noshadow: '*,*::before,*::after{box-shadow:none!important;text-shadow:none!important;filter:none!important}',
  nobg: '*,*::before,*::after{background-image:none!important}',
  nofont: '*{font-family:sans-serif!important}',
};
if (mode === 'patch') {
  if (CSS[variant]) { const f = 'www/index.html', s = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, s.replace('</head>', `<style>${CSS[variant]}</style></head>`)); }
  if (variant === 'nocanvas') { const f = 'www/game.js', s = fs.readFileSync(f, 'utf8'); if (!s.includes('function render() {')) throw new Error('render() not found'); fs.writeFileSync(f, s.replace('function render() {', 'function render() { return;')); }
  if (variant === 'noadmob') { const f = 'www/features/monetize.js', s = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, s.replace("'use strict';", "'use strict'; if (window.Capacitor && window.Capacitor.Plugins) delete window.Capacitor.Plugins.AdMob;")); }
  console.log('patched', variant); process.exit(0);
}
const PKG = 'com.shurikensquad.game'; fs.mkdirSync(out, { recursive: true });
const adb = (...a) => { try { return execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 64e6, timeout: 60000 }); } catch (e) { return String(e.stdout || '') + String(e.stderr || ''); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const alive = () => { try { return +execSync('ps aux | grep -c "[q]emu-system"', { encoding: 'utf8' }).trim() > 0; } catch (e) { return false; } };
for (let i = 0; i < 5; i++) { adb('wait-for-device'); if (/Success/.test(adb('install', '-r', '-g', apk))) break; await sleep(6000); }
adb('logcat', '-c');
const t0 = Date.now(), at = () => Math.round((Date.now() - t0) / 100) / 10; adb('shell', 'am', 'start', '-n', `${PKG}/.MainActivity`);
let died = null, n = 0;
while (at() < 90) {
  if (!alive()) { died = at(); break; }
  if (n++ % 3 === 0) { try { fs.writeFileSync(path.join(out, `t${String(Math.round(at())).padStart(3, '0')}.png`), execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64e6, timeout: 20000 })); } catch (e) { /* gone */ } }
  await sleep(1000);
}
let why = ''; try { why = execSync('sudo dmesg | grep -iE "segfault|qemu|traps|oom" | tail -4', { encoding: 'utf8' }).trim().replace(/\s+/g, ' '); } catch (e) { /* nothing there */ }
if (died === null) fs.writeFileSync(path.join(out, 'logcat.txt'), adb('logcat', '-d', '-v', 'time'));
const gl = died === null ? (adb('shell', 'dumpsys', 'SurfaceFlinger').match(/GLES:.*/) || [''])[0] : '';
console.log(`::${died === null ? 'notice' : 'error'} title=lab ${variant}::${variant}: ${died === null ? 'ALIVE after 90 s' : 'emulator died ' + died + ' s after the app was opened'} ${gl} ${why}`);
process.exit(0);

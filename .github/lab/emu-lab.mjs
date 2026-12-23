// Temporary: finds what kills the CI emulator's graphics: the same app with one part switched off at a time.
//   node emu-lab.mjs patch <variant>          (in game/) edits the built page (www/) before it goes into the app
//   node emu-lab.mjs run <variant> <apk> <out> opens the app and watches the emulator for a minute and a half
import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [mode, variant, apk, out] = process.argv.slice(2);
const CSS = {
  noui: '#ui,#bar,#panel,#loading{display:none!important}', noload: '#loading{display:none!important}',
  nodoor: '#loading>.ld-door{background:#1b1f2f!important;box-shadow:none!important}#loading>.ld-door::after{background:#8c1c2c!important}',
  noclip: '*,*::before,*::after{clip-path:none!important}', noanim: '*,*::before,*::after{animation:none!important;transition:none!important}',
  nofilter: '*,*::before,*::after{filter:none!important}', noshadow: '*,*::before,*::after{box-shadow:none!important;text-shadow:none!important;filter:none!important}',
};
const RET = { noair: [['www/features/visuals.js', 'function airPass(ctx) {']], nolight: [['www/features/visuals.js', 'function lightPass(ctx) {']], noweather: [['www/features/visuals.js', 'function weatherPass(ctx) {']],
  nosoft: [['www/game.js', "function grade() {"]], nocanvas: [['www/game.js', 'function render() {']] };
RET.plain = [...RET.noair, ...RET.nolight, ...RET.noweather, ...RET.nosoft];
if (mode === 'patch') {
  if (CSS[variant]) { const f = 'www/index.html', s = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, s.replace('</head>', `<style>${CSS[variant]}</style></head>`)); }
  for (const [f, a] of RET[variant] || []) { const s = fs.readFileSync(f, 'utf8'); if (!s.includes(a)) throw new Error('not found: ' + a); fs.writeFileSync(f, s.replace(a, a + ' return;')); }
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
  if (n++ % 2 === 0) { try { fs.writeFileSync(path.join(out, `t${String(Math.round(at())).padStart(3, '0')}.png`), execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64e6, timeout: 20000 })); } catch (e) { /* gone */ } }
  await sleep(1000);
}
let why = ''; try { why = execSync('sudo dmesg | grep -iE "segfault|qemu|traps|oom" | tail -4', { encoding: 'utf8' }).trim().replace(/\s+/g, ' '); } catch (e) { /* nothing there */ }
if (died === null) fs.writeFileSync(path.join(out, 'logcat.txt'), adb('logcat', '-d', '-v', 'time'));
const gl = died === null ? (adb('shell', 'dumpsys', 'SurfaceFlinger').match(/GLES:.*/) || [''])[0] : '';
console.log(`::${died === null ? 'notice' : 'error'} title=lab ${variant}::${variant}: ${died === null ? 'ALIVE after 90 s' : 'emulator died ' + died + ' s after the app was opened'} ${gl} ${why}`);
process.exit(0);

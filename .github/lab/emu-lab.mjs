// Temporary: finds what kills the CI emulator's graphics: the same app with one part switched off at a time.
//   node emu-lab.mjs patch <variant>          (in game/) edits the built page (www/) before it goes into the app
//   node emu-lab.mjs run <variant> <apk> <out> opens the app and watches the emulator for two and a half minutes
import { execFileSync, execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [mode, variant, apk, out, how = ''] = process.argv.slice(2);   // how: settle = the phone rests 45 s after its start, noshot = no pictures taken
const PIC = 'url(assets/ui/kit/ld.png)', DOOR = '#loading>.ld-door', BAND = '#loading>.ld-door::after';
const GRAD = 'linear-gradient(var(--ink) 0 var(--u),#ffd769 0 calc(2*var(--u)),#b8741f 0 calc(3*var(--u)),var(--ink) 0 calc(4*var(--u)),#8c1c2c 0 calc(100% - 4*var(--u)),var(--ink) 0 calc(100% - 3*var(--u)),#ffd769 0 calc(100% - 2*var(--u)),#b8741f 0 calc(100% - var(--u)),var(--ink) 0)';
const CSS = {
  noload: '#loading{display:none!important}',
  nodoor: `${DOOR}{background:#1b1f2f!important;box-shadow:none!important}${BAND}{background:#8c1c2c!important}`,
  dnograd: `${BAND}{background-image:${PIC}!important;background-color:#8c1c2c!important}`,
  dgradonly: `${BAND}{background:${GRAD}!important}`,
  dnopic: `${DOOR}{background-image:none!important}`,
  dnoafter: `${BAND}{display:none!important}`,
  dnowill: `${DOOR}{will-change:auto!important}`,
  dnobox: `${DOOR}{box-shadow:none!important}`,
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
if (how === 'settle') await sleep(45000);
adb('logcat', '-c');
const live = fs.openSync(path.join(out, 'logcat-live.txt'), 'w'); spawn('adb', ['logcat', '-v', 'time'], { stdio: ['ignore', live, 'ignore'], detached: true }).unref();   // the last words before it goes
const t0 = Date.now(), at = () => Math.round((Date.now() - t0) / 100) / 10; adb('shell', 'am', 'start', '-n', `${PKG}/.MainActivity`);
let died = null, n = 0;
while (at() < 150) {
  if (!alive()) { died = at(); break; }
  if (how !== 'noshot' && n++ % 2 === 0) { try { fs.writeFileSync(path.join(out, `t${String(Math.round(at())).padStart(3, '0')}.png`), execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64e6, timeout: 20000 })); } catch (e) { /* gone */ } }
  await sleep(1000);
}
let why = ''; try { why = execSync('sudo dmesg | grep -iE "segfault|qemu|traps|oom" | tail -4', { encoding: 'utf8' }).trim().replace(/\s+/g, ' '); } catch (e) { /* nothing there */ }
if (died === null) fs.writeFileSync(path.join(out, 'logcat.txt'), adb('logcat', '-d', '-v', 'time'));
const gl = died === null ? (adb('shell', 'dumpsys', 'SurfaceFlinger').match(/GLES:.*/) || [''])[0] : '';
console.log(`::${died === null ? 'notice' : 'error'} title=lab ${variant}${how ? '-' + how : ''}::${variant}${how ? '-' + how : ''}: ${died === null ? 'ALIVE after 150 s' : 'emulator died ' + died + ' s after the app was opened'} ${gl} ${why}`);
process.exit(0);

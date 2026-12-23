// Temporary: finds what freezes the CI emulator's graphics: the same app with one part switched off, several fresh starts each.
//   node emu-lab.mjs patch <variant>                    (in game/) edits the built page (www/) before it goes into the app
//   node emu-lab.mjs run <variant> <apk> <out> <times>  opens the app on a fresh emulator again and again; counts the freezes
import { execFileSync, execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [mode, variant, apk, out, times = '6'] = process.argv.slice(2);
const BAND = '#loading>.ld-door::after', PIC = 'url(assets/ui/kit/ld.png)', AT = 'calc(-448*var(--u)) top calc(-166*var(--u))';
const G9 = 'linear-gradient(var(--ink) 0 var(--u),#ffd769 0 calc(2*var(--u)),#b8741f 0 calc(3*var(--u)),var(--ink) 0 calc(4*var(--u)),#8c1c2c 0 calc(100% - 4*var(--u)),var(--ink) 0 calc(100% - 3*var(--u)),#ffd769 0 calc(100% - 2*var(--u)),#b8741f 0 calc(100% - var(--u)),var(--ink) 0)';
const bar = '#loading .ld-bar i{background:linear-gradient(#fff0b0 0 var(--u),#ffc53d 0 calc(4*var(--u)),#d98419 0)!important;box-shadow:none!important}';
const band = `${BAND}{background:${PIC} left ${AT}/calc(900*var(--u)) calc(480*var(--u)) no-repeat,${G9}!important}#loading>.ld-door.l::after{background-position:right ${AT},0 0!important}`;
const CSS = { putbar: bar, putband: band, putboth: bar + band };
// a bare page with six bars of one kind, their width changing with every frame
const C9 = ['#10111c', '#ffd769', '#b8741f', '#10111c', '#8c1c2c', '#10111c', '#ffd769', '#b8741f', '#10111c'];
const MINI = { solid: '#ffc53d', '2h': 'linear-gradient(#fff0b0 0 2px,#ffc53d 0)', '3h': 'linear-gradient(#fff0b0 0 2px,#ffc53d 0 8px,#d98419 0)', '5h': 'linear-gradient(#10111c 0 2px,#ffd769 0 4px,#b8741f 0 6px,#10111c 0 8px,#8c1c2c 0)',
  '9h': `linear-gradient(${C9.map((c, i) => `${c} 0 ${2 * i + 2}px`).join(',')})`, '3s': 'linear-gradient(#fff0b0,#ffc53d,#d98419)', '9s': `linear-gradient(${C9.join(',')})` };
// every linear-gradient of three or more colours in the styles becomes "none"
function no3(s) { let out = ''; for (let i; (i = s.search(/(repeating-)?linear-gradient\(/)) >= 0;) { let d = 0, n = 1, j = s.indexOf('(', i); const k = j; do { if (s[j] === '(') d++; if (s[j] === ')') d--; if (s[j] === ',' && d === 1) n++; j++; } while (d); if (/^\(\s*(-?\d+deg|to )/.test(s.slice(k, j))) n--; out += s.slice(0, i) + (n >= 3 ? 'none' : s.slice(i, j)); s = s.slice(j); } return out + s; }
if (mode === 'patch') {
  if (CSS[variant]) { const f = 'www/index.html', s = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, s.replace('</head>', `<style>${CSS[variant]}</style></head>`)); }
  if (variant.startsWith('fixall')) for (const f of ['ui/hud.css', 'ui/sheet.css', 'ui/moments.css', 'ui/pages.css', 'features/boot.css']) fs.writeFileSync('www/' + f, no3(fs.readFileSync('www/' + f, 'utf8')));
  if (variant.startsWith('m-')) fs.writeFileSync('www/index.html', `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#1b1f2f}.b{height:24px;margin:40px 60px;width:0;background:${MINI[variant.slice(2)]}}</style></head><body>${'<div class="b"></div>'.repeat(6)}<script>let t=0;(function f(){t++;document.querySelectorAll('.b').forEach((e,i)=>e.style.width=((t*1.7+i*30)%260)+'px');requestAnimationFrame(f)})()</script></body></html>`);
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
sh('which gdb || sudo apt-get install -y gdb > /dev/null 2>&1');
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
    const p = pid(); if (!bt && p) { bt = true; fs.writeFileSync(path.join(out, `threads-${k}.txt`), sh(`sudo gdb -p ${p} -batch -ex "set pagination off" -ex "thread apply all bt 14" 2>&1`)); }
    break;
  }
  lc.kill(); R.push(res); console.log(variant, k, res);
  if (res === 'ok' && k === 1) { try { fs.writeFileSync(path.join(out, 'end.png'), execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64e6, timeout: 20000 })); } catch (e) { /* no matter */ } }
}
const bad = R.filter(x => /froze/.test(x)).length, good = R.filter(x => x === 'ok').length;
console.log(`::${bad ? 'error' : 'notice'} title=lab ${variant}::${variant}: ${bad} of ${bad + good} froze (${R.join(' ')})`);
sh('pkill -9 -f "[q]emu-system"'); process.exit(0);

// A boss has room: on phones of several sizes, with and without a camera hole, its head stands under the top bar, its words,
// the news and the big calls stand neither on that bar nor on its body, on each other, on the buttons or on the rewards, and
// no number rises behind the bar. Every boss's place is asked for, three of them fight. The real scale of each screen counts
// (whole device pixels), so every size has its own browser. The squad has room too: led to the lower edge it stays above
// the upgrade cards, also over a gesture bar.
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../../index.html');
const SCREENS = [[360, 640, 2, 0, 0], [360, 780, 3, 28, 48], [412, 915, 2.625, 52, 24], [360, 800, 2, 24, 0], [390, 844, 3, 47, 34], [1280, 800, 1, 0, 0]], FIGHTS = ['Raiden', 'TenguRed', 'GiantFrog'];
(async () => {
  const errs = [], todo = SCREENS.map((s, i) => [s, FIGHTS[i % 3]]); let seen = 0;
  const lane = async () => { for (let job; (job = todo.shift());) {
    const [[w, h, d, cut, low], key] = job, at = `${w}x${h}@${d}${cut ? ' hole ' + cut : ''}`, b = await chromium.launch({ args: ['--allow-file-access-from-files', '--force-device-scale-factor=' + d, `--window-size=${w},${h}`] });
    const p = await (await b.newContext({ viewport: null, locale: 'tr-TR' })).newPage(); p.on('pageerror', e => errs.push(`${at}: ${e.message}`));
    await p.goto(URL); await p.waitForFunction(() => window.SS && SS.R.heroes.length > 0 && SS.story && SS.unlock); await p.waitForTimeout(500);
    const r = await p.evaluate(async ([cut, low, key, first]) => {
      document.documentElement.style.setProperty('--cut-t', cut + 'px'); document.documentElement.style.setProperty('--cut-b', low + 'px'); const bad = [], wait = ms => new Promise(r => setTimeout(r, ms)), R = SS.R, z = () => SS.uz || 1;
      const box = q => { const e = typeof q === 'string' ? document.querySelector(q) : q; if (!e || !e.offsetWidth || getComputedStyle(e).opacity < 0.5) return null; const r = e.getBoundingClientRect(); return { l: r.left - SS.gx(), r: r.right - SS.gx(), t: r.top, b: r.bottom }; };
      const on = (a, b, g = 1) => a && b && Math.min(a.r, b.r) - Math.max(a.l, b.l) > g && Math.min(a.b, b.b) - Math.max(a.t, b.t) > g;
      const words = e => { if (!box(e)) return null; const g = document.createRange(); g.selectNodeContents(typeof e === 'string' ? document.querySelector(e) : e); const L = [...g.getClientRects()].filter(r => r.width > 1); if (!L.length) return null; return { l: Math.min(...L.map(r => r.left)) - SS.gx(), r: Math.max(...L.map(r => r.right)) - SS.gx(), t: Math.min(...L.map(r => r.top)), b: Math.max(...L.map(r => r.bottom)) }; };
      const buttons = () => [...document.querySelectorAll('#ui .side .sbtn,#ui .side .sbtn>span')].map(box).filter(Boolean), lid = () => box('.top').b;
      const body = () => { const B = R.boss, f = SS.AF['b_' + B.key + '_0'], hw = f[2] * SS.P * 0.3; return { l: B.x - hw, r: B.x + hw, t: B.y - SS.bossTall(B) + 4, b: B.y - 4 }; };
      let st = 1; for (let i = 1; i < 60; i++) if (SS.bossKeyAt(i) === key) { st = i; break; }
      SS.save.login.last = SS.clock.dayStr(); Object.assign(SS.save, { stage: st, best: st, team: 3 }); SS.save.lv = { power: 20, speed: 10, money: 5 }; SS.setupHeroes(); SS.unlock.all(); SS.closePanel();
      const clear = () => document.querySelectorAll('.un-card,.fl-card,.dlg-ov').forEach(x => x.remove()); clear(); SS.save.sub = SS.SUBS; await wait(4600); clear();   // the rank banner of the jump goes by
      SS.save.bossReady = true; SS.startBoss(); const B = R.boss; if (!B) return { bad: ['no boss came'], n: 0 }; B.maxHp = B.hp = 1e30; B.t = 60; R.sq.maxHp = R.sq.hp = 1e12; SS.story.say(B, 0, 2600, 2700);
      // 1. every boss's place: under the bar, far enough from the squad, room for words between them
      let n = 0; const U = SS.U; for (const k of Object.keys(SS.BOSSES)) { const q = { key: k }, foot = SS.bossFoot(q), head = foot - SS.bossTall(q); n++; if (head < lid() + 2) bad.push(`${k}: its head is ${Math.round(lid() - head)}px behind the top bar`); if ((SS.F.S.y - foot) / 0.6 < 150 * U) bad.push(`${k} stands too close to the squad`); if (foot > document.querySelector('.cards').getBoundingClientRect().top - 60) bad.push(`${k} stands on the cards`); }
      if (first) {   // the empty rows over each head, as game.js knows them (BOSS_AIR)
        const im = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = SS.atlasImg.src; }), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
        for (const k of Object.keys(SS.BOSSES)) { let air = 99; for (let i = 0; SS.AF[`b_${k}_${i}`]; i++) { const f = SS.AF[`b_${k}_${i}`]; c.width = f[2]; c.height = f[3]; x.drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); const D = x.getImageData(0, 0, f[2], f[3]).data; let y = 0; while (y < f[3] && !D.subarray(y * f[2] * 4, (y + 1) * f[2] * 4).some((v, j) => j % 4 === 3 && v > 120)) y++; air = Math.min(air, y); }
          const known = Math.round((SS.bossH({ key: k }) - SS.bossTall({ key: k })) / SS.P); if (known !== air) bad.push(`${k}: ${air} empty rows over its head, BOSS_AIR says ${known}`); }
      }
      // 2. the fight: what is on the screen, looked at many times
      const say = new Set(), look = when => { clear(); const T = box('.top'), bub = R.boss || R.leavingBoss ? box('.bs-say.on p') : box('.bs-say.on p'), note = words('#toast.show'), call = words('#evoTag.show'), loot = [...document.querySelectorAll('#loot .lt')].map(box).filter(Boolean), Q = [['its words', bub], ['the news', note], ['the call', call]].filter(q => q[1]);
        for (const [a, q] of Q) { if (on(q, T, 2)) say.add(`${when}: ${a} on the top bar`); if (R.boss && R.boss.arrive >= 1 && !R.boss.leap && !R.boss.dash && !R.boss.mv && on(q, body(), 3)) say.add(`${when}: ${a} on the boss`); for (const g of buttons()) if (on(q, g, 2)) say.add(`${when}: ${a} on a side button`); for (const g of loot) if (on(q, g, 2)) say.add(`${when}: ${a} on the rewards`); if (q.l < 0 || q.r > SS.W) say.add(`${when}: ${a} over the edge`); for (const [c, v] of Q) if (c !== a && on(q, v, 2)) say.add(`${when}: ${a} and ${c} on each other`); }
        const edge = document.querySelector('.cards').getBoundingClientRect().top; if (loot.some(g => g.b > edge + 1)) say.add(`${when}: the rewards on the upgrade cards`);
        if (R.boss) for (const t of R.txt) if ((t.kind === 'dmg' || t.kind === 'crit') && t.life > 0.15 && t.y - t.h / 2 < lid() - 2) say.add(`${when}: a number ${Math.round(lid() - t.y + t.h / 2)}px behind the top bar`); return { bub, note, call }; };
      const during = async (when, ms, f) => { const t0 = performance.now(); let got = {}; while (performance.now() - t0 < ms) { const q = look(when); for (const k in q) if (q[k]) got[k] = 1; if (f) f(q); await wait(60); } return got; };
      await wait(1500); let g = await during('arrival', 1300); await wait(1); SS.toast('Yol kenarındaki hayvanlara dokun: dost olursunuz'); g = await during('its words', 2300); if (!g.bub) bad.push('it said nothing'); if (g.note) bad.push('a note came while it spoke');
      g = await during('the news', 1900); if (!g.note) bad.push('the note that waited never came');
      SS.toast('Boss üzerindeki hedefe dokun: büyük hasar!'); await wait(120); B.hp = B.maxHp * 0.49; g = await during('rage', 1700); if (!g.call) bad.push('no call at its rage');
      await wait(600); B.hp = B.maxHp * 0.29; g = await during('its second phase', 900); if (!g.call) bad.push('no call at its second phase');
      B.hp = 1; g = await during('its end', 2900); if (!g.bub) bad.push('no last words');
      // 3. the squad, led down as far as it goes
      const t1 = performance.now(), edge = document.querySelector('.cards').getBoundingClientRect().top; let deep = -99; while (performance.now() - t1 < 1300) { R.sq.y = 1e4; if (performance.now() - t1 > 900) deep = Math.max(deep, ...R.heroes.map(q => q.y - edge)); await wait(16); }
      if (deep > 1) bad.push(`led down, a ninja stands ${Math.round(deep)}px behind the cards`); if (SS.F.S.y > edge - 24 * U) bad.push('the squad is at home behind the cards');
      return { bad: [...bad, ...say], n };
    }, [cut, low, key, w === 360 && h === 640]);
    seen += r.n; for (const e of r.bad) errs.push(`${at} ${key}: ${e}`); await b.close(); } };
  await Promise.all([lane(), lane(), lane()]);
  console.log(seen, 'places of bosses on', SCREENS.length, 'screens');
  console.log('errors', errs.length ? errs.slice(0, 30) : 'none'); process.exit(errs.length ? 1 : 0);
})();

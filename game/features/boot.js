/* Shuriken Squad — the loading screen (index.html #loading, features/boot.css).
   A curtain of two dyed halves covers the screen; on its crest the spinning shuriken, the name, and a thread that is
   sewn as the game loads (page parsed → game code run → sprite atlas → fonts) with the captain running at its needle.
   It stays at least ~1.3 s, so a fast phone does not flash it, and when the game is ready (game.js calls SSBoot.done)
   the crest fades and the halves are drawn apart onto the living field. Reduced motion: a plain fade. Under automation (tests) it
   steps aside at once, as before. Loaded right after assets/atlas.js, before the game. */
'use strict';
(() => {
  const el = document.getElementById('loading'); if (!el) return;
  const t0 = performance.now(), auto = !!navigator.webdriver;
  const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const fill = document.getElementById('ldFill'), cv = document.getElementById('ldRun'), pc = document.getElementById('ldPct');
  let target = 12, shown = 0, done = null, leaving = false, raf = 0;
  const up = v => { target = Math.max(target, v); };
  if (document.readyState !== 'loading') up(25); else document.addEventListener('DOMContentLoaded', () => up(25));

  // the captain running in place on the bar, from the atlas the game is loading anyway (same URL, one download)
  const A = window.ATLAS, F = A && A.frames, img = new Image(); let imgOk = false;
  if (F) { img.onload = () => { imgOk = true; up(70); }; img.src = 'assets/atlas.png?f=' + (Object.keys(F).length + (A.glyphTop || 0)); }
  const g = cv && cv.getContext('2d'); if (g) g.imageSmoothingEnabled = false;

  function tick(now) {
    // the bar eases toward what is known to be loaded, and creeps a little past it so it never looks stuck
    const creep = Math.min(target + 8, 96);
    shown += ((shown < target ? target : creep) - shown) * (shown < target ? 0.12 : 0.008);
    if (window.SS && window.SS.R) up(55);
    if (fill) fill.style.width = shown.toFixed(1) + '%';
    if (pc) pc.textContent = Math.floor(shown) + '%';
    if (g && imgOk) {
      const f = F['h_NinjaBlue_r' + (Math.floor(now / 90) % 4)];
      g.clearRect(0, 0, cv.width, cv.height);
      if (f) g.drawImage(img, f[0], f[1], f[2], f[3], 0, (Math.floor(now / 180) % 2), 16, 16);
      cv.style.left = 'calc(' + shown.toFixed(1) + '% - 22px)';
    }
    if (done && !leaving && shown > 98.5 && now - t0 > 1300) leave();
    if (!leaving) raf = requestAnimationFrame(tick);
  }

  function leave() {
    leaving = true; cancelAnimationFrame(raf);
    if (fill) fill.style.width = '100%'; if (pc) pc.textContent = '100%';
    const cb = done; done = null;
    const end = () => { el.classList.add('hidden'); el.classList.remove('open', 'fade'); };
    if (calm()) { el.classList.add('fade'); setTimeout(end, 260); }
    else { el.classList.add('open'); setTimeout(end, 760); }
    if (typeof cb === 'function') cb();
  }

  window.SSBoot = {
    // the game is ready: finish the bar and open the doors (cb runs as they start to open)
    done(cb) {
      done = cb || true; target = 100;
      if (auto) { shown = 100; leaving = true; cancelAnimationFrame(raf); el.classList.add('hidden'); if (typeof cb === 'function') cb(); }
    },
    fonts() { up(90); },
  };
  raf = requestAnimationFrame(tick);
})();

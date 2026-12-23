/* Shuriken Squad — feel: the motion around the menus (features/feel.css draws it, with the ribbon's entrance, the
   upgrade-card glint and the loading fade).
   1. A panel leaves the way it came: it sinks and fades while the backdrop clears. It counts as closed at once, so
      nothing that checks it has to wait.
   2. A new tab's content slides in from the side of the tab that was tapped; a tapped settings switch slides its knob.
   3. Rewards taken in a menu fly to the wallet: gems and gold claimed with a tap burst out of that button and arc
      to their chip, which counts up as they land (game.js shows save.gems - R.gemsHold, save.money - R.moneyHold).
      The mine and the piggy bank throw their own gems, so they are left alone.
   Off with reduced motion and in power save; fewer pieces on low graphics. Load after every feature. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS || !SS.HOOKS || !SS.HOOKS.panelClose) return;
  const R = SS.R, save = SS.save, $ = id => document.getElementById(id);
  const mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const still = () => !!(mq && mq.matches) || !!R.psave || document.hidden;

  // ---------------- 1. panel exit: the panel is hidden at once as before (every check sees it closed), but for .17 s
  // p-closing keeps it on screen, untouchable, while it sinks and fades (features/feel.css); a panel opened in the
  // meantime ends that at once
  const host = $('panel'); let closeT = 0;
  SS.HOOKS.panelClose.push(() => {
    if (still() || !host) return;
    host.classList.remove('p-closing'); void host.offsetWidth; host.classList.add('p-closing');
    clearTimeout(closeT); closeT = setTimeout(() => host.classList.remove('p-closing'), 170);
  });
  if (host) new MutationObserver(() => { if (!host.classList.contains('hidden') && host.classList.contains('p-closing')) { clearTimeout(closeT); host.classList.remove('p-closing'); } })
    .observe(host, { attributes: true, attributeFilter: ['class'] });

  // ---------------- 2. tabs: the new tab's content slides in from the side of the tab that was tapped (only what follows
  // the tab row moves; a header above it, as in Ninja Yolu, stays put)
  // A settings switch rebuilds the whole panel, so its knob would jump: the switch that was tapped slides instead.
  const body = $('pBody'); let tabAt = 0, tabDir = '', tabT = 0, flip = null;
  if (body) {
    body.addEventListener('click', e => {
      if (!e.target.closest) return;
      const sw = e.target.closest('.fa-toggle'); if (sw) flip = { i: [...body.querySelectorAll('.fa-toggle')].indexOf(sw), at: performance.now() };
      const b = e.target.closest('.dex-tabs > .btn.grey'); if (!b) return;   // an inactive tab
      const row = [...b.parentNode.children], on = row.findIndex(x => !x.classList.contains('grey'));
      tabAt = performance.now(); tabDir = row.indexOf(b) > on ? 'p-tr' : 'p-tl';
    }, true);
    new MutationObserver(() => {
      if (flip && performance.now() - flip.at < 400 && !still()) { const sw = body.querySelectorAll('.fa-toggle')[flip.i]; if (sw) sw.classList.add('p-flip'); }
      flip = null;
      if (!tabAt || performance.now() - tabAt > 400 || still()) return;
      tabAt = 0; clearTimeout(tabT);
      body.classList.remove('p-tabin', 'p-tl', 'p-tr'); void body.offsetWidth; body.classList.add('p-tabin', tabDir);
      tabT = setTimeout(() => body.classList.remove('p-tabin', 'p-tl', 'p-tr'), 240);
    }).observe(body, { childList: true });
  }

  // ---------------- 3. rewards fly to the wallet
  let tap = { t: -1e9, x: 0, y: 0, ui: false };
  addEventListener('pointerup', e => {
    const t = e.target, ui = !!(t && t.closest && t.closest('#panel,.ch-ov,.ks-ov,.mz-ov,.pk-ov,.ko-card,.un-card'));
    tap = { t: performance.now(), x: e.clientX, y: e.clientY, ui };
  }, true);
  const fresh = () => tap.ui && performance.now() - tap.t < 900;

  let tone = 0;
  function land(b, kind) {
    b.got++;   // flights take different times: whichever lands last brings the rest
    const part = b.got >= b.n ? b.left : Math.min(b.share, b.left); b.left -= part;
    const hold = kind === 'gem' ? 'gemsHold' : 'moneyHold';
    R[hold] = Math.max(0, (R[hold] || 0) - part); if (R[hold] < 1e-6) R[hold] = 0;
    if (kind === 'gem') { const ch = $('gems') && $('gems').parentNode; if (ch) { ch.classList.remove('gpop'); void ch.offsetWidth; ch.classList.add('gpop'); } }
    else R.walletPop = 0.12;   // game.js lights the gold chip
    if (SS.sfx) SS.sfx('tick', 0.02, undefined, 7 + Math.min(9, tone++));
    if (!b.felt) { b.felt = true; if (SS.vibrate) SS.vibrate(12); }
    if (SS.refreshUI) SS.refreshUI();
  }
  // o (optional): { x, y } where the flight starts (else the last tap), held: the caller has already put the amount
  // on hold (R.gemsHold / R.moneyHold) so the wallet never showed it. True when the flight left; on false a held
  // amount is the caller's to release.
  function fly(kind, amount, o) {
    if (still() || !(amount > 0)) return false;
    const val = $(kind === 'gem' ? 'gems' : 'money'), chip = val && val.parentNode, cr = chip && chip.getBoundingClientRect();
    if (!cr || !cr.width) return false;
    const low = save.eco || R.fx >= 2;
    const n = low ? 4 : kind === 'gem' ? Math.max(3, Math.min(10, Math.round(2 + Math.log2(amount + 1) * 1.5))) : 8;
    const hold = kind === 'gem' ? 'gemsHold' : 'moneyHold';
    if (!(o && o.held)) R[hold] = (R[hold] || 0) + amount;
    const b = { left: amount, share: amount / n, n, got: 0, felt: false };
    tone = 0;
    const sx = o ? o.x : tap.x, sy = o ? o.y : tap.y, tx = cr.left + cr.height * 0.45, ty = cr.top + cr.height / 2;   // into the chip's icon
    const finish = im => { if (!im.isConnected) return; im.remove(); land(b, kind); };
    for (let i = 0; i < n; i++) {
      const im = document.createElement('img'); im.className = 'p-fly'; im.alt = '';
      im.src = `assets/ui/${kind === 'gem' ? 'gem' : 'coin'}.png`;
      document.body.appendChild(im);
      // out of the button in a small burst, then an arc that speeds up into the chip
      const a = Math.random() * Math.PI * 2, rr = 16 + Math.random() * 28;
      const bx = sx + Math.cos(a) * rr, by = sy + Math.sin(a) * rr * 0.7 - 12;
      const cx = (bx + tx) / 2 + (Math.random() - 0.5) * 140, cy = Math.min(by, ty) - 30 - Math.random() * 70;
      const kf = [{ transform: `translate(${sx}px,${sy}px) scale(.3)`, opacity: 0, offset: 0, easing: 'cubic-bezier(.2,.9,.3,1)' },
        { transform: `translate(${bx}px,${by}px) scale(1.2)`, opacity: 1, offset: 0.24 }];
      for (let j = 1; j <= 6; j++) {
        const s = j / 6, t = s * s, u = 1 - t;
        kf.push({ transform: `translate(${u * u * bx + 2 * u * t * cx + t * t * tx}px,${u * u * by + 2 * u * t * cy + t * t * ty}px) scale(${(1.2 - 0.5 * t).toFixed(3)})`, opacity: 1, offset: 0.24 + 0.76 * s });
      }
      const an = im.animate(kf, { duration: 640 + Math.random() * 160, delay: i * 45, fill: 'both' });
      an.onfinish = an.oncancel = () => finish(im);
    }
    setTimeout(() => {   // a stuck flight (app sent to the background) never hides a reward for long
      if (b.left > 0) { R[hold] = Math.max(0, (R[hold] || 0) - b.left); b.left = 0; b.got = b.n; if (SS.refreshUI) SS.refreshUI(); }
    }, 2600);
    return true;
  }

  // gold: the features give it through SS.addMoney (kills and the boss go through game.js directly)
  const addMoney = SS.addMoney;
  if (typeof addMoney === 'function') SS.addMoney = (v, x, y, n) => { const ui = fresh() && v > 0 && !still(); addMoney(v, x, y, ui ? 0 : n); if (ui) fly('coin', v); };
  // gems: the features add them to the save; a rise right after a tap in a menu flies from that tap. Checked in the
  // render hook, which runs before game.js writes the wallet, so the new total never shows before the gems land
  let lastG = save.gems;
  SS.HOOKS.render.push(() => {
    const g = save.gems;
    if (g > lastG && fresh() && !document.querySelector('.fb-fly')) fly('gem', g - lastG);
    lastG = g;
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { R.gemsHold = 0; R.moneyHold = 0; } });
  SS.feel = { fly };
})();

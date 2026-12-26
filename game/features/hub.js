/* Shuriken Squad — "Meydan" hub: the Görev button opens one panel with tabs (Görevler · Arena · Kule · Başarım · Sıralama).
   Each feature builds its own tab; this file only draws the tab bar. Load before missions/tower/achievements. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) return;
  const TABS = [
    { k: 'missions', icon: 'ic_missions', label: 'Görevler', open: () => SS.missions && SS.missions.open(), badge: () => 0 },
    { k: 'surv', icon: 'ic_death', label: 'Arena', open: () => SS.survival && SS.survival.open(), badge: () => (SS.survival && SS.survival.free() ? 1 : 0) },
    { k: 'tower', icon: 'ic_towerach', label: 'Kule', open: () => SS.tower && SS.tower.open(), badge: () => (SS.tower ? SS.tower.attempts() : 0) },
    { k: 'ach', icon: 'cup', label: 'Başarım', open: () => SS.ach && SS.ach.open(), badge: () => (SS.ach ? SS.ach.ready() : 0) },
    { k: 'rank', icon: 'ic_rank', label: 'Sıralama', open: () => SS.ranking && SS.ranking.open(), badge: () => 0 },
  ];
  function tabs(body, active) {
    const list = TABS.filter(x => !SS.unlocked || SS.unlocked(x.k));
    if (list.length < 2) return;
    const t = SS.el(`<div class="dex-tabs hub-tabs">${list.map(x => { const b = x.badge(); return `<button class="btn ${x.k === active ? 'purple' : 'grey'}" data-k="${x.k}"><img src="assets/ui/${x.icon}.png" alt=""><span>${x.label}</span>${b ? `<i>${b}</i>` : ''}</button>`; }).join('')}</div>`);
    t.querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.k === active) return; SS.sfx('tick', 0); TABS.find(x => x.k === b.dataset.k).open(); });
    body.appendChild(t);
  }
  // the fight goes on under an open page: what the page says about it is looked at again twice a second, until the page is
  // left (a closed page stays in the document, hidden: drawing it anew would open it over the fight)
  function watch(el, key, draw) { let k = key(); const t = setInterval(() => { if (!el.isConnected || document.getElementById('panel').classList.contains('hidden')) { clearInterval(t); return; } const n = key(); if (n !== k) { k = n; draw(); } }, 500); }
  // where an element ends in the page's layout (on the screen the blocks of a page just opened are still sliding into place)
  function foot(e, body) { let y = e.offsetHeight; while (e && e !== body && body.contains(e)) { y += e.offsetTop; e = e.offsetParent; if (e && e !== body) y += e.clientTop; } return y - (e === body ? 0 : body.offsetTop); }
  // what a page leads to is in sight and clear of the boss medal: on a low screen the pictures above it give up height, down to
  // min art pixels. Asked for in the frame after the page was opened, before a scene is drawn. -> what is still missing
  function fit(btn, body, pics, min) { const u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 2, over = () => foot(btn, body) + 24 - body.clientHeight, n = over(); if (n > 0) for (const e of pics) { const h0 = e.offsetHeight, h = Math.max(min, Math.floor((h0 - n) / u)) * u; if (h < h0) e.style.height = h + 'px'; } return over(); }
  SS.hub = { tabs, watch, foot, fit };
})();

/* Shuriken Squad feature: Tılsımlar (charms) + the shared chest-opening moment.
   Three slots: Saldırı (damage), Servet (gold), Koruma (less damage taken + more squad HP). Charms drop — never
   for money, never random-paid — from first boss clears, Kule floors and now and then from repeat bosses. The best
   charm of each slot is worn automatically; three of the same tier merge into one of the next tier (max 10).
   SS.chest(rewards, title) plays the chest moment: the chest shakes, bursts open and the rewards pop out one by one. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) return;
  const save = SS.save, MAX = 10;
  const SLOTS = [
    { k: 'atk', name: 'Saldırı Tılsımı', icon: 'ic_charm_atk', col: 'red', fx: t => `+%${12 * t} hasar` },
    { k: 'gold', name: 'Servet Tılsımı', icon: 'ic_charm_gold', col: 'yellow', fx: t => `+%${12 * t} altın` },
    { k: 'guard', name: 'Koruma Tılsımı', icon: 'ic_charm_guard', col: 'blue', fx: t => `-%${4 * t} alınan hasar · +%${8 * t} can` },
  ];
  if (!save.charm || typeof save.charm !== 'object') save.charm = {};
  for (const s of SLOTS) if (!Array.isArray(save.charm[s.k])) save.charm[s.k] = Array(MAX + 1).fill(0);
  const C = save.charm;
  const best = k => { for (let t = MAX; t >= 1; t--) if (C[k][t] > 0) return t; return 0; };
  const M = SS.MODS;
  M.dmg.push(() => 1 + 0.12 * best('atk'));
  M.money.push(() => 1 + 0.12 * best('gold'));
  M.taken.push(() => 1 - 0.04 * best('guard'));
  M.hp.push(() => 1 + 0.08 * best('guard'));
  const mergeable = () => SLOTS.some(s => C[s.k].some((n, t) => t >= 1 && t < MAX && n >= 3));

  function give(k, tier, n = 1) { C[k][tier] = (C[k][tier] || 0) + n; SS.persist(); SS.refreshUI(); paintTeam(); }
  const rnd = () => SLOTS[Math.floor(Math.random() * SLOTS.length)].k;

  // ---------------- drops
  SS.HOOKS.bossWin.push(b => {
    const first = save.stage >= (save.best || 1);   // hooks run before the stage advances
    if (!first && Math.random() > 0.25) return;
    const tier = Math.max(1, Math.min(4, 1 + Math.floor((save.stage - 1) / 15))), k = rnd();
    // no chest popup after bosses (the skill-card choice is already the boss reward moment): the charm is added
    // quietly with a short toast; the Takım button shows when a merge is possible
    give(k, tier); setTimeout(() => { const sl = SLOTS.find(s => s.k === k); if (!(SS.loot && SS.loot(sl.icon, `${sl.name} ${tier}`))) SS.toast(`+${sl.name} ${tier}`); }, 950);
  });
  SS.HOOKS.tower && SS.HOOKS.tower.push(f => {
    const tier = Math.max(1, Math.min(6, 1 + Math.floor(f / 8))), k = rnd(), n = f % 10 === 0 ? 2 : 1;
    if (f % 5 !== 0) return;   // every 5th floor
    give(k, tier, n); setTimeout(() => chest([{ icon: SLOTS.find(s => s.k === k).icon, label: `${n} × ${SLOTS.find(s => s.k === k).name} ${tier}` }], `Kule ${f}. kat sandığı`), 1200);
  });

  // ---------------- chest moment (shared)
  let busy = false;
  // what is inside is given and saved first; the show only tells it (closing the app during the show used to lose it)
  function chest(items, title = 'Sandık') {
    for (const i of items) if (i.apply) { try { i.apply(); } catch (e) { console.error(e); } }
    SS.persist(); SS.refreshUI(); if (busy) return;
    busy = true; show(items, title);
  }
  const GLOW = { gem: 'blue', coin: 'gold', ic_scroll: 'amber', ic_starstone: 'blue', ic_ticket: 'red', ic_amulet: 'violet', ic_boost: 'red', ic_rapid: 'red', cm_atk: 'red', cm_gold: 'gold', cm_guard: 'blue' };
  function show(items, title) {
    if (!document.getElementById('panel').classList.contains('hidden') || document.querySelector('.pk-ov')) { setTimeout(() => show(items, title), 400); return; }   // never under an open menu
    SS.R.paused = true;
    const ov = SS.el(`<div class="ch-ov"><div class="ch-box"><b class="ch-title">${title}</b><div class="ch-chest"><img src="assets/ui/chest.png" alt=""></div><div class="ch-items"></div><button class="btn green ch-ok">AL</button><small class="ch-hint">Dokun: aç</small></div></div>`);
    document.getElementById('ui').appendChild(ov);
    const ch = ov.querySelector('.ch-chest'), img = ch.querySelector('img'), list = ov.querySelector('.ch-items'), okb = ov.querySelector('.ch-ok');
    // the shelf waits in the dark; a light goes on over every prize as it comes out
    const per = items.length < 5 ? items.length : 3, places = [], says = [];
    for (let i = 0; i < items.length; i += per) {
      const n = Math.min(per, items.length - i), c = SS.el(`<div class="cab"><i class="cab-h bare"></i><div class="cab-row">${'<span class="cab-n l-dim"><span class="cab-p"></span></span>'.repeat(n)}</div><i class="cab-b"></i><div class="ch-say">${'<span class="ch-item"></span>'.repeat(n)}</div></div>`);
      if (per < 3) c.style.maxWidth = `calc(${per * 58}*var(--u))`; list.appendChild(c); places.push(...c.querySelectorAll('.cab-n')); says.push(...c.querySelectorAll('.ch-item'));
    }
    let opened = false;
    const open = () => {
      if (opened) return; opened = true; ov.querySelector('.ch-hint').remove();
      ch.classList.add('shake'); SS.sfx('tick', 0); setTimeout(() => SS.sfx('tick', 0, undefined, 4), 180); setTimeout(() => SS.sfx('tick', 0, undefined, 7), 360);
      setTimeout(() => {
        ch.classList.remove('shake'); ch.classList.add('burst'); img.src = 'assets/ui/chest_open.png'; SS.sfx('gold', 0); SS.sfx('bonus', 0);
        items.forEach((it, i) => setTimeout(() => {
          const n = places[i]; n.className = `cab-n l-${it.light || GLOW[it.icon] || 'violet'} in`; n.querySelector('.cab-p').innerHTML = `<img src="assets/ui/${it.icon === 'gem' ? 'gem_big' : it.icon}.png" alt="">`; says[i].textContent = it.label;
          SS.sfx('accept', 0, undefined, i * 2);
          if (i === items.length - 1) okb.classList.add('show');
        }, 250 + i * 260));
      }, 620);
    };
    ch.onclick = open; setTimeout(open, 1400);   // opens by itself if nobody taps (idle play)
    const close = () => { ov.classList.add('out'); setTimeout(() => ov.remove(), 220); busy = false; SS.R.paused = false; if (SS.flow) SS.flow.mark(); };
    okb.onclick = close; setTimeout(() => { if (ov.isConnected && okb.classList.contains('show')) close(); }, 7000);
  }
  SS.chest = chest;

  // ---------------- the page: three pouches on their shelf (features/cabinet.js), the chosen one large with what it does
  // now and one tier up, and the three places in which three of a kind become one of the next
  const LIGHT = { atk: 'red', gold: 'gold', guard: 'blue' }; let look = null;
  const mergeAt = k => C[k].findIndex((n, t) => t >= 1 && t < MAX && n >= 3);
  // the merge nearest to done: three of a kind if there are any, else the highest kind there is something of
  const nextMerge = k => { const m = mergeAt(k); if (m > 0) return m; for (let t = Math.min(MAX - 1, best(k)); t >= 1; t--) if (C[k][t] > 0) return t; return 0; };
  function view(k) {
    const s = SLOTS.find(x => x.k === k), b = best(k), m = nextMerge(k), n = m ? Math.min(3, C[k][m]) : 0, can = mergeAt(k) > 0;
    const others = C[k].map((q, t) => t >= 1 && q > 0 && t !== m ? `<span class="cm-t ${t === b ? 'on' : ''}"><i>${t}</i>×${q}</span>` : '').join('');
    const e = SS.el(`<div class="cab-stage l-${LIGHT[k]} cm-row"><div class="cab-big"><img src="assets/ui/cm_${k}.png" alt=""></div><div class="cab-info"><b>${s.name}</b><div class="gun-line"><em class="rar">${b ? 'Seviye ' + b : 'Henüz yok'}</em>${others}</div>
      ${b ? `<div class="cab-now"><span>${s.fx(b)}</span></div>` : '<p>Bosslardan ve Kule sandıklarından düşer</p>'}
      ${m ? `<div class="cm-merge">${[0, 1, 2].map(i => `<span class="${i < n ? 'on' : ''}">${i < n ? `<img src="assets/ui/cm_${k}.png" alt=""><i>${m}</i>` : ''}</span>`).join('')}<em></em><span class="res ${can ? 'on' : ''}"><img src="assets/ui/cm_${k}.png" alt=""><i>${m + 1}</i></span></div>` : ''}
      ${can ? '<button class="btn green">BİRLEŞTİR</button>' : ''}</div></div>`);
    const bt = e.querySelector('.btn'); if (bt) bt.onclick = () => {
      const t = mergeAt(k); if (t < 1) return; C[k][t] -= 3; C[k][t + 1]++; SS.persist(); SS.refreshUI(); look = k;
      SS.sfx('skill', 0); SS.sfx('buy', 0, undefined, t * 2); SS.toast(`${s.name} ${t + 1}!`); open();
    };
    return e;
  }
  function open() {
    SS.openPanel('Tılsımlar', 'purple', body => {
      const k0 = look || (SLOTS.find(s => mergeAt(s.k) > 0) || SLOTS.find(s => best(s.k)) || SLOTS[0]).k, root = SS.el('<div class="team-page"></div>'); body.appendChild(root); look = null;
      let stage = view(k0); root.appendChild(stage);
      SS.cabinet.rows(root, SLOTS.map(s => ({ id: s.k, name: s.name, img: 'cm_' + s.k, light: best(s.k) ? LIGHT[s.k] : 'dim', cls: best(s.k) ? 'own' : 'far', tag: best(s.k) ? 'Sv.' + best(s.k) : '', mark: mergeAt(s.k) > 0 ? '<i class="cab-up"></i>' : '' })), (k, el) => { if (el.classList.contains('sel')) return; SS.sfx('tick', 0); const v = view(k); stage.replaceWith(v); stage = v; SS.cabinet.mark(root, k); }, 3);
      SS.cabinet.mark(root, k0);
      root.appendChild(SS.el('<p class="big-note">Aynı seviyeden <b>3 tılsım</b> birleşip bir üst seviyeye çıkar. Her keseden en iyisi kendiliğinden takılır. Bosslardan ilk geçişte ve Kule\'nin her 5. katında düşer.</p>'));
    });
  }
  function paintTeam() { const b = document.querySelector('[data-open="team"]'); if (b && mergeable()) b.classList.add('notify'); }
  SS.charms = { open, give, best, SLOTS, chest, mergeable };
})();

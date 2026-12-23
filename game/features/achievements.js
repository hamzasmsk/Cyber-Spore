/* Shuriken Squad feature: Başarımlar — long-term goals in tiers. Each claimed tier pays gems once and adds a
   permanent +2% damage (shown at the top), so even old goals keep mattering. Counters live in save.stats. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) { console.warn('ach: SS missing'); return; }
  const save = SS.save;
  if (!save.stats || typeof save.stats !== 'object') save.stats = {};
  const S = save.stats;
  for (const k of ['kills', 'elites', 'treasure', 'bosses', 'ults', 'perks', 'stars']) if (!(S[k] >= 0)) S[k] = 0;
  if (!save.ach || typeof save.ach !== 'object') save.ach = {};
  const GEMS = [5, 10, 20, 35, 60, 100];
  const evolvedN = () => SS.GUNS.filter((g, i) => (save.wstar[i] || 1) >= 5).length;
  const LIST = [
    { id: 'kills', name: 'Avcı', icon: 'ic_reap', val: () => S.kills, tiers: [100, 1000, 10000, 50000, 200000, 1e6], txt: n => `${SS.fmt(n)} düşman yen` },
    { id: 'bosses', name: 'Boss Avcısı', icon: 'ic_bosshunt', val: () => S.bosses, tiers: [5, 25, 100, 300, 1000, 3000], txt: n => `${SS.fmt(n)} boss yen` },
    { id: 'best', name: 'Kaşif', icon: 'ic_explore', val: () => save.best || 1, tiers: [10, 25, 50, 75, 100, 150], txt: n => `${n}. bölüme ulaş` },
    { id: 'rebirth', name: 'Yeniden Doğan', icon: 'ic_reborn', val: () => save.rebirths || 0, tiers: [1, 3, 7, 15, 30, 60], txt: n => `${n} kez Doğuş yap` },
    { id: 'tower', name: 'Kule Fatihi', icon: 'ic_towerach', val: () => (save.tower && save.tower.best) || 0, tiers: [5, 10, 20, 35, 50, 75], txt: n => `Kulede ${n}. kata çık` },
    { id: 'elite', name: 'Elit Avcısı', icon: 'ic_elite', val: () => S.elites, tiers: [10, 100, 500, 2000, 8000, 25000], txt: n => `${SS.fmt(n)} elit düşman yen` },
    { id: 'treasure', name: 'Hazine Peşinde', icon: 'ic_key', val: () => S.treasure, tiers: [3, 15, 50, 150, 400, 1000], txt: n => `${n} hazine canavarı yakala` },
    { id: 'evo', name: 'Silah Ustası', icon: 'ic_weaponm', val: evolvedN, tiers: [1, 2, 4, 6, 9, 13], txt: n => `${n} silahı evrimleştir` },
    { id: 'stars', name: 'Yıldız Toplayıcı', icon: 'ic_star', val: () => S.stars, tiers: [3, 10, 20, 32], txt: n => `${n} silah yıldızı yükselt` },
    { id: 'perks', name: 'Yetenekli', icon: 'ic_cards', val: () => S.perks, tiers: [5, 30, 100, 300, 800], txt: n => `${n} yetenek kartı seç` },
    { id: 'team', name: 'Tam Kadro', icon: 'ic_squad', val: () => save.team, tiers: [2, 3, 4, 5, 6, 8], txt: n => `Takımda ${n} ninja` },
    { id: 'login', name: 'Sadık Ninja', icon: 'ic_letter', val: () => save.login ? save.login.week * 7 + save.login.day : 0, tiers: [3, 7, 14, 30, 60, 100], txt: n => `${n} gün ödül al` },
    // the three collections: relics, the wardrobe, the companions
    { id: 'relics', name: 'Yadigâr Avcısı', icon: 'ic_relic', val: () => SS.relics ? SS.relics.count() : 0, tiers: [1, 4, 8, 12, 16, 20], txt: n => `${n} yadigâr topla` },
    { id: 'skins', name: 'Gardırop', icon: 'ic_skins', val: () => 1 + Object.keys((save.skins && save.skins.owned) || {}).length, tiers: [2, 4, 6, 9, 12, 16], txt: n => `${n} kostüm topla` },
    { id: 'pets', name: 'Yoldaşlar', icon: 'ic_paw', val: () => SS.journey ? SS.journey.PETS.filter(p => p.ok()).length : 0, tiers: [1, 3, 5, 7, 9, 10], txt: n => `${n} yoldaş bul` },
    { id: 'wild', name: 'Hayvan Dostu', icon: 'ic_dost', val: () => SS.wild ? SS.wild.LIST.reduce((n, k) => n + SS.wild.many(k), 0) : 0, tiers: [3, 20, 75, 200, 500, 1000], txt: n => `${n} hayvan selamla` },
    { id: 'levels', name: 'Büyük Usta', icon: 'ic_book', val: () => (save.hlv || []).reduce((n, v) => n + Math.max(0, (v || 1) - 1), 0), tiers: [3, 10, 25, 50, 90, 140], txt: n => `Ninjalara toplam ${n} seviye kazandır` },
  ];
  const claimed = a => save.ach[a.id] || 0;
  const reached = a => { const v = a.val(); let k = 0; while (k < a.tiers.length && v >= a.tiers[k]) k++; return k; };
  const ready = () => LIST.reduce((s, a) => s + Math.max(0, reached(a) - claimed(a)), 0);
  const tiersClaimed = () => LIST.reduce((s, a) => s + claimed(a), 0);
  SS.MODS.dmg.push(() => 1 + 0.02 * tiersClaimed());

  const H = SS.HOOKS;
  H.kill.push(e => { S.kills++; if (e && e.elite) S.elites++; if (e && e.treasure) S.treasure++; });
  H.bossWin.push(() => { S.bosses++; });
  H.star.push(() => { S.stars++; });
  H.perk.push(() => { S.perks++; });

  const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI'], gemsOf = a => GEMS[Math.min(claimed(a), GEMS.length - 1)], word = s => SS.t ? SS.t(s) : s;
  function take(a) { const g = gemsOf(a); save.ach[a.id] = claimed(a) + 1; save.gems += g; return g; }
  const done1 = () => { SS.sfx('bonus', 0); SS.persist(); SS.refreshUI(); paint(); };
  function claim(a) {
    const k = claimed(a); if (k >= reached(a)) return;
    const g = take(a); look = a.id;
    SS.toast(`${word(a.name)} ${ROM[k] || k + 1} · +${g} elmas · +%2 kalıcı hasar`); done1(); open();
  }
  function claimAll() {
    let n = 0, g = 0; for (const a of LIST) while (claimed(a) < reached(a)) { g += take(a); n++; }
    if (!n) return; SS.toast(`${n} kademe · +${g} elmas · +%${2 * n} kalıcı hasar`); SS.sfx('gem', 0); done1(); open();
  }
  // the light of a plaque climbs with its tiers
  const LIGHT = ['dim', 'slate', 'green', 'blue', 'violet', 'gold', 'red'], lightOf = a => { const k = claimed(a); return k >= a.tiers.length ? 'amber' : LIGHT[k]; };
  const pips = a => a.tiers.map((_, i) => `<i class="${i < claimed(a) ? 'on' : ''}"></i>`).join('');
  let look = null;
  function view(a) {
    const k = claimed(a), done = k >= a.tiers.length, can = reached(a) > k, goal = a.tiers[Math.min(k, a.tiers.length - 1)], v = a.val();
    const e = SS.el(`<div class="cab-stage l-${lightOf(a) === 'dim' ? 'slate' : lightOf(a)} ac-row ${can ? 'can' : ''} ${done ? 'done' : ''}"><div class="cab-big"><img src="assets/ui/${a.icon}.png" alt=""></div><div class="cab-info"><b>${a.name}</b><span class="cab-pips">${pips(a)}</span>
      <p>${done ? 'Tamamlandı!' : a.txt(goal)}</p>${done ? `<div class="cab-gives"><span><img src="assets/ui/ic_power.png" alt="">+%${2 * k} kalıcı hasar</span></div>` : `<div class="fa-bar ${can ? 'full' : ''}"><i style="width:${Math.min(100, v / goal * 100).toFixed(1)}%"></i><span>${SS.fmt(Math.min(v, goal))} / ${SS.fmt(goal)}</span></div><button class="btn ${can ? 'green' : 'grey off'}"><img src="assets/ui/kit/gem_s.png" alt="">${gemsOf(a)}${can ? ' · AL' : ''}</button>`}</div></div>`);
    if (can) e.querySelector('.btn').onclick = () => claim(a);
    return e;
  }
  function open() {
    const same = document.getElementById('pTitle').dataset.k === 'Başarımlar' && !document.getElementById('panel').classList.contains('hidden'); if (!same) look = null;
    SS.openPanel('Başarımlar', 'purple', body => {
      if (SS.hub) SS.hub.tabs(body, 'ach');
      const n = ready(), can = a => reached(a) > claimed(a);
      const near = a => { const k = claimed(a); return k >= a.tiers.length ? -1 : a.val() / a.tiers[k]; };   // what is next: something to take, else what is closest
      const cur0 = LIST.find(a => a.id === look && can(a)) || LIST.find(can) || LIST.find(a => a.id === look) || LIST.slice().sort((x, y) => near(y) - near(x))[0];
      const root = SS.el('<div class="team-page ac-page"></div>'); body.appendChild(root);
      root.appendChild(SS.el(`<div class="ac-head"><img src="assets/ui/cup.png" alt=""><div><b>+%${2 * tiersClaimed()} hasar</b><span>Her kademe kalıcı +%2 hasar ve elmas verir</span></div>${n > 1 ? `<button class="btn green ac-all">Hepsini al<i>${n}</i></button>` : ''}</div>`));
      const all = root.querySelector('.ac-all'); if (all) all.onclick = claimAll;
      let stage = view(cur0); root.appendChild(stage); look = cur0.id;
      SS.cabinet.rows(root, LIST.map(a => ({ id: a.id, name: a.name, img: a.icon, light: lightOf(a), cls: (can(a) ? 'can' : '') + (claimed(a) || can(a) ? '' : ' far'), tag: `<span class="cab-pips">${pips(a)}</span>`, mark: can(a) ? '<b class="cab-get">!</b>' : '' })), (id, el) => { if (el.classList.contains('sel')) return; look = id; SS.sfx('tick', 0); const v = view(LIST.find(a => a.id === id)); stage.replaceWith(v); stage = v; SS.cabinet.mark(root, id); const pb = document.getElementById('pBody'); if (stage.offsetTop < pb.scrollTop) pb.scrollTo({ top: Math.max(0, stage.offsetTop - 6), behavior: 'smooth' }); });
      SS.cabinet.mark(root, cur0.id);
    });
  }
  const btn = document.getElementById('missionsBtn');
  function paint() { if (btn) btn.classList.toggle('notify', ready() > 0); }
  setInterval(paint, 4000); paint();
  SS.ach = { open, ready, LIST };
})();

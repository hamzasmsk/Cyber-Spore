/* Shuriken Squad — Kostüm: the wardrobe of the squad's captain. Costumes come for gems, from full relic shelves, from
   Ninja Yolu and from the festival; the one worn replaces the captain's picture (game.js: heroId(0) = save.skin ||
   TEAM[0].id) and gives a small bonus. */
(() => {
'use strict';
function boot() {
  const SS = window.SS; if (!SS || SS._skinsB) return; SS._skinsB = true;
  const save = SS.save;
  const DEF_ID = 'NinjaBlue';
  const SKINS = [
    { id: 'NinjaBlue',   name: 'Kaptan', cost: 0,   desc: 'Sade görünüm' },
    { id: 'SamuraiBlue', name: 'Samuray',        cost: 25,  bonus: { rate: 1.03 },  desc: '+%3 atış hızı' },
    { id: 'MaskFrog',    name: 'Kurbağa',        cost: 50,  bonus: { money: 1.05 }, desc: '+%5 altın' },
    { id: 'Skeleton',    name: 'İskelet',        cost: 80,  bonus: { dmg: 1.06 },   desc: '+%6 hasar' },
    { id: 'RedNinja3',   name: 'Kızıl Gölge',    cost: 120, bonus: { rate: 1.06 },  desc: '+%6 atış hızı' },
    { id: 'KnightGold',  name: 'Altın Şövalye',  cost: 180, bonus: { money: 1.10 }, desc: '+%10 altın' },
    { id: 'Master',      name: 'Usta',           cost: 260, bonus: { dmg: 1.08, money: 1.05 }, desc: '+%8 hasar · +%5 altın' },
    // drawn for this game (tools/tailor.py)
    { id: 'Panda',       name: 'Panda',          cost: 150, bonus: { money: 1.08 }, desc: '+%8 altın' },
    { id: 'Sakura',      name: 'Kiraz Dansçısı', cost: 220, bonus: { rate: 1.08 },  desc: '+%8 atış hızı' },
    { id: 'DaruHood',    name: 'Daruma',         cost: 320, bonus: { dmg: 1.10 },   desc: '+%10 hasar' },
    { id: 'Shade',       name: 'Gölge',          cost: 480, bonus: { dmg: 1.08, rate: 1.05 }, desc: '+%8 hasar · +%5 atış hızı' },
    // the reward of a full shelf (features/relics.js)
    { id: 'FoxMask',     name: 'Tilki Ninja',    relic: 'Vadi Rafı',  bonus: { rate: 1.05 },  desc: '+%5 atış hızı' },
    { id: 'CoralSam',    name: 'Mercan Samurayı', relic: 'Kıyı Rafı', bonus: { dmg: 1.07 },   desc: '+%7 hasar' },
    { id: 'NightCat',    name: 'Gece Kedisi',    relic: 'Fener Rafı', bonus: { money: 1.10 }, desc: '+%10 altın' },
    { id: 'SnakeSha',    name: 'Yılan Şamanı',   relic: 'Buz Rafı',   bonus: { dmg: 1.05, rate: 1.05 }, desc: '+%5 hasar · +%5 atış hızı' },
    { id: 'StormMonk',   name: 'Fırtına Keşişi', relic: 'Gök Rafı',   bonus: { rate: 1.08, money: 1.05 }, desc: '+%8 atış hızı · +%5 altın' },
    { id: 'Shogun',      name: 'Büyük Şogun',    relic: 'Yirmi yadigâr', bonus: { dmg: 1.12, money: 1.10 }, desc: '+%12 hasar · +%10 altın' },
  ];
  const byId = id => SKINS.find(s => s.id === id);

  // save: { owned: { <heroId>: true } }; older saves had bullet/hat keys, which are simply dropped
  if (!save.skins || typeof save.skins !== 'object') save.skins = {};
  const K = save.skins;
  if (!K.owned || typeof K.owned !== 'object') K.owned = {};
  delete K.bullet; delete K.hat;
  K.owned[DEF_ID] = true;
  // other features (Ninja Yolu, festivals) add their costumes to SKINS after this file runs, so ownership is never
  // pruned here (a paid costume must survive a reload) and the equipped one is only checked once every script ran
  const check = () => { if (save.skin && (!byId(save.skin) || !K.owned[save.skin] || save.skin === DEF_ID)) { delete save.skin; if (SS.R.heroes.length) SS.setupHeroes(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', check); else setTimeout(check, 0);

  const cur = () => byId(save.skin) || SKINS[0];
  const bonus = k => (cur().bonus || {})[k] || 1;
  SS.MODS.dmg.push(() => bonus('dmg'));
  SS.MODS.rate.push(() => bonus('rate'));
  SS.MODS.money.push(() => bonus('money'));

  function equip(id) {
    if (id === DEF_ID) delete save.skin; else save.skin = id;
    SS.setupHeroes();
    const l = SS.leader; if (l) SS.puff(l.x, l.y, 1);
  }

  SS.addSideButton({ side: 'left', label: 'Kostüm', icon: 'assets/ui/ic_skins.png', color: 'purple', id: 'skinBtn', onClick: () => { look.c = null; open('c'); } });

  // ---------------- the wardrobe: a cabinet of living costumes, the chosen one large in the light above with what it
  // gives and the one button that belongs to it. Companions (features/journey.js), effects (features/fxskins.js) and
  // trails stand in the same cabinet, each behind its own tab: SS.skins.addTab({ k, label, groups(), first(), view(id) })
  const WORN = '<span class="cab-worn"><img src="assets/ui/kit/i_check.png" alt="">Takılı</span>';
  const LIGHT = it => it.id === 'Shogun' ? 'gold' : it.relic ? 'violet' : it.event ? 'amber' : it.pass ? 'red' : it.cost > 280 ? 'gold' : it.cost > 90 ? 'blue' : 'slate';
  const ICON = { dmg: 'ic_power', rate: 'ic_speed', money: 'ic_money', crit: 'ic_crit', boss: 'ic_punch', hp: 'heart', treasure: 'ic_key' };
  const gives = it => { const w = it.desc.split(' · '), k = Object.keys(it.bonus || {}); return k.length ? `<div class="cab-gives">${k.map((x, i) => `<span><img src="assets/ui/${ICON[x] || 'ic_star'}.png" alt="">${w[i] || ''}</span>`).join('')}</div>` : `<p>${it.desc}</p>`; };
  const seasonNow = it => !!(SS.pass && SS.pass.theme().skins.includes(it.id));
  const shelfOf = it => SS.relics && SS.relics.SHELF.find(s => s.skin === it.id);
  const parts = it => { if (!SS.relics) return ''; const s = shelfOf(it), set = s ? s.set : SS.relics.ALL; return `${set.filter(k => SS.relics.lv(k)).length} / ${set.length}`; };
  const SEASON = '<img src="assets/ui/kit/crown_s.png" alt="">';   // this season's Ninja Yolu gives it (the word for it was too wide in two languages)
  function tagOf(it) {
    const own = K.owned[it.id];
    if (cur().id === it.id) return '<em class="cab-on"><img src="assets/ui/kit/i_check.png" alt=""></em>';
    if (own) return '<img class="cab-ok" src="assets/ui/kit/ok_s.png" alt="">';
    if (it.relic) return parts(it);
    if (it.event) return `<img src="assets/ui/kit/${it.from ? it.from.img : 'lantern_s'}.png" alt="">`;
    if (it.pass) return seasonNow(it) ? SEASON : '<img src="assets/ui/kit/lock_i.png" alt="">';
    return `<img src="assets/ui/kit/gem_s.png" alt="">${it.cost}`;
  }
  const costumes = {
    k: 'c', label: 'Kostüm', first: () => cur().id,
    groups: () => {
      const G = [['', it => !it.relic && !it.pass && !it.event], ['Yadigâr ödülleri', it => it.relic], ['Ninja Yolu ve festival', it => (it.pass || it.event) && !it.relic]];
      return G.map(([t, f]) => [t, SKINS.filter(f).map(it => ({ id: it.id, name: it.name, light: LIGHT(it), cls: 'fb-skin' + (K.owned[it.id] ? ' own' : ''), tag: tagOf(it), put: box => { const cv = SS.sprites && SS.sprites.alive(it.id, 'wall', 3); if (cv) box.appendChild(cv); } }))]);
    },
    view: (id, cheer) => {
      const it = byId(id) || cur(), own = !!K.owned[it.id], eq = cur().id === it.id, e = SS.el(`<div class="cab-stage l-${LIGHT(it)}"><div class="cab-big"></div><div class="cab-info"><b class="sk-name">${it.name}</b>${gives(it)}</div></div>`);
      const cv = SS.sprites ? SS.sprites.alive(it.id, 'dress', 5, cheer || 'spin') : null; if (cv) e.querySelector('.cab-big').appendChild(cv);
      const info = e.querySelector('.cab-info'), say = t => info.appendChild(SS.el(`<p>${t}</p>`)), btn = (cls, html, f) => { const b = SS.el(`<button class="btn ${cls}">${html}</button>`); if (f) b.onclick = f; info.appendChild(b); };
      const wear = () => { equip(it.id); SS.persist(); SS.refreshUI(); look.c = null; open('c', 'cheer'); };
      if (eq) info.appendChild(SS.el(WORN));
      else if (own) btn('green', 'TAK', () => { SS.sfx('accept'); wear(); });
      else if (it.relic) { say(it.id === 'Shogun' ? `Yirmi yadigârın hepsini topla: ${parts(it)}` : `${it.relic} dolunca açılır: ${parts(it)}`); btn('purple', 'Yadigârlar', () => { SS.sfx('click'); const s = shelfOf(it); SS.relics.show(s ? s.set.find(k => !SS.relics.lv(k)) : null); }); }
      else if (it.event) { say(it.event); btn('red', it.from ? it.from.label : 'Festival', () => { SS.sfx('click'); if (it.from) it.from.open(); else if (SS.events && SS.events.active()) SS.events.open(); else SS.toast('Fener Festivali her hafta sonu gelir'); }); }
      else if (it.pass) { const now = seasonNow(it); say(now ? 'Bu sezonun Ninja Yolu ödülü' : 'Başka bir sezonun Ninja Yolu ödülü'); if (now) btn('purple', 'Ninja Yolu', () => { SS.sfx('click'); SS.pass.open(); }); else btn('grey off', 'Sezonu bekle'); }
      else btn(`yellow ${save.gems < it.cost ? 'cant' : ''}`, `<img src="assets/ui/kit/gem_s.png" alt="">${it.cost}`, () => {
        if (save.gems < it.cost) { SS.shop.need(it.cost - save.gems); return; }
        save.gems -= it.cost; K.owned[it.id] = true; SS.sfx('buy'); SS.toast(`${it.name} açıldı!`); wear();
      });
      return e;
    },
  };
  // shot trails (Ninja Yolu cosmetics): tint the ghost / speed-line trail and the glow of every projectile
  const trailsOf = () => (SS.pass && SS.pass.TRAILS) || {};
  const trails = {
    k: 't', label: 'İz', first: () => (save.cos && save.cos.trail) || '-',
    groups: () => { const c = save.cos = save.cos || {}; c.trails = c.trails || {}; return [['', [['-', { name: 'Standart İz' }]].concat(Object.entries(trailsOf())).map(([id, t]) => {
      const own = id === '-' || c.trails[id], eq = (c.trail || '-') === id, now = SS.pass.theme().trails.includes(id);
      return { id, name: t.name, light: id === '-' ? 'slate' : own ? 'blue' : 'red', cls: 'tr-n' + (own ? ' own' : ''), img: `trail_${id === '-' ? 'std' : id}`, tag: eq ? '<em class="cab-on"><img src="assets/ui/kit/i_check.png" alt=""></em>' : own ? '<img class="cab-ok" src="assets/ui/kit/ok_s.png" alt="">' : now ? SEASON : '<img src="assets/ui/kit/lock_i.png" alt="">' };
    })]]; },
    view: id => {
      const c = save.cos, t = id === '-' ? { name: 'Standart İz' } : trailsOf()[id], own = id === '-' || c.trails[id], eq = (c.trail || '-') === id, now = id !== '-' && SS.pass.theme().trails.includes(id);
      const e = SS.el(`<div class="cab-stage l-${own ? 'blue' : 'red'}"><div class="cab-big"><img src="assets/ui/trail_${id === '-' ? 'std' : id}.png" alt=""></div><div class="cab-info"><b>${t.name}</b><p>${own ? 'Mermilerin izi ve parıltısı' : now ? 'Bu sezonun Ninja Yolu ödülü' : 'Başka bir sezonun Ninja Yolu ödülü'}</p>${eq ? WORN : own ? '<button class="btn green">TAK</button>' : now ? '<button class="btn purple">Ninja Yolu</button>' : '<button class="btn grey off">Sezonu bekle</button>'}</div></div>`), b = e.querySelector('.btn');
      if (!eq && own) b.onclick = () => { if (id === '-') delete c.trail; else c.trail = id; SS.sfx('accept'); SS.persist(); look.t = null; open('t'); };
      else if (!own && now) b.onclick = () => { SS.sfx('click'); SS.pass.open(); };
      return e;
    },
  };
  const TABS = [costumes, trails]; let tab = 'c'; const look = {};
  function open(at, cheer) {
    if (TABS.some(t => t.k === at)) tab = at;
    SS.openPanel('Kostüm', 'purple', body => {
      const T = TABS.find(t => t.k === tab), root = SS.el(`<div class="fb-skins wd-${T.k}"></div>`);
      const tb = SS.el(`<div class="sub-tabs">${TABS.map(t => `<button class="${t === T ? 'on' : ''}" data-t="${t.k}">${t.label}</button>`).join('')}</div>`);
      tb.querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.t === tab) return; SS.sfx('tick', 0); open(b.dataset.t); });
      body.appendChild(tb); body.appendChild(root);
      let stage = null; const show = (id, act) => { const n = T.view(id, act); if (stage) stage.replaceWith(n); else root.appendChild(n); stage = n; };
      const id = look[T.k] || T.first(); show(id, cheer);
      if (T.note) root.appendChild(SS.el(`<p class="big-note">${T.note}</p>`));
      for (const [title, items] of T.groups()) {
        if (!items.length) continue;
        SS.cabinet.rows(root, items, (k, el) => { if (el.classList.contains('sel')) return; look[T.k] = k; SS.sfx('tick', 0); show(k); SS.cabinet.mark(root, k); const pb = document.getElementById('pBody'); if (stage.offsetTop < pb.scrollTop) pb.scrollTo({ top: Math.max(0, stage.offsetTop - 6), behavior: 'smooth' }); }, 4, { title });
      }
      SS.cabinet.mark(root, id);
    });
  }
  // a tab of another file: at a place of its own, or before the trails
  const addTab = (t, at = TABS.indexOf(trails)) => { TABS.splice(at, 0, t); };
  SS.skins = { open, equip, SKINS, byId, addTab, look, gives, show: id => { look.c = id; open('c'); } };
}
if (window.SS) boot(); else window.addEventListener('load', boot);
})();

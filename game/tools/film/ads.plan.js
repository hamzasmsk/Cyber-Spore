// The real game's part of the short films (see ads.js for how they are put together): no words, no finger
module.exports = () => {
  const PHONE = { w: 360, h: 640, dpr: 3 }, LOAD = '() => Promise.all(SS.BIOMES.map((b, i) => SS.worldOf(i).done))', J = JSON.stringify;
  const CSS = `() => { const c = document.createElement('style'); c.textContent = '#banner,.banner,#cap,#goal,.goal{display:none!important} body.nude #ui,body.nude #bar{visibility:hidden} body.come #top{animation:cT .30s cubic-bezier(.2,1.5,.4,1) both} body.come #dock,body.come #bar{animation:cB .34s cubic-bezier(.2,1.4,.4,1) both} body.come .side{animation:cT .3s both} @keyframes cT{0%{transform:translateY(-90px)}100%{transform:none}} @keyframes cB{0%{transform:translateY(230px)}100%{transform:none}}'; document.head.appendChild(c); document.body.classList.add('noband'); CLIP.finger = false; CLIP.soft(3); }`;
  const set = (land, o, dress) => `async () => { await CLIP.set(${land}, ${J(o)}); ${dress ? `CLIP.dress('${dress}');` : ''} }`, horde = (n, y, h, g) => `() => { CLIP.horde(${n}, ${y}, ${h}, ${g}); }`, combo = n => `() => { SS.R.combo = ${n}; SS.R.comboT = 3; }`;
  const L = (p, s, m) => ({ power: p, speed: s, money: m });
  const cut = (land, o, dress, seed, secs, more = [], first = 24) => ({ size: PHONE, secs, seed, song: [], before: [LOAD, CSS, set(land, o, dress), ...(o.hit ? [`() => { const S = SS.save; S.lv.power += Math.round(Math.log(${o.hit} / SS.dmgPerShot()) / Math.log(1.18)); SS.refreshUI(); }`] : []), horde(first, 90, 250, 34), combo(o.c || 12), '() => { VT.skip(330); }'], plan: [...more, [secs - 0.02, 'stop']] });
  const off = s => `() => { SS.closePanel(); const v = SS.save; v.t = v.tMax = SS.now() - ${s} * 1000; v.rate = Math.max(v.rate || 0, SS.reward() * 2); SS.offlineReward(); }`;
  const real = hit => `() => { const S = SS.save; S.lv.power += Math.round(Math.log(${hit} / SS.dmgPerShot()) / Math.log(1.18)); SS.refreshUI(); }`;   // as strong as a player of that stage really is (tools/economy-sim.js)
  return {
    // the star through the real game
    lg: cut(9, { stage: 98, best: 98, sub: 3, team: 8, field: [0, 5, 6, 7, 1], gun: 0, wbest: 18, star: 5, lv: L(330, 150, 150), c: 214, hit: 1e57 }, 'Shogun', 61, 3.6, [[0.4, horde(22, 80, 220, 32)], [1.0, horde(22, 80, 220, 32)], [1.7, horde(22, 80, 200, 32)], [2.4, horde(22, 80, 200, 32)]], 36),
    // Daruma in the real game: the weak spot, the last blow, the gold
    pg: { size: PHONE, secs: 9, seed: 17, song: [], before: [LOAD, CSS, "() => CLIP.set(1, { stage: 106, best: 106, sub: 5, team: 8, field: [0, 5, 6, 7, 1], gun: 18, wbest: 18, star: 5, lv: { power: 330, speed: 150, money: 150 } })", "() => { CLIP.dress('Shogun'); }", real(1.6e58), '() => { VT.skip(5000); }', "() => { CLIP.clear(); CLIP.boss('Daruma', 420); VT.skip(4600); }"],
      plan: [[0, '() => { const q = SS.weakspot.spot; if (!q) return false; q.life = q.max; return true; }', 5], ['+0.7', '() => CLIP.tap()', 7], ['+0.8', '() => { const q = SS.weakspot.spot; if (!q) return false; q.life = q.max; return true; }', 7.5], ['+0.3', '() => { const b = SS.R.boss; if (b) b.hp = Math.min(b.hp, b.maxHp * 0.03); return CLIP.tap(); }', 8.5], ['+2.6', 'stop']] },
    // what is on the phone at night: the squad on its own
    nb: cut(0, { stage: 52, best: 52, sub: 2, team: 8, field: [0, 5, 6, 7, 1], gun: 0, wbest: 4, star: 4, lv: L(60, 60, 60), c: 18, hit: 1e31 }, '', 23, 6, [[0.9, horde(14, 80, 180, 34)], [2.0, horde(14, 80, 170, 34)], [3.1, horde(14, 80, 170, 34)], [4.2, horde(14, 80, 170, 34)]], 22),
    // they leave the telephone one after the other; the road stays empty behind them
    ne: cut(0, { stage: 52, best: 52, sub: 2, team: 8, field: [0, 5, 6, 7, 1], gun: 0, wbest: 4, star: 4, lv: L(60, 60, 60), c: 18, hit: 1e31 }, '', 23, 4.6, [[0.9, horde(8, 80, 180, 34)], ...[1.3, 2.05, 2.25, 2.45, 2.65].map(t => [t, '() => { SS.R.heroes.shift(); return true; }']), [3.1, '() => { SS.R.en.length = 0; CLIP.clear(); return true; }']], 22),
    // and what it says in the morning
    no: { size: PHONE, secs: 6, seed: 25, song: [], before: [LOAD, CSS, set(0, { stage: 52, best: 52, sub: 2, team: 8, field: [0, 5, 6, 7, 1], gun: 0, wbest: 4, star: 4, lv: L(60, 60, 60) }, ''), real(1e31), '() => { VT.skip(1500); }'], plan: [[0.25, off(7 * 3600 + 13 * 60)], [2.7, '() => { const b = document.querySelector(".off-row .btn.green"); if (b) b.click(); return true; }'], [5.4, 'stop']] },
  };
};

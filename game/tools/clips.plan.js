// What happens in the clips of tools/clips.js, second by second. Every function here runs in the page: it sees the game (SS) and the
// helpers of the recorder (CLIP). W = the words in the language of the video: few, plain, as one would say them.
module.exports = W => {
  const PHONE = { w: 360, h: 640, dpr: 3 }, J = s => JSON.stringify(s), say = (s, top) => `() => { CLIP.say(${J(s)}${top ? ', ' + J(top) : ''}); }`, quiet = '() => { CLIP.say(); }', end = `() => { CLIP.end('/@covers/end-1080x1920.png', ${J(W.free)}); }`;
  // the ten lands and what the captain wears there; all pictures are loaded before the film begins
  const WEAR = ['Panda', 'Sakura', 'FoxMask', 'CoralSam', 'RedNinja3', 'NightCat', 'SamuraiBlue', 'SnakeSha', 'Shade', 'StormMonk'], LOAD = '() => Promise.all(SS.BIOMES.map((b, i) => SS.worldOf(i).done))';
  const BIG = '{ stage: 100, best: 100, sub: 3, team: 5, gun: 18, wbest: 18, star: 5, lv: { power: 330, speed: 150, money: 150 } }';
  const lands = 120 / 116;   // two beats of the coast's song
  return {
    boss: { size: PHONE, secs: 18, seed: 11, song: [{ track: 'sky', at: 0 }], before: ["() => CLIP.set(9, { stage: 48, best: 48, sub: 5, team: 5, gun: 3, wbest: 14, star: 4, lv: { power: 150, speed: 34, money: 80 } })", '() => { VT.skip(5000); }', "() => { CLIP.clear(); CLIP.boss('Ryu', 330); VT.skip(4200); }"],
      // a mark on the head, seen for a moment, then the finger; the third blow is the last one
      plan: [[0, say(W.spot)], [1.7, '() => { const q = SS.weakspot.spot; if (!q) return false; q.life = q.max; return true; }', 5], ['+0', say(W.here)], ['+1', quiet], ['+0.1', '() => CLIP.tap()', 9], ['+1', '() => !!SS.weakspot.spot', 12], ['+0.55', '() => CLIP.tap()', 12], ['+1', '() => !!SS.weakspot.spot', 14], ['+0.5', '() => { const b = SS.R.boss; if (b) b.hp = Math.min(b.hp, b.maxHp * 0.03); return CLIP.tap(); }', 15], ['+1.9', end], ['+2.6', 'stop']] },
    rise: { size: PHONE, secs: 13.4, seed: 5, song: [{ track: 'forest', at: 0.354, to: 3.86, loud: 0.8, muffled: 420 }, { track: 'forest', at: 4.211, from: 3.857, loud: 1.25 }], before: [LOAD, '() => { document.body.classList.add("noband"); return CLIP.set(0, { stage: 1, best: 1, sub: 1, money: 6, gems: 0, team: 1, gun: 0, wbest: 0, lv: { power: 0, speed: 0, money: 0 }, fresh: true }); }', '() => { VT.skip(2600); }'],
      plan: [[0, say(W.one)], [3.857, `async () => { await CLIP.set(9, ${BIG}); CLIP.dress('Shogun'); CLIP.soft(3); CLIP.horde(30, 110, 210, 34); SS.R.combo = 46; SS.R.comboT = 3; VT.skip(500); CLIP.flash(); CLIP.say(${J(W.hundred)}); }`], [5.2, '() => { CLIP.horde(16, 90, 150, 36); }'], [6.5, quiet], [6.7, '() => { CLIP.horde(22, 90, 190, 34); }'], [7.3, '() => { SS.motion.flurry(); }'], [8.7, '() => { CLIP.horde(26, 90, 190, 34); }'], [10.714, end]] },
    lands: { size: PHONE, secs: 10 * lands + 3.9, seed: 3, song: [{ track: 'coast', at: 0 }], before: [LOAD, '() => { document.body.classList.add("noband"); CLIP.soft(4); }'],
      plan: [...WEAR.map((id, i) => [i * lands, `async () => { await CLIP.set(${i}, { stage: 60, best: 60, sub: 2, team: 5, gun: ${[1, 19, 7, 5, 6, 8, 5, 17, 14, 15][i]}, wbest: 19, star: 4, lv: { power: 170, speed: 110, money: 80 } }); CLIP.dress('${id}'); CLIP.horde(16, 150, 170, 40); SS.R.sq.x = SS.W / 2; SS.R.noText = true; VT.skip(650); CLIP.clear(); CLIP.sign(SS.t(SS.BIOMES[${i}].name)); }`]), [10 * lands, `() => { CLIP.sign(); CLIP.say(${J(W.which)}); }`], [10 * lands + 1.6, end]] },
  };
};

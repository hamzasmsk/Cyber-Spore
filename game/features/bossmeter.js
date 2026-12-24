/* Shuriken Squad feature: boss readiness ("can I beat it yet?").
   The BOSS button carries a small verdict (KOLAY / ZORLU / ÇOK ZOR) so a wall is readable before the fight, not
   only after a loss. The estimate uses the squad's real single-target damage: every main boss fight measures the
   damage per second actually dealt to the boss, divided by the squad's base power at that moment (power per shot x
   fire rate x squad share). That factor carries everything the formula can't see (skill cards, crits, specials,
   weak-spot taps); the prediction then scales it by the current base power against the next boss's health and time.
   Until the first fight a conservative default factor is used. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS || !SS.bossHp) return;
  const save = SS.save, R = SS.R;
  if (!save.bm || typeof save.bm !== 'object') save.bm = {};
  const B = save.bm;
  const K0 = 1.6;   // default factor (measured: a fresh squad deals ~1.6x its base single-target power to a boss)
  const base = () => SS.dmgPerShot() * SS.fireRate() * SS.teamPower();
  let fight = null;
  SS.HOOKS.bossStart.push(b => { if (b && !b.ex) fight = { b, hp: b.maxHp, base: base(), act: 0 }; });
  SS.HOOKS.update.push(dt => { if (fight && R.boss === fight.b && fight.b.arrive >= 1) fight.act += dt; });
  function done(won) {
    const f = fight; fight = null;
    if (!f || f.act < 4 || !(f.base > 0)) return;
    const dmg = won ? f.hp : f.hp - Math.max(0, f.b.hp), k = dmg / f.act / f.base;
    if (!(k > 0) || !isFinite(k)) return;
    B.k = B.k ? B.k * 0.6 + k * 0.4 : k; B.n = (B.n || 0) + 1;   // recent fights count most
  }
  SS.HOOKS.bossWin.push(() => done(true));
  SS.HOOKS.bossFail.push(() => done(false)); SS.HOOKS.bossAside.push(() => done(false));   // measured either way: it is the damage that counts

  // ratio > 1: the squad deals the boss's health within the time (minus its entrance)
  const ratio = () => (B.k || K0) * base() * Math.max(5, SS.bossTime() - 1.5) / SS.bossHp();
  // thresholds measured with tools/rates-audit.js: bosses at a ratio of 0.74 were beaten, 0.58-0.69 mostly lost
  const verdict = r => r >= 1.05 ? ['easy', 'KOLAY'] : r >= 0.68 ? ['ok', 'ZORLU'] : ['hard', 'ÇOK ZOR'];
  let tag = null, last = '';
  function paint() {
    const bb = document.getElementById('bossBtn'); if (!bb) return;
    if (!tag) { tag = document.createElement('i'); tag.className = 'bm-tag'; bb.appendChild(tag); }
    const show = save.bossReady && !R.boss && !R.mode;
    const [cls, txt] = show ? verdict(ratio()) : ['', ''];
    const key = show ? cls : '';
    if (key !== last) { last = key; tag.className = 'bm-tag ' + cls; tag.textContent = SS.t ? SS.t(txt) : txt; tag.style.display = show ? '' : 'none'; bb.classList.toggle('bm-on', show); }
  }
  setInterval(paint, 500);
  SS.bossMeter = { ratio, verdict: () => verdict(ratio())[1], get k() { return B.k || K0; } };
})();

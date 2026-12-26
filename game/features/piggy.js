/* Shuriken Squad feature: "Kumbara" (piggy bank).
   Paid mode (monetization on): every 250 kills drop a gem into the bank (up to 500); once it holds 100+ gems it can
   be broken with a one-off purchase (SS.IAP 'ss_piggy') — the price is fixed, so the fuller it is, the better the deal.
   Free mode (monetization off, e.g. a public web build): 1 gem per 180 kills, up to 50, breaks free when full or
   after a boss win. */
(() => {
'use strict';
function boot() {
  const SS = window.SS; if (!SS || SS._piggyB) return; SS._piggyB = true;
  const save = SS.save, IAP = SS.IAP;
  const paid = !!(IAP && IAP.enabled);
  const KILLS_PER_GEM = paid ? 250 : 180,   // ~9000 kills an hour of play: the free bank fills in about an hour
  CAP = paid ? 500 : 50, MIN_PAID = 100;
  if (!save.piggy || typeof save.piggy !== 'object') save.piggy = {};
  const P = save.piggy;
  if (!(P.kills >= 0)) P.kills = 0;
  if (!(P.gems >= 0)) P.gems = 0;
  P.gems = Math.min(P.gems, CAP);
  P.unlocked = !!P.unlocked;
  if (!(P.opened >= 0)) P.opened = 0;

  const btn = SS.addSideButton({ side: 'right', label: 'Kumbara', icon: 'assets/ui/ic_piggy.png', color: 'purple', id: 'piggyBtn', onClick: open });
  btn.classList.add('fb-pig-btn');
  const meter = SS.el(`<div class="fb-pigmeter"><i></i><img src="assets/ui/gem.png" alt=""><b>0/${CAP}</b></div>`);
  btn.appendChild(meter);
  const canOpen = () => paid ? P.gems >= MIN_PAID : P.gems > 0 && (P.gems >= CAP || P.unlocked);
  let lastKey = '';
  function refreshBtn() {
    const key = P.gems + '|' + canOpen();
    if (key === lastKey) return; lastKey = key;
    meter.querySelector('i').style.width = (P.gems / CAP * 100) + '%';
    meter.querySelector('b').textContent = P.gems + '/' + CAP;
    btn.classList.toggle('full', P.gems >= CAP);
  }
  function bump() { btn.classList.remove('fb-bump'); void btn.offsetWidth; btn.classList.add('fb-bump'); }

  SS.HOOKS.kill.push(() => {
    if (P.gems >= CAP) return;
    if (++P.kills >= KILLS_PER_GEM) {
      P.kills = 0; P.gems++; bump();
      if (P.gems === CAP) SS.toast(paid ? 'Kumbara doldu! Daha fazla elmas sığmıyor' : 'Kumbara doldu! Kırmak için dokun');
      if (paid && P.gems === MIN_PAID) SS.toast('Kumbara kırılmaya hazır');
    }
    refreshBtn(); follow();
  });
  if (!paid) SS.HOOKS.bossWin.push(() => { if (P.gems > 0 && !P.unlocked) { P.unlocked = true; refreshBtn(); setTimeout(() => SS.toast('Kumbara açılabilir!'), 2200); } });

  // breaking animation + payout (used by the purchase grant in paid mode)
  function smash(root, done) {
    const n = P.gems;
    P.gems = 0; P.unlocked = false; P.opened++;
    save.gems += n; SS.sfx('magic'); SS.sfx('win');
    if (root) {
      const stg = root.querySelector('.fb-pigstage');
      if (stg) {
        stg.classList.add('smash');
        const r = stg.getBoundingClientRect();
        for (let i = 0; i < 12; i++) {
          const g = SS.el('<img class="fb-fly" src="assets/ui/gem.png" alt="">');
          g.style.left = (r.left + r.width / 2) + 'px'; g.style.top = (r.top + r.height / 2) + 'px';
          g.style.setProperty('--dx', (Math.random() * 200 - 100) + 'px'); g.style.setProperty('--dy', (-40 - Math.random() * 90) + 'px');
          g.style.animationDelay = (i * 0.04) + 's';
          document.body.appendChild(g); setTimeout(() => g.remove(), 1200);
        }
        const sb = root.querySelector('.fb-store b'); if (sb) sb.textContent = '+' + n;
      }
    }
    SS.persist(); SS.refreshUI(); refreshBtn();
    setTimeout(() => { if (root && root.isConnected) SS.closePanel(); SS.banner('KUMBARA!', `+${n} elmas`, 'win'); if (done) done(); }, root ? 1100 : 0);
  }
  let openRoot = null, wasOpen = false;
  // the fight goes on under the menu: the count and the bar follow it, and the button opens the moment it may
  const nextTxt = () => P.gems >= CAP ? 'KUMBARA DOLU!' : `Sonraki elmas: ${KILLS_PER_GEM - P.kills} düşman`;
  function follow() {
    if (!openRoot || openRoot.querySelector('.smash')) return;
    if (!openRoot.isConnected || document.getElementById('panel').classList.contains('hidden')) { openRoot = null; return; }
    if (canOpen() !== wasOpen) { open(); return; }
    const b = openRoot.querySelector('.fb-store b'), s = openRoot.querySelector('.fb-bar span');
    if (b.textContent !== String(P.gems)) { b.textContent = P.gems; openRoot.querySelector('.fb-bar i').style.width = P.gems / CAP * 100 + '%'; }
    const t = performance.now(); if (P.kills && t - (s._at || 0) < 400) return; s._at = t; s.textContent = nextTxt();   // a few times a second at most: every change is translated
  }
  function breakPaid() { smash(openRoot && openRoot.isConnected ? openRoot : null); }   // delivered later: the menu may be gone

  function open() {
    SS.openPanel('Kumbara', 'purple', body => {
      const root = SS.el(`<div class="fb-piggy">
        <div class="cab cab-win"><i class="cab-h bare"></i><div class="fb-pigstage"><i class="sh-awn"></i><i class="pg-lamp"></i><i class="pg-lamp b"></i><i class="pg-lamp c"></i><i class="pg-lamp d"></i><i class="pg-cush"></i><div class="fb-bigpig"></div></div><i class="cab-b"></i></div>
        <div class="fb-store"><img src="assets/ui/gem.png" alt=""><b>${P.gems}</b><small>/ ${CAP}</small></div>
        <div class="fb-bar pink"><i style="width:${P.gems / CAP * 100}%"></i><span>${nextTxt()}</span>${paid && P.gems < MIN_PAID ? `<em class="pg-tick" style="left:${MIN_PAID / CAP * 100}%"></em>` : ''}</div>
      </div>`);
      body.appendChild(root); openRoot = root; wasOpen = canOpen();
      // the lucky cat that keeps the savings: it beckons, and gold coins pile up around it as it fills
      const cat = root.querySelector('.fb-bigpig'); cat.appendChild(SS.scene.cut('cat0', 'c0')); cat.appendChild(SS.scene.cut('cat1', 'c1'));
      const heap = Math.min(18, Math.ceil(P.gems / CAP * 18)); for (let i = 0; i < heap; i++) { const k = SS.scene.cut('koban', 'kb'), side = i % 2 ? 1 : -1, q = Math.floor(i / 2); k.style.left = `calc(50% + ${side * (62 + (q % 3) * 20 + Math.floor(q / 3) * 7)}px - 11px)`; k.style.bottom = 3 + Math.floor(q / 3) * 8 + 'px'; cat.appendChild(k); }
      if (paid) {
        const ok = canOpen();
        const b = SS.el(`<button class="btn wide ${ok ? 'yellow' : 'grey off'}">${ok ? `<img src="assets/ui/key.png" alt="">Kır · ${IAP.price('ss_piggy')}` : `<img src="assets/ui/kit/lock_i.png" alt="">${MIN_PAID} elmasta açılır`}</button>`);
        b.onclick = () => { if (canOpen()) IAP.buy('ss_piggy'); };
        body.appendChild(b);
        body.appendChild(SS.el(`<p class="big-note">Her ${KILLS_PER_GEM} düşmanda kumbaraya 1 elmas düşer (en fazla ${CAP}). En az ${MIN_PAID} elmas olunca tek seferlik ödemeyle kırılır — fiyat sabit, kumbara ne kadar doluysa o kadar kârlı.</p>`));
      } else {
        const ok = canOpen();
        const b = SS.el(`<button class="btn wide ${ok ? 'yellow' : 'grey off'}">${ok ? '<img src="assets/ui/key.png" alt="">KIR VE AL' : (P.gems === 0 ? 'KUMBARA BOŞ' : '<img src="assets/ui/kit/lock_i.png" alt="">KİLİTLİ')}</button>`);
        b.onclick = () => { if (canOpen()) { b.className = 'btn wide grey off'; b.textContent = 'TOPLANDI'; smash(root); } };
        body.appendChild(b);
        body.appendChild(SS.el(`<p class="big-note">Her ${KILLS_PER_GEM} düşmanda kumbaraya 1 elmas düşer (en fazla ${CAP}). Kumbara <b class="fb-hl">dolunca</b> ya da bir <b class="fb-hl">boss yenince</b> ücretsiz kırılır.</p>`));
      }
    });
  }
  refreshBtn();
  SS.piggy = { open, refresh: refreshBtn, breakPaid };
}
if (window.SS) boot(); else window.addEventListener('load', boot);
})();

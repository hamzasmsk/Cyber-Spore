/* Shuriken Squad — menu polish. After every change inside a panel or an overlay:
   - a button label that does not fit on one line takes the next smaller type size (--t1 … keep the letters' pixels
     whole); past the smallest it gives up room at its sides, then takes two lines; a single word shrinks freely,
   - a name too long for its row takes the smaller size too,
   - the settings choices (Grafik, Güç tasarrufu, Vuruş sesi, the languages) sit in one segmented track,
   - a note of four lines or more becomes a left-aligned callout,
   - the panel shows a stepped fade at an edge that has more to scroll.
   Load after every feature that builds a panel. */
'use strict';
(() => {
  const body = document.getElementById('pBody'), panel = body && body.parentNode, title = document.getElementById('pTitle');
  if (!body || !panel || !title) return;
  const ROOTS = '#panel,.ko-card,.pk-ov,.ch-ov,.ks-ov,.mz-ov,.un-card';
  const BTNS = '#panel .btn,.ko-card .btn,.pk-ov .btn,.ch-ov .btn,.mz-ov .btn,.un-card .btn';
  const GROUPS = '.dex-tabs,.p-seg,.btnrow,.ps-buy-btns,.ko-acts,.pk-foot';   // buttons side by side share one size
  let sizes = [20, 15, 11];
  const readSizes = () => { const cs = getComputedStyle(document.documentElement); const v = ['--t3', '--t2', '--t1'].map(k => parseFloat(cs.getPropertyValue(k))).filter(x => x > 0); if (v.length) sizes = v; };
  const over = e => e.scrollWidth > e.clientWidth;   // any overflow: an ellipsis shows even for half a pixel

  // one line, or a smaller font: measured with the content packed to the start, because centred content overflows
  // both ways and scrollWidth only sees the end half; p-meas hides the button's own glow layers while measuring
  // (the green buttons' light sweep reaches 4 px past the edge and read as a label that does not fit)
  function shrink(e, min) {
    e.style.fontSize = ''; e.classList.remove('p-wrap', 'p-tight');
    if (!e.offsetWidth || e.closest('.dv-grid')) return;
    e.style.justifyContent = 'flex-start'; e.classList.add('p-meas');
    if (over(e)) {
      let fs = parseFloat(getComputedStyle(e).fontSize), n = 0;
      for (const v of sizes) { if (v >= fs - 0.2) continue; e.style.fontSize = (fs = v) + 'px'; if (!over(e)) break; }
      // still too long: less room at the sides, then two lines (a size between the whole ones draws the letters uneven, so
      // it is left to single words)
      if (over(e)) e.classList.add('p-tight');
      if (over(e) && /\S\s+\S/.test(e.textContent.trim()) && e.classList.contains('btn')) e.classList.add('p-wrap');
      while (fs > min && over(e) && n++ < 16) e.style.fontSize = (fs -= 0.5) + 'px';
      if (over(e)) { e.style.fontSize = sizes[sizes.length - 1] + 'px'; e.classList.add('p-wrap'); }
    }
    e.style.justifyContent = ''; e.classList.remove('p-meas');
    e._pk = e.textContent;
  }

  // the settings choices: one segmented track; a button that is not a choice (ŞİMDİ) stays outside it
  function segments() {
    body.querySelectorAll('.dv-speed:not(.p-seg-row)').forEach(r => {
      r.classList.add('p-seg-row');
      const grid = r.querySelector('.lg-grid'); if (grid) { grid.classList.add('p-seg'); return; }
      const opts = [...r.children].filter(c => c.matches('.btn[data-k],.btn[data-v]'));
      if (opts.length < 2) return;
      const s = document.createElement('div'); s.className = 'p-seg';
      r.insertBefore(s, opts[0]); opts.forEach(o => s.appendChild(o));
    });
  }

  // a long note (four lines or more) reads better as a left-aligned callout than as centred lines
  function notes() {
    body.querySelectorAll('.big-note:not(.p-seen)').forEach(n => {
      if (!n.offsetHeight) return;
      n.classList.add('p-seen');
      const lh = parseFloat(getComputedStyle(n).lineHeight) || 18;
      if (n.offsetHeight > lh * 3.5) n.classList.add('p-long');
    });
  }

  // a shop row whose description runs past three lines in the narrow middle column becomes a card: name and price on
  // the first line, the description under them at full width (the offers and store weapons always are, by CSS)
  function cards() {
    body.querySelectorAll('.fb-shop > .row-card:not(.p-seen)').forEach(r => {
      const info = r.querySelector(':scope > .info'), h = info && info.querySelector('h4'), p = info && info.querySelector('p');
      if (!info || !h || !p || !r.querySelector(':scope > .btn') || !info.offsetHeight) return;
      r.classList.add('p-seen');
      const lh = parseFloat(getComputedStyle(p).lineHeight) || 16;
      if (info.offsetHeight - h.offsetHeight > lh * 3.5) r.classList.add('p-card');
    });
  }

  // the stepped fade at an edge with more to scroll
  const edge = (e, host) => {
    host.classList.toggle('p-up', e.scrollTop > 2);
    host.classList.toggle('p-dn', e.scrollTop + e.clientHeight < e.scrollHeight - 2);
  };
  function edges() { edge(body, panel); }

  // the group a label belongs to: tabs, a segmented track, a row of buttons (a hub tab's label sits in its button)
  const groupOf = e => {
    const p = e.parentElement; if (!p) return null;
    if (e.tagName === 'SPAN') return p.parentElement && p.parentElement.classList.contains('hub-tabs') ? p.parentElement : null;
    return p.matches(GROUPS) ? p : null;
  };
  // after each label of a group fits on its own, all take the smallest size, so a row never mixes sizes
  function even(items) {
    const sz = items.map(e => e.offsetWidth ? parseFloat(getComputedStyle(e).fontSize) : 0).filter(Boolean);
    if (sz.length < 2) return;
    const min = Math.min(...sz);
    items.forEach(e => { if (e.offsetWidth && parseFloat(getComputedStyle(e).fontSize) > min) e.style.fontSize = min + 'px'; });
  }

  // the name in a row: a word too long for its column (Reichtumstalisman) takes the smaller size, it ran under the button
  // beside it. All are looked at first, so only the few that do not fit cost a new layout
  function names() {
    const hs = [...body.querySelectorAll('.row-card h4,.cab-info>b,.sh-info h4')].filter(h => full || h._pk !== h.textContent);
    if (full) hs.forEach(h => { h.style.fontSize = ''; h.classList.remove('p-wrap', 'p-tight'); });
    hs.filter(h => { h._pk = h.textContent; return over(h); }).forEach(h => shrink(h, 8.5));
  }

  let raf = 0, full = false;
  function pass() {
    raf = 0;
    const open = !document.getElementById('panel').classList.contains('hidden');
    if (open) { segments(); notes(); cards(); }
    const list = [];
    document.querySelectorAll(BTNS).forEach(b => { if (!b.parentElement.classList.contains('hub-tabs')) list.push([b, 8.5]); });
    document.querySelectorAll('.pk-card > b').forEach(b => list.push([b, 8.5]));   // a card's name: one long word (Flammenberührung) steps down a size
    if (open) { body.querySelectorAll('.hub-tabs .btn > span,.fb-shop .fb-tag').forEach(s => list.push([s, 8])); list.push([title, 14]); }
    const dirty = new Set();
    for (const [e, min] of list) {
      if (!full && e._pk === e.textContent) continue;
      const g = groupOf(e); if (g) dirty.add(g); else shrink(e, min);
    }
    for (const g of dirty) { const items = list.filter(([e]) => groupOf(e) === g); items.forEach(([e, min]) => shrink(e, min)); even(items.map(([e]) => e)); }
    if (open) { names(); edges(); }
    full = false;
  }
  const later = all => { if (all) full = true; if (!raf) raf = requestAnimationFrame(pass); };

  new MutationObserver(ms => {
    for (const m of ms) {
      const t = m.target.nodeType === 3 ? m.target.parentElement : m.target;
      if (t && t.closest && t.closest(ROOTS)) return later(false);
      for (const n of m.addedNodes) if (n.nodeType === 1 && (n.matches(ROOTS) || n.querySelector('.btn'))) return later(false);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  let sraf = 0;
  const again = () => { if (!sraf) sraf = requestAnimationFrame(() => { sraf = 0; edges(); }); };
  document.addEventListener('scroll', e => { if (e.target === body) again(); }, { capture: true, passive: true });
  // while a page opens its parts are still on their way up and count as more to scroll: measured again once they stand
  body.addEventListener('animationend', again, true); body.addEventListener('animationcancel', again, true);
  // a picture that loads late changes the height to scroll, and takes room from the words beside it: they had been
  // measured without it (REGARDER stood out of its button the first time the shop was opened)
  document.addEventListener('load', e => {
    const m = e.target; if (!m.closest || !m.closest(ROOTS)) return;
    const b = m.closest('.btn'), r = m.closest('.row-card'); if (b) for (const x of [b, ...b.querySelectorAll('span')]) x._pk = null; if (r) r.querySelectorAll('h4').forEach(h => { h._pk = null; });
    later(false);
  }, true);
  addEventListener('resize', () => { readSizes(); later(true); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => later(true));
  readSizes(); later(true);
})();

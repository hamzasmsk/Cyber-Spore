/* Shuriken Squad — the cabinet: the shelves on which weapons, costumes, companions and trails stand in their own light
   (pictures: tools/relics.py, styles: ui/pages.css .cab). One thing is chosen; the page shows it large above.
   SS.cabinet.rows(host, items, pick)
     item: { id, img | put(box), light: 'slate' … 'amber', tag: what stands on the board under it, mark: in the corner, cls }
     pick(id, element): a tap on a place
   SS.cabinet.near(e, fn): fn once e comes near the screen (living things are only made for what is seen). */
'use strict';
(() => {
  const SS = window.SS; if (!SS) return;
  const near = (e, fn) => { if (!window.IntersectionObserver) return fn(); const io = new IntersectionObserver(l => { if (l.some(q => q.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: '160px' }); io.observe(e); };
  function rows(host, items, pick, per = 4) {
    const box = SS.el('<div class="cab"></div>');
    for (let i = 0; i < items.length; i += per) {
      const row = SS.el('<div class="cab-row"></div>');
      for (let k = 0; k < per; k++) {
        const it = items[i + k]; if (!it) { row.appendChild(SS.el('<span class="cab-n l-dim"></span>')); continue; }
        const b = SS.el(`<button class="cab-n l-${it.light || 'slate'} ${it.cls || ''}" data-id="${it.id}"><span class="cab-p">${it.img ? `<img src="assets/ui/${it.img}.png" alt="">` : ''}</span><span class="cab-t">${it.tag || ''}</span>${it.mark ? `<span class="cab-m">${it.mark}</span>` : ''}</button>`);
        if (it.name) b.setAttribute('aria-label', it.name);
        if (it.put) near(b, () => it.put(b.querySelector('.cab-p')));
        b.onclick = () => pick(it.id, b);
        row.appendChild(b);
      }
      box.appendChild(row); box.appendChild(SS.el('<i class="cab-b"></i>'));
    }
    host.appendChild(box); return box;
  }
  const mark = (root, id) => { root.querySelectorAll('.cab-n.sel').forEach(x => x.classList.remove('sel')); const e = [...root.querySelectorAll('.cab-n')].find(x => x.dataset.id === String(id)); if (e) e.classList.add('sel'); return e; };
  SS.cabinet = { rows, mark, near };
})();

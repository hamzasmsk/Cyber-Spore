/* Shuriken Squad — the cabinet: rosewood and brass, a place with its own light for every weapon, costume, companion and
   relic, a label on the board under it (pictures: tools/cabinet.py, styles: ui/pages.css .cab). One thing is chosen; the
   page shows it large above.
   SS.cabinet.rows(host, items, pick, per, o)
     item: { id, img | put(box), light: 'slate' … 'amber', tag: what the label under it says, mark: in the corner, cls }
     pick(id, element): a tap on a place
     per: at most how many places a shelf has, fewer on a narrow phone. Ten things on shelves of four stand 4 + 3 + 3, no
          place stays empty; a list gives every shelf its own number ([4, 3])
     o: { title, img, note, cls } the board above it: its name, a picture, how many are there already
   SS.cabinet.label(tag), head(o): the label, the beam alone
   SS.cabinet.near(e, fn): fn once e comes near the screen (living things are only made for what is seen). */
'use strict';
(() => {
  const SS = window.SS; if (!SS) return;
  const near = (e, fn) => { if (!window.IntersectionObserver) return fn(); const io = new IntersectionObserver(l => { if (l.some(q => q.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: '160px' }); io.observe(e); };
  // paper for what it costs or how far it is, green for what is worn, an iron lock for what is still out of reach
  const kind = t => /cab-on bad/.test(t) ? 'bad' : /cab-on/.test(t) ? 'on' : /dl-now/.test(t) ? 'now' : /lock/.test(t) ? 'lk' : '';
  const label = (t = '') => `<span class="cab-t ${kind(t)}"><b>${t}</b></span>`;
  const head = o => SS.el(o.title ? `<h3 class="cab-h ${o.cls || ''}">${o.img ? `<img src="assets/ui/${o.img}.png" alt="">` : ''}<span>${o.title}</span>${o.note ? `<small>${o.note}</small>` : ''}</h3>` : '<i class="cab-h bare"></i>');
  // five weapons side by side need a wide phone: a narrower one has fewer places on a shelf, no picture reaches over an upright
  const fit = () => { const b = document.getElementById('pBody'), u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 2; return Math.floor((((b && b.clientWidth) || innerWidth - 10) - 6) / u - 5) / 38 | 0; };
  const spread = (n, per) => { const r = Math.ceil(n / per); return [...Array(r)].map((_, i) => Math.floor(n / r) + (i < n % r ? 1 : 0)); };
  function rows(host, items, pick, per = 4, o = {}) {
    const box = SS.el('<div class="cab"></div>'); let i = 0; box.appendChild(head(o));
    for (const n of Array.isArray(per) ? per : spread(items.length, Math.min(per, Math.max(3, fit())))) {
      const row = SS.el('<div class="cab-row"></div>');
      for (const it of items.slice(i, i + n)) {
        const b = SS.el(`<button class="cab-n l-${it.light || 'slate'} ${it.cls || ''}" data-id="${it.id}"><span class="cab-p">${it.img ? `<img src="assets/ui/${it.img}.png" alt="">` : ''}</span>${label(it.tag)}${it.mark ? `<span class="cab-m">${it.mark}</span>` : ''}</button>`);
        if (it.name) b.setAttribute('aria-label', it.name);
        if (it.put) near(b, () => it.put(b.querySelector('.cab-p')));
        b.onclick = () => pick(it.id, b);
        row.appendChild(b);
      }
      i += n; box.appendChild(row); box.appendChild(SS.el('<i class="cab-b"></i>'));
    }
    host.appendChild(box); return box;
  }
  const mark = (root, id) => { root.querySelectorAll('.cab-n.sel').forEach(x => x.classList.remove('sel')); const e = [...root.querySelectorAll('.cab-n')].find(x => x.dataset.id === String(id)); if (e) e.classList.add('sel'); return e; };
  SS.cabinet = { rows, mark, near, label, head };
})();

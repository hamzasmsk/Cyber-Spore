/* Shuriken Squad — "Paylaş": a picture of the squad for friends (Görev > Sıralama, and the card after a new rank).
   - SS.share.paint() -> canvas, 216 x 270 art pixels: the squad stands on the road of the land it has reached, as if for a
     photograph; above it the best stage and the rank, below it the nickname and where the game is found. Everything is on one
     grid of pixels, SS.share.png() enlarges it five times (1080 x 1350, the 4:5 of a chat or a feed) with hard edges.
   - SS.share.open(): the picture in a window, with the button that sends it. In the Android app the phone's own share sheet
     (SharePlugin.java), in a browser its share sheet or a download, and where a page may do neither the picture can be held
     down and saved. The page on claude.ai may neither share nor download: there its own way to save a file is used, and
     without that there is no button. Nothing leaves the phone before the player picks a receiver there.
   - SS.share.row(): the row on the Sıralama page. There is none on a site that forbids links to a store (features/site.js). */
'use strict';
(() => {
  const SS = window.SS; if (!SS || !SS.scene || !SS.scene.land || !SS.site.store()) return;
  const save = SS.save, W = 216, H = 270, INK = '#10111c', T = s => (SS.t ? SS.t(s) : s);
  const pics = {}, pic = n => pics[n] || (pics[n] = new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = n; }));
  const board = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; return x; };

  // the letters as pure pixels (a canvas softens them): k = pixels per letter pixel, at = 0 left, 0.5 middle, 1 right
  // letter by letter, each on a whole pixel (the canvas places them on fractions); small ones a pixel further apart, or they grow together
  const ruler = board(1, 1), step = (c, k, thick) => { ruler.font = `${thick} 100px Shinobi`; return Math.round(ruler.measureText(c).width / 10) * k + (k === 1 ? 1 : 0); }, wide = (s, k, thick = 700) => [...s].reduce((n, c) => n + step(c, k, thick), k === 1 ? -1 : 0);
  function words(x, s, X, Y, k, col, at = 0.5, edge = 1, thick = 700) {
    const w = wide(s, k, thick), h = 14 * k, b = board(w + 4, h); b.font = `${thick} ${10 * k}px Shinobi`; b.textBaseline = 'alphabetic'; b.fillStyle = '#fff'; let at0 = 2; for (const c of s) { b.fillText(c, at0, 10 * k); at0 += step(c, k, thick); }
    const d = b.getImageData(0, 0, w + 4, h); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 127 ? 255 : 0; b.putImageData(d, 0, 0);
    const tint = c => { const t = board(w + 4, h); t.drawImage(b.canvas, 0, 0); t.globalCompositeOperation = 'source-in'; t.fillStyle = c; t.fillRect(0, 0, w + 4, h); return t.canvas; };
    const X0 = Math.round(X - w * at) - 2, Y0 = Y - 10 * k; if (edge) { const e = tint(INK); for (let i = -edge; i <= edge; i++) for (let j = -edge; j <= edge + (k > 1 ? 1 : 0); j++) if (i || j) x.drawImage(e, X0 + i, Y0 + j); }
    x.drawImage(tint(col), X0, Y0); return w;
  }
  // a frame's picture cut in nine: the corners (c wide, r high) stay, the rest is stretched
  function nine(x, im, c, r, X, Y, w, h) {
    if (!im) return; const iw = im.width, ih = im.height, sx = [0, c, iw - c], sw = [c, iw - 2 * c, c], sy = [0, r, ih - r], sh = [r, ih - 2 * r, r], dx = [X, X + c, X + w - c], dw = [c, w - 2 * c, c], dy = [Y, Y + r, Y + h - r], dh = [r, h - 2 * r, r];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) x.drawImage(im, sx[i], sy[j], sw[i], sh[j], dx[i], dy[j], dw[i], dh[j]);
  }
  const figure = (x, id, pose, X, Y, k) => {
    const f = SS.AF[`h_${id}_d${pose}`] || SS.AF[`h_${id}_d0`]; if (!f) return;
    x.fillStyle = 'rgba(16,17,28,.34)'; x.fillRect(X - 6 * k, Y - k, 12 * k, k); x.fillRect(X - 5 * k, Y, 10 * k, k);
    x.drawImage(SS.atlasImg, f[0], f[1], f[2], f[3], X - Math.round(f[2] * k / 2), Y - f[3] * k - (pose === 'j' ? 3 * k : 0), f[2] * k, f[3] * k);
  };

  // light behind the squad: rings on the pixel grid, each a step brighter
  const disc = (x, cx, cy, rings) => { for (const [r, a] of rings) { x.fillStyle = `rgba(255,244,206,${a})`; for (let j = -r; j < r; j++) { const w = Math.round(Math.sqrt(r * r - (j + 0.5) * (j + 0.5))); x.fillRect(cx - w, cy + j, 2 * w, 1); } } };

  async function paint() {
    const best = save.best || 1, bi = SS.BIOMES.indexOf(SS.biomeAt(best)), tier = SS.ranking.tier(), own = SS.worldRank && SS.worldRank.on && SS.worldRank.shown, last = own && SS.worldRank.last, place = last && last.own ? last.own.rank : 0;
    const [sign, plate, icon] = await Promise.all([pic('assets/ui/kit/ks_sign.png'), pic('assets/ui/kit/plate.png'), pic('icon.png'), SS.worldOf(bi).done, document.fonts.load('700 10px Shinobi'), document.fonts.load('400 10px Shinobi')]);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    SS.scene.land(x, bi, W, 236); x.fillStyle = 'rgba(16,17,28,.16)'; x.fillRect(0, 0, W, 236);
    disc(x, W / 2, 168, [[104, 0.07], [86, 0.08], [66, 0.1]]);
    words(x, T('Bölüm').toLocaleUpperCase(SS.locale || 'tr-TR'), W / 2, 25, 2, '#fdf3dc'); words(x, String(best), W / 2, 74, 5, '#ffd84a', 0.5, 2);
    const rank = T(tier.name), rw = Math.max(64, wide(rank, 2) + 24); nine(x, sign, 4, 4, Math.round(W / 2 - rw / 2), 82, rw, 24); words(x, rank, W / 2, 101, 2, '#2c1608', 0.5, 0);
    const n = Math.min(5, save.team || 1); (n === 2 ? [[1, -58, 188]] : [[2, 36, 164], [1, -36, 164], [4, 78, 186], [3, -78, 186]]).forEach(([i, dx, y]) => { if (i < n) figure(x, SS.heroId(i), i % 2 ? '0' : 'a', W / 2 + dx, y, 3); }); figure(x, SS.heroId(0), 'a', W / 2, 207, 4);
    if (own) {
      const nm = SS.worldRank.name(SS.worldRank.nick()), no = place && place < 1000 ? String(place) : '', tw = no ? wide(no, 1) + 8 : 0, nw = wide(nm, 1) + 16 + tw, X = Math.round(W / 2 - nw / 2); nine(x, plate, 2, 3, X, 214, nw, 15);
      if (no) { x.fillStyle = '#6e1626'; x.fillRect(X + 3, 216, tw, 10); words(x, no, X + 3 + tw / 2, 225, 1, '#ffe08a', 0.5, 0); } words(x, nm, X + tw + (nw - tw) / 2, 225, 1, '#2c1608', 0.5, 0);
    }
    x.fillStyle = INK; x.fillRect(0, 233, W, 37); x.fillStyle = '#ffd769'; x.fillRect(0, 234, W, 1); x.fillStyle = '#b8741f'; x.fillRect(0, 235, W, 1); x.fillStyle = '#171a27'; x.fillRect(0, 236, W, 34);
    if (icon) x.drawImage(icon, 8, 238, 32, 32); words(x, 'Shuriken Squad', 48, 252, 1, '#fdf3dc', 0, 0); words(x, T("Google Play'de ücretsiz"), 48, 265, 1, '#ffd769', 0, 0, 400);
    return c;
  }
  const larger = (a, k) => { const c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(a, 0, 0, c.width, c.height); return c; };
  const png = async () => larger(await paint(), 5);

  // ---------------- sending it
  const cap = window.Capacitor, native = !!(cap && cap.isNativePlatform && cap.isNativePlatform() && cap.getPlatform() === 'android'), Sheet = native && cap.Plugins ? cap.Plugins.SharePicture : null;
  const tell = what => { if (SS.analytics) SS.analytics.send('addDesignEvent', 'Share:' + what); };
  const says = () => `${T(`Shuriken Squad'da ${save.best || 1}. bölüme ulaştım! Sen nereye kadar gidersin?`)}\n${SS.site.store('share')}`;
  const hold = () => SS.toast('Resme basılı tut, kaydet', true);
  // a page on claude.ai: nothing leaves its frame but through this
  const frame = !!(window.claude && window.claude.use); let host = null; if (frame) window.claude.use('downloads').then(d => { host = d; }).catch(() => {});
  let busy = false;
  async function open() {
    if (busy || document.querySelector('.sh')) return; busy = true;
    let art, big, file; try { art = await paint(); big = larger(art, 5); file = await new Promise((r, no) => big.toBlob(b => (b ? r(new File([b], 'shuriken-squad.png', { type: 'image/png' })) : no(new Error('png'))), 'image/png')); } catch (e) { busy = false; SS.toast('Resim hazırlanamadı', true); return; }
    busy = false; tell('Open');
    const sheet = !frame && (Sheet || (navigator.canShare && navigator.canShare({ files: [file] }))), touch = matchMedia('(pointer: coarse)').matches;
    // as large as the screen allows, in whole pixels of the screen for each of the picture's own
    const d = SS.dpr(), room = [Math.min(innerWidth / (SS.uz || 1), 390) - 44, innerHeight / (SS.uz || 1) - 150], q = Math.max(1, Math.floor(Math.min(room[0] * d / W, room[1] * d / H)));
    const ov = SS.el(`<div class="mz-ov dlg-ov"><div class="panel mz-box dlg sh" role="dialog" aria-modal="true"><img alt=""><div class="btnrow"><button class="btn grey">KAPAT</button>${frame && !host ? '' : `<button class="btn green">${sheet || (touch && !host) ? 'GÖNDER' : 'KAYDET'}</button>`}</div></div></div>`);
    const im = ov.querySelector('img'), [no, yes] = ov.querySelectorAll('.btn'), url = URL.createObjectURL(file); im.src = url; im.style.cssText = `width:${W * q / d}px;height:${H * q / d}px`;
    const close = () => { if (!ov.isConnected) return; ov.remove(); SS.sfx('close', 0); setTimeout(() => URL.revokeObjectURL(url), 60000); };
    if (!yes) { if (touch) hold(); }
    else yes.onclick = async () => {
      SS.sfx('click'); tell('Send');
      try {
        if (host) await host.save({ filename: file.name, data: file });
        else if (Sheet) await Sheet.send({ png: big.toDataURL('image/png').split(',')[1], text: says(), title: T('PAYLAŞ') });
        else if (sheet) await navigator.share({ files: [file], text: says() });
        else if (touch) hold();
        else { const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); }
      } catch (e) { if (e && e.name !== 'AbortError' && e.code !== 'declined' && e.code !== 'rate_limited') { tell('Failed'); if (Sheet || !touch) SS.toast('Paylaşılamadı', true); else hold(); } }   // AbortError, declined: the player closed the sheet
    };
    no.onclick = close; ov.onclick = e => { if (e.target === ov) close(); }; ov.shut = close;
    document.body.appendChild(ov); SS.sfx('open', 0);
  }

  // ---------------- where it is offered
  const row = () => { const r = SS.el('<div class="row-card sh-row"><div class="ico tile"><img src="assets/ui/ic_photo.png" alt=""></div><div class="info"><h4>Takım resmi</h4><p>Rütben ve bölümünle arkadaşlarına gönder</p></div><button class="btn green">PAYLAŞ</button></div>'); r.querySelector('.btn').onclick = () => { SS.sfx('click'); open(); }; return r; };
  // a new rank is what one likes to show: the card comes in the next calm moment (seven ranks in the whole game), and names the
  // latest one if two came before it
  let latest = '';
  const newRank = name => { latest = name; if (SS.flow) SS.flow.request('share', () => SS.flow.card('ic_photo', latest, 'Yeni rütbeni takım resminle arkadaşlarına göster.', 'PAYLAŞ', open, 'Yeni rütbe'), 4); };
  SS.share = { paint, png, open, row, newRank, wide };
})();

/* Shuriken Squad — the story: the Şafak Feneri broke, its light lies in ten pieces in ten lands, and a shadow came out of it.
   1. A scene for every land, told in a kamishibai box (pictures: tools/theatre.py): the doors open, the speakers are paper
      puppets on sticks before the land itself, the words stand on a strip of paper, and the squad watches from below, the
      monsters among them. The first scene comes after the first won boss, the others when a land is entered for the first
      time, the last one when the road begins anew. A tap goes on, "Geç" leaves; without a hand it plays by itself.
   2. The lantern: every land's guardian gives a piece back (as many as the record has passed), each worth +2% damage and
      gold for good. The Yolculuk page shows it, with every scene that has been seen to watch again.
   3. Bosses speak: a word when they arrive, one when they get away, one when they fall. */
'use strict';
(() => {
  const SS = window.SS; if (!SS || !SS.flow) return;
  const save = SS.save, R = SS.R, T = s => SS.t ? SS.t(s) : s;
  if (!save.story || typeof save.story !== 'object') save.story = {};
  const ST = save.story; if (!ST.seen || typeof ST.seen !== 'object') ST.seen = {};

  // ---------------- who speaks: [name, figure (a costume, or m:monster)]; the captain wears what the player wears
  const WHO = {
    k: ['Kaptan'], usta: ['Usta', 'Master'], dans: ['Dansçı', 'Sakura'], rakun: ['Rakun', 'm:Racoon'], balik: ['Balıkçı', 'StormMonk'], kos: ['Köstebek', 'm:Mole'], kedi: ['Kara Kedi', 'm:Kedi'],
    golge: ['Gölge', 'Shade'], kar: ['Kar Ninjası', 'NinjaEskimo'], yilan: ['Yılan Şamanı', 'SnakeSha'],
  };
  const SCENES = {   // key = the land's ground; [who, words]
    forest: [['usta', 'Şafak Feneri kırıldı. Işığı on parça, on ayrı diyarda.'], ['k', 'Kim kırdı?'], ['usta', 'Yüzünü gören yok. Parçaları en güçlü yaratıklara dağıtmış.'], ['k', 'Topluyoruz öyleyse. Takım, yola!']],
    blossom: [['dans', 'Durun! Çiçeklere basmayın, üç yıldır aynı bahardayız.'], ['k', 'Neden?'], ['dans', 'Dokuz kuyruklu tilki parçayı yastığının altına koydu. Uyanmadıkça yaz gelmiyor.'], ['k', 'Uyandırırız. Kibarca olmayabilir.']],
    grass: [['rakun', 'Yol sormayın, ben de kayboldum. Dün bu ağaç oradaydı.'], ['k', 'Ağaçlar mı yürüyor?'], ['rakun', 'Bambu Canavarı yürüyor, ormanın geri kalanı da peşinden gidiyor.'], ['k', 'O zaman önce onu durduralım.']],
    coast: [['balik', 'Kırk yıllık balıkçıyım. Bu sabah ağımdan bir miğfer çıktı, içinden de bir yengeç.'], ['k', 'Yengeç ne dedi?'], ['balik', 'Kendini şogun ilan etti. Kumsalı da vergiye bağladı.'], ['k', 'Vergiyi biz ödemeyeceğiz.']],
    sand: [['kos', 'Başınızı eğin! Tek Göz yukarıdan bakıyor.'], ['k', 'Işığı o mu aldı?'], ['kos', 'Aldı, gözüne taktı. O günden beri hiç kırpmıyor.'], ['k', 'Biz kırptırırız.']],
    town: [['kedi', 'Şehre hoş geldiniz. Fenerlere dokunmayın, bazıları dokunana dokunuyor.'], ['k', 'Hangileri?'], ['kedi', 'Gülümseyenler.'], ['golge', 'Daha beş parça var, Kaptan. Acele et, beklemekten sıkıldım.']],
    snow: [['kar', 'Geçit kapalı. Buz Ruhu şarkı söylüyor, duyan donuyor.'], ['k', 'Sen neden donmadın?'], ['kar', 'Kulağımda pamuk var. Size de getirdim.'], ['k', 'Takım, kulakları kapatın!']],
    swamp: [['yilan', 'Suya bakma, su da sana bakar.'], ['k', 'Parçayı arıyoruz.'], ['yilan', 'Üç başlı yılanda. Bir baş yer, biri uyur, üçüncüsü hep acıkır.'], ['k', 'Üçüncüsüyle ben konuşurum.']],
    ash: [['golge', 'Dokuz diyar yürüdün. Hiç yorulmadın mı?'], ['k', 'Feneri sen mi kırdın?'], ['golge', 'Kırmadım, içinden çıktım. Işık yandıkça ben de uzarım.'], ['k', 'Yine de yakacağım.']],
    sky: [['usta', 'Son parça bulutların üstünde. Ejder ile Fırtına Efendisi bekliyor.'], ['k', 'Fener yanınca Gölge de dönecek.'], ['usta', 'Dönsün. Sen de yola alışkınsın.'], ['k', 'Takım, son merdiven!']],
    again: [['usta', 'Fener yandı. On diyarda birden sabah oldu.'], ['golge', 'Güzel ışık. Şimdi bir de ikinci kez dene.'], ['k', 'Takım, sandaletleri bağlayın. Baştan.']],
  };
  const landOf = key => key === 'again' ? SS.BIOMES.length - 1 : SS.BIOMES.findIndex(b => b.ground === key), KEYS = SS.BIOMES.map(b => b.ground).filter(k => SCENES[k]).concat('again');
  const figure = w => WHO[w][1] || SS.heroId(0), faceOf = w => { const f = figure(w); return f.startsWith('m:') ? `mon_${f.slice(2)}` : `face_${f}`; };

  // ---------------- paper puppets: the figure with a cut-out rim, once per picture
  const CUT = new Map(), DARK = new Map();
  const frame = (id, dir, fr) => id.startsWith('m:') ? SS.AF[`m_${id.slice(2)}_${dir}${fr}`] : SS.AF[`h_${id}_${dir}${fr}`] || SS.AF[`h_${id}_${dir}0`];
  function flat(f, col) { const c = document.createElement('canvas'); c.width = f[2]; c.height = f[3]; const x = c.getContext('2d'); x.drawImage(SS.atlasImg, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); x.globalCompositeOperation = 'source-atop'; x.fillStyle = col; x.fillRect(0, 0, f[2], f[3]); return c; }
  function cutOut(id, dir, fr) {
    const k = id + dir + fr; let c = CUT.get(k); if (c) return c; const f = frame(id, dir, fr); if (!f) return null;
    c = document.createElement('canvas'); c.width = f[2] + 2; c.height = f[3] + 2; const x = c.getContext('2d'), rim = flat(f, '#fdf3dc'); for (const [a, b] of [[0, 1], [2, 1], [1, 0], [1, 2], [0, 0], [2, 0], [0, 2], [2, 2]]) x.drawImage(rim, a, b);
    x.drawImage(SS.atlasImg, f[0], f[1], f[2], f[3], 1, 1, f[2], f[3]); c.base = f[3] + 1; CUT.set(k, c); return c;
  }
  const shade = (id, fr) => { const k = id + fr; let c = DARK.get(k); if (!c) { const f = frame(id, 'u', fr); if (!f) return null; DARK.set(k, c = flat(f, 'rgba(18,16,34,.62)')); } return c; };

  // ---------------- the box
  const PW = 146, PH = 88; let show = null;
  function play(key, after) {
    const lines = SCENES[key]; if (!lines || show || !SS.scene) return false;
    const bi = landOf(key), u = SS.scene.unit(), name = key === 'again' ? 'Şafak Feneri' : SS.BIOMES[bi].name;
    const e = SS.el(`<div class="ks-ov"><div class="ks"><i class="ks-roof"></i><b class="ks-sign">${name}</b><div class="ks-frame"><div class="ks-pic"><canvas class="ks-act" width="${PW}" height="${PH}"></canvas><i class="ks-door l"></i><i class="ks-door r"></i></div></div>
      <div class="ks-say"><span class="ks-face"><img alt=""></span><div class="ks-txt"><b></b><p><span></span><i></i></p></div><em class="ks-more"></em></div></div><canvas class="ks-crowd"></canvas><button class="ks-skip">Geç</button></div>`);
    R.paused = true; document.getElementById('ui').appendChild(e);
    SS.scene.region(e.querySelector('.ks-pic'), { bi, rare: false, top: 0.34, low: 0.06 });
    const crowd = e.querySelector('.ks-crowd'), cw = crowd.width = Math.ceil(e.clientWidth / u), ch = crowd.height = 30; crowd.style.width = cw * u + 'px'; crowd.style.height = ch * u + 'px';
    const pool = SS.BIOMES[bi].pool, own = SS.fieldIdx().map(i => SS.heroId(i)), seats = [`m:${pool[0]}`, own[1] || `m:${pool[1]}`, own[0], own[2] || `m:${pool[2]}`, `m:${pool[3] || pool[1]}`].map((id, i) => ({ id, x: cw / 2 + (i - 2) * 35, p: Math.random() * 6 }));
    show = { key, e, lines, i: -1, n: 0, txt: '', at: performance.now(), hold: 0, act: e.querySelector('.ks-act').getContext('2d'), crowd: crowd.getContext('2d'), seats, sides: { '-1': null, 1: null }, after, open: false, end: 0, tick: 0, clap: 0 };
    show.act.imageSmoothingEnabled = show.crowd.imageSmoothingEnabled = false;
    e.querySelector('.ks-skip').onclick = ev => { ev.stopPropagation(); SS.sfx('click'); finish(); };
    e.addEventListener('pointerdown', ev => { if (!ev.target.closest('.ks-skip')) tap(); });
    SS.sfx('stage', 0); setTimeout(() => { if (show && show.e === e) { e.classList.add('open'); SS.sfx('open', 0); show.open = true; } }, 420); setTimeout(() => { if (show && show.e === e && show.i < 0) next(); }, 1050);
    show.tm = setInterval(step, 50); step(); return true;
  }
  function next() {
    const s = show; if (!s || s.end) return; s.i++; if (s.i >= s.lines.length) return finish(true);
    const [w, words] = s.lines[s.i], side = w === 'k' ? -1 : 1, id = figure(w), q = s.sides[side];
    if (!q || q.id !== id) s.sides[side] = { id, x: side * 60, was: q && q.id !== id ? { id: q.id, x: 0 } : null };
    s.side = side; s.txt = T(words); s.n = 0; s.hold = 0; s.at = performance.now(); const b = s.e.querySelector('.ks-say'); b.className = `ks-say on ${side < 0 ? 'l' : 'r'}`; b.querySelector('img').src = `assets/ui/${faceOf(w)}.png`; delete b.querySelector('img').dataset.px; b.querySelector('b').textContent = WHO[w][0]; write();
    SS.sfx('tick', 0, undefined, side < 0 ? 4 : 0);
  }
  function write() { const p = show.e.querySelector('.ks-txt p'); p.children[0].textContent = show.txt.slice(0, show.n); p.children[1].textContent = show.txt.slice(show.n); show.e.querySelector('.ks-say').classList.toggle('done', show.n >= show.txt.length); }
  function tap() { const s = show; if (!s || s.end || s.i < 0) return; if (s.n < s.txt.length) { s.n = s.txt.length; s.hold = performance.now(); write(); } else next(); }
  function step() {
    const s = show; if (!s) return; if (!s.e.isConnected) { clearInterval(s.tm); show = null; R.paused = false; return; }
    if (document.hidden) { s.at = performance.now() - s.n / 46 * 1000; if (s.hold) s.hold = performance.now(); return; } s.tick++;
    if (s.i >= 0 && !s.end) { if (s.n < s.txt.length) { const n = Math.min(s.txt.length, Math.floor((performance.now() - s.at) / 1000 * 46)); if (n !== s.n) { s.n = n; write(); } if (s.n >= s.txt.length) s.hold = performance.now(); } else if (performance.now() - s.hold > 1500 + 42 * s.txt.length) next(); }
    if (s.tick % 2) return; const x = s.act, talk = s.i >= 0 && s.n < s.txt.length; x.clearRect(0, 0, PW, PH);
    for (const d of [-1, 1]) { const q = s.sides[d]; if (!q) continue; q.x *= 0.62; if (Math.abs(q.x) < 0.6) q.x = 0; if (q.was) { q.was.x += d * 9; puppet(x, q.was.id, d, q.was.x, 0, '0'); if (Math.abs(q.was.x) > 70) q.was = null; } const me = s.side === d && talk; puppet(x, q.id, d, q.x, me ? (s.tick >> 2) % 2 * 3 : (s.tick >> 4) % 2, me && s.tick % 24 > 16 ? 'a' : '0'); }
    const c = s.crowd; c.clearRect(0, 0, c.canvas.width, 30);
    for (const m of s.seats) { const f = shade(m.id, '0'); if (!f) continue; const up = s.clap ? Math.round(Math.abs(Math.sin(s.tick * 0.45 + m.p)) * 6) : Math.sin(s.tick * 0.07 + m.p) > 0.86 ? 1 : 0; c.drawImage(f, Math.round(m.x - f.width), 8 - up, f.width * 2, f.height * 2); }
  }
  function puppet(x, id, d, off, lift, fr) {   // d -1 stands left and looks right
    const f = cutOut(id, d < 0 ? 'r' : 'l', id.startsWith('m:') && fr === 'a' ? '1' : fr); if (!f) return; const cx = Math.round(PW / 2 + d * 33 + off), w = f.width * 2, h = f.height * 2, y = PH - 16 - h - lift;
    x.fillStyle = '#4a2a1a'; x.fillRect(cx - 2, y + h - 6, 4, 40); x.fillStyle = '#c4844a'; x.fillRect(cx - 1, y + h - 6, 2, 40); x.globalAlpha = 0.3; x.fillStyle = '#10111c'; x.fillRect(cx - 11, PH - 7, 26, 3); x.globalAlpha = 1; x.drawImage(f, cx - f.width, y, w, h);
  }
  function finish(whole) {
    const s = show; if (!s || s.end) return; s.end = 1; ST.seen[s.key] = 1; SS.persist(); s.e.querySelector('.ks-say').classList.remove('on'); s.e.classList.remove('open'); if (whole) { s.clap = 1; SS.sfx('bonus', 0); } SS.sfx('close', 0);
    setTimeout(() => { s.e.classList.add('out'); setTimeout(() => { clearInterval(s.tm); s.e.remove(); if (show === s) show = null; R.paused = false; SS.flow.mark(); if (s.after) s.after(); }, 230); }, whole ? 900 : 380);
  }

  // ---------------- when: after the first won boss; on entering a land for the first time; when the road begins anew
  const want = (key, wait, gap) => { if (ST.seen[key]) return; setTimeout(() => SS.flow.request('story', () => ST.seen[key] ? false : play(key), 1, gap), wait); };
  SS.HOOKS.bossWin.push(() => { if (!ST.seen.forest) want('forest', 4600, false); });
  SS.HOOKS.region.push(() => { if (!ST.seen.forest) return; const again = SS.regionNo() > SS.BIOMES.length; if (again && ST.seen.again) return; want(again ? 'again' : SS.biome().ground, 2600, 12000); });
  // a save from before the story: the lands behind it are open to watch, none of them interrupts
  if (!ST.from) { ST.from = 1; const n = Math.min(SS.BIOMES.length, SS.regionNo(save.best || 1)); for (let i = 1; i < n; i++) ST.seen[SS.BIOMES[i].ground] = 1; if (SS.regionNo(save.best || 1) > SS.BIOMES.length) ST.seen.again = 1; }

  // ---------------- the lantern
  const ALL = 10, pieces = () => Math.min(ALL, Math.floor(((save.best || 1) - 1) / SS.REGION));
  if (!(ST.n >= 0)) ST.n = pieces();
  for (const k of ['dmg', 'money']) SS.MODS[k].push(() => 1 + 0.02 * pieces());
  SS.HOOKS.bossWin.push(() => setTimeout(() => { const n = pieces(); if (n <= ST.n) return; ST.n = n; SS.persist(); const say = `Fener parçası ${n}/${ALL}`; if (!(SS.loot && SS.loot('ic_fener', say))) SS.toast(say); }, 900));
  // for the Yolculuk page: the lantern with its lit bands, and the scenes that have been seen
  function head() {
    const n = pieces(), seen = k => !!ST.seen[k], h = SS.el(`<div class="fn-head"><div class="fn-lamp" style="--lit:${n / ALL}"><img src="assets/ui/kit/fener_off.png" alt=""><i><img src="assets/ui/kit/fener_on.png" alt=""></i></div><div class="fn-info"><b>Şafak Feneri</b><p>${n < ALL ? 'Her diyarın muhafızı bir parça ışık saklıyor.' : 'On parça da yerinde. Fener yanıyor.'}</p>
      <div class="cab-gives"><span><img src="assets/ui/ic_power.png" alt="">+%${2 * n} hasar ve altın</span></div><div class="fn-play">${KEYS.map(k => `<button class="${seen(k) ? '' : 'no'}" data-k="${k}" aria-label="${k === 'again' ? 'Şafak Feneri' : SS.BIOMES[landOf(k)].name}">${seen(k) ? `<img src="assets/ui/${faceOf(SCENES[k][0][0])}.png" alt="">` : ''}</button>`).join('')}</div></div></div>`);
    h.querySelectorAll('.fn-play button').forEach(b => b.onclick = () => { const k = b.dataset.k; if (!seen(k)) { SS.sfx('no'); SS.toast('Bu sahne diyarına varınca oynar'); return; } SS.closePanel(); play(k, () => SS.journey && SS.journey.openMap()); });
    return h;
  }

  // ---------------- 3. what the bosses say: [arrives, gets away, falls]
  const SAYS = {
    GiantSlime2: ['Blop. Yol benim. Blop.', 'Blop blop! Kazandım!', 'Blo... p.'], GiantFrog: ['Nilüferime kim bastı?', 'Vrak! Gidin, yıkanacağım.', 'Tacım nerede?'], Daruma: ['İt bakalım, yine kalkarım.', 'Gördün mü? Hep dik!', 'Bu sefer... kalkamadım.'], Kyubi: ['Dokuz kuyruk, dokuz oyun.', 'Sekizini bile görmediniz.', 'Biri eksikti zaten.'],
    GiantBamboo: ['Ormanda gürültü yapmak yasak.', 'Sessizlik geri geldi.', 'Yine filizlenirim.'], GiantRacoon: ['Balımı kim yedi?', 'Sizi akşama saklıyorum.', 'Bal... sizin olsun.'], Heike: ['Kumsalın vergisi var!', 'Borcunuz katlandı.', 'Miğferim dar gelmişti.'], Kraken: ['Sekiz kolum var, hangisini istersin?', 'Kolum bile yorulmadı.', 'Denize dönüyorum.'],
    DemonCyclop: ['Gözüm üstünüzde.', 'Gözümden kaçmadınız.', 'Gözüm karardı...'], GiantRacoonGold: ['Altınıma bakma!', 'Bu da kasama girdi.', 'Al, say, eksik çıkmaz.'], Nekomata: ['Fare kokusu alıyorum.', 'Oyun bitti, sıkıldım.', 'Daha sekiz canım var.'], Hortlak: ['Ateşin var mı?', 'Işığınız sönmüş.', 'Üflemeyin!'],
    GiantSpirit: ['Şşş. Kar uyuyor.', 'Üşüdünüz, gidin.', 'Eriyorum...'], TenguBlue: ['Rüzgâr benden yana.', 'Uçup gittiniz.', 'Rüzgâr döndü.'], Orochi: ['Üç başa karşı kaç kişisiniz?', 'Üçümüz de doyduk.', 'Suç ortadakinin!'], Lotus: ['Kokla beni.', 'Derin bir uyku size.', 'Yapraklarım!'],
    GiantFlam: ['Biraz ısınalım mı?', 'Közünüz bile kalmadı.', 'Bir bardak su...'], TenguRed: ['Burnuma laf eden kim?', 'Burnum havada kalır!', 'Burnum!'], Ryu: ['Bulutlarımı ezdiniz.', 'Aşağısı size daha uygun.', 'Uzun zamandır ilk kez...'], Raiden: ['Davulu duydun mu?', 'Konser bitti.', 'Ritmi kaçırdım.'],
  };
  let bub = null;
  function say(b, i, ms, wait) {
    const w = b && SAYS[b.key]; if (!w) return; hush(); SS.holdNotes(wait + ms + 200);   // no note beside its words
    setTimeout(() => {
      if (i === 0 && R.boss !== b) return; hush(); const e = SS.el(`<div class="bs-say"><p>${SS.t ? SS.t(w[i]) : w[i]}</p></div>`); document.getElementById('ui').appendChild(e); bub = { e, b, t: performance.now() + ms, x: b.x, y: b.y, foot: b.foot || b.y + SS.bossTall(b) }; place(); requestAnimationFrame(() => e.classList.add('on')); SS.sfx('voice', 0, b.x, -14);
    }, wait);
  }
  function hush() { if (!bub) return; const e = bub.e; bub = null; e.classList.remove('on'); setTimeout(() => e.remove(), 200); }
  function place() {
    const { e, b } = bub, z = SS.uz || 1; if (!b.dying) { bub.x = b.x; bub.y = b.y - SS.bossTall(b); bub.foot = b.y; }   // z: a large window's interface is enlarged as a whole, the boss's place is not
    if (!bub.w) {   // measured once, then it only moves: between the buttons at the sides, never over them
      let l = 6, r = SS.W / z - 6; const mid = SS.W / z / 2;
      for (const s of document.querySelectorAll('#ui .side .sbtn,#ui .side .sbtn>span')) { if (!s.offsetWidth) continue; const q = SS.uiRect(s); if (q.left + q.width / 2 < mid) l = Math.max(l, q.left + q.width + 4); else r = Math.min(r, q.left - 4); }
      e.style.maxWidth = Math.floor(r - l) + 'px'; bub.w = e.offsetWidth; bub.h = e.offsetHeight; bub.l = l; bub.r = r;
      // over its head where the top bar leaves room for it, otherwise at its feet, the point upwards: never on the bar, never on the face
      // (a beaten boss: always over it, the rewards are listed at its feet)
      bub.lid = 0; for (const q of ['.top', '#goal']) { const s = document.querySelector(q); if (s && s.offsetParent !== null) bub.lid = Math.max(bub.lid, SS.uiRect(s).bottom + 4); } bub.low = !b.dying && bub.y / z - bub.h - 14 < bub.lid; e.classList.toggle('low', bub.low); if (bub.low) SS.noteAside();
    }
    const w = bub.w, m = bub.x / z, x = Math.max(bub.l, Math.min(bub.r - w, m - w / 2)), top = bub.low ? SS.feet(bub.h, bub.foot) : Math.max(bub.lid, bub.y / z - bub.h - 14), to = `translate(${Math.round(x)}px,${Math.round(top)}px)`; if (bub.to === to) return; bub.to = to; e.style.transform = to; e.style.setProperty('--tail', Math.max(12, Math.min(w - 12, m - x)) + 'px');
  }
  SS.HOOKS.bossStart.push(() => { const b = R.boss; if (!b || b.ex) return; const n = ST.met || (ST.met = {}), first = !n[b.key]; n[b.key] = (n[b.key] || 0) + 1; if (first || Math.random() < 0.45) say(b, 0, 2600, 2700); });
  SS.HOOKS.bossFail.push(b => { if (b && !b.ex) say(b, 1, 1900, 500); });
  SS.HOOKS.bossWin.push(b => { if (b && !b.ex) { const c = { key: b.key, x: b.x, y: b.y - SS.bossTall(b), foot: b.y, dying: true }; say(c, 2, 1500, 120); } });
  SS.HOOKS.update.push(() => { if (!bub) return; if (performance.now() > bub.t || (!bub.b.dying && R.boss !== bub.b && R.leavingBoss !== bub.b)) hush(); else place(); });

  SS.story = { play, SCENES, KEYS, WHO, SAYS, pieces, head, say, hush, get on() { return !!show; }, seen: k => !!ST.seen[k], tap, finish };
})();

/* Shuriken Squad feature: Ayarlar (settings panel). Requires window.SS. Load after the other feature files so the gear button sits last. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) { console.warn('settings: SS missing'); return; }
  const save = SS.save;
  const SAVE_KEY = 'swarmsquad_idle_v1';

  if (typeof save.eco !== 'boolean') save.eco = false;
  // the old "Eko mod" switch (fewer effects) is now Grafik: Düşük; the power-save screen lives in powersave.js
  if (save.eco && !save.gfx) save.gfx = 'low';
  save.eco = save.gfx === 'low';
  if (typeof save.vibrate !== 'boolean') save.vibrate = true;
  if (typeof save.sound !== 'boolean') save.sound = true;
  if (typeof save.music !== 'boolean') save.music = true;

  if (typeof SS.vibrate !== 'function') {
    SS.vibrate = ms => { if (save.vibrate && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* ignore */ } } };
  }
  SS.HOOKS.bossWin.push(() => SS.vibrate(80));

  // hidden side button: the top-left square (#settingsTop, see nav.js) clicks it
  const btn = SS.addSideButton({ side: 'left', label: 'Ayarlar', icon: 'assets/ui/ic_settings.png', color: 'grey', id: 'settingsBtn', onClick: () => open() });
  btn.classList.add('fa-settings-btn');

  const ITEMS = [
    { key: 'sound', label: 'Efektler', icon: 'assets/ui/ic_sound_on.png', iconOff: 'assets/ui/ic_sound_off.png', note: 'Atış, para ve boss sesleri' },
    { key: 'music', label: 'Müzik', icon: 'assets/ui/ic_music.png', note: 'Bölge müzikleri' },
    { key: 'vibrate', label: 'Titreşim', icon: 'assets/ui/ic_vibrate.png', note: 'Önemli anlarda titret' },
  ];

  function resetAll() {
    // what was bought for good stays (this season's premium path too, from level 0), the settings stay, and the clock and
    // today's marks go on (a new game is not a new day)
    const P = save.pass, keep = Object.assign({ sound: save.sound, music: save.music, eco: save.eco, vibrate: save.vibrate, vol: save.vol, noTrack: save.noTrack, lang: save.lang,
      gfx: save.gfx, hitSnd: save.hitSnd, psAuto: save.psAuto, notify: save.notify, notifyAsked: save.notifyAsked, playH: save.playH, rated: save.rated, reviewAsked: save.reviewAsked,
      pass: P && P.premium ? { season: P.season, xp: 0, free: {}, prem: {}, premium: true, login: P.login, bonus: 0, cap: P.cap } : undefined,
      clk: save.clk, tMax: save.tMax, caps: save.caps, login: save.login && { day: 0, week: 0, last: save.login.last }, shop: save.shop && { daily: save.shop.daily, streak: 0 }, giftAt: save.giftAt,
      rank: save.rank && { nick: save.rank.nick, key: save.rank.key, hide: save.rank.hide, told: save.rank.told } }, SS.mon && SS.mon.keep ? SS.mon.keep() : {});
    for (const k in keep) if (keep[k] === undefined) delete keep[k];
    const t = SS.now(), o = Object.assign({
      money: 0, gems: 0, stage: 1, sub: 1, kills: 0, bossReady: false, lv: { power: 0, speed: 0, money: 0 }, gun: 0, team: 1,
      rebirths: 0, rp: 0, auto: true, rate: 0, best: 1,
    }, keep, { t, tMax: Math.max(save.tMax || 0, t), startOver: t });   // startOver: the older cloud copy must not bring the old game back (features/gpsave.js)
    // written straight to the storage; the running game keeps the old save until the page starts again (every feature
    // reads it a few times a second)
    SS.R.noSave = true; SS.R.paused = true;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(o)); localStorage.removeItem(SAVE_KEY + '_bak'); } catch (e) { /* storage blocked */ }
    SS.closePanel();
    SS.banner('SIFIRLANDI', 'Yeniden başlıyor…');
    setTimeout(() => location.reload(), 700);
  }

  // ---------------- how to play: a short, replayable reference (also reachable after the first steps are done)
  // [what stands in the window, headline, text]: 'n:' the captain, 'b:' a boss, 't:' the squad, 'w:' animals, 'c:' the mine's cart, else a picture
  const HELP = [
    ['n:', 'Takımın kendiliğinden savaşır', 'Düşmanlar gelir, ninjaların otomatik atar. İstersen parmağınla sürükleyip takımı yönet ve saldırılardan kaç.'],
    ['gd_c2', 'Altınla güçlen', 'Alttaki kartlar: Güç hasarı, Hız atış hızını, Altın kazancı artırır. Kartların altındaki x1 / x10 / MAKS ile toplu al.'],
    ['b:GiantFrog', 'Bölüm sonunda boss', 'Her bölüm 5 aşama ve bir bosstur. Bossu süre bitmeden yen. BOSS düğmesindeki etiket hazır olup olmadığını söyler. Bossun üstündeki hedefe dokun: büyük hasar!'],
    ['wb_Kunai', 'Elmasla yeni silahlar', 'Bosslar elmas verir. Silah menüsünden yeni silah al, yıldızlarını yükselt; 5 yıldızda silah evrimleşir.'],
    ['t:', 'Takımını büyüt', 'Yeni ninjalar ilerledikçe açılır; her biri bir atıcı ve bir yetenek ekler. Parşömenlerle seviye atlarlar.'],
    ['ic_cards', 'Yetenek kartları', 'Her bosstan sonra 3 karttan birini seç. Kartlar birikir ve Doğuşa kadar kalır.'],
    ['w:', 'Yol kenarındaki dostlar', 'Çalılardan çıkan hayvanlara dokun. Yeni tanıştığın her hayvan elmas verir; selamladıkça kalpleri dolar ve altın kazancın artar.'],
    ['ic_rebirth', 'Takıldın mı? Doğuş!', 'Doğuş bölümü sıfırlar ama kalıcı güç, elmas ve ruh verir. Ruhları Ruh Ağacında harca: her tur daha hızlı ilerlersin.'],
    ['c:', 'Sen yokken de', 'Takım çevrimdışı altın kazanır, madende elmas birikir. Her gün gel: günlük ödül, görevler ve Ninja Yolu seni bekler.'],
  ];
  function picture(box, what) {
    const u = SS.scene ? SS.scene.unit() : 2, A = SS.sprites, k = what.slice(0, 2), add = (e, x) => { e.style.left = `calc(50% + ${x}*var(--u))`; box.appendChild(e); };
    if (!A || k[1] !== ':') return box.appendChild(SS.el(`<img class="${what.startsWith('gd_') ? 'big' : ''}" src="assets/ui/${what}.png" alt="">`));
    if (k === 'n:') add(A.duel(SS.heroId(0), 'm:' + SS.biome().pool[0], u), 0);
    else if (k === 'b:') add(A.alive(what, 'wall', u), 0);
    else if (k === 't:') [2, 1, 0].forEach((i, n) => add(A.alive(SS.heroId(i), 'wall', u), [13, -13, 0][n]));
    else if (k === 'w:' && SS.wild) SS.wild.LIST.slice(0, 2).forEach((id, i) => add(SS.wild.alive(id, false, u, 20), i ? 9 : -10));
    else if (k === 'c:') { const c = Object.assign(document.createElement('canvas'), { width: 46, height: 42, className: 'cart' }), x = c.getContext('2d'), im = new Image(); box.appendChild(c); im.onload = () => { [6, 5, 3, 1].forEach((m, r) => { for (let i = 0; i < m; i++) SS.scene.gem(x, 23 + (i - (m - 1) / 2) * 6, 16 - r * 4, (i + r) % 3 ? 0 : 1); }); x.drawImage(im, 0, 12); }; im.src = 'assets/ui/kit/cart.png'; }
  }
  function help() {
    SS.openPanel('Nasıl oynanır', 'blue', body => {
      const sheet = SS.el('<div class="hp-sheet"></div>'); body.appendChild(sheet);
      HELP.forEach(([pic, t, d], i) => { const r = SS.el(`<div class="hp-row"><div class="hp-win"></div><h4><em>${i + 1}</em>${t}</h4><p>${d}</p></div>`); sheet.appendChild(r); picture(r.firstChild, pic); });
      const b = SS.el('<button class="btn green wide">ANLADIM</button>'); b.onclick = () => { SS.sfx('accept'); SS.closePanel(); }; body.appendChild(b);
    });
  }

  function open(confirming) {
    SS.openPanel('Ayarlar', 'grey', body => {
      const wrap = SS.el('<div class="fa-mwrap"></div>');
      const hb = SS.el('<button class="btn blue wide hp-open"><img src="assets/ui/ic_help.png" alt="">Nasıl oynanır</button>'); hb.onclick = () => { SS.sfx('click'); help(); }; wrap.appendChild(hb);
      const tg = SS.el('<div class="toggles fa-toggles"></div>');
      for (const it of ITEMS) {
        const on = !!save[it.key];
        const t = SS.el(`<button class="toggle fa-toggle ${on ? 'on' : ''}"><img src="${!on && it.iconOff ? it.iconOff : it.icon}" alt="">
          <span>${it.label}<small>${it.note}</small></span><em>${on ? 'AÇIK' : 'KAPALI'}</em><b></b></button>`);
        t.onclick = () => {
          save[it.key] = !save[it.key]; if (SS.applyVol) SS.applyVol();
          SS.sfx('click');
          if (it.key === 'vibrate' && save.vibrate) SS.vibrate(40);
          if (it.key === 'music') { try { SS.audioInit && SS.audioInit(); } catch (e) { /* ignore */ } SS.musicUpdate && SS.musicUpdate(); }
          SS.persist(); SS.refreshUI();
          open(confirming);
        };
        tg.appendChild(t);
      }
      wrap.appendChild(tg);
      const gq = SS.el(`<div class="dv-speed"><span>Grafik</span>${[['auto', 'Otomatik'], ['high', 'Yüksek'], ['low', 'Düşük']].map(([k, l]) => `<button class="btn ${(save.gfx || 'auto') === k ? 'purple' : 'grey'}" data-k="${k}">${l}</button>`).join('')}</div>`);
      gq.querySelectorAll('button').forEach(b => b.onclick = () => { save.gfx = b.dataset.k; save.eco = save.gfx === 'low'; SS.R.fx = b.dataset.k === 'low' ? 2 : 0; SS.sfx('click'); SS.persist(); open(confirming); });
      wrap.appendChild(gq);
      // hit / kill sound set: each button plays a short preview (a hit, a hit, a kill) and keeps the choice
      const HS = [['retro', 'Retro'], ['classic', 'Klasik'], ['soft', 'Yumuşak'], ['off', 'Kapalı']];
      const hs = SS.el(`<div class="dv-speed"><span>Vuruş sesi</span>${HS.map(([k, l]) => `<button class="btn ${(save.hitSnd || 'retro') === k ? 'purple' : 'grey'}" data-k="${k}">${l}</button>`).join('')}</div>`);
      hs.querySelectorAll('button').forEach(b => b.onclick = () => {
        save.hitSnd = b.dataset.k; SS.persist(); try { SS.audioInit && SS.audioInit(); } catch (e) { /* ignore */ }
        [[0, 'hit'], [170, 'hit2'], [340, 'kill']].forEach(([ms, n]) => setTimeout(() => SS.sfx(n, 0), ms));
        hs.querySelectorAll('button').forEach(x => x.className = 'btn ' + (x === b ? 'purple' : 'grey'));
      });
      wrap.appendChild(hs);
      // volume sliders: master / music / effects (0-100), applied live to the audio graph
      if (!save.vol || typeof save.vol !== 'object') save.vol = { master: 0.8, music: 0.6, sfx: 0.8 };
      const vols = SS.el('<div class="toggles"></div>');
      [['master', 'Genel', 'ic_volume'], ['music', 'Müzik', 'ic_music'], ['sfx', 'Efekt', 'ic_sound_on']].forEach(([k, label, ic]) => {
        const row = SS.el(`<div class="vol"><img src="assets/ui/${ic}.png" alt=""><label>${label}</label><input type="range" min="0" max="100" step="5" value="${Math.round((save.vol[k] ?? 0.7) * 100)}" style="--v:${Math.round((save.vol[k] ?? 0.7) * 100)}%"><em>${Math.round((save.vol[k] ?? 0.7) * 100)}</em></div>`);
        const inp = row.querySelector('input'), out = row.querySelector('em');
        inp.addEventListener('input', () => { save.vol[k] = inp.value / 100; out.textContent = inp.value; inp.style.setProperty('--v', inp.value + '%'); SS.applyVol && SS.applyVol(); });
        inp.addEventListener('change', () => { SS.sfx(k === 'music' ? 'tick' : 'coin', 0); SS.persist(); });
        vols.appendChild(row);
      });
      wrap.appendChild(vols);

      // save code: move the game to another device / browser without an account (copy here, paste there)
      // last save time + save now
      const ago = () => { const st = SS.saveState; if (!st || !st.at) return 'henüz yok'; const s2 = Math.round((Date.now() - st.at) / 1000); return s2 < 60 ? `${s2} sn önce` : `${Math.round(s2 / 60)} dk önce`; };
      const sv = SS.el(`<div class="toggles"><div class="vol sv-now"><img src="assets/ui/ic_save.png" alt=""><label>Otomatik kayıt<small class="sv-ago">Son kayıt: ${ago()}</small></label><button class="btn green">KAYDET</button></div></div>`);
      sv.querySelector('.btn').onclick = () => { SS.persist(); SS.sfx('accept'); sv.querySelector('.sv-ago').textContent = 'Son kayıt: ' + ago(); SS.toast('Kaydedildi'); };
      const svT = setInterval(() => { if (!sv.isConnected) return clearInterval(svT); const e = sv.querySelector('.sv-ago'); e.textContent = 'Son kayıt: ' + ago(); }, 1000);
      wrap.appendChild(sv);
      // reminders (local notifications, phone app only): daily reward, mine full, offline earnings at their limit
      const NT = SS.daily && SS.daily.Notif;
      if (NT && NT.native) {
        const nt = SS.el(`<div class="toggles"><div class="vol sv-now"><img src="assets/ui/ic_bell.png" alt=""><label>Hatırlatıcılar<small>Günde en fazla 2, gece asla</small></label><button class="btn ${save.notify ? 'green' : 'grey'}">${save.notify ? 'Açık' : 'Kapalı'}</button></div></div>`);
        const b = nt.querySelector('.btn');
        b.onclick = async () => {
          SS.sfx('click');
          if (save.notify) { save.notify = false; NT.cancel(); SS.persist(); SS.toast('Hatırlatıcılar kapalı'); }
          else await NT.enable();
          b.className = 'btn ' + (save.notify ? 'green' : 'grey'); b.textContent = SS.t ? SS.t(save.notify ? 'Açık' : 'Kapalı') : (save.notify ? 'Açık' : 'Kapalı');
        };
        wrap.appendChild(nt);
      }
      // ad privacy choices: Google's consent form again (shown where the law asks for it: EEA, UK)
      if (SS.mon && SS.mon.privacy && SS.mon.privacy.needed()) {
        const pv = SS.el(`<div class="toggles"><div class="vol sv-now"><img src="assets/ui/ic_settings.png" alt=""><label>Reklam tercihleri<small>Kişiselleştirilmiş reklam izni</small></label><button class="btn blue">AÇ</button></div></div>`);
        pv.querySelector('.btn').onclick = () => { SS.sfx('click'); SS.mon.privacy.show(); };
        wrap.appendChild(pv);
      }
      // rate the game: opens the store page (phone app only; Testers Community report 8 Dec 2026)
      if (window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) {
        const rt = SS.el(`<div class="toggles"><div class="vol sv-now"><img src="assets/ui/ic_rate.png" alt=""><label>Oyunu değerlendir<small>Play Store'da puan ver</small></label><button class="btn green">PUAN VER</button></div></div>`);
        rt.querySelector('.btn').onclick = () => { SS.sfx('click'); save.rated = Date.now(); SS.persist(); location.href = SS.site.store(); };
        wrap.appendChild(rt);
      }
      if (SS.site.phone) {   // a copy in a browser: where the app is
        const ph = SS.el(`<div class="toggles"><div class="vol sv-now"><img src="assets/ui/ic_phone.png" alt=""><label>Telefonunda oyna<small>Google Play'de ücretsiz</small></label><button class="btn green">AÇ</button></div></div>`);
        ph.querySelector('.btn').onclick = () => { SS.sfx('click'); SS.site.go('settings'); };
        wrap.appendChild(ph);
      }
      // the save code is for the web edition only: the phone app has the cloud save, and a code anyone can edit would
      // hand out gems there
      if (!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform())) {
        const code = SS.el(`<div class="toggles"><div class="vol sv-code"><img src="assets/ui/key.png" alt=""><label>Kayıt kodu<small>Başka cihaza taşı</small></label>
          <button class="btn blue">KOPYALA</button><button class="btn grey">YÜKLE</button></div></div>`);
        const [cp, ld] = code.querySelectorAll('.btn');
        cp.onclick = async () => {
          SS.persist(); let c = ''; SS.sfx('click');
          try { c = 'SS1.' + btoa(unescape(encodeURIComponent(localStorage.getItem(SAVE_KEY) || JSON.stringify(save)))); } catch (e) { c = ''; }
          try { await navigator.clipboard.writeText(c); SS.toast('Kayıt kodu kopyalandı'); } catch (e) { codePanel(c); }
        };
        ld.onclick = () => { SS.sfx('click'); codePanel(''); };
        wrap.appendChild(code);
      }
      const zone = SS.el('<div class="fa-danger"></div>');
      if (!confirming) {
        const r = SS.el(`<div class="fa-resetrow"><img src="assets/ui/ic_down.png" alt="">
          <span>İlerleme<small>Her şeye baştan başla</small></span><button class="btn red fa-reset">SIFIRLA</button></div>`);
        r.querySelector('.btn').onclick = () => { SS.sfx('no'); open(true); };
        zone.appendChild(r);
      } else {
        zone.classList.add('fa-confirm');
        zone.appendChild(SS.el('<p class="fa-warn"><b>Emin misin?</b>Altın, elmas, bölümler, silahlar ve takım silinir. Bu işlem geri alınamaz.</p>'));
        const row = SS.el('<div class="btnrow"><button class="btn grey">VAZGEÇ</button><button class="btn red">SIFIRLA</button></div>');
        row.children[0].onclick = () => { SS.sfx('click'); open(false); };
        row.children[1].onclick = resetAll;
        zone.appendChild(row);
      }
      wrap.appendChild(zone);
      wrap.appendChild(SS.el(`<p class="fa-ver">Sürüm ${window.SS_VERSION || '?'}</p>`));   // which build is this (support, "I don't see the update")
      body.appendChild(wrap);
    });
  }

  // the code to copy by hand (a browser without clipboard access), or an empty field to paste one into
  function codePanel(c) {
    SS.openPanel('Kayıt kodu', 'blue', body => {
      body.appendChild(SS.el(`<p class="big-note">${c ? 'Kodu seçip kopyala, öteki cihazda yapıştır.' : 'Kodu yapıştır. Bu cihazdaki ilerlemenin yerine geçer.'}</p>`));
      const ta = SS.el('<textarea class="sv-in" rows="5" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>'); ta.value = c; ta.readOnly = !!c; body.appendChild(ta);
      const r = SS.el(`<div class="btnrow"><button class="btn grey">GERİ</button>${c ? '' : '<button class="btn green">YÜKLE</button>'}</div>`);
      r.children[0].onclick = () => { SS.sfx('click'); open(); };
      if (!c) r.children[1].onclick = () => {
        try {
          const v = ta.value.trim(); if (!v.startsWith('SS1.')) throw 0;
          const j = JSON.parse(decodeURIComponent(escape(atob(v.slice(4)))));
          if (!j || typeof j !== 'object' || typeof j.stage !== 'number') throw 0;
          localStorage.setItem(SAVE_KEY, JSON.stringify(j));
          SS.R.noSave = true; SS.closePanel(); SS.banner('KAYIT YÜKLENDİ', 'Yeniden başlıyor…');
          setTimeout(() => location.reload(), 600);
        } catch (e) { SS.sfx('no'); SS.toast('Geçersiz kayıt kodu'); }
      };
      body.appendChild(r);
      if (c) setTimeout(() => { ta.focus(); ta.select(); }, 60);
    });
  }

  SS.settings = { help, open };
})();

/* Shuriken Squad — monetization service (rewarded ads, in-app purchases, offers).
   One API for the whole game:
     SS.Ads.available(placement) / SS.Ads.show(placement) -> Promise<boolean rewarded>
     SS.IAP.price(id) / SS.IAP.buy(id) -> Promise<boolean> / SS.IAP.restore() / SS.IAP.owns(id)
     SS.mon.bossReward(gems) · SS.mon.canContinue() · SS.mon.offerContinue(cb) · SS.mon.offerOffline(gain, cb)
   Providers: inside the Capacitor app the real SDKs (@capacitor-community/admob, @revenuecat/purchases-capacitor);
   on a development page a clearly labelled TEST mode; on a public web page a preview: ad rewards without an ad, and the
   shop's buttons lead to the Android app on Google Play (see monetize.config.js).
   Design rules: rewarded ads first (opt-in, daily caps); interstitials only at a natural break under hard limits
   (SS.mon.inter, see monetize.config.js), never for payers; no paid randomness; every price is the store's localized
   price; non-consumables can be restored. Ads are loaded ahead, so "watch" plays at once. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) { console.warn('monetize: SS missing'); return; }
  const C = window.MONETIZE || { mode: 'off', products: [], ads: { dailyCap: 0, placements: {} } };
  const save = SS.save;
  const DAY = 864e5, now = SS.now, today = () => SS.clock.dayStr();
  if (!save.mon || typeof save.mon !== 'object') save.mon = {};
  const M = save.mon;
  M.owned = M.owned || {};
  M.ads = M.ads && M.ads.day ? M.ads : { day: '', n: 0, per: {} };
  M.monthly = M.monthly || { end: 0, last: '' };
  M.offers = M.offers || {};
  M.log = Array.isArray(M.log) ? M.log.slice(-50) : [];

  const cap = window.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const platform = native ? cap.getPlatform() : 'web';
  // the simulated purchases of 'test' are for development pages only (localhost, a file, ?dev=1): anyone could take
  // every pack for nothing on the public web page
  const devPage = native || /^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname) || /[?&]dev=1\b/.test(location.search);
  const webMode = C.webMode === 'test' && !devPage ? 'preview' : C.webMode || 'off';
  const mode = C.mode === 'auto' ? (native ? 'native' : webMode) : C.mode;   // native | test | preview | off | free
  // free: a build with no ads and no purchases (closed tests): ad rewards are simply given, the shop sells nothing.
  // preview (public web page): the same, but the shop shows what the Android app sells and links to it
  const adfree = mode === 'free' || mode === 'preview';
  const plain = () => { if (adfree || M.owned.noads) document.documentElement.classList.add('mon-free'); }; plain();   // CSS hides the 'watch an ad' play icons
  const STORE = SS.site.store('shop');
  const P = {}; (C.products || []).forEach(p => { P[p.id] = p; });
  const IC = Object.assign({ enabled: false, minGapSec: 300, afterRewardedSec: 300, dailyCap: 6, minStage: 15, minDays: 2, sessionGraceSec: 180 }, C.interstitial || {});
  SS.clock.ready.then(() => { if (!M.first || M.first > now()) M.first = now(); });   // the first day this game ran (interstitials wait a couple of days)
  // how many purchases of each product this save has been given (RevenueCat's list of paid ones is compared with it)
  if (!M.given || typeof M.given !== 'object') { M.given = {}; M.log.forEach(e => { M.given[e.id] = (M.given[e.id] || 0) + 1; }); }
  M.inter = M.inter && M.inter.day ? M.inter : { day: '', n: 0, last: 0 };
  const prices = {};

  // ================================================================ test-mode dialogs (browser only)
  function testDialog(title, lines, okText) {
    return new Promise(res => {
      const ov = SS.el(`<div class="mz-ov"><div class="panel mz-box">
        <div class="ribbon grey">TEST MODU</div>
        <h4>${title}</h4><p>${lines}</p><p class="mz-warn">Gerçek ödeme alınmaz / gerçek reklam gösterilmez.</p>
        <div class="btnrow"><button class="btn grey">İptal</button><button class="btn green">${okText}</button></div></div></div>`);
      document.body.appendChild(ov);
      const done = v => { ov.remove(); res(v); };
      ov.querySelector('.btn.grey').onclick = () => done(false);
      ov.querySelector('.btn.green').onclick = () => done(true);
    });
  }
  function testInterstitial() {   // a labelled stand-in for a full-screen ad between two moments of play
    return new Promise(res => {
      const ov = SS.el(`<div class="mz-ov"><div class="panel mz-box mz-ad"><div class="ribbon grey">GEÇİŞ REKLAMI · TEST</div>
        <img src="assets/ui/play.png" alt=""><h4>Reklam</h4><p class="mz-warn">Gerçek reklam gösterilmez.</p><button class="btn grey mz-skip off">Kapat</button></div></div>`);
      document.body.appendChild(ov);
      const b = ov.querySelector('.mz-skip'); setTimeout(() => b.classList.remove('off'), 1500);
      b.onclick = () => { if (b.classList.contains('off')) return; ov.remove(); res(true); };
    });
  }
  function testAd(label) {
    return new Promise(res => {
      const ov = SS.el(`<div class="mz-ov"><div class="panel mz-box mz-ad">
        <div class="ribbon yellow">REKLAM · TEST</div>
        <img src="assets/ui/play.png" alt=""><h4>${label}</h4>
        <div class="pbar"><i></i></div><p class="mz-warn">Gerçek reklam gösterilmez.</p>
        <button class="btn grey mz-skip">Kapat (ödülsüz)</button></div></div>`);
      document.body.appendChild(ov);
      const fill = ov.querySelector('.pbar i'), t0 = performance.now(), D = 2500;
      let over = false;
      const end = v => { if (over) return; over = true; ov.remove(); res(v); };
      ov.querySelector('.mz-skip').onclick = () => end(false);
      const step = t => { if (over) return; const k = Math.min(1, (t - t0) / D); fill.style.width = Math.floor(k * 20) * 5 + '%'; if (k < 1) requestAnimationFrame(step); else end(true); };
      requestAnimationFrame(step);
    });
  }

  // ================================================================ native adapters (Capacitor plugins)
  const plug = name => (cap && cap.Plugins && cap.Plugins[name]) || null;
  // ads are loaded ahead (and again right after each one is shown), so "watch" starts at once; a failed load, and a start
  // that failed (no connection), is tried again with a growing pause (5 s, 10 s ... 2 min)
  const sleep = ms => new Promise(r => setTimeout(r, ms)), pause = n => Math.min(120, 5 * 2 ** (n - 1)) * 1000;
  const AdMobN = {
    ok: false, up: false, rv: false, iv: false, lrv: false, liv: false, frv: 0, fiv: 0, fin: 0, rvAt: 0, ivAt: 0, bad: 0, want: false, busy: false,
    unit: kind => (((C.admob || {})[kind]) || {})[platform],
    testing: id => /^ca-app-pub-3940256099942544\//.test(id || ''),
    async init() {
      const A = plug('AdMob'); if (!A || this.ok || this.busy) return;
      const a = C.admob || {}; this.busy = true; clearTimeout(this.tin);
      try {
        if (!this.up) {
          if (platform === 'ios' && a.requestTracking && A.trackingAuthorizationStatus) {
            const st = await A.trackingAuthorizationStatus();
            if (st && st.status === 'notDetermined' && A.requestTrackingAuthorization) await A.requestTrackingAuthorization();
          }
          await A.initialize({ tagForChildDirectedTreatment: !!a.childDirected, tagForUnderAgeOfConsent: !!a.underAgeOfConsent, maxAdContentRating: a.childDirected ? 'General' : 'ParentalGuidance' });
          this.up = true;
        }
        if (a.requestConsent && A.requestConsentInfo) {
          const info = await A.requestConsentInfo();
          if (info && info.isConsentFormAvailable && info.status === 'REQUIRED' && A.showConsentForm) {
            while (this.fin && !this.want && SS.flow && !SS.flow.calm()) await sleep(500);   // at a later try the game is being played: not over a fight
            await A.showConsentForm();
          }
          this.privacy = !!(info && info.privacyOptionsRequirementStatus === 'REQUIRED');   // EEA / UK: Settings offers the form again
        }
        this.ok = true; this.fin = 0;
        this.loadRv(); this.loadIv();
      } catch (e) {   // opened without a connection: until December 2026 no ad came then until the game was closed and opened again
        console.warn('AdMob init', e); this.bad++; this.fin++; this.tin = setTimeout(() => { if (!document.hidden) this.init(); }, pause(this.fin));
      } finally { this.busy = false; }
    },
    // Google lets a loaded ad go stale after an hour, and this game stays open for longer: then it is loaded anew
    fresh(at) { const age = now() - at; return age >= 0 && age < 55 * 60000; },
    ready() { return this.rv && this.fresh(this.rvAt); },
    iready() { return this.iv && this.fresh(this.ivAt); },
    async loadRv() {
      const A = plug('AdMob'); if (!A || !this.ok || this.ready() || this.lrv) return;
      this.lrv = true; this.rv = false; clearTimeout(this.trv); const adId = this.unit('rewarded');
      try { await A.prepareRewardVideoAd({ adId, isTesting: this.testing(adId) }); this.rv = true; this.rvAt = now(); this.frv = 0; }
      catch (e) { this.bad++; this.frv++; this.trv = setTimeout(() => { if (!document.hidden) this.loadRv(); }, pause(this.frv)); }
      finally { this.lrv = false; }
    },
    async loadIv() {
      const A = plug('AdMob'); if (!A || !this.ok || this.iready() || this.liv || !this.unit('interstitial') || !Inter.soon()) return;
      this.liv = true; this.iv = false; clearTimeout(this.tiv); const adId = this.unit('interstitial');
      try { await A.prepareInterstitial({ adId, isTesting: this.testing(adId) }); this.iv = true; this.ivAt = now(); this.fiv = 0; }
      catch (e) { this.fiv++; this.tiv = setTimeout(() => { if (!document.hidden) this.loadIv(); }, pause(this.fiv)); }
      finally { this.liv = false; }
    },
    // the game is in front again, or the connection is back: what was missing or went stale meanwhile is fetched at once
    wake() { if (document.hidden) return; if (!this.ok) this.init(); else { this.loadRv(); this.loadIv(); } },
    async show() {
      const A = plug('AdMob'); if (!A) return false;
      // not there yet: the game was opened a moment ago (the welcome-back's x2 is tapped in the first seconds: it used to
      // fail there without a word), or the ad is on its way. It is waited for, unless two tries in a row bring nothing
      if (!this.ready()) {
        const t0 = Date.now(), bad = this.bad, veil = SS.el('<div class="ad-wait" aria-hidden="true"><i></i></div>');
        document.body.appendChild(veil);   // the game stands still meanwhile: a turning shuriken shows that something is coming
        this.want = true;
        while (!this.ready() && this.bad - bad < 2 && Date.now() - t0 < 10000) { if (!this.ok) this.init(); else this.loadRv(); await sleep(150); }
        this.want = false; veil.remove();
        if (!this.ready()) { SS.toast('Reklam hazır değil · birazdan tekrar dene', true); return false; }
      }
      this.rv = false;
      const ok = await new Promise(async res => {
        let rewarded = false; const subs = [];
        const done = v => { subs.forEach(s => { try { s.remove(); } catch (e) { /* ignore */ } }); res(v); };
        try {
          if (A.addListener) {
            subs.push(await A.addListener('onRewardedVideoAdReward', () => { rewarded = true; }));
            subs.push(await A.addListener('onRewardedVideoAdDismissed', () => done(rewarded)));
            subs.push(await A.addListener('onRewardedVideoAdFailedToShow', () => done(false)));
          }
          const r = await A.showRewardVideoAd();
          if (r) rewarded = true;
          if (!A.addListener) done(rewarded);
        } catch (e) { console.warn('AdMob show', e); if (!/cancel|dismiss/i.test(`${e && e.code} ${e && e.message}`)) SS.toast('Reklam hazır değil · birazdan tekrar dene', true); done(false); }
      });
      this.loadRv();   // the next one, ready for the next tap
      return ok;
    },
    async showInterstitial() {
      const A = plug('AdMob'); if (!A || !this.ok) return false;
      if (!this.iready()) { this.loadIv(); return false; }   // never wait for an ad the player did not ask for
      this.iv = false;
      const ok = await new Promise(async res => {
        const subs = []; const done = v => { subs.forEach(s => { try { s.remove(); } catch (e) { /* ignore */ } }); res(v); };
        try {
          if (A.addListener) {
            subs.push(await A.addListener('interstitialAdDismissed', () => done(true)));
            subs.push(await A.addListener('interstitialAdFailedToShow', () => done(false)));
          }
          await A.showInterstitial();
          if (!A.addListener) done(true);
        } catch (e) { done(false); }
      });
      this.loadIv();
      return ok;
    },
  };
  const RevenueCatN = {
    ok: false, set: false, buying: false, syncAt: 0,
    async init() {
      const Pu = plug('Purchases'); if (!Pu || this.ok) return;
      try {
        if (!this.set) {
          await Pu.configure({ apiKey: (C.revenuecat || {})[platform] }); this.set = true;
          // a payment approved later (cash, a parent's approval) arrives here
          if (Pu.addCustomerInfoUpdateListener) Pu.addCustomerInfoUpdateListener(ci => { if (!this.buying) settle(ci); });
        }
        this.sync();
        const r = await Pu.getProducts({ productIdentifiers: Object.keys(P), type: 'NON_SUBSCRIPTION' });
        (r && r.products || []).forEach(sp => { prices[sp.identifier] = sp.priceString; });
        this.products = (r && r.products) || [];
        this.ok = true;
      } catch (e) { console.warn('RevenueCat init', e); }
    },
    // everything paid for is compared with what this save was given: a purchase whose reward never came (the app was
    // closed before the store answered, a payment approved later) is handed over now
    async sync() {
      const Pu = plug('Purchases'); if (!Pu || !this.set || this.buying || performance.now() < this.syncAt) return;
      this.syncAt = performance.now() + 60000;
      try { const r = await Pu.getCustomerInfo(); if (!this.buying) settle(r && (r.customerInfo || r)); } catch (e) { /* offline: next time */ }
    },
    async buy(id) {
      const Pu = plug('Purchases'); if (!this.ok) await this.init();   // the store could not be reached at the start
      const sp = (this.products || []).find(x => x.identifier === id);
      if (!Pu || !sp) { SS.toast('Mağaza şu an kullanılamıyor', true); return null; }
      this.buying = true;
      try { const r = await Pu.purchaseStoreProduct({ product: sp }); return { ci: r && r.customerInfo }; }
      catch (e) {
        const code = String((e && e.code) || '');
        if (code === '20') SS.toast('Ödeme onay bekliyor · onaylanınca ürün kendiliğinden gelir', true);
        else if (!(e && (e.userCancelled || code === '1'))) SS.toast('Satın alma tamamlanamadı', true);
        return null;
      } finally { this.buying = false; }
    },
    async restore() {   // -> number of purchases handed over, or -1 when the store could not be reached
      const Pu = plug('Purchases'); if (!Pu) return -1;
      try { if (!this.set) await this.init(); const r = await Pu.restorePurchases(); return settle(r && (r.customerInfo || r), true); }
      catch (e) { return -1; }
    },
  };
  function settle(ci, quiet) {
    const paid = {}, got = [];
    ((ci && ci.nonSubscriptionTransactions) || []).forEach(t => { if (P[t.productIdentifier]) paid[t.productIdentifier] = (paid[t.productIdentifier] || 0) + 1; });
    for (const id in paid) {
      const p = P[id], once = p.kind === 'non_consumable';
      if (once && M.owned[id]) { M.given[id] = Math.max(M.given[id] || 0, paid[id]); continue; }
      for (let n = once ? 1 : Math.min(20, paid[id] - (M.given[id] || 0)); n > 0; n--) { grant(p, true); got.push(p.title); }
      M.given[id] = Math.max(M.given[id] || 0, paid[id]);
    }
    if (got.length) {
      SS.persist(); SS.refreshUI();
      const tell = () => { SS.banner('TESLİM EDİLDİ!', [...new Set(got)].join(' · '), 'win'); SS.sfx('win', 0); };
      if (!quiet) { if (SS.flow) SS.flow.request('delivered', tell, 0, false); else setTimeout(tell, 3000); }
    }
    return got.length;
  }

  // ================================================================ rewards
  function boostMinutes(min) {
    if (!save.boost || typeof save.boost !== 'object') save.boost = {};
    const b = save.boost; b.adEnd = Math.max(now(), b.adEnd || 0) + min * 60000; b.adCd = Math.max(b.adCd || 0, b.adEnd);
  }
  function grant(p, silent) {
    const got = [];
    if (p.gems) { const x2 = p.first2x && !M.owned['x2_' + p.id]; if (x2) M.owned['x2_' + p.id] = true; const g = p.gems * (x2 ? 2 : 1); save.gems += g; got.push(`+${g} elmas${x2 ? ' (ilk alım x2)' : ''}`); }
    if (p.skin) { save.skins = save.skins || {}; save.skins.owned = save.skins.owned || {}; save.skins.owned[p.skin] = true; got.push('yeni kostüm'); }
    if (p.weapon) {   // a store-exclusive weapon (game.js GUNS, excl): owned for good, equipped on purchase
      save.wown = save.wown || {}; save.wown[p.weapon] = true;
      const gi = SS.GUNS.findIndex(g => g.spr === p.weapon); if (gi >= 0 && !silent) save.gun = gi;
      got.push('yeni silah: ' + (gi >= 0 ? SS.GUNS[gi].name : p.title));
    }
    if (p.boostMin) { boostMinutes(p.boostMin); got.push(`${p.boostMin >= 60 ? p.boostMin / 60 + ' sa' : p.boostMin + ' dk'} x2 güç`); }
    if (p.flag) { M.owned[p.flag] = true; plain(); }
    if (p.kind === 'non_consumable') M.owned[p.id] = true;
    if (p.monthly) { M.monthly.end = Math.max(now(), M.monthly.end || 0) + p.monthly.days * DAY; M.monthly.daily = p.monthly.daily; M.monthly.last = ''; got.push('Aylık Kart aktif'); }
    if (p.pass && SS.pass) { SS.pass.unlockPremium(p.passLevels || 0); got.push('Ninja Yolu Premium' + (p.passLevels ? ` + ${p.passLevels} seviye` : '')); }
    if (p.piggy && SS.piggy && SS.piggy.breakPaid) SS.piggy.breakPaid();
    M.log.push({ id: p.id, t: now() }); M.given[p.id] = (M.given[p.id] || 0) + 1;
    SS.persist(); SS.refreshUI();
    if (!silent) { SS.banner('TEŞEKKÜRLER!', got.join(' · ') || p.title, 'win'); SS.sfx('win', 0); SS.sfx('gem', 0); }
    SS.HOOKS.purchase && SS.HOOKS.purchase.forEach(f => { try { f(p); } catch (e) { /* ignore */ } });
  }

  // ================================================================ public API
  const hush = on => { SS.R.mute = on; SS.applyVol && SS.applyVol(); SS.musicUpdate && SS.musicUpdate(); };
  const Ads = {
    enabled: mode !== 'off',
    noads: () => !!M.owned.noads || adfree,
    roll() { if (SS.newDay(M.ads.day)) { M.ads = { day: today(), n: 0, per: {} }; } },
    remaining(pl) {
      this.roll(); const c = (C.ads.placements || {})[pl]; if (!c || !this.enabled) return 0;
      return Math.max(0, Math.min(c.cap - (M.ads.per[pl] || 0), (C.ads.dailyCap || 20) - M.ads.n));
    },
    available(pl) { return this.remaining(pl) > 0; },
    busy: false,
    async show(pl, quiet) {
      if (this.busy) return false;   // one at a time: a second tap while the first ad is loading (it used to say the day's ads were used up)
      if (!this.available(pl)) { if (quiet) return false; SS.sfx('no'); if (this.enabled) SS.toast('Bugünlük reklam hakkı doldu'); return false; }
      const label = ((C.ads.placements || {})[pl] || {}).label || 'Ödül';
      let ok;
      this.busy = true;
      SS.audioInit && SS.audioInit();
      // while a video plays the game stands still and is silent (R.mute is never saved)
      const video = mode === 'native' && !this.noads(), R = SS.R, was = R.paused; if (video) { R.paused = true; hush(true); }
      try {
        if (this.noads()) { ok = true; if (!quiet) SS.toast(adfree ? 'Ödül alındı' : 'Reklamsız: ödül anında'); }
        else if (mode === 'native') ok = await AdMobN.show();
        else ok = await testAd(label);
      } finally { this.busy = false; if (video) { R.paused = was; hush(false); } }
      if (ok) { this.roll(); M.ads.n++; M.ads.per[pl] = (M.ads.per[pl] || 0) + 1; M.lastRewarded = now(); SS.persist(); }
      return ok;
    },
    // a pure bonus placement (welcome-back x2, daily x2, mine x2, free card reroll): offered only in builds with ads (the
    // ad-free test build and the web page would otherwise hand the bonus out on every tap); Reklamsız owners get it instantly
    offer(pl) { return !adfree && this.available(pl); },
    label: pl => (((C.ads || {}).placements || {})[pl] || {}).label || '',
  };
  // in the app, purchases stay hidden until a real RevenueCat key is configured (a first release can ship ads-only)
  const rcKey = (C.revenuecat || {})[platform] || '';
  const IAP = {
    busy: false,
    enabled: mode !== 'off' && mode !== 'free' && !(mode === 'native' && (!rcKey || /REPLACE_ME/.test(rcKey))),
    product: id => P[id],
    price: id => prices[id] || (P[id] && (save.lang !== 'tr' && P[id].usd ? P[id].usd : P[id].price)) || '',
    owns: id => !!M.owned[id],
    async buy(id) {
      const p = P[id]; if (!p || !this.enabled) return false;
      if (p.kind === 'non_consumable' && M.owned[id]) { SS.toast('Zaten sahipsin'); return false; }
      if (this.busy) return false;   // one checkout at a time (a second tap)
      this.busy = true;
      try {
        if (mode === 'preview') {
          await SS.ask({ title: p.title, text: 'Satın almalar oyunun Android sürümünde. Google Play\'den ücretsiz indirebilirsin.', ok: 'Google Play', no: 'Kapat', icon: (p.img || 'chest_open.png').replace('.png', ''), link: SS.site.link('shop') });
          return false;
        }
        if (mode === 'native') {
          const r = await RevenueCatN.buy(id); if (!r) return false;
          grant(p); if (r.ci) settle(r.ci);
          return true;
        }
        const ok = await testDialog(p.title, `${p.desc || (p.gems ? p.gems + ' elmas' : '')}<br><b>${this.price(id)}</b>`, 'Satın al (test)');
        if (ok) grant(p);
        return ok;
      } finally { this.busy = false; }
    },
    async restore() {
      if (mode !== 'native') { SS.toast('Test modu: geri yüklenecek satın alma yok'); return; }
      const n = await RevenueCatN.restore();
      SS.toast(n < 0 ? 'Geri yükleme başarısız' : n ? `${n} satın alma geri yüklendi` : 'Geri yüklenecek satın alma yok', true); SS.persist();
    },
  };
  SS.Ads = Ads; SS.IAP = IAP;
  const payer = () => (M.log || []).some(e => P[e.id]);

  // ================================================================ interstitials (system-shown, rare, at a break)
  // The only ad the player does not ask for, so every rule leans their way: none in builds without ads, for
  // Reklamsız owners or anyone who ever bought something; none before stage minStage, in the first minDays days or
  // the first minutes of a session; at least minGapSec apart and never soon after a rewarded ad; dailyCap a day. It
  // only plays right after the player has chosen the skill card of a boss win with their own finger, with no menu, card
  // or panel open, after a short notice. The squad fights on its own: a phone left lying there never gets one.
  const Inter = {
    why() {
      if (!IC.enabled || adfree || mode === 'off' || !Ads.enabled) return 'off';
      if (Ads.noads()) return 'noads';
      if (payer()) return 'payer';
      if ((save.best || 0) < IC.minStage) return 'stage';
      if (now() - (M.first || now()) < IC.minDays * DAY) return 'new';
      if (now() - (save.sessStart || 0) < IC.sessionGraceSec * 1000) return 'session';
      if (SS.newDay(M.inter.day)) M.inter = { day: today(), n: 0, last: M.inter.last || 0 };
      if (M.inter.n >= IC.dailyCap) return 'cap';
      if (now() - (M.inter.last || 0) < IC.minGapSec * 1000) return 'gap';
      if (now() - (M.lastRewarded || 0) < IC.afterRewardedSec * 1000) return 'rewarded';
      return '';
    },
    // may one be shown in this session at all? Only then is it worth loading: for new players, buyers and Reklamsız owners
    // it was fetched and thrown away (December 2026: 15 loaded, none ever shown)
    soon() { return !['off', 'noads', 'payer', 'stage', 'new', 'cap'].includes(this.why()); },
    calm: () => document.getElementById('panel').classList.contains('hidden') && !document.querySelector('.pk-ov,.mz-ov,.mz-card,.ko-card,.un-card,.fl-card,.ch-ov,.ks-ov') && !SS.R.boss && !SS.R.slowmo && !SS.R.paused && !Ads.busy,
    async maybe(where) {
      if (this.why() || !this.calm()) return false;
      if (mode === 'native' && !AdMobN.iready()) { AdMobN.loadIv(); return false; }
      SS.toast('Kısa bir reklam…');   // a beat of notice, so the ad never lands on a tap
      await sleep(900);
      if (this.why() || !this.calm()) return false;
      M.inter.n++; M.inter.last = now(); SS.persist();
      SS.R.paused = true; hush(true);
      let ok = false;
      try { ok = mode === 'native' ? await AdMobN.showInterstitial() : await testInterstitial(); }
      finally { SS.R.paused = false; hush(false); }
      (SS.HOOKS.interstitial || []).forEach(f => { try { f(ok, where); } catch (e) { /* ignore */ } });
      return ok;
    },
  };
  SS.HOOKS.interstitial = SS.HOOKS.interstitial || [];
  SS.HOOKS.bossWin.push(() => { if (mode === 'native') AdMobN.loadIv(); });   // the player may have grown into it since the start: ready for the next break
  // the card is chosen by hand and has just closed: now or not at all (no waiting for a calm moment, that ended in the middle
  // of the next fight). The x2 gem card waits meanwhile (Inter.due)
  SS.HOOKS.perk.push((p, hand) => {
    if (!hand || Inter.due || Inter.why()) return;
    Inter.due = true; setTimeout(() => Inter.maybe('bossWin').catch(() => {}).then(() => { Inter.due = false; }), 450);
  });
  if (!SS.HOOKS.purchase) SS.HOOKS.purchase = [];

  // perks of owned items
  SS.MODS.money.push(() => M.owned.noads ? 1.1 : 1);

  // ================================================================ monthly card
  const monthlyActive = () => (M.monthly.end || 0) > now();
  const monthlyClaimable = () => monthlyActive() && SS.newDay(M.monthly.last);
  function claimMonthly() {
    if (!monthlyClaimable()) return false;
    M.monthly.last = today(); const g = M.monthly.daily || 60; save.gems += g;
    SS.sfx('gem', 0); SS.toast(`Aylık Kart: +${g} elmas`); SS.persist(); SS.refreshUI(); return true;
  }

  // ================================================================ in-run placements
  // after a boss win: a small non-blocking card offers to double the gems with a rewarded ad
  function bossReward(gems, waited = 0) {
    if (!Ads.available('bossReward') || gems <= 0) return;
    // ad-free build: nothing to watch, so the double comes straight in (no extra tap after every boss)
    if (adfree) { Ads.show('bossReward', true).then(ok => { if (ok) { save.gems += gems; SS.sfx('gem', 0); SS.persist(); SS.refreshUI(); if (SS.loot) SS.loot('gem', `+${gems * 2} · x2`, 'gems'); } }); return; }
    // after the card picker (it opens a moment after the win), never on top of it
    if (waited < 2 || ((document.querySelector('.pk-ov') || Inter.due) && waited < 60)) { setTimeout(() => bossReward(gems, waited + 1), 400); return; }
    const card = SS.el(`<div class="mz-card"><img src="assets/ui/kit/gem_s.png" alt=""><b>+${gems}</b><span>Zafer elması</span>
      <button class="btn yellow"><img src="assets/ui/play.png" alt="">x2</button><i class="mz-t"></i></div>`);
    document.getElementById('ui').appendChild(card);
    let gone = false; const close = () => { if (gone) return; gone = true; card.classList.add('out'); setTimeout(() => card.remove(), 300); };
    let tm = setTimeout(close, 7000); const b = card.querySelector('.btn');
    b.onclick = async () => {
      if (b.classList.contains('off')) return; clearTimeout(tm); b.classList.add('off');
      if (await Ads.show('bossReward')) { save.gems += gems; SS.toast(`+${gems} elmas daha!`, true); SS.sfx('gem', 0); SS.persist(); SS.refreshUI(); close(); return; }
      b.classList.remove('off'); const t = card.querySelector('.mz-t'); t.replaceWith(t.cloneNode()); tm = setTimeout(close, 7000);   // no ad, or closed early: the card gets its time again
    };
  }
  // boss timer ran out: one +15 s continue per fight
  const tickets = () => (save.inv && save.inv.ticket) || 0;
  const canContinue = () => Ads.available('continue') || tickets() > 0;
  function offerContinue(cb) {
    SS.openPanel('Süre doldu!', 'red', body => {
      body.appendChild(SS.el(`<div class="big-num">+15 sn</div>`));
      const tk = tickets(), ad = Ads.available('continue');
      body.appendChild(SS.el(`<p class="big-note">${tk ? `Boss kaçmak üzere. Boss Bileti kullan (${tk} adet), 15 saniye daha savaş.` : Ads.noads() ? 'Boss kaçmak üzere. 15 saniye daha savaş!' : 'Boss kaçmak üzere. Bir reklam izle, 15 saniye daha savaş.'}</p>`));
      const row = SS.el(`<div class="btnrow"><button class="btn grey">Vazgeç</button>${tk ? '<button class="btn yellow tk"><img src="assets/ui/ic_ticket.png" alt="">Bilet</button>' : ''}${ad ? `<button class="btn green ad"><img src="assets/ui/play.png" alt="">${Ads.noads() ? 'Devam' : 'İzle'}</button>` : ''}</div>`);
      // one choice only: while an ad loads/plays every button is locked and closing the panel does not count as "no"
      let done = false, busy = false; const fin = v => { if (done) return; done = true; SS.closePanel(); cb(v); };
      const lock = on => { for (const b of row.children) b.classList.toggle('off', on); };
      row.children[0].onclick = () => { if (!busy) fin(false); };
      const tb = row.querySelector('.tk'), ab = row.querySelector('.ad');
      if (tb) tb.onclick = () => { if (busy || done) return; lock(true); save.inv.ticket--; SS.persist(); fin(true); };
      if (ab) ab.onclick = async () => { if (busy || done) return; busy = true; lock(true); const ok = await Ads.show('continue'); busy = false; if (ok) fin(true); else lock(false); };   // no ad, or closed early: the choice stays (the boss used to run away)
      body.appendChild(row);
      // closing the panel any other way counts as "no"
      const watch = setInterval(() => { if (document.getElementById('panel').classList.contains('hidden') && !busy) { clearInterval(watch); fin(false); } }, 200);
    });
  }

  // ================================================================ offers (contextual, rate-limited, dismissible)
  const OFFER_GAP = DAY;   // at most one popup per day
  // what is in a pack, as things that stand on a shelf (features/cabinet.js): its costume alive, the rest as pictures
  const FXL = { dragon: 'amber', lotus: 'blue', neon: 'green' };
  function inside(p) {
    const L = [], add = (light, img, tag, name) => L.push({ id: img, light, img, tag, name: name || tag });
    if (p.skin) L.push({ id: p.skin, light: 'gold', tag: 'Kostüm', name: 'Kostüm', put: box => { if (SS.sprites) box.appendChild(SS.sprites.alive(p.skin, 'wall', 3)); } });
    for (const f of [].concat(p.fx || [])) add(FXL[f] || 'violet', 'fxi_' + f, 'Efekt');
    if (p.gems) add('blue', 'gem_big', SS.fmt(p.gems), `${p.gems} elmas`);
    if (p.souls) add('violet', 'ic_soul', `${p.souls} ruh`);
    if (p.monthly) add('slate', 'ic_daily', `${p.monthly.days} x ${p.monthly.daily}`);
    if (p.boostMin) add('red', 'ic_boost', `x2 · ${p.boostMin / 60} saat`);
    if (p.flag === 'noads') { add('green', 'ic_noads', 'Reklam yok'); add('gold', 'ic_treasure', 'Ödül anında'); add('amber', 'ic_money', '+%10 altın'); }
    return L;
  }
  const TAG = { ss_starter: 'x4 DEĞER', ss_neo_pack: '-%45', ss_monthly: 'x5 DEĞER' };
  // the window: its costume (or the captain) alive in the player's own region, under it on a shelf everything that is in
  // it, then the price. Saying no is always one plain tap
  function offerOpen(id, opts = {}) {
    const p = P[id]; if (!p || !IAP.enabled) return;
    SS.openPanel(opts.title || p.title || 'Özel Teklif', 'red', body => {
      const until = M.offers[id] && M.offers[id].until, live = until > now(), L = inside(p);
      const w = SS.el(`<div class="of-win"><div class="cab cab-win of-top"><i class="cab-h bare"></i><div class="of-hero"><i class="of-light"></i>${TAG[id] ? `<em class="of-tag">${TAG[id]}</em>` : ''}${live ? `<p class="mz-timer of-time"><img src="assets/ui/ic_time.png" alt=""><b data-until="${until}">${fmtT(until - now())}</b></p>` : ''}</div></div>
        <p class="of-say">${p.desc || ''}</p><button class="btn yellow wide of-buy">${IAP.price(id)}</button><button class="of-later">Belki sonra</button></div>`), hero = w.querySelector('.of-hero');
      if (SS.sprites) hero.appendChild(SS.sprites.alive(p.skin || SS.heroId(0), 'stage', document.documentElement.classList.contains('low') ? 4 : 6, 'cheer'));   // it jumps for joy: a low stage needs a smaller ninja
      const shelf = SS.el('<div class="of-shelf"></div>'); w.insertBefore(shelf, w.querySelector('.of-say'));
      if (L.length && SS.cabinet) SS.cabinet.rows(shelf, L, () => {}, L.length);
      w.querySelector('.of-buy').onclick = async () => { if (await IAP.buy(id)) { if (M.offers[id]) M.offers[id].bought = now(); SS.closePanel(); } };
      w.querySelector('.of-later').onclick = () => SS.closePanel();
      body.appendChild(w); if (SS.scene) SS.scene.region(hero, { rare: false, top: 0.5, low: 0.12, ...(p.souls ? { tint: 'rgba(58,40,124,.6)' } : {}) });
    });
  }
  function maybePopup(id, opts, hours) {
    if (!IAP.enabled || !document.getElementById('panel').classList.contains('hidden')) return false;
    if (now() - (M.lastPopup || 0) < OFFER_GAP) return false;
    const o = M.offers[id] = M.offers[id] || {};
    if (o.bought && now() - o.bought < 3 * DAY) return false;
    if (hours) o.until = now() + hours * 3600e3;
    o.shown = now(); M.lastPopup = now(); SS.persist();
    offerOpen(id, opts); return true;
  }
  // "no ads" means most right after an ad the player did not ask for: offered then, at every third one, at most once in
  // three days
  SS.HOOKS.interstitial.push(ok => {
    if (!ok) return; M.ivSeen = (M.ivSeen || 0) + 1;
    if (M.owned.noads || !IAP.enabled || M.ivSeen % 3 !== 2 || now() - (M.naAt || 0) < 3 * DAY) return;
    const f = () => { if (!document.getElementById('panel').classList.contains('hidden')) return false; M.naAt = now(); SS.persist(); offerOpen('ss_noads', { title: 'Reklamsız', img: 'ic_noads.png' }); };
    if (SS.flow) SS.flow.request('noads', f, 3, false); else setTimeout(f, 900);
  });
  const activeOffer = () => { const o = M.offers.ss_offer_power; return o && o.until > now() && !(o.bought && o.bought > o.shown) ? 'ss_offer_power' : null; };
  // triggers
  SS.HOOKS.bossFail = SS.HOOKS.bossFail || [];
  SS.HOOKS.bossFail.push(() => {
    if (save.stage >= 5 && SS.R.bossFails >= 2) { const f = () => maybePopup('ss_offer_power', { title: 'Güç Paketi', img: 'ic_power.png' }, 6); if (SS.flow) SS.flow.request('offer_power', f, 4); else setTimeout(f, 2600); }
  });
  // starter pack: shown once, right after a boss win (a natural pause), from the second session on or after 12
  // minutes of a first session; never in the middle of a fight or on top of another popup
  SS.HOOKS.bossWin.push(() => {
    if (save.stage < 3 || M.owned.ss_starter || (M.offers.ss_starter && M.offers.ss_starter.shown)) return;
    if ((save.sessions || 1) < 2 && now() - (save.sessStart || 0) < 12 * 60000) return;
    const f = () => maybePopup('ss_starter', { title: 'Başlangıç Paketi', img: 'face_KnightGold.png' });
    if (SS.flow) SS.flow.request('starter', f, 7); else setTimeout(f, 2500);
  });

  // countdown labels inside open panels
  const fmtT = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`; };
  let tk = 0;
  SS.HOOKS.update.push(dt => { tk += dt; if (tk < 0.5) return; tk = 0; document.querySelectorAll('[data-until]').forEach(e => { e.textContent = fmtT(+e.dataset.until - now()); }); });

  // ad privacy choices (EEA / UK players): Settings shows a button that reopens Google's consent form
  const privacy = { needed: () => mode === 'native' && !!AdMobN.privacy, async show() { const A = plug('AdMob'); try { if (A && A.showPrivacyOptionsForm) await A.showPrivacyOptionsForm(); } catch (e) { SS.toast('Şu an açılamadı', true); } } };
  // what stays with a player who starts over (Ayarlar > SIFIRLA): everything bought for good
  function keep() {
    const o = { mon: { owned: M.owned, given: M.given, log: M.log, first: M.first, monthly: M.monthly, ads: M.ads, inter: M.inter }, skins: { owned: {} }, wown: {}, fxs: { owned: {}, on: '' } };
    for (const id in P) { const p = P[id]; if (!M.owned[id]) continue; if (p.skin) o.skins.owned[p.skin] = true; if (p.weapon) o.wown[p.weapon] = true; if (p.fx) [].concat(p.fx).forEach(f => { o.fxs.owned[f] = true; }); }
    return o;
  }
  SS.mon = { mode, adfree, devPage, STORE, keep, settle, platform, inter: Inter, payer, privacy, grant, bossReward, canContinue, offerContinue, offerOpen, inside, TAG, activeOffer, monthlyActive, monthlyClaimable, claimMonthly, fmtT, M };

  // ================================================================ boot native SDKs
  if (mode === 'native') {
    AdMobN.init(); RevenueCatN.init();
    document.addEventListener('visibilitychange', () => { AdMobN.wake(); if (!document.hidden) { if (RevenueCatN.ok) RevenueCatN.sync(); else RevenueCatN.init(); } });
    window.addEventListener('online', () => AdMobN.wake());
  }
})();

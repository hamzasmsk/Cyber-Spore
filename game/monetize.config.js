/* Shuriken Squad — monetization configuration (edit this file, not the code).
   See MONETIZATION.md for the store / AdMob / RevenueCat setup that goes with it.

   mode
     'auto'  inside the native app (Capacitor) use the real SDKs; in a browser use webMode below
     'test'  always test mode: purchases and ads are simulated behind a clearly labelled "TEST" dialog
     'off'   no ads, no purchases (for a public web build: nothing is sold or simulated)
     'free'  no ads, no purchases, but every ad reward is given directly (closed tests: same game balance, nothing
             sold; the release workflow's "monetization: free" option sets this)
   webMode: what 'auto' does in a browser. 'test' simulates purchases and ads on development pages only (localhost, a
            file, ?dev=1); on a public page it becomes 'preview': ad rewards without an ad, and the shop's buttons
            lead to the Android app on Google Play. 'off' = no shop at all */
window.MONETIZE = {
  mode: 'auto',
  // Test Paneli (Ayarlar → TEST PANELİ, or long-press the stage name): on development pages, and for the owner of the
  // web edition. The store release workflow sets this to false.
  devTools: true,
  webMode: 'test',

  // ---- RevenueCat (handles App Store / Google Play billing and receipt validation)
  revenuecat: { ios: 'appl_REPLACE_ME', android: 'goog_REPLACE_ME' },

  // ---- AdMob units. The values below are Google's official TEST units. Store builds get the real ones from the
  //      release workflow (GitHub secrets ADMOB_*, see tools/inject-ids.js and MONETIZATION.md) - no code edit needed.
  admob: {
    rewarded: { ios: 'ca-app-pub-3940256099942544/1712485313', android: 'ca-app-pub-3940256099942544/5224354917' },
    interstitial: { ios: 'ca-app-pub-3940256099942544/4411468910', android: 'ca-app-pub-3940256099942544/1033173712' },
    childDirected: false,        // set true if the store listing targets children (Families policy / COPPA)
    underAgeOfConsent: false,
    requestConsent: true,        // GDPR/UMP consent form in the EEA/UK
    requestTracking: true,       // iOS App Tracking Transparency prompt (needs NSUserTrackingUsageDescription)
  },

  // ---- rewarded ad placements: per-day caps (and a global cap); "noads" owners get the reward instantly.
  //      Every one is the player's own choice, offered where they already want something.
  ads: {
    dailyCap: 25,
    placements: {
      boost:      { cap: 8, label: 'x2 Güç (3 dk)' },
      offline:    { cap: 3, label: 'Çevrimdışı kazanç x2', bonus: true },
      bossReward: { cap: 10, label: 'Boss elması x2' },
      continue:   { cap: 5, label: 'Boss +15 saniye' },
      freeGems:   { cap: 5, label: 'Ücretsiz elmas', gems: 3 },
      revive:     { cap: 5, label: 'Nakavttan hemen kalk' },
      daily:      { cap: 1, label: 'Günlük ödül x2', bonus: true },
      mine:       { cap: 2, label: 'Maden x2', bonus: true },
      reroll:     { cap: 3, label: 'Kartları yenile', bonus: true },
      missions:   { cap: 2, label: 'Ek görevler', bonus: true },
      envelope:   { cap: 2, label: 'Ek yılbaşı zarfı', bonus: true },   // the New Year event only
    },
  },

  // ---- interstitial (system-shown) ads: only at a natural break (a boss just fell, the next march starts) and
  //      under hard limits, so they never interrupt a fight or a menu. Nobody who bought anything or owns Reklamsız
  //      sees them; none in the first days, early stages, the first minutes of a session or right after a
  //      rewarded ad. Set enabled: false for a rewarded-only game.
  interstitial: {
    enabled: true,
    minGapSec: 300,          // at least 5 minutes between two
    afterRewardedSec: 300,   // none within 5 minutes of a rewarded ad the player chose to watch
    dailyCap: 6,
    minStage: 15,            // the first 15 stages are always clean
    minDays: 2,              // nor during the first two days after install
    sessionGraceSec: 180,    // nor in the first 3 minutes of a session
  },

  // ---- products. ids must match App Store Connect / Google Play Console product ids.
  //      price / usd = fallback labels only (Turkish / other languages; usd also names the Play price tier); the real localized price comes from the store at runtime.
  //      The TL labels follow Google Play's Turkish price template (about $19.99 = ₺453,49, endings ,49 / ,89).
  //      Grants: gems, skin (hero id), boostMin (x2 power minutes), flag, monthly{days,daily}, pass, piggy
  //      first2x: the first purchase of that gem pack gives double gems (shown on the pack until used)
  //      tag '+%N': gems per unit of money against the smallest pack, rounded down, true for the TL and the USD price
  products: [
    { id: 'ss_gems_1', kind: 'consumable', first2x: true, title: 'Avuç Elmas', gems: 120, price: '₺22,49', usd: '$0.99', img: 'gd_g1.png' },
    { id: 'ss_gems_2', kind: 'consumable', first2x: true, title: 'Elmas Kesesi', gems: 650, price: '₺112,89', usd: '$4.99', img: 'gd_g2.png', tag: '+%7' },
    { id: 'ss_gems_3', kind: 'consumable', first2x: true, title: 'Elmas Sandığı', gems: 1400, price: '₺226,89', usd: '$9.99', img: 'gd_g3.png', tag: '+%15' },
    { id: 'ss_gems_4', kind: 'consumable', first2x: true, title: 'Elmas Hazinesi', gems: 3000, price: '₺453,49', usd: '$19.99', img: 'gd_g4.png', tag: '+%23' },
    { id: 'ss_gems_5', kind: 'consumable', first2x: true, title: 'Ejderha Hazinesi', gems: 8000, price: '₺1.134,49', usd: '$49.99', img: 'gd_g5.png', tag: 'En iyi değer' },
    { id: 'ss_starter', kind: 'non_consumable', title: 'Başlangıç Paketi', gems: 400, skin: 'KnightGold', boostMin: 120, price: '₺44,89', usd: '$1.99',
      desc: '400 elmas · Altın Şövalye kostümü · 2 saat x2 güç' },
    { id: 'ss_noads', kind: 'non_consumable', title: 'Reklamsız', flag: 'noads', price: '₺112,89', usd: '$4.99',
      desc: 'Araya giren reklam yok · tüm reklam ödülleri izlemeden anında · kalıcı +%10 altın' },
    { id: 'ss_monthly', kind: 'consumable', title: 'Aylık Kart', gems: 300, monthly: { days: 30, daily: 60 }, price: '₺67,89', usd: '$2.99',
      desc: 'Hemen 300 elmas + 30 gün boyunca her gün 60 elmas (toplam 2100)' },
    { id: 'ss_pass', kind: 'consumable', title: 'Ninja Yolu Premium', pass: true, price: '₺112,89', usd: '$4.99',
      desc: 'Bu sezonun premium yolu: 2 özel kostüm, 2 atış izi, 600+ elmas, Yıldız Taşları, Boss Biletleri, hızlı ateş, takviyeler' },
    { id: 'ss_pass_plus', kind: 'consumable', title: 'Ninja Yolu Premium+', pass: true, passLevels: 10, price: '₺181,49', usd: '$7.99',
      desc: 'Premium yol + anında 10 seviye' },
    { id: 'ss_piggy', kind: 'consumable', title: 'Kumbarayı Kır', piggy: true, price: '₺44,89', usd: '$1.99' },
    { id: 'ss_offer_power', kind: 'consumable', title: 'Güç Paketi', gems: 500, boostMin: 60, price: '₺67,89', usd: '$2.99',
      desc: '500 elmas · 1 saat x2 güç — takıldığın boss için' },
    // effect skins (cosmetic, every weapon) and one-time packs — see features/fxskins.js
    { id: 'ss_fx_dragon', kind: 'non_consumable', title: 'Ejder Alevi', fx: 'dragon', price: '₺67,89', usd: '$2.99', img: 'fxi_dragon.png',
      desc: 'Efekt kaplaması: alev kuyruğu, kor patlaması, ateş çemberi · her silahta' },
    { id: 'ss_fx_lotus', kind: 'non_consumable', title: 'Yıldırım Lotus', fx: 'lotus', price: '₺67,89', usd: '$2.99', img: 'fxi_lotus.png',
      desc: 'Efekt kaplaması: elektrik izi, dallanan şimşek, ışık halkası · her silahta' },
    { id: 'ss_neo_pack', kind: 'non_consumable', title: 'Neo Ninja Paketi', gems: 800, fx: ['dragon', 'lotus', 'neon'], price: '₺112,89', usd: '$4.99', img: 'ic_neo.png',
      desc: 'Ejder Alevi + Yıldırım Lotus + pakete özel Neo Devre kaplaması + 800 elmas' },
    // store-exclusive weapons (game.js GUNS entries with excl): damage = the player's best line weapon x rel
    { id: 'ss_w_ryujin', kind: 'non_consumable', title: 'Altın Ejder Shuriken', weapon: 'Ryujin', price: '₺67,89', usd: '$2.99', img: 'wi_Ryujin.png',
      desc: 'Mağazaya özel silah · hasarı her zaman en iyi silahının x1.5 katı · 2 yıldız, seker, yakar' },
    { id: 'ss_w_sakura', kind: 'non_consumable', title: 'Kiraz Fırtınası', weapon: 'Sakura', price: '₺112,89', usd: '$4.99', img: 'wi_Sakura.png',
      desc: 'Mağazaya özel silah · hasarı her zaman en iyi silahının x1.8 katı · 2 kesik, 5 düşman deler, iter' },
    { id: 'ss_w_scythe', kind: 'non_consumable', title: 'Ruh Tırpanı', weapon: 'Scythe', price: '₺181,49', usd: '$7.99', img: 'wi_Scythe.png',
      desc: 'Mağazaya özel silah · hasarı her zaman en iyi silahının x2.2 katı · 2 tırpan, bumerang, zincir şimşek, kara delik evrimi' },
    { id: 'ss_rebirth_pack', kind: 'non_consumable', title: 'Doğuş Paketi', gems: 600, souls: 10, boostMin: 120, price: '₺44,89', usd: '$1.99', img: 'ic_rebirth.png',
      desc: '600 elmas · 10 ruh (Ruh Ağacı) · 2 saat x2 güç — ilk Doğuşa özel, 24 saat' },
  ],
};

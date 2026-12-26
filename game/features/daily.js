/* Shuriken Squad feature: Günlük Giriş (7-day login calendar) + local notifications.
   Calendar: one reward per calendar day, growing to a day-7 chest. A missed day never resets the streak, it
   only waits (nobody is punished for a weekend away); each finished week raises the gem rewards a little.
   Notifications (native app only, opt-in, at most 2 a day, never at night 22:00-09:00):
     mine storage full · offline earnings at their cap · daily reward ready · Ninja Yolu season ending. */
'use strict';
(() => {
  const SS = window.SS;
  if (!SS) { console.warn('daily: SS missing'); return; }
  const save = SS.save;
  if (!save.login || typeof save.login !== 'object') save.login = { day: 0, week: 0, last: '' };
  const L = save.login;
  // day rewards; gem amounts grow +20% per finished week (capped at x2)
  const DAYS = [
    { gems: 20 },
    { rapidMin: 20, goldMin: 20 },
    { gems: 30 },
    { star: 1 },
    { ticket: 2, gems: 30 },
    { boostMin: 60 },
    { gems: 80, star: 2, ticket: 1, chest: true },
  ];
  const wk = () => Math.min(2, 1 + 0.2 * L.week);
  const scaled = r => Object.assign({}, r, r.gems ? { gems: Math.round(r.gems * wk()) } : {});
  const ready = () => SS.newDay(L.last);
  const parts = r => [
    r.gems && [`${r.gems} elmas`, 'gem'], r.star && [`${r.star} Yıldız Taşı`, 'ic_starstone'], r.rapidMin && [`${r.rapidMin} dk hızlı ateş`, 'ic_rapid'],
    r.ticket && [`${r.ticket} Boss Bileti`, 'ic_ticket'], r.boostMin && [`${r.boostMin / 60} sa x2 güç`, 'ic_boost'], r.goldMin && [`${r.goldMin} dk altın`, 'coin'], r.scroll && [`${r.scroll} Parşömen`, 'ic_scroll'],
  ].filter(Boolean);
  function give(r) {
    const inv = save.inv = save.inv || {}, b = save.boost = save.boost || {}, now = SS.now();
    if (r.gems) save.gems += r.gems;
    for (const k of ['star', 'ticket']) if (r[k]) inv[k] = (inv[k] || 0) + r[k];
    if (r.scroll) SS.giveScroll(r.scroll);
    if (r.rapidMin) b.rateEnd = Math.max(now, b.rateEnd || 0) + r.rapidMin * 60000;
    if (r.boostMin) { b.adEnd = Math.max(now, b.adEnd || 0) + r.boostMin * 60000; b.adCd = Math.max(b.adCd || 0, b.adEnd); }
    if (r.goldMin) { const inc = SS.shop ? SS.shop.income() : 1; SS.addMoney(inc * r.goldMin * 60, SS.W / 2, SS.H / 2, 12); }
  }
  // x2: the whole day's reward doubled (a rewarded ad, once a day; Reklamsız owners get it at once)
  const x2 = r => { const o = {}; for (const k in r) o[k] = typeof r[k] === 'number' ? r[k] * 2 : r[k]; return o; };
  async function claimX2() {
    if (!ready() || !(SS.Ads && SS.Ads.offer('daily'))) return;
    if (!(await SS.Ads.show('daily'))) return;
    claim(true);
  }
  function claim(dbl) {
    if (!ready()) return;
    const r = dbl === true ? x2(scaled(DAYS[L.day])) : scaled(DAYS[L.day]);
    give(r); L.last = SS.clock.dayStr();
    if (r.chest && SS.chest) setTimeout(() => SS.chest(parts(r).map(p => ({ icon: p[1], label: p[0] })), 'Hafta sandığı'), 300);
    else { SS.sfx('bonus', 0); SS.banner(`${L.day + 1}. GÜN`, parts(r).map(p => p[0]).join(' · '), 'win'); }
    L.day++; if (L.day >= DAYS.length) { L.day = 0; L.week++; }
    SS.persist(); SS.refreshUI(); paint();
    SS.closePanel();
    if (!save.notifyAsked && Notif.native) { if (SS.flow) SS.flow.request('notify', askNotify, 8); else setTimeout(askNotify, 2600); }
  }
  // seven gifts on two shelves (features/cabinet.js), the chosen day large above: today's to be taken, the next ones to look forward to
  function open(at) {
    const can = ready(), sel = typeof at === 'number' ? at : L.day;
    SS.openPanel('Günlük Ödül', 'green', body => {
      const root = SS.el('<div class="dl"></div>'), pic = i => DAYS[i].chest ? 'chest' : parts(DAYS[i])[0][1], light = i => i < L.day ? 'dim' : i === L.day ? 'gold' : DAYS[i].chest ? 'amber' : 'blue'; body.appendChild(root);
      const view = i => { const k = i - L.day; return SS.el(`<div class="cab-stage l-${light(i)}"><div class="cab-big"><img src="assets/ui/${pic(i) === 'gem' ? 'gem_big' : pic(i)}.png" alt=""></div><div class="cab-info"><b>${i + 1}. gün</b><div class="cab-gives">${parts(scaled(DAYS[i])).map(p => `<span><img src="assets/ui/${p[1]}.png" alt="">${p[0]}</span>`).join('')}</div>${k < 0 ? '<p>Bu ödülü aldın</p>' : k === 0 ? (can ? '' : '<p>Yarın tekrar gel</p>') : `<p>${k + (can ? 0 : 1)} gün sonra</p>`}</div></div>`); };
      let stage = view(sel); root.appendChild(stage);
      const row = SS.el('<div class="dl-btns"></div>'); root.appendChild(row);
      if (can) { const b = SS.el('<button class="btn green wide">ÖDÜLÜ AL</button>'); b.onclick = () => claim(); row.appendChild(b); }
      if (can && SS.Ads && SS.Ads.offer('daily')) { const b = SS.el(`<button class="btn yellow wide lg-x2"><img src="assets/ui/play.png" alt="">${SS.Ads.noads() ? 'x2 AL' : 'İZLE · x2 AL'}</button>`); b.onclick = claimX2; row.appendChild(b); }
      const pick = i => { i = +i; SS.sfx('tick', 0); const v = view(i); stage.replaceWith(v); stage = v; SS.cabinet.mark(root, i); };
      const items = DAYS.map((d, i) => ({ id: i, name: `${i + 1}. gün`, img: pic(i), light: light(i), cls: (i < L.day ? 'far' : '') + (d.chest ? ' big' : ''), tag: i < L.day ? '<em class="cab-on"><img src="assets/ui/kit/i_check.png" alt=""></em>' : i === L.day && can ? '<em class="dl-now">Bugün</em>' : `${i + 1}. gün` }));
      SS.cabinet.rows(root, items, pick, [4, 3]); SS.cabinet.mark(root, sel);
      root.appendChild(SS.el(`<p class="big-note">Her gün gir, ödülün büyüsün. Kaçırdığın gün sıfırlamaz, seni bekler.${L.week ? ` · <b>${L.week + 1}. hafta: elmaslar x${wk().toFixed(1).replace('.0', '')}</b>` : ''}</p>`));
      if (Notif.native) {
        const t = SS.el(`<button class="toggle ${save.notify ? 'on' : ''}"><img src="assets/ui/ic_bell.png" alt=""><span>Hatırlatıcılar<small>Ödül hazır, maden dolu… (günde en fazla 2)</small></span><em>${save.notify ? 'AÇIK' : 'KAPALI'}</em><b></b></button>`);
        t.onclick = async () => { if (save.notify) { save.notify = false; Notif.cancel(); } else await Notif.enable(); SS.persist(); open(); };
        body.appendChild(t);
      }
    });
  }
  const btn = SS.addSideButton({ side: 'right', label: 'Ödül', icon: 'assets/ui/ic_daily.png', color: 'green', id: 'dailyBtn', onClick: () => open() });
  function paint() { btn.classList.toggle('notify', ready()); }
  paint(); setInterval(paint, 30000);
  // show the calendar once per day on start (after the welcome-back panel, never on top of another panel)
  SS.clock.ready.then(() => {
    paint(); if (!ready()) return;
    const tryOpen = (n) => { if (!ready() || (SS.unlocked && !SS.unlocked('dailyBtn'))) return; if (!document.getElementById('panel').classList.contains('hidden') || document.querySelector('.pk-ov,.mz-ov')) { if (n < 40) setTimeout(() => tryOpen(n + 1), 1500); return; } open(); };
    setTimeout(() => { if (SS.flow) SS.flow.request('daily', () => { if (!ready() || (SS.unlocked && !SS.unlocked('dailyBtn'))) return false; open(); }, 3, false); else tryOpen(0); }, 2500);
  });

  // ---------------- local notifications (Capacitor @capacitor/local-notifications)
  // At most 2 a day, 3 hours apart, never between 22:00 and 09:00. The daily reminder comes at the hour this player
  // usually plays (learned from their last sessions), not at a fixed time. Every message is true when it lands, and
  // a tap opens the screen it talks about.
  const cap = window.Capacitor, LN = cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.LocalNotifications;
  // the hours this player starts sessions at (last 12): the reminder lands near their own habit
  save.playH = Array.isArray(save.playH) ? save.playH.slice(-11) : [];
  save.playH.push(new Date().getHours());
  const habitHour = () => { const h = save.playH.slice().sort((a, b) => a - b); const m = h.length ? h[Math.floor(h.length / 2)] : 19; return Math.min(21, Math.max(10, m)); };
  // welcome back: 40 hours or more away pays a small gift (the day-2 reminder promises it, so it must be true when
  // it lands, even if it comes a little before 48 hours)
  SS.clock.ready.then(() => {
    const t = SS.now(), H40 = 40 * 3.6e6;
    if (!SS.seenAt || t - SS.seenAt < H40 || (save.giftAt || 0) > t - H40) return;
    const g = 20; save.gems += g; save.giftAt = t; SS.persist();
    const show = () => { SS.sfx('gem', 0); if (!(SS.loot && SS.loot('gem', `Hoş geldin hediyesi +${g}`))) SS.toast(`Hoş geldin hediyesi: +${g} elmas`); };
    if (SS.flow) SS.flow.request('welcomegift', () => { show(); }, 6); else setTimeout(show, 3000);
  });
  const pickOne = (arr, k) => arr[k % arr.length];
  const Notif = {
    native: !!LN,
    async enable() {
      if (!LN) return false;
      try { let p = await LN.checkPermissions(); if (p.display !== 'granted') p = await LN.requestPermissions(); save.notify = p.display === 'granted'; } catch (e) { save.notify = false; }
      save.notifyAsked = true; SS.persist();
      if (save.notify) { Notif.channel(); SS.toast('Hatırlatıcılar açık'); } else SS.toast('Bildirim izni verilmedi · telefon ayarlarından açabilirsin');
      return save.notify;
    },
    channel() { try { if (LN && LN.createChannel) LN.createChannel({ id: 'reminders', name: SS.t ? SS.t('Hatırlatıcılar') : 'Hatırlatıcılar', description: SS.t ? SS.t('Ödül hazır, maden dolu, takım seni bekliyor') : '', importance: 3, visibility: 1 }); } catch (e) { /* ignore */ } },
    cancel() { if (!LN) return; LN.getPending().then(r => { if (r && r.notifications && r.notifications.length) LN.cancel({ notifications: r.notifications.map(n => ({ id: n.id })) }); }).catch(() => {}); },
    // the useful events, earliest first; night-time ones move to the morning; then at most 2 a day, 3 hours apart
    plan() {
      const now = Date.now(), H = 3.6e6, D = 864e5, ev = [], hh = habitHour(), k = new Date().getDate();
      const at = (daysAhead, hour) => { const d = new Date(); d.setDate(d.getDate() + daysAhead); d.setHours(hour, 5, 0, 0); return d.getTime(); };
      // daily reward: today if it is still waiting (and the hour is ahead), otherwise tomorrow, at the player's hour
      let dt = at(ready() ? 0 : 1, hh); if (dt < now + H) dt = at(ready() ? 1 : 2, hh);
      const dl = pickOne([['Günlük ödülün hazır', L.day === 6 ? '7. gün sandığı seni bekliyor!' : `${L.day + 1}. gün ödülünü almayı unutma.`], ['Takımın seni bekliyor', 'Bugünkü ödül sandığı açılmayı bekliyor.']], k);
      ev.push({ pr: 1, at: dt, title: dl[0], body: dl[1], open: 'daily' });
      // monthly card owners: their daily gems
      const mon = SS.mon; if (mon && mon.monthlyActive && mon.monthlyActive()) { const d2 = at(1, hh) - 30 * 60000; if ((save.mon.monthly.end || 0) > d2) ev.push({ pr: 1.5, at: d2, title: 'Aylık Kart', body: `Bugünkü ${save.mon.monthly.daily || 60} elmasın hazır.`, open: 'shop' }); }
      if (SS.pass && SS.pass.endsAt) { const e = SS.pass.endsAt() - 36 * H; if (e > now) ev.push({ pr: 2, at: e, title: 'Ninja Yolu bitiyor', body: 'Sezon yarın bitiyor: ödüllerini topla.', open: 'pass' }); }
      const M = save.mine;
      if (M && SS.mine) { const left = (SS.mine.capOf(M.lv) - M.stored) / SS.mine.perHour(M.lv) * H; if (left > 30 * 60000) ev.push({ pr: 3, at: now + left, title: 'Maden doldu', body: 'Deponda elmaslar seni bekliyor. Toplamazsan üretim durur.', open: 'mine' }); }
      const offH = 8 + (SS.modAdd ? SS.modAdd('offH') : 0);
      ev.push({ pr: 4, at: now + offH * H, title: 'Takımın yoruldu', body: `${offH} saattir savaşıyorlar; çevrimdışı kazanç sınıra ulaştı. Topla ve devam et!` });
      // comeback: day 2 (with the real welcome gift) and day 5, at the player's hour
      ev.push({ pr: 5, at: at(2, hh), title: 'Takımın seni özledi', body: 'Bir hoş geldin hediyesi seni bekliyor. Kaldığın yerden devam et!' });
      ev.push({ pr: 6, at: at(5, hh), title: 'Ninjalar hâlâ savaşta', body: `Bölüm ${save.stage}: boss seni bekliyor. Hediyen hazır.` });
      for (const e of ev) { const d = new Date(e.at), h = d.getHours() + d.getMinutes() / 60; if (h >= 22 || h < 9) { if (h >= 22) d.setDate(d.getDate() + 1); d.setHours(9, 30, 0, 0); e.at = d.getTime(); } }
      ev.sort((a, b) => a.pr - b.pr);   // most useful first; then at most 2 a day, 3 hours apart
      const out = [], perDay = {};
      for (const e of ev) { if (e.at < now + 15 * 60000 || e.at > now + 8 * D) continue; const key = new Date(e.at).toDateString(); if ((perDay[key] || 0) >= 2 || out.some(o => Math.abs(o.at - e.at) < 3 * H)) continue; perDay[key] = (perDay[key] || 0) + 1; out.push(e); }
      return out.sort((a, b) => a.at - b.at);
    },
    async schedule() {
      if (!LN || !save.notify) return;
      try {
        const p = await LN.getPending(); if (p && p.notifications && p.notifications.length) await LN.cancel({ notifications: p.notifications.map(n => ({ id: n.id })) });
        const list = Notif.plan().map((e, i) => ({ id: 100 + i, title: SS.t ? SS.t(e.title) : e.title, body: SS.t ? SS.t(e.body) : e.body, schedule: { at: new Date(e.at), allowWhileIdle: true }, channelId: 'reminders', extra: { open: e.open || '' } }));
        if (list.length) await LN.schedule({ notifications: list });
      } catch (e) { /* plugin missing or denied */ }
    },
  };
  // a tap on a reminder opens what it was about
  if (LN && LN.addListener) {
    try {
      LN.addListener('localNotificationActionPerformed', a => {
        const o = a && a.notification && a.notification.extra && a.notification.extra.open;
        const go = () => { if (o === 'daily') open(); else if (o === 'mine' && SS.mine) SS.mine.open(); else if (o === 'shop' && SS.shop) SS.shop.open(); else if (o === 'pass' && SS.pass && SS.pass.open) SS.pass.open(); };
        if (o) setTimeout(() => { if (SS.flow) SS.flow.request('notif_' + o, () => { go(); }, 2, false); else go(); }, 1200);
      });
    } catch (e) { /* ignore */ }
    if (save.notify) Notif.channel();
  }
  function askNotify() {
    if (save.notifyAsked || !Notif.native) return;
    if (!document.getElementById('panel').classList.contains('hidden')) { setTimeout(askNotify, 3000); return; }
    SS.openPanel('Hatırlatıcı', 'green', body => {
      body.appendChild(SS.el('<p class="big-note">Günlük ödülün hazır olunca ya da maden dolunca haber verelim mi? Günde en fazla 2 bildirim, gece asla.</p>'));
      const r = SS.el('<div class="btnrow"><button class="btn grey">Hayır</button><button class="btn green">Evet</button></div>');
      r.children[0].onclick = () => { save.notifyAsked = true; SS.persist(); SS.closePanel(); };
      r.children[1].onclick = async () => { SS.closePanel(); await Notif.enable(); };
      body.appendChild(r);
    });
  }
  // reschedule whenever the app goes to the background; clear when it comes back
  document.addEventListener('visibilitychange', () => { if (document.hidden) Notif.schedule(); else Notif.cancel(); });
  if (LN) Notif.cancel();
  SS.daily = { open, claim, ready, Notif, give, parts };
})();

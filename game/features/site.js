/* Shuriken Squad — copies of the game on other web sites (tools/build-web.js writes window.SS_SITE into their version.js).
   - SS.site.id: '' in the Android app and on our own pages, 'itch' or 'crazygames' there.
   - SS.site.store(from): the game's page on Google Play, marked with where the visitor came from (Play Console shows it under
     the sources of the installs). '' on a site that forbids links to a store: nothing in that copy names one.
   - In a page of another site the game sits in a frame: the wheel and the keys that would scroll the page around it are kept,
     and a touch of the field takes the keyboard (the field keeps its touches to itself, so the browser gave the frame no focus:
     the arrow keys scrolled the page and the squad stood still).
   - SS.site.link(from): the same address as the attributes of an <a>. Only a real link that the player presses leads out of the
     frame on claude.ai: window.open does nothing there, and the button looked broken.
   - SS.site.phone: true where the game runs in a browser and may point to the Android app: a row in Ayarlar (features/settings.js)
     and one card, once, when the player has come to stage 10. Not on an iPhone, which cannot run it.
   Load right after game.js, before the features that link to the store. */
'use strict';
(() => {
  const SS = window.SS; if (!SS) return;
  const id = window.SS_SITE || '', APP = 'https://play.google.com/store/apps/details?id=com.shurikensquad.game', FREE = id !== 'crazygames';
  const store = from => { if (!FREE) return ''; const src = [id, from].filter(Boolean).join('_'); return APP + (src ? '&referrer=utm_source%3D' + src : ''); };
  const app = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()), apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  const phone = !app && !apple && !!store(), link = from => ` href="${store(from).replace(/&/g, '&amp;')}" target="_blank" rel="noopener" draggable="false"`;
  SS.site = { id, store, link, phone };
  if (phone) SS.HOOKS.bossWin.push(() => {
    if (SS.save.phoneTold || (SS.save.best || 1) < 10 || !SS.flow) return;
    SS.flow.request('phone', () => { SS.save.phoneTold = 1; SS.persist(); SS.flow.card('ic_phone', 'Telefonunda oyna', "Google Play'de ücretsiz", 'AÇ', link('card'), 'Android'); }, 5);
  });
  if (!id) return;
  addEventListener('pointerdown', () => { if (!document.hasFocus()) window.focus(); }, true);
  const scrolls = e => { for (; e && e !== document.body; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return true; return false; };
  addEventListener('wheel', e => { if (!scrolls(e.target)) e.preventDefault(); }, { passive: false });
  addEventListener('keydown', e => { if ((e.code === 'Space' || /^(Page|Home|End)/.test(e.code)) && !/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test((e.target || {}).tagName)) e.preventDefault(); });
})();

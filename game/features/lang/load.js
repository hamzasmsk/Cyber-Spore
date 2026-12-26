/* Shuriken Squad — picks the language before features/i18n.js runs and loads its dictionary.
   Turkish is the game's own text and English is built into i18n.js; the other languages translate the English
   texts (features/lang/<code>.js). Default: the device language when the game has it, English otherwise. The file is
   written in with document.write so the dictionary is there before the first screen is translated. */
'use strict';
(function () {
  var S = window.SS && window.SS.save; if (!S) return;
  var L = ['tr', 'en', 'es', 'pt', 'de', 'fr', 'id', 'ru'], l = S.lang;
  if (L.indexOf(l) < 0) { var n = String(navigator.language || '').slice(0, 2).toLowerCase(); if (n === 'in') n = 'id'; l = S.lang = L.indexOf(n) >= 0 ? n : 'en'; }
  var q = String((document.currentScript || {}).src || '').split('?')[1];   // the web edition's ?v=...: a new version brings its own dictionary, not the browser's old copy
  if (l !== 'tr' && l !== 'en') document.write('<script src="features/lang/' + l + '.js' + (q ? '?' + q : '') + '"><\/script>');
})();

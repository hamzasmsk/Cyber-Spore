// The playable ad, before the game's own scripts: nothing is stored on the phone that shows the ad, and it speaks Turkish.
(() => {
  const mem = new Map(), box = { getItem: k => mem.has(String(k)) ? mem.get(String(k)) : null, setItem: (k, v) => { mem.set(String(k), String(v)); }, removeItem: k => { mem.delete(String(k)); }, clear: () => mem.clear(), key: i => [...mem.keys()][i] || null, get length() { return mem.size; } };
  for (const n of ['localStorage', 'sessionStorage']) try { Object.defineProperty(window, n, { value: box, configurable: true }); } catch (e) { /* the page has none */ }
  try { Object.defineProperty(navigator, 'language', { get: () => 'tr-TR', configurable: true }); } catch (e) { /* stays as it is */ }
  window.Audio = function () { return document.createElement('audio'); }; HTMLMediaElement.prototype.play = async () => {};   // the songs are not in the package: nobody asks for them
})();

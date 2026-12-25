/* Shuriken Squad — the game's own world ranking: everybody who plays the Android app stands on it under a nickname, without
   an account and without signing in to anything. features/ranking.js shows it (Görev > Sıralama).
   - The name is two words and a number out of the lists below. Nobody can type one, so nothing personal and nothing rude
     gets on the wall. The words are the same in every language, only what they mean is translated. The lists may grow at
     their end; what stands in them never moves (a row holds the places of its words, not the words).
   - Who may write a row: the phone makes up a secret once (save.rank.key, it goes to a new phone with the save). The row's
     id is the SHA-256 of that secret. A row is only accepted together with the secret itself, which goes into a document
     that nobody can read (store/firestore.rules).
   - What is sent: the best stage, the three numbers of the name, the costume worn. Nothing else, and nothing before
     stage 4, where the page opens. "Sıralamada görün" switched off takes the row back and forgets the secret.
   - Kept in Cloud Firestore, spoken to over its REST interface (no SDK in the app). worldrank.config.js names the project;
     without one, and anywhere but in a released Android app, SS.worldRank.on is false and nothing is asked for.
   SS.worldRank: on · load() -> { rows, own, total, at } · last (what was seen before, also without a network) · push() ·
     pending (one's own row is still on its way: ask again after it) · nick() -> [first, second, number] · rename(nick) · name(nick) · means(nick) · roll() · show(yes) · shown · A, B */
'use strict';
(() => {
  const SS = window.SS; if (!SS) return;
  const save = SS.save, cap = window.Capacitor, C = window.SS_WORLDRANK || {};
  if (!save.rank || typeof save.rank !== 'object') save.rank = {};
  const K = save.rank, FROM = 4, TOP = 10, MANY = 1000, SEEN = 'ss_worldrank_seen';
  const android = !!(cap && cap.isNativePlatform && cap.isNativePlatform() && (!cap.getPlatform || cap.getPlatform() === 'android'));
  const release = !!window.SS_VERSION && window.SS_VERSION !== '1.0.0';   // the copies our own tests play on an emulator must not stand among the players (as in features/analytics.js)
  const on = !!(C.project && android && (release || C.test) && window.crypto && crypto.subtle);

  // ---------------- the names
  const A = [['Kaze', 'rüzgâr'], ['Yuki', 'kar tanesi'], ['Tsuki', 'ay'], ['Hoshi', 'yıldız'], ['Umi', 'deniz'], ['Kumo', 'bulut'], ['Arashi', 'fırtına'], ['Kasumi', 'sis'], ['Hana', 'çiçek'], ['Sora', 'gökyüzü'], ['Kawa', 'ırmak'], ['Ishi', 'taş'],
    ['Tetsu', 'demir'], ['Kuro', 'siyah'], ['Shiro', 'beyaz'], ['Midori', 'yeşil'], ['Haru', 'bahar'], ['Aki', 'güz'], ['Asa', 'sabah'], ['Yoru', 'gece'], ['Hikari', 'ışık'], ['Nami', 'dalga'], ['Taiyo', 'güneş'], ['Sakura', 'kiraz çiçeği'],
    ['Momiji', 'akçaağaç'], ['Yami', 'karanlık'], ['Suna', 'kum'], ['Inazuma', 'şimşek'], ['Hagane', 'çelik'], ['Matsu', 'çam']];
  const B = [['Kitsune', 'tilki'], ['Ryu', 'ejderha'], ['Neko', 'kedi'], ['Okami', 'kurt'], ['Karasu', 'karga'], ['Taka', 'şahin'], ['Tanuki', 'rakun'], ['Usagi', 'tavşan'], ['Kame', 'kaplumbağa'], ['Tsuru', 'turna'], ['Koi', 'sazan'], ['Panda', 'panda'],
    ['Kaeru', 'kurbağa'], ['Washi', 'kartal'], ['Iruka', 'yunus'], ['Risu', 'sincap'], ['Kujira', 'balina'], ['Suzume', 'serçe'], ['Tsubame', 'kırlangıç'], ['Kamome', 'martı'], ['Rakko', 'su samuru'], ['Hotaru', 'ateş böceği'],
    ['Nezumi', 'fare'], ['Tokage', 'kertenkele'], ['Komori', 'yarasa'], ['Kani', 'yengeç'], ['Yamori', 'geko'], ['Hachi', 'arı']];
  const T = s => (SS.t ? SS.t(s) : s), any = n => Math.floor(Math.random() * n);
  const roll = () => [any(A.length), any(B.length), 1 + any(99)];
  const good = n => Array.isArray(n) && A[n[0]] && B[n[1]] && n[2] >= 1 && n[2] <= 99;
  const nick = () => { if (!good(K.nick)) { K.nick = roll(); SS.persist(); } return K.nick.slice(); };
  const code = n => n[0] * 10000 + n[1] * 100 + n[2], uncode = c => [Math.floor(c / 10000), Math.floor(c / 100) % 100, c % 100];
  const name = n => good(n) ? `${A[n[0]][0]} ${B[n[1]][0]} ${String(n[2]).padStart(2, '0')}` : `Ninja ${String((n && n[2]) || 0).padStart(2, '0')}`;   // a word that this version does not know yet
  const means = n => `${T(A[n[0]][1])} · ${T(B[n[1]][1])}`;
  let known = null;
  const hero = id => { known = known || new Set([...SS.TEAM, ...((SS.skins && SS.skins.SKINS) || [])].map(x => x.id)); return known.has(id) ? id : 'NinjaBlue'; };

  // ---------------- Firestore
  const ROOT = `projects/${C.project}/databases/(default)/documents`, API = `https://firestore.googleapis.com/v1/${ROOT}`;
  async function ask(path, body, method) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(API + path, { method: method || (body ? 'POST' : 'GET'), body: body && JSON.stringify(body), headers: body ? { 'Content-Type': 'application/json' } : {}, signal: ctl.signal });
      if (r.status === 404) return null;
      if (!r.ok) throw Object.assign(new Error('world ' + r.status), { status: r.status });
      return await r.json();
    } finally { clearTimeout(t); }
  }
  const int = v => ({ integerValue: String(v) }), NOW = { fieldPath: 't', setToServerValue: 'REQUEST_TIME' };
  const row = d => { const f = d.fields || {}; return { id: d.name.split('/').pop(), s: +(f.s || {}).integerValue || 0, n: +(f.n || {}).integerValue || 0, h: (f.h || {}).stringValue || '', t: (f.t || {}).timestampValue || '' }; };
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  let idOf = '', idIs = '';
  async function self() {   // the row's id; the secret is made up the first time
    if (!/^[0-9a-f]{32}$/.test(K.key || '')) { K.key = hex(crypto.getRandomValues(new Uint8Array(16))); SS.persist(); }
    if (idOf !== K.key) { idIs = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(K.key))).toUpperCase(); idOf = K.key; }
    return idIs;
  }
  const proof = id => ({ update: { name: `${ROOT}/keys/${id}`, fields: { k: { stringValue: K.key } } }, updateTransforms: [NOW] });
  const board = q => ({ from: [{ collectionId: 'board' }], ...q }), field = (f, op, value) => ({ fieldFilter: { field: { fieldPath: f }, op, value } });
  const list = async n => (await ask(':runQuery', { structuredQuery: board({ orderBy: [{ field: { fieldPath: 's' }, direction: 'DESCENDING' }, { field: { fieldPath: 't' }, direction: 'ASCENDING' }], limit: n }) }) || []).filter(x => x.document).map(x => row(x.document));
  const count = async where => { const r = await ask(':runAggregationQuery', { structuredAggregationQuery: { structuredQuery: board({ ...(where && { where }), limit: MANY }), aggregations: [{ alias: 'n', count: {} }] } }); return +((r || [])[0] || { result: { aggregateFields: { n: { integerValue: 0 } } } }).result.aggregateFields.n.integerValue || 0; };

  // ---------------- the player's own row
  let mine, busy = null, rest = 0;   // mine: the row as the server has it; undefined = not asked yet, null = there is none
  const told = {}, tell = what => { if (!told[what]) { told[what] = 1; if (SS.analytics) SS.analytics.send('addDesignEvent', 'World:' + what); } };
  const best = () => Math.min(MANY - 1, save.best || 1);
  const due = () => on && (K.hide ? K.hide === 1 : best() >= FROM && (!mine || mine.s < best() || mine.n !== code(nick()) || mine.h !== SS.heroId(0)));
  async function work() {
    if (!due()) return;
    if (K.hide && !K.key) { K.hide = 2; SS.persist(); return; }   // never was on it
    const id = await self();
    if (mine === undefined) { const d = await ask('/board/' + id); mine = d ? row(d) : null; if (mine && !K.hide) hello(); }
    if (K.hide) {
      if (mine) { await ask(':commit', { writes: [proof(id), { delete: `${ROOT}/board/${id}` }] }); mine = null; await ask(':commit', { writes: [{ delete: `${ROOT}/keys/${id}` }] }).catch(() => 0); }
      K.hide = 2; delete K.key; mine = undefined; SS.persist(); tell('Left'); return;
    }
    if (!due()) return;
    const s = Math.max(best(), mine ? mine.s : 0), n = code(nick()), h = SS.heroId(0), up = !mine || s > mine.s;   // a save that started over keeps the row it once had
    const r = await ask(':commit', { writes: [proof(id), { update: { name: `${ROOT}/board/${id}`, fields: { s: int(s), n: int(n), h: { stringValue: h } } }, ...(up ? { updateTransforms: [NOW] } : { updateMask: { fieldPaths: ['n', 'h'] } }) }] });
    const w = ((r && r.writeResults) || [])[1] || {};
    mine = { id, s, n, h, t: up ? ((w.transformResults || [])[0] || {}).timestampValue || (r && r.commitTime) : mine.t }; seen = null; tell('Joined'); hello();
  }
  // told once, as soon as the row is there: under which name, and that it can be changed or taken off the list
  function hello() {
    if (K.told || !SS.flow) return;
    SS.flow.request('worldrank', () => { if (K.told || K.hide) return false; K.told = 1; SS.persist(); SS.flow.card('ic_rank', `<i translate="no">${name(nick())}</i>`, 'Listede bu takma adla görünüyorsun. Adını değiştirebilir ya da listeden çıkabilirsin.', 'AÇ', () => SS.ranking.open(), 'Dünya sıralaması'); }, 4);
  }
  const push = () => busy || (busy = work().catch(e => { rest = performance.now() + (e.status === 403 || e.status === 429 ? 900000 : 60000); tell('Push:' + (e.status || 'offline')); throw e; }).finally(() => { busy = null; }));
  if (on) {
    const look = () => { if (!document.hidden && performance.now() > rest && due()) push().catch(() => 0); };
    setTimeout(look, 9000); setInterval(look, 45000);
  }

  // ---------------- the list: the first ten, one's own place, how many there are
  let seen = null, last = null, loading = null;
  if (on) try { last = JSON.parse(localStorage.getItem(SEEN)); } catch (e) { last = null; }
  const show1 = (r, rank) => ({ rank, name: name(uncode(r.n)), best: r.s, hero: hero(r.h), me: !!mine && r.id === mine.id });
  async function fetchAll() {
    if (due()) await Promise.race([push().catch(() => 0), new Promise(r => setTimeout(r, 5000))]);
    const [top, total] = await Promise.all([list(TOP), count()]), rows = top.map((r, i) => show1(r, i + 1));
    let own = rows.find(r => r.me) || null;
    if (!own && mine && !K.hide) {
      const [over, before] = await Promise.all([count(field('s', 'GREATER_THAN', int(mine.s))), count({ compositeFilter: { op: 'AND', filters: [field('s', 'EQUAL', int(mine.s)), field('t', 'LESS_THAN', { timestampValue: mine.t })] } })]);
      own = show1(mine, Math.min(MANY, over + before + 1));
    }
    seen = last = { rows, own, total: Math.max(total, rows.length), at: Date.now() }; tell('Seen');
    try { localStorage.setItem(SEEN, JSON.stringify(last)); } catch (e) { /* no room: it is only for the next time without a network */ }
    return seen;
  }
  const load = () => (seen && Date.now() - seen.at < 60000 && !due() ? Promise.resolve(seen) : loading || (loading = fetchAll().finally(() => { loading = null; })));

  function rename(n) { if (!good(n)) return; K.nick = n.slice(); SS.persist(); seen = null; rest = 0; tell('Renamed'); }
  function show(yes) { if (yes) delete K.hide; else K.hide = 1; SS.persist(); seen = null; rest = 0; }
  SS.worldRank = { on, load, push, nick, rename, name, means, roll, show, A, B, MANY, get last() { return last; }, get shown() { return !K.hide; }, get pending() { return busy; }, get ready() { return best() >= FROM; } };
})();

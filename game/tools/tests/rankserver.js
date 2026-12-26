// A small Cloud Firestore for the tests of the world ranking (features/worldrank.js): it answers the REST calls the game makes, in
// memory, and turns away what store/firestore.rules turns away. Not a test itself.
//   const world = require('./rankserver')({ rows: [[stage, nameCode, costume], …] });  await world.on(context);
//   world.rows  Map id -> { s, n, h, t } · world.log  what was asked for · world.down = true  no network · world.deny = 429 · world.slow = path => a promise it waits for
const crypto = require('crypto');
module.exports = ({ rows = [], project = 'demo-ninja' } = {}) => {
  const ROOT = `projects/${project}/databases/(default)/documents`, W = { rows: new Map(), keys: new Map(), log: [], down: false, deny: 0, slow: null };
  let clock = Date.UTC(2026, 11, 1); const stamp = () => new Date(clock += 1000).toISOString();
  rows.forEach(([s, n, h], i) => W.rows.set(crypto.createHash('sha256').update('seed' + i).digest('hex').toUpperCase(), { s, n, h, t: stamp() }));
  const val = f => f && (f.integerValue !== undefined ? +f.integerValue : f.stringValue !== undefined ? f.stringValue : f.timestampValue);
  const doc = (id, r) => ({ name: `${ROOT}/board/${id}`, fields: { s: { integerValue: String(r.s) }, n: { integerValue: String(r.n) }, h: { stringValue: r.h }, t: { timestampValue: r.t } } });
  const keep = (w, r) => !w || (w.compositeFilter ? w.compositeFilter.filters.every(f => keep(f, r)) : (({ field, op, value }) => { const a = r[field.fieldPath], b = val(value); return op === 'GREATER_THAN' ? a > b : op === 'LESS_THAN' ? a < b : a === b; })(w.fieldFilter));
  const find = q => { if (!(q.limit <= 1000)) throw 403; return [...W.rows].filter(([, r]) => keep(q.where, r)).sort((a, b) => b[1].s - a[1].s || (a[1].t < b[1].t ? -1 : 1)).slice(0, q.limit); };
  const fine = r => Object.keys(r).every(k => 'snht'.includes(k)) && Number.isInteger(r.s) && r.s >= 4 && r.s <= 999 && Number.isInteger(r.n) && r.n >= 0 && r.n < 1000000 && /^[A-Za-z0-9]{1,16}$/.test(r.h) && !!r.t;
  function commit(writes) {   // all of them or none
    const now = stamp(), R = new Map(W.rows), Q = new Map(W.keys), fresh = new Set(), out = [];
    for (const w of writes) {   // the secrets first: the rows are checked against the state after the whole commit
      const p = ((w.update && w.update.name) || w.delete).slice(ROOT.length + 1).split('/'); if (p[0] !== 'keys') continue;
      if (w.delete) { if (R.has(p[1])) throw 403; Q.delete(p[1]); continue; }
      const k = val(w.update.fields.k); if (typeof k !== 'string' || k.length !== 32 || crypto.createHash('sha256').update(k).digest('hex').toUpperCase() !== p[1] || !(w.updateTransforms || []).some(t => t.fieldPath === 't')) throw 403;
      Q.set(p[1], now); fresh.add(p[1]);
    }
    for (const w of writes) {
      const p = ((w.update && w.update.name) || w.delete).slice(ROOT.length + 1).split('/'), at = (w.updateTransforms || []).some(t => t.fieldPath === 't'); out.push({ updateTime: now, ...(at && { transformResults: [{ timestampValue: now }] }) });
      if (p[0] === 'keys') continue; if (p[0] !== 'board' || !fresh.has(p[1])) throw 403;
      if (w.delete) { R.delete(p[1]); continue; }
      const old = R.get(p[1]), sent = Object.fromEntries(Object.entries(w.update.fields).map(([k, f]) => [k, val(f)])), mask = w.updateMask && w.updateMask.fieldPaths, r = mask ? { ...old } : {}; for (const k of mask || Object.keys(sent)) r[k] = sent[k]; if (at) r.t = now;
      if (!fine(r) || (old ? !(r.s > old.s ? r.t === now : r.s === old.s && r.t === old.t) : r.t !== now)) throw 403;
      R.set(p[1], r);
    }
    W.rows = R; W.keys = Q; return { writeResults: out, commitTime: now };
  }
  async function answer(route) {
    const q = route.request(), path = q.url().split('/documents')[1] || '', cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const body = q.postData() ? JSON.parse(q.postData()) : null; W.log.push([q.method(), path.split('?')[0], body]); if (W.slow) await W.slow(path);
    if (W.down) return route.abort('internetdisconnected');
    const say = (status, o) => route.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(o) });
    try {
      if (W.deny) throw W.deny; if (q.headers().authorization || !q.url().includes(`/v1/${ROOT}`)) throw 401;
      if (path === ':runQuery') { const l = find(body.structuredQuery); return say(200, l.length ? l.map(([id, r]) => ({ document: doc(id, r), readTime: stamp() })) : [{ readTime: stamp() }]); }
      if (path === ':runAggregationQuery') return say(200, [{ result: { aggregateFields: { n: { integerValue: String(find(body.structuredAggregationQuery.structuredQuery).length) } } }, readTime: stamp() }]);
      if (path === ':commit') return say(200, commit(body.writes));
      const m = path.match(/^\/board\/([0-9A-F]{64})$/); if (!m) throw 403; const r = W.rows.get(m[1]); return r ? say(200, doc(m[1], r)) : say(404, { error: { code: 404, status: 'NOT_FOUND' } });
    } catch (e) { return say(typeof e === 'number' ? e : 500, { error: { code: e, message: String(e) } }); }
  }
  W.on = async c => { await c.addInitScript(p => { const v = { project: p, test: true }; Object.defineProperty(window, 'SS_WORLDRANK', { get: () => v, set() {} }); }, project); await c.route(/firestore\.googleapis\.com/, answer); };   // worldrank.config.js stays as it is
  return W;
};

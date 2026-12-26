# A boss in pieces: every piece keeps its own cubes and colours.   py shards.py Daruma 70 t1
import sys
from world import *
from actors import *
n, k, fr = sys.argv[1], int(sys.argv[2]), sys.argv[3]; p = spr(f'b_{n}_{fr}'); m = puff(p, k=1.25, inner=.95); a = [puff(spr(q), k=1.25, inner=.95)['V'][:, 2].min() for q in atlas() if q.startswith(f'b_{n}_') and (q.split('_')[-1].isdigit() or q.endswith(('t0', 't1')))]; V = m['V'] - np.array([spr(f'b_{n}_0').shape[1] // 2, 0, min(a)]); r = np.random.default_rng(5)
S = V[r.choice(len(V), k, replace=False)].astype(float); near_ = np.argmin(((V[:, None, :] - S[None]) ** 2).sum(-1) if len(V) * k < 4e6 else np.stack([((V - s) ** 2).sum(-1) for s in S], 1), 1); out = []
for i in range(k):
    q = near_ == i
    if q.sum() < 6: continue
    c = V[q].mean(0).round().astype(int); save(f'bs_{n}{len(out)}', dict(V=V[q] - c, C=m['C'][q], E=m['E'][q])); out.append((c * .1).tolist())
json.dump(out, open(f'../m/bs_{n}.json', 'w')); print(len(out), 'pieces')

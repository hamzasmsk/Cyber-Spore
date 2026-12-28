# Solids written as formulas on a grid of cubes. A Clay holds what is there (occ), of which stuff (mat) and how bright its tone is.
from vox import *
class Clay:
    def __init__(s, lo, hi):
        s.lo = np.array(lo); s.n = np.array(hi) - s.lo + 1; g = np.mgrid[0:s.n[0], 0:s.n[1], 0:s.n[2]].astype(np.float32); s.X, s.Y, s.Z = [g[i] + s.lo[i] for i in range(3)]; s.occ = np.zeros(s.n, bool); s.mat = np.zeros(s.n, np.int16); s.lv = np.zeros(s.n, np.float32); s.ramps = [None]; s.glow = {}
    def stuff(s, ramp_, glow=0): s.ramps.append(ramp(ramp_) if isinstance(ramp_, str) else ramp_); i = len(s.ramps) - 1; s.glow[i] = glow; return i
    def put(s, m, i, lv=0., over=True):
        q = m if over else m & ~s.occ; s.occ |= m; s.mat[q] = i; s.lv[q] = lv if np.isscalar(lv) else lv[q]; return m
    def paint(s, m, i=None, lv=None):
        q = m & s.occ
        if i is not None: s.mat[q] = i
        if lv is not None: s.lv[q] = lv if np.isscalar(lv) else lv[q]
    def cut(s, m): s.occ &= ~m
    def ball(s, c, r, p=2.): r = np.broadcast_to(np.array(r, float), 3); return np.abs((s.X - c[0]) / r[0]) ** p + np.abs((s.Y - c[1]) / r[1]) ** p + np.abs((s.Z - c[2]) / r[2]) ** p <= 1
    def box(s, a, b): return (s.X >= a[0]) & (s.X <= b[0]) & (s.Y >= a[1]) & (s.Y <= b[1]) & (s.Z >= a[2]) & (s.Z <= b[2])
    def rod(s, a, b, ra, rb=None):   # a tapered rod with round ends; also gives how far along it one is
        rb = ra if rb is None else rb; a, b = np.array(a, float), np.array(b, float); d = b - a; t = np.clip(((s.X - a[0]) * d[0] + (s.Y - a[1]) * d[1] + (s.Z - a[2]) * d[2]) / max(d @ d, 1e-6), 0, 1); s.t = t
        return (s.X - a[0] - d[0] * t) ** 2 + (s.Y - a[1] - d[1] * t) ** 2 + (s.Z - a[2] - d[2] * t) ** 2 <= (ra + (rb - ra) * t) ** 2
    def tube(s, pts, ra, rb, i, lv=0., band=0, tip=None, over=True, sub=10):   # a soft line through points, thinner towards its end
        P = curve(pts, sub * (len(pts) - 1) + 1); n = len(P) - 1
        for k in range(n):   # each piece only touches the cubes around it
            r0, r1 = ra + (rb - ra) * k / n, ra + (rb - ra) * (k + 1) / n; q = max(r0, r1) + 1; lo = np.maximum(np.floor(np.minimum(P[k], P[k + 1]) - q).astype(int) - s.lo, 0); hi = np.minimum(np.ceil(np.maximum(P[k], P[k + 1]) + q).astype(int) - s.lo + 1, s.n)
            if (hi <= lo).any(): continue
            w = tuple(slice(i, j) for i, j in zip(lo, hi)); X, Y, Z = s.X[w], s.Y[w], s.Z[w]; d = P[k + 1] - P[k]; t = np.clip(((X - P[k][0]) * d[0] + (Y - P[k][1]) * d[1] + (Z - P[k][2]) * d[2]) / max(d @ d, 1e-6), 0, 1)
            m = (X - P[k][0] - d[0] * t) ** 2 + (Y - P[k][1] - d[1] * t) ** 2 + (Z - P[k][2] - d[2] * t) ** 2 <= (r0 + (r1 - r0) * t) ** 2; u = (k + t) / n; L = lv + (np.where((u * band) % 1 < .24, -.9, 0) if band else 0) + (u * tip if tip else 0); o = s.occ[w]; g = m if over else m & ~o
            s.occ[w] = o | m; s.mat[w][g] = i; s.lv[w][g] = L[g] if np.ndim(L) else L
    def model(s, light=(-.35, -.55, .75), soft=1., rough=.35, seed=2, grain=5.):
        V = np.argwhere(shell(s.occ)); g = grad(s.occ); N = g[V[:, 0], V[:, 1], V[:, 2]]; N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6); l = np.array(light); l = l / np.linalg.norm(l); m = s.mat[tuple(V.T)]; r = np.random.default_rng(seed)
        k = (r.random(tuple(int(q // grain) + 2 for q in s.n)))[tuple((V // int(grain)).T)]; C = np.zeros((len(V), 3)); E = np.zeros(len(V))
        for i in np.unique(m):
            q = m == i; R = s.ramps[i]; c = (len(R) - 1) / 2; t = c + s.lv[tuple(V[q].T)] + (N[q] @ l) * soft + (k[q] - .5) * 2 * rough; C[q] = R[np.clip(np.round(t), 0, len(R) - 1).astype(int)]; E[q] = s.glow[i]
        return dict(V=V + s.lo, C=C, E=E)
def curve(pts, n):   # Catmull-Rom through the points
    P = np.array(pts, float); 
    if len(P) == 2: return P[0] + (P[1] - P[0]) * np.linspace(0, 1, n)[:, None]
    Q = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]); t = np.linspace(0, len(P) - 1 - 1e-6, n); k = t.astype(int); u = (t - k)[:, None]; a, b, c, d = Q[k], Q[k + 1], Q[k + 2], Q[k + 3]
    return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3)
class Noise3:
    def __init__(s, seed): s.r = np.random.default_rng(seed).random((32, 32, 32)).astype(np.float32)
    def __call__(s, X, Y, Z, f):
        q = [np.asarray(a, np.float32) / f + 100 for a in (X, Y, Z)]; i = [np.floor(a).astype(int) for a in q]; u = [(a - b) for a, b in zip(q, i)]; u = [a * a * (3 - 2 * a) for a in u]; o = 0
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1): o = o + s.r[(i[0] + a) % 32, (i[1] + b) % 32, (i[2] + c) % 32] * (u[0] if a else 1 - u[0]) * (u[1] if b else 1 - u[1]) * (u[2] if c else 1 - u[2])
        return o

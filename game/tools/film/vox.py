# The game's own pixels as blocks: every sprite of the atlas becomes a solid made of cubes, one cube for one pixel.
#   carve(front, back, left)  from the four directions a figure is drawn in
#   puff(sprite)              from one picture: thick in the middle of every part, grooves along the drawn lines
#   solids written as formulas for what has to be round (dragon, trees, roofs, clouds)
# A model is a dict: V (n,3) int cube positions (x right, y away from the viewer, z up), C (n,3) colours 0..1 (as on the screen), E (n,) glow.
import json, math, os, sys
import numpy as np, cv2
from PIL import Image
GAME = os.environ.get('GAME') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); sys.path.insert(0, GAME + '/tools')   # the folder game of the repository
A = None; ATLAS = None
def atlas():
    global A, ATLAS
    if A is None:
        t = open(GAME + '/assets/atlas.js', encoding='utf8').read(); A = json.loads(t[t.index('{'):t.rindex('}') + 1])['frames']; ATLAS = np.array(Image.open(GAME + '/assets/atlas.png').convert('RGBA'))
    return A
def spr(name): x, y, w, h = atlas()[name][:4]; return ATLAS[y:y + h, x:x + w].copy()
def hexc(s): return np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], float) / 255
def ramp(s): return np.stack([hexc(c) for c in s.split()])

def lum(p): return p[..., 0] * .3 + p[..., 1] * .59 + p[..., 2] * .11
def bare(p, dark=52, rounds=1):   # without the black line around it; a line inside takes a deep tone of what it divides
    p = p.copy(); a = p[..., 3] > 127
    for _ in range(rounds):
        pad = np.pad(a, 1); rim = a & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]); a &= ~(rim & (lum(p.astype(float)) < dark))
    p[..., 3] = a * 255; return p
def lines(p, dark=52): return (p[..., 3] > 127) & (lum(p.astype(float)) < dark)

def carve(front, back, left, right=None, e=3.2, ink=True):
    f, b, l = [bare(q) if ink else q for q in (front, back, left)]; r = l[:, ::-1] if right is None else bare(right)
    h, w = f.shape[:2]; d = l.shape[1]; F, L = f[..., 3] > 127, l[..., 3] > 127; V, C = [], []
    occ = np.zeros((w, d, h), bool); col = np.zeros((w, d, h, 3))
    for y in range(h):
        z = h - 1 - y; fx, lz = np.nonzero(F[y])[0], np.nonzero(L[y])[0]
        if not len(fx) or not len(lz): continue
        cx, cz, rx, rz = (fx[0] + fx[-1]) / 2, (lz[0] + lz[-1]) / 2, (fx[-1] - fx[0] + 1) / 2, (lz[-1] - lz[0] + 1) / 2
        for x in fx:
            for k in lz:
                if (abs(x - cx) / rx) ** e + (abs(k - cz) / rz) ** e <= 1.02: occ[x, k, z] = 1
    return paint(occ, f, b, l, r)
def grad(occ, n=2):   # which way the surface looks, from the softened solid
    q = np.pad(occ.astype(np.float32), n + 1)
    for ax in range(3):
        for _ in range(n): q = (np.roll(q, 1, ax) + q * 2 + np.roll(q, -1, ax)) / 4
    g = np.stack(np.gradient(q), -1); s = slice(n + 1, -n - 1); return -g[s, s, s]
def shell(occ): p = np.pad(occ, 1); return occ & ~(p[:-2, 1:-1, 1:-1] & p[2:, 1:-1, 1:-1] & p[1:-1, :-2, 1:-1] & p[1:-1, 2:, 1:-1] & p[1:-1, 1:-1, :-2] & p[1:-1, 1:-1, 2:])
def near(p, y, x):   # the colour there, or of the closest painted pixel
    h, w = p.shape[:2]
    if 0 <= y < h and 0 <= x < w and p[y, x, 3] > 127: return p[y, x, :3] / 255
    ys, xs = np.nonzero(p[..., 3] > 127); i = np.argmin((ys - y) ** 2 * 1.5 + (xs - x) ** 2); return p[ys[i], xs[i], :3] / 255
def paint(occ, f, b, l, r):
    g = grad(occ); s = shell(occ); V = np.argwhere(s); h = f.shape[0]; C = np.zeros((len(V), 3))
    for i, (x, k, z) in enumerate(V):
        y = h - 1 - z; n = g[x, k, z]; a = np.abs(n) * (1, 1.15, .55); j = int(np.argmax(a))
        if j == 0: C[i] = near(l if n[0] < 0 else r, y, k if n[0] < 0 else l.shape[1] - 1 - k)
        else: C[i] = near(f, y, x) if n[1] <= 0 else near(b, y, b.shape[1] - 1 - x)
    return dict(V=V, C=C, E=np.zeros(len(V)))

def puff(p, k=1., inner=.8, cap=99, back=.7, dark=52, groove=1, flat=0, ink=True):
    q = bare(p, dark) if ink else p.copy(); a = q[..., 3] > 127; ln = lines(q, dark); h, w = a.shape
    D = cv2.distanceTransform(np.pad(a, 2).astype(np.uint8), cv2.DIST_L2, 5)[2:-2, 2:-2]; I = cv2.distanceTransform(np.pad(a & ~ln, 2).astype(np.uint8), cv2.DIST_L2, 5)[2:-2, 2:-2]
    t = np.sqrt(np.maximum(D - .4, 0)) * 2.1 * k + np.sqrt(np.minimum(I, 14)) * 1.5 * inner * k + flat; t = cv2.GaussianBlur(t.astype(np.float32), (0, 0), .8)
    t = np.where(ln, np.maximum(t - groove, .6), t); t = np.clip(np.round(t), 1, cap).astype(int); t[~a] = 0
    col = q[..., :3] / 255.; ys, xs = np.nonzero(ln)   # a drawn line: a deep tone of its neighbours
    if len(ys):
        c = col.copy(); m = (a & ~ln).astype(np.float32); bl = cv2.blur((c * m[..., None]).astype(np.float32), (3, 3)) / np.maximum(cv2.blur(m, (3, 3)), 1e-3)[..., None]; ok = cv2.blur(m, (3, 3)) > .05
        c[ln & ok] = bl[ln & ok] * .34 + hexc('140f1e') * .2; col = c
    V, C = [], []; B = np.maximum(1, np.round(t * back)).astype(int) * a; P = np.pad(t, 1); Q = np.pad(B, 1)
    for y in range(h):
        for x in range(w):
            if not a[y, x]: continue
            f, b = t[y, x], B[y, x]; nf = min(P[y, x + 1], P[y + 2, x + 1], P[y + 1, x], P[y + 1, x + 2]); nb = min(Q[y, x + 1], Q[y + 2, x + 1], Q[y + 1, x], Q[y + 1, x + 2])
            for d in range(max(0, min(nf, f - 1)), f): V.append((x, -d, h - 1 - y)); C.append(col[y, x])
            for d in range(max(0, min(nb, b - 1)), b): V.append((x, d + 1, h - 1 - y)); C.append(col[y, x] * .8)
    return dict(V=np.array(V), C=np.array(C), E=np.zeros(len(V)))

def solid(occ, color):   # occ (x,y,z) bool, color(V, N) -> (n,3) or an array (x,y,z,3)
    V = np.argwhere(shell(occ)); g = grad(occ); N = g[V[:, 0], V[:, 1], V[:, 2]]; N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6)
    C = color(V, N) if callable(color) else color[V[:, 0], V[:, 1], V[:, 2]]; return dict(V=V, C=np.asarray(C, float), E=np.zeros(len(V)))
def join(*ms):
    out = dict(V=np.concatenate([m['V'] for m in ms]), C=np.concatenate([m['C'] for m in ms]), E=np.concatenate([m['E'] for m in ms])); _, i = np.unique(out['V'][::-1], axis=0, return_index=True); i = len(out['V']) - 1 - i; return {k: v[i] for k, v in out.items()}
def move(m, x=0, y=0, z=0): return dict(m, V=m['V'] + np.array([x, y, z]))
def middle(m, foot=True):   # stands on z = 0, its middle over x = y = 0
    V = m['V']; lo, hi = V.min(0), V.max(0); return dict(m, V=V - np.array([round((lo[0] + hi[0]) / 2), round((lo[1] + hi[1]) / 2), lo[2] if foot else round((lo[2] + hi[2]) / 2)]))
def glow(m, test, k): E = m['E'].copy(); E[test(m['C'], m['V'])] = k; return dict(m, E=E)

FACES = [((-1, 0, 0), [(0, 1, 0), (0, 0, 0), (0, 0, 1), (0, 1, 1)]), ((1, 0, 0), [(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)]), ((0, -1, 0), [(0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)]),
         ((0, 1, 0), [(1, 1, 0), (0, 1, 0), (0, 1, 1), (1, 1, 1)]), ((0, 0, -1), [(0, 1, 0), (1, 1, 0), (1, 0, 0), (0, 0, 0)]), ((0, 0, 1), [(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)])]
def save(name, m, jitter=.035, seed=1, out='../m/'):
    V = np.asarray(m['V'], np.int64); C = np.clip(np.asarray(m['C'], float), 0, 1); E = np.asarray(m['E'], float); lo = V.min(0) - 1; S = V.max(0) - lo + 2; key = lambda q: ((q[:, 0] - lo[0]) * S[1] + (q[:, 1] - lo[1])) * S[2] + (q[:, 2] - lo[2]); K = np.sort(key(V))
    rng = np.random.default_rng(seed); C = np.clip(C * (1 + (rng.random((len(V), 1)) - .5) * 2 * jitter), 0, 1); C = np.where(C <= .04045, C / 12.92, ((C + .055) / 1.055) ** 2.4)   # the renderer counts in light, not in screen values
    P, F, G = [], [], []
    for n, q in FACES:
        k = key(V + np.array(n)); i = np.searchsorted(K, k); hid = (i < len(K)) & (K[np.minimum(i, len(K) - 1)] == k); o = np.nonzero(~hid)[0]; P.append((V[o][:, None, :] + np.array(q)[None]).reshape(-1, 3)); F.append(C[o]); G.append(E[o])
    P = np.concatenate(P).astype(np.float32) - np.array([.5, .5, 0], np.float32); np.savez(os.path.join(os.path.dirname(os.path.abspath(__file__)), out, name + '.npz'), P=P * .1, C=np.concatenate(F).astype(np.float32), E=np.concatenate(G).astype(np.float32)); print(name, len(V), 'cubes', len(P) // 4, 'faces', V.max(0) - V.min(0) + 1)

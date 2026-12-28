# Trees, houses, stones, clouds, the lantern and the ten lands as floating islands
import sys
from sculpt import *
N3 = Noise3(7); PI = math.pi; S_, C_ = math.sin, math.cos
BARK = '2c1a22 4a2c2c 6b4034 8c5a42 a87652'; ROCK = '3a3f58 565d78 737b94 949cb0 b8bfcc'; LEAF = '14403a 1f5c42 2f7d48 4a9e50 74bf5c a4d872'
def canopy(K, balls, i, amp=3., f=6., over=True, lvk=0.):   # one fluffy crown out of many balls
    X, Y, Z = K.X, K.Y, K.Z; d = np.full(K.n, 99., np.float32)
    for x, y, z, r in balls: d = np.minimum(d, np.sqrt((X - x) ** 2 + (Y - y) ** 2 + ((Z - z) * 1.18) ** 2) - r)
    n = N3(X, Y, Z, f) - .5; K.put(d + n * 2 * amp < 0, i, (N3(X, Y, Z, 4.) - .5) * 2.2 + lvk, over)
def cherry(seed=1, col='a8446c cc5f8c e684a8 f4a8c2 fbcad8 fff0f4', h=44, spread=1.):
    r = np.random.default_rng(seed); K = Clay((-50, -46, 0), (50, 46, 100)); w, p = K.stuff(BARK), K.stuff(col); bend = (r.random() - .5) * 16; top = np.array([bend, 0, h]); K.tube([(0, 0, -4), (bend * .2, 1, h * .4), top], 6.5, 4, w, sub=8)
    for a in np.arange(5) * PI * .4 + r.random(): K.tube([(0, 0, 6), (C_(a) * 6, S_(a) * 6, 2), (C_(a) * 12, S_(a) * 12, -1)], 3.4, 1.6, w, sub=4)
    B = []
    for k in range(7):
        a = k * PI * 2 / 6 + r.random() * .5; L = (15 + r.random() * 11) * spread * (k < 6); e = top + np.array([C_(a) * L, S_(a) * L * .85, 6 + r.random() * 14 + (k == 6) * 14]); K.tube([top - (0, 0, 8), (top + e) / 2 + (0, 0, -2), e], 3.2, 1.6, w, sub=5); B += [(*e, 11 + r.random() * 5), (*(e + r.normal(0, 7, 3) * (1, 1, .5)), 8 + r.random() * 5)]
    canopy(K, B, p, 3.2, 6); K.cut(K.Z < 0); return K
def pine(seed=1, snow=True, h=78):
    r = np.random.default_rng(seed); K = Clay((-26, -26, 0), (26, 26, h + 8)); w, g, s = K.stuff(BARK), K.stuff('0f3138 17454a 21605c 2f7d6e 4c9c84'), K.stuff('a9c0e0 cfe0f2 eef6fd ffffff'); K.put(K.rod((0, 0, 0), (0, 0, h * .4), 4, 3), w); X, Y, Z = K.X, K.Y, K.Z; a = np.arctan2(Y, X); R = np.hypot(X, Y); n = 6
    for k in range(n):
        z0 = 12 + k * (h - 14) / n; H = (h - 14) / n * 1.65; W = 23 * (1 - k / (n + .6)); rr = W * (1 - (Z - z0) / H) * (1 + .12 * np.sin(a * 9 + k * 2)); m = (Z >= z0 - 2 * (R / W) ** 2) & (Z < z0 + H) & (R <= rr); K.put(m, g, (N3(X, Y, Z, 5) - .5) * 1.6 + (R > rr - 2.5) * .5)
        if snow: K.paint(m & (R > rr - 3.4 - 3 * N3(X, Y, Z, 6)) & (Z > z0 + 1), s, (N3(X, Y, Z, 5) - .5))
    return K
def palm(seed=1):
    r = np.random.default_rng(seed); K = Clay((-40, -40, 0), (46, 40, 84)); w, g = K.stuff('5a3426 7c4c32 a06c42 c08a58'), K.stuff('12503c 1c7044 2f9450 58b858 94d868'); c = K.stuff('5a3426 8a5636'); lean = 12 + r.random() * 8; T = np.array([lean, 0, 58]); K.tube([(0, 0, -2), (lean * .25, 0, 30), T], 4, 2.8, w, sub=10, band=14)
    for k in range(9): a = k * PI * 2 / 9 + r.random() * .3; L = 25 + r.random() * 6; u = np.array([C_(a), S_(a), 0]); K.tube([T, T + u * L * .45 + (0, 0, 9), T + u * L * .85 + (0, 0, 1), T + u * L + (0, 0, -13)], 3.6, 1.2, g, .2 + (k % 2) * .6, sub=7)
    for x, y in ((2, 3), (-3, 0), (2, -3)): K.put(K.ball(T + (x, y, -4), 3), c)
    return K
def oak(seed=1, col='0d2f33 124540 1b5d4a 2a7a55 47966a', trunk='1c2030 2b3140 3f4654 58606c', h=96):   # the dark forest
    r = np.random.default_rng(seed); K = Clay((-48, -44, 0), (48, 44, h + 34)); w, g = K.stuff(trunk), K.stuff(col); K.tube([(0, 0, -4), (3, 0, h * .4), (-2, 2, h * .8)], 11, 7, w, sub=8)
    for a in np.arange(7) * PI * 2 / 7 + r.random(): K.tube([(C_(a) * 7, S_(a) * 7, 12), (C_(a) * 13, S_(a) * 13, 3), (C_(a) * 24, S_(a) * 24, -1)], 4.6, 1.6, w, sub=5)
    B = [(r.normal(0, 17), r.normal(0, 14), h + r.normal(4, 6), 12 + r.random() * 7) for _ in range(12)]; canopy(K, B, g, 4, 7); K.cut(K.Z < 0); return K
def mangrove(seed=1, col='2a1248 47206e 6a3a9c 9058c4 bd88e4'):
    r = np.random.default_rng(seed); K = Clay((-46, -40, 0), (46, 40, 96)); w, g, v = K.stuff('241c30 3a2e44 574458 7a6070'), K.stuff(col), K.stuff('1c5a3a 2f8a48 6cc860', .25)
    for a in np.arange(8) * PI / 4 + r.random() * .3: K.tube([(C_(a) * 2, S_(a) * 2, 32), (C_(a) * 9, S_(a) * 9, 20), (C_(a) * 17, S_(a) * 17, -2)], 2.6, 1.7, w, sub=6)
    K.tube([(0, 0, 28), (3, 0, 46), (-2, 0, 62)], 5.5, 4, w, sub=6); B = [(r.normal(0, 17), r.normal(0, 13), 70 + r.normal(0, 5), 10 + r.random() * 6) for _ in range(11)]; canopy(K, B, g, 3.5, 6)
    for x, y, z, q in B: K.tube([(x, y, z - 6), (x, y, z - 18 - r.random() * 14)], 1.1, .8, v, sub=3)
    K.cut(K.Z < 0); return K
def bamboo(seed=1, h=140):
    r = np.random.default_rng(seed); K = Clay((-20, -20, 0), (20, 20, h + 6)); g, l = K.stuff('1d5a34 2f7d3c 4fa045 7cc450 b0e070'), K.stuff('1a5038 2a7440 46984a 78c058 b4e27c'); lean = (r.random() - .5) * 10; X, Y, Z = K.X, K.Y, K.Z; cx = lean * (Z / h) ** 2; q = np.hypot(X - cx, Y); node = (Z % 15) < 1.5; K.put((q <= 2.7 + node * .8) & (Z < h), g, np.where(node, 1.4, np.where(Z % 15 > 12.5, -1., 0)))
    for k in range(13):
        z = h * (.56 + .44 * k / 13); a = k * 2.4 + r.random() * .8; u = np.array([C_(a), S_(a), .25]); p = np.array([lean * (z / h) ** 2, 0, z]); K.tube([p, p + u * 6], 1, .8, g, sub=2)
        for j in range(3): b = a + (j - 1) * .7; v = np.array([C_(b), S_(b), -.35 + r.random() * .3]); K.tube([p + u * 5, p + u * 5 + v * 5, p + u * 5 + v * (9 + r.random() * 3)], 1.6, .5, l, .3 * j, sub=3)
    return K
def bush(seed=1, col=LEAF, r0=8): r = np.random.default_rng(seed); K = Clay((-20, -18, 0), (20, 18, 22)); g = K.stuff(col); canopy(K, [(r.normal(0, 6), r.normal(0, 4), 4 + r.random() * 4, r0 * (.6 + r.random() * .5)) for _ in range(5)], g, 2, 4); return K
def torii(col='7a1424 a82030 d23a3c ee6048', cap='1c1a2a 34304a', w=36, h=52):
    K = Clay((-w - 14, -6, 0), (w + 14, 6, h + 14)); a, b, st = K.stuff(col), K.stuff(cap), K.stuff(ROCK); X, Y, Z = K.X, K.Y, K.Z
    for s in (-1, 1): K.put(K.rod((s * w * .74, 0, 2), (s * w * .66, 0, h + 2), 4, 3.4), a); K.put(K.rod((s * w * .74, 0, 0), (s * w * .74, 0, 5), 5.4, 5), st)
    K.put(K.box((-w * .86, -2, h * .70), (w * .86, 2, h * .70 + 5)), a, .3); K.put(K.box((-2, -2, h * .72), (2, 2, h)), a); z = h + 3 + (np.abs(X) / w) ** 2.6 * 5; K.put((np.abs(X) <= w + 4) & (np.abs(Y) <= 3) & (Z >= z) & (Z < z + 4), a, .3); K.put((np.abs(X) <= w + 7) & (np.abs(Y) <= 4.4) & (Z >= z + 4) & (Z < z + 7), b); return K
def toro(lit=2.2):
    K = Clay((-9, -9, 0), (9, 9, 34)); s, f = K.stuff(ROCK), K.stuff('ff9c3c ffc868 fff0b8', lit); R = lambda c: np.maximum(np.abs(K.X), np.abs(K.Y)) <= c; Z = K.Z; K.put(R(7) & (Z < 3), s); K.put((np.hypot(K.X, K.Y) < 3) & (Z < 16), s, -.3); K.put(R(6) & (Z >= 15) & (Z < 18), s, .3); K.put(R(4) & (Z >= 18) & (Z < 25), f); K.put(R(5) & ~R(3) & (Z >= 18) & (Z < 25) & (np.abs(K.X) > 3) & (np.abs(K.Y) > 3), s); K.put((np.maximum(np.abs(K.X), np.abs(K.Y)) <= 9 - (Z - 25) * 1.4) & (Z >= 25), s, .5); return K
def roof(K, cx, cy, z0, wx, wy, H, i, rise=5, curve_=1.5, hip=True, thick=2.4):   # a tiled roof with lifted corners
    X, Y, Z = np.abs(K.X - cx), np.abs(K.Y - cy), K.Z; u = np.clip(np.maximum(X / wx, Y / wy) if hip else Y / wy, 0, 1); v = np.minimum(X / wx, Y / wy) if hip else X / wx; h = z0 + H * (1 - u) ** curve_ + rise * (u * v) ** 3; m = (X <= wx) & (Y <= wy) & (Z <= h + thick) & (Z >= h - (thick if not hip else 1))
    side = (X / wx > Y / wy) if hip else np.zeros(K.n, bool); t = np.where(side, K.Y - cy, K.X - cx); K.put(m, i, np.where(np.abs(t) % 5 < 1.5, -.9, .25) + (u > .93) * .8)
def pagoda(tiers=5, col='5a1420 8c1f2c bc3438 e05a48 f48a68'):
    K = Clay((-34, -34, 0), (34, 34, 34 + tiers * 24)); r, w, wd, li, go, st = K.stuff(col), K.stuff('b8a488 dccaa8 f6e8cc'), K.stuff('4a1c20 7a2c2c a0443a'), K.stuff('ffb04c ffd880', 1.7), K.stuff('b8781c f0b840 ffe28a'), K.stuff(ROCK); X, Y, Z = K.X, K.Y, K.Z; A = np.maximum(np.abs(X), np.abs(Y)); K.put((A <= 26) & (Z < 6), st)
    for k in range(tiers):
        z, W = 6 + k * 21, 18 - k * 2.2; K.put((A <= W) & (Z >= z) & (Z < z + 13), w); K.paint((A <= W) & (Z >= z) & (Z < z + 13) & (((np.minimum(np.abs(X), np.abs(Y)) % 9) < 1.6) | (Z < z + 2) | (Z > z + 10.5)), wd); q = (A <= W) & (Z >= z + 3) & (Z < z + 10) & (np.minimum(np.abs(X), np.abs(Y)) < 5.4) & ((np.minimum(np.abs(X), np.abs(Y)) % 3) > .8); K.paint(q, li); roof(K, 0, 0, z + 12, W + 13, W + 13, 9, r, 6)
    top = 6 + tiers * 21; K.put(K.rod((0, 0, top), (0, 0, top + 20), 1.4, .8), go); [K.put(K.ball((0, 0, top + 4 + j * 4), (3.4 - j * .5, 3.4 - j * .5, 1.2)), go) for j in range(4)]; return K
def house(col='101c3c 1c3060 2c4a88 4a70b0 7ca0d4', wall='3a2c3c 544050 705868', seed=1, floors=2, door='2a6ab0 5a9ae0'):
    r = np.random.default_rng(seed); K = Clay((-48, -34, 0), (48, 34, 40 + floors * 28)); ro, w, wd, li, dk, dr, la = K.stuff(col), K.stuff(wall), K.stuff('241820 3a2630 523642'), K.stuff('ffa03c ffc45c ffe49a', 1.9), K.stuff('241c30 3a3048'), K.stuff(door), K.stuff('d8401c ff7a30 ffc060', 2.4); X, Y, Z = K.X, K.Y, K.Z; z = 0
    for f in range(floors):
        WX, WY = (34, 21) if f == 0 else (28, 16); H = 22 if f == 0 else 17; b = (np.abs(X) <= WX) & (np.abs(Y) <= WY) & (Z >= z) & (Z < z + H); K.put(b, w); K.paint(b & (((np.abs(X) % 11.3) < 1.8) | (Z < z + 2) | (Z > z + H - 3)), wd)
        for k in range(-2, 3):
            cx = k * 11.3; lit = r.random() < .72 or (f == 0 and k == 0); q = b & (np.abs(X - cx) < 4.6) & (Z >= z + (0 if f == 0 and k == 0 else 6)) & (Z < z + H - 5) & (np.abs(np.abs(Y) - WY) < 1.5); K.paint(q, li if lit else dk); K.paint(q & ((np.abs(X - cx) % 3.2 < .8) | ((Z - z) % 5 < 1)), wd)
        if f == 0: q = b & (np.abs(X) < 5) & (Z >= 10) & (Z < 18) & (Y < 0); K.cut(q & False); K.put((np.abs(X) < 5.4) & (np.abs(Y + WY + 1) < 1) & (Z >= 9) & (Z < 17), dr, np.where(np.abs(X) < .8, -1, .4))
        roof(K, 0, 0, z + H - 2, WX + 11, WY + 10, 13 if f == floors - 1 else 7, ro, 5, 1.25)
        if f == 0: [K.put(K.ball((s * (WX + 4), -WY - 6, 15), (3.4, 3.4, 4.4)), la) for s in (-1, 1)]
        z += H + 4
    return K
def hut():
    K = Clay((-34, -28, 0), (34, 28, 66)); t, w, li = K.stuff('4a3820 6e5430 947444 b89458'), K.stuff('3a2a28 54403a 70584a'), K.stuff('58c83c a0f060', 1.6); X, Y, Z = K.X, K.Y, K.Z
    for sx in (-1, 1):
        for sy in (-1, 1): K.put(K.rod((sx * 16, sy * 11, 0), (sx * 16, sy * 11, 22), 1.8), w)
    K.put((np.abs(X) < 21) & (np.abs(Y) < 16) & (Z >= 20) & (Z < 23), w, .5); b = (np.abs(X) < 17) & (np.abs(Y) < 12) & (Z >= 23) & (Z < 40); K.put(b, w, np.where(np.abs(X) % 4 < 1, -.8, 0)); K.paint(b & (np.abs(X - 7) < 4) & (Z > 28) & (Z < 36), li); K.paint(b & (np.abs(X + 6) < 4) & (Z < 35), w, -1.6); u = np.sqrt((X / 27) ** 2 + (Y / 21) ** 2); h = 38 + 24 * (1 - u); K.put((u <= 1) & (Z <= h) & (Z > h - 7), t, (N3(X * 2, Y * 2, Z * .4, 3) - .5) * 2.4); return K
def crystals(col='2a6ab8 4a9ce0 84ccf4 c8f0ff ffffff', lit=.55, seed=1, n=7, H=46):
    r = np.random.default_rng(seed); K = Clay((-24, -20, 0), (24, 20, H + 6)); i = K.stuff(col, lit); X, Y, Z = K.X, K.Y, K.Z
    for k in range(n):
        a = r.random() * 6.28; q = r.random() * 10 * (k > 0); L = H * (1 if k == 0 else .35 + r.random() * .4); t = np.array([C_(a) * (.1 + q * .03), S_(a) * (.1 + q * .03) * .7, 1.]); b = np.array([C_(a) * q, S_(a) * q * .7, 0]); w = 4.8 if k == 0 else 2.6 + r.random() * 1.8; dx, dy = X - b[0] - t[0] * Z, Y - b[1] - t[1] * Z; hx_ = np.maximum(np.maximum(np.abs(dx), np.abs(dx * .5 + dy * .866)), np.abs(dx * .5 - dy * .866)); K.put((hx_ <= np.minimum(w, (L - Z) * .55)) & (Z < L), i, np.where(dx < -w * .2, 1, np.where(dx > w * .4, -1, 0)))
    return K
def shroom(col='1c6a7c 2f9ca4 5cd4cc b8fff0', seed=1, lit=1.1):
    r = np.random.default_rng(seed); K = Clay((-22, -18, 0), (22, 18, 40)); c, s = K.stuff(col, lit), K.stuff('6a7c94 9cb0c0 d0e0e4', .15)
    for x, y, h, q in ((0, 0, 28, 13), (-12, -4, 15, 7), (11, 4, 18, 8), (5, -8, 9, 5)): K.tube([(x, y, -1), (x + 1, y, h * .6), (x, y, h)], q * .2 + 1, q * .14 + .8, s, sub=4); m = K.ball((x, y, h), (q, q, q * .72)) & (K.Z >= h - 1.5); K.put(m, c); K.paint(m & (N3(K.X + x * 9, K.Y, K.Z, 4) > .68), c, 1.6)
    return K
def basalt(seed=1):
    r = np.random.default_rng(seed); K = Clay((-30, -24, 0), (30, 24, 100)); s, l = K.stuff('17131f 2a2433 3f3748 5a5062'), K.stuff('e8481c ff8a2c ffc458', 2.4); X, Y, Z = K.X, K.Y, K.Z
    for k in range(17):
        x, y = r.normal(0, 11), r.normal(0, 8); h = max(12, 88 * math.exp(-(x * x + y * y * 1.6) / 260) * (.7 + r.random() * .5)); dx, dy = X - x, Y - y; q = np.maximum(np.maximum(np.abs(dx), np.abs(dx * .5 + dy * .866)), np.abs(dx * .5 - dy * .866)); m = (q <= 5) & (Z < h); K.put(m, s, np.where(Z > h - 1.6, 1.4, np.where(Z % 13 < 1.3, -1, 0)) + (r.random() - .5))
    K.paint((Z < 26 - np.hypot(X, Y) * .3) & (N3(X, Y, Z * .5, 5) > .66), l); return K
def mesa(seed=1, W=26, H=58):
    r = np.random.default_rng(seed); K = Clay((-W - 8, -W - 4, 0), (W + 8, W + 4, H + 4)); s, t = K.stuff('5c1f28 82302c a84834 c86a42 e29258'), K.stuff('c07840 dc9a58 f0bc7c'); X, Y, Z = K.X, K.Y, K.Z; a = np.arctan2(Y, X); q = np.hypot(X, Y * 1.15) / (W * (1 + .14 * np.sin(a * 5 + seed) + .10 * (N3(X, Y, Z * .1, 7) - .5) * 2)); m = (q <= 1 + .16 * (1 - Z / H)) & (Z < H); K.put(m, s, np.where((Z + N3(X, Y, Z, 9) * 6) % 12 < 3, -1.1, np.where((Z + N3(X, Y, Z, 9) * 6) % 12 > 9, .8, 0))); K.paint(m & (Z > H - 4), t, (N3(X, Y, Z, 6) - .5) * 2); return K
def dead(seed=1, col='1a1420 2c2230 443648 604e62'):
    r = np.random.default_rng(seed); K = Clay((-40, -30, 0), (40, 30, 84)); w = K.stuff(col)
    def grow(p, d, L, q, n):
        e = p + d * L; K.tube([p, (p + e) / 2 + r.normal(0, 1.5, 3), e], q, q * .7, w, sub=4)
        if n: [grow(e, (lambda v: v / np.linalg.norm(v))(d + r.normal(0, .55, 3) * (1.2, .8, .5)), L * .74, q * .66, n - 1) for _ in range(2 + (r.random() < .3))]
    grow(np.array([0, 0, -2.]), np.array([.08, 0, 1.]), 26, 5.6, 4); K.cut(K.Z < 0); return K
def boulder(seed=1, col=ROCK, moss=True, q=9): K = Clay((-20, -18, 0), (20, 18, 24)); s, g = K.stuff(col), K.stuff(LEAF); X, Y, Z = K.X, K.Y, K.Z; m = np.sqrt((X / (q * 1.3)) ** 2 + (Y / q) ** 2 + (Z / (q * .95)) ** 2) + (N3(X + seed * 31, Y, Z, 6) - .5) * .5 < 1; K.put(m, s, (N3(X, Y, Z, 5) - .5) * 1.5); (K.paint(m & (Z > q * .5) & (N3(X + seed * 9, Y, Z, 5) > .45), g, .5) if moss else None); return K
def cloud(seed=1, n=9, w=44, h=16, col='a9a4d8 c6c2ea dedcf6 f2f0fc ffffff'):
    r = np.random.default_rng(seed); K = Clay((-w - 18, -30, -8), (w + 18, 30, h * 2 + 22)); c = K.stuff(col); canopy(K, [(((k + .5) / n * 2 - 1) * w * .9, r.normal(0, 7), h * .3 + h * (1 - abs((k + .5) / n * 2 - 1) ** 1.6) * (.3 + r.random() * .6), h * (.62 + r.random() * .42)) for k in range(n)], c, 2.6, 7); K.cut(K.Z < -4); return K
def sea(seed=1, n=150, col='8a86c4 a9a4d8 c6c2ea dedcf6 f2f0fc ffffff'):   # a piece of the sea of clouds that meets itself on every side
    r = np.random.default_rng(seed); Z = np.full((n, n), -3.); y, x = np.mgrid[0:n, 0:n]
    for k in range(190): cx, cy = r.random(2) * n; q = 7 + r.random() ** 2 * 20; dx, dy = np.abs(x - cx), np.abs(y - cy); dx, dy = np.minimum(dx, n - dx), np.minimum(dy, n - dy); D = q * q - dx ** 2 - dy ** 2; Z = np.maximum(Z, np.where(D > 0, np.sqrt(np.maximum(D, 0)) * .85 - q * .32 + r.random() * 4, -99))
    Z = np.round(Z).astype(int); R = ramp(col); gx, gy = np.gradient(cv2.GaussianBlur(np.pad(Z, 8, mode='wrap').astype(np.float32), (0, 0), 1.6)); gx, gy = gx[8:-8, 8:-8], gy[8:-8, 8:-8]; l = np.clip((3.1 + gy * 1.6 + gx * .8 + (Z - 4) * .06 + (r.random((n, n)) - .5) * .5), 0, 5).round().astype(int); V, C = [], []; P = np.pad(Z, 1, mode='wrap')
    for i in range(n):
        for j in range(n):
            for z in range(min(Z[i, j], min(P[i, j + 1], P[i + 2, j + 1], P[i + 1, j], P[i + 1, j + 2])) , Z[i, j] + 1): V.append((j - n // 2, i - n // 2, z)); C.append(R[l[i, j]])
    return dict(V=np.array(V), C=np.array(C), E=np.zeros(len(V)))
def lantern():   # the Şafak Feneri: paper on hoops, caps of gold, a red cord
    K = Clay((-20, -20, -10), (20, 20, 52)); p, g, r, k = K.stuff('c8641c e8842c f8a840 ffcc68 ffe8a4', 2.6), K.stuff('6a4414 a87428 e0a840 ffd878'), K.stuff('7a1424 b82434 e04848'), K.stuff('2a1c24 443038'); X, Y, Z = K.X, K.Y, K.Z; q = np.hypot(X, Y); z = (Z - 21) / 19; W = 17 * np.sqrt(np.clip(1 - (np.abs(z) * .80) ** 2.6, 0, 1)); hoop = (Z % 4) < 1; K.put((q <= W + hoop * .7) & (np.abs(z) <= 1), p, np.where(hoop, -1.5, .3) + (1 - np.abs(z)) * .9)
    K.put((q <= 11.5) & (Z >= 38) & (Z < 43), g, .4); K.put((q <= 11.5) & (Z >= -1) & (Z < 3), g, .2); K.put((q <= 9) & (Z >= 43) & (Z < 45), g, -.6); K.tube([(-6, 0, 44), (-6, 0, 49), (0, 0, 51), (6, 0, 49), (6, 0, 44)], 1.1, 1.1, k, sub=4); K.put(K.rod((0, 0, -1), (0, 0, -8), 1.6, 2.6), r); return K
def pole(h=118):
    K = Clay((-8, -8, 0), (52, 8, h + 14)); w, g = K.stuff('4a2c22 6b4430 8c6042 ac7f58'), K.stuff('8a5c18 c89030 f4c050 ffe69a'); K.put(K.rod((0, 0, 0), (0, 0, h), 2.9), w); K.put(K.rod((-4, 0, h - 8), (42, 0, h - 4), 2.2, 1.9), w, .4); [K.put(K.ball((x, 0, z), q), g) for x, z, q in ((0, h + 2, 4.4), (43, h - 4, 3), (0, h - 8, 4))]; K.put(K.rod((0, 0, 0), (0, 0, 7), 5, 4), g, -.4); return K
def shard():   # a tenth of the light
    K = Clay((-6, -6, -6), (6, 6, 6)); p = K.stuff('ffd060 fff0b0 ffffff', 14); X, Y, Z = np.abs(K.X), np.abs(K.Y), np.abs(K.Z); K.put(X * 1.25 + Y * 1.25 + Z * .85 <= 4.6, p); return K

LANDS = ['forest', 'blossom', 'grass', 'coast', 'sand', 'town', 'snow', 'swamp', 'ash', 'sky']
def island(land, n=150, seed=0, y0=120, deep=62):   # the land's own ground on a floating rock
    g = np.array(Image.open(GAME + f'/assets/world/{land}_ground.png').convert('RGB')).astype(float) / 255; g = g[y0:y0 + n, 128 - n // 2:128 - n // 2 + n]; r = np.random.default_rng(seed + 11); y, x = np.mgrid[0:n, 0:n]; X, Y = x - n / 2 + .5, y - n / 2 + .5; a = np.arctan2(Y, X); q = np.hypot(X, Y)
    E = n * .47 * (1 + .07 * np.sin(a * 3 + seed) + .05 * np.sin(a * 7 + seed * 2) + .035 * np.sin(a * 13)); on = q < E; z = ground_height(land, g, r); under = np.clip((1 - (q / E) ** 1.5), 0, 1) ** .8 * deep * (.65 + .7 * N3(x, y, np.zeros_like(x), 9)) + 4; sr = ramp({'sand': '4a1a24 6e2a2a 943c30 b85a3c', 'ash': '120f1a 1f1a28 302838 453a4c', 'snow': '3c5a88 5a80b0 84aad2 b4d2ec', 'coast': '3a3f50 5c6270 868c94 b4b6b0', 'sky': '6e7898 929cb8 b8c0d4 dce2ec', 'swamp': '1c1a2c 2c2a40 423e54 5a566a', 'town': '1c2038 2c3252 42496c 5c6488'}.get(land, '2f3040 4a4c5c 68686e 8a8880')); lava = ramp('c8381c ff7a24 ffc04c')
    V, C, G = [], [], []; Z = np.where(on, z, -999); B = np.where(on, -under, 999).round().astype(int); P = np.pad(Z, 1, constant_values=-999); Q = np.pad(B, 1, constant_values=999); glow_ = ground_glow(land, g)
    for i in range(n):
        for j in range(n):
            if not on[i, j]: continue
            nb = [(i, j + 1), (i + 2, j + 1), (i + 1, j), (i + 1, j + 2)]; lo = min(P[t] for t in nb); hi = max(Q[t] for t in nb); t0, b0 = int(Z[i, j]), int(B[i, j]); zz = set(range(max(b0, min(lo, t0 - 1) if lo > -900 else b0), t0 + 1)) | set(range(b0, min(hi, b0 + 200) + 1 if hi < 900 else t0 + 1)) if lo > -900 and hi < 900 else set(range(b0, t0 + 1))
            for k in zz:
                if k > t0: continue
                V.append((j - n // 2, n // 2 - i, k)); top = k > t0 - 2 - (land in ('forest', 'blossom', 'grass')) ; c = g[i, j] * (1 if k == t0 else .82) if top else sr[int(np.clip(1.6 + ((k + int(6 * N3(np.array(j), np.array(i), np.array(0), 11))) % 9 < 3) * -1 + (r.random() - .5) * 1.1, 0, 3))]; e = glow_[i, j] if k == t0 else 0
                if land == 'ash' and not top and r.random() < .035 and k > -30: c, e = lava[r.integers(0, 3)], 2.
                C.append(c); G.append(e)
    return dict(V=np.array(V), C=np.array(C), E=np.array(G, float))
def ground_height(land, g, r, amp=1.):
    n0, n1 = g.shape[:2]; L = g @ np.array([.3, .59, .11]); R_, G_, B_ = g[..., 0], g[..., 1], g[..., 2]; b = lambda m, s: cv2.GaussianBlur(m.astype(np.float32), (0, 0), s); hum = (b(r.random((n0, n1)), 6) - .5) * 30
    if land == 'ash': z = np.where(b(R_ > .6, .6) > .4, -2, np.round(np.clip(hum + 1.5, 0, 3)))
    elif land == 'coast': wet = b((B_ > R_ + .04), 1.) > .5; z = np.where(wet, np.where(L > .72, 0, -1), 2 + np.round(np.clip(hum * .5, 0, 1)))
    elif land == 'sky': w = b((np.minimum(np.minimum(R_, G_), B_) > .72), 1.2) > .5; z = np.where(w, np.round(np.clip(b(w, 5) * 7 - 1, 0, 6)), -2); c = n1 // 2; z[:, c - 26:c + 26] = np.where(np.abs(np.arange(-26, 26)) < 24, 3, z[:, c - 26:c + 26]); z = z
    elif land == 'snow': ice = b(L < .62, 1.2) > .5; z = np.where(ice, 0, 2 + np.round(np.clip(hum, 0, 3)))
    elif land == 'swamp': road = b((R_ > B_ + .03) & (R_ > G_ * .98), 1.5) > .5; moss = b((G_ > B_ + .12) & (L > .3), 1.2) > .5; z = np.where(road, 4, np.where(moss, 3, 0))
    elif land == 'town': z = np.round(np.clip(b(L, 1.2) * 4 - .4, 0, 2))
    else: road = b((R_ > G_ * (1.02 if land != 'sand' else 9)), 1.8) > .5; z = np.where(road, 0, 1 + np.round(np.clip(hum, 0, 3))); z = z if land != 'sand' else np.round(np.clip(4 - b(L, 5) * 6, 0, 3))
    return (z * amp).astype(int)
def ground_glow(land, g):
    e = np.zeros(g.shape[:2]); R_, G_, B_ = g[..., 0], g[..., 1], g[..., 2]
    if land == 'ash': e[R_ > .6] = 3.
    if land == 'grass': e[(G_ > .7) & (B_ > .6)] = 2.
    if land == 'swamp': e[(G_ > .75) & (R_ < .7) & (B_ < .5)] = 1.4
    return e
def strip(land, y0=0, n=640, w=256):   # the road, as long as the picture; its ends meet
    g = np.array(Image.open(GAME + f'/assets/world/{land}_ground.png').convert('RGB')).astype(float) / 255; g = g[y0:y0 + n, 128 - w // 2:128 + w // 2]; z = ground_height(land, g, np.random.default_rng(5)); e = ground_glow(land, g); P = np.pad(z, 1, mode='edge'); V, C, G = [], [], []
    for i in range(g.shape[0]):
        for j in range(w):
            for k in range(min(z[i, j], P[i, j + 1], P[i + 2, j + 1], P[i + 1, j], P[i + 1, j + 2]), z[i, j] + 1): V.append((j - w // 2, -i, k)); C.append(g[i, j]); G.append(e[i, j] if k == z[i, j] else 0)
    return dict(V=np.array(V), C=np.array(C), E=np.array(G, float))
JOBS = {
    'trees': lambda: ([save(f't_cherry{i}', cherry(i + 1).model(soft=1.2)) for i in range(3)], [save(f't_maple{i}', cherry(i + 5, 'a83c14 cc5c1c e8842c f6a844 ffd074').model(soft=1.2)) for i in range(1)], [save(f't_pine{i}', pine(i + 1, h=70 + i * 12).model(soft=.9)) for i in range(2)], [save(f't_palm{i}', palm(i + 1).model()) for i in range(2)]),
    'trees2': lambda: ([save(f't_oak{i}', oak(i + 1).model()) for i in range(2)], [save(f't_mang{i}', mangrove(i + 1, c).model()) for i, c in enumerate(('2a1248 47206e 6a3a9c 9058c4 bd88e4', '123c30 1c5c3c 2f8048 58a858 90cc6c'))], [save(f't_bam{i}', bamboo(i + 1, 118 + i * 16).model(soft=.8)) for i in range(4)], [save(f't_dead{i}', dead(i + 2).model()) for i in range(2)]),
    'bam': lambda: [save(f't_bam{i}', bamboo(i + 1, 118 + i * 16).model(soft=.8)) for i in range(4)],
    'things': lambda: (save('o_torii', torii().model(soft=.8, rough=.2)), save('o_toriig', torii('8a5c18 c89030 f0b848 ffe08a', '6a4414 a87428').model(soft=.8, rough=.2)), save('o_toro', toro().model(soft=.6)), save('o_pagoda', pagoda().model(soft=.6, rough=.15)), save('o_hut', hut().model()), [save(f'o_bush{i}', bush(i + 1).model()) for i in range(3)], save('o_bushp', bush(4, 'a8446c cc5f8c e684a8 f4a8c2 fbcad8').model()), [save(f'o_rock{i}', boulder(i + 1).model()) for i in range(3)], save('o_rockd', boulder(2, '17131f 2a2433 3f3748 5a5062', False).model())),
    'things2': lambda: ([save(f'o_house{i}', house(c, seed=i + 1, floors=f, door=d).model(soft=.6, rough=.15)) for i, (c, f, d) in enumerate((('101c3c 1c3060 2c4a88 4a70b0 7ca0d4', 2, '2a6ab0 5a9ae0'), ('4a1420 7a2028 a83838 d05c50 ec8c74', 2, 'a82434 e05050'), ('0c302c 14504a 1f7468 3c9c88 78c8ac', 1, '2a8a4c 60c878')))], [save(f'o_cryst{i}', crystals(seed=i + 1).model(soft=.4, rough=.2)) for i in range(2)], save('o_crystv', crystals('2c1450 5a2c98 8c50d0 c08cf4 ecd0ff', .6, 3).model(soft=.4, rough=.2)), save('o_shroom', shroom().model()), save('o_shroomv', shroom('5a1c7c 8c3cb0 c878e8 f4c0ff', 2).model()), [save(f'o_basalt{i}', basalt(i + 1).model(soft=.6)) for i in range(2)], [save(f'o_mesa{i}', mesa(i + 1, 26 - i * 6, 58 + i * 20).model(soft=.6)) for i in range(2)]),
    'sky': lambda: ([save(f'c_cloud{i}', cloud(i + 1, 7 + i, 30 + i * 8, 13 + i * 2).model(soft=1.2, rough=.2)) for i in range(4)], [save(f'c_sea{i}', sea(i + 1)) for i in range(2)], save('l_lantern', lantern().model(soft=.2, rough=.12)), save('l_pole', pole().model()), save('l_shard', shard().model(soft=.3, rough=0))),
    'islands': lambda: [save('i_' + l, island(l, seed=k)) for k, l in enumerate(LANDS[:5])], 'islands2': lambda: [save('i_' + l, island(l, seed=k + 5)) for k, l in enumerate(LANDS[5:])],
    'roads': lambda: [save('r_' + l, strip(l)) for l in ('forest', 'sky', 'town')],
    'roadb': lambda: save('r_blossom', strip('blossom', 0, 360)), 'roadc': lambda: save('r_coast', strip('coast', 0, 360)), 'roads_': lambda: save('r_swamp', strip('swamp', 0, 360)),
}
if __name__ == '__main__': JOBS[sys.argv[1]]()

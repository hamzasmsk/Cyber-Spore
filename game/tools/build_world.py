# The five regions of the battlefield, painted pixel by pixel for this game: a long strip of ground and the things that
# stand along the road. 1 art pixel = 1 image pixel; game.js enlarges them like every other sprite.
#   py tools/build_world.py [region ...] [--preview dir]
# Writes assets/world/<region>.png (sprites), assets/world/<region>_ground.png (the strip, repeats from top to bottom) and
# assets/world.js (where each sprite is).
#
# The rules that keep the fighters readable: things of the world carry no ink outline (only ninjas and monsters do), the
# middle of the road is the calmest and lightest place, colour gets deeper and quieter toward the edges of the screen, and
# all light comes from the upper left.
import json, math, os, sys
import numpy as np
from PIL import Image, ImageFilter
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = os.path.join(G, 'assets', 'world'); os.makedirs(OUT, exist_ok=True)
W, HGT, CX = 256, 640, 128          # the strip; the road runs down its middle
ROAD = 27                            # half the road's width


def hx(s): return np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], float)
def ramp(s): return [hx(c) for c in s.split()]


class Noise:   # smooth noise that repeats after py rows (and px columns)
    def __init__(self, seed): self.r = np.random.default_rng(seed)
    def value(self, w, h, cx, cy):
        nx, ny = math.ceil(w / cx) + 2, max(1, round(h / cy)); g = self.r.random((ny, nx)); cy = h / ny
        y, x = np.mgrid[0:h, 0:w]; fx, fy = x / cx, y / cy; ix, iy = fx.astype(int), fy.astype(int); tx, ty = fx - ix, fy - iy
        tx, ty = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty); a, b = g[iy % ny, ix % nx], g[iy % ny, (ix + 1) % nx]; c, d = g[(iy + 1) % ny, ix % nx], g[(iy + 1) % ny, (ix + 1) % nx]
        return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty
    def fbm(self, w, h, cell, oct=3, sq=1.0):
        v = np.zeros((h, w)); s = 0; a = 1
        for o in range(oct): v += a * self.value(w, h, cell / 2 ** o, cell * sq / 2 ** o); s += a; a *= .5
        v /= s; lo, hi = np.quantile(v, .01), np.quantile(v, .99); return np.clip((v - lo) / (hi - lo), 0, 1)


def calm(t, times=1):   # patches a hand would paint: single stray pixels join what surrounds them
    for _ in range(times):
        n = [np.roll(np.roll(t, a, 0), b, 1) for a in (-1, 0, 1) for b in (-1, 0, 1)]; s = np.stack(n); out = t.copy(); same = (s == t).sum(0)
        mode = np.sort(s, 0)[4]; out[same <= 3] = mode[same <= 3]; t = out
    return t


class Canvas:   # an RGBA picture with a few drawing hands; colours are rows of a ramp
    def __init__(self, w, h): self.w, self.h = w, h; self.a = np.zeros((h, w, 4), float)
    def px(self, x, y, c, al=255):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < self.w and 0 <= y < self.h:
            if al >= 255: self.a[y, x, :3] = c; self.a[y, x, 3] = 255
            else:
                o = self.a[y, x, 3] / 255; k = al / 255; n = k + o * (1 - k)
                if n > 0: self.a[y, x, :3] = (np.asarray(c) * k + self.a[y, x, :3] * o * (1 - k)) / n; self.a[y, x, 3] = n * 255
    def rect(self, x, y, w, h, c, al=255):
        for j in range(int(h)):
            for i in range(int(w)): self.px(x + i, y + j, c, al)
    def line(self, x0, y0, x1, y1, c, al=255):
        n = int(max(abs(x1 - x0), abs(y1 - y0), 1))
        for i in range(n + 1): self.px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c, al)
    def rows(self, x, y, art, pal):   # a small thing drawn by hand, one letter per colour
        for j, r in enumerate(art):
            for i, ch in enumerate(r):
                if ch in pal: self.px(x + i, y + j, pal[ch])
    def paste(self, o, x, y, flip=False):
        s = o.a[:, ::-1] if flip else o.a
        for j in range(o.h):
            for i in range(o.w):
                if s[j, i, 3] > 0: self.px(x + i, y + j, s[j, i, :3], s[j, i, 3])
    def shadow(self, cx, cy, rx, ry, c, al=70):   # under everything drawn so far
        for j in range(max(0, int(cy - ry - 1)), min(self.h, int(cy + ry + 2))):
            for i in range(max(0, int(cx - rx - 1)), min(self.w, int(cx + rx + 2))):
                if ((i + .5 - cx) / rx) ** 2 + ((j + .5 - cy) / ry) ** 2 <= 1 and self.a[j, i, 3] == 0: self.a[j, i, :3] = c; self.a[j, i, 3] = al
    def image(self): return Image.fromarray(self.a.clip(0, 255).round().astype(np.uint8), 'RGBA')
    def trimmed(self):
        im = self.image(); b = im.getbbox(); return im.crop(b), b


# ---------------------------------------------------------------- what grows and stands
def blob(cv, r, cx, cy, rad, R, rag=.9, flat=.86):   # one tuft of a crown, lit from the upper left; R = ramp dark..light
    n = len(R); rr = int(rad + 2); ph = r.random() * 6
    for j in range(-rr, rr + 1):
        for i in range(-rr, rr + 1):
            y = j / flat; d = math.hypot(i, y); a = math.atan2(y, i); e = rad + rag * math.sin(a * 5 + ph) + rag * .6 * math.sin(a * 9 + ph * 2)
            if d > e: continue
            lit = (-i * .52 - y * .85) / max(rad, 1); k = .46 + .44 * lit - .16 * (d / rad) ** 4 + (r.random() - .5) * .1
            if d > e - 1.1 and lit < -.12: k = min(k, .1)
            cv.px(cx + i, cy + j, R[int(np.clip(k * n, 0, n - 1))])


def crown(cv, r, cx, cy, rx, ry, R, n=26, rad=(4, 7)):   # a tree top: tufts from the back to the front
    pts = []
    for _ in range(n * 6):
        a, d = r.random() * 6.283, math.sqrt(r.random()); x, y = cx + math.cos(a) * d * rx, cy + math.sin(a) * d * ry
        if all(math.hypot(x - p[0], (y - p[1]) * 1.2) > rad[0] * .95 for p in pts): pts.append((x, y))
        if len(pts) >= n: break
    for x, y in sorted(pts, key=lambda p: p[1] - abs(p[0] - cx) * .1):
        t = (y - (cy - ry)) / (2 * ry + .01); q = rad[0] + (rad[1] - rad[0]) * r.random()
        blob(cv, r, x, y, q, R[:max(3, len(R) - (1 if t > .72 else 0))])


def leafstroke(cv, x, y, a, L, R, k):   # one narrow bamboo leaf
    for i in range(int(L)):
        t = i / L; X, Y = x + math.cos(a) * i, y + math.sin(a) * i + t * t * 2.2
        cv.px(X, Y, R[min(len(R) - 1, k + (1 if t < .55 else 0))])
        if .12 < t < .68: cv.px(X, Y + 1, R[max(0, k - 1)])


def bamboo(cv, r, x, base, h, w, S, Lf, lean=0, leaves=1.0):   # a stalk with rings; S dark..light, Lf the leaves' ramp
    tone = [0, 2, 4, 3, 1] if w == 5 else [0, 3, 4, 1] if w == 4 else [0, 3, 1] if w == 3 else [1, 3]
    step = 9 + r.integers(0, 4); off = r.integers(0, step); top = []
    for i in range(int(h)):
        t = i / h; X = x + lean * t * t; y = base - i; ring = (i + off) % step
        for q in range(w):
            c = tone[q]
            if ring == 0: c = 0
            elif ring == 1: c = min(4, c + 1)
            elif ring == step - 1: c = max(0, c - 1)
            cv.px(X + q, y, S[c])
        if ring in (0, 1) and w > 2: cv.px(X - 1, y, S[1 if ring else 0]); cv.px(X + w, y, S[0])
        if ring == 1 and t > .38: top.append((X + w / 2, y, t))
    for X, y, t in top:
        for _ in range(int((1.2 + 3.4 * t) * leaves)):
            side = 1 if r.random() < .5 else -1; a = math.radians(r.uniform(8, 62)); a = a if side > 0 else math.pi - a
            leafstroke(cv, X + side * 2, y + r.uniform(-2, 3), a, r.uniform(6, 11), Lf, int(r.integers(1, len(Lf) - 1)))


def grass(cv, r, x, y, R, n=5, h=6):   # a tuft of blades
    for i in range(n):
        a = (i - (n - 1) / 2) / max(1, n) * 1.5; L = h * r.uniform(.65, 1.1)
        for k in range(int(L)): cv.px(x + (i - n / 2) * .9 + math.sin(a) * k * .8, y - k, R[min(len(R) - 1, 1 + int(k / L * (len(R) - 1)))])


def fern(cv, r, x, y, R, n=6, L=11):
    for i in range(n):
        a = -math.pi * (i + .5) / n
        for k in range(int(L)):
            t = k / L; X, Y = x + math.cos(a) * k, y + math.sin(a) * k * .72 + t * t * 5; cv.px(X, Y, R[2])
            if k % 2 == 0 and k > 1:
                for s in (-1, 1): cv.px(X + s * (1 - t) * 2, Y + 1, R[1 if s > 0 else 3]); cv.px(X + s * (1 - t) * 1, Y + (0 if s < 0 else 1), R[2])


def rock(cv, r, x, y, w, h, R, moss=None, cap=None):   # a boulder in planes: light cap, mid front, dark right side; moss or snow on top
    pts = [(math.cos(a) * w / 2 * r.uniform(.88, 1.05), math.sin(a) * h / 2 * r.uniform(.88, 1.04)) for a in np.linspace(0, 6.283, 9)[:-1]]
    cx, cy = round(x), round(y - h / 2); f1, f2, f3 = r.random(3) * 6; top = R if cap is None else cap
    def inside(i, j):
        for q in range(8):
            (ax, ay), (bx, by) = pts[q], pts[(q + 1) % 8]
            if (bx - ax) * (j - ay) - (by - ay) * (i - ax) < 0: return False
        return True
    for j in range(int(-h / 2 - 1), int(h / 2 + 2)):
        for i in range(int(-w / 2 - 1), int(w / 2 + 2)):
            if not inside(i, j): continue
            brow = -h * .1 + abs(i) * .2 + math.sin(i * .5 + f1) * 1.1; side = w * .16 + math.sin(j * .6 + f2) * 1.5 + (j - brow) * .25
            up = j < brow; k = 3 if up else 2 if i < side else 1
            if up and j < -h * .3 + abs(i) * .34: k = 4
            if not up and j - brow < 1.2: k += 1
            if j > h / 2 - 2.4 or not inside(i, j + 1): k = 0
            c = R[max(0, min(k, len(R) - 1))]; hem = brow + (2.2 if cap is not None else -.6) + 1.6 * math.sin(i * .9 + f3) + 1.1 * math.sin(i * 2.1 + f1)
            if (moss is not None or cap is not None) and j < hem and (cap is not None or i < w * .3):
                m = cap if cap is not None else moss; q = 2 if j < -h * .22 + abs(i) * .2 else 1; c = m[min(len(m) - 1, q if hem - j > 1 else 0)]
            cv.px(cx + i, cy + j, c)
    if w > 16:   # one split in the face
        X, Y = cx + r.uniform(-w * .2, w * .06), cy + h * .1
        for k in range(int(h * .3)): X += r.choice((0, 1)); cv.px(X, Y + k, R[1])


def trunk(cv, r, x, base, w, h, R, lean=0, roots=5, moss=None, hole=False):   # an old tree: ridged bark, roots that grip the ground
    ph = r.random() * 6
    for i in range(int(h)):
        t = i / h; hw = w / 2 * (1 - .32 * t) + (w * .34) * max(0, 1 - i / (h * .16)) ** 2; X = x + lean * t * t + math.sin(t * 5 + ph) * w * .05; y = base - i
        for q in range(int(-hw - 1), int(hw + 2)):
            if abs(q) > hw + .7 * math.sin(i * .31 + ph) * .6: continue
            u = q / hw; rib = math.sin(u * 6.5 + math.sin(i * .11 + ph) * 1.6 + i * .02); k = 2.4 - u * 1.7 + rib * .85
            if u > .74: k -= 1.2
            cv.px(X + q, y, R[int(np.clip(round(k), 0, len(R) - 1))])
        if moss is not None and i % 3 == 0 and r.random() < .5:
            q = -hw + r.random() * hw * .8
            for z in range(int(r.integers(2, 5))): cv.px(X + q + z, y, moss[1 if z else 2]); cv.px(X + q + z, y + 1, moss[0])
    for k in range(roots):
        a = math.pi * (.06 + .88 * k / max(1, roots - 1)); L = w * r.uniform(.75, 1.25); X0, Y0 = x + math.cos(a) * w * .42, base - 3
        for i in range(int(L)):
            t = i / L; X, Y = X0 + math.cos(a) * i, Y0 + math.sin(a) * i * .34 + 1.5 * math.sin(t * 6 + k); th = max(1, round((1 - t) * w * .13))
            for q in range(-th, th + 1): cv.px(X, Y + q, R[3 if q == -th else 1 if q >= th else 2])
    if hole:
        hy = base - h * .42
        for j in range(-8, 9):
            for i in range(-5, 6):
                d = (i / 4.6) ** 2 + (j / 7.6) ** 2
                if d <= 1: cv.px(x + i, hy + j, R[0] * .55)
                elif d <= 1.5: cv.px(x + i, hy + j, R[3 if i < 0 or j < 0 else 1])


def pine(cv, r, x, base, h, w, R, snow=None, bark=None):   # a fir in tiers with toothed hems; snow lies on every tier
    bark = bark or ramp('2a2430 40343c 574649'); n = max(3, int(h / 17))
    for i in range(int(h * .16)): cv.rect(x - 2, base - i, 4, 1, bark[1]); cv.px(x - 2, base - i, bark[2]); cv.px(x + 1, base - i, bark[0])
    for k in range(n):   # from the lowest tier up
        y1 = base - h * .1 - k * h * .82 / n; th = h * .82 / n * 1.75; hw = w / 2 * (1 - k / n * .78); y0 = y1 - th; ph = r.random() * 6
        for j in range(int(th) + 5):
            t = j / th
            for i in range(int(-hw - 2), int(hw + 3)):
                e = hw * min(1, t ** .82) ; hem = th + 2.4 * abs(math.sin(i * .62 + ph)) - .06 * i * i / max(1, hw) * 1.2
                if abs(i) > e or j > hem: continue
                u = i / max(1, e); c = 2.6 - u * 1.25 - (1.4 if hem - j < 1.6 else 0) - .8 * (j > th * .8) + .7 * math.sin(i * 1.1 + j * .9 + ph); col = R[int(np.clip(round(c), 0, len(R) - 1))]
                if snow is not None:
                    line = t < .42 + .1 * math.sin(i * .8 + ph) + .1 * math.sin(i * 1.9) or (abs(abs(i) - e) < 2.2 and t < .8)
                    if line: col = snow[3 if u < -.15 else 2 if u < .4 else 1]
                    elif t < .52 + .1 * math.sin(i * .8 + ph): col = snow[0]
                cv.px(x + i, y0 + j, col)


def cliff(cv, r, x, base, w, h, top, R, C, rough=1.0, strata=.9):   # a block of layered rock: a flat top seen from above, a banded wall below it
    f = r.random(8) * 6; hw = w / 2; bands = []; y = 0; wear = Noise(int(r.integers(1, 9999))); N1 = wear.fbm(int(w) + 3, int(top + h) + 40, 13, 2, .55); N2 = wear.fbm(int(w) + 3, int(top + h) + 40, 5, 2, .5)
    while y < h + 12: b = int(r.integers(3, 9)); bands += [int(r.integers(0, 3))] * b; y += b
    def rim(i): return math.sin(i * .19 + f[0]) * 2.2 * rough + math.sin(i * .47 + f[1]) * 1.3 * rough
    for i in range(int(-hw), int(hw) + 1):
        u = i / hw; curve = math.sqrt(max(0, 1 - u * u)); ty = base - h - top * curve * .5 + rim(i) * .4; by = base - h + top * curve * .5 + rim(i); fy = base - (1 - curve) * top * .55 + rim(i * .7) * .5; q = int(i + hw)
        for y in range(int(ty), int(by) + 1):
            t = (y - ty) / max(1, by - ty); k = 2.75 - u * .75 - t * .5 + (N1[int(y - ty), q] - .5) * 1.7 + (N2[int(y - ty), q] - .5) * .5; cv.px(x + i, y, C[int(np.clip(round(k), 0, len(C) - 1))])
        cv.px(x + i, by, C[-1] if u < .55 else C[3])
        groove = math.sin(i * .55 + f[4]) + .7 * math.sin(i * 1.13 + f[5]) + .5 * math.sin(i * .21 + f[6])
        for y in range(int(by) + 1, int(fy) + 1):
            d = y - by; b = bands[int(d + 2 * math.sin(i * .16 + f[2])) % len(bands)]; k = 2.35 + (b - 1) * strata - u * 1.5 - (1.2 if groove < -.95 else 0) + (.7 if groove > 1.2 else 0) - (1 if d < 2 else 0) - .9 * (d / max(1, h)) ** 2 + (N1[int(min(d, h)), q] - .5) * .9
            if y > fy - 2: k -= 1
            cv.px(x + i, y, R[int(np.clip(round(k), 0, len(R) - 1))])


def shard(cv, x, base, w, h, R, lean=0):   # a crystal: a six-sided column in three faces with a pointed head
    for i in range(int(h)):
        t = i / h; hw = w / 2 * (1 if t < .68 else max(0, (1 - t) / .32)); X = x + lean * t; y = base - i
        for q in range(int(-hw), int(hw) + 1):
            u = q / max(1, hw); k = 3 if u < -.1 else 2 if u < .52 else 1
            if q == int(-hw) or (t > .68 and u < -.1): k = 4
            if q == int(-hw * .1) and w > 6: k = 4 if t < .68 else 5
            if t > .68 and u >= -.1: k += 1
            if i < 3: k = max(0, k - 1)
            cv.px(X + q, y, R[min(k, len(R) - 1)])


def bare(cv, r, x, y, a, L, th, R, tips=None, deep=0):   # a leafless tree: every limb splits in two
    n = int(L)
    for i in range(n):
        t = i / max(1, n); X, Y = x + math.cos(a) * i, y + math.sin(a) * i; q = max(0, round(th * (1 - t * .35)))
        for z in range(-q, q + 1): cv.px(X + z * abs(math.sin(a)), Y + z * abs(math.cos(a)), R[3 if z == -q and q > 0 else 0 if z == q else 2 if q > 0 else 1])
    X, Y = x + math.cos(a) * n, y + math.sin(a) * n
    if L < 6 or deep > 5:
        if tips is not None and r.random() < .6: cv.px(X, Y, tips[int(r.integers(0, len(tips)))])
        return
    for s in (-1, 1):
        if r.random() < .94: bare(cv, r, X, Y, a + s * r.uniform(.28, .62), L * r.uniform(.6, .82), th * .62, R, tips, deep + 1)


def shroom(cv, x, y, h, w, C, S):   # a mushroom: cap ramp C, stem ramp S
    for i in range(int(h)): cv.px(x, y - i, S[2]); cv.px(x + 1, y - i, S[1])
    for j in range(int(w * .62)):
        hw = w / 2 * math.sqrt(max(0, 1 - (1 - (j + 1) / (w * .62)) ** 2))
        for i in range(int(-hw), int(hw) + 1): cv.px(x + i, y - h - w * .62 + j + 1, C[3 if i < -hw * .1 and j < w * .3 else 2 if i < hw * .5 else 1])
    for i in range(int(-w / 2) + 1, int(w / 2)): cv.px(x + i, y - h + 1, C[0])


def halo(cv, cx, cy, r0, c, al):   # light in the air around a glowing thing, in three clean steps, under it
    for j in range(int(-r0), int(r0) + 1):
        for i in range(int(-r0), int(r0) + 1):
            d = math.hypot(i, j * 1.15) / r0
            if d <= 1:
                X, Y = int(round(cx + i)), int(round(cy + j))
                if 0 <= X < cv.w and 0 <= Y < cv.h and cv.a[Y, X, 3] == 0: cv.a[Y, X, :3] = c; cv.a[Y, X, 3] = al * (1 if d < .42 else .6 if d < .72 else .3)


def banner(cv, x, y, h, R, torn=0):   # a tall war banner on a bent pole
    P = ramp('3a2a2a 5c4038 84604a')
    for i in range(h): cv.px(x, y - i, P[1]); cv.px(x + 1, y - i, P[0]); cv.px(x, y - i, P[2]) if i % 3 == 0 else None
    for i in range(12): cv.px(x + i, y - h + 2, P[2]); cv.px(x + i, y - h + 3, P[0])
    L = int(h * .62)
    for j in range(L):
        w = 9 + round(1.2 * math.sin(j * .2)); cut = L - torn - abs((j * 0))
        for i in range(w):
            if j > L - torn * abs(math.sin(i * 1.3 + 1)) - 1: continue
            k = 2 + (1 if math.sin(j * .2 + i * .25) > .5 else -1 if math.sin(j * .2 + i * .25) < -.5 else 0); cv.px(x + 2 + i, y - h + 4 + j, R[k])
    for j, row in enumerate(('..#..', '.###.', '#####', '.###.', '..#..')):
        for i, ch in enumerate(row):
            if ch == '#': cv.px(x + 4 + i, y - h + 12 + j, hx('f3e4c4'))


STONE = ramp('3b4a50 586a6c 7d8d88 a4b0a4 c9cfbd')
def lantern(cv, x, y, R=STONE, glow='ffd36b', moss=None):   # a stone lantern, its foot at (x, y)
    g = [hx('c9702a'), hx(glow), hx('fff2c0')]
    def bar(y0, hw, h, tone):
        for j in range(h):
            for i in range(-hw, hw + 1): cv.px(x + i, y - y0 + j, R[max(0, min(4, tone + (1 if i < -hw * .3 else -1 if i > hw * .45 else 0) + (1 if j == 0 else -1 if j == h - 1 and h > 2 else 0)))])
    bar(3, 7, 4, 2); bar(6, 5, 3, 2); bar(16, 2, 10, 2); bar(19, 6, 3, 2); bar(26, 4, 7, 2)
    for j in range(5):
        for i in range(-2, 3): cv.px(x + i, y - 25 + j, g[2 if abs(i) < 1 and 0 < j < 4 else 1 if abs(i) < 2 else 0])
    for j in range(5):
        hw = 3 + j * 1.5 + (1 if j == 4 else 0)
        for i in range(-int(hw), int(hw) + 1): cv.px(x + i, y - 31 + j, R[4 if j < 2 and i < 1 else 3 if i < hw * .3 else 2 if j < 4 else 1])
    bar(34, 1, 3, 3)
    if moss is not None:
        for i, j in ((-6, -27), (-5, -27), (-4, -28), (-7, -3), (-6, -3), (-5, -4), (3, -28), (4, -27), (5, -3), (6, -3)): cv.px(x + i, y + j, moss[2 if j < -20 else 1])


def torii(cv, x, y, w, h, R):   # a gate that stands beside the road, its feet at (x, y) and (x + w, y); R dark..light
    def post(px):
        for j in range(h - 6):
            for i, k in enumerate((1, 3, 2, 0)): cv.px(px + i, y - j, R[k] if j > 3 else hx(('23262e', '3a3f49', '30343d', '191b22')[i]))
    post(x); post(x + w - 4)
    for i in range(-5, w + 5):
        c = abs(i - (w - 1) / 2) / (w / 2 + 5); up = round(3 * c ** 2.4)
        for j, k in enumerate((None, None, 3, 2, 1)):
            cv.px(x + i, y - h - up + j, hx('2b3040') if j == 1 else hx('4a5266') if j == 0 else R[k])
    for i in range(-2, w + 2):
        for j, k in enumerate((3, 2, 0)): cv.px(x + i, y - h + 12 + j, R[k])
    for j in range(6): cv.rect(x + w // 2 - 2, y - h + 5 + j, 5, 1, R[0] if j else R[3])


def jizo(cv, x, y, R=STONE, bib='d5434d'):   # a small stone guardian with a red bib
    b, bd, bl = hx(bib), hx('8f2732'), hx('ef7f78')
    art = ['...sss...', '..sllls..', '.slllmms.', '.slmmmms.', '.smemems.', '.smmmmms.', '..smmms..', '.brrrrRb.', 'smrrrrRms', 'smmrrRmms', 'smmmrmmds', '.smmmmmd.', '.smmmmmd.', '.smmmmdd.', 'sssssssss']
    cv.rows(x - 4, y - 14, art, {'s': R[0], 'l': R[4], 'm': R[3], 'd': R[2], 'e': R[0], 'r': b, 'R': bd, 'b': bl})


# ---------------------------------------------------------------- the ground
def edge_dark(n, w, h, start=34, full=88, amt=1.0):   # 0 on the road, 1 out at the sides, with a ragged front
    x = np.abs(np.arange(w) + .5 - CX)[None, :] + (n.fbm(w, h, 40, 2) - .5) * 34; return np.clip((x - start) / (full - start), 0, 1) * amt


def road_mask(n, w, h, half=ROAD, wild=7):   # > 0 inside the road, in pixels from its edge
    c = CX + (n.fbm(1, h, 160, 2) - .5) * 9; l = half + (n.fbm(w, h, 17, 2, 1.4) - .5) * 2 * wild
    return l - np.abs(np.arange(w)[None, :] + .5 - c)


def paint(tone, R): return np.stack(R)[np.clip(tone, 0, len(R) - 1).astype(int)]


class Ground:
    def __init__(self, seed): self.n = Noise(seed); self.r = np.random.default_rng(seed + 7); self.rgb = np.zeros((HGT, W, 3))
    def put(self, x, y, c):
        x, y = int(round(x)), int(round(y)) % HGT
        if 0 <= x < W: self.rgb[y, x] = c
    def spots(self, n, ok, gap=0):   # n places where ok(x, y) holds
        out, tries = [], 0
        while len(out) < n and tries < n * 60:
            tries += 1; x, y = int(self.r.integers(3, W - 3)), int(self.r.integers(0, HGT))
            if ok(x, y) and all(abs(x - a) > gap or min(abs(y - b), HGT - abs(y - b)) > gap for a, b in out[-60:]): out.append((x, y))
        return out
    def tuft(self, x, y, c0, c1, kind=0):   # a few blades: dark foot, light tips
        for dx, dy, k in ([(-1, -1, 1), (0, 0, 0), (1, -1, 1), (0, -1, 0)], [(-2, -1, 1), (-1, 0, 0), (0, -2, 1), (0, -1, 0), (1, 0, 0), (2, -1, 1)], [(0, -1, 1), (0, 0, 0), (1, 0, 0)])[kind]: self.put(x + dx, y + dy, c1 if k else c0)
    def pebble(self, x, y, c, w=2):
        for i in range(w): self.put(x + i, y, c[2]); self.put(x + i, y + 1, c[1])
        self.put(x, y, c[3]); self.put(x + w, y + 1, c[0]); self.put(x + w - 1, y + 2, c[0])
        for i in range(w - 1): self.put(x + i + 1, y + 2, c[0])
    def slab(self, cx, cy, w, h, c):   # a flat stepping stone sunk in the road
        for j in range(-h, h + 2):
            for i in range(-w, w + 2):
                e = (i / w) ** 2 + (j / h) ** 2 + .16 * math.sin(i * 1.7 + cx) + .12 * math.sin(j * 2.3 + cy)
                if e <= 1: self.put(cx + i, cy + j, c[4] if (i - w * .1) / w + (j + h * .1) / h < -.72 else c[3] if j < h * .35 or i < 0 else c[2])
                elif ((i - 1) / w) ** 2 + ((j - 1.4) / h) ** 2 <= 1.02: self.put(cx + i, cy + j, c[0])
    def image(self): return Image.fromarray(self.rgb.clip(0, 255).round().astype(np.uint8), 'RGB')


# ================================================================ Bambu Vadisi: a grove at morning, a trodden road, old stones
def bamboo_valley():
    GR = ramp('1f4a42 2a5c48 37704c 478551 5b9a55 74ad5a'); EA = ramp('6b5138 86663f a17c4b b8925a cda96d dcbd82'); ST = ramp('4b5a57 65766d 84948a a3b09f bfc8b2')
    g = Ground(11); n = g.n; dark = edge_dark(n, W, HGT, 40, 104); m = road_mask(n, W, HGT)
    big, mid = n.fbm(W, HGT, 58, 3), n.fbm(W, HGT, 15, 2)
    tone = calm(np.floor(3.05 + (big - .5) * 2.5 + (mid - .5) * 1.5 - dark * 2.7).astype(int), 2); g.rgb = paint(np.clip(tone, 0, 5), GR)
    # the road: beaten earth, lighter where most feet fall
    c = np.clip(m / ROAD, 0, 1); lane = calm(np.floor(1.5 + c * 1.9 + (n.fbm(W, HGT, 26, 3, .55) - .5) * 2.7 + (n.fbm(W, HGT, 7, 2, .4) - .5) * 1.1).astype(int), 2)
    e = paint(np.clip(lane, 1, 5), EA); g.rgb[m > 0] = e[m > 0]
    rim = (m > 0) & (np.roll(m, 1, 0) <= 0) | (m > 0) & (np.roll(m, 1, 1) <= 0); g.rgb[rim] = EA[0]
    lip = (m <= 0) & (m > -2.2); g.rgb[lip] = paint(np.clip(tone + 1, 0, 5), GR)[lip]
    r = g.r
    for x, y in g.spots(17, lambda x, y: abs(x - CX) < 15, 26): g.slab(x, y, int(r.integers(5, 8)), int(r.integers(3, 5)), ST)
    for x, y in g.spots(90, lambda x, y: 2 < m[y, x] < 12): g.pebble(x, y, ST[:4] if r.random() < .6 else [EA[0], EA[1], EA[3], EA[5]], int(r.integers(1, 4)))
    for x, y in g.spots(560, lambda x, y: m[y, x] < -1 and r.random() < .5 + .5 * dark[y, x]): t = int(np.clip(tone[y, x], 0, 4)); g.tuft(x, y, GR[max(0, t - 1)], GR[min(5, t + 1)], int(r.integers(0, 3)))
    for x, y in g.spots(230, lambda x, y: -3 < m[y, x] < 1): g.tuft(x, y, GR[2], GR[5], int(r.integers(0, 2)))      # grass leaning over the road's edge
    for x, y in g.spots(120, lambda x, y: m[y, x] < 14):                                                               # fallen bamboo leaves
        a = r.random() * 3.14; q = [hx('c9b85a'), hx('93b04e'), hx('dccb74')][int(r.integers(0, 3))]
        for k in range(4): g.put(x + math.cos(a) * k, y + math.sin(a) * k * .7, q)
    for x, y in g.spots(22, lambda x, y: m[y, x] < -5 and dark[y, x] < .5, 8):                                         # small flowers, in families
        q = [hx('f3e9d2'), hx('f2b7c0'), hx('f6d36b')][int(r.integers(0, 3))]
        for _ in range(int(r.integers(2, 6))):
            a, b = x + int(r.integers(-5, 6)), y + int(r.integers(-4, 5))
            for i, j in ((0, -1), (-1, 0), (1, 0), (0, 1)): g.put(a + i, b + j, q)
            g.put(a, b, hx('d98a2b'))
    S = {}; ST5 = ramp('1f493f 316345 4b7f4b 73a052 a2c263'); LF = ramp('19433f 245546 336a4a 4a814c 6c9f52 98ba5e'); BK = ramp('143638 1a423f 235145 2c5f48 38704b'); BL = ramp('12323a 173c3e 1e4a43 285a48 34694b')
    SH = hx('10302f')
    for k in range(5):   # groves: a dark row behind, tall stalks in front, ferns and stones at their feet
        q = np.random.default_rng(100 + k); cv = Canvas(92, 132); base = 122
        cv2 = Canvas(92, 132)
        for _ in range(6): bamboo(cv2, q, q.uniform(12, 76), base - q.uniform(8, 16), q.uniform(78, 104), int(q.integers(3, 5)), BK, BL, q.uniform(-8, 8), .9)
        for x in sorted(q.uniform(14, 72, 6 if k % 2 else 5), key=lambda v: abs(v - 44)): bamboo(cv2, q, x, base - q.uniform(-1, 8), q.uniform(74, 112), int(q.integers(4, 6)), ST5, LF, q.uniform(-10, 10), 1)
        cv.paste(cv2, 0, 0)
        if k in (1, 3): rock(cv, q, 26 + k * 8, base + 4, 24, 15, ST, GR[2:])
        if k in (0, 2, 4): fern(cv, q, 24, base + 2, GR[1:], 7, 13); fern(cv, q, 62, base + 4, GR[1:], 7, 12)
        for _ in range(9): grass(cv, q, q.uniform(10, 80), base + q.uniform(0, 6), GR[1:], 5, 7)
        cv.shadow(48, base + 1, 40, 8, SH, 105); S[f'e{k}'] = cv
    cv = Canvas(70, 60); rock(cv, np.random.default_rng(5), 34, 52, 40, 27, ST, GR[2:]); rock(cv, np.random.default_rng(6), 54, 55, 20, 13, ST, GR[2:]); q = np.random.default_rng(7)
    for x in (14, 24, 44, 62): grass(cv, q, x, 57, GR[1:], 5, 8)
    cv.shadow(38, 52, 32, 6, SH, 105); S['e5'] = cv
    cv = Canvas(30, 44); lantern(cv, 15, 38, moss=GR[2:]); q = np.random.default_rng(8); grass(cv, q, 6, 41, GR[1:], 4, 6); grass(cv, q, 24, 41, GR[1:], 4, 5); cv.shadow(17, 38, 12, 4, SH, 105); S['lantern'] = cv
    cv = Canvas(72, 74); torii(cv, 13, 62, 44, 48, ramp('6e2028 a5303a d5434d ee7a62')); q = np.random.default_rng(9)
    for x in (12, 20, 50, 60): grass(cv, q, x, 65, GR[1:], 4, 6)
    cv.shadow(18, 62, 9, 3, SH, 105); cv.shadow(58, 62, 9, 3, SH, 105); S['torii'] = cv
    cv = Canvas(34, 26); jizo(cv, 10, 21); jizo(cv, 23, 22); q = np.random.default_rng(10); grass(cv, q, 3, 23, GR[1:], 4, 5); grass(cv, q, 31, 24, GR[1:], 4, 5); cv.shadow(17, 21, 15, 4, SH, 105); S['jizo'] = cv
    for k in range(3):
        q = np.random.default_rng(20 + k); cv = Canvas(34, 26); [fern, fern, grass][k](cv, q, 16, 21, GR[1:], *((7, 11), (6, 9), (9, 10))[k]); cv.shadow(17, 21, 11, 4, SH, 80); S[f's{k}'] = cv
    for k in range(3):
        q = np.random.default_rng(30 + k); cv = Canvas(30, 22); rock(cv, q, 14, 18, (14, 18, 10)[k], (9, 12, 7)[k], ST, GR[2:] if k != 2 else None); cv.shadow(15, 17, 11, 4, SH, 90); S[f's{3 + k}'] = cv
    return g, S, dict(edge=['e0', 'e1', 'e2', 'e3', 'e4'], rare=['e5', 'torii', 'lantern', 'jizo'], small=['s0', 's1', 's2', 's3', 's4', 's5'], sway=['e0', 'e1', 'e2', 'e3', 'e4'])


def cells(seed, step, bend=0):   # the net between irregular plates: how far every pixel is from the nearest border (repeats in y)
    r = np.random.default_rng(seed); nx, ny = math.ceil(W / step) + 2, round(HGT / step); y, x = np.mgrid[0:HGT, 0:W].astype(float)
    if bend: z = Noise(seed + 1); x = x + (z.fbm(W, HGT, 26, 3) - .5) * bend; y = y + (z.fbm(W, HGT, 26, 3) - .5) * bend
    d1 = np.full((HGT, W), 1e9); d2 = d1.copy()
    for j in range(ny):
        for i in range(nx):
            px, py = (i - .5 + r.random() * .9) * step, (j + r.random() * .9) * HGT / ny
            for o in (-HGT, 0, HGT):
                if py + o < -2.2 * step or py + o > HGT + 2.2 * step: continue
                d = np.hypot(x - px, y - py - o); n = d < d1; d2 = np.where(n, d1, np.minimum(d2, d)); d1 = np.where(n, d, d1)
    return (d2 - d1) / 2


def feet(cv, x, y): cv.foot = (x, y); return cv


# ================================================================ Kara Orman: old giants by moonlight, roots over the road, mushrooms that glow
def dark_forest():
    GR = ramp('12272d 193438 224440 2d554b 3a6956 518065'); EA = ramp('24252e 34323c 474249 5b5354 73685f 8f826f'); ST = ramp('1f2b33 33434a 4c5f61 6b7f78 8fa091')
    BK = ramp('10151d 1a222a 28343a 3a4a4b 52655d 6f8270'); CR = ramp('0b1b22 112b2d 193b39 244e45 336352 4a7c60'); MO = ramp('24453c 37604c 52805a'); SH = hx('070f16'); BL = ramp('1f6f7c 37a7a8 6fe0cf c9fbea'); VI = ramp('4b3a86 7a5fc0 b395ec e6d8ff'); SM = ramp('5a7a80 8fb0a8 cfe3d2')
    g = Ground(23); n = g.n; r = g.r; dark = edge_dark(n, W, HGT, 34, 92); m = road_mask(n, W, HGT, ROAD - 1, 8); moon = n.fbm(W, HGT, 74, 2, 1.3)
    tone = calm(np.floor(2.35 + (n.fbm(W, HGT, 50, 3) - .5) * 2.4 + (n.fbm(W, HGT, 13, 2) - .5) * 1.3 + (moon > .66) * 1.1 - dark * 2.5).astype(int), 2); g.rgb = paint(np.clip(tone, 0, 5), GR)
    c = np.clip(m / ROAD, 0, 1); lane = calm(np.floor(1.1 + c * 1.5 + (n.fbm(W, HGT, 24, 3, .6) - .5) * 2.4 + (moon > .62) * 1.0 + (n.fbm(W, HGT, 7, 2, .5) - .5)).astype(int), 2); g.rgb[m > 0] = paint(np.clip(lane, 1, 5), EA)[m > 0]
    rim = (m > 0) & ((np.roll(m, 1, 0) <= 0) | (np.roll(m, 1, 1) <= 0)); g.rgb[rim] = EA[0]; lip = (m <= 0) & (m > -2.4); g.rgb[lip] = paint(np.clip(tone + 1, 0, 5), GR)[lip]
    for x0, y0 in g.spots(20, lambda x, y: 18 < abs(x - CX) < 40, 26):   # roots
        s = 1 if x0 < CX else -1; X, Y, a = float(x0), float(y0), r.uniform(-.5, .5); L = int(r.integers(20, 44))
        for k in range(L):
            a += r.uniform(-.22, .22); X += s * math.cos(a); Y += math.sin(a) * .7; th = 2 if k < L * .45 else 1
            for q in range(-th, th + 2): g.put(X, Y + q, BK[4] if q == -th else BK[1] if q == th else SH * .5 + EA[1] * .5 if q > th else BK[3])
    for x, y in g.spots(70, lambda x, y: 1 < m[y, x] < 14): g.pebble(x, y, ST[:4], int(r.integers(1, 4)))
    for x, y in g.spots(430, lambda x, y: m[y, x] < -1): t = int(np.clip(tone[y, x], 0, 4)); g.tuft(x, y, GR[max(0, t - 1)], GR[min(5, t + 1)], int(r.integers(0, 3)))
    for x, y in g.spots(150, lambda x, y: -3 < m[y, x] < 1): g.tuft(x, y, GR[1], GR[4], int(r.integers(0, 2)))
    for x, y in g.spots(150, lambda x, y: m[y, x] < 16):   # fallen leaves, rust and plum
        q = [hx('8a5a3c'), hx('6b4350'), hx('a3753f')][int(r.integers(0, 3))]; g.put(x, y, q); g.put(x + 1, y, q); g.put(x + int(r.integers(0, 2)), y - 1, q * .8)
    for x, y in g.spots(26, lambda x, y: m[y, x] < -6, 10):   # tiny glowing caps in the grass
        for _ in range(int(r.integers(2, 5))): a, b = x + int(r.integers(-4, 5)), y + int(r.integers(-3, 4)); g.put(a, b, BL[2]); g.put(a, b + 1, BL[0]); g.put(a - 1, b, BL[1]); g.put(a + 1, b, BL[1])
    S = {}
    for k in range(4):
        q = np.random.default_rng(200 + k); cv = Canvas(124, 158); fx, fy = 62, 144; two = k in (1, 3)
        if two: trunk(cv, q, fx - 22, fy - 7, 15, 104, BK[:5], -6, 3)
        trunk(cv, q, fx + (10 if two else 0), fy, 26 if two else 34, 122, BK, 5 if k % 2 else -5, 6, MO, hole=k == 2)
        crown(cv, q, fx, 30, 46, 21, CR, 34, (5, 8.5))
        for _ in range(7): X = q.uniform(14, 108); Y = 44 + q.uniform(-6, 8); [cv.px(X, Y + z, CR[2 if z < 6 else 1]) for z in range(int(q.integers(6, 15)))]   # hanging moss
        fern(cv, q, fx - 26, fy + 5, GR[1:], 7, 12); fern(cv, q, fx + 30, fy + 5, GR[1:], 7, 11)
        for z in range(3): X = fx + q.uniform(-24, 26); shroom(cv, X, fy + 4, q.integers(3, 6), 6, BL, SM)
        cv.shadow(fx, fy + 1, 40, 9, SH, 130); S[f'e{k}'] = feet(cv, fx, fy)
    q = np.random.default_rng(210); cv = Canvas(84, 50); rock(cv, q, 30, 40, 34, 24, ST, MO); rock(cv, q, 58, 43, 22, 14, ST, MO); fern(cv, q, 12, 44, GR[1:], 7, 12); fern(cv, q, 72, 45, GR[1:], 7, 11); shroom(cv, 44, 46, 6, 9, BL, SM); shroom(cv, 51, 47, 4, 6, BL, SM); halo(cv, 47, 40, 14, BL[2], 60); cv.shadow(40, 42, 36, 7, SH, 120); S['e4'] = feet(cv, 42, 42)
    cv = Canvas(40, 48); lantern(cv, 20, 40, ramp('2a363d 44545a 647873 879a8c b0bfa6'), moss=MO); halo(cv, 20, 17, 17, hx('ffb75a'), 70); cv.shadow(22, 40, 12, 4, SH, 120); S['lantern'] = feet(cv, 20, 40)
    cv = Canvas(56, 46); q = np.random.default_rng(211)
    for x, y, h, w, C in ((26, 38, 17, 18, BL), (40, 40, 10, 12, VI), (13, 40, 8, 10, BL), (33, 42, 4, 6, BL), (47, 42, 4, 6, VI)): shroom(cv, x, y, h, w, C, SM)
    halo(cv, 27, 22, 24, BL[2], 60); cv.shadow(28, 39, 22, 5, SH, 110); S['glow'] = feet(cv, 28, 39)
    cv = Canvas(72, 74); torii(cv, 13, 62, 44, 46, ramp('351a26 552431 7a3440 a04c50')); cv.shadow(18, 62, 9, 3, SH, 120); cv.shadow(58, 62, 9, 3, SH, 120); q = np.random.default_rng(212); [grass(cv, q, x, 65, GR[1:], 4, 7) for x in (12, 20, 50, 60)]; S['torii'] = feet(cv, 36, 62)
    for k in range(6):
        q = np.random.default_rng(220 + k); cv = Canvas(34, 30)
        if k < 2: fern(cv, q, 16, 24, GR[1:], 7, 12 - k * 2)
        elif k < 4: C = BL if k == 2 else VI; shroom(cv, 14, 24, 7, 9, C, SM); shroom(cv, 21, 25, 4, 6, C, SM); halo(cv, 16, 17, 12, C[2], 60)
        else: rock(cv, q, 16, 25, 18 - (k - 4) * 6, 12 - (k - 4) * 3, ST, MO)
        cv.shadow(17, 24, 11, 4, SH, 110); S[f's{k}'] = feet(cv, 17, 24)
    return g, S, dict(edge=['e0', 'e1', 'e4', 'e2', 'e3'], rare=['lantern', 'glow', 'torii', 'glow'], small=['s0', 's1', 's2', 's3', 's4', 's5'], gap=[52, 80], sway=['e0', 'e1', 'e2', 'e3'])


# ================================================================ Kızıl Kanyon: layered walls at sundown, a sandy bed, crooked pines, torn banners
def red_canyon():
    GR = ramp('5b303b 743c41 8d4b46 a55c4c bd7055 d28a63'); EA = ramp('99604b b27654 c98e62 dba673 e9bd87 f4d5a2'); ST = ramp('4d2833 6f3a3d 95533f b9714f d9976a'); SH = hx('32182c')
    WL = ramp('43213a 632b3e 853a40 a64e45 c4684f dc8a63 f0b07f'); TP = ramp('a8604c bf7656 d48f64 e6aa78 f3c592'); NE = ramp('263236 384738 526240 71804a 96a058'); BK = ramp('2b1b28 452a30 64403a 855a48'); DR = ramp('6b4a34 8f6a3f b48c4c d6b264')
    g = Ground(37); n = g.n; r = g.r; dark = edge_dark(n, W, HGT, 40, 100); m = road_mask(n, W, HGT, ROAD + 2, 9)
    h1 = n.fbm(W, HGT, 52, 3); tone = calm(np.floor(3.0 + (h1 - .5) * 2.5 + (n.fbm(W, HGT, 16, 2, .5) - .5) * 1.4 - dark * 2.6).astype(int), 2); g.rgb = paint(np.clip(tone, 0, 5), GR)
    c = np.clip(m / ROAD, 0, 1); wave = np.sin((np.mgrid[0:HGT, 0:W][0] + (n.fbm(W, HGT, 34, 2) - .5) * 26) * 2 * math.pi / 8) * .42   # the wind's ripples (8 rows: the strip repeats)
    lane = calm(np.floor(1.75 + c * 1.6 + (n.fbm(W, HGT, 30, 3, .5) - .5) * 2.0 + wave).astype(int), 1); g.rgb[m > 0] = paint(np.clip(lane, 1, 5), EA)[m > 0]
    soft = (m <= 0) & (m > -3.2); g.rgb[soft] = paint(np.clip(tone + 1, 0, 5), GR)[soft]; edge = (m > 0) & (m < 1.2); g.rgb[edge] = EA[0]
    d = cells(5, 30); where = n.fbm(W, HGT, 60, 2); cr = (d < .62) & (where > .56) & (m < -3); g.rgb[cr] = paint(np.clip(tone - 2, 0, 5), GR)[cr]; hi = np.roll(cr, 1, 0) & ~cr; g.rgb[hi] = paint(np.clip(tone + 1, 0, 5), GR)[hi]
    for x, y in g.spots(120, lambda x, y: m[y, x] < 16): g.pebble(x, y, ST[:4] if m[y, x] < 0 else [EA[0], EA[1], EA[3], EA[5]], int(r.integers(1, 5)))
    for x, y in g.spots(110, lambda x, y: m[y, x] < 0): g.tuft(x, y, DR[0], DR[2], int(r.integers(0, 3)))
    S = {}
    def redpine(cv, q, x, y, h, lean):   # a crooked pine: clouds of needles on a bent trunk
        X, Y = float(x), float(y); pts = []
        for i in range(int(h)):
            t = i / h; X = x + lean * math.sin(t * 2.6) + 2 * math.sin(t * 9); Y = y - i; th = max(1, round(3 * (1 - t * .6)))
            for z in range(-th, th + 1): cv.px(X + z, Y, BK[3 if z == -th else 0 if z == th else 2 if z < 0 else 1])
            if t > .42 and i % 9 == 0: pts.append((X, Y, t))
        for X, Y, t in pts + [(X, Y - 2, 1)]:
            s = 1 if q.random() < .5 else -1; crown(cv, q, X + s * (12 - 9 * t), Y, 13 - 3 * t, 4.2, NE, 9, (3.2, 4.8))
    for k in range(5):
        q = np.random.default_rng(300 + k); cv = Canvas(136, 150); fx, fy = 68, 136; hh = (62, 40, 78, 50, 30)[k]; ww = (92, 80, 74, 96, 84)[k]
        if k in (0, 3): cliff(cv, q, fx - 26, fy - 14, 58, hh + 26, 20, WL[:6], TP[:4]); 
        if k == 2: cliff(cv, q, fx + 26, fy - 12, 52, hh - 26, 18, WL[:6], TP[:4])
        cliff(cv, q, fx, fy, ww, hh, 30, WL, TP)
        if k in (1, 4, 0): redpine(cv, q, fx + (14 if k != 0 else 20), fy - hh - 2, 40 if k == 1 else 34, 9 if k == 1 else -8)
        rock(cv, q, fx - ww * .42, fy + 5, 20, 13, ST); rock(cv, q, fx + ww * .36, fy + 6, 14, 9, ST)
        for _ in range(4): grass(cv, q, fx + q.uniform(-ww / 2, ww / 2), fy + 7, DR, 4, 7)
        cv.shadow(fx + 6, fy + 1, ww * .56, 10, SH, 120); S[f'e{k}'] = feet(cv, fx, fy)
    for k, C in enumerate((ramp('5c1f2c 8a2c36 b63d41 d9605a'), ramp('2a3550 3b4a70 526a94 7a96b8'))): cv = Canvas(30, 72); q = np.random.default_rng(320 + k); banner(cv, 8, 64, 58, C, 9); rock(cv, q, 9, 67, 12, 7, ST); cv.shadow(12, 64, 10, 3, SH, 110); S[f'flag{k}'] = feet(cv, 9, 64)
    cv = Canvas(66, 46); B = ramp('8f7a68 c2ae92 e8dcc0 fbf5e4')   # the ribs of something very large
    for k in range(5):
        x = 12 + k * 10; hh = (15, 23, 27, 24, 17)[k]
        for i in range(34):
            a = math.pi * i / 33; X, Y = x + 5 - math.cos(a) * 2 + math.sin(a) * 4, 38 - math.sin(a * .5 + .02) * hh * (1 if a < 2.2 else .97) - math.sin(a) * 3
            if i < 26: cv.px(X, Y, B[2 if i < 14 else 1]); cv.px(X + 1, Y, B[0]); cv.px(X - 1, Y, B[3]) if i < 9 else None
    for i in range(52): cv.px(7 + i, 38 + round(math.sin(i * .3)), B[2]); cv.px(7 + i, 39 + round(math.sin(i * .3)), B[0])
    cv.shadow(32, 39, 28, 5, SH, 110); S['bones'] = feet(cv, 32, 39)
    cv = Canvas(30, 48); lantern(cv, 15, 40, ramp('50303a 7a4a48 a56a58 cc906e e9bb8e')); cv.shadow(17, 40, 12, 4, SH, 120); S['lantern'] = feet(cv, 15, 40)
    for k in range(6):
        q = np.random.default_rng(330 + k); cv = Canvas(36, 32); fy = 26
        if k < 2: rock(cv, q, 17, fy, (22, 14)[k], (15, 10)[k], ST)
        elif k == 2: [bare(cv, q, 17 + z, fy, -math.pi / 2 + z * .16, 6, .6, DR, None, 3) for z in (-3, 0, 3)]
        elif k == 3: [leafstroke(cv, 17, fy, -math.pi * (.12 + .76 * z / 6), 11, NE[1:], 2) for z in range(7)]
        elif k == 4: grass(cv, q, 17, fy, DR, 8, 12)
        else: rock(cv, q, 13, fy, 12, 8, ST); grass(cv, q, 22, fy, DR, 5, 9)
        cv.shadow(18, fy, 11, 4, SH, 100); S[f's{k}'] = feet(cv, 18, fy)
    return g, S, dict(edge=['e0', 'e1', 'e2', 'e4', 'e3'], rare=['flag0', 'bones', 'lantern', 'flag1', 'flag0'], small=['s0', 's1', 's2', 's3', 's4', 's5'], gap=[50, 74])


# ================================================================ Buz Geçidi: a frozen river between drifts, firs heavy with snow, warm lanterns
def ice_pass():
    GR = ramp('7391bb 8ba7ca a5bfd9 bfd4e6 d6e5f0 edf5f9'); IC = ramp('3d6c98 4f83ab 659bbe 80b4cf a3cddd cde8ee'); NE = ramp('12303f 1b434f 285a61 3a7374 549189'); SN = ramp('7c9bc4 a8c2de d3e3f0 f6fafd'); ST = ramp('34506f 4d6d8c 6f91aa 9ab8c9 c9dde4'); SH = hx('3a5a8c'); CY = ramp('2c6a94 4595b8 6dc0d5 a2e2ea d5f7f7 ffffff')
    g = Ground(41); n = g.n; r = g.r; dark = edge_dark(n, W, HGT, 44, 106); m = road_mask(n, W, HGT, ROAD, 10)
    hgt = n.fbm(W, HGT, 54, 3) * 26 + n.fbm(W, HGT, 20, 2) * 6; gx, gy = hgt - np.roll(hgt, 1, 1), hgt - np.roll(hgt, 1, 0); lit = -(gx * .7 + gy * 1.0)   # drifts, modelled by the light
    tone = calm(np.floor(3.55 + np.clip(lit * -1.0, -1.7, 1.5) - dark * 1.7).astype(int), 2); g.rgb = paint(np.clip(tone, 0, 5), GR)
    deep = n.fbm(W, HGT, 30, 3, 1.5); ice = calm(np.floor(2.0 + (deep - .5) * 3.0 + (np.clip(m / ROAD, 0, 1) - .5) * .8).astype(int), 2); g.rgb[m > 0] = paint(np.clip(ice, 0, 4), IC)[m > 0]
    d = cells(9, 40) + (n.fbm(W, HGT, 8, 2) - .5) * 1.2; crk = (d < .55) & (m > 1) & (n.fbm(W, HGT, 44, 2) > .4); g.rgb[crk] = IC[5]; low = np.roll(crk, 1, 0) & ~crk & (m > 1); g.rgb[low] = paint(np.clip(ice - 1, 0, 4), IC)[low]
    glint = (np.abs(((np.mgrid[0:HGT, 0:W][1] + np.mgrid[0:HGT, 0:W][0]) % 64) - 20 - n.fbm(W, HGT, 40, 2) * 12) < 1.6) & (m > 4) & (deep > .5); g.rgb[glint] = IC[4]
    bank = (m > 0) & (m < 1.6); g.rgb[bank] = IC[0]; lip = (m <= 0) & (m > -2.6); g.rgb[lip] = GR[5]; under = (m <= -2.6) & (m > -4); g.rgb[under] = paint(np.clip(tone - 1, 0, 5), GR)[under]
    for x, y in g.spots(46, lambda x, y: 0 < m[y, x] < 24):   # snow blown over the ice
        w, h = int(r.integers(3, 9)), int(r.integers(1, 3)); [g.put(x + i, y + j, GR[4] if j < h - 1 or h == 1 else GR[2]) for j in range(h) for i in range(-w + j * 2, w - j * 2)]
    for x, y in g.spots(60, lambda x, y: m[y, x] < -5): g.pebble(x, y, ST[:4], int(r.integers(1, 4))) if r.random() < .5 else [g.put(x + i, y + (abs(i) > 1), GR[5]) for i in range(-2, 3)]
    for x, y in g.spots(60, lambda x, y: m[y, x] < -4): g.tuft(x, y, ST[2], hx('8fb0a8'), int(r.integers(0, 3)))
    for y in range(6, HGT, 13): [g.put(CX + 6 + 5 * math.sin(y * .05) + s * 3 + i, y + (6 if s > 0 else 0) + j, IC[1]) for s in (-1, 1) for i in (0, 1) for j in (0, 1, 2)] if (y // 80) % 2 else None   # somebody walked here
    S = {}
    for k in range(4):
        q = np.random.default_rng(400 + k); cv = Canvas(104, 150); fx, fy = 52, 136
        for x, dy, h, w in (((-20, -9, 84, 40), (18, -6, 76, 38), (0, 2, 108, 50)), ((14, -10, 98, 46), (-14, 0, 88, 44)), ((-18, -4, 70, 36), (12, 1, 112, 52)), ((-22, -8, 92, 42), (4, -5, 80, 40), (24, 1, 66, 34)))[k]: pine(cv, q, fx + x, fy + dy, h, w, NE, SN)
        for x in (-30, -8, 20, 34): rock(cv, q, fx + x, fy + 7, q.uniform(18, 30), 9, SN, cap=SN[2:])
        cv.shadow(fx + 6, fy + 2, 42, 9, SH, 105); S[f'e{k}'] = feet(cv, fx, fy)
    q = np.random.default_rng(410); cv = Canvas(110, 116); fx, fy = 55, 104; cliff(cv, q, fx, fy, 80, 44, 26, ramp('3a6291 4c7aa8 659abf 86b7d2 b2d6e4 e2f1f6'), SN, 1.0, .12); [shard(cv, fx + x, fy - 44 + y, w, h, CY, l) for x, y, w, h, l in ((-16, 2, 9, 30, -4), (10, 0, 8, 24, 5), (-4, 5, 12, 42, 1))]; [rock(cv, q, fx + x, fy + 6, 22, 9, SN, cap=SN[2:]) for x in (-34, 30)]; cv.shadow(fx + 6, fy + 1, 46, 9, SH, 105); S['e4'] = feet(cv, fx, fy)
    cv = Canvas(66, 66); [shard(cv, 32 + x, 56 + y, w, h, CY, l) for x, y, w, h, l in ((-14, -3, 9, 26, -6), (14, -2, 9, 30, 7), (-4, -1, 13, 46, -2), (6, 2, 9, 24, 3), (-10, 3, 7, 14, -3))]; halo(cv, 32, 36, 26, CY[3], 62); rock(cv, np.random.default_rng(411), 32, 61, 40, 9, SN, cap=SN[2:]); cv.shadow(34, 56, 26, 6, SH, 105); S['gem'] = feet(cv, 32, 56)
    cv = Canvas(40, 50); lantern(cv, 20, 42, ramp('3b5674 57799a 82a5bd b0cbd8 dcebf0')); q = np.random.default_rng(412)
    for i in range(-10, 11): cv.px(20 + i, 42 - 31 + round(abs(i) * .42), SN[3]); cv.px(20 + i, 42 - 30 + round(abs(i) * .42), SN[2])
    for i in range(-2, 3): cv.px(20 + i, 42 - 35 + (abs(i) > 1), SN[3])
    halo(cv, 20, 19, 18, hx('ffc27a'), 78); rock(cv, q, 20, 46, 22, 7, SN, cap=SN[2:]); cv.shadow(22, 42, 13, 4, SH, 105); S['lantern'] = feet(cv, 20, 42)
    cv = Canvas(72, 76); torii(cv, 13, 64, 44, 48, ramp('6e2230 a63640 d44c50 f08070'))
    for i in range(-5, 49): c = abs(i - 21.5) / 27; up = round(3 * c ** 2.4); [cv.px(13 + i, 64 - 48 - up - z, SN[3 if z else 2]) for z in range(1 + (math.sin(i * .5) > -.4) + (math.sin(i * .23) > .3))]
    q = np.random.default_rng(413); [rock(cv, q, x, 68, 18, 7, SN, cap=SN[2:]) for x in (17, 56)]; cv.shadow(18, 64, 9, 3, SH, 105); cv.shadow(58, 64, 9, 3, SH, 105); S['torii'] = feet(cv, 36, 64)
    cv = Canvas(30, 34)   # a snow ninja
    for cy, rad in ((23, 8), (12, 6)): blob(cv, np.random.default_rng(3), 15, cy, rad, SN, .2, .92)
    for i in range(-6, 7): cv.px(15 + i, 10, hx('d5434d')); cv.px(15 + i, 11, hx('8f2732')) if i > 0 else None
    for i, j in ((7, 10), (8, 11), (9, 11), (8, 9), (9, 8)): cv.px(15 + i, j, hx('b8323f'))
    for i in (-3, 2): cv.px(15 + i, 13, hx('1c2a44')); cv.px(16 + i, 13, hx('1c2a44'))
    cv.shadow(17, 29, 10, 3, SH, 105); S['snowman'] = feet(cv, 15, 29)
    for k in range(6):
        q = np.random.default_rng(420 + k); cv = Canvas(36, 40); fy = 33
        if k == 0: pine(cv, q, 17, fy, 30, 20, NE, SN)
        elif k in (1, 2): rock(cv, q, 17, fy, (22, 14)[k - 1], (14, 10)[k - 1], ST, cap=SN[1:])
        elif k == 3: [shard(cv, 17 + x, fy + y, w, h, CY, l) for x, y, w, h, l in ((-5, 0, 5, 11, -2), (4, 0, 5, 13, 2), (0, 1, 7, 19, 0))]; halo(cv, 17, 24, 12, CY[3], 60)
        elif k == 4: rock(cv, q, 17, fy, 26, 8, SN, cap=SN[2:])
        else: grass(cv, q, 17, fy, ramp('5f86a0 86a9b8 b5cfd2 e2eeea'), 7, 9)
        cv.shadow(18, fy, 11, 4, SH, 95); S[f's{k}'] = feet(cv, 18, fy)
    return g, S, dict(edge=['e0', 'e2', 'e4', 'e1', 'e3'], rare=['lantern', 'gem', 'torii', 'snowman', 'lantern'], small=['s0', 's1', 's2', 's3', 's4', 's5'], gap=[38, 58])


# ================================================================ Kül Diyarı: black columns over rivers of fire, burnt trees, ash underfoot
def ash_lands():
    GR = ramp('1d1823 2a2330 3a303c 4c3f49 605156 786761'); EA = ramp('332d36 453e46 5a5055 70645f 8a7b6e a69480'); BA = ramp('1a1520 2a2230 3f3342 584855 77656c 9c8a84'); BU = ramp('0d0a0f 19141a 2a222a 41353c'); FI = ramp('5a1a1e a3301f e25a24 ff9a35 ffd267 fff3b8'); OB = ramp('110e1b 231c37 392e57 594980 8878ae c9bde5'); SH = hx('08050a'); BN = ramp('6d6259 a3978a d2c8b6 f1ebdc')
    g = Ground(53); n = g.n; r = g.r; dark = edge_dark(n, W, HGT, 40, 98); m = road_mask(n, W, HGT, ROAD + 1, 8)
    tone = calm(np.floor(2.9 + (n.fbm(W, HGT, 46, 3) - .5) * 2.7 + (n.fbm(W, HGT, 12, 2) - .5) * 1.3 - dark * 2.2).astype(int), 2); g.rgb = paint(np.clip(tone, 0, 5), GR)
    c = np.clip(m / ROAD, 0, 1); lane = calm(np.floor(1.5 + c * 1.4 + (n.fbm(W, HGT, 26, 3, .6) - .5) * 2.5 + (n.fbm(W, HGT, 7, 2, .5) - .5)).astype(int), 2); g.rgb[m > 0] = paint(np.clip(lane, 1, 5), EA)[m > 0]
    e = (m > 0) & ((np.roll(m, 1, 0) <= 0) | (np.roll(m, 1, 1) <= 0)); g.rgb[e] = EA[0]
    d = cells(13, 62, 34); wide = np.clip((n.fbm(W, HGT, 64, 2) - .36) * 9, 0, 3.4) * np.clip((-m - 4) / 14, 0, 1) * (.75 + .5 * n.fbm(W, HGT, 18, 2)); g.hot = np.zeros((HGT, W))   # width of the river at each place, 0 where there is none
    crust = (d < wide * 1.25 + 1.4) & (wide > .12); g.rgb[crust] = GR[0]
    for lim, k in ((1.12, 0), (.86, 1), (.64, 2), (.42, 3), (.2, 4)): q = d < wide * lim; g.rgb[q] = FI[k]; g.hot[q] = k + 1
    for x, y in g.spots(110, lambda x, y: m[y, x] < 17 and g.hot[y, x] == 0): g.pebble(x, y, [GR[0], BA[2], BA[4], BA[5]], int(r.integers(1, 4)))
    for x, y in g.spots(90, lambda x, y: g.hot[y, x] == 0): g.put(x, y, hx('8d8278')); g.put(x + 1, y, hx('6f6560'))
    for x, y in g.spots(46, lambda x, y: m[y, x] < 0 and g.hot[y, x] == 0): g.put(x, y, FI[3]); g.put(x + 1, y, FI[2]); g.put(x, y + 1, FI[1])
    S = {}
    def columns(cv, q, x, base, cols, glow=True):   # basalt: six-sided pillars packed together, lit from the fire below
        for dx, dy, w, h in cols:
            hw = w / 2; X = x + dx; y1 = base + dy; y0 = y1 - h
            for i in range(int(-hw), int(hw) + 1):
                u = i / hw; cap = 3.2 * (1 - max(0, abs(u) - .4) / .6); f = 0 if u < -.34 else 1 if u < .36 else 2
                for y in range(int(y0 - cap), int(y0 + cap) + 1): cv.px(X + i, y, BA[5 if (y - y0) + i * .15 < -.6 else 4])
                for y in range(int(y0 + cap) + 1, int(y1 + cap) + 1):
                    k = (3, 2, 1)[f] - (1 if (y - int(y0)) % 13 == 0 else 0) + (1 if (y - int(y0)) % 13 == 1 and f < 2 else 0); col = BA[max(0, k)]; t = (y1 + cap - y) / 26
                    if glow and t < 1 and f > 0: col = col * (.42 + .58 * t) + FI[1 if f == 1 else 2] * (.58 - .58 * t)
                    cv.px(X + i, y, col)
                if i == int(-hw * .34) or i == int(hw * .36): [cv.px(X + i, y, BA[0]) for y in range(int(y0 + cap) + 1, int(y1 + cap))]
    SETS = [((-26, -10, 15, 70), (-10, -13, 16, 92), (8, -11, 15, 80), (24, -8, 14, 54), (-18, -2, 15, 46), (-1, -1, 17, 62), (16, 0, 15, 38), (30, 2, 12, 22)), ((-20, -8, 15, 48), (-4, -10, 16, 66), (13, -8, 15, 52), (-12, 0, 16, 28), (5, 1, 15, 38), (21, 2, 13, 18)), ((-28, -9, 14, 58), (-12, -12, 15, 78), (4, -12, 16, 100), (20, -9, 15, 84), (-20, -1, 15, 34), (-3, 0, 16, 50), (13, 1, 15, 64), (28, 1, 13, 32))]
    for k in range(3): cv = Canvas(110, 136); fx, fy = 55, 122; columns(cv, r, fx, fy, SETS[k]); q = np.random.default_rng(500 + k); [rock(cv, q, fx + x, fy + 8, 15, 9, BA) for x in (-36, 36)]; cv.shadow(fx, fy + 3, 44, 9, SH, 140); S[f'e{k}'] = feet(cv, fx, fy)
    for k in range(2):
        q = np.random.default_rng(510 + k); cv = Canvas(120, 140); fx, fy = 60, 126
        bare(cv, q, fx, fy, -math.pi / 2 + (.12 if k else -.1), 34, 5.2, BU, FI[2:5]); [bare(cv, q, fx + x, fy + 1, a, 10, 2.6, BU, None, 4) for x, a in ((-3, -math.pi * .97), (3, -.1), (-1, math.pi * .8))]
        [rock(cv, q, fx + x, fy + 7, w, 10, BA) for x, w in ((-22, 20), (20, 16))]; [cv.px(fx + q.uniform(-26, 26), fy + q.uniform(2, 8), FI[int(q.integers(2, 5))]) for _ in range(14)]; cv.shadow(fx + 4, fy + 1, 32, 8, SH, 130); S[f'e{3 + k}'] = feet(cv, fx, fy)
    cv = Canvas(66, 66); [shard(cv, 32 + x, 56 + y, w, h, OB, l) for x, y, w, h, l in ((-14, -3, 9, 28, -7), (14, -2, 9, 24, 7), (-4, -1, 13, 44, -2), (6, 2, 9, 30, 4), (-9, 3, 7, 13, -3))]; halo(cv, 32, 40, 22, hx('8a5fc8'), 60); cv.shadow(34, 56, 24, 6, SH, 130); S['glass'] = feet(cv, 32, 56)
    cv = Canvas(72, 74); torii(cv, 13, 62, 44, 46, ramp('1a1016 2e1a20 4a262a 6e3632')); q = np.random.default_rng(520)
    for _ in range(30): x = int(q.integers(8, 62)); ys = np.nonzero(cv.a[:, x, 3] > 200)[0]; cv.px(x, ys[0] + (q.random() < .5), FI[int(q.integers(2, 5))]) if len(ys) else None
    halo(cv, 36, 18, 28, hx('ff7a2e'), 46); cv.shadow(18, 62, 9, 3, SH, 130); cv.shadow(58, 62, 9, 3, SH, 130); S['torii'] = feet(cv, 36, 62)
    cv = Canvas(40, 48); lantern(cv, 20, 40, ramp('1e1922 352c38 51444f 71606a 978581'), 'ff8a3a'); halo(cv, 20, 17, 18, hx('ff7a2e'), 84); cv.shadow(22, 40, 12, 4, SH, 130); S['lantern'] = feet(cv, 20, 40)
    def skull(cv, x, y): cv.rows(x - 5, y - 10, ['..hhhh...', '.hhhbbbm.', 'hhbbbbbmm', 'hkkbbkkmm', 'hkkbbkkmd', 'hbbkbbbmd', '.bbbbbmd.', '..bkbkb..', '..b.b.b..'], {'h': BN[3], 'b': BN[2], 'm': BN[1], 'd': BN[0], 'k': SH})
    cv = Canvas(44, 34); skull(cv, 14, 26); skull(cv, 29, 27); skull(cv, 22, 20); cv.shadow(22, 26, 18, 5, SH, 130); S['skulls'] = feet(cv, 22, 26)
    for k in range(6):
        q = np.random.default_rng(530 + k); cv = Canvas(36, 36); fy = 29
        if k < 2: rock(cv, q, 17, fy, (22, 14)[k], (15, 10)[k], BA)
        elif k == 2: columns(cv, q, 17, fy, ((-6, -2, 9, 14), (3, -3, 9, 20), (-1, 1, 9, 8)))
        elif k == 3: [shard(cv, 17 + x, fy + y, w, h, OB, l) for x, y, w, h, l in ((-5, 0, 5, 10, -2), (4, 0, 5, 13, 2), (0, 1, 7, 18, 0))]
        elif k == 4: bare(cv, q, 17, fy, -math.pi / 2, 9, 2, BU, FI[2:4], 3)
        else: skull(cv, 17, fy)
        cv.shadow(18, fy, 11, 4, SH, 120); S[f's{k}'] = feet(cv, 18, fy)
    return g, S, dict(edge=['e0', 'e3', 'e1', 'e4', 'e2'], rare=['lantern', 'glass', 'skulls', 'torii', 'glass'], small=['s0', 's1', 's2', 's3', 's4', 's5'], gap=[46, 68])


REGIONS = {'forest': bamboo_valley, 'grass': dark_forest, 'sand': red_canyon, 'snow': ice_pass, 'ash': ash_lands}


# ---------------------------------------------------------------- the air of each region: one see-through tile (repeats both ways)
def tnoise(r, w, h, nx, ny):
    g = r.random((ny, nx)); y, x = np.mgrid[0:h, 0:w]; fx, fy = x * nx / w, y * ny / h; ix, iy = fx.astype(int), fy.astype(int); tx, ty = fx - ix, fy - iy; tx, ty = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)
    a, b, c, d = g[iy % ny, ix % nx], g[iy % ny, (ix + 1) % nx], g[(iy + 1) % ny, ix % nx], g[(iy + 1) % ny, (ix + 1) % nx]; return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty
def steps(v, col, top, n):   # n flat steps of see-through colour with a dithered edge between them
    h, w = v.shape; B = np.array(((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))) / 16.0; k = np.floor(np.clip(v, 0, 1) * n + np.tile(B, (h // 4 + 1, w // 4 + 1))[:h, :w] * .55); o = np.zeros((h, w, 4), np.uint8); o[..., :3] = hx(col); o[..., 3] = (np.clip(k / n, 0, 1) * 255 * top).astype(np.uint8); return Image.fromarray(o, 'RGBA')
def air(name):
    r = np.random.default_rng(77)
    if name == 'forest':   # shafts of morning light between the stalks
        w, h = 128, 256; y, x = np.mgrid[0:h, 0:w]; u = (x + y // 2) % w; line = tnoise(r, w, 1, 9, 1)[0] * .7 + tnoise(r, w, 1, 21, 1)[0] * .3; v = np.clip((line[u] - .47) * 3.4, 0, 1) * (.5 + .5 * tnoise(r, w, h, 2, 4)); return steps(v, 'fff2c0', .3, 5)
    w, h = 256, 128; v = tnoise(r, w, h, 3, 4) * .5 + tnoise(r, w, h, 7, 9) * .32 + tnoise(r, w, h, 15, 18) * .18
    if name == 'grass': return steps((v - .47) * 3.4, '9fd0d8', .17, 5)
    if name == 'sand': v = tnoise(r, w, h, 2, 16) * .6 + tnoise(r, w, h, 5, 30) * .4; return steps((v - .56) * 3.6, 'ffd9a0', .16, 4)
    if name == 'snow': return steps((v - .5) * 3.4, 'ffffff', .24, 5)
    if name == 'blossom': return steps((v - .53) * 3.4, 'ffd3e2', .2, 4)
    if name == 'coast': v = tnoise(r, w, h, 2, 9) * .6 + tnoise(r, w, h, 6, 20) * .4; return steps((v - .58) * 3.6, 'f2fffa', .16, 4)
    if name == 'town': return steps((v - .5) * 3.2, '8c8fe0', .17, 5)
    if name == 'swamp': return steps((v - .48) * 3.2, '9fd86a', .18, 5)
    if name == 'sky': v = tnoise(r, w, h, 2, 7) * .6 + tnoise(r, w, h, 5, 14) * .4; return steps((v - .54) * 3.6, 'ffffff', .3, 5)
    return steps((v - .5) * 3.2, '7a6470', .2, 5)


def pack(S):   # shelves, tallest first
    items = []
    for k, cv in S.items():
        im, b = cv.trimmed(); foot = cv.h - 0   # where its feet are: the row the shadow is centred on
        items.append((k, im, b))
    items.sort(key=lambda t: -t[1].height); WW = 512; x = y = 0; sh = 0; pos = {}
    for k, im, b in items:
        if x + im.width + 1 > WW: x = 0; y += sh + 1; sh = 0
        pos[k] = (x, y, im, b); x += im.width + 1; sh = max(sh, im.height)
    return WW, y + sh, pos


def main():
    args = sys.argv[1:]; prev = None
    import world_new; REGIONS.update(world_new.REGIONS)   # the later regions, in a file of their own
    if '--preview' in args: i = args.index('--preview'); prev = args[i + 1]; del args[i:i + 2]
    js = os.path.join(G, 'assets', 'world.js'); data = {}
    if os.path.exists(js): data = json.loads(open(js, encoding='utf8').read()[len('window.WORLD='):].rstrip().rstrip(';'))
    for name in args or REGIONS:
        g, S, sets = REGIONS[name](); w, h, pos = pack(S); sheet = Image.new('RGBA', (w, h)); fr = {}
        for k, (x, y, im, b) in pos.items(): sheet.paste(im, (x, y)); fr[k] = [x, y, im.width, im.height, round(S[k].foot[0] - b[0]) if hasattr(S[k], 'foot') else im.width // 2, round((S[k].foot[1] if hasattr(S[k], 'foot') else S[k].h - 5) - b[1])]
        sheet.save(os.path.join(OUT, name + '.png'), optimize=True); gi = g.image().quantize(64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE); gi.save(os.path.join(OUT, name + '_ground.png'), optimize=True)
        if hasattr(g, 'hot'):   # rivers of fire: their light as a picture of its own, breathing over the ground (game.js)
            hot = Image.fromarray((np.clip(g.hot - 1, 0, 5) / 5 * 255).astype(np.uint8)); big = Image.new('L', (W, HGT * 3)); [big.paste(hot, (0, HGT * i)) for i in range(3)]
            soft = np.asarray(big.filter(ImageFilter.GaussianBlur(5)), float)[HGT:2 * HGT] / 255 * 2.6; core = np.asarray(hot, float) / 255; al = np.clip(np.floor(np.clip(soft, 0, 1) * 6) / 6 * .8 + core * .5, 0, 1)
            gl = np.zeros((HGT, W, 4), np.uint8); gl[..., 0] = 255; gl[..., 1] = (110 + 90 * core).astype(np.uint8); gl[..., 2] = (30 + 60 * core).astype(np.uint8); gl[..., 3] = (al * 200).astype(np.uint8)
            Image.fromarray(gl, 'RGBA').save(os.path.join(OUT, name + '_glow.png'), optimize=True); sets['glow'] = 1
        if hasattr(g, 'shine'): Image.fromarray(g.shine, 'RGBA').save(os.path.join(OUT, name + '_glow.png'), optimize=True); sets['glow'] = 1   # light on water, pools of lamplight
        air(name).save(os.path.join(OUT, name + '_air.png'), optimize=True)
        data[name] = dict(frames=fr, **sets); print(name, 'sheet', sheet.size, os.path.getsize(os.path.join(OUT, name + '.png')), 'ground', os.path.getsize(os.path.join(OUT, name + '_ground.png')))
        if prev: g.image().save(os.path.join(prev, name + '_g.png')); sheet.save(os.path.join(prev, name + '_s.png'))
    data['_'] = {'w': W, 'h': HGT, 'cx': CX, 'v': int(os.path.getsize(os.path.join(OUT, sorted(os.listdir(OUT))[0]))) + sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))}
    open(js, 'w', encoding='utf8', newline='\n').write('window.WORLD=' + json.dumps(data, separators=(',', ':')) + ';\n')


if __name__ == '__main__': main()

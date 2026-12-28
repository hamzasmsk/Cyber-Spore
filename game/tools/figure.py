# A small sculptor for pixel art figures: round bodies, tubes and plates lit from the upper left, painted in the few flat
# tones of a ramp, with a dark line where one part lies over another and an ink line round the whole. Used by
# tools/build_bosses.py; one art pixel is one image pixel, so nothing is ever scaled.
import math
import numpy as np
from PIL import Image
INK = np.array((0x14, 0x1b, 0x1b), float)
LIGHT = np.array((-.46, -.66, .595))
CUT = {1: [], 2: [.2], 3: [.02, .66], 4: [-.2, .3, .84], 5: [-.3, .1, .62, .93], 6: [-.42, -.08, .3, .7, .95]}


def hx(s): return np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], float)
def ramp(s): return [hx(c) for c in s.split()]


def spline(pts, n=60):   # a soft line through points
    P = [np.array(p, float) for p in pts]
    if len(P) == 2: return np.array([P[0] + (P[1] - P[0]) * i / (n - 1) for i in range(n)])
    P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; out = []; seg = len(P) - 3
    for i in range(n):
        t = i / (n - 1) * seg; k = min(int(t), seg - 1); u = t - k; a, b, c, d = P[k:k + 4]
        out.append(.5 * ((2 * b) + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u ** 3))
    return np.array(out)


class Fig:
    def __init__(s, w, h):
        s.w, s.h = w, h; s.c = np.zeros((h, w, 3)); s.a = np.zeros((h, w), bool); y, x = np.mgrid[0:h, 0:w]; s.x, s.y = x + .5, y + .5; s.straight()
    def straight(s): s.cs, s.sn, s.ox, s.oy, s.dx, s.dy, s.deg = 1, 0, 0, 0, 0, 0, 0
    def turn(s, deg, px, py, dx=0, dy=0): r = math.radians(deg); s.cs, s.sn, s.ox, s.oy, s.dx, s.dy, s.deg = math.cos(r), math.sin(r), px, py, dx, dy, deg   # everything drawn after this leans round (px, py)
    def at(s, x, y): X, Y = x - s.ox, y - s.oy; return s.ox + X * s.cs - Y * s.sn + s.dx, s.oy + X * s.sn + Y * s.cs + s.dy

    def lay(s, m, col, edge=.4):   # put a part on top: its colours where m holds, a dark line on what lies under its rim
        if edge is not None:
            d = np.zeros_like(m); d[1:] |= m[:-1]; d[:-1] |= m[1:]; d[:, 1:] |= m[:, :-1]; d[:, :-1] |= m[:, 1:]; r = d & ~m & s.a; s.c[r] = s.c[r] * edge + INK * (.92 - edge) * .55
        s.c[m] = col[m]; s.a |= m

    def tone(s, dot, R, bias=0):
        n = len(R); k = np.zeros(dot.shape, int)
        for c in CUT[n]: k += (dot + bias) > c
        return np.stack(R)[np.clip(k, 0, n - 1)]

    def ball(s, cx, cy, rx, ry, R, deg=0, bias=0, edge=.4, pat=None, cut=None, flat=1.0):   # pat(u, v) -> tone shift, cut(u, v) -> False where nothing is drawn; u, v in -1..1
        cx, cy = s.at(cx, cy); r = math.radians(deg + s.deg); X, Y = s.x - cx, s.y - cy; u, v = (X * math.cos(r) + Y * math.sin(r)) / rx, (-X * math.sin(r) + Y * math.cos(r)) / ry; q = u * u + v * v; m = q <= 1
        if cut is not None: m &= cut(u, v)
        z = np.sqrt(np.clip(1 - q, 0, 1)); a, b = X / rx, Y / ry; ln = np.sqrt(np.clip(a * a + b * b, 1e-6, None)); w = np.sqrt(np.clip(q, 0, 1)); dot = (a / ln * w * LIGHT[0] + b / ln * w * LIGHT[1]) * flat + z * LIGHT[2]
        if pat is not None: dot = dot + pat(u, v)
        s.lay(m, s.tone(dot, R, bias), edge); return m

    def tube(s, pts, r0, r1, R, bias=0, edge=.4, pat=None, mid=None, n=70):   # a tapering tube along points; mid = radius half way; pat(t, w) -> tone shift or (mask, ramp)
        P = spline([s.at(*p) for p in pts], n); T = np.gradient(P, axis=0); T /= np.maximum(1e-6, np.hypot(T[:, 0], T[:, 1]))[:, None]; t = np.linspace(0, 1, n)
        rad = (r0 + (r1 - r0) * t) if mid is None else np.where(t < .5, r0 + (mid - r0) * np.sin(t * math.pi), r1 + (mid - r1) * np.sin(t * math.pi))
        x0, x1 = int(max(0, P[:, 0].min() - max(r0, r1, mid or 0) - 2)), int(min(s.w, P[:, 0].max() + max(r0, r1, mid or 0) + 3)); y0, y1 = int(max(0, P[:, 1].min() - max(r0, r1, mid or 0) - 2)), int(min(s.h, P[:, 1].max() + max(r0, r1, mid or 0) + 3))
        if x1 <= x0 or y1 <= y0: return None
        X, Y = s.x[y0:y1, x0:x1], s.y[y0:y1, x0:x1]; D = np.hypot(X[..., None] - P[:, 0], Y[..., None] - P[:, 1]) / np.maximum(.35, rad); k = D.argmin(-1); d = np.take_along_axis(D, k[..., None], -1)[..., 0]
        nx, ny = -T[k, 1], T[k, 0]; w = ((X - P[k, 0]) * nx + (Y - P[k, 1]) * ny) / np.maximum(.35, rad[k]); z = np.sqrt(np.clip(1 - np.clip(w, -1, 1) ** 2, 0, 1)); dot = np.clip(w, -1, 1) * (nx * LIGHT[0] + ny * LIGHT[1]) + z * LIGHT[2] + .05
        m = np.zeros((s.h, s.w), bool); m[y0:y1, x0:x1] = d <= 1; col = np.zeros((s.h, s.w, 3)); sub = s.tone(dot + (pat(t[k], w) if pat is not None and not isinstance(pat, tuple) else 0), R, bias)
        if isinstance(pat, tuple):   # another ramp where pat[0](t, w) holds
            q = pat[0](t[k], w); alt = s.tone(dot, pat[1], bias); sub = np.where(q[..., None], alt, sub)
        col[y0:y1, x0:x1] = sub; s.lay(m, col, edge); s.P = spline(pts, n); return m

    def plate(s, pts, R, k=1, edge=.4, lit=True, grad=0):   # a flat piece with straight sides: tone k, a lighter upper left edge, a darker lower right one
        Q = [s.at(*p) for p in pts]; m = np.zeros((s.h, s.w), bool); j = len(Q) - 1
        for i in range(len(Q)):
            (x0, y0), (x1, y1) = Q[i], Q[j]; c = (y0 > s.y) != (y1 > s.y); m ^= c & (s.x < (x1 - x0) * (s.y - y0) / ((y1 - y0) if abs(y1 - y0) > 1e-9 else 1e-9) + x0); j = i
        K = np.full((s.h, s.w), k)
        if grad: ys = [q[1] for q in Q]; K = K + np.floor((.5 - (s.y - min(ys)) / max(1, max(ys) - min(ys))) * grad + .5).astype(int)
        if lit: up = m & ~(np.roll(m, 1, 0) & np.roll(m, 1, 1)); dn = m & ~(np.roll(m, -1, 0) & np.roll(m, -1, 1)); K = K + up * 1 - (dn & ~up) * 1
        s.lay(m, np.stack(R)[np.clip(K, 0, len(R) - 1)], edge); return m

    def dot(s, x, y, c, w=1, h=1):
        x, y = s.at(x, y); x, y = int(round(x)), int(round(y)); s.c[max(0, y):y + h, max(0, x):x + w] = c; s.a[max(0, y):y + h, max(0, x):x + w] = True
    def line(s, pts, c, n=40, w=1):
        for X, Y in spline([s.at(*p) for p in pts], n):
            x, y = int(X), int(Y)
            if 0 <= x < s.w and 0 <= y < s.h: s.c[y:y + w, x:x + w] = c; s.a[y:y + w, x:x + w] = True
    def rows(s, x, y, art, pal, flip=False):   # a small thing drawn by hand, one letter per colour; '_' rubs out
        x, y = s.at(x, y); x, y = int(round(x)), int(round(y))
        for j, r in enumerate(art):
            for i, ch in enumerate(r[::-1] if flip else r):
                if 0 <= x + i < s.w and 0 <= y + j < s.h:
                    if ch in pal: s.c[y + j, x + i] = pal[ch]; s.a[y + j, x + i] = True
                    elif ch == '_': s.a[y + j, x + i] = False
    def tint(s, m, c, k): s.c[m] = s.c[m] * (1 - k) + np.asarray(c) * k
    def image(s, ink=True):
        c, a = s.c.copy(), s.a.copy()
        if ink: d = np.zeros_like(a); d[1:] |= a[:-1]; d[:-1] |= a[1:]; d[:, 1:] |= a[:, :-1]; d[:, :-1] |= a[:, 1:]; r = d & ~a; c[r] = INK; a |= r
        return Image.fromarray(np.dstack([c.clip(0, 255).round().astype(np.uint8), (a * 255).astype(np.uint8)]), 'RGBA')

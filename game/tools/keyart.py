# The announcement pictures for Google Play (promotional content): dawn above the clouds. The captain carries the Şafak
# Feneri on a pole, the three ninjas of 1.1.0 stand by him, the Sky Dragon has come up behind them and other guardians
# look over the clouds. No words, no logo, no frame (Google's rule); what matters stays inside the safe zone: 15% from
# above, 20% from below, 10% from the sides.
# Everything is drawn on one grid, 4 pixels each, never scaled: 480 x 270 for the wide picture, 270 x 270 for the square.
#   py tools/keyart.py [folder]      writes promo-wide.png (1920x1080) and promo-square.png (1080x1080)
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw
import build_icon as I
import build_bosses as B
import build_world as BW
from build_world import Canvas, Noise, calm, crown
from figure import CUT, Fig, INK, LIGHT, hx, ramp, spline
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); H = I.H; S, C, PI = math.sin, math.cos, math.pi
WORLD = Image.open(os.path.join(G, 'assets/world/sky.png')).convert('RGBA')

DAWN = ramp('43408a 5f4f9c 8a5fa6 b76f9f e0848c f6a277 fdc27a ffdc8e fff0bc')
FAR = ramp('c9748c dd8a90 ee9f94 f9b89c ffd0aa ffe4bf'); MID = ramp('a06c9e b880aa d197b2 eab3b8 fbd0c0 ffe9d4'); NEAR = ramp('8a7cb8 a596ca c3b3da e0cfe6 f6e4ec fffaf4')
LAMP = hx('ffd884')


# ---------------------------------------------------------------- the air
def heaven(w, h, sun):   # flat tones from the night above to the light over the clouds, their borders ragged; the sun in rings
    n = Noise(41); y, x = np.mgrid[0:h, 0:w]; t = (y / h) * 1.62 * (len(DAWN) - 1) + (n.fbm(w, h, 40, 3, .3) - .5) * 1.7
    k = calm(np.clip(np.floor(t), 0, len(DAWN) - 1).astype(int), 2); im = np.stack(DAWN)[k].astype(float); cx, cy, r = sun; d = np.hypot(x + .5 - cx, y + .5 - cy)
    for R, a, c in ((r + 58, .10, 'ff9a7c'), (r + 36, .17, 'ffb078'), (r + 18, .34, 'ffc884'), (r + 7, .5, 'ffe096')): q = d < R; im[q] = im[q] * (1 - a) + hx(c) * a
    im[d < r] = hx('ffe89c'); im[(d < r) & (np.hypot(x + .5 - cx - 7, y + .5 - cy - 8) < r)] = hx('ffdb7c'); im[(d < r) & (d > r - 1.6)] = hx('fff6cc')
    r_ = np.random.default_rng(5)
    for _ in range(46):   # the last stars
        X, Y = int(r_.integers(0, w)), int(r_.integers(0, int(h * .3)))
        if d[Y, X] > r + 56: im[Y, X] = im[Y, X] * .35 + hx('fff3d8') * .65
    return Image.fromarray(im.clip(0, 255).round().astype(np.uint8), 'RGB').convert('RGBA')
def bank(w, h, seed, line, bottom, r0, r1, R, calmer=.5, soft=4):   # a sea of clouds under the line(x): one billowing surface raised from many balls, then lit as a whole from the upper left
    E = 16; w, h, bottom = w + 2 * E, h + 2 * E, bottom + 2 * E; crest = lambda c: line(c - E) + E   # painted with a margin: no edge of the picture shows in the light
    q = np.random.default_rng(seed); y, x = np.mgrid[0:h, 0:w]; X, Y = x + .5, y + .5; Z = np.full((h, w), -99.); d = 0.
    def ball(cx, cy, r, z): a, b, e, f = max(0, int(cy - r)), min(h, int(cy + r + 2)), max(0, int(cx - r)), min(w, int(cx + r + 2)); D = r * r - (X[a:b, e:f] - cx) ** 2 - ((Y[a:b, e:f] - cy) * 1.12) ** 2; Z[a:b, e:f] = np.where(D > 0, np.maximum(Z[a:b, e:f], z + np.sqrt(np.maximum(D, 0))), Z[a:b, e:f])
    while True:
        r = r0 + (r1 - r0) * min(1, d / 34); cx = -r + q.random() * r
        while cx < w + r:
            k = r * (.7 + .6 * q.random()); cy = crest(cx) + r * .95 + d + (q.random() - .5) * r * .5; ball(cx, cy, k, d * .8)
            for _ in range(2): t = -PI * (.1 + .8 * q.random()); ball(cx + C(t) * k * .8, cy + S(t) * k * .72, k * (.34 + .22 * q.random()), d * .8 + k * .3)   # smaller ones on its shoulders
            cx += r * (.9 + .6 * q.random())
        d += r * .85
        if crest(0) + d > bottom + r1: break
    on = np.maximum.accumulate(Z > -50, 0); Z = np.where(Z > -50, Z, np.where(on, d * .5, -99.)); top = Z.min(where=Z > -50, initial=0); V = np.where(on, Z, top - 6)
    for _ in range(soft): V = (V + np.roll(V, 1, 0) + np.roll(V, -1, 0) + np.roll(V, 1, 1) + np.roll(V, -1, 1)) / 5
    gy, gx = np.gradient(V); deep = np.clip((Y - np.array([crest(c + .5) for c in range(w)])[None, :]) / 40, 0, 1); k = 1 - deep * calmer; gx, gy = gx * k, gy * k; n = np.sqrt(gx * gx + gy * gy + 1); l = (gx * .40 + gy * .74 + .54) / n
    t = np.select([l > .86, l > .66, l > .42, l > .14, l > -.2], [5, 4, 3, 2, 1], 0); t = calm(t, 2); im = np.zeros((h, w, 4), np.uint8); im[..., :3] = np.stack(R)[t].round(); im[..., 3] = np.where(on & (y < bottom + 20), 255, 0); return Image.fromarray(im, 'RGBA').crop((E, E, w - E, h - E))
def swell(*waves): return lambda x: sum(a * S(x / l + p) for a, l, p in waves[1:]) + waves[0]   # a crest line: height, then (amplitude, length, phase) ...
def streak(im, bars, c, a):   # thin cloud, drawn as flat bars with round ends
    lay = Image.new('RGBA', im.size); p = lay.load()
    for x0, x1, y, b in bars:
        q = (b - 1) / 2
        for j in range(b):
            c0 = q - math.sqrt(max(0, q * q - (j - q) ** 2)) + (2 if j in (0, b - 1) else 0)
            for x in range(round(x0 + c0), round(x1 - c0) + 1):
                if 0 <= x < im.width and 0 <= y + j < im.height: p[x, y + j] = H(c, a)
    im.alpha_composite(lay)
def put(im, o, x, y, veil=None, k=0):   # paste; veil = the colour of the air between
    if veil is not None: a = np.asarray(o).astype(float).copy(); a[..., :3] = a[..., :3] * (1 - k) + np.asarray(veil) * k; o = Image.fromarray(a.clip(0, 255).round().astype(np.uint8), 'RGBA')
    lay = Image.new('RGBA', im.size); lay.paste(o, (round(x), round(y))); im.alpha_composite(lay)
def piece(name):   # a floating island of the Bulut Tapınağı
    x, y, w, h = {'cherry': (111, 0, 104, 114), 'pagoda': (216, 0, 114, 104), 'pines': (0, 0, 110, 117), 'crystal': (236, 118, 25, 32), 'gate': (385, 0, 76, 71)}[name]; return WORLD.crop((x, y, x + w, y + h))


# ---------------------------------------------------------------- the Sky Dragon, as large as the sky
def serpent(F, pts, r0, r1, D, BE, M, mid=None, bias=0, fins=True, belly=1, n=260):   # a scaled body along a line: plates on the belly, a comb on the back
    P = spline([F.at(*p) for p in pts], n); T = np.gradient(P, axis=0); T /= np.maximum(1e-6, np.hypot(T[:, 0], T[:, 1]))[:, None]; t = np.linspace(0, 1, n); run = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))])
    rad = r0 + (r1 - r0) * t if mid is None else np.where(t < .5, r0 + (mid - r0) * np.sin(t * PI), r1 + (mid - r1) * np.sin(t * PI))
    if fins:
        last = -9
        for k in range(3, n - 3):
            if run[k] - last < rad[k] * .82: continue
            last = run[k]; tx, ty = T[k]; nx, ny = (ty, -tx) if belly > 0 else (-ty, tx); x, y = P[k]; r = rad[k]
            F.plate([(x + nx * r * .8 - tx * r * .36, y + ny * r * .8 - ty * r * .36), (x + nx * (r * 1.42) + tx * r * .34, y + ny * (r * 1.42) + ty * r * .34), (x + nx * r * .8 + tx * r * .36, y + ny * r * .8 + ty * r * .36)], M, 2, edge=None)
    X, Y = F.x, F.y; best = np.full((F.h, F.w), 9.); K = np.zeros((F.h, F.w), int)
    for k in range(n): d = np.hypot(X - P[k, 0], Y - P[k, 1]) / max(.35, rad[k]); q = d < best; best[q] = d[q]; K[q] = k
    m = best <= 1; nx, ny = -T[K, 1], T[K, 0]; w = ((X - P[K, 0]) * nx + (Y - P[K, 1]) * ny) / np.maximum(.35, rad[K]) * belly; z = np.sqrt(np.clip(1 - np.clip(w, -1, 1) ** 2, 0, 1)); dot = np.clip(w * belly, -1, 1) * (nx * LIGHT[0] + ny * LIGHT[1]) + z * LIGHT[2] + .05
    s = run[K] + (((X - P[K, 0]) * T[K, 0]) + (Y - P[K, 1]) * T[K, 1]); u, v = s / 6.4, (np.arcsin(np.clip(w, -1, 1)) * rad[K]) / 5.2; row = np.floor(v); fu, fv = (u + (row % 2) * .5) % 1 - .5, v - row
    scale = (np.abs(np.hypot(fu * 1.15, fv * .92) - .56) < .10) * -.34 + (np.hypot(fu * 1.15, fv * .92) < .3) * .10; col = F.tone(dot + scale, D, bias); q = w > .40
    plate = ((s / 7.5) % 1 < .16) * -.5; bel = F.tone(dot + plate + .1, BE, bias); col = np.where(q[..., None], bel, col); F.lay(m, col, .4); return P
def dragon(w, h, hx0, hy0, loops):
    F = Fig(w, h); D = ramp('0b2a40 11485a 1c7576 35a48c 74d2a0 c2f2c4'); BE = ramp('8c4a1c c87c2c f2b854 ffe496'); M = ramp('6a1430 a82440 e2443e ff7e50 ffb070')
    for L in loops: serpent(F, L['p'], L['r0'], L['r1'], D, BE, M, L.get('mid'), L.get('bias', 0), belly=L.get('belly', 1))
    x0, y0 = hx0, hy0
    # the mane: flames of hair all round the head
    for a, L in ((2.75, 44), (.39, 44), (-3.05, 56), (-.09, 56), (-2.78, 62), (-.36, 62), (-2.5, 64), (-.64, 64), (-2.2, 58), (-.94, 58), (-1.9, 50), (-1.24, 50)):
        F.tube([(x0, y0), (x0 + C(a) * L * .62, y0 + S(a) * L * .55), (x0 + C(a) * L + S(a * 3) * 3, y0 + S(a) * L * .92 + 5)], 12, .9, M, edge=.5)
        F.tube([(x0 + C(a) * L * .4, y0 + S(a) * L * .36), (x0 + C(a) * L * .72, y0 + S(a) * L * .62 + 1)], 3, .6, M, bias=.35, edge=None)
    for s in (-1, 1):   # antlers
        F.tube([(x0 + s * 15, y0 - 22), (x0 + s * 25, y0 - 46), (x0 + s * 43, y0 - 60)], 5, 1.2, BE, pat=(lambda T, v: -.22 * ((T * 9) % 1 < .2))); F.tube([(x0 + s * 23, y0 - 41), (x0 + s * 40, y0 - 42)], 3.2, .8, BE)
        F.plate([(x0 + s * 28, y0 - 8), (x0 + s * 54, y0 - 19), (x0 + s * 47, y0 - 4), (x0 + s * 35, y0 + 9)], D, 3); F.plate([(x0 + s * 31, y0 - 5), (x0 + s * 47, y0 - 14), (x0 + s * 36, y0 + 5)], M, 2, edge=None, lit=False)   # ears
    F.ball(x0, y0 + 33, 21, 12, D, bias=-.25)   # the lower jaw, the mouth open a little
    F.ball(x0, y0 + 28, 19.5, 10, ramp('3a0818 6a1228 a82844 e0566a'), edge=None); F.ball(x0, y0 + 34, 10, 5, ramp('a82844 e0566a ff8a8a'), edge=None)
    for s in (-1, 1):
        for i, (dx, L) in enumerate(((6, 5), (11.5, 7))): F.plate([(x0 + s * dx - 2, y0 + 38 - i), (x0 + s * dx + 2, y0 + 38 - i), (x0 + s * dx, y0 + 38 - i - L)], B.WH, 3, edge=.5, lit=False)
    [F.tube([(x0 + s * 7, y0 + 41), (x0 + s * 11, y0 + 46), (x0 + s * 9, y0 + 52)], 3.8, .8, BE) for s in (-1, 1)]; F.tube([(x0, y0 + 42), (x0, y0 + 55)], 4.6, .8, BE)   # the beard
    F.ball(x0, y0, 34, 27, D, pat=lambda u, v: -.18 * (np.abs(np.hypot((u * 34 / 7 + (np.floor(v * 27 / 6) % 2) * .5) % 1 - .5, (v * 27 / 6) % 1) - .55) < .09) * (v < -.1)); F.ball(x0, y0 + 18, 25, 15.5, D, edge=None, bias=.12)
    for s in (-1, 1):
        F.ball(x0 + s * 25, y0 + 12, 8, 6.4, D, bias=-.12, edge=.85)   # cheeks
        F.ball(x0 + s * 11, y0 + 16, 6.4, 5, D, bias=.14, edge=.8); F.ball(x0 + s * 13, y0 + 18, 3.6, 1.6, [hx('0f3a4a')], deg=s * -24, edge=None)   # nostrils
        F.plate([(x0 + s * 17 - 3.4, y0 + 28), (x0 + s * 17 + 3.4, y0 + 28), (x0 + s * 17.6, y0 + 41)], B.WH, 2, edge=.5); F.plate([(x0 + s * 8 - 2.4, y0 + 31), (x0 + s * 8 + 2.4, y0 + 31), (x0 + s * 8, y0 + 37.5)], B.WH, 2, edge=.5)
        F.plate([(x0 + s * 4.6, y0 + 1), (x0 + s * 26, y0 - 12), (x0 + s * 27.5, y0 + 2), (x0 + s * 14, y0 + 5)], [hx('1a1020')], 0, edge=None, lit=False)   # the eye in its socket
        F.plate([(x0 + s * 6.6, y0 + .4), (x0 + s * 25, y0 - 10), (x0 + s * 25.6, y0 + 1), (x0 + s * 14, y0 + 3.6)], ramp('ffb62c ffe25a fff6b0'), 1, edge=None); F.plate([(x0 + s * 15 - 2.2, y0 - 6), (x0 + s * 15 + 2.2, y0 - 7), (x0 + s * 15 + 2.2, y0 + 3), (x0 + s * 15 - 2.2, y0 + 3)], [hx('1a1020')], 0, edge=None, lit=False); F.dot(x0 + s * 15 - 2, y0 - 5, hx('ffffff'), 2, 2)
        F.tube([(x0 + s * 3, y0 - 3), (x0 + s * 17, y0 - 16), (x0 + s * 34, y0 - 14)], 4.6, 1.4, BE, edge=.5)   # brows
    F.tube([(x0, y0 - 20), (x0, y0 + 8)], 3.4, 5.4, D, bias=.22, edge=.8)   # the ridge of the nose
    F.ball(x0, y0 - 17, 5.4, 6.4, ramp('c8761c f4b840 ffe28a fffbe0'), edge=.5)   # the jewel on its brow
    for s in (-1, 1): F.tube([(x0 + s * 21, y0 + 21), (x0 + s * 46, y0 + 18), (x0 + s * 62, y0 + 33), (x0 + s * 84, y0 + 25), (x0 + s * 96, y0 + 34)], 2.9, .7, BE, edge=.5)   # whiskers
    return F.image()


# ---------------------------------------------------------------- the squad, in the hand of the icon (tools/build_icon.py)
UP, N, TALL = 14, 64, 150   # room above the head; the figures run on below for the clouds to cover
def robe(im, L, M, D, X, cross=True):
    b = I.new(*im.size); d = ImageDraw.Draw(b); q = b.load(); u = UP; d.polygon([(13, 54 + u), (8, 57 + u), (4, 61 + u), (2, 67 + u), (-2, im.height), (62, im.height), (58, 67 + u), (56, 61 + u), (52, 57 + u), (47, 54 + u)], fill=H(M))
    for y in range(im.height):
        for x in range(im.width):
            if not q[x, y][3]: continue
            if x > 45 + (y - u - 54) * .35: q[x, y] = H(D)
            elif x < 12 and y < 70 + u and (not q[x, y - 1][3] or not q[x, y - 2][3]): q[x, y] = H(L)
    if cross:
        for k in range(im.height - 58 - u):
            for t in range(3):
                if 19 + k + t < 33: q[19 + k + t, 58 + u + k] = H(X)
                if 41 - k + t > 30: q[41 - k + t, 58 + u + k] = H(X)
    im.alpha_composite(I.outline(b, I.INK))
def hood(im, L, M, D, DD, shine='ffffff', box=(9, 9, 51, 51)):
    head = I.new(*im.size); h = ImageDraw.Draw(head); u = UP; x0, y0, x1, y1 = box; h.ellipse((x0, y0 + u, x1, y1 + u), fill=H(M)); h.rectangle((x0, 28 + u, x1, 34 + u), fill=H(M)); q = head.load()
    for y in range(im.height):
        for x in range(im.width):
            if q[x, y][3]:
                Y = y - u
                if math.hypot(x - 23, Y - 17) < 9 and Y < 24: q[x, y] = H(L)
                if math.hypot(x - 24, Y - 25) > 24.5: q[x, y] = H(D)
                if math.hypot(x - 23, Y - 23) > 28.5: q[x, y] = H(DD)
    for x, y in ((18, 11), (19, 11), (20, 11), (17, 12), (18, 12), (19, 12), (20, 12), (21, 12), (16, 13), (17, 13), (18, 13), (19, 13)): q[x, y + u] = H(shine)
    return head
def lay(im, part, n=1): im.alpha_composite(I.outline(part, I.INK, n) if n else part)
def tri(d, a, b, c, col): d.polygon([(x, y + UP) for x, y in (a, b, c)], fill=H(col))
def face(im, box, r=8, skin='ffd9b8', shade='eeb08c', cut=33):   # an open face: its left side in the light
    f = I.new(*im.size); d = ImageDraw.Draw(f); x0, y0, x1, y1 = box; d.rounded_rectangle((x0, y0 + UP, x1, y1 + UP), r, fill=H(skin)); q = f.load()
    for y in range(y0 + UP, y1 + UP + 1):
        for x in range(x0, x1 + 1):
            if q[x, y][3] and (x > cut + (y - UP - y0) * .12 or y - UP - y0 < 2): q[x, y] = H(shade)
    return f
def art(im, x, y, rows, pal, flip=False):
    p = im.load()
    for j, r in enumerate(rows):
        for i, ch in enumerate(r[::-1] if flip else r):
            if ch in pal: p[x + i, y + j + UP] = H(pal[ch])
def ayaz():   # Ayaz: a crown of ice, white fur round an open face
    im = I.new(N, TALL); robe(im, '6aa8e0', '2f5c9c', '1f3f74', '16294c')
    cr = I.new(N, TALL); d = ImageDraw.Draw(cr)
    for (x, top, w, y) in ((14, 4, 5, 20), (46, 4, 5, 20), (22, -4, 6, 14), (38, -4, 6, 14), (30, -11, 7, 12)): tri(d, (x + (x - 30) * .16, top), (x - w, y), (x, y + 2), 'e4fbff'); tri(d, (x + (x - 30) * .16, top), (x, y + 2), (x + w, y), '86c8f0'); tri(d, (x + (x - 30) * .16, top), (x + w * .45, y), (x + w, y), '4f94d4')
    lay(im, cr); lay(im, hood(im, 'b4e6ff', '6ab4e4', '3f7cc0', '2c5490'), 2)
    fur = I.new(N, TALL); d = ImageDraw.Draw(fur)
    for i, a in enumerate(range(0, 360, 24)): r = 5 if i % 2 else 6; x, y = 30 + C(math.radians(a)) * 16.5, 35 + S(math.radians(a)) * 12; d.ellipse((x - r, y - r + UP, x + r, y + r + UP), fill=H('ffffff' if 130 < a < 310 else 'd8e6f6')); d.arc((x - r, y - r + UP, x + r, y + r + UP), a - 60, a + 60, fill=H('b4c9e2'))
    lay(im, fur); fc = face(im, (16, 25, 44, 45), 10); keep = fc.getchannel('A').copy(); d = ImageDraw.Draw(fc)
    for x, L, c1, c2 in ((17, 5, '9ad8f8', '6ab4e4'), (22, 8, 'b4e6ff', '7cc4ee'), (28, 6, '9ad8f8', '5a9cd8'), (33, 8, '86c8f0', '4f94d4'), (39, 5, '6ab4e4', '3f7cc0')): d.polygon([(x - 1, 26 + UP), (x + 2, 26 + L + UP), (x + 5, 26 + UP)], fill=H(c1)); d.polygon([(x + 2, 26 + UP), (x + 2, 26 + L + UP), (x + 5, 26 + UP)], fill=H(c2)); d.rectangle((x - 1, 24 + UP, x + 1, 26 + UP), fill=H(c1)); d.rectangle((x + 2, 24 + UP, x + 5, 26 + UP), fill=H(c2))
    fc.putalpha(keep); lay(im, fc)
    E = ['.kkk.', 'kkkkk', 'kwwkk', 'kwwkk', 'kkkkk', 'kkkkk', 'kbbbk', '.kkk.']; art(im, 19, 31, E, {'k': '10202c', 'w': 'ffffff', 'b': '4f94d4'}); art(im, 36, 31, E, {'k': '10202c', 'w': 'ffffff', 'b': '4f94d4'})
    art(im, 17, 27, ['kkk.....', '.kkkkkk.', '...kkkkk'], {'k': '2c5490'}); art(im, 35, 27, ['kkk.....', '.kkkkkk.', '...kkkkk'], {'k': '2c5490'}, True); art(im, 27, 41, ['k.....', '.kkkkk'], {'k': '8a4a3c'}); art(im, 16, 39, ['ppp', 'ppp'], {'p': 'ffb09a'}); art(im, 42, 39, ['ppp', 'ppp'], {'p': 'e8907c'})
    co = I.new(N, TALL); d = ImageDraw.Draw(co)
    for i, x in enumerate(range(10, 53, 7)): d.ellipse((x - 5, 49 + UP + abs(x - 30) // 9, x + 5, 59 + UP + abs(x - 30) // 9), fill=H('ffffff' if x < 34 else 'd3e3f4')); d.ellipse((x - 3, 55 + UP + abs(x - 30) // 9, x + 4, 59 + UP + abs(x - 30) // 9), fill=H('b4c9e2'))
    lay(im, co); return im
def poyraz():   # Poyraz: goggles in brass, a pale cloth over the mouth
    im = I.new(N, TALL); robe(im, '4cc088', '23785a', '155244', '0e322c'); hd = hood(im, '9cecb0', '3db07a', '238462', '165246'); lay(im, hd, 2); p = im.load()
    for x in range(10, 51):   # a line of gold over the hood
        y = 14 + round(((x - 30) / 20) ** 2 * 5)
        if p[x, y + UP][3]: p[x, y + UP] = H('ffe28f' if x < 26 else 'f0b440'); p[x, y + 1 + UP] = H('b87424')
    m = I.new(N, TALL); d = ImageDraw.Draw(m); d.rounded_rectangle((13, 35 + UP, 47, 47 + UP), 6, fill=H('f0f8f0')); d.rectangle((13, 35 + UP, 47, 39 + UP), fill=H('f0f8f0')); q = m.load()
    for y in range(35 + UP, 48 + UP):
        for x in range(13, 48):
            if q[x, y][3] and x > 34 + (y - 35 - UP) * .2: q[x, y] = H('b4d4c2')
    d.line((18, 42 + UP, 27, 44 + UP), fill=H('b4d4c2')); d.line((33, 45 + UP, 43, 42 + UP), fill=H('86ae9a')); lay(im, m)
    st = I.new(N, TALL); d = ImageDraw.Draw(st); d.rectangle((9, 27 + UP, 51, 34 + UP), fill=H('8a5418')); d.rectangle((9, 27 + UP, 51, 28 + UP), fill=H('b87424')); lay(im, st)
    for x0, sh in ((11, 0), (31, 1)):
        g = I.new(N, TALL); d = ImageDraw.Draw(g); d.rounded_rectangle((x0, 22 + UP, x0 + 18, 38 + UP), 5, fill=H('ffd05a' if not sh else 'e8a63a')); d.rectangle((x0 + 3, 37 + UP, x0 + 15, 38 + UP), fill=H('b87424')); d.rectangle((x0 + 4, 22 + UP, x0 + 13, 22 + UP), fill=H('fff0b0')); lay(im, g)
        d = ImageDraw.Draw(im); d.rounded_rectangle((x0 + 3, 25 + UP, x0 + 15, 35 + UP), 3, fill=I.INK); d.rounded_rectangle((x0 + 4, 26 + UP, x0 + 14, 34 + UP), 2, fill=H('4aa4dc')); d.rectangle((x0 + 5, 30 + UP, x0 + 13, 33 + UP), fill=H('7cc8ec'))
        for i in range(5): d.line((x0 + 5 + i, 26 + UP + 4 - i, x0 + 6 + i, 26 + UP + 4 - i), fill=H('e6fbff'))
        for i in range(4): d.point((x0 + 9 + i, 33 + UP - i), fill=H('e6fbff'))
    art(im, 27, 28, ['gggggg', 'GGGGGG'], {'g': 'ffd05a', 'G': 'b87424'})
    n = I.new(N, TALL); d = ImageDraw.Draw(n); d.rounded_rectangle((12, 48 + UP, 48, 56 + UP), 4, fill=H('ffd05a')); d.rectangle((14, 49 + UP, 40, 49 + UP), fill=H('fff0b0')); d.rectangle((13, 54 + UP, 47, 56 + UP), fill=H('b87424')); lay(im, n); return im
def sifa():   # Şifa: a lotus on a white hood, a smile with closed eyes
    im = I.new(N, TALL); robe(im, 'd8c4ec', 'a884c4', '80609e', '5f4480'); lay(im, hood(im, 'ffffff', 'f0e6f6', 'cbb2da', 'a888c0'), 2)
    f = I.new(N, TALL); d = ImageDraw.Draw(f)
    for a, L, c1, c2 in ((-150, 13, 'd8609a', 'f088b4'), (-30, 13, 'b84a84', 'd8609a'), (-122, 16, 'f088b4', 'ffb8d4'), (-58, 16, 'd8609a', 'ff9ec4'), (-90, 18, 'ff9ec4', 'ffe0ec')):
        r = math.radians(a); px, py = -S(r), C(r); bx, by = 30, 14; tx, ty = bx + C(r) * L, by + S(r) * L
        pet = I.new(N, TALL); e = ImageDraw.Draw(pet); mx, my = bx + C(r) * L * .5, by + S(r) * L * .5; e.polygon([(bx, by + UP), (mx + px * 5, my + py * 5 + UP), (tx, ty + UP), (mx - px * 5, my - py * 5 + UP)], fill=H(c1)); e.polygon([(bx, by + UP), (mx + px * 1.5, my + py * 1.5 + UP), (tx, ty + UP), (mx - px * 4.4, my - py * 4.4 + UP)], fill=H(c2)); lay(f, pet)
    lay(im, f, 0); d = ImageDraw.Draw(im); d.ellipse((25, 10 + UP, 35, 17 + UP), fill=I.INK); d.ellipse((26, 11 + UP, 34, 16 + UP), fill=H('ffd84a')); d.rectangle((28, 11 + UP, 31, 12 + UP), fill=H('fff3a8'))
    lay(im, face(im, (14, 24, 46, 45), 9)); A = ['...kkk...', '..kkkkk..', '.kk...kk.', 'kk.....kk', 'k.......k']; art(im, 17, 31, A, {'k': '2a1c34'}); art(im, 34, 31, A, {'k': '2a1c34'})
    art(im, 26, 39, ['k.......k', 'kk.....kk', '.kkkkkkk.', '..krrrk..', '...kkk...'], {'k': '8a3a44', 'r': 'ff8a8a'}); art(im, 15, 38, ['.ppp.', 'ppppp', '.ppp.'], {'p': 'ffa6a0'}); art(im, 40, 38, ['.ppp.', 'ppppp', '.ppp.'], {'p': 'f08c88'})
    n = I.new(N, TALL); d = ImageDraw.Draw(n); d.rounded_rectangle((12, 48 + UP, 48, 56 + UP), 4, fill=H('ffffff')); d.rectangle((34, 49 + UP, 47, 55 + UP), fill=H('d8c4e4')); d.rectangle((13, 54 + UP, 47, 56 + UP), fill=H('ff9ec4')); lay(im, n); return im
def captain():   # the captain of the icon, his robe running on
    im = I.new(N, TALL); src = I.ninja(); im.alpha_composite(src, (0, UP)); low = src.crop((0, src.height - 1, N, src.height)).resize((N, TALL - UP - src.height), 0); im.paste(low, (0, UP + src.height)); return im
def pole(w, h, x, top, foot, lampx, hand, sh):   # the lantern's pole with its arm, and the captain's hand on it
    F = Fig(w, h); W_ = ramp('4a2618 7a4426 a8683a d49a5c'); F.tube([(x, foot), (x, top)], 2.4, 2.4, W_); F.tube([(x - 5, top + 8), (lampx + 5, top + 6)], 1.9, 1.7, W_); F.ball(x, top - 1, 3.6, 3.4, B.GOLD); F.ball(lampx + 6, top + 6, 2.4, 2.4, B.GOLD)
    for k in (top + 8, hand - 15): F.tube([(x - 1, k), (x + 1, k)], 3.4, 3.4, B.GOLD)
    return F.image()
def arm(w, h, hand):   # the forearm that holds the pole: sleeve, cuff, fist; the elbow is down in the clouds
    F = Fig(w, h); x, y = hand; F.tube([(x - 13, y + 48), (x - 6, y + 30), (x - 1, y + 13)], 12, 8, ramp('1b1f33 2a3150 39436a 4a5580 6a78a8'), bias=-.06); F.tube([(x - 1.6, y + 13), (x - .2, y + 6)], 7.2, 6.4, ramp('b04f1c ee7a33 ffa35e'), edge=.5)
    F.ball(x + 1, y, 6.8, 6.4, ramp('b97e58 dda878 f0c08f ffdcb4')); [F.line([(x - 4 + (i == 2), y - 2.6 + i * 2.8), (x + 5, y - 3 + i * 2.8)], hx('b97e58'), 20) for i in range(3)]; return F.image()


# ---------------------------------------------------------------- the picture
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
def glow(im, air, cx, cy, R, top=.46, n=5):   # the lantern's light: two calm rings in the air, dithered steps on what stands there (all that differs from `air`)
    a = np.asarray(im).astype(float).copy(); y, x = np.mgrid[0:im.height, 0:im.width]; d = np.hypot(x + .5 - cx, (y + .5 - cy) * 1.06); v = np.clip(1 - d / R, 0, 1) ** 1.35 * n
    k = np.where((np.asarray(im)[..., :3] != np.asarray(air)[..., :3]).any(-1), np.floor(v + (BAYER[y % 4, x % 4] - .5) * .55 + .28).clip(0, n) / n * top, 0); halo = ((d < 54) * .16 + (d < 43) * .20 + (d < 33) * .26) * (k == 0); a[..., :3] = a[..., :3] * (1 - halo[..., None]) + hx('fff4c4') * halo[..., None]
    a[..., :3] = 255 - (255 - a[..., :3]) * (1 - k[..., None] * (LAMP / 255)); return Image.fromarray(a.clip(0, 255).round().astype(np.uint8), 'RGBA')
def lantern():
    import theatre; return theatre.lantern(44, 60, True)

def petals(im, seed, n, box, C2):   # blossom on the wind
    q = np.random.default_rng(seed); p = im.load(); A = (((0, 0), (1, 0), (1, 1)), ((0, 0), (0, 1), (1, 0)), ((0, 0), (1, 0)), ((0, 0), (1, 0), (2, 0), (1, 1)))
    for _ in range(n):
        x, y = int(q.integers(box[0], box[2])), int(q.integers(box[1], box[3])); c = C2[int(q.integers(0, len(C2)))]
        for a, b in A[int(q.integers(0, 4))]:
            if 0 <= x + a < im.width and 0 <= y + b < im.height: p[x + a, y + b] = H(c)

def scene(w, L, h=270):   # L = where everything stands
    c = L['sun']; im = heaven(w, h, (c[0], c[1], 62)); streak(im, L['streaks'], 'ffc9b0', 120)
    for name, x, y in L['isles']: put(im, piece(name), x, y, hx('f0a08c'), .2)
    air = im.copy(); put(im, bank(w, h, 3, swell(170, (7, 38, L['wave']), (4, 15, 2)), 215, 9, 13, FAR, .35), 0, 0)
    put(im, dragon(w, h, *L['head'], [dict(p=q, r0=a, r1=b, bias=-.06) for q, a, b in L['loops']]), 0, 0)
    for boss, beat, x, y in L['bosses']: put(im, boss(.1, beat).image(), x, y)
    put(im, bank(w, h, 9, swell(200, (7, 41, 1.5 + L['wave']), (4, 17, 0)), 250, 10, 15, MID, .35), 0, 0)
    for f, x, y in L['squad'][:-1]: put(im, f(), x, y)
    px = L['pole']; put(im, pole(w, h, px, 58, 266, px + 24, 192, 0), 0, 0); f, x, y = L['squad'][-1]; put(im, f(), x, y); im = glow(im, air, px + 25, 100, 92); put(im, lantern(), px + 3, 66); put(im, arm(w, h, (px - 1, 190)), 0, 0)
    put(im, bank(w, h, 21, swell(227, (6, 47, .6 + L['wave']), (3, 19, 1)), 270, 13, 20, NEAR, .45), 0, 0); petals(im, 8, w // 14, (20, 30, w - 20, 236), ('ffd6e2', 'ffb6cc', 'f48cae', 'fff0f4')); return im
WIDE = dict(sun=(240, 98), wave=0, streaks=((14, 96, 40, 3), (40, 130, 45, 3), (352, 460, 34, 3), (384, 486, 39, 4)), isles=(('pagoda', -6, 58), ('cherry', 384, 46)), head=(240, 80), pole=284,
            loops=(([(296, 262), (302, 170), (334, 94), (390, 80), (420, 138), (404, 250)], 20, 15), ([(120, 262), (74, 178), (86, 98), (146, 68), (198, 98), (240, 108)], 19, 20)),
            bosses=((B.kyubi, 0, 40, 131), (B.raijin, 1, 358, 108)), squad=((sifa, 104, 136), (poyraz, 306, 131), (ayaz, 156, 126), (captain, 208, 122)))
SQUARE = dict(sun=(135, 96), wave=.9, streaks=((-9, 40, 34, 3), (4, 58, 39, 3), (214, 280, 30, 3)), isles=(), head=(133, 78), pole=181,
              loops=(([(196, 262), (200, 170), (224, 98), (258, 92), (276, 140), (268, 250)], 18, 15), ([(24, 262), (-2, 178), (12, 98), (58, 66), (100, 96), (133, 106)], 19, 20)),
              bosses=(), squad=((sifa, 4, 136), (poyraz, 197, 132), (ayaz, 54, 127), (captain, 104, 123)))
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(G, 'store')
    for name, w, L in (('wide', 480, WIDE), ('square', 270, SQUARE)):
        im = scene(w, L); f = os.path.join(out, f'promo-{name}.png'); im.resize((im.width * 4, im.height * 4), 0).convert('RGB').save(f, optimize=True); print(name, im.width * 4, im.height * 4, os.path.getsize(f))

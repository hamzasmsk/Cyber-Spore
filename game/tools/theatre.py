"""Shuriken Squad — the picture theatre in which the story is told (features/story.js) and the Şafak Feneri itself.
A kamishibai box: a small tiled roof, a wooden frame with brass corners, two lacquered doors that together show the
lantern, a strip of paper for the words. One picture pixel per art pixel, shown --u wide (assets/ui/kit).
  py -3 tools/theatre.py [--preview out.png]"""
import math, os, sys
from PIL import Image
KIT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'ui', 'kit')
INK = '10111c'
def px(h, a=255): return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (a,)
def new(w, h, c=None): return Image.new('RGBA', (w, h), px(c) if c else (0, 0, 0, 0))
def box(im, x, y, w, h, c):
    p = im.load(); c = px(c)
    for j in range(max(0, y), min(im.height, y + h)):
        for i in range(max(0, x), min(im.width, x + w)): p[i, j] = c

FW, FH, FR = 160, 102, 7                       # the frame and how thick its wood is
PW, PH = FW - 2 * FR, FH - 2 * FR              # the picture inside: 146 x 88


def frame():   # the wooden frame, open in the middle
    im = new(FW, FH); W = ['f0bf7c', 'd99a56', 'c4844a', 'b5753f', '9c6034', '6f4024']
    box(im, 0, 0, FW, FH, INK)
    for k, c in enumerate((W[0], W[2], W[2], W[3], W[4])): box(im, 1 + k, 1 + k, FW - 2 - 2 * k, FH - 2 - 2 * k, c)
    for k, c in enumerate((W[5], W[5], W[4])):   # the lower and the right side lie in shade
        box(im, 1 + k, FH - 2 - k, FW - 2 - 2 * k, 1, c); box(im, FW - 2 - k, 1 + k, 1, FH - 2 - 2 * k, c)
    for x, y, n in ((18, 3, 22), (70, 4, 30), (120, 3, 18), (30, FH - 4, 26), (96, FH - 5, 30)): box(im, x, y, n, 1, W[4] if y < 9 else W[3])   # grain
    for y, n in ((22, 18), (58, 24)): box(im, 3, y, 1, n, W[4]); box(im, FW - 4, y + 5, 1, n, W[4])
    box(im, FR - 1, FR - 1, PW + 2, PH + 2, INK); p = im.load()
    for j in range(FR, FR + PH):
        for i in range(FR, FR + PW): p[i, j] = (0, 0, 0, 0)
    for cx, cy, sx, sy in ((1, 1, 1, 1), (FW - 2, 1, -1, 1), (1, FH - 2, 1, -1), (FW - 2, FH - 2, -1, -1)):   # brass corners
        for a in range(11):
            for b in range(5):
                for u, v in ((a, b), (b, a)):
                    if u + v > 12: continue
                    c = 'fff0b0' if b == 0 and sy > 0 else 'ffd769' if b < 2 else 'e8a12c' if b < 4 else '96580f'; p[cx + sx * u, cy + sy * v] = px(c)
        p[cx + sx * 3, cy + sy * 3] = px('96580f')
    return im


def lantern(w=44, h=60, lit=True):   # the Şafak Feneri: ten bands of paper between two caps
    im = new(w, h); p = im.load(); cx = w / 2; T, B = 9, h - 12; n = 10; bh = (B - T) / n
    P = ['b85a1c', 'e8862c', 'ffb648', 'ffdc84', 'fff6cc'] if lit else ['1c2036', '272d48', '333b5c', '414b70', '525d86']
    for y in range(T, B):
        t = (y + .5 - T) / (B - T); r = (w / 2 - 3) * (.62 + .38 * math.sin(math.pi * t) ** .75); f = ((y - T) % bh) / bh
        for x in range(w):
            d = (x + .5 - cx) / r
            if abs(d) > 1: continue
            k = 4 - abs(d + .18) * 3.4 - abs(t - .5) * 2.0 - (1.0 if f < .22 else 0) + (.35 if f > .7 else 0)
            p[x, y] = px(P[max(0, min(4, int(round(k))))])
    a = im.getchannel('A').load(); rim = [(x, y) for y in range(h) for x in range(w) if not a[x, y] and any(0 <= x + i < w and 0 <= y + j < h and a[x + i, y + j] for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in rim: p[x, y] = px(INK)
    G = ['fff0b0', 'ffd769', 'e8a12c', 'b8741f', '7a4a16'] if lit else ['a8b0c8', '7a84a4', '59627f', '3d445c', '2a2f44']
    for y0, ww in ((T - 5, 18), (B, 20)):
        box(im, int(cx - ww / 2) - 1, y0 - 1, ww + 2, 7, INK)
        for j in range(5): box(im, int(cx - ww / 2), y0 + j, ww, 1, G[j])
    box(im, int(cx) - 3, 0, 6, 1, INK); box(im, int(cx) - 4, 1, 1, 3, INK); box(im, int(cx) + 3, 1, 1, 3, INK); box(im, int(cx) - 3, 1, 6, 1, G[1]); box(im, int(cx) - 3, 2, 1, 2, G[2]); box(im, int(cx) + 2, 2, 1, 2, G[2])
    for x, l in ((-2, 4), (-1, 5), (0, 5), (1, 4)): box(im, int(cx) + x, B + 6, 1, l, 'c8323c' if lit else '3d445c')   # the tassel
    return im


def doors():   # both doors shut: dark red lacquer with a wave pattern, a gold line, the lantern in the middle
    im = new(PW, PH, '6a1624'); p = im.load()
    for y in range(PH):
        for x in range(PW):   # overlapping half circles, two quiet reds
            best = 0
            for row in range(-1, 3):
                yy = (y // 8 + row) * 8 + 8; xx = x + (8 if (yy // 8) % 2 else 0); dx = (xx % 16) - 7.5; dy = y - yy
                if dy > 0: continue
                r = math.hypot(dx, dy)
                if r <= 8.2: best = 1 if r > 6.9 or 3.6 < r < 4.7 else 2; break
            p[x, y] = px({0: '6a1624', 1: '8c2434', 2: '6a1624'}[best])
    def ring(m, c):
        box(im, m, m, PW - 2 * m, 1, c); box(im, m, PH - 1 - m, PW - 2 * m, 1, c); box(im, m, m, 1, PH - 2 * m, c); box(im, PW - 1 - m, m, 1, PH - 2 * m, c)
    ring(0, '3a0c16'); ring(1, 'a8344a'); ring(4, 'e8a12c'); ring(5, '8a4a14')
    for r, c in ((31, '7c1c2a'), (27, '96283a'), (23, 'b8443c')):   # a round glow, in steps
        for y in range(PH):
            for x in range(PW):
                if math.hypot(x + .5 - PW / 2, y + .5 - PH / 2) <= r: p[x, y] = px(c)
    L = lantern(); im.alpha_composite(L, ((PW - L.width) // 2, (PH - L.height) // 2)); m = PW // 2
    for y in range(PH): p[m - 1, y] = px('3a0c16'); p[m, y] = px('3a0c16')
    return im


def roof():   # a little tiled roof, a bit wider than the frame, its ends turned up
    w, h = 176, 24; im = new(w, h); p = im.load(); T = ['8ea2c8', '6478a4', '475a86', '334268', '232d4c']
    for x in range(w):
        e = max(0, 13 - min(x, w - 1 - x)); up = int(round((e / 13) ** 2 * 6)); top = 5 + max(0, 6 - min(x, w - 1 - x) // 1) if min(x, w - 1 - x) < 6 else 5
        k = x % 8; c = T[[1, 0, 1, 2, 3, 4, 4, 3][k]]
        for y in range(top, 17 - up): p[x, y] = px(c if (y - top) % 5 else T[min(4, T.index(c) + 1)])
        y1 = 17 - up; p[x, y1] = px(INK); p[x, top - 1] = px(INK)
        if 2 < x < w - 3: p[x, y1 + 1] = px('6f4024'); p[x, y1 + 2] = px('9c6034' if k < 6 else '6f4024'); p[x, y1 + 3] = px(INK)
    for x0 in range(0, w - 7, 8):   # round end tiles along the eaves
        e = max(0, 13 - min(x0 + 3, w - 4 - x0)); up = int(round((e / 13) ** 2 * 6)); y = 14 - up
        for j, r in enumerate(('.kkkk.', 'kabbck', 'kbffck', 'kbcccк'.replace('к', 'k'), '.kkkk.')):
            for i, ch in enumerate(r):
                if ch != '.' and 0 <= x0 + i < w: p[x0 + i, y + j] = px({'k': INK, 'a': T[0], 'b': T[1], 'c': T[2], 'f': 'ffd769'}[ch])
    box(im, 10, 0, w - 20, 5, INK); box(im, 11, 1, w - 22, 1, T[0]); box(im, 11, 2, w - 22, 1, T[1]); box(im, 11, 3, w - 22, 1, T[3])
    for s in (8, w - 14): box(im, s, 0, 6, 6, INK); box(im, s + 1, 1, 4, 4, 'ffd769'); box(im, s + 1, 4, 4, 1, 'b8741f')
    return im


def paper():   # 24 x 24 for border-image, corners of 8: thick paper with a torn edge
    im = new(24, 24); p = im.load(); C = ['fffaea', 'f7edd3', 'ecdcb8', 'd9c194', 'a88658', '4a3420']
    edge = [1, 1, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 0, 0, 1, 1]
    for y in range(24):
        for x in range(24):
            l, r, t, b = x - edge[y], 23 - x - edge[(y * 7 + 3) % 24], y - edge[(x * 5 + 1) % 24], 23 - y - edge[(x * 3 + 2) % 24]; d = min(l, r, t, b)
            if d < 0: continue
            p[x, y] = px(C[5] if d == 0 else (C[4] if min(r, b) == d and d == 1 else C[2] if d == 1 else C[3] if d == 2 and min(r, b) == d else C[1]))
    for x, y in ((9, 10), (14, 13), (11, 15)): p[x, y] = px(C[0])
    return im


def sign():   # 24 x 13 for border-image: the board on which the region's name hangs
    im = new(24, 13); box(im, 1, 0, 22, 13, INK); box(im, 0, 1, 24, 11, INK); box(im, 1, 1, 22, 11, 'c4844a'); box(im, 1, 1, 22, 1, 'f0bf7c'); box(im, 1, 10, 22, 2, '7a4a2a'); box(im, 6, 5, 12, 1, 'b5753f')
    for x in (3, 20): box(im, x, 5, 1, 2, 'ffd769')
    return im


def board():   # 96 x 36, repeats: the dark planks of the village notice board
    im = new(96, 36, '4a2f1f')
    for k, (y, a, b, c) in enumerate(((0, '52341f', '5e3d26', '432a1b'), (18, '4b2f1e', '573823', '3e2618'))):
        box(im, 0, y, 96, 18, a); box(im, 0, y, 96, 1, b); box(im, 0, y + 16, 96, 2, '33200f')
        for x, d, n in ((6, 4, 22), (40, 7, 30), (78, 5, 16), (20, 11, 34), (64, 13, 24)): box(im, (x + k * 37) % 96, y + d, min(n, 96 - (x + k * 37) % 96), 1, c if d % 2 else b)
        for x in (3 + k * 48, ): box(im, x, y + 7, 2, 2, '2b1a10'); box(im, x, y + 7, 1, 1, '8a6240')
    return im


def pin(c):   # what holds a note: a round head, its light, its shadow on the paper
    im = new(8, 8); a, b, d = c.split()
    for y, r in enumerate(('..kkkk..', '.kaabbk.', '.kabbbk.', '.kbbbdk.', '.kbbddk.', '..kkkk..', '...sss..', '....s...')):
        for x, ch in enumerate(r):
            if ch != '.': im.load()[x, y] = px(INK) if ch == 'k' else px('3a2410', 90) if ch == 's' else px({'a': a, 'b': b, 'd': d}[ch])
    return im


def tail(flat, down=False):   # the tail of a paper strip: a stepped point; its flat rows lie over the paper's own edge
    im = new(13, 7 + flat); p = im.load()
    for y in range(7):
        for x in range(6 - y, 7 + y): p[x, y] = px('4a3420' if x in (6 - y, 6 + y) else 'f7edd3')
    for y in range(7, 7 + flat):
        for x in range(1, 12): p[x, y] = px('f7edd3')
    return im.transpose(Image.FLIP_TOP_BOTTOM) if down else im


def awning():   # 32 x 17, repeats: the striped cloth over the shop, a rail of wood above it
    im = new(32, 17); p = im.load(); box(im, 0, 0, 32, 1, INK); box(im, 0, 1, 32, 1, 'f0bf7c'); box(im, 0, 2, 32, 1, 'b5753f'); box(im, 0, 3, 32, 1, '4a2a1a')
    for k, C in enumerate((('f0626a', 'dc3a42', 'a8283a', '6e1626'), ('fffaea', 'f3e4c4', 'd2b98c', '8a6c46'))):
        for x in range(8):
            for q in (0, 16):
                X = q + k * 8 + x; edge = (3, 1, 0, 0, 0, 0, 1, 3)[x]
                for y in range(4, 16 - edge): p[X, y] = px(C[2] if y == 4 else C[0] if x == 1 and y < 11 else C[1] if y < 12 else C[2])
                p[X, 16 - edge] = px(C[3])
    return im


def bamboo(c, top=False):   # a stalk for the ranking's rebirths: 14 x 12, repeats upward; its top 26 x 15 with leaves
    d, m, l, h, n = c.split(); cols = [d, m, l, h, h, l, l, m, m, m, d, d]
    if not top:
        im = new(14, 12); p = im.load()
        for x, k in enumerate(cols): box(im, x + 1, 0, 1, 12, k)
        box(im, 0, 10, 14, 1, d); box(im, 0, 11, 14, 1, n); box(im, 1, 9, 12, 1, m); p[4, 10] = p[5, 10] = px(l); return im
    im = new(26, 15); p = im.load()
    for x, k in enumerate(cols): box(im, x + 7, 6, 1, 9, k)
    box(im, 7, 5, 12, 1, h); box(im, 9, 5, 8, 1, d); box(im, 6, 13, 14, 1, d); box(im, 6, 14, 14, 1, n)
    for L in (((18, 12), (21, 10), (24, 7)), ((18, 12), (22, 12), (25, 13)), ((7, 10), (4, 7), (1, 6)), ((7, 10), (3, 11), (0, 13))):
        (x0, y0), (x1, y1), (x2, y2) = L
        for i in range(25):
            t = i / 24; x = (1 - t) ** 2 * x0 + 2 * t * (1 - t) * x1 + t * t * x2; y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * y1 + t * t * y2; w = 1 if .2 < t < .8 else 0
            for k in range(-w + (1 if w else 0), w + 1):
                X, Y = int(x), int(y) + k
                if 0 <= X < 26 and 0 <= Y < 15: p[X, Y] = px(l if k == 0 else m)
    return im
def plate():   # 24 x 13 for border-image: a name on the dojo's wall, light wood on a peg
    im = new(24, 13, 'd9a562'); box(im, 0, 0, 24, 1, 'f6d293'); box(im, 0, 1, 24, 1, 'e6b776'); box(im, 0, 11, 24, 1, 'b67c42'); box(im, 0, 12, 24, 1, '7c4c28'); box(im, 0, 1, 1, 11, 'e9bd7d'); box(im, 23, 1, 1, 11, 'b67c42')
    for x, y in ((0, 0), (23, 0), (0, 12), (23, 12)): im.load()[x, y] = (0, 0, 0, 0)
    for x0, y, w in ((8, 4, 7), (10, 7, 6), (9, 9, 4)): box(im, x0, y, w, 1, 'cd9753')
    return im
def eave(c):   # 48 x 13 for border-image (ends of 20, the middle repeats): a storey's roof, its corners turned up, as on the village's tower
    hi, l, m, d, u = c.split(); im = new(48, 13); p = im.load()
    for x in range(48):
        e = min(x, 47 - x); top = 0 if e >= 13 else round((13 - e) * .62); low = 10 - (0 if e > 9 else round((10 - e) ** 1.6 * .11)); top = min(top, low - 1)
        for y in range(top, low): p[x, y] = px(hi if y == top and e > 3 else (m, l, m, d)[x % 4] if y < low - 1 else l)
        p[x, low] = px(hi); p[x, low + 1] = px(u)
        if e > 7: p[x, min(12, low + 2)] = px('2c1420', 150)
    return im
def wall():   # 24 x 18, runs on: cream plaster in the shade of its roof, a rail below
    im = new(24, 18, 'ead9b2'); box(im, 0, 0, 24, 2, 'a98a66'); box(im, 0, 2, 24, 1, 'cfb58a'); box(im, 0, 15, 24, 1, 'c9ad80'); box(im, 0, 16, 24, 1, '8a5a38'); box(im, 0, 17, 24, 1, '5e3826')
    for x, y, w in ((3, 6, 5), (14, 9, 6), (8, 12, 4), (19, 5, 3)): box(im, x, y, w, 1, 'e0cda2')
    return im
def cart():   # the mine's cart, 46 x 30: iron bands on dark wood, two wheels; the gems are laid behind its front (features/mine.js)
    im = new(46, 30)
    for y in range(4, 22):
        a = round((y - 4) * .28); box(im, 1 + a, y, 44 - 2 * a, 1, '8a5a36' if (y - 4) % 6 else '5e3a24'); box(im, 1 + a, y, 1, 1, '3a2218'); box(im, 44 - a, y, 1, 1, '3a2218'); box(im, 2 + a, y, 2, 1, 'a87448')
    box(im, 0, 2, 46, 1, INK); box(im, 0, 3, 46, 1, 'dfe6f2'); box(im, 0, 4, 46, 2, '9aa8c0'); box(im, 0, 6, 46, 1, '5a6684'); box(im, 5, 21, 36, 1, '9aa8c0'); box(im, 5, 22, 36, 1, '5a6684'); box(im, 5, 23, 36, 1, INK)
    for x in (9, 33): box(im, x, 7, 3, 14, '6e7a96'); box(im, x, 7, 1, 14, 'aab6cc'); box(im, x + 1, 10, 1, 1, 'f0f4ff'); box(im, x + 1, 17, 1, 1, 'f0f4ff')
    for cx in (12, 33):
        for y in range(-4, 5):
            for x in range(-4, 5):
                q = x * x + y * y
                if q <= 18: im.putpixel((cx + x, 25 + y), px(INK if q > 12 else '9aa8c0' if q > 6 else '5a6684' if q > 1 else 'f0f4ff'))
    return im
def chochin():   # a lit paper lantern on its cord, 34 x 46 with its glow (the savings cat's alcove)
    im = new(34, 46); p = im.load(); cx, cy = 16.5, 26
    for y in range(46):
        for x in range(34):
            q = math.hypot(x - cx, (y - cy) * .92)
            if q < 17: p[x, y] = px('ffb054', 16 if q > 14 else 28 if q > 11 else 44)
    box(im, 16, 0, 2, 14, '2a1a12')
    for y in range(16, 36):
        t = (y - 25.5) / 10; w = round(10.6 * math.sqrt(max(0, 1 - t * t * .62)))
        for x in range(17 - w, 17 + w):
            e = (x - cx) / max(1, w); k = 'fff0c0' if abs(e) < .28 else 'ffc65c' if abs(e) < .62 else 'f08a3a' if e < 0 or e < .85 else 'c8542c'
            if (y - 16) % 4 == 3: k = {'fff0c0': 'ffd98a', 'ffc65c': 'e89a3c', 'f08a3a': 'c8602c', 'c8542c': '96381f'}[k]
            p[x, y] = px(k)
        p[17 - w - 1, y] = p[17 + w, y] = px('5c2418')
    for y0 in (13, 36): box(im, 11, y0, 12, 3, '2a1a12'); box(im, 12, y0, 10, 1, 'd9a13a')
    box(im, 16, 39, 2, 4, 'c8323c'); box(im, 15, 42, 4, 2, 'e8605a')
    return im
def cushion():   # the red cushion the savings cat sits on (features/piggy.js), 76 x 15, tassels at its ends
    im = new(76, 15); p = im.load()
    for y in range(15):
        a = max(0, round(5 - y * 1.6)) if y < 4 else max(0, round((y - 9) * 1.1)) if y > 9 else 0
        for x in range(6 + a, 70 - a): p[x, y] = px('f07a70' if y == 0 else 'dc4a4c' if y < 5 else 'b83442' if y < 10 else '8c2438' if y < 13 else '561426')
    for x in range(12, 66, 9):
        for k, y in ((0, 6), (1, 7), (2, 6), (1, 5)): p[x + k, y] = px('ffd36a')
    for x0, s in ((5, -1), (70, 1)):
        for y in range(6, 13): p[x0, y] = px('ffd36a' if y < 9 else 'd9922e'); p[x0 + s, y] = px('e8a838' if 7 < y else 'ffe79a')
    return im
GREEN, AMBER = '2c5a30 4f8f3a 7cbc4a b4e276 21401f', '8a5418 d08a24 f4b93c ffe48a 5c3410'


PARTS = {'tw_eave': lambda: eave('f2948a dc5a5c b83a48 8c2438 561426'), 'tw_eave_g': lambda: eave('fff0b0 ffcf5a e09a2c b06c1c 5c3410'), 'tw_wall': wall, 'cart': cart, 'cushion': cushion, 'chochin': chochin, 'bamboo': lambda: bamboo(GREEN), 'bamboo_t': lambda: bamboo(GREEN, True), 'bamboo_g': lambda: bamboo(AMBER), 'bamboo_gt': lambda: bamboo(AMBER, True), 'plate': plate, 'awning': awning, 'ks_tail': lambda: tail(1), 'ks_tail_d': lambda: tail(3, True), 'board': board, 'pin_r': lambda: pin('ffb0a0 e63e46 9c1c34'), 'pin_b': lambda: pin('b8e4ff 35a6e0 1c5c98'), 'pin_g': lambda: pin('d4f6a4 58b53a 2c6a20'), 'ks_frame': frame, 'ks_doors': doors, 'ks_roof': roof, 'ks_paper': paper, 'ks_sign': sign, 'fener_on': lambda: lantern(60, 82), 'fener_off': lambda: lantern(60, 82, False)}
if __name__ == '__main__':
    im = {n: f() for n, f in PARTS.items()}
    if '--preview' in sys.argv:
        W = new(420, 140, '1a1e2e'); F = im['ks_frame']; W.alpha_composite(F, (16, 26)); W.alpha_composite(im['ks_doors'], (16 + FR, 26 + FR)); W.alpha_composite(im['ks_roof'], (8, 6)); W.alpha_composite(im['fener_off'], (200, 20)); W.alpha_composite(im['fener_on'], (270, 20)); W.alpha_composite(im['ks_paper'].resize((48, 48), 0), (345, 20)); W.alpha_composite(im['ks_sign'].resize((48, 26), 0), (345, 80))
        W.resize((W.width * 3, W.height * 3), 0).convert('RGB').save(sys.argv[sys.argv.index('--preview') + 1])
    else:
        for n, i in im.items(): i.save(os.path.join(KIT, n + '.png'), optimize=True)
    print(len(im), 'parts')

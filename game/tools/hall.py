# The hall of the world ranking (features/ranking.js, ui/pages.css .rk-hall): the first three stand on a lacquered stand in
# front of a round window with the moon in it. One picture, 288 x 100, one picture pixel per art pixel; a phone shows the
# middle 172 to 212 columns, so everything that matters stands within 83 pixels of the centre and the wall goes on outside.
# The names, the stages and the ninjas are laid over it by the page: STEP says where the three steps are.
#   py tools/hall.py [--preview out.png]
import math, os, sys
from PIL import Image
KIT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'ui', 'kit')
W, H, C = 288, 100, 144          # C: the centre line runs between column 143 and 144
STEP = {1: (-29, 29, 46), 2: (-83, -29, 53), 3: (29, 83, 58)}   # left, right (from the centre), the top of the step; all end at BASE
BASE = 92
WOOD = '1c0f12 33191a 4e2723 6d3a2d 8f5038 b87049 e0a06a'.split()
GOLD = '7a4a16 b8741f e0a63c ffd769 fff0b0'.split()
SILV = '4a5470 7f8bab b3bfd8 dde5f5 ffffff'.split()
BRON = '5e2c16 97502a c67d45 eab07a ffe0bc'.split()
RED = '3d0c1a 63142a 8c1f30 b12e3a d14a48'.split()       # red lacquer, dark to light
LAC = '120c14 1d1420 2b1d2c 3c2a3c 54404f'.split()       # black lacquer
def hx(h, a=255): return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (a,)


class Pic:
    def __init__(s, w, h): s.im = Image.new('RGBA', (w, h)); s.p = s.im.load(); s.w, s.h = w, h
    def dot(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h: s.p[x, y] = hx(c)
    def box(s, x, y, w, h, c):
        for j in range(y, y + h):
            for i in range(x, x + w): s.dot(i, j, c)
    def disc(s, cx, cy, r, c, keep=None):   # cx, cy may lie between two pixels
        for y in range(int(cy - r) - 1, int(cy + r) + 2):
            for x in range(int(cx - r) - 1, int(cx + r) + 2):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r and (keep is None or keep(x, y)): s.dot(x, y, c(x, y) if callable(c) else c)


PAPER, PAPER_LOW = 'c0936a b2855f a27656 8e664d 7a5746'.split(), 'a67c5b 997052 88624b 775544 67493d'.split()
def bamboo(d, X, Y, k):   # the shadow of the bamboo outside, on the paper only
    low = {hx(a): hx(b) for a, b in zip(PAPER, PAPER_LOW)}; m = k % 2
    def dim(x, y):
        x = X + (37 - x if m else x)
        if 0 <= x < W and X + 2 <= x < X + 36 and Y + 2 <= y < Y + 44 and d.p[x, y] in low: d.p[x, y] = low[d.p[x, y]]
    for y in range(46):
        if y % 15 != 9: dim(12, Y + y); dim(13, Y + y)
    for x0, y0, s, n in ((14, 8, 1, 11), (14, 11, 1, 8), (11, 23, -1, 10), (14, 25, 1, 12), (14, 38, 1, 9)):   # leaves: long, pointed, hanging
        for i in range(n):
            t = y0 + i // 2
            for j in range(3 if 2 <= i < n - 4 else 2 if 1 <= i < n - 2 else 1): dim(x0 + s * i, Y + t + j)


def wall(d):
    d.box(0, 0, W, 78, '33232f')
    for x in range(0, W, 8): d.box(x, 0, 1, 78, '2b1d28'); d.box(x + 1, 0, 1, 78, '3b2937')
    for k in range(-3, 4):   # the bays: a post every 48 pixels, a paper window between two posts; the middle one is the moon's
        x0 = C + k * 48 - 24
        if k:
            X, Y, ww, hh = x0 + 5, 17, 38, 46
            d.box(X - 1, Y - 1, ww + 2, hh + 2, '22161f'); d.box(X, Y, ww, hh, '6a4632'); d.box(X, Y, ww, 1, '8a6044')
            for j in range(42): d.box(X + 2, Y + 2 + j, 34, 1, PAPER[min(4, j * 5 // 42)])   # lit from above by the lanterns in front
            for j in (12, 26): d.box(X + 2, Y + 2 + j, 34, 1, '6a4632')
            bamboo(d, X, Y, k)
            for i in (11, 22): d.box(X + 2 + i, Y + 2, 1, 42, '6a4632')
    for k in range(-3, 4):
        for x in (C + k * 48 - 27, C + k * 48 + 24) if k == 0 else (C + k * 48 + (24 if k > 0 else -27),):
            d.box(x - 1, 0, 5, 78, '4a2f28'); d.box(x - 1, 0, 1, 78, '7a5440'); d.box(x, 0, 1, 78, '66432f'); d.box(x + 3, 0, 1, 78, '2e1c1e')
    for y, h, c in ((0, 4, '1c1220'), (4, 1, '2a1b28'), (9, 4, '5a3a2c'), (9, 1, '8a6044'), (12, 1, '3a2420'), (13, 1, '241620')): d.box(0, y, W, h, c)   # the ceiling in shadow, the rail above the windows
    d.box(0, 66, W, 9, '4a2f28'); d.box(0, 66, W, 1, '7a5440'); d.box(0, 74, W, 1, '2a1a1c')


def moon(d):
    cx, cy, R = 143.5, 31.5, 28.5
    d.disc(cx, cy + 1, R + 1, '1f141d')
    for r, f in ((R, lambda x, y: '9a6a48' if (x - cx) + (y - cy) < -14 else '4e3226' if (x - cx) + (y - cy) > 16 else '7a5440'), (R - 2, lambda x, y: '3a2420' if (x - cx) + (y - cy) < -10 else '8a6044' if (x - cx) + (y - cy) > 20 else '5c3e30')): d.disc(cx, cy, r, f)
    r0 = R - 3; inside = lambda x, y: (x - cx) ** 2 + (y - cy) ** 2 <= r0 * r0
    d.disc(cx, cy, r0, lambda x, y: ('111a3a', '172349', '1e2f5e', '294075', '38558f')[0 if y < 12 else 1 if y < 21 else 2 if y < 31 else 3 if y < 41 else 4])
    for x, y, c in ((123, 24, 'b9c8f0'), (127, 17, '6f86c4'), (165, 22, '6f86c4'), (161, 14, 'dfe8ff'), (131, 11, 'dfe8ff'), (167, 33, 'b9c8f0'), (120, 34, '6f86c4'), (150, 8, '6f86c4')): d.dot(x, y, c)
    mx, my = 143.5, 24.5
    d.disc(mx, my, 17.4, '2a4078', inside); d.disc(mx, my, 14.6, 'f0dfae', inside)
    d.disc(mx - 1.5, my - 1.5, 12.2, 'fbf0cc', inside); d.disc(mx - 3, my - 3.5, 8.4, 'fffae6', inside)
    for x, y, w, h in ((148, 17, 4, 3), (150, 27, 3, 2), (137, 29, 4, 2), (153, 21, 2, 2), (134, 21, 3, 2)): d.box(x, y, w, h, 'e6d3a0')
    for x, y, n, c in ((119, 36, 26, '4a68a8'), (122, 37, 34, '5f7fbe'), (126, 38, 20, '3a5592'), (146, 33, 22, '5f7fbe'), (150, 34, 20, '4a68a8'), (122, 15, 12, '26386c'), (126, 16, 13, '2f4680')):   # long flat clouds
        for i in range(n):
            if inside(x + i, y): d.dot(x + i, y, c)
    for x in range(110, 178):   # hills far away
        t = 47 + round(3 * math.sin(x / 7.0) + 2 * math.sin(x / 3.1 + 1))
        for y in range(t, 62):
            if inside(x, y): d.dot(x, y, '1a2750' if y > t else '2c4078')
    # a pine branch looks in from the left
    for i, (x, y) in enumerate(((117, 28), (118, 28), (119, 27), (120, 27), (121, 27), (122, 28), (123, 28), (124, 28), (125, 27), (126, 27))): d.dot(x, y, '2a1a1c'); d.dot(x, y + 1, '20131a')
    for x, y, w in ((116, 25, 9), (121, 22, 8), (125, 25, 7), (117, 31, 7)):
        for j, (o, c) in enumerate(((1, '4f8a5c'), (0, '2f6350'), (1, '1d4140'))):
            for i in range(x + o, x + w - o):
                if inside(i, y + j): d.dot(i, y + j, c)


def floor(d):
    for y in range(75, H): d.box(0, y, W, 1, '6f452f' if y < 80 else '7f5236' if y < 87 else '8c5c3c' if y < 94 else '976443')
    d.box(0, 75, W, 1, '2a1a1c'); d.box(0, 76, W, 1, '54342a')
    for y, n in ((81, 0), (88, 1), (96, 0)):
        d.box(0, y, W, 1, '5a3828')
        for x in range(12 + n * 30, W, 60): d.box(x, y - 5, 1, 5, '654030')
    for x in range(C - 85, C + 85): d.dot(x, BASE - 1, '3a2119'); d.dot(x, BASE, '3a2119')   # its shadow, and the lacquer mirrored in the polished boards
    for k, c in ((2, ('5a3a30', '654132', '724a36')), (3, ('5a3a30', '654132', '724a36')), (1, ('6e2f2c', '743a30', '7c4634'))):
        for j in range(6):
            for x in range(C + STEP[k][0] + 1, C + STEP[k][1] - 1): d.dot(x, BASE + 1 + j, c[j // 2])


def step(d, k, face, trim):
    x0, x1, top = STEP[k]; x0 += C; x1 += C; w = x1 - x0
    # seen a little from above: the board the ninja stands on, its metal edge, the lacquered front below
    d.box(x0 + 1, top, w - 2, 1, face[4]); d.box(x0, top + 1, w, 2, face[3]); d.box(x0 + w // 2 - 15, top + 1, 30, 2, face[4])
    d.box(x0, top + 3, w, 1, trim[4]); d.box(x0, top + 4, w, 1, trim[3]); d.box(x0, top + 5, w, 1, trim[1]); d.box(x0, top + 6, w, 1, face[0])
    for y in range(top + 7, BASE): d.box(x0, y, w, 1, face[2] if y < top + 9 else face[1])
    for x, c in ((x0, trim[2]), (x0 + 1, face[0]), (x1 - 1, trim[1]), (x1 - 2, face[0])): d.box(x, top + 6, 1, BASE - top - 6, c)
    d.box(x0, BASE - 3, w, 1, trim[3]); d.box(x0, BASE - 2, w, 1, trim[1]); d.box(x0, BASE - 1, w, 1, face[0])
    for x, s in ((x0, 1), (x1 - 1, -1)):   # metal corners
        for i in range(6):
            for j in range(6 - i): d.dot(x + s * i, BASE - 3 - j, trim[2] if i + j < 5 else trim[1]); d.dot(x + s * i, top + 5 + j, trim[2] if i + j < 5 else trim[1])
        d.dot(x + s * 1, BASE - 5, trim[4]); d.dot(x + s * 1, top + 7, trim[4])


NUM = {1: ['..##..', '.###..', '####..', '..##..', '..##..', '..##..', '..##..', '######'], 2: ['.####.', '##..##', '....##', '...##.', '..##..', '.##...', '######'], 3: ['.####.', '##..##', '....##', '..###.', '....##', '##..##', '.####.']}
def disc(d, k, cy, r, trim, face):   # the number on a coin of the step's own metal, over the edge
    cx = C + (STEP[k][0] + STEP[k][1]) / 2 - 0.5; ink = '4a1c12' if k != 2 else '2c3350'
    d.disc(cx, cy + 0.6, r + 1.2, face[0]); d.disc(cx, cy, r, lambda x, y: trim[4] if (x - cx) + (y - cy) < -r * 0.9 else trim[1] if (x - cx) + (y - cy) > r * 0.8 else trim[2])
    d.disc(cx, cy, r - 1.6, trim[3]); d.disc(cx + 0.7, cy + 0.7, r - 2.6, trim[2]); d.disc(cx, cy, r - 2.6, trim[3])
    n = NUM[k]; x0 = int(cx - len(n[0]) / 2 + 0.5); y0 = int(cy - len(n) / 2 + 0.5)
    for j, row in enumerate(n):
        for i, ch in enumerate(row):
            if ch == '#': d.dot(x0 + i, y0 + j, ink)


def hall():
    d = Pic(W, H); wall(d); moon(d); floor(d)
    step(d, 2, LAC, SILV); step(d, 3, LAC, BRON); step(d, 1, RED, GOLD)
    disc(d, 1, 56.5, 8, GOLD, RED); disc(d, 2, 62, 6.5, SILV, LAC); disc(d, 3, 66.5, 6, BRON, LAC)
    return d.im


if __name__ == '__main__':
    im = hall(); im.convert('RGB').quantize(128, dither=Image.Dither.NONE).save(os.path.join(KIT, 'hall.png'), optimize=True); print('hall.png', im.size, len(im.getcolors(9999)), 'colours')
    if '--preview' in sys.argv: im.convert('RGB').resize((W * 5, H * 5), 0).save(sys.argv[sys.argv.index('--preview') + 1])

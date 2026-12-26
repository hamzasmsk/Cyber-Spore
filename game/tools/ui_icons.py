"""Interface icons redrawn in the pack's own icon style (assets/ui/ic_*.png).

The Ninja Adventure pack's icons are a full 24x24 coloured plate with cut corners, a large object with a 1 px ink
outline and 3-5 tone shading, a light halo in a checker pattern around it and white sparkles. The extra icons the
game needed (tools/build_icons.py) were small glyphs and 16 px item sprites in the middle of a smaller plate, so next
to the pack icons they looked small and cheap. This script draws every one of them again in the pack style: the
object is built from vector shapes and lit by the same renderer as the weapons (tools/projectiles.py), large
(18-21 px), on a full plate in the pack's own plate colours.

24 art pixels, stored x4 (96 px) like the rest of the interface. build_icons.py runs this at its end, so a full
asset rebuild keeps these; also runs on its own:   python3 tools/ui_icons.py
"""
import math
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import projectiles as PJ   # noqa: E402

UIDIR = os.path.normpath(os.path.join(HERE, '..', 'assets', 'ui'))
N = 24
INK = (19, 27, 27, 255)

PJ.RAMPS.update({
    'paper':  ['#6e5638', '#a8885a', '#dcc493', '#f6e8c4', '#fffaf0'],
    'green':  ['#21400e', '#3b7419', '#64a82a', '#a6db52', '#e4ffb0'],
    'blue':   ['#152c66', '#2a58b0', '#5592ea', '#a2ceff', '#eef8ff'],
    'bronze': ['#3a1c0b', '#74401f', '#b06c38', '#e0a062', '#ffd8a8'],
    'potion': ['#45091a', '#901a2c', '#d83448', '#ff8288', '#ffe2e2'],
    'glass':  ['#56788a', '#94bfd2', '#cdeef8', '#ffffff'],
    'dark':   ['#121219', '#24242f', '#383848', '#575770'],
    'leaf':   ['#20441a', '#3c7a2c', '#6cb04a', '#b6e488'],
})

# the pack's plate colours (measured on its icons) and three more in the same lightness
ORANGE, BLUE, PURPLE, YELLOW, TAN = '#e98552', '#5e86de', '#986fd2', '#f9bc65', '#ba8b6a'
GREEN, LILAC, SLATE, RED, BROWN = '#75a82e', '#dcb3ee', '#5b5d6f', '#ff6b51', '#9e644c'
TEAL, CRIMSON, NAVY = '#4a9e9a', '#c94a5e', '#4a5aa8'


def rgba(h, a=255):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (a,)


def mix(c1, c2, k):
    return tuple(round(c1[i] + (c2[i] - c1[i]) * k) for i in range(3)) + (255,)


# ---------------------------------------------------------------- shape helpers (art px, origin = icon centre)
def P(pts, mat, shade='round', **kw):
    d = dict(poly=list(pts), mat=mat, shade=shade, **kw)
    if shade == 'round' and 'c' not in d:
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        d['c'] = ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2)
        d['r'] = max(max(xs) - min(xs), max(ys) - min(ys)) / 2 + 0.6
    return d


def Rc(x0, y0, x1, y1, mat, shade='round', **kw):
    return P([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], mat, shade, **kw)


def C(x, y, r, mat, shade='round', **kw):
    d = dict(circle=((x, y), r), mat=mat, shade=shade, **kw)
    if shade == 'round':
        d.setdefault('c', (x, y)); d.setdefault('r', r)
    return d


def E(x, y, rx, ry, mat, shade='round', **kw):
    d = dict(ellipse=((x, y), (rx, ry)), mat=mat, shade=shade, **kw)
    if shade == 'round':
        d.setdefault('c', (x, y)); d.setdefault('r', max(rx, ry))
    return d


def ring(x, y, ro, ri, mat, shade='round', **kw):
    d = dict(ring=((x, y), ro, ri), mat=mat, shade=shade, **kw)
    if shade == 'round':
        d.setdefault('c', (x, y)); d.setdefault('r', ro)
    return d


def cut(shape):
    return dict(shape, cut=True)


def arc(cx, cy, ro, ri, a0, a1, mat, shade='flat', n=14, **kw):
    out = [(cx + ro * math.cos(a0 + (a1 - a0) * i / n), cy + ro * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
    inn = [(cx + ri * math.cos(a1 - (a1 - a0) * i / n), cy + ri * math.sin(a1 - (a1 - a0) * i / n)) for i in range(n + 1)]
    return P(out + inn, mat, shade, **kw)


def stroke(pts, w, mat, shade='flat', **kw):
    """a thick polyline: one quad per segment and a disc at every joint"""
    sh = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        dx, dy = x1 - x0, y1 - y0; n = math.hypot(dx, dy) or 1; nx, ny = -dy / n * w / 2, dx / n * w / 2
        sh.append(P([(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)], mat, shade, **kw))
    for x, y in pts[1:-1]:
        d = dict(circle=((x, y), w / 2), mat=mat, shade=shade, **kw)
        if shade == 'round':
            d.setdefault('c', (x, y)); d.setdefault('r', w / 2)
        sh.append(d)
    return sh


def star(cx, cy, R, r, n=5, rot=-math.pi / 2):
    return [(cx + (R if k % 2 == 0 else r) * math.cos(rot + k * math.pi / n), cy + (R if k % 2 == 0 else r) * math.sin(rot + k * math.pi / n)) for k in range(2 * n)]


def cut_star(mat, R=10.8, r=5.3, cy=0.9):
    """a star cut like a gem: ten facets, lit from the upper left, and a flat top"""
    v = star(0, cy, R, r); s = [P(v, mat, 'flat', v=0.5)]
    for k in range(10):
        a, b = v[k], v[(k + 1) % 10]; mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - cy
        lit = (-0.6 * mx - 0.8 * my) / max(1, math.hypot(mx, my))
        s.append(P([(0, cy), a, b], mat, 'flat', v=max(0.12, min(0.98, 0.52 + 0.34 * lit + (0.13 if k % 2 else -0.13)))))
    return s + [P(star(-0.2, cy - 0.3, 3.4, 1.7), 'fwhite', 'flat', v=0.95)]


def heart(cx, cy, s):
    pts = []
    for i in range(24):
        t = i / 24 * math.tau
        x = 16 * math.sin(t) ** 3
        y = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
        pts.append((cx + x * s / 16, cy + y * s / 16))
    return pts


def ell_pts(cx, cy, rx, ry, a0=0, a1=math.tau, n=20):
    return [(cx + rx * math.cos(a0 + (a1 - a0) * i / n), cy + ry * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def pixel_glyph(rows, x0, y0, col):
    """a hand-set pixel glyph (letters too small for shapes, like the sleep Zs) with the ink outline, as a layer"""
    a = np.zeros((N, N, 4), np.uint8)
    m = np.zeros((N, N), bool)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == '#':
                m[y0 + y, x0 + x] = True
    sh = np.zeros_like(m); sh[1:, 1:] = m[:-1, :-1]          # a hard drop shadow (an outline would fill the Z's gaps)
    a[sh & ~m] = INK
    a[m] = rgba(col)
    return Image.fromarray(a)


def set_by_hand(rows, x0, y0, inks):
    """a picture set pixel by pixel (a small picture inside an icon is too fine for shapes and their shading), as a layer"""
    a = np.zeros((N, N, 4), np.uint8)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in inks: a[y0 + y, x0 + x] = rgba(inks[ch])
    return Image.fromarray(a)


PHOTO_INKS = {'k': '#131b1b', 'w': '#ffffff', 'W': '#cdd6e8', 'S': '#bfe9f7', 's': '#8fcdea', 'H': '#e2f6fc', 'h': '#6fb6d8', 'd': '#4384ac', 'o': '#ffb04a', 'O': '#e07a2a', 'e': '#ffffff', 'g': '#75b83a', 'G': '#4c8a28', 'y': '#ffc53d', 'Y': '#e0962a'}
PHOTO = ['kkkkkkkkkkkkkkkkkk', 'kwwwwwwwwwwwwwwwwk', 'kwSSSSSSSSSSsssswk', 'kwSSSSkkkkkkssssWk', 'kwSSSkHHHhhhksssWk', 'kwSSkHHhhhhhdkssWk', 'kwSSkHhhhhhhdkssWk', 'kwSSkoooooooOkssWk', 'kwSSkkeekkeekkssWk', 'kwSSkhkkkkkkdkssWk',
         'kwsskhhhhhhddkssWk', 'kwssskhhhhddksssWk', 'kwggggkkkkkkggggWk', 'kwggGggggGgggGggWk', 'kwwwwwwwwwwwwwwWWk', 'kwwwwwwwywwwwwwWWk', 'kwwwwwyyyyywwwwWWk', 'kwwwwwwyYywwwwwWWk', 'kWWWWWyWWWyWWWWWWk', 'kkkkkkkkkkkkkkkkkk']


# a phone with the game on it (the copies on web sites: features/site.js)
PHONE_INKS = dict(PHOTO_INKS, D='#2a3046', b='#58b53a', B='#8ed06a', l='#5b678f')
PHONE = ['.kkkkkkkkkk.', 'kDDDDDDDDDDk', 'kDDDDllDDDDk', 'kSSSSSSSSssk', 'kSSkkkkkkssk', 'kSkHHhhhhksk', 'kkHhhhhhhdkk', 'kkoooooooOkk', 'kkkeekkeekkk', 'kkhkkkkkkdkk',
         'kskhhhhhdksk', 'kggkkkkkkggk', 'kgGggGggGggk', 'kDDDDDDDDDDk', 'kDBBBBBBBBDk', 'kDbbbbbbbbDk', 'kDDDDDDDDDDk', 'kDDDDllDDDDk', 'kDDDDDDDDDDk', '.kkkkkkkkkk.']


# ---------------------------------------------------------------- the icon compositor
def layer(shapes, ang=0.0, k=1.0, dx=0, dy=0):
    im = PJ.render(shapes, N, ang, 0.3, k=k)
    out = Image.new('RGBA', (N, N)); out.alpha_composite(im, (dx, dy))
    return out


def dilate(m, n=1):
    for _ in range(n):
        p = np.pad(m, 1)
        m = m | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return m


def icon(plate, layers, glow=None, sparkle=True, top=()):
    """pack plate, a checker halo around the object, the object layers, sparkles where there is room"""
    pc = rgba(plate); gl = rgba(glow) if glow else mix(pc, (255, 255, 255), 0.45)
    a = np.zeros((N, N, 4), np.uint8); a[:] = pc
    for x, y in ((0, 0), (N - 1, 0), (0, N - 1), (N - 1, N - 1)):
        a[y, x] = 0
    obj = Image.new('RGBA', (N, N))
    for L in layers:
        obj.alpha_composite(L)
    m = np.array(obj)[:, :, 3] > 0
    d1 = dilate(m, 1) & ~m; d2 = dilate(m, 2) & ~dilate(m, 1)
    yy, xx = np.mgrid[0:N, 0:N]
    a[d1] = gl; a[d2 & ((xx + yy) % 2 == 0)] = gl
    for x, y in ((0, 0), (N - 1, 0), (0, N - 1), (N - 1, N - 1)):
        a[y, x] = 0
    im = Image.fromarray(a, 'RGBA'); im.alpha_composite(obj)
    for L in top:   # glyphs drawn over the halo, kept clear of sparkles
        im.alpha_composite(L); m = m | (np.array(L)[:, :, 3] > 0)
    if sparkle:
        px = im.load(); busy = dilate(m, 1)
        W = (255, 255, 255, 255)
        for (x, y, big, col) in ((3, 3, True, W), (20, 20, False, W), (20, 3, False, gl), (3, 20, False, gl)):
            arms = ((1, 0), (-1, 0), (0, 1), (0, -1)) + (((2, 0), (-2, 0), (0, 2), (0, -2)) if big else ())
            if busy[y, x] or any(busy[y + dy, x + dx] for dx, dy in arms if 0 <= y + dy < N and 0 <= x + dx < N):
                continue
            px[x, y] = col
            for dx, dy in arms:
                px[x + dx, y + dy] = col if abs(dx) + abs(dy) == 1 else col[:3] + (255,)
            if big:
                break_ = None   # one big sparkle at most
    return im


DIAG = -math.pi / 4   # pointing up and to the right


# ---------------------------------------------------------------- the objects
def hourglass():
    return [
        P([(-5, -7.6), (5, -7.6), (0.9, -0.3), (0.9, 0.3), (5, 7.6), (-5, 7.6), (-0.9, 0.3), (-0.9, -0.3)], 'glass', 'flat', v=0.4),
        P([(-3.3, -4.2), (3.3, -4.2), (0.6, -0.6), (-0.6, -0.6)], 'gold', 'flat', v=0.7),
        P([(-4.6, 7.6), (4.6, 7.6), (2.2, 4.0), (0, 3.2), (-2.2, 4.0)], 'gold'),
        Rc(-0.35, -0.6, 0.35, 4.0, 'gold', 'flat', v=0.85),
        P([(-3.9, -6.9), (-2.9, -6.9), (-1.1, -2.6), (-1.7, -2.6)], 'fwhite', 'flat', v=0.95),
        Rc(-7.6, -10, 7.6, -7.4, 'wood'), Rc(-7.6, 7.4, 7.6, 10, 'wood'),
        Rc(-7.1, -7.6, -5.7, 7.6, 'wood', bias=-0.1), Rc(5.7, -7.6, 7.1, 7.6, 'wood', bias=-0.1),
    ]


def arrow_up(mat='green'):
    return [P([(0, -10), (9, -1), (4, -1), (4, 9), (-4, 9), (-4, -1), (-9, -1)], mat, c=(0, -1), r=10),
            P([(-1.6, -6.6), (-0.4, -7.8), (-0.4, 7.6), (-1.6, 7.6)], mat, 'flat', v=0.92)]


def lance():
    return [Rc(-12, -1.0, 5, 1.0, 'wood'), Rc(-8, -1.3, -5, 1.3, 'cloth'), Rc(4.4, -2.0, 6, 2.0, 'gold'),
            P([(6, -2.6), (12.6, 0), (6, 2.6)], 'steel', 'facet', hw=2.6)]


def katana():
    return [P([(-1, -0.9), (8, -1.2), (11.5, -0.9), (13, 0.2), (11, 0.9), (-1, 0.9)], 'steel', 'facet', hw=1.2),
            P([(0, 0.4), (11, 0.4), (12.6, 0.1), (11, 0.9), (0, 0.9)], 'fwhite', 'flat', v=0.9),
            Rc(-2, -1.2, -0.8, 1.2, 'gold'), E(-2.6, 0, 0.9, 2.8, 'gold'),
            Rc(-10.5, -1.15, -3.2, 1.15, 'dark'),
            *[P([(x, 0), (x + 0.9, -1.1), (x + 1.8, 0), (x + 0.9, 1.1)], 'cloth', 'flat', v=0.7) for x in (-9.6, -7.4, -5.2)],
            Rc(-11.4, -1.3, -10.4, 1.3, 'gold')]


def greatsword():
    return [P([(-2, -1.9), (9.5, -1.9), (12.8, 0), (9.5, 1.9), (-2, 1.9)], 'steel', 'facet', hw=1.9),
            Rc(-1, -0.35, 8.5, 0.35, 'dsteel', 'flat', v=0.35),
            Rc(-3.2, -4.8, -1.6, 4.8, 'gold'), C(-2.4, 0, 1.0, 'ruby', 'flat', v=0.8),
            Rc(-9, -1.05, -3.2, 1.05, 'cloth'), C(-9.8, 0, 1.7, 'gold')]


def axe():
    return [Rc(-11.5, -0.9, 9.5, 0.9, 'wood'),
            P([(4.6, -1.3), (7.6, -1.3), (9.2, -4.6), (11.8, -8.2), (12.8, 0), (11.8, 8.2), (9.2, 4.6), (7.6, 1.3), (4.6, 1.3)], 'steel', c=(9.5, -1), r=8.5),
            P([(11.6, -7.4), (12.8, 0), (11.6, 7.4), (12.1, 0)], 'fwhite', 'flat', v=0.9),
            Rc(-11, -1.1, -8, 1.1, 'cloth')]


def ninjaku():
    return [P([(-1, -1.0), (11, -1.0), (13, 1.0), (-1, 1.0)], 'steel', 'facet', hw=1.0),
            Rc(-2.4, -3.2, -1, 3.2, 'dark'), Rc(-9.6, -1.15, -2.4, 1.15, 'dark'),
            *[P([(x, 0), (x + 0.8, -1.05), (x + 1.6, 0), (x + 0.8, 1.05)], 'potion', 'flat', v=0.6) for x in (-9, -7, -5)],
            Rc(-10.6, -1.4, -9.6, 1.4, 'dark', bias=0.2)]


def trident():
    s = [Rc(-12.5, -0.8, 4.4, 0.8, 'wood'), Rc(3.6, -4.4, 5.4, 4.4, 'steel'),
         Rc(5, -4.4, 10.5, -3.0, 'steel'), Rc(5, -0.7, 12.4, 0.7, 'steel'), Rc(5, 3.0, 10.5, 4.4, 'steel')]
    s += [P([(10.2, -5.2), (12.8, -3.7), (10.2, -2.2)], 'steel', 'facet', hw=1.5), P([(12, -1.5), (14, 0), (12, 1.5)], 'steel', 'facet', hw=1.5),
          P([(10.2, 2.2), (12.8, 3.7), (10.2, 5.2)], 'steel', 'facet', hw=1.5)]
    return s


def club():
    return [P([(-11, -1.2), (0, -1.7), (7, -3.8), (10.5, -3.2), (12, 0), (10.5, 3.2), (7, 3.8), (0, 1.7), (-11, 1.2)], 'wood', c=(5, -1), r=7.5),
            *[P([(x - 0.9, y), (x, y + s * 1.7), (x + 0.9, y)], 'steel', 'flat', v=0.75) for x, y, s in ((6, -3.6, -1), (9.2, -3.2, -1), (7.4, 3.6, 1), (10.4, 3.0, 1), (12, -0.2, 0))],
            Rc(-10.5, -1.5, -6.5, 1.5, 'cloth')]


def coin(x, y, r):
    return [C(x, y, r, 'gold', bias=0.1), ring(x, y, r * 0.74, r * 0.6, 'gold', 'flat', v=0.3), Rc(x - r * 0.18, y - r * 0.18, x + r * 0.18, y + r * 0.18, 'bronze', 'flat', v=0.1)]


def scroll_rolled():
    return [Rc(-9, -3.6, 8, 3.6, 'paper', c=(0, -1), r=4.6), E(8.2, 0, 1.6, 3.6, 'paper', bias=-0.05), E(8.2, 0, 0.7, 1.6, 'paper', 'flat', v=0.15),
            Rc(-1.4, -3.9, 1.0, 3.9, 'fred'), P([(-0.6, 3.6), (-2.2, 7.2), (-0.2, 6.2), (1.2, 7.4), (0.6, 3.6)], 'fred', 'flat', v=0.5)]


def card(emblem):
    s = [Rc(-4.2, -6.2, 4.2, 6.2, 'paper', c=(-1, -2), r=7), Rc(-3, -5, 3, 5, 'paper', 'flat', v=0.75)]
    return s + emblem


def gear_shapes():
    s = []
    for k in range(8):
        a = k / 8 * math.tau
        pts = [PJ.rot(p, a) for p in ((6.0, -1.9), (9.8, -1.5), (9.8, 1.5), (6.0, 1.9))]
        s.append(P(pts, 'steel', c=(0, 0), r=9.8))
    s += [C(0, 0, 7.2, 'steel'), ring(0, 0, 4.6, 3.4, 'steel', 'flat', v=0.3), cut(C(0, 0, 2.6, 'steel'))]
    return s


def build():
    I = {}
    I['ic_ticket'] = icon(PURPLE, [layer([Rc(-9.4, -5.6, 9.4, 5.6, 'gold', c=(-2, -2), r=10), cut(C(-9.4, 0, 2.2, 'gold')), cut(C(9.4, 0, 2.2, 'gold')),
                                          *[Rc(-4.8, y, -4.0, y + 1.2, 'gold', 'flat', v=0.15) for y in (-4.4, -1.8, 0.8, 3.4)],
                                          P(star(2, 0, 4.2, 1.8), 'potion', c=(2, 0), r=4.2), C(1.2, -1, 0.6, 'potion', 'flat', v=1.0)], ang=-0.4)])
    I['ic_clock'] = icon(TEAL, [layer([C(-6, -7.2, 3.1, 'gold'), C(6, -7.2, 3.1, 'gold'), Rc(-0.9, -10.4, 0.9, -8, 'gold'),
                                       P([(-5.4, 6.5), (-8.4, 10.4), (-5.4, 9.4)], 'dark'), P([(5.4, 6.5), (8.4, 10.4), (5.4, 9.4)], 'dark'),
                                       C(0, 1, 8.6, 'potion'), C(0, 1, 6.6, 'fwhite'),
                                       *[Rc(x - 0.5, y - 0.5, x + 0.5, y + 0.5, 'dark', 'flat', v=0.4) for x, y in ((0, -4.4), (5.4, 1), (0, 6.4), (-5.4, 1))],
                                       Rc(-0.6, -3.6, 0.6, 1.4, 'dark', 'flat', v=0.1), Rc(-0.3, 0.4, 4.0, 1.6, 'dark', 'flat', v=0.1),
                                       C(0, 1, 1.0, 'gold', 'flat', v=0.9)])])
    I['ic_time'] = icon(CRIMSON, [layer(hourglass())])
    I['ic_timeup'] = icon(BLUE, [layer(hourglass(), k=0.8, dx=-3), layer(arrow_up(), k=0.55, dx=6, dy=4)])
    I['ic_chart'] = icon(GREEN, [layer([Rc(-9.5, 7, 9.5, 8.8, 'dark'), Rc(-8.4, 2.4, -4.2, 7, 'blue'), Rc(-2.1, -1.8, 2.1, 7, 'blue'), Rc(4.2, -5.6, 8.4, 7, 'gold'),
                                        *stroke([(-8.4, -0.6), (-3.6, -5), (0.6, -3), (6.4, -8.6)], 1.7, 'potion', 'flat', v=0.75),
                                        P([(9, -10.6), (4.2, -10), (8.4, -5.8)], 'potion', 'flat', v=0.75)])])
    I['ic_psave'] = icon(NAVY, [layer([C(-2.6, 1.6, 8.4, 'gold'), cut(C(2.4, -2.0, 6.8, 'gold'))])],
                         top=[pixel_glyph(['######', '....##', '...##.', '..##..', '.##...', '######'], 14, 2, '#f2f6ff'),
                              pixel_glyph(['####', '..##', '.##.', '####'], 18, 10, '#c9d3e3')])
    I['ic_save'] = icon(BLUE, [layer([P([(-9, -9), (6, -9), (9, -6), (9, 9), (-9, 9)], 'dark', c=(-2, -2), r=12),
                                      Rc(-5.4, -9, 4.4, -2.8, 'steel'), Rc(1.2, -8, 3.0, -4, 'dark', 'flat', v=0.2),
                                      Rc(-6.6, 0.4, 6.6, 9, 'fwhite'), Rc(-5, 3, 5, 3.8, 'blue', 'flat', v=0.5), Rc(-5, 5.6, 5, 6.4, 'blue', 'flat', v=0.5)])], glow='#a8c8ff')
    # cloud save (features/gpsave.js): a white cloud with a green arrow going up into it
    I['ic_cloud'] = icon(BLUE, [layer([C(-4.8, 2.2, 4.8, 'fwhite'), C(0.8, -1.8, 6.2, 'fwhite'), C(6.0, 2.6, 4.0, 'fwhite'), Rc(-8.4, 2.6, 9.4, 6.8, 'fwhite')], dy=-1),
                                layer(arrow_up(), k=0.46, dx=1, dy=3)], glow='#a8c8ff')
    I['ic_rank'] = icon(LILAC, [layer([Rc(-3.3, -0.6, 3.3, 9.4, 'gold'), Rc(-9.6, 3, -3.3, 9.4, 'steel'), Rc(3.3, 5, 9.6, 9.4, 'bronze'),
                                       Rc(-0.6, 1.6, 0.6, 6.4, 'gold', 'flat', v=0.15), Rc(-1.4, 1.6, 0, 2.6, 'gold', 'flat', v=0.15),
                                       P(star(0, -5.8, 4.8, 2.1), 'gold', c=(0, -5.8), r=4.8)])], glow='#fff3c8')
    I['ic_execute'] = icon(SLATE, [layer(stroke([(-10.4, 9.4), (10.4, -9.4)], 2.2, 'potion', 'flat', v=0.75)), layer([C(0, -2, 7.6, 'fwhite'), Rc(-4.4, 2.6, 4.4, 8, 'fwhite'),
                                          C(-3, -1.4, 2.1, 'dark', 'flat', v=0.1), C(3, -1.4, 2.1, 'dark', 'flat', v=0.1), P([(0, 1.4), (-1.1, 3.4), (1.1, 3.4)], 'dark', 'flat', v=0.1),
                                          *[Rc(x, 5.2, x + 0.6, 8, 'dark', 'flat', v=0.3) for x in (-2.4, -0.3, 1.8)]], k=0.92)], glow='#ff9a9a')
    ring_back = [P(ell_pts(0, 0, 10.6, 4.4, math.pi, math.tau) + ell_pts(0, 0, 9.0, 3.2, math.tau, math.pi), 'cyan', 'flat', v=0.6)]
    ring_front = [P(ell_pts(0, 0, 10.6, 4.4, 0, math.pi) + ell_pts(0, 0, 9.0, 3.2, math.pi, 0), 'cyan', 'flat', v=0.85), C(9.2, 2.6, 1.5, 'cyan', 'flat', v=1.0)]
    I['ic_orbit'] = icon(NAVY, [layer(ring_back, ang=-0.45), layer(PJ.blade_facets(PJ.shuriken_frame(), 0.3), ang=0.3, k=1.0), layer(ring_front, ang=-0.45)])
    I['ic_scythe'] = icon(GREEN, [layer(PJ.scythe(), ang=DIAG, k=0.82)], glow='#c8ffe0')
    I['ic_help'] = icon(BLUE, [layer(stroke([(-4.6, -4.2)] + [(5.0 * math.cos(a), -4.6 + 5.0 * math.sin(a)) for a in np.linspace(math.pi * 1.1, math.pi * 2.25, 7)] + [(0.2, 0.6), (0, 3.4)], 3.2, 'fwhite', 'round', c=(-2, -4), r=8)
                                      + [C(0, 8, 1.9, 'fwhite')])])
    # the festival's button: a paper lantern in the night, like the ones that hang over its gate
    I['ic_lantern'] = icon(NAVY, [layer([Rc(-0.55, -11.5, 0.55, -8, 'wood', 'flat', v=0.5), E(0, 0, 8.8, 7.4, 'potion')]
                                        + [Rc(-w, y - 0.35, w, y + 0.35, 'potion', 'flat', v=0.28) for y, w in ((-3.4, 7.4), (0.1, 8.6), (3.6, 7.4))]
                                        + [E(0, 0.1, 4.3, 5.0, 'gold', 'flat', v=0.72), E(0, 0.1, 2.6, 3.4, 'gold', 'flat', v=0.98),
                                           Rc(-4.4, -8.9, 4.4, -6.5, 'gold'), Rc(-4.4, 6.5, 4.4, 8.9, 'gold'), Rc(-0.6, 8.9, 0.6, 11.4, 'potion', 'flat', v=0.6)])], glow='#b9835c', sparkle=False)
    I['ic_bell'] = icon(TEAL, [layer([ring(0, -8.6, 1.9, 0.8, 'gold'),
                                      P([(-1.6, -7.6), (1.6, -7.6), (4.6, -5), (5.6, 1), (8.2, 4.6), (8.2, 6.4), (-8.2, 6.4), (-8.2, 4.6), (-5.6, 1), (-4.6, -5)], 'gold', c=(0, -2), r=8.5),
                                      Rc(-8.8, 5.2, 8.8, 7.2, 'gold', bias=-0.12), C(0, 8.6, 1.9, 'bronze'),
                                      P([(-3.2, -4.4), (-2.2, -4.4), (-3.4, 3), (-4.4, 3)], 'fwhite', 'flat', v=0.85)]),
                               layer(stroke([(-10.4, -5), (-10.8, -1.6)], 1.1, 'fwhite', 'flat', v=0.9) + stroke([(10.4, -5), (10.8, -1.6)], 1.1, 'fwhite', 'flat', v=0.9))])
    # the New Year event's button: the snowman who trains to be a ninja
    I['ic_newyear'] = icon(TEAL, [layer(stroke([(-6, 3), (-10.6, -0.6)], 1.3, 'wood', 'flat', v=0.45) + stroke([(6, 3), (10.6, -0.6)], 1.3, 'wood', 'flat', v=0.3) + stroke([(-9.2, 0.4), (-10.8, 1.8)], 1.1, 'wood', 'flat', v=0.45)),
                                  layer([E(0, 5.4, 8.0, 5.8, 'fwhite', bias=0.12), C(0, 3.4, 0.75, 'dark', 'flat', v=0.3), C(0, 6.6, 0.75, 'dark', 'flat', v=0.3)]),
                                  layer([P([(5.0, -7.2), (10.0, -9.8), (9.0, -6.6)], 'potion', 'flat', v=0.55), P([(5.0, -6.4), (10.6, -5.2), (7.4, -4.0)], 'potion', 'flat', v=0.4)]),
                                  layer([E(0, -4.4, 6.6, 5.8, 'fwhite', bias=0.12), P([(-6.5, -8.0), (6.5, -8.0), (6.7, -5.2), (-6.7, -5.2)], 'potion', 'flat', v=0.62), Rc(-6.4, -8.0, 1.0, -7.2, 'potion', 'flat', v=0.85),
                                         Rc(-3.4, -4.4, -2.0, -1.8, 'dark', 'flat', v=0.1), Rc(2.0, -4.4, 3.4, -1.8, 'dark', 'flat', v=0.1), P([(-0.9, -2.4), (0.9, -2.4), (0.2, 0.6), (-0.2, 0.6)], 'fire', 'flat', v=0.62),
                                         Rc(-5.4, -2.0, -4.0, -1.0, 'pink', 'flat', v=0.75), Rc(4.0, -2.0, 5.4, -1.0, 'pink', 'flat', v=0.75)])], glow='#c8f0f0')
    I['ic_goal'] = icon(GREEN, [layer([P([(-11, 10.4), (-9, 7.4), (-4.4, 7.4), (-2.4, 10.4)], 'leaf'),
                                       Rc(-7.6, -9.6, -6.0, 9, 'wood'), C(-6.8, -10, 1.5, 'gold'),
                                       P([(-6, -9), (2, -10), (9.4, -7.6), (4.8, -4.6), (9.4, -1.2), (1, 0.6), (-6, -0.4)], 'fred', c=(1, -6), r=9)])])
    # Yıldız Taşı: a star cut from blue stone (it used to be the pack's clover, which stands for luck)
    I['ic_starstone'] = icon(NAVY, [layer(cut_star('spirit'))], glow='#8fb4ff')
    I['ic_star'] = icon(NAVY, [layer([P(star(0, 0.8, 10.4, 4.6), 'gold', c=(0, 0), r=10), P(star(-0.6, 0, 4.6, 2.1), 'gold', 'flat', v=0.95)])])
    I['ic_angry'] = icon(LILAC, [layer(sum((stroke([(sx * 2.0, sy * 8.6), (sx * 2.6, sy * 4.4), (sx * 4.4, sy * 2.6), (sx * 8.6, sy * 2.0)], 2.8, 'potion', 'round', c=(sx * 4, sy * 4), r=6)
                                            for sx, sy in ((1, 1), (-1, 1), (1, -1), (-1, -1))), []))], glow='#ffd0d6')
    I['ic_agile'] = icon(TEAL, [layer(stroke([(-9.6, -5.4), (1.6, -5.4)], 2.4, 'fwhite', 'flat', v=0.9) + stroke([(-7.0, 0), (5, 0)], 2.4, 'fwhite', 'flat', v=0.9)
                                      + stroke([(-9.6, 5.4), (0.4, 5.4)], 2.4, 'fwhite', 'flat', v=0.9)
                                      + [P([(3.6, -8), (10.4, 0), (3.6, 8), (6.0, 0)], 'gold', c=(6, -2), r=8)])])
    I['ic_paw'] = icon(TAN, [layer([E(0, 4.2, 5.8, 4.8, 'paper'), E(-6.8, -1.2, 2.1, 2.8, 'paper'), E(-2.6, -5.8, 2.3, 3.0, 'paper'),
                                    E(2.6, -5.8, 2.3, 3.0, 'paper'), E(6.8, -1.2, 2.1, 2.8, 'paper')])])
    I['ic_wave'] = icon(BLUE, [layer([ring(0, 0, 10.2, 8.4, 'cyan', 'flat', v=0.62), ring(0, 0, 6.6, 4.8, 'cyan', 'flat', v=0.8), C(0, 0, 2.6, 'cyan', 'flat', v=1.0)])])
    cells = []
    for r in range(3):
        for c in range(4):
            x, y = -6.6 + c * 4.0, -0.6 + r * 3.4
            cells.append(Rc(x, y, x + 2.2, y + 2.0, 'gold' if (r, c) == (2, 2) else 'dark', 'flat', v=0.9 if (r, c) == (2, 2) else 0.45))
    I['ic_week'] = icon(GREEN, [layer([Rc(-9, -6, 9, 9.6, 'fwhite'), Rc(-9, -8.2, 9, -3.2, 'potion'), *cells,
                                       C(-5, -9.2, 1.4, 'steel'), C(5, -9.2, 1.4, 'steel')])])
    I['ic_volume'] = icon(TEAL, [layer([arc(-0.5, 0, 5.0, 3.4, -0.85, 0.85, 'fwhite', v=0.92), arc(-0.5, 0, 9.4, 7.8, -0.9, 0.9, 'fwhite', v=0.92)], dx=3),
                                 layer([P([(-9.4, -3.2), (-5, -3.2), (0, -8.4), (1.2, -8.4), (1.2, 8.4), (0, 8.4), (-5, 3.2), (-9.4, 3.2)], 'steel', c=(-3, -1), r=9)], dx=-1)])
    I['ic_music'] = icon(PURPLE, [layer([Rc(-3.0, -5.8, -1.6, 6, 'fwhite', 'flat', v=0.9), Rc(6.4, -8.4, 7.8, 3.8, 'fwhite', 'flat', v=0.9),
                                         P([(-3.0, -5.8), (7.8, -8.6), (7.8, -5.6), (-3.0, -2.8)], 'fwhite', c=(2, -7), r=7),
                                         E(-5.2, 6.2, 3.2, 2.4, 'fwhite', c=(-6, 5), r=3.4), E(4.2, 4.0, 3.2, 2.4, 'fwhite', c=(3, 3), r=3.4)])])
    I['ic_noads'] = icon(CRIMSON, [layer([Rc(-8, -6.6, 8, 5.6, 'dark'), Rc(-6.4, -5, 6.4, 4.0, 'blue', 'flat', v=0.5), P([(-2, -3), (3, -0.5), (-2, 2)], 'fwhite', 'flat', v=0.95),
                                          Rc(-1.8, 5.6, 1.8, 7.4, 'dark'), Rc(-5, 7.4, 5, 8.8, 'dark')]),
                                   layer([arc(0, 0, 10.6, 8.4, 0, math.pi, 'potion', v=0.8, n=18), arc(0, 0, 10.6, 8.4, math.pi, math.tau, 'potion', v=0.8, n=18),
                                          P([PJ.rot(p, math.pi / 4) for p in ((-8.8, -1.2), (8.8, -1.2), (8.8, 1.2), (-8.8, 1.2))], 'potion', 'flat', v=0.8)])], glow='#ffb0b8')
    I['ic_upq'] = icon(GREEN, [layer(arrow_up())], glow='#e4ffb0')
    I['ic_goldsoul'] = icon(PURPLE, [layer([P([(0, -11), (3.8, -5.6), (3.0, -2.6), (0, -1.6), (-3.0, -2.6), (-3.8, -5.6)], 'spirit', 'glow', c=(0, -4.6), rad=(4.4, 5.6), bias=0.1)]),
                                     layer(coin(0, 3, 7.4))], glow='#ffe6a0')
    I['ic_goldrain'] = icon(GREEN, [layer(stroke([(-5, -11), (-5, -8.6)], 0.9, 'fwhite', 'flat', v=0.8) + stroke([(4, -7.4), (4, -5)], 0.9, 'fwhite', 'flat', v=0.8)
                                          + coin(-5, -4.2, 4.0) + coin(4.4, -0.2, 4.4) + coin(-2.2, 6.2, 4.2))], glow='#fff0a0')
    I['ic_lifesteal'] = icon(LILAC, [layer([Rc(-2.4, -7.4, 2.4, -2.6, 'glass', 'flat', v=0.55), Rc(-3.4, -8.4, 3.4, -6.8, 'glass'), Rc(-2.0, -10.8, 2.0, -8.2, 'wood'),
                                            C(0, 3.2, 7.2, 'potion'), P(heart(0, 3.4, 3.6), 'fwhite', 'flat', v=0.95), P([(-4.6, -0.6), (-3.6, -1.4), (-3.6, 3), (-4.6, 3)], 'potion', 'flat', v=0.95)])])
    I['ic_pierce'] = icon(TEAL, [layer(lance(), ang=DIAG, k=0.95)])
    I['ic_blade'] = icon(CRIMSON, [layer(katana(), ang=DIAG, k=0.95)])
    I['ic_treasure'] = icon(BROWN, [layer([P([(-9.4, -2), (-9.4, -5.4), (-7.4, -8.4), (7.4, -8.4), (9.4, -5.4), (9.4, -2)], 'wood', c=(-2, -6), r=9),
                                           Rc(-9.4, -2, 9.4, 8.4, 'wood'), Rc(-9.4, -2.9, 9.4, -1.2, 'gold'),
                                           Rc(-6.6, -8.4, -5, 8.4, 'gold'), Rc(5, -8.4, 6.6, 8.4, 'gold'), Rc(-2, -3.6, 2, 1.6, 'gold'), Rc(-0.5, -1.8, 0.5, 0.4, 'dark', 'flat', v=0.1)])], glow='#ffd98a')
    I['ic_bosshunt'] = icon(SLATE, [layer(greatsword(), ang=DIAG, k=0.92)])
    I['ic_elite'] = icon(BLUE, [layer([ring(-7.2, -4.6, 3.2, 1.7, 'steel'), ring(7.2, -4.6, 3.2, 1.7, 'steel'),
                                       P([(-7.2, -9), (7.2, -9), (6.2, -2.6), (3.0, 0.8), (-3.0, 0.8), (-6.2, -2.6)], 'steel', c=(-1, -6), r=8.5),
                                       Rc(-1.3, 0.6, 1.3, 5, 'steel'), Rc(-5, 5, 5, 7.6, 'steel'), Rc(-6.6, 7.4, 6.6, 9.2, 'dsteel'),
                                       P(star(0, -4.6, 2.8, 1.2), 'gold', 'flat', v=0.85)])], glow='#d8ecff')
    I['ic_key'] = icon(PURPLE, [layer([ring(-6.6, 0, 4.6, 2.0, 'gold'), Rc(-2.4, -1.1, 10, 1.1, 'gold'), Rc(6.2, 1, 7.6, 4.4, 'gold'), Rc(8.6, 1, 10, 3.4, 'gold'),
                                       C(-6.6, -2.6, 0.7, 'gold', 'flat', v=1.0)], ang=-0.62)], glow='#ffe6a0')
    I['ic_cards'] = icon(SLATE, [layer(card([P([(0, -3.4), (2.6, 0), (0, 3.4), (-2.6, 0)], 'potion', c=(0, 0), r=3.4)]), ang=-0.42, dx=-5, dy=1),
                                 layer(card([C(0, 0, 2.8, 'blue')]), ang=0.42, dx=5, dy=1),
                                 layer(card([P(star(0, 0.3, 3.4, 1.5), 'gold', c=(0, 0), r=3.4)]), dy=-1)])
    I['ic_letter'] = icon(GREEN, [layer([Rc(-9.6, -6.4, 9.6, 7.4, 'paper', c=(-3, -3), r=11), P([(-9.6, 7.4), (-1.4, 0.6), (1.4, 0.6), (9.6, 7.4)], 'paper', 'flat', v=0.45),
                                         P([(-9.6, -6.4), (9.6, -6.4), (0, 2.2)], 'paper', c=(-2, -5), r=9, bias=0.08), C(0, 1.6, 2.6, 'potion')])])
    I['ic_trial'] = icon(TEAL, [layer([Rc(-7, -6.8, 7, 6.8, 'paper', c=(-2, -3), r=9), *[Rc(-4.8, y, 4.8, y + 0.8, 'paper', 'flat', v=0.25) for y in (-4, -1.6, 0.8)],
                                       C(3, 4, 1.9, 'potion'), Rc(-9.4, -9.4, 9.4, -6.4, 'wood'), Rc(-9.4, 6.4, 9.4, 9.4, 'wood')])])
    I['ic_scroll'] = icon(BROWN, [layer(scroll_rolled(), ang=-0.55), layer([P([(0, -4), (2.2, -0.6), (1.4, 1.8), (0, 2.4), (-1.4, 1.8), (-2.2, -0.6)], 'fire', 'glow', c=(0, 0), rad=(2.6, 3.6), bias=0.15)], dx=-5, dy=4)])
    I['ic_giant'] = icon(ORANGE, [layer(club(), ang=DIAG, k=0.9)])
    I['ic_stamp'] = icon(TEAL, [layer([E(0, 8.8, 6.6, 1.4, 'potion', 'flat', v=0.45), C(0, -7.6, 3.4, 'wood'), Rc(-1.7, -5, 1.7, 0, 'wood'),
                                       Rc(-7.4, 0, 7.4, 4.2, 'dark'), Rc(-7.4, 4.2, 7.4, 6.4, 'potion')])])
    I['ic_axe'] = icon(CRIMSON, [layer(axe(), ang=DIAG, k=0.86)])
    I['ic_ninjaku'] = icon(TEAL, [layer(ninjaku(), ang=DIAG, k=0.95)])
    I['ic_fork'] = icon(BLUE, [layer(trident(), ang=DIAG, k=0.86)])
    I['ic_daily'] = icon(GREEN, [layer([Rc(-8.6, -1, 8.6, 9.4, 'potion'), Rc(-9.8, -4.8, 9.8, -1, 'potion', bias=0.1),
                                        Rc(-1.5, -4.8, 1.5, 9.4, 'gold'), Rc(-9.8, -3.6, 9.8, -2.2, 'gold', 'flat', v=0.55),
                                        E(-3.8, -7.4, 3.4, 2.3, 'gold'), E(3.8, -7.4, 3.4, 2.3, 'gold'), C(0, -6.6, 1.6, 'gold', bias=0.1)])], glow='#e4ffb0')
    I['ic_gear'] = icon(SLATE, [layer(gear_shapes(), ang=0.2)])
    # the squad's picture for friends (features/share.js): a photograph of a hooded ninja in the green, a gold star under it
    I['ic_phone'] = icon(PURPLE, [set_by_hand(PHONE, 6, 2, PHONE_INKS)], glow='#e4ccff')
    I['ic_photo'] = icon(TEAL, [set_by_hand(PHOTO, 3, 2, PHOTO_INKS)], glow='#fff3c8')
    return I


def rot_ell(cx, cy, rx, ry, ang, n=16):
    return [(cx + PJ.rot((rx * math.cos(i / n * math.tau), ry * math.sin(i / n * math.tau)), ang)[0],
             cy + PJ.rot((rx * math.cos(i / n * math.tau), ry * math.sin(i / n * math.tau)), ang)[1]) for i in range(n)]


NEOPLATE = '#22305a'


def build_skins():
    """effect-skin icons (fxi_*) and the Neo Ninja emblem, in the same plate style"""
    I = {}
    flame = [P([(0, -10.5), (2.6, -5.4), (5.6, -7), (6.6, -0.6), (4.8, 5.4), (0, 8.4), (-4.8, 5.4), (-6.6, -0.4), (-5, -4.6), (-2.6, -2.2)], 'fire', 'glow', c=(0, 2.6), rad=(7.6, 10.5)),
             P([(0, -3), (2.6, 1.4), (2, 5), (0, 6.4), (-2, 5), (-2.6, 1.4)], 'fire', 'flat', v=0.97)]
    I['fxi_dragon'] = icon(CRIMSON, [layer(flame)], glow='#ffc070')
    petals = [P(rot_ell(x, 6, 3.2, 2.0, a), 'blue', c=(x, 6), r=3.4) for x, a in ((-6, 0.5), (6, -0.5), (0, 0))]
    bolt = [P([(3.4, -11), (-4.6, 0.6), (-0.4, 0.6), (-3.6, 10.6), (5.4, -2.4), (1.2, -2.4), (5.0, -11)], 'gold', c=(0, -2), r=10, bias=0.15)]
    I['fxi_lotus'] = icon(NAVY, [layer(petals), layer(bolt)], glow='#b8dcff')
    bloom = [P(rot_ell(5.2 * math.cos(a), 5.2 * math.sin(a), 4.6, 3.6, a), 'sakura', c=(5.2 * math.cos(a), 5.2 * math.sin(a)), r=4.8)
             for a in [-math.pi / 2 + k * math.tau / 5 for k in range(5)]]
    bloom += [C(0, 0, 2.6, 'sakura', 'flat', v=0.25), C(0, 0, 1.4, 'gold', 'flat', v=0.9)]
    I['fxi_sakura'] = icon(LILAC, [layer(bloom)], glow='#fff0f6')
    I['fxi_moon'] = icon(PURPLE, [layer([C(-1.4, 0.8, 8.8, 'moon'), cut(C(3.8, -2.6, 7.4, 'moon'))]),
                                  layer([P(star(6.2, 4.8, 2.6, 1.0, 4), 'fwhite', 'flat', v=0.95), P(star(7.6, -7.4, 2.0, 0.8, 4), 'gold', 'flat', v=0.9)])], glow='#e8e4ff')
    pins = []
    for i in (-3.2, 0, 3.2):
        pins += [Rc(i - 0.8, -10.4, i + 0.8, -6, 'cyan', 'flat', v=0.9), Rc(i - 0.8, 6, i + 0.8, 10.4, 'cyan', 'flat', v=0.9)]
        pins += [Rc(-10.4, i - 0.8, -6, i + 0.8, 'pink', 'flat', v=0.8), Rc(6, i - 0.8, 10.4, i + 0.8, 'pink', 'flat', v=0.8)]
    I['fxi_neon'] = icon(NEOPLATE, [layer(pins), layer([Rc(-6.2, -6.2, 6.2, 6.2, 'dark'), Rc(-3.8, -3.8, 3.8, 3.8, 'cyan', 'flat', v=0.75), Rc(-1.4, -1.4, 1.4, 1.4, 'cyan', 'flat', v=1.0)])], glow='#2f6f9a')
    fan = []
    for k, (mat, v) in enumerate((('fire', 0.8), ('blue', 0.7), ('sakura', 0.75), ('violet', 0.75), ('cyan', 0.8))):
        a0 = -math.pi / 2 + k * 0.38
        tip1 = (-6 + 16.5 * math.cos(a0 - 0.15), 7.5 + 16.5 * math.sin(a0 - 0.15)); tip2 = (-6 + 16.5 * math.cos(a0 + 0.15), 7.5 + 16.5 * math.sin(a0 + 0.15))
        fan.append(P([(-6, 7.5), tip1, tip2], mat, 'flat', v=v))
    I['fxi_all'] = icon(TAN, [layer(fan + [C(-6, 7.5, 2.2, 'gold')])], glow='#fff0c8')
    # Havai Fişek: a firework open in the night, painted dot by dot (an ink line round every spark would only be noise):
    # one quarter of it, laid down four times
    im = icon(NAVY, [], sparkle=False); px = im.load(); q = {}
    for y in range(11):
        for x in range(11):
            d = math.hypot(x + 0.5, y + 0.5)
            if d < 10.4 and ((x + y) % 2 == 0 or d < 7): q[x, y] = mix(rgba(NAVY), rgba('#ffb35a'), 0.1 + 0.2 * max(0, 1 - d / 9))
    for r, h in enumerate(('#ffffff', '#ffffff', '#ffffff', '#fff0b0', '#ffe08a', '#ffc04a', '#ff9a3a', '#ff6a3a', '#e8404a')): q[r, 0] = q[0, r] = rgba(h)
    for r, h in enumerate(('#ffffff', '#ffffff', '#fff0b0', '#ffd76a', '#ffa83a', '#ff6a3a')): q[r, r] = rgba(h)
    for (x, y), h in {(4, 2): '#ffd76a', (6, 3): '#ff8a4a', (8, 3): '#ff6a7a', (8, 4): '#ff6a7a', (7, 7): '#8ff0ff', (8, 8): '#d8fcff', (10, 0): '#ffe08a'}.items(): q[x, y] = q[y, x] = rgba(h)
    for (x, y), c in q.items():
        for X in (12 + x, 11 - x):
            for Y in (12 + y, 11 - y): px[X, Y] = c
    I['fxi_hanabi'] = im
    hexo = [(9.6 * math.cos(math.pi / 6 + k * math.pi / 3), 9.6 * math.sin(math.pi / 6 + k * math.pi / 3)) for k in range(6)]
    hexi = [(7.4 * math.cos(math.pi / 6 + k * math.pi / 3), 7.4 * math.sin(math.pi / 6 + k * math.pi / 3)) for k in range(6)]
    I['ic_neo'] = icon(NEOPLATE, [layer([P(hexo, 'cyan', 'flat', v=0.72), P(hexi, 'dark', 'flat', v=0.35),
                                         *stroke([(-3.4, 4.4), (-3.4, -4.4), (3.4, 4.4), (3.4, -4.4)], 1.9, 'cyan', 'flat', v=0.97),
                                         C(0, -8.5, 0.9, 'pink', 'flat', v=0.9), C(0, 8.5, 0.9, 'pink', 'flat', v=0.9)])], glow='#2f6f9a')
    return I


def sprite_only(shapes, size, k=1.0, ang=0.0):
    im = PJ.render(shapes, size, ang, 0.3, k=k)
    return im.crop(im.getbbox())


def build_items():
    """plate-less pictures used inline (currency, pack art): same lighting and ink outline as the icons"""
    I = {}
    I['coin'] = sprite_only([C(0, 0, 5.6, 'gold', bias=0.22), ring(0, 0, 4.2, 3.3, 'gold', 'flat', v=0.45),
                             arc(0, 0, 5.0, 4.0, math.pi * 1.0, math.pi * 1.5, 'gold', v=0.99, n=6), Rc(-0.8, -2.0, 0.8, 2.0, 'gold', 'flat', v=0.45)], 14)
    I['cup'] = sprite_only([ring(-6.2, -4.2, 2.8, 1.3, 'gold'), ring(6.2, -4.2, 2.8, 1.3, 'gold'),
                            P([(-6.2, -7.6), (6.2, -7.6), (5.2, -1.4), (2.2, 1.8), (-2.2, 1.8), (-5.2, -1.4)], 'gold', c=(-1, -5), r=7.5, bias=0.05),
                            Rc(-1.1, 1.6, 1.1, 4.4, 'gold'), Rc(-4.2, 4.4, 4.2, 6.2, 'gold'), Rc(-5.4, 6.0, 5.4, 7.8, 'bronze'),
                            P(star(0, -3.6, 2.4, 1.0), 'fwhite', 'flat', v=0.95)], 18)
    I['play'] = sprite_only([C(0, 0, 6.0, 'potion', bias=0.05), P([(-2.2, -3.8), (4.0, 0), (-2.2, 3.8)], 'fwhite', 'flat', v=0.95),
                             arc(0, 0, 5.2, 4.3, math.pi * 1.05, math.pi * 1.45, 'potion', v=0.95, n=5)], 14)
    gems = []
    for x, y, mat, s in ((-5.6, -2.8, 'blue', 1.0), (5.4, -3.4, 'ruby', 0.9), (0.2, -5.6, 'blue', 1.15), (-2.4, -1.0, 'jade', 0.8), (3.0, -0.6, 'violet', 0.85)):
        gems.append(P([(x - 2.6 * s, y - 0.6 * s), (x - 1.4 * s, y - 2.2 * s), (x + 1.4 * s, y - 2.2 * s), (x + 2.6 * s, y - 0.6 * s), (x, y + 2.8 * s)], mat, c=(x - 1, y - 1), r=3 * s, bias=0.1))
        gems.append(P([(x - 1.4 * s, y - 2.2 * s), (x - 0.4 * s, y - 2.2 * s), (x - 1.2 * s, y - 0.6 * s), (x - 2.2 * s, y - 0.6 * s)], mat, 'flat', v=1.0))
    hoard = [P([(-9.6, 0.4), (-8.6, -4.2), (8.6, -4.2), (9.6, 0.4)], 'wood', bias=-0.2),
             E(0, -0.6, 9.0, 3.4, 'gold', bias=0.05), *coin(-6.6, -1.6, 1.8), *coin(6.4, -0.6, 1.8)] + gems + [
             Rc(-9.6, 0, 9.6, 9, 'wood'), Rc(-9.6, 0, 9.6, 1.6, 'gold'), Rc(-6.8, 0, -5.2, 9, 'gold'), Rc(5.2, 0, 6.8, 9, 'gold'),
             Rc(-1.8, 2.0, 1.8, 5.6, 'gold'), Rc(-0.5, 3.2, 0.5, 4.8, 'dark', 'flat', v=0.1)]
    I['gem_hoard'] = sprite_only(hoard, 24)
    return I


def make(only=()):   # only: the names to write (python3 tools/ui_icons.py ic_photo), all of them when left out
    I = build(); I.update(build_skins()); I.update(build_items())
    for name, im in I.items():
        if only and name not in only: continue
        im.resize((im.width * 4, im.height * 4), Image.NEAREST).save(os.path.join(UIDIR, name + '.png'), optimize=True)
    print('ui icons:', len(I))
    return I


if __name__ == '__main__':
    make(sys.argv[1:])

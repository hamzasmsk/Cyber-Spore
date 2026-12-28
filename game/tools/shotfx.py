"""Shot effects drawn on the art-pixel grid (used by build_neo.py, appended to the game atlas).

Every effect is drawn at the same pixel size as the characters (it is shown at scale 1, never at half or 1.5x),
with hard pixels and a short palette per material, so impacts read as part of the art instead of a scaled blur.

  sxh_<pal>_<dir>_<f>   impact spark, 8 directions (dir 0 = the shot flew right, clockwise), 4 frames, 23x23.
                        A white-hot core with a dark rim, rays spraying back toward the thrower and to the sides.
  sxc_<pal>_<f>         critical burst, 5 frames, 31x31: core, 8 rays, then a broken ring.
  sxr_<pal>_<dir>_<f>   release flash at the hand, 8 directions, 3 frames, 15x15: core and a forward cone.
  sxg_<f>               glint on a steel blade, 3 frames, 7x7.

Palettes run white -> light -> mid -> dark rim (the rim keeps a spark readable on snow and sand).
"""
import math

import numpy as np
from PIL import Image


def rgba(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)


PAL = {
    'steel':  ['#ffffff', '#fff2c2', '#ffc94d', '#b5601b'],   # hot metal "tink"
    'wood':   ['#ffffff', '#fff0cc', '#e8b468', '#7a4a20'],
    'ice':    ['#ffffff', '#d9fbff', '#7fe3f2', '#2f7aa0'],
    'fire':   ['#fff8d0', '#ffe18d', '#ff8a3c', '#a8302a'],
    'magic':  ['#ffffff', '#ffe1f4', '#e08ad0', '#6b3fa0'],
    'neon':   ['#ffffff', '#d9fbff', '#3fd0e8', '#1b5f8c'],
    'laser':  ['#ffffff', '#ffd6ef', '#ff4fb0', '#7a1f5c'],
    'spirit': ['#ffffff', '#d9f2ff', '#6fb6ff', '#3550b8'],
    'gold':   ['#ffffff', '#fff6d6', '#ffd36b', '#b07a20'],
    'jade':   ['#ffffff', '#d8ffee', '#4fe6a0', '#0f6a48'],
    'void':   ['#ffffff', '#efe4ff', '#a47cf5', '#3c1f80'],
    'sakura': ['#ffffff', '#ffe6f0', '#ff8ab8', '#a03468'],
}


class Canvas:
    def __init__(self, n):
        self.n = n; self.c = n // 2
        self.a = np.zeros((n, n, 4), np.uint8)

    def put(self, x, y, col):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < self.n and 0 <= y < self.n:
            self.a[y, x] = col

    def ray(self, ang, r0, r1, cols):
        """A 1-px ray from radius r0 to r1 (inclusive) at angle ang; cols[i] colours the i-th pixel from r0
        (the last colour repeats). Diagonals step one pixel per pixel, so 45-degree rays stay unbroken."""
        dx, dy = math.cos(ang), math.sin(ang)
        diag = abs(abs(dx) - abs(dy)) < 0.2
        k = 1 / max(abs(dx), abs(dy)) if diag else 1
        for i, r in enumerate(range(r0, r1 + 1)):
            self.put(self.c + dx * r * k, self.c + dy * r * k, cols[min(i, len(cols) - 1)])

    def disk(self, r, col, cx=None, cy=None):
        cx = self.c if cx is None else cx; cy = self.c if cy is None else cy
        for y in range(-r, r + 1):
            for x in range(-r, r + 1):
                if x * x + y * y <= r * r + r * 0.8:
                    self.put(cx + x, cy + y, col)

    def ring(self, r, col, dash=0):
        """1-px circle; dash > 0 leaves gaps (every dash-th pair of steps skipped)."""
        steps = max(16, int(r * 8))
        seen = set()
        for i in range(steps):
            a = i / steps * math.tau
            p = (int(round(self.c + math.cos(a) * r)), int(round(self.c + math.sin(a) * r)))
            if p in seen:
                continue
            seen.add(p)
            if dash and (i * dash // steps) % 2:
                continue
            self.put(*p, col)

    def rim(self, col):
        """1-px dark rim around the opaque pixels (8-neighbourhood) - drawn under everything."""
        o = self.a[:, :, 3] > 0
        p = np.pad(o, 1)
        nb = np.zeros_like(o)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                nb |= p[1 + dy:1 + dy + self.n, 1 + dx:1 + dx + self.n]
        ring = nb & ~o
        self.a[ring] = col

    def image(self):
        return Image.fromarray(self.a, 'RGBA')


def spark(pal, d, f):
    """Impact spark. The shot travelled along angle th; the splash sprays back (th + pi) and sideways."""
    W, L, M, D = [rgba(h) for h in PAL[pal]]
    th = d * math.pi / 4
    cv = Canvas(23)
    back = th + math.pi
    # (offset from the back direction, ray length per frame)
    rays = [(0, (4, 7, 9, 10)), (0.75, (3, 6, 7, 8)), (-0.75, (3, 6, 7, 8)), (1.57, (2, 4, 5, 0)), (-1.57, (2, 4, 5, 0)),
            (2.36, (2, 3, 0, 0)), (-2.36, (2, 3, 0, 0))]
    if f == 0:   # rim around the core only, then the rays over it (a rim on the rays made them stubby)
        cv.disk(2, W); cv.rim(D)
        for off, ln in rays:
            cv.ray(back + off, 3, 3 + ln[0], [W, W, L, M])
        cv.disk(2, W)
    elif f == 1:
        cv.disk(1, L); cv.put(cv.c, cv.c, W)
        for off, ln in rays:
            cv.ray(back + off, 2, 1 + ln[1], [W, W, L, L, M])
    elif f == 2:
        for off, ln in rays:
            if ln[2]:
                cv.ray(back + off, max(2, ln[2] - 2), ln[2], [L, M, M])
    else:
        for off, ln in rays:
            if ln[3]:
                cv.ray(back + off, ln[3], ln[3], [M if off == 0 else D])
    return cv.image()


def crit(pal, f):
    W, L, M, D = [rgba(h) for h in PAL[pal]]
    cv = Canvas(31)
    card = [k * math.pi / 2 for k in range(4)]
    diag = [math.pi / 4 + k * math.pi / 2 for k in range(4)]
    if f == 0:
        cv.disk(3, W)
        for a in card:
            cv.ray(a, 4, 9, [W, W, L, L, M])
        for a in diag:
            cv.ray(a, 3, 6, [W, L, M])
        cv.rim(D)
        cv.disk(2, W)
    elif f == 1:
        cv.disk(2, L); cv.disk(1, W)
        for a in card:
            cv.ray(a, 4, 12, [W, W, L, L, L, M])
        for a in diag:
            cv.ray(a, 4, 8, [W, L, L, M])
        cv.ring(7, L, dash=0)
    elif f == 2:
        cv.ring(9, L, dash=8)
        for a in card:
            cv.ray(a, 10, 13, [L, M])
        for a in diag:
            cv.ray(a, 7, 9, [M])
    elif f == 3:
        cv.ring(12, M, dash=10)
        for a in card:
            cv.ray(a, 14, 14, [D])
    else:
        cv.ring(14, D, dash=14)
    return cv.image()


def release(pal, d, f):
    W, L, M, D = [rgba(h) for h in PAL[pal]]
    th = d * math.pi / 4
    cv = Canvas(15)
    if f == 0:
        cv.disk(1, W)
        cv.ray(th, 2, 6, [W, W, L, L, M])
        cv.ray(th + 0.55, 2, 5, [W, L, L, M])
        cv.ray(th - 0.55, 2, 5, [W, L, L, M])
        cv.ray(th + math.pi / 2, 2, 2, [M]); cv.ray(th - math.pi / 2, 2, 2, [M])
    elif f == 1:
        for k in (-2, -1, 0, 1, 2):
            a = th + k * 0.32
            cv.put(cv.c + math.cos(a) * 5, cv.c + math.sin(a) * 5, L if abs(k) < 2 else M)
        cv.put(cv.c + math.cos(th + 1.6) * 3, cv.c + math.sin(th + 1.6) * 3, M)
        cv.put(cv.c + math.cos(th - 1.6) * 3, cv.c + math.sin(th - 1.6) * 3, M)
    else:
        for k in (-1, 0, 1):
            a = th + k * 0.4
            cv.put(cv.c + math.cos(a) * 6.6, cv.c + math.sin(a) * 6.6, M if k else L)
    return cv.image()


def glint(f):
    W, L = rgba('#ffffff'), rgba('#dfe9ff')
    cv = Canvas(7)
    arms = {0: [L], 1: [W, W, L], 2: [L, L]}[f]
    cv.put(cv.c, cv.c, W)
    for a in (0, math.pi / 2, math.pi, -math.pi / 2):
        cv.ray(a, 1, len(arms), arms)
    return cv.image()


def make(add, anim):
    for pal in PAL:
        for d in range(8):
            for f in range(4):
                add(f'sxh_{pal}_{d}_{f}', spark(pal, d, f))
            for f in range(3):
                add(f'sxr_{pal}_{d}_{f}', release(pal, d, f))
            anim[f'sxh_{pal}_{d}'] = 4; anim[f'sxr_{pal}_{d}'] = 3
        for f in range(5):
            add(f'sxc_{pal}_{f}', crit(pal, f))
        anim[f'sxc_{pal}'] = 5
    for f in range(3):
        add(f'sxg_{f}', glint(f))
    anim['sxg'] = 3


if __name__ == '__main__':   # preview sheet: python3 tools/shotfx.py out.png
    import sys
    frames = []
    make(lambda n, im: frames.append((n, im)), {})
    pick = [n for n, _ in frames if n.startswith(('sxh_steel_0', 'sxh_steel_3', 'sxc_steel', 'sxr_steel_6', 'sxg', 'sxh_ice_2', 'sxc_fire', 'sxh_neon_5'))]
    ims = [im for n, im in frames if n in pick]
    S = 6; W = sum(im.width * S + 8 for im in ims[:12]); rows = [ims[i:i + 12] for i in range(0, len(ims), 12)]
    sheet = Image.new('RGBA', (W, sum(max(i.height for i in r) * S + 8 for r in rows)), (214, 160, 92, 255))
    y = 0
    for r in rows:
        x = 0
        for im in r:
            sheet.alpha_composite(im.resize((im.width * S, im.height * S), Image.NEAREST), (x, y)); x += im.width * S + 8
        y += max(i.height for i in r) * S + 8
    sheet.save(sys.argv[1])

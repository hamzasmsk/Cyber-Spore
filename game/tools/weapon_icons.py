"""Weapon icons (assets/ui/wi_<spr>.png, wb_<spr>.png without the tile): every weapon drawn the same premium way so the
arsenal reads as one set.

32 art pixels, stored x3 (96 px). Each tile shows the weapon's real in-game sprite (tools/projectiles.py, re-rendered
larger from the same vector shapes, pointing up and to the right, or a spin frame) with:
  - a radial light in the weapon's element colour, posterised into hard steps with an ordered dither between them
  - a pattern by family: a circuit grid for Neo Ninja, light rays for Efsanevi and up, a prism burst for store weapons
  - a two-step rim light around the weapon and a soft ground shadow under it
  - a bevelled frame in the weapon's rarity colour (Sıradan steel, Nadir blue, Destansı violet, Efsanevi gold,
    Mitik crimson, Özel prismatic) with a rarity gem, gold corner brackets from Efsanevi up, and corner sparkles
Called by build_neo.py (so a full asset rebuild ends with these); also runs on its own:
    python3 tools/weapon_icons.py
"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import projectiles as PJ   # noqa: E402

UIDIR = os.path.normpath(os.path.join(HERE, '..', 'assets', 'ui'))
INK = (19, 27, 27, 255)
N = 32          # art pixels per icon
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0


def rgba(h, a=255):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (a,)


def mix(c1, c2, k):
    return tuple(round(c1[i] + (c2[i] - c1[i]) * k) for i in range(3)) + (255,)


# rarity frames: light bevel, body, dark bevel, gem
RARITY = {
    'common': ('#dfe6f2', '#8e9bb4', '#3e4760'),
    'rare':   ('#b8e4ff', '#4596e6', '#1c3f82'),
    'epic':   ('#ecc8ff', '#a35ce6', '#4a1f80'),
    'legend': ('#fff3b0', '#e6ae34', '#7a4a10'),
    'mythic': ('#ffc6b8', '#e8434f', '#6e0f1e'),
    'excl':   ('#fff6d6', '#ffcf5a', '#8a4a12'),
}
PRISM = ['#ffcf5a', '#ff8ab8', '#b48cff', '#6fd8ff', '#7ff0b8', '#ffcf5a']   # store weapons: the frame runs through these

# per weapon: tile (dark), element light, sparkle colour, rarity, pattern
STYLE = {
    'Shuriken':      ('#2c3550', '#7f95c4', '#f2f7ff', 'common', None),
    'Kunai':         ('#1f3633', '#6a9e96', '#e3fbf2', 'common', None),
    'Arrow':         ('#28401a', '#8db55a', '#f7fbd2', 'common', None),
    'BigKunai':      ('#2c1d4a', '#9a72d8', '#f3e8ff', 'rare', None),
    'ShurikenMagic': ('#40183a', '#d266b4', '#ffe8f6', 'rare', None),
    'IceSpike':      ('#143a58', '#55b4d6', '#e3fcff', 'rare', None),
    'Fireball':      ('#4a160c', '#e86a2c', '#fff4c4', 'epic', None),
    'BigEnergyBall': ('#18215c', '#6688ea', '#e3f5ff', 'epic', None),
    'Plasma':        ('#0e1630', '#2f9cc0', '#b0f8ff', 'epic', 'grid'),
    'Laser':         ('#1a0f2c', '#b03d88', '#ffdcf1', 'epic', 'grid'),
    'Katana':        ('#0e1630', '#2f9cc0', '#b0f8ff', 'legend', 'grid'),
    'Rail':          ('#0c1e2c', '#2f8cb8', '#e3fcff', 'legend', 'grid'),
    'Drone':         ('#161828', '#b03d88', '#ffbce3', 'legend', 'grid'),
    'Kusari':        ('#24141a', '#b04a56', '#ffd7a0', 'mythic', 'rays'),
    'Dragon':        ('#360c0e', '#f06a2a', '#ffe18d', 'mythic', 'rays'),
    'Raijin':        ('#111a38', '#3f9ce0', '#ffe18d', 'mythic', 'rays'),
    'Chakram':       ('#191838', '#8486e8', '#e8ecff', 'mythic', 'rays'),
    'Void':          ('#0a0616', '#6a3fd0', '#7ff0b8', 'mythic', 'rays'),
    'Ryujin':        ('#36140a', '#ffa83a', '#fff6d6', 'excl', 'prism'),
    'Sakura':        ('#36122a', '#ff7fb0', '#ffffff', 'excl', 'prism'),
    'Scythe':        ('#071c16', '#2fb57a', '#c8ffe4', 'excl', 'prism'),
}
UP_RIGHT = 14 / 16 * math.tau   # the 16-direction frame pointing up and to the right
ICON_ANG = {'Kusari': -math.pi / 4, 'Scythe': -math.pi / 4, 'Dragon': 15 / 16 * math.tau, 'Katana': 15 / 16 * math.tau, 'Sakura': 15 / 16 * math.tau}


def sprite(name, k=1.0):
    kind, size, frames, build = PJ.SPECS[name]
    S = int(size * k) + 4
    if name == 'Shuriken':
        spin = 0.12
        return PJ.render(PJ.blade_facets(PJ.shuriken_frame(), spin), S, spin, 0, k=k)
    if name == 'ShurikenMagic':
        return PJ.render(PJ.star5(), S, 0.12, 0, k=k)
    if name == 'Plasma':
        return PJ.render(PJ.plasma_star(0), S, 0.2, 0, k=k)
    if name == 'Ryujin':
        return PJ.render(PJ.ryujin_star(0.1), S, 0.1, 0, k=k)
    if name == 'BigKunai':   # the in-game blade is too long at 45 degrees: a slightly shorter one
        return PJ.render(PJ.kunai(1.25, 'violet', 'dsteel', edge='magic'), int(30 * k) + 4, UP_RIGHT, 0, k=k)
    if name in PJ.SPIN_TURN:
        return PJ.render(build(0.3), S, ICON_ANG.get(name, 0.35 if PJ.SPIN_TURN[name] else 0), 0.3, k=k)
    if kind == 'dir':
        return PJ.render(build(0.0), S, ICON_ANG.get(name, UP_RIGHT), 0.0, k=k)
    return PJ.render(build(0.0), S, 0, 0.0, k=k)


def trim(im):
    bb = im.getbbox()
    return im.crop(bb) if bb else im


def fitted(name, box=21, cap=1.7):
    """the weapon at the largest whole-ish scale that fits the box (art drawn again at that scale, not resized)"""
    sp = trim(sprite(name, 1.0))
    k = min(box / sp.width, box / sp.height, cap)
    for _ in range(6):
        sp = trim(sprite(name, k))
        if sp.width <= box and sp.height <= box:
            return sp
        k *= 0.95
    return sp


def dilate(m, n=1):
    for _ in range(n):
        p = np.pad(m, 1)
        m = m | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return m


def tile(name):
    bg, glow, spark, rar, pat = STYLE[name]
    hi, mid, lo = (rgba(c) for c in RARITY[rar])
    B, G = rgba(bg), rgba(glow)
    yy, xx = np.mgrid[0:N, 0:N] + 0.5
    cx, cy = N / 2 - 1.5, N / 2 - 2.5                       # the light sits a little up and left
    r = np.hypot(xx - cx, (yy - cy) * 1.05)
    v = np.clip(1 - r / 19.5, 0, 1) ** 1.25 * 5.0
    ang = np.arctan2(yy - cy, xx - cx)
    if pat == 'rays' or pat == 'prism':                     # light rays from behind the weapon
        wedge = (np.floor((ang + math.pi) / (math.tau / 14)) % 2 == 0) & (r > 5) & (r < 17)
        v = v + wedge * (0.9 if pat == 'prism' else 0.7) * np.clip(1 - r / 17, 0, 1) * 1.6
    by = np.tile(BAYER, (N // 4, N // 4))
    lvl = np.clip(np.floor(v + by - 0.5), 0, 5).astype(int)
    steps = [mix(B, G, k) for k in (0.0, 0.22, 0.42, 0.62, 0.8, 0.95)]
    a = np.zeros((N, N, 4), np.uint8)
    for k in range(6):
        a[lvl == k] = steps[k]
    if pat == 'grid':                                       # Neo: a faint circuit grid
        for i in range(3, N, 6):
            a[i, :, :3] = (a[i, :, :3] * 0.8 + np.array(G[:3]) * 0.2).astype(np.uint8)
            a[:, i, :3] = (a[:, i, :3] * 0.86 + np.array(G[:3]) * 0.14).astype(np.uint8)
        for x, y in ((9, 3), (21, 27), (27, 9), (3, 21)):
            a[y, x] = mix(G, (255, 255, 255), 0.5)
    im = Image.fromarray(a, 'RGBA')
    # ground shadow
    sh = Image.new('RGBA', (N, N)); ImageDraw.Draw(sh).ellipse((cx - 8, 24.5, cx + 9, 28.5), fill=INK[:3] + (95,))
    im.alpha_composite(sh)
    # the weapon, a two-step rim light around it, a hard drop shadow
    sp = fitted(name)
    ox, oy = int(round(cx + 0.5 - sp.width / 2)), int(round(cy + 1 - sp.height / 2))
    lay = Image.new('RGBA', (N, N)); lay.alpha_composite(sp, (ox, oy))
    m = np.array(lay)[:, :, 3] > 0
    am = np.array(sp)[:, :, 3] > 0
    lite = mix(G, (255, 255, 255), 0.45)
    halo = np.zeros((N, N, 4), np.uint8)
    d2 = dilate(m, 2) & ~m; d1 = dilate(m, 1) & ~m
    halo[d2] = lite[:3] + (70,); halo[d1] = lite[:3] + (170,)
    im.alpha_composite(Image.fromarray(halo, 'RGBA'))
    drop = np.zeros((sp.height, sp.width, 4), np.uint8); drop[am] = INK[:3] + (120,)
    im.alpha_composite(Image.fromarray(drop, 'RGBA'), (ox + 1, oy + 1))
    im.alpha_composite(sp, (ox, oy))
    px = im.load()
    # sparkles (a big four-point one and a small one, placed per weapon so the set does not repeat)
    s = rgba(spark)
    h = sum(map(ord, name))
    spots = [((6, 23), (25, 25)), ((7, 25), (26, 22)), ((5, 21), (24, 26))][h % 3]
    for (x, y), big in zip(spots, (True, False)):
        px[x, y] = s
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            px[x + dx, y + dy] = s[:3] + (255 if big else 150,)
        if big:
            for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2)):
                px[x + dx, y + dy] = s[:3] + (120,)
    # glass sheen on the top half (a light diagonal band)
    for y in range(3, 14):
        for x in range(3, N - 3):
            if 0 <= (x + y) - 12 < 3:
                c = px[x, y]; px[x, y] = mix(c, (255, 255, 255), 0.12)
    # frame: ink edge, a bevelled rarity band (light top/left, dark bottom/right), a dark inner line
    def ring_pts(k):
        for i in range(k, N - k):
            yield i, k, 'top'; yield i, N - 1 - k, 'bot'
        for j in range(k + 1, N - 1 - k):
            yield k, j, 'left'; yield N - 1 - k, j, 'right'
    for x, y, side in ring_pts(0):
        px[x, y] = INK
    for k in (1, 2):
        for x, y, side in ring_pts(k):
            if rar == 'excl':
                t = ((x + y) / (2 * N)) * (len(PRISM) - 1)
                i0 = int(t); base = mix(rgba(PRISM[i0]), rgba(PRISM[min(i0 + 1, len(PRISM) - 1)]), t - i0)
                c = mix(base, (255, 255, 255), 0.3) if side in ('top', 'left') else mix(base, (60, 20, 10), 0.3)
                if k == 2:
                    c = base if side in ('top', 'left') else mix(base, (40, 12, 6), 0.5)
            else:
                c = hi if side in ('top', 'left') else lo
                if k == 2:
                    c = mid if side in ('top', 'left') else mix(lo, (0, 0, 0), 0.25)
            px[x, y] = c
    for x, y, side in ring_pts(3):                          # inner shadow line
        c = px[x, y]
        px[x, y] = mix(c, INK, 0.55 if side in ('top', 'left') else 0.3)
    for x, y in ((0, 0), (1, 0), (0, 1), (N - 1, 0), (N - 2, 0), (N - 1, 1), (0, N - 1), (1, N - 1), (0, N - 2), (N - 1, N - 1), (N - 2, N - 1), (N - 1, N - 2)):
        px[x, y] = (0, 0, 0, 0)                             # rounded corners
    for x, y in ((1, 1), (N - 2, 1), (1, N - 2), (N - 2, N - 2)):
        px[x, y] = INK
    if rar in ('legend', 'mythic', 'excl'):                 # gold corner brackets
        gl, gd = rgba('#fff0a8'), rgba('#b07a20')
        for (x0, y0, sx, sy) in ((4, 4, 1, 1), (N - 5, 4, -1, 1), (4, N - 5, 1, -1), (N - 5, N - 5, -1, -1)):
            for i in range(3):
                px[x0 + sx * i, y0] = gl if i < 2 else gd
                px[x0, y0 + sy * i] = gl if i < 2 else gd
    # rarity gem on the top edge
    gx, gy = N // 2 - 1, 1
    gem = [(0, 1), (1, 0), (2, 1), (1, 2), (1, 1)]
    for i, (dx, dy) in enumerate(gem):
        px[gx + dx, gy + dy] = hi if i == 1 else mid if i < 4 else mix(hi, (255, 255, 255), 0.5)
    px[gx - 1, gy + 1] = INK; px[gx + 3, gy + 1] = INK; px[gx + 1, gy + 3] = INK
    return im


def plain_tile(bg, band):
    """the interface icon tile (ic_*): rounded corners, a lighter diagonal band"""
    N = 24
    im = Image.new('RGBA', (N, N), rgba(bg)); d = ImageDraw.Draw(im)
    d.polygon([(0, N), (N, 0), (N, 6), (6, N)], fill=rgba(band))
    px = im.load()
    for x, y in ((0, 0), (1, 0), (0, 1), (N - 1, 0), (N - 2, 0), (N - 1, 1), (0, N - 1), (1, N - 1), (0, N - 2), (N - 1, N - 1), (N - 2, N - 1), (N - 1, N - 2)):
        px[x, y] = (0, 0, 0, 0)
    return im


def clone_icon():
    """Gölge Klonu: a shuriken and its violet shadow twin thrown beside it (one more blade)"""
    im = plain_tile('#3b2a5c', '#48346e')
    star = trim(PJ.render(PJ.blade_facets(PJ.shuriken_frame(), 0.12), 19, 0.12, 0))   # (24-px interface tile)
    a = np.array(star); ghost = np.zeros_like(a); m = a[:, :, 3] > 0
    ghost[m] = rgba('#a47ae8')[:3] + (255,)
    lum = a[:, :, :3].astype(int).sum(2); ghost[m & (lum > 420)] = rgba('#efe2ff')
    im.alpha_composite(Image.fromarray(ghost, 'RGBA'), (1, 1))
    im.alpha_composite(star, (24 - star.width - 1, 24 - star.height - 1))
    return im


def awake_icon():
    """Uyanış: a blade waking up - the hand-lit kunai with a gold rim and light rays behind it"""
    im = plain_tile('#7a4a14', '#8f5a1c'); d = ImageDraw.Draw(im)
    for a in range(0, 360, 45):   # rays
        r0, r1 = 5, 11 if a % 90 == 0 else 9
        for r in range(r0, r1 + 1):
            x, y = 12 + math.cos(math.radians(a)) * r, 12 + math.sin(math.radians(a)) * r
            d.point((round(x), round(y)), fill=rgba('#ffd36b' if r < r1 - 1 else '#ffe18d'))
    blade = trim(PJ.render(PJ.kunai(1.0), 22, UP_RIGHT, 0))
    a = np.array(blade); m = a[:, :, 3] > 0
    p = np.pad(m, 1); ring = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~m
    rim = np.zeros((blade.height + 2, blade.width + 2, 4), np.uint8)
    big = np.pad(m, 1); pb = np.pad(big, 1); ring2 = (pb[:-2, 1:-1] | pb[2:, 1:-1] | pb[1:-1, :-2] | pb[1:-1, 2:]) & ~big
    rim[ring2] = rgba('#ffe18d')
    ox, oy = (24 - blade.width) // 2, (24 - blade.height) // 2
    im.alpha_composite(Image.fromarray(rim, 'RGBA'), (ox - 1, oy - 1))
    im.alpha_composite(blade, (ox, oy))
    return im


def twin_icon():
    """Çifte Bıçak: two kunai crossed - one more blade on every throw"""
    im = plain_tile('#7a2a36', '#8f3442')
    k1 = trim(PJ.render(PJ.kunai(0.95), 22, UP_RIGHT, 0))
    k2 = trim(PJ.render(PJ.kunai(0.95), 22, 10 / 16 * math.tau, 0))   # pointing up-left
    im.alpha_composite(k2, ((24 - k2.width) // 2, (24 - k2.height) // 2))
    im.alpha_composite(k1, ((24 - k1.width) // 2, (24 - k1.height) // 2))
    return im


def bare(name, box=32):
    """the weapon alone, for the rack in the Silahlar page (assets/ui/wb_<spr>.png): 36 art pixels, a light rim on ink"""
    sp = fitted(name, box, 2.8)
    im = Image.new('RGBA', (36, 36))
    im.alpha_composite(sp, ((36 - sp.width) // 2, (36 - sp.height) // 2))
    a = np.array(im); m = a[:, :, 3] > 0; ring = dilate(m) & ~m
    a[ring] = INK; a[m, 3] = 255
    return Image.fromarray(a, 'RGBA')


def make():
    for name in STYLE:
        bare(name).resize((108, 108), Image.NEAREST).save(os.path.join(UIDIR, f'wb_{name}.png'), optimize=True)
        tile(name).resize((96, 96), Image.NEAREST).save(os.path.join(UIDIR, f'wi_{name}.png'), optimize=True)
    clone_icon().resize((96, 96), Image.NEAREST).save(os.path.join(UIDIR, 'ic_clone.png'), optimize=True)
    awake_icon().resize((96, 96), Image.NEAREST).save(os.path.join(UIDIR, 'ic_awake.png'), optimize=True)
    twin_icon().resize((96, 96), Image.NEAREST).save(os.path.join(UIDIR, 'ic_twin.png'), optimize=True)
    print('weapon icons:', len(STYLE), '+ ic_clone, ic_awake, ic_twin')


if __name__ == '__main__':
    make()

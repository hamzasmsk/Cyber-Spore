"""Weapon icons (assets/ui/wi_<spr>.png), all 13 drawn the same way so the arsenal reads as one set.

Each icon shows the weapon's real in-game projectile (the hand-lit sprite from tools/projectiles.py, pointing up and
to the right, or a spin frame) on a tile in the weapon's own element colour: a diagonal light band, a dithered glow
behind the weapon, a soft drop shadow and three small sparkles. Neo Ninja weapons keep a navy tile with a circuit
grid and neon light. 24 art pixels, stored x4 (96 px) like the rest of the interface.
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


def rgba(h, a=255):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (a,)


# tile, band, glow behind the weapon, sparkle; neo tiles get a circuit grid
STYLE = {
    'Shuriken':      ('#465476', '#53638a', '#8aa0cc', '#f2f7ff', False),
    'Kunai':         ('#35534f', '#41635e', '#79a8a0', '#e3fbf2', False),
    'Arrow':         ('#456b2d', '#527d37', '#93be61', '#f7fbd2', False),
    'BigKunai':      ('#4a3375', '#583e8a', '#9a72d8', '#f3e8ff', False),
    'ShurikenMagic': ('#6b2c5e', '#7e3570', '#d266b4', '#ffe8f6', False),
    'IceSpike':      ('#245b82', '#2b6a96', '#55b4d6', '#e3fcff', False),
    'Fireball':      ('#7a2a1a', '#8f3520', '#e36f32', '#fff4c4', False),
    'BigEnergyBall': ('#2a388c', '#3344a3', '#6688ea', '#e3f5ff', False),
    'Plasma':        ('#16213b', '#203157', '#2f9cc0', '#b0f8ff', True),
    'Laser':         ('#24173a', '#33214f', '#b03d88', '#ffdcf1', True),
    'Katana':        ('#16213b', '#203157', '#2f9cc0', '#b0f8ff', True),
    'Rail':          ('#15293a', '#1e3a52', '#2f9cc0', '#e3fcff', True),
    'Drone':         ('#222536', '#30344a', '#b03d88', '#ffbce3', True),
}
UP_RIGHT = 14 / 16 * math.tau   # the 16-direction frame pointing up and to the right


def sprite(name):
    kind, size, frames, build = PJ.SPECS[name]
    if name == 'Shuriken':
        spin = 0.12
        return PJ.render(PJ.blade_facets(PJ.shuriken_frame(), spin), size, spin, 0)
    if name == 'ShurikenMagic':
        return PJ.render(PJ.star5(), size, 0.12, 0)
    if name == 'Plasma':
        return PJ.render(PJ.plasma_star(0), size, 0.2, 0)
    if name == 'BigKunai':   # the in-game blade is too long for a 24 px tile at 45 degrees: a slightly shorter one
        return PJ.render(PJ.kunai(1.25, 'violet', 'dsteel', edge='magic'), 30, UP_RIGHT, 0)
    if kind == 'dir':
        return PJ.render(build(0.0), size, UP_RIGHT, 0.0)
    return PJ.render(build(0.0), size, 0, 0.0)


def trim(im):
    bb = im.getbbox()
    return im.crop(bb) if bb else im


def tile(name):
    bg, band, glow, spark, neo = STYLE[name]
    N = 24
    im = Image.new('RGBA', (N, N), rgba(bg))
    d = ImageDraw.Draw(im)
    if neo:   # circuit grid
        for i in range(2, N, 6):
            d.line([(0, i), (N, i)], fill=rgba(band)[:3] + (150,))
            d.line([(i, 0), (i, N)], fill=rgba(band)[:3] + (90,))
    d.polygon([(0, N), (N, 0), (N, 7), (7, N)], fill=rgba(band))            # diagonal light band
    # glow behind the weapon in three hard steps (a posterised halo, no dither noise)
    px = im.load()
    for y in range(N):
        for x in range(N):
            r = math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2)
            k = 1 if r < 4.6 else 0.55 if r < 7.2 else 0.27 if r < 9.8 else 0
            if k:
                c = px[x, y]; gl = rgba(glow)
                px[x, y] = tuple(round(c[i] + (gl[i] - c[i]) * k) for i in range(3)) + (255,)
    sp = trim(sprite(name))
    if sp.width > N - 2 or sp.height > N - 2:
        raise SystemExit(f'{name}: icon sprite {sp.size} does not fit')
    ox, oy = (N - sp.width) // 2, (N - sp.height) // 2
    shadow = Image.new('RGBA', sp.size, INK[:3] + (0,))
    a = np.array(sp)[:, :, 3] > 0
    sh = np.zeros((sp.height, sp.width, 4), np.uint8); sh[a] = INK[:3] + (110,)
    im.alpha_composite(Image.fromarray(sh, 'RGBA'), (ox + 1, oy + 1))   # soft drop shadow
    im.alpha_composite(sp, (ox, oy))
    s = rgba(spark)
    for x, y, big in ((3, 4, True), (20, 19, False), (4, 19, False)):    # sparkles in the corners
        px[x, y] = s
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            px[x + dx, y + dy] = s[:3] + (255 if big else 140,)
        if big:
            for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2)):
                px[x + dx, y + dy] = s[:3] + (120,)
    d.rectangle((0, 0, N - 1, N - 1), outline=rgba(bg)[:3] + (255,))     # a clean edge in the tile colour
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
    star = trim(PJ.render(PJ.blade_facets(PJ.shuriken_frame(), 0.12), 19, 0.12, 0))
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


def make():
    for name in STYLE:
        tile(name).resize((96, 96), Image.NEAREST).save(os.path.join(UIDIR, f'wi_{name}.png'), optimize=True)
    clone_icon().resize((96, 96), Image.NEAREST).save(os.path.join(UIDIR, 'ic_clone.png'), optimize=True)
    awake_icon().resize((96, 96), Image.NEAREST).save(os.path.join(UIDIR, 'ic_awake.png'), optimize=True)
    twin_icon().resize((96, 96), Image.NEAREST).save(os.path.join(UIDIR, 'ic_twin.png'), optimize=True)
    print('weapon icons:', len(STYLE), '+ ic_clone, ic_awake, ic_twin')


if __name__ == '__main__':
    make()

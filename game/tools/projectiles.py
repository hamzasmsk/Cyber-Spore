"""Hand-tuned projectile sprites, rendered from vector shapes (used by build_neo.py).

Each projectile is a list of shapes in a local frame where +x is the flight direction (units = art pixels).
For every direction (16 for flying blades/bolts) or spin step, the shapes are rotated as vectors, rasterised at
8x, lit by one fixed light from the top-left (so a spinning shuriken's glint stays on the lit side), then
downsampled and snapped to a short colour ramp per material, with a 1-px outline. The result is clean pixel art
at every angle instead of a small sprite rotated at run time.

Frames: ppd_<Name>_<dir>_<frame> (dir 0..15, 0 = pointing right, clockwise in screen space) and
        pps_<Name>_<frame> (spinning, no direction). anim['ppd_<Name>'] / anim['pps_<Name>'] = frame count.
"""
import math

import numpy as np
from PIL import Image, ImageDraw

SS = 8
LIGHT = np.array([-0.62, -0.78])           # direction TO the light (screen y down): top-left
INK = (19, 27, 27, 255)


def hx(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)


RAMPS = {   # dark -> light
    'steel':  ['#262b3a', '#454f68', '#6f7d99', '#a6b4cc', '#e9f1ff'],
    'dsteel': ['#1c1f2b', '#323a4f', '#535f7a', '#8592ad', '#cfd9ec'],
    'cloth':  ['#4a1c34', '#7d2f48', '#b23a4c', '#e2606a'],
    'wood':   ['#3e2616', '#6b4024', '#9a6436', '#c98e52'],
    'fred':   ['#6b1f2a', '#b8343c', '#e8606a', '#ffb3b3'],
    'fwhite': ['#7d8aa3', '#c9d3e3', '#f2f6ff', '#ffffff'],
    'violet': ['#1e1030', '#3a2066', '#6a3fb0', '#a47ae8', '#efe2ff'],
    'magic':  ['#4a1c5e', '#8f3e8a', '#d36fb8', '#ffb6e6', '#ffffff'],
    'ice':    ['#163c5c', '#2f7aa0', '#6cc6e2', '#bdf2ff', '#ffffff'],
    'fire':   ['#5c1a1a', '#a8302a', '#e05a2c', '#ff9a3c', '#ffd56a', '#fff4cc'],
    'spirit': ['#1a2460', '#3550b8', '#5aa2ff', '#a6e4ff', '#ffffff'],
    'cyan':   ['#0d3552', '#1a6a96', '#33c4e0', '#a2f4ff', '#ffffff'],
    'pink':   ['#40102e', '#771c58', '#d03294', '#ff7cc4', '#ffffff'],
    'gold':   ['#5c3a12', '#9c6a24', '#d9a03c', '#ffd77a', '#fff6d6'],
    'red':    ['#5c1010', '#b0202a', '#ff3b45', '#ffb0b0'],
    # Efsane line and the store weapons
    'crimson': ['#2e0a12', '#5e1420', '#94202c', '#cc3540', '#f0705e'],          # dragon scales
    'jade':    ['#06291e', '#0f5a3e', '#1f9a66', '#55e0a0', '#c8ffe4', '#ffffff'],
    'void':    ['#08040f', '#160b29', '#2c1656', '#5a34b0', '#a47cf5', '#e6d8ff', '#ffffff'],
    'sakura':  ['#5a1636', '#a03468', '#e0659a', '#ffadcc', '#ffe6f0', '#ffffff'],
    'ruby':    ['#33040c', '#7c1020', '#d42640', '#ff7a8c', '#ffe0e6'],
    'lacquer': ['#0e0c12', '#1f1a26', '#3a3046', '#5e5070'],                    # black lacquer shafts
    'moon':    ['#262a48', '#4a5280', '#7f8cc0', '#bfc8ec', '#f4f6ff'],          # moon silver
}
GLOW = {'violet', 'magic', 'ice', 'fire', 'spirit', 'cyan', 'pink', 'jade', 'void', 'sakura'}   # soft outline (darkest ramp tone)


def rot(p, a):
    c, s = math.cos(a), math.sin(a)
    return (p[0] * c - p[1] * s, p[0] * s + p[1] * c)


# ---------------------------------------------------------------- shading models
def shade_facet(lx, ly, spec, a):
    """Two-facet blade with a central ridge along local x: the facet facing the light is bright,
    with a highlight line near the ridge; the other facet is dark."""
    side = np.sign(ly + 1e-6)
    n = np.stack([-math.sin(a) * side, math.cos(a) * side], -1)      # facet normal (world)
    lit = n @ LIGHT
    v = 0.48 + 0.34 * lit
    ridge = np.clip(1 - np.abs(ly) / 0.9, 0, 1)
    v = v + ridge * 0.18 * (lit > 0)
    edge = np.clip((np.abs(ly) - spec['hw'] * 0.6) / (spec['hw'] * 0.4 + 1e-6), 0, 1)
    v = v - edge * 0.12 * (lit < 0)
    return np.clip(v, 0, 1)


def shade_round(lx, ly, spec, a):
    """Rounded body (rod, ring, orb): cylinder/sphere lighting with a specular dot toward the light."""
    cx, cy, r = spec.get('c', (0, 0)) + (spec.get('r', 1),)
    dx, dy = (lx - cx) / r, (ly - cy) / r
    wx, wy = rot((1, 0), a)
    # world-space offset from the centre
    ox = dx * wx - dy * wy
    oy = dx * wy + dy * wx
    d2 = np.clip(ox * ox + oy * oy, 0, 1)
    nz = np.sqrt(1 - d2)
    v = 0.35 + 0.45 * (ox * LIGHT[0] + oy * LIGHT[1]) + 0.25 * nz
    return np.clip(v, 0, 1)


def shade_glow(lx, ly, spec, a):
    """Energy: hot white core fading to the edge, pushed toward the front of the shot."""
    cx, cy = spec.get('c', (0, 0))
    rx, ry = spec.get('rad', (4, 4))
    d = np.sqrt(((lx - cx) / rx) ** 2 + ((ly - cy) / ry) ** 2)
    return np.clip(1.08 - d, 0, 1)


def shade_arc(lx, ly, spec, a):
    """Energy crescent: brightest along its middle line, hot leading edge, soft trailing edge."""
    cx, cy = spec['c']; R, th = spec['R'], spec['th']
    r = np.sqrt((lx - cx) ** 2 + (ly - cy) ** 2)
    d = (r - R) / th                      # -1 inner (trailing) .. +1 outer (leading)
    v = 1.0 - np.abs(d) * 0.55 + np.clip(d, 0, 1) * 0.25
    tip = np.clip(np.abs(ly) / spec.get('span', 11.0), 0, 1)
    return np.clip(v - tip ** 2 * 0.45, 0, 1)


def shade_flat(lx, ly, spec, a):
    return np.full(lx.shape, spec.get('v', 0.5))


SHADE = {'facet': shade_facet, 'round': shade_round, 'glow': shade_glow, 'flat': shade_flat, 'arc': shade_arc}


# ---------------------------------------------------------------- raster
def render(shapes, size, a, t=0.0, outline=True, k=1.0):
    """shapes: dicts with 'poly' (list of points) or 'circle' ((cx, cy), r) or 'ring' ((cx, cy), r_out, r_in),
    'mat' (ramp name), 'shade' (model) and model parameters. a = rotation (radians), t = animation phase 0..1,
    k = scale (the weapon icons draw the same shapes larger)."""
    H = W = size * SS
    val = np.zeros((H, W)); mat = np.full((H, W), -1, int)
    names = []
    ys, xs = np.mgrid[0:H, 0:W]
    # pixel centres -> local frame
    wx = ((xs + 0.5) / SS - size / 2) / k
    wy = ((ys + 0.5) / SS - size / 2) / k
    c, s = math.cos(-a), math.sin(-a)
    lx = wx * c - wy * s
    ly = wx * s + wy * c
    for sh in shapes:
        if callable(sh):
            sh = sh(t)
        m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
        to = lambda p: ((rot(p, a)[0] * k + size / 2) * SS, (rot(p, a)[1] * k + size / 2) * SS)
        if 'poly' in sh:
            d.polygon([to(p) for p in sh['poly']], fill=255)
        elif 'circle' in sh:
            (cx, cy), r = sh['circle']
            X, Y = to((cx, cy)); r *= k; d.ellipse((X - r * SS, Y - r * SS, X + r * SS, Y + r * SS), fill=255)
        elif 'ring' in sh:
            (cx, cy), ro, ri = sh['ring']
            X, Y = to((cx, cy)); ro *= k; ri *= k; d.ellipse((X - ro * SS, Y - ro * SS, X + ro * SS, Y + ro * SS), fill=255)
            d.ellipse((X - ri * SS, Y - ri * SS, X + ri * SS, Y + ri * SS), fill=0)
        elif 'ellipse' in sh:
            (cx, cy), (rx, ry) = sh['ellipse']
            pts = [(cx + rx * math.cos(k / 24 * math.tau), cy + ry * math.sin(k / 24 * math.tau)) for k in range(24)]
            d.polygon([to(p) for p in pts], fill=255)
        mk = np.array(m) > 127
        if sh.get('cut'):
            mat[mk] = -1; val[mk] = 0; continue
        v = SHADE[sh.get('shade', 'flat')](lx, ly, sh, a) + sh.get('bias', 0)
        if sh.get('noise'):
            v = v + sh['noise'] * np.sin(lx * 1.7 + t * math.tau) * np.cos(ly * 2.3 - t * math.tau * 2)
        if sh['mat'] not in names:
            names.append(sh['mat'])
        mat[mk] = names.index(sh['mat']); val[mk] = np.clip(v, 0, 1)[mk]
    # downsample: coverage -> on/off, majority material, mean value of that material
    out = np.zeros((size, size, 4), np.uint8)
    M = mat.reshape(size, SS, size, SS).transpose(0, 2, 1, 3).reshape(size, size, SS * SS)
    V = val.reshape(size, SS, size, SS).transpose(0, 2, 1, 3).reshape(size, size, SS * SS)
    for j in range(size):
        for i in range(size):
            mm = M[j, i]; cov = (mm >= 0).mean()
            if cov < 0.42:
                continue
            k = np.bincount(mm[mm >= 0]).argmax()
            v = V[j, i][mm == k].mean()
            ramp = RAMPS[names[k]]
            out[j, i] = hx(ramp[min(len(ramp) - 1, int(v * len(ramp)))])
    im = Image.fromarray(out, 'RGBA')
    if outline:
        im = add_outline(im, mat, names, size)
    return im


def add_outline(im, mat, names, size):
    a = np.array(im)
    on = a[:, :, 3] > 0
    p = np.pad(on, 1)
    ring = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~on
    # outline colour: ink for solid things, the darkest ramp tone next to glowing ones
    M = mat.reshape(size, SS, size, SS).transpose(0, 2, 1, 3).reshape(size, size, SS * SS)
    ys, xs = np.nonzero(ring)
    for y, x in zip(ys, xs):
        col = INK
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < size and 0 <= xx < size and on[yy, xx]:
                mm = M[yy, xx]; mm = mm[mm >= 0]
                if len(mm):
                    n = names[np.bincount(mm).argmax()]
                    if n in GLOW:
                        col = hx(RAMPS[n][0])
                break
        a[y, x] = col
    return Image.fromarray(a, 'RGBA')


# ---------------------------------------------------------------- the projectiles (local frame: +x = forward)
def kunai(L=1.0, blade='steel', grip='cloth', edge=None):
    s = L
    sh = [
        {'ring': ((-8.2 * s, 0), 1.9 * s, 0.9 * s), 'mat': blade, 'shade': 'round', 'c': (-8.2 * s, 0), 'r': 1.9 * s},
        {'poly': [(-6.4 * s, -1.0 * s), (-1.2 * s, -1.0 * s), (-1.2 * s, 1.0 * s), (-6.4 * s, 1.0 * s)], 'mat': grip, 'shade': 'round', 'c': (-3.8 * s, 0), 'r': 1.4 * s},
        {'poly': [(-1.4 * s, -2.0 * s), (0.2 * s, -2.0 * s), (0.2 * s, 2.0 * s), (-1.4 * s, 2.0 * s)], 'mat': blade, 'shade': 'round', 'c': (-0.6 * s, 0), 'r': 2.0 * s},
        {'poly': [(0.0, -2.6 * s), (3.0 * s, -2.9 * s), (9.6 * s, 0), (3.0 * s, 2.9 * s), (0.0, 2.6 * s)], 'mat': blade, 'shade': 'facet', 'hw': 2.9 * s},
    ]
    for k in range(3):   # cloth wraps on the grip
        x0 = (-5.8 + k * 1.6) * s
        sh.append({'poly': [(x0, -1.0 * s), (x0 + 0.6 * s, -1.0 * s), (x0 + 0.6 * s, 1.0 * s), (x0, 1.0 * s)], 'mat': grip, 'shade': 'flat', 'v': 0.15})
    if edge:
        sh.append({'poly': [(3.0 * s, -2.9 * s), (9.6 * s, 0), (3.0 * s, -2.2 * s)], 'mat': edge, 'shade': 'flat', 'v': 0.95})
        sh.append({'poly': [(3.0 * s, 2.9 * s), (9.6 * s, 0), (3.0 * s, 2.2 * s)], 'mat': edge, 'shade': 'flat', 'v': 0.7})
    return sh


def arrow():
    return [
        {'poly': [(-9.5, -2.6), (-6.2, -0.4), (-6.2, 0.4), (-9.5, 2.6), (-8.2, 0)], 'mat': 'fred', 'shade': 'facet', 'hw': 2.6},
        {'poly': [(-7.6, -1.6), (-5.4, -0.3), (-5.4, 0.3), (-7.6, 1.6), (-6.8, 0)], 'mat': 'fwhite', 'shade': 'facet', 'hw': 1.6},
        {'poly': [(-8.6, -0.55), (5.6, -0.55), (5.6, 0.55), (-8.6, 0.55)], 'mat': 'wood', 'shade': 'round', 'c': (0, 0), 'r': 0.8},
        {'poly': [(4.8, -2.4), (10.4, 0), (4.8, 2.4), (6.0, 0)], 'mat': 'steel', 'shade': 'facet', 'hw': 2.4},
    ]


def shuriken_frame(n_blades=4, R=7.6, r_in=2.6, mat='steel', hole=1.2, hook=0.55):
    def f(t):
        return None
    shapes = []
    for k in range(n_blades):
        a0 = k / n_blades * math.tau
        tip = rot((R, 0), a0)
        b1 = rot((r_in * 0.9, -r_in * 0.95), a0)
        b2 = rot((r_in * 0.9, r_in * 0.95), a0)
        hk = rot((R * 0.55, R * hook * 0.42), a0)      # curved trailing edge (a hook), so the spin reads
        shapes.append({'poly': [b1, tip, hk, b2], 'mat': mat, 'shade': 'facet', 'hw': 2.6, '_a0': a0})
    shapes.append({'circle': ((0, 0), r_in + 0.4), 'mat': mat, 'shade': 'round', 'c': (0, 0), 'r': r_in + 0.4})
    if hole:
        shapes.append({'circle': ((0, 0), hole), 'mat': 'dsteel', 'shade': 'flat', 'v': 0.05})
    return shapes


def blade_facets(shapes, spin):
    """A spinning blade's facet normal must turn with the blade: bake the blade's own angle into the facet model."""
    out = []
    for sh in shapes:
        if sh.get('shade') == 'facet' and '_a0' in sh:
            a0 = sh['_a0']
            out.append(dict(sh, shade='facet_spin', _spin=spin + a0))
        else:
            out.append(sh)
    return out


def shade_facet_spin(lx, ly, spec, a):
    a0 = spec['_spin']
    # coordinates in the blade's own frame
    c, s = math.cos(-(a0 - a)), math.sin(-(a0 - a))
    bx = lx * c - ly * s
    by = lx * s + ly * c
    return shade_facet(bx, by, spec, a0)


SHADE['facet_spin'] = shade_facet_spin


def star5(R=7.2, r=3.0, mat='magic'):
    pts = []
    for k in range(10):
        rr = R if k % 2 == 0 else r
        pts.append(rot((rr, 0), k / 10 * math.tau - math.pi / 2))
    return [{'poly': pts, 'mat': mat, 'shade': 'glow', 'c': (0, 0), 'rad': (R * 0.95, R * 0.95)},
            {'circle': ((0, 0), 1.6), 'mat': mat, 'shade': 'flat', 'v': 1.0}]


def ice_spike():
    return [
        {'poly': [(-9.0, 0), (-5.6, -1.6), (-6.2, 0), (-5.6, 1.6)], 'mat': 'ice', 'shade': 'facet', 'hw': 1.6, 'bias': -0.1},
        {'poly': [(-6.0, -2.6), (4.0, -2.4), (10.4, 0), (4.0, 2.4), (-6.0, 2.6), (-7.6, 0)], 'mat': 'ice', 'shade': 'facet', 'hw': 2.6, 'bias': 0.08},
        {'poly': [(-3.0, -0.5), (7.0, -0.4), (9.0, 0), (7.0, 0.1), (-3.0, 0.0)], 'mat': 'ice', 'shade': 'flat', 'v': 0.98},
    ]


def fireball(t):
    """Burning ball: a hot core with three flame tongues streaming back, flickering with t."""
    sh = []
    for k, (ang, ln) in enumerate(((0.0, 1.0), (0.55, 0.78), (-0.55, 0.78))):
        wob = 0.35 * math.sin(t * math.tau + k * 2.1)
        L = 9.5 * ln + 1.2 * math.sin(t * math.tau * 2 + k)
        a = math.pi + ang * 0.55 + wob * 0.25
        tip = (L * math.cos(a), L * math.sin(a))
        p1 = rot((0, -3.6), ang * 0.4); p2 = rot((0, 3.6), ang * 0.4)
        sh.append({'poly': [p1, (tip[0] * 0.55 + 1.2 * math.sin(t * 7 + k), tip[1] * 0.55 - 1.4), tip, (tip[0] * 0.55, tip[1] * 0.55 + 1.4), p2],
                   'mat': 'fire', 'shade': 'glow', 'c': (1.0, 0), 'rad': (11.0, 6.0), 'noise': 0.12})
    sh.append({'circle': ((1.0, 0), 4.6), 'mat': 'fire', 'shade': 'glow', 'c': (1.8, 0), 'rad': (5.4, 5.4), 'bias': 0.1})
    return sh


def spirit_orb(t):
    sh = [{'circle': ((0, 0), 7.4), 'mat': 'spirit', 'shade': 'glow', 'c': (0, 0), 'rad': (7.6, 7.6), 'bias': -0.04}]
    for k in range(3):   # swirling bright arcs inside
        a = t * math.tau + k * math.tau / 3
        p = [rot((r, 0), a + r * 0.32) for r in (1.0, 2.6, 4.2, 5.6)]
        q = [rot((r, 0), a + r * 0.32 + 0.42) for r in (5.6, 4.2, 2.6, 1.0)]
        sh.append({'poly': p + q, 'mat': 'spirit', 'shade': 'flat', 'v': 0.82})
    sh.append({'circle': ((-1.8, -1.8), 1.3), 'mat': 'spirit', 'shade': 'flat', 'v': 1.0})
    return sh


def laser():
    return [
        {'poly': [(-9.5, 0), (-2.0, -1.9), (7.0, -1.9), (10.0, 0), (7.0, 1.9), (-2.0, 1.9)], 'mat': 'pink', 'shade': 'glow', 'c': (3.0, 0), 'rad': (8.5, 2.2)},
        {'poly': [(-4.0, -0.5), (8.4, -0.5), (9.4, 0), (8.4, 0.5), (-4.0, 0.5)], 'mat': 'pink', 'shade': 'flat', 'v': 1.0},
    ]


def katana_wave(t):
    pts_o, pts_i = [], []
    for k in range(15):
        ang = -1.2 + k / 14 * 2.4
        pts_o.append((-7.0 + 11.8 * math.cos(ang), 11.8 * math.sin(ang)))
        pts_i.append((-9.8 + 10.6 * math.cos(ang), 9.6 * math.sin(ang)))
    return [{'poly': pts_o + pts_i[::-1], 'mat': 'cyan', 'shade': 'arc', 'c': (-8.4, 0), 'R': 11.0, 'th': 2.2, 'span': 11.5,
             'noise': 0.05 + 0.03 * math.sin(t * math.tau)}]


def rail():
    return [
        {'poly': [(-10.0, -0.6), (4.0, -0.6), (4.0, 0.6), (-10.0, 0.6)], 'mat': 'cyan', 'shade': 'glow', 'c': (2.0, 0), 'rad': (12.0, 1.4)},
        {'poly': [(2.0, -3.2), (10.4, 0), (2.0, 3.2), (4.0, 0)], 'mat': 'cyan', 'shade': 'glow', 'c': (8.0, 0), 'rad': (6.0, 3.6), 'bias': 0.1},
        {'poly': [(-10.0, -2.6), (-6.0, -0.6), (-7.0, 0), (-6.0, 0.6), (-10.0, 2.6), (-8.4, 0)], 'mat': 'pink', 'shade': 'glow', 'c': (-7.0, 0), 'rad': (4.0, 3.0)},
    ]


def drone(t):
    """Drone Kunai: a dark hunter-killer with a glowing kunai blade for a nose, two rotor arms (blurred discs that
    flicker between frames), a cyan thruster at the tail and a blinking eye."""
    blink = 'red' if t < 0.5 else 'cyan'
    return [
        {'poly': [(-3.6, -4.3), (-0.8, -4.3), (-0.8, -2.0), (-3.6, -2.0)], 'mat': 'dsteel', 'shade': 'flat', 'v': 0.35},   # rotor arms
        {'poly': [(-3.6, 2.0), (-0.8, 2.0), (-0.8, 4.3), (-3.6, 4.3)], 'mat': 'dsteel', 'shade': 'flat', 'v': 0.35},
        {'ellipse': ((-2.2, -4.6), (3.0, 0.8)), 'mat': 'fwhite', 'shade': 'flat', 'v': 0.45 + 0.35 * t},             # rotor blur
        {'ellipse': ((-2.2, 4.6), (3.0, 0.8)), 'mat': 'fwhite', 'shade': 'flat', 'v': 0.8 - 0.35 * t},
        {'poly': [(2.2, -1.7), (8.4, 0), (2.2, 1.7)], 'mat': 'pink', 'shade': 'glow', 'c': (4.6, 0), 'rad': (4.2, 1.6)},  # kunai blade
        {'poly': [(-5.6, -2.3), (1.4, -2.3), (3.0, 0), (1.4, 2.3), (-5.6, 2.3), (-6.4, 0)], 'mat': 'dsteel', 'shade': 'round', 'c': (-1.4, 0), 'r': 4.2},
        {'poly': [(-4.4, -0.8), (0.8, -0.8), (0.8, 0.8), (-4.4, 0.8)], 'mat': 'steel', 'shade': 'flat', 'v': 0.7},     # spine highlight
        {'circle': ((-7.0, 0), 1.2), 'mat': 'cyan', 'shade': 'glow', 'c': (-7.0, 0), 'rad': (1.4, 1.4)},               # thruster
        {'circle': ((0.0, 0), 0.9), 'mat': blink, 'shade': 'flat', 'v': 0.95},                                         # eye
    ]


def plasma_star(spin):
    sh = []
    for k in range(4):
        a0 = spin + k / 4 * math.tau
        tip = rot((7.6, 0), a0); b1 = rot((1.6, -2.4), a0); b2 = rot((1.6, 2.4), a0); hk = rot((4.0, 2.0), a0)
        sh.append({'poly': [b1, tip, hk, b2], 'mat': 'cyan', 'shade': 'glow', 'c': (0, 0), 'rad': (8.0, 8.0), 'bias': 0.05})
    sh.append({'circle': ((0, 0), 2.6), 'mat': 'pink', 'shade': 'glow', 'c': (0, 0), 'rad': (2.8, 2.8), 'bias': 0.25})
    return sh


# ---------------------------------------------------------------- Efsane line and the store weapons
def _move(shapes, dx, dy):
    """shift a shape list (for spinning weapons whose pivot is not the art's origin)"""
    out = []
    for sh in shapes:
        sh = dict(sh)
        if 'poly' in sh:
            sh['poly'] = [(x + dx, y + dy) for x, y in sh['poly']]
        for key in ('circle', 'ring', 'ellipse'):
            if key in sh:
                v = list(sh[key]); v[0] = (v[0][0] + dx, v[0][1] + dy); sh[key] = tuple(v)
        if 'c' in sh:
            sh['c'] = (sh['c'][0] + dx, sh['c'][1] + dy)
        out.append(sh)
    return out


def _curve(p0, p1, p2, n=6):
    """quadratic curve points p0 -> p2 bending toward p1"""
    pts = []
    for i in range(n + 1):
        u = i / n
        pts.append(((1 - u) ** 2 * p0[0] + 2 * (1 - u) * u * p1[0] + u * u * p2[0],
                    (1 - u) ** 2 * p0[1] + 2 * (1 - u) * u * p1[1] + u * u * p2[1]))
    return pts


def kusarigama(t=0.0):
    """Zincir Orak: a broad steel sickle on a red-corded black grip, a gold collar and pommel ring and a short gold
    chain. Spins as it flies."""
    outer = _curve((3.8, -0.6), (9.4, -8.8), (-3.8, -11.6), 9)
    inner = _curve((-3.8, -11.6), (3.2, -6.0), (1.6, -0.6), 9)
    edge = _curve((-3.8, -11.6), (4.0, -6.6), (2.5, -0.6), 9)
    sh = [
        {'poly': [(-6.0, -1.0), (2.4, -1.0), (2.4, 1.0), (-6.0, 1.0)], 'mat': 'lacquer', 'shade': 'round', 'c': (-2.0, 0), 'r': 1.5},
        {'poly': outer + inner, 'mat': 'steel', 'shade': 'round', 'c': (3.0, -6.0), 'r': 7.0, 'bias': 0.04},
        {'poly': edge + inner[::-1], 'mat': 'fwhite', 'shade': 'flat', 'v': 0.75},          # bright cutting edge (inner curve)
        {'poly': [(1.4, -1.6), (4.2, -1.6), (4.2, 1.4), (1.4, 1.4)], 'mat': 'gold', 'shade': 'round', 'c': (2.8, 0), 'r': 1.9},   # collar
        {'ring': ((-7.6, 0), 1.9, 0.8), 'mat': 'gold', 'shade': 'round', 'c': (-7.6, 0), 'r': 1.9},
    ]
    for k in range(2):   # red cord wraps
        x0 = -5.0 + k * 3.0
        sh.append({'poly': [(x0, -1.2), (x0 + 1.4, -1.2), (x0 + 1.4, 1.2), (x0, 1.2)], 'mat': 'cloth', 'shade': 'round', 'c': (x0 + 0.7, 0), 'r': 1.4})
    for k, (x, y) in enumerate(((-9.9, 1.0), (-11.4, 2.8), (-12.2, 4.9))):   # chain links
        sh.append({'ring': ((x, y), 1.1, 0.45), 'mat': 'gold', 'shade': 'round', 'c': (x, y), 'r': 1.1})
    return _move(sh, 4.0, 3.2)


def dragon_head(t):
    """Kızıl Ejder: a crimson dragon head - open jaws with two white fangs, a burning eye, long gold horns swept
    back - and a mane of flame streaming behind it (flickers with t)."""
    sh = []
    for k, (ang, ln, y0) in enumerate(((0.0, 1.0, -0.4), (0.5, 0.8, -2.4), (-0.42, 0.78, 1.8), (0.9, 0.62, -3.4))):
        wob = math.sin(t * math.tau + k * 1.9)
        L = 9.0 * ln + 1.3 * math.sin(t * math.tau * 2 + k * 1.3)
        a = math.pi + ang * 0.45 + wob * 0.12
        bx, by = -3.6, y0
        tip = (bx + L * math.cos(a), by + L * math.sin(a))
        mid = (bx + L * 0.55 * math.cos(a) + 0.9 * wob, by + L * 0.55 * math.sin(a))
        sh.append({'poly': [(bx + 1.4, by - 2.2), (mid[0], mid[1] - 1.8), tip, (mid[0], mid[1] + 1.6), (bx + 1.4, by + 2.2)],
                   'mat': 'fire', 'shade': 'glow', 'c': (-2.0, -1.0), 'rad': (11.0, 6.5), 'noise': 0.1})
    sh += [
        {'poly': [(-2.6, -2.4), (-8.6, -4.6), (-11.2, -4.4), (-7.4, -2.4), (-4.0, -0.6)], 'mat': 'gold', 'shade': 'round', 'c': (-6.0, -3.6), 'r': 4.0, 'bias': -0.18},   # back horn
        {'poly': [(-5.0, -2.8), (-1.6, -4.8), (3.0, -4.3), (6.6, -2.8), (10.6, -1.8), (11.2, -0.5), (6.6, -0.2), (3.0, 0.3), (-2.6, 1.8), (-5.6, 0.2)],
         'mat': 'crimson', 'shade': 'round', 'c': (2.0, -2.2), 'r': 6.8, 'bias': 0.1},                                                        # skull and snout
        {'poly': [(0.8, 1.2), (5.0, 1.9), (9.8, 4.4), (9.2, 5.4), (4.0, 4.8), (-1.2, 3.4)], 'mat': 'crimson', 'shade': 'round', 'c': (3.0, 2.2), 'r': 4.8, 'bias': -0.1},   # lower jaw, open
        {'poly': [(2.2, 0.5), (5.6, 0.3), (4.4, 1.7), (2.0, 1.4)], 'mat': 'fire', 'shade': 'flat', 'v': 0.75},                                # throat glow
        {'poly': [(8.4, -0.4), (9.0, 1.3), (9.6, -0.4)], 'mat': 'fwhite', 'shade': 'flat', 'v': 0.95},                                        # upper fang
        {'poly': [(6.0, 2.7), (6.6, 1.1), (7.3, 2.9)], 'mat': 'fwhite', 'shade': 'flat', 'v': 0.8},                                           # lower fang
        {'poly': [(0.8, -4.2), (5.6, -3.3), (5.0, -2.5), (1.0, -3.0)], 'mat': 'crimson', 'shade': 'flat', 'v': 0.0},                          # brow
        {'poly': [(-0.4, -4.4), (-6.0, -8.6), (-10.8, -9.8), (-7.6, -7.0), (-3.0, -2.8)], 'mat': 'gold', 'shade': 'round', 'c': (-5.0, -6.6), 'r': 4.6, 'bias': 0.12},   # front horn
        {'circle': ((3.2, -2.2), 1.1), 'mat': 'fire', 'shade': 'flat', 'v': 0.99},                                                            # burning eye
        {'circle': ((9.0, -1.4), 0.45), 'mat': 'crimson', 'shade': 'flat', 'v': 0.0},                                                         # nostril
        {'poly': [(-4.6, 0.6), (-7.2, 3.4), (-5.0, 2.8), (-3.4, 1.8)], 'mat': 'gold', 'shade': 'flat', 'v': 0.6},                             # cheek fin
    ]
    return sh


def raijin_spear(t):
    """Raijin Mızrağı: a black-lacquer yari with gold rings and a red tassel, a steel leaf blade with a cyan edge and
    lightning crackling along it (two frames)."""
    f = 0 if t < 0.5 else 1
    sh = [
        {'poly': [(-14.6, 0), (-13.0, -0.9), (-13.0, 0.9)], 'mat': 'gold', 'shade': 'round', 'c': (-13.4, 0), 'r': 1.2},
        {'poly': [(-13.2, -0.75), (5.0, -0.75), (5.0, 0.75), (-13.2, 0.75)], 'mat': 'lacquer', 'shade': 'round', 'c': (-4, 0), 'r': 1.1},
    ]
    for x in (-10.0, -6.0, -2.0):
        sh.append({'poly': [(x, -1.0), (x + 0.9, -1.0), (x + 0.9, 1.0), (x, 1.0)], 'mat': 'gold', 'shade': 'round', 'c': (x + 0.45, 0), 'r': 1.2})
    fl = 0.5 if f else -0.5   # tassel flutters
    sh += [
        {'poly': [(4.2, -0.4), (1.4, -2.6 + fl), (-0.6, -2.4 + fl), (0.6, -1.4 + fl), (3.4, 0.2)], 'mat': 'cloth', 'shade': 'flat', 'v': 0.7},
        {'poly': [(4.2, 0.4), (1.6, 2.4 + fl), (-0.2, 2.6 + fl), (1.0, 1.4 + fl), (3.4, -0.2)], 'mat': 'cloth', 'shade': 'flat', 'v': 0.35},
        {'poly': [(4.4, -1.7), (6.6, -1.7), (6.6, 1.7), (4.4, 1.7)], 'mat': 'gold', 'shade': 'round', 'c': (5.5, 0), 'r': 2.0},
        {'poly': [(6.4, -1.3), (9.8, -2.5), (15.2, 0), (9.8, 2.5), (6.4, 1.3)], 'mat': 'steel', 'shade': 'facet', 'hw': 2.5},
        {'poly': [(9.8, -2.5), (15.2, 0), (9.8, -1.8)], 'mat': 'cyan', 'shade': 'flat', 'v': 0.95},
        {'poly': [(9.8, 2.5), (15.2, 0), (9.8, 1.8)], 'mat': 'cyan', 'shade': 'flat', 'v': 0.75},
    ]
    zz = [[(6.0, -3.0), (8.0, -4.2), (9.4, -3.2), (11.6, -4.0), (13.4, -2.4)],
          [(6.4, 3.2), (8.4, 4.2), (10.0, 3.0), (12.0, 3.8), (13.8, 2.2)]][f]
    for (x0, y0), (x1, y1) in zip(zz, zz[1:]):   # a crackling bolt beside the blade
        nx, ny = -(y1 - y0), (x1 - x0); n = math.hypot(nx, ny) or 1; nx, ny = nx / n * 0.5, ny / n * 0.5
        sh.append({'poly': [(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)], 'mat': 'cyan', 'shade': 'flat', 'v': 0.9})
    return sh


def chakram():
    """Ay Çakramı: a moon-silver ring blade with eight hooked teeth, a violet inlay groove and four moonstones."""
    sh = []
    for k in range(8):
        a0 = k / 8 * math.tau
        p1, p2 = rot((7.6, -1.7), a0), rot((7.6, 1.5), a0)
        tip, hk = rot((10.6, -1.6), a0), rot((9.0, 0.6), a0)
        sh.append({'poly': [p1, tip, hk, p2], 'mat': 'moon', 'shade': 'round', 'c': (0, 0), 'r': 10.4})
    sh += [
        {'ring': ((0, 0), 8.6, 5.0), 'mat': 'moon', 'shade': 'round', 'c': (0, 0), 'r': 8.6, 'bias': 0.05},
        {'ring': ((0, 0), 7.0, 6.2), 'mat': 'violet', 'shade': 'flat', 'v': 0.72},
    ]
    for k in range(4):
        x, y = rot((6.6, 0), k / 4 * math.tau + math.tau / 8)
        sh.append({'circle': ((x, y), 1.05), 'mat': 'violet', 'shade': 'flat', 'v': 0.95})
    return sh


def void_orb(t):
    """Boşluk Küresi: a black sphere with a violet event-horizon rim inside a tilted accretion disk; bright motes
    run round the disk (animated)."""
    tilt = -0.38
    ell = lambda rx, ry, a0, a1, n=16: [rot((rx * math.cos(a0 + (a1 - a0) * i / n), ry * math.sin(a0 + (a1 - a0) * i / n)), tilt) for i in range(n + 1)]
    sh = [
        {'poly': ell(11.0, 3.4, math.pi, math.tau) + ell(7.0, 2.0, math.tau, math.pi), 'mat': 'void', 'shade': 'flat', 'v': 0.47},  # back half of the disk
        {'circle': ((0, 0), 6.2), 'mat': 'void', 'shade': 'flat', 'v': 0.64},                                                        # event-horizon rim
        {'circle': ((0, 0), 5.2), 'mat': 'void', 'shade': 'round', 'c': (0, 0), 'r': 5.2, 'bias': -0.36},                           # the black sphere
        {'poly': ell(11.0, 3.4, 0, math.pi) + ell(7.0, 2.0, math.pi, 0), 'mat': 'void', 'shade': 'flat', 'v': 0.62},                # front half
        {'poly': ell(10.0, 2.9, 0.35, math.pi - 0.35) + ell(8.6, 2.4, math.pi - 0.35, 0.35), 'mat': 'void', 'shade': 'flat', 'v': 0.8},   # hot inner streak
    ]
    for k in range(3):   # motes riding the disk
        a = t * math.tau + k * math.tau / 3
        x, y = rot((9.0 * math.cos(a), 2.8 * math.sin(a)), tilt)
        if math.sin(a) > -0.2:
            sh.append({'circle': ((x, y), 0.9), 'mat': 'jade', 'shade': 'flat', 'v': 0.95})
    sh.append({'circle': ((-1.8, -2.0), 0.8), 'mat': 'void', 'shade': 'flat', 'v': 0.55})   # a faint glint on the sphere
    return sh


def ryujin_star(spin):
    """Altın Ejder Shuriken: six curved gold blades with an engraved inner ring and a ruby core."""
    sh = blade_facets(shuriken_frame(6, R=9.6, r_in=3.1, mat='gold', hole=0, hook=0.72), spin)
    sh += [
        {'ring': ((0, 0), 3.7, 3.0), 'mat': 'gold', 'shade': 'flat', 'v': 0.22},
        {'circle': ((0, 0), 2.2), 'mat': 'ruby', 'shade': 'round', 'c': (0, 0), 'r': 2.2, 'bias': 0.1},
        {'circle': (rot((-0.7, -0.8), -spin), 0.55), 'mat': 'ruby', 'shade': 'flat', 'v': 1.0},   # glint stays top-left
    ]
    return sh


def sakura_wave(t):
    """Kiraz Fırtınası: a pink crescent slash with a white-hot leading edge and petals torn off behind it."""
    pts_o, pts_i, pts_e = [], [], []
    for k in range(15):
        ang = -1.2 + k / 14 * 2.4
        pts_o.append((-7.0 + 12.2 * math.cos(ang), 12.2 * math.sin(ang)))
        pts_i.append((-9.8 + 10.8 * math.cos(ang), 9.8 * math.sin(ang)))
        pts_e.append((-7.0 + 11.2 * math.cos(ang * 0.92), 11.2 * math.sin(ang * 0.92)))
    sh = [{'poly': pts_o + pts_i[::-1], 'mat': 'sakura', 'shade': 'arc', 'c': (-8.4, 0), 'R': 11.2, 'th': 2.4, 'span': 12.0,
           'noise': 0.05 + 0.03 * math.sin(t * math.tau)},
          {'poly': pts_o[2:-2] + pts_e[2:-2][::-1], 'mat': 'sakura', 'shade': 'flat', 'v': 0.97}]
    for k, (x, y) in enumerate(((-6.0, -6.4), (-9.0, 2.6), (-4.6, 8.2), (-11.0, -2.4))):
        dx = -2.2 * t
        ang = t * math.tau + k
        sh.append({'poly': [(x + dx + 1.5 * math.cos(ang + i / 6 * math.tau) * (1 if i % 3 else 0.55),
                             y + 1.0 * math.sin(ang + i / 6 * math.tau) * (1 if i % 3 else 0.55)) for i in range(6)],
                   'mat': 'sakura', 'shade': 'flat', 'v': 0.62 if k % 2 else 0.78})
    return sh


def scythe():
    """Ruh Tırpanı: a reaper's scythe - black shaft with jade wraps, a dark blade whose inner edge burns with
    jade soul-fire, a soul gem at the joint."""
    outer = _curve((8.0, -0.6), (10.6, -9.4), (-6.6, -12.4), 9)
    inner = _curve((-6.6, -12.4), (5.0, -8.0), (5.6, -0.6), 9)
    band = _curve((-6.6, -12.4), (6.6, -9.2), (6.8, -0.7), 9)
    hot = _curve((-6.6, -12.4), (5.6, -8.5), (6.1, -0.7), 9)
    sh = [
        {'poly': [(-11.8, 0), (-9.4, -0.8), (-9.4, 0.8)], 'mat': 'steel', 'shade': 'facet', 'hw': 0.8},
        {'poly': [(-9.6, -0.85), (7.4, -0.85), (7.4, 0.85), (-9.6, 0.85)], 'mat': 'lacquer', 'shade': 'round', 'c': (-1, 0), 'r': 1.2},
        {'poly': outer + inner, 'mat': 'dsteel', 'shade': 'round', 'c': (4.0, -6.4), 'r': 7.6, 'bias': 0.12},
        {'poly': band + inner[::-1], 'mat': 'jade', 'shade': 'flat', 'v': 0.78},
        {'poly': hot + inner[::-1], 'mat': 'jade', 'shade': 'flat', 'v': 1.0},
        {'poly': [(6.0, -1.6), (9.0, -1.6), (9.0, 1.4), (6.0, 1.4)], 'mat': 'dsteel', 'shade': 'round', 'c': (7.5, 0), 'r': 2.0},
        {'circle': ((7.5, 0), 1.3), 'mat': 'jade', 'shade': 'glow', 'c': (7.5, 0), 'rad': (1.5, 1.5), 'bias': 0.2},
    ]
    for k in range(3):
        x0 = -7.6 + k * 2.4
        sh.append({'poly': [(x0, -1.05), (x0 + 1.0, -1.05), (x0 + 1.0, 1.05), (x0, 1.05)], 'mat': 'jade', 'shade': 'flat', 'v': 0.5})
    return _move(sh, 1.6, 4.4)


# name: (kind, size, frames, builder)   kind: 'dir' = 16 directions, 'spin' = spin steps
SPECS = {
    'Kunai':         ('dir', 24, 1, lambda t: kunai(1.08)),
    'Arrow':         ('dir', 22, 1, lambda t: arrow()),
    'BigKunai':      ('dir', 34, 1, lambda t: kunai(1.5, 'violet', 'dsteel', edge='magic')),
    'IceSpike':      ('dir', 24, 1, lambda t: ice_spike()),
    'Fireball':      ('dir', 24, 4, fireball),
    'Laser':         ('dir', 22, 1, lambda t: laser()),
    'Katana':        ('dir', 28, 2, katana_wave),
    'Rail':          ('dir', 24, 1, lambda t: rail()),
    'Drone':         ('dir', 20, 2, drone),
    'Shuriken':      ('spin', 19, 8, None),
    'ShurikenMagic': ('spin', 19, 8, None),
    'BigEnergyBall': ('spin', 19, 6, spirit_orb),
    'Plasma':        ('spin', 19, 8, None),
    # Efsane line (tools/build_neo.py adds p_<Name>_<f> frames for these too)
    'Kusari':        ('spin', 28, 8, lambda t: kusarigama(t)),
    'Dragon':        ('dir', 32, 4, dragon_head),
    'Raijin':        ('dir', 32, 2, raijin_spear),
    'Chakram':       ('spin', 24, 8, lambda t: chakram()),
    'Void':          ('spin', 26, 6, void_orb),
    # store-exclusive weapons
    'Ryujin':        ('spin', 23, 8, None),
    'Sakura':        ('dir', 30, 2, sakura_wave),
    'Scythe':        ('spin', 28, 8, lambda t: scythe()),
}
# spinning weapons drawn by a builder: how far one full animation cycle turns them (0 = no turn, the art animates)
SPIN_TURN = {'Kusari': math.tau, 'Chakram': math.tau / 8, 'Void': 0.0, 'Scythe': math.tau}
NEW = ('Kusari', 'Dragon', 'Raijin', 'Chakram', 'Void', 'Ryujin', 'Sakura', 'Scythe')   # get p_ frames from here


def frame(name, t, a=0.0):
    """one frame of a weapon: dir weapons pointing along a, spin weapons at phase t"""
    kind, size, frames, build = SPECS[name]
    if kind == 'dir':
        return render(build(t), size, a, t)
    if name == 'Ryujin':
        spin = t * math.tau / 6
        return render(ryujin_star(spin), size, spin, t)
    spin = t * SPIN_TURN[name]
    return render(build(t), size, spin, t)


def make(add, anim):
    for name, (kind, size, frames, build) in SPECS.items():
        if kind == 'dir':
            for d in range(16):
                a = d / 16 * math.tau
                for f in range(frames):
                    add(f'ppd_{name}_{d}_{f}', render(build(f / frames), size, a, f / frames))
            anim[f'ppd_{name}'] = frames
        else:
            for f in range(frames):
                t = f / frames
                if name == 'Shuriken':
                    spin = t * math.tau / 4
                    shapes = blade_facets(shuriken_frame(), spin)
                    im = render(shapes, size, spin, t)
                elif name == 'ShurikenMagic':
                    spin = t * math.tau / 5
                    im = render(star5(), size, spin, t)
                elif name == 'Plasma':
                    spin = t * math.tau / 4
                    im = render(plasma_star(0), size, spin, t)
                elif name in SPIN_TURN or name == 'Ryujin':
                    im = frame(name, t)
                else:
                    im = render(build(t), size, 0, t)
                add(f'pps_{name}_{f}', im)
            anim[f'pps_{name}'] = frames
    # the plain sprite (p_<Name>_<f>) the game falls back on: held at the hand, stuck in the ground, giant specials
    for name in NEW:
        kind, size, frames, build = SPECS[name]
        n = frames if kind == 'dir' else 2
        for f in range(n):
            im = frame(name, f / frames)
            bb = im.getbbox()
            add(f'p_{name}_{f}', im.crop(bb) if bb else im)
        anim[f'p_{name}'] = n

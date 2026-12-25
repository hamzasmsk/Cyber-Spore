# The places of the film
from film import *
def stars(n=170, seed=3, R=190, low=.02):
    r = np.random.default_rng(seed)
    for _ in range(n): a = r.uniform(-1.3, 1.3); e = math.asin(r.uniform(low, .98)); p = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e))) * R; add('s_star', p, r.uniform(0, 3, 3), float(r.choice([2.5, 3.5, 5, 7], p=[.4, .33, .2, .07])))
def cloud_sea(z=-13, k=4., nx=3, y0=-1, y1=5, material=None, wave=None):
    out = []
    for i in range(-nx, nx + 1):
        for j in range(y0, y1): o = add(f'c_sea{(i * 7 + j * 3) % 2}', (i * 15 * k, j * 15 * k, z), (0, 0, ((i + j) % 4) * math.pi / 2), k, material); out.append(o)
    return out
def terrace(tree=True, gate=True):   # a floating piece of the Bulut Tapınağı with the lantern's pole; the ground is at z = .4
    add('i_sky', (0, 0, 0)); add('l_pole', (1.7, 1.2, .4), (0, 0, math.pi * 1.06), .5); gate and add('o_toriig', (0, 5.6, .4), s=.9)
    if tree: add('t_cherry0', (-4.4, 2.6, .3), (0, 0, .4), .92); add('t_cherry2', (5.2, 4.2, .3), (0, 0, 2.2), .72)
    for x, y in ((-2.75, -1.2), (-2.75, 3.4), (2.75, 3.4)): add('o_toro', (x, y, .35), s=.62)
    for x, y, n, q in ((-4.6, -2.4, 'o_bush2', .8), (4.6, -1.6, 'o_bushp', .9), (-5.6, .6, 'o_bushp', .8), (4.1, 1.0, 'o_rock1', .8), (-3.9, -3.6, 'o_rock0', .6)): add(n, (x, y, .3), (0, 0, x), q)
LAMP = Vector((1.7 - 2.14, 1.2 - .32, 0))   # where the lantern hangs: under the end of the arm
def lantern_spot(z=.4): return Vector((1.7 + math.cos(math.pi * 1.06) * 2.12, 1.2 + math.sin(math.pi * 1.06) * 2.12, z + (118 + 4 - 6) * .05 - 51 * .05))

MOON = Vector((10, 118, 33)); T5N = ('NinjaBlue', 'NinjaAyaz', 'NinjaPoyraz', 'NinjaSifa', 'Master')
def night(F, z=-15, moon=1.5, extra=(), gate=True):   # moonlight over the sea of clouds
    fog('3b3570', 30, 190, .92, 1.0, mist=(z - .5, z + 7.5, .85, '5a539c')); terrace(gate=gate); SEA = cloud_sea(z=z); stars(260)
    add('s_moon', MOON, (.12, 0, .05), 1.55, mat('moon', fogged=False, glow=.62, key='moon', tint=(.82, .9, 1.12, 1))); MH = Halo('9db0ff', .30, 34, 2.8)
    for n, p, k, q in (('i_blossom', (-26, 62, -4), 1.3, 't_cherry1'), ('i_forest', (30, 84, 2), 1.4, 'o_pagoda'), ('i_snow', (-10, 132, 10), 1.6, 't_pine1'), ('i_town', (-52, 128, 5), 1.8, 'o_house1'), ('i_ash', (62, 150, 9), 1.8, 'o_basalt0')) + tuple(extra): add(n, p, (0, 0, p[0]), k); add(q, (p[0], p[1] - 1, p[2] + .3), (0, 0, .4), k * .9)
    sky([(-1, '17163e'), (-.10, '3d3676'), (.02, '5a509a'), (.12, '3a3678'), (.35, '1c1c50'), (1, '090a24')], 1., .42)
    m = sun((0, 0, 0), 'a9bcff', moon, 14.); m.rotation_euler = (-Vector((10, 118, 62))).to_track_quat('-Z', 'Y').to_euler(); return SEA, MH, m
def valley(F, sunpos=(-9, 64, 17), seed=4, near_=9, far=78, dens=70, keep=5.6, lanterns=True):   # the Bamboo Valley at sunrise, against the light
    fog('ffc488', near_, far, .95, 1.05, mist=(-1.2, 3.4, .42, 'ffd29a')); add('r_forest', (0, 34, 0)); add('r_forest', (0, 98, 0)); r = np.random.default_rng(seed)
    for i in range(dens):
        s = -1 if i % 2 else 1; y = -16 + 62 * (i / dens) + r.uniform(-1, 1); x = s * (keep + r.random() ** 1.5 * 7.5); add(f't_bam{i % 4}', (x, y, .1), (0, 0, r.uniform(0, 6)), r.uniform(.72, 1.12))
    for i in range(34): s = -1 if i % 2 else 1; add(('o_bush0', 'o_bush1', 'o_bush2', 'o_rock0', 'o_rock1')[i % 5], (s * r.uniform(4.6, 9), -12 + i * 1.7, .15), (0, 0, r.uniform(0, 6)), r.uniform(.6, 1.1))
    for y in (2.5, 13, 24) if lanterns else (): add('o_toro', (-4.3, y, .2), s=.62); add('o_toro', (4.3, y + 4, .2), s=.62)
    sky([(-1, 'c88a5a'), (-.02, 'ffd9a0'), (.10, 'ffcf98'), (.24, 'f6a487'), (.48, 'a990c0'), (1, '5f7fc0')], 1., .75); S = Vector(sunpos); u = sun((0, 0, 0), 'ffc888', 7.5, 1.2); u.rotation_euler = (-S).to_track_quat('-Z', 'Y').to_euler()
    DISC = Halo('fff0c8', 9., 7.5, .55); GLOW = Halo('ffb060', .75, 46, 2.2); F.gain(DISC, GLOW); leaves = Swarm('s_leaf', 44); lp = np.stack([r.uniform(-7, 7, 44), r.uniform(-9, 16, 44), r.uniform(0, 8, 44)], 1); lv = r.uniform(.5, 1.3, 44); lh = r.uniform(0, 6, (44, 3))
    def air_(t, c, yoff=0., k=1.):
        p = c.location + (S.normalized() * 150); DISC.pose(p, c, k); GLOW.pose(p, c, k, 1.); z = (lp[:, 2] - lv * t) % 8; leaves.pose(np.stack([lp[:, 0] + np.sin(t * 1.1 + lh[:, 0]) * .8, lp[:, 1] + yoff + np.cos(t * .9 + lh[:, 1]) * .5, z + .2], 1), lh + np.stack([t * lv * 2, t * lv * 1.4, t + lv], 1), np.full(44, .55)); return p
    return air_

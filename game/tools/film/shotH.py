import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sets import *
# H  The last stairs. The Sky Dragon breaks through the clouds, coils round the road and roars.
F = Film('H', 192); fog('ffbf9a', 26, 190, .92, 1.0, mist=(-13, -3.5, .85, 'ffd9c0')); cloud_sea(z=-13, nx=3, y0=-1, y1=5); add('r_sky', (0, 24, 0)); add('r_sky', (0, 88, 0))
sky([(-1, 'e8a080'), (-.05, 'ffdca8'), (.04, 'ffcf98'), (.15, 'f59c86'), (.32, 'b8709f'), (.6, '5f4f9c'), (1, '38367c')], 1., .72); su = sun((60, 0, -52), 'ffd2a0', 5.2, 1.6); back_ = sun((62, 0, 152), 'ff9a78', 2.6, 6.)
for y in (26, 38): add("o_toriig", (0, y, .3), s=1.45)
for x, y, z, l, t, q in ((-19, 26, -3, 'blossom', 't_cherry0', 1.2), (19, 40, 0, 'sky', 'o_pagoda', 1.1), (-30, 62, 6, 'forest', 'o_pagoda', 1.5), (32, 84, 4, 'blossom', 't_cherry1', 1.6)): add('i_' + l, (x, y, z), (0, 0, x), q); add(t, (x, y, z + .3), (0, 0, .3), q)
for i in range(10): add(('t_cherry0', 't_cherry2')[i % 2], ((-1) ** i * (8.6 + (i * 7 % 5) * .5), -3 + i * 4.2, .2), (0, 0, i), .72)
for i, y in enumerate((-1, 6.5, 14, 27)): add('o_toro', (-3.6, y, .4), s=.72); add('o_toro', (3.6, y, .4), s=.72)
D = Dragon(84, scale=1.25); way, LEN = spline3([(-34, 74, -46), (-31, 62, -20), (-24, 50, 4), (-14, 42, 22), (-2, 39, 27), (7, 38, 19), (13, 37, 8), (21, 34, 9), (24, 30, 21), (15, 26, 30), (4, 23, 27), (-1.5, 19.5, 20), (-.6, 15.2, 13.8), (0, 12.4, 11.4), (0, 9.0, 10.4)])
PF = [add(f'c_cloud{i % 4}', material=None, s=.5) for i in range(26)]; r = np.random.default_rng(4); pv = [(r.normal(size=3) * (5, 3, 0) + (0, 0, 3), r.uniform(0, 6), r.uniform(.5, 1.1)) for _ in PF]
T = [Toy('h_' + n) for n in T5N]; ALL = sum([x.f for x in T], []); key = F.only(area((-5, -11, 6), (0, -1, 1), 'ffe2c4', 520, 5), ALL); rim = F.only(area((5, 6, 6), (0, -1, 1), 'ff8a6a', 700, 4), ALL)
DO = D.all(); fk = F.light(F.only(area((-7, -9, 6), (0, 11, 11), 'ffe6cc', 2600, 8), DO)); fr = F.only(area((12, 24, 18), (0, 12, 11), 'ff6a5a', 5200, 6), DO); mouth = F.light(lamp((0, 0, 0), 'ff7a30', 0, .5)); EY = [Halo('ff9a20', .7, 2.0, 2.2) for _ in (0, 1)]; RR = [Halo('ffe0c0', .8, 1., 1.3, 'ring') for _ in range(4)]; F.gain(*EY, *RR)
PN = 70; pp = np.stack([r.uniform(-6, 6, PN), r.uniform(-9, 10, PN), r.uniform(0, 8, PN)], 1); ph = r.uniform(0, 6, (PN, 3)); PT = Swarm('s_petal', PN); c = F.cam(camera(25, 2.8)); wob = Wob(5, .03, .6).hit(.55, .22, 5); RO = 1.62
for a in np.arange(RO, 2.75, .13): wob.hit(a, .16, 9)
def pose(t):
    s = keys(t, (0, .30), (.75, .66), (1.45, 1.)); u = smooth(ramp01(t, -.25, 1.42)); at = lerp(LEN * .16, LEN - 3.6, u) + 2.6 * smooth(ramp01(t, RO - .12, RO + .25)); hd = Vector(way(at)); roar = smooth(ramp01(t, RO, RO + .16)) * (1 - .55 * smooth(ramp01(t, 2.75, 3.1))); cam_ = Vector((lerp(1.6, .5, smooth(t / 3.2)), lerp(-9.6, -11.2, smooth(ramp01(t, .3, 2.2))), lerp(1.15, 1.5, smooth(t / 3.2)))); aim(c, cam_ + wob(t), Vector(path(t, (0, (0, 6, 3.3)), (.8, (0, 8, 5.6)), (1.5, (0, 8, 6.0)), (3.2, (0, 8, 6.2)))), keys(t, (0, -.05), (1.5, .03), (3.2, -.02)), focus=(0, 2 if t < 1. else 9, 6), lens=keys(t, (0, 24), (1.5, 24), (RO + .1, 27), (3.2, 29)))
    dv = Vector(way(at) - way(at - 1.0)).normalized() * 10; lk = dv.lerp(Vector((0, -9.5, .4)) - hd, smooth(ramp01(t, 1.0, 1.42))) + Vector((math.sin(t * 46) * .55, 0, math.cos(t * 39) * .4)) * roar; D.pose(way, at, t, mouth=.08 + .10 * math.sin(t * 3) ** 2 + .60 * roar, look=lk, lift=.35)
    R = D.head.rotation_quaternion; mp = hd + R @ Vector((0, -5.2, -1.6)) * 1.25; mouth.location = hd + R @ Vector((0, -3.0, -1.4)) * 1.25; mouth.data.energy = 900 * roar; ey = smooth(ramp01(t, 1.2, 1.5))
    for q, sd in zip(EY, (-1, 1)): q.pose(hd + R @ Vector((sd * 1.54, -2.5, 1.22)) * 1.25, c, ey * (.6 + .5 * roar), .5)
    for i, g in enumerate(RR): a = RO + .06 + i * .24; d = t - a; g.pose(mp + Vector((0, -1 - 9 * max(0, d), -4 * max(0, d))), c, max(0, 1 - d / .55) ** 1.3 * .8 if d > 0 else 0, 0, .6 + 9 * ease_out(max(0, d) / .55, 1.6))
    wind = smooth(ramp01(t, RO + .05, RO + .35)) * (1 - smooth(ramp01(t, 2.8, 3.15)))
    for i, (m, x, y) in enumerate(zip(T, (0, -1.7, 1.7, -2.75, 2.85), (-1.6, -2.7, -2.7, -.5, -.6))):
        run = 1 - smooth(ramp01(t, .72, 1.0)); yy = y - 7.5 * (1 - smooth(ramp01(t, -.35, .95))) - .8 * wind; m.pose((x, yy, .4 + abs(math.sin(t * 15 + i)) * .16 * run), math.pi, .26 * run - .30 * wind + .05 * math.sin(t * 30 + i) * wind, 0, .04 * math.sin(t * 6 + i) + .10 * wind, int(t * 15 + i) if run > .1 else 0)
    for i, (o, (v, ro, k)) in enumerate(zip(PF, pv)):   # clouds torn apart where it comes through
        a = -.05 + i * .035; d = max(0, t - a); b = Vector(way(LEN * .30)) if i % 2 else Vector((13, 36, -4)); o.location = b + Vector(v) * (1 - math.exp(-d * 2)) * 1.6 + Vector((0, 0, -8 + 9 * (1 - math.exp(-d * 3)) - 1.2 * d * d)); o.scale = (k * (.4 + .8 * smooth(d * 2)) * clamp((3.4 - d) / 1.5),) * 3; o.rotation_euler = (0, 0, ro + d * .5)
    y = pp[:, 1] - t * .8 - 16 * np.maximum(0, t - RO - .1) ** 1.0 * wind; y = (y + 9) % 19 - 9; PT.pose(np.stack([pp[:, 0] + np.sin(t * 1.3 + ph[:, 0]) * .7, y, (pp[:, 2] - t * .7) % 8 + .3], 1), ph + t * 2.2 + wind * t * 5, np.full(PN, .75)); F.ray = (mp, .5 * roar)
F.bake(pose); F.render()

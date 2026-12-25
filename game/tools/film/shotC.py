import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sets import *
# C  Ten lights, ten lands: one flight past all of them, each lit in its own colour when its light comes down
F = Film('C', 432); fog('5a4a92', 26, 150, .96, .95, mist=(-19, -8, .92, '7a66b0')); SEA = cloud_sea(z=-18, nx=3, y0=-1, y1=5); stars(240)
sky([(-1, '2a2560'), (-.10, '6a4f9c'), (.015, 'd07a9a'), (.07, '9a5aa0'), (.20, '4a3c88'), (.45, '221f58'), (1, '0d0c2c')], 1., .5)
s0 = sun((62, 0, 205), 'ffb08a', 1.5, 6.); s1 = sun((38, 0, -30), '8fa2ff', 1.15, 10.)
G = 17.   # from land to land; a light comes down every beat and a half
LAND = [('forest', -2.4, -.6, '9dff6a'), ('blossom', 2.6, .6, 'ff8fc0'), ('grass', -2.6, 0., '4affd0'), ('coast', 2.4, -.6, '5ad8ff'), ('sand', -2.6, .4, 'ff8a3c'), ('town', 2.4, .8, 'ffb24a'), ('snow', -2.5, -.2, '9fd8ff'), ('swamp', 2.6, .4, 'b86aff'), ('ash', -2.4, 0., 'ff4a1c'), ('sky', .6, 1.4, 'ffe08a')]
DRESS = {
    'forest': [('t_bam%d' % (i % 4), x, y, .42 + (i % 3) * .06) for i, (x, y) in enumerate(((-5.0, 1.5), (-4.4, 3.2), (-5.6, -.6), (-3.8, 4.6), (4.8, 2.2), (5.6, .4), (4.2, 4.0), (5.4, -1.6), (-4.8, -2.4), (-5.8, 2.8), (5.9, 3.0), (3.8, 5.2)))] + [('o_torii', 0, 1.4, .62), ('o_toro', -2.6, -1.6, .6), ('o_bush2', 4.2, -.4, .8), ('o_bush0', -3.5, -3.8, .8)],
    'blossom': [('t_cherry0', -4.9, 1.4, .60), ('t_cherry1', 4.8, 2.6, .56), ('t_cherry2', 4.6, -1.8, .46), ('t_cherry1', -3.8, 4.8, .46), ('o_torii', .3, 2.8, .62), ('o_toro', 2.7, -.6, .62), ('o_toro', -2.4, -2.6, .62), ('o_bushp', -4.6, -2.0, .9)],
    'grass': [('t_oak0', -5.2, 2.0, .44), ('t_oak1', 5.2, 3.0, .44), ('t_oak0', 5.3, -1.8, .34), ('t_oak1', -3.6, 5.0, .36), ('t_dead0', -3.4, -3.0, .55), ('o_shroom', -2.8, -.6, .62), ('o_shroom', 2.9, .6, .5), ('o_shroom', 3.6, 4.8, .5), ('o_bush1', 2.4, -3.9, .7), ('o_rock0', -2.6, 3.6, .7)],
    'coast': [('t_palm0', -3.0, 1.8, .74), ('t_palm1', 3.2, 2.8, .70), ('t_palm0', 2.7, -2.2, .52), ('o_rock1', -4.9, -.4, .9), ('o_rock2', 4.7, 1.0, .8), ('o_torii', -.1, 3.6, .55), ('o_rock0', -4.3, -2.6, .7)],
    'sand': [('o_mesa1', -3.8, 2.8, .70), ('o_mesa0', 3.9, 3.0, .74), ('o_mesa0', 4.2, -2.2, .40), ('t_dead1', -3.4, -2.2, .50), ('o_rock2', 2.4, -3.8, .7), ('t_dead0', 2.9, .4, .36)],
    'town': [('o_house0', -3.6, 2.6, .56), ('o_house1', 3.7, 3.2, .56), ('o_house2', 3.8, -1.2, .48), ('o_house1', -3.9, -1.7, .46), ('o_pagoda', .3, 5.0, .62), ('o_toro', -1.4, -3.4, .62), ('o_toro', 1.5, -3.6, .62)],
    'snow': [('t_pine0', -4.2, 1.5, .78), ('t_pine1', 4.1, 2.7, .80), ('t_pine0', 3.6, -2.0, .55), ('t_pine1', -3.4, 4.2, .62), ('o_cryst0', -2.6, -2.5, .62), ('o_cryst1', 2.5, .3, .6), ('o_cryst0', .2, 4.4, .8), ('t_pine0', -5.0, -1.2, .5)],
    'swamp': [('t_mang0', -4.4, 1.7, .70), ('t_mang1', 4.4, 2.9, .72), ('o_hut', 3.4, -1.9, .62), ('o_shroomv', -2.9, -1.7, .7), ('o_shroomv', 2.9, 1.1, .5), ('t_dead1', -3.6, 4.4, .5), ('o_shroomv', -4.2, -3.2, .5)],
    'ash': [('o_basalt0', -4.0, 2.3, .62), ('o_basalt1', 4.0, 3.0, .62), ('o_basalt0', 3.8, -2.3, .38), ('t_dead0', -3.3, -2.4, .55), ('o_rockd', 2.5, 1.0, .8), ('o_basalt1', .2, 5.0, .7)],
    'sky': [('o_toriig', 0, 2.0, .80), ('t_cherry0', -4.4, 1.5, .62), ('t_cherry2', 4.3, 2.5, .60), ('o_toro', -2.7, -1.4, .62), ('o_toro', 2.7, -1.4, .62)]}
POS, HIT, L, PIL, GL, RG = [], [], [], [], [], []; WH = [.4 + .6 * k for k in range(10)]
for k, (l, x, z, col) in enumerate(LAND):
    p = Vector((x, k * G, z)); rot = (-.16 if x > 0 else .16); add('i_' + l, p, (0, 0, rot), 1.); R = Matrix.Rotation(rot, 3, 'Z'); POS.append(p); HIT.append(p + R @ Vector((0, -1.0, .6)))
    for j, (n, a, b, q) in enumerate(DRESS[l]): add(n, p + R @ Vector((a, b, .15)), (0, 0, rot + (0 if n.startswith(('o_tor', 'o_house', 'o_pag', 'o_hut')) else j * 1.7)), q)
    L.append(F.light(lamp(HIT[-1] + Vector((0, -.4, 2.6)), col, 0, .5))); PIL.append(Shaft(HIT[-1] + Vector((0, 0, 30)), HIT[-1], .8, col, .9, 1.6)); GL.append(Halo(col, .5, 6., 2.4)); RG.append(Halo(col, .8, 1., 1.5, 'ring')); F.gain(PIL[-1], GL[-1], RG[-1])
for k, x, y, z, l, e in ((5, -.8, 1., 3., 'ffa040', 300), (8, 0, 2., 2.2, 'ff5a1c', 260), (2, -1.5, .3, 1.6, '4affd8', 90), (7, 1, 0, 1.6, 'c070ff', 90)): lamp(POS[k] + Vector((x, y, z)), l, e, .3)
MON_ = ['m_Mushroom', 'm_Kitsu', 'm_KappaGreen', 'm_Yengec', 'm_Skull', 'm_Kedi', 'm_Slime', 'm_Zehirk', 'm_Flam', 'm_Turna']; mons = []
for k in range(10):
    for j, (a, b) in enumerate(((-1.5, -3.4), (1.3, -2.9), (.1, -4.7), (-.9, .8))): mons.append((Toy(MON_[k], 1, None, .95), POS[k] + Vector((a, b, .25)), j * 1.3 + k, k))
CF = [add(f'c_cloud{i % 4}', (math.sin(i * 2.4) * (11 + i % 5 * 3), i * 10 - 14, -6.5 + (i * 5 % 6)), (0, 0, i * 1.1), .75 + (i % 3) * .25) for i in range(20)]
def track(t, vals):   # through the lands' values, softly, slow at every hit
    u = (t - WH[0]) / .6; k = math.floor(u); f = u - k; g = lambda i: vals(max(-3, min(12, i))); a, b, c0, d = g(k - 1), g(k), g(k + 1), g(k + 2); return .5 * (2 * b + (c0 - a) * f + (2 * a - 5 * b + 4 * c0 - d) * f * f + (3 * b - a - 3 * c0 + d) * f ** 3)
def warp(t): u = (t - WH[0]) / .6; k = math.floor(u); f = u - k; return WH[0] + .6 * (k + f - .085 * math.sin(2 * math.pi * f))
li = lambda i: LAND[max(0, min(9, i))]
def cam_at(t): e = max(0, t - WH[9]); w = warp(min(t, WH[9])); return Vector((track(w, lambda i: li(i)[1] * .45), track(w, lambda i: i * G) - 13.5 + 5.2 * (1 - math.exp(-e * 2.4)) - .3 * e, track(w, lambda i: li(i)[2]) + 8.4 - 3.6 * smooth(e / 1.0)))
def form(k):   # the lights fly ahead of us in a loose swarm
    return lambda t: cam_at(t) + Vector((math.sin(t * 2.6 + k * .63) * (1.1 + .25 * (k % 3)), 15 + 1.3 * (k % 4) + math.sin(t * 1.9 + k) * .8, -3.1 + math.cos(t * 2.6 + k * .63) * 1.1 + (k % 3) * .35))
def flight(k):
    f = form(k); return lambda t: f(t).lerp(HIT[k], smooth((t - WH[k] + .55) / .55)) + Vector((0, 0, 1.6 * math.sin(math.pi * clamp((t - WH[k] + .55) / .55)))) if t < WH[k] else HIT[k]
FW = [flight(k) for k in range(10)]; CM = [Comet(F, 22, 'ffc060', 60, .8, 1.5, .012) for _ in range(10)]; c = F.cam(camera(24, None)); wob = Wob(4, .04, .8)
for w in WH: wob.hit(w, .09, 9)
for w in (6.2, 6.32, 6.44): wob.hit(w, .10, 6)
DR = Dragon(60, scale=.80); DW, DL = spline3([(26, 9 * G + 60, -30), (22, 9 * G + 44, -12), (10, 9 * G + 34, 4), (-6, 9 * G + 30, 9), (-14, 9 * G + 20, 7), (-8, 9 * G + 11, 12), (.7, 9 * G + 4.6, 10.6), (.9, 9 * G + .5, 9.6), (.7, 9 * G - 7.4, 6.9)]); ey = [Halo('ff9a20', .45, 1.5, 2.2) for _ in (0, 1)]; F.gain(*ey); dl = F.light(lamp((.6, 9 * G + 2, 5), 'ffc890', 0, 1.))
def pose(t):
    p = cam_at(t); v = (cam_at(t + .1) - cam_at(t - .1)); up_ = smooth(ramp01(t, 5.7, 6.4)); aim(c, p + wob(t), p + Vector((v.x * .9, 10, lerp(-4.3, 2.3, up_))), clamp(-v.x * .35, -.2, .2))
    for k in range(10):
        a = t - WH[k]; h = math.exp(-max(0, a) * 1.3) if a > 0 else 0; g = (ease_out(a / .10) if a > 0 else 0) * (.36 + .64 * h); L[k].data.energy = 1900 * g; PIL[k].pose(c, g * (.22 + .78 * h)); GL[k].pose(HIT[k] + Vector((0, 0, .5)), c, g * (.22 + .78 * h), 1., .5 + ease_out(max(0, a) / .5) * .9); RG[k].pose(HIT[k], c, max(0, 1 - a / .7) ** 1.4 if a > 0 else 0, .0, .3 + 7.5 * ease_out(max(0, a) / .7, 2)); RG[k].o.rotation_quaternion = (1, 0, 0, 0); RG[k].o.location = HIT[k] + Vector((0, 0, .35)); CM[k].pose(FW[k], t, c, 1. if a < 0 else max(0, 1 - a * 4), a < .25)
    for m, p0, f, k in mons: a = t - WH[k]; b = abs(math.sin(t * 5 + f)); j = max(0, math.sin(math.pi * ramp01(a, .02, .42))) if a > 0 else 0; d = (p0 - HIT[k]).normalized() * ease_out(max(0, a) / .45) * 1.1; m.pose(p0 + Vector((d.x, d.y, b * .3 + j * 1.3)), .3 * math.sin(f * 3), 0, 0, .12 * (1 - b) - .05)
    s = smooth(ramp01(t, 4.7, 6.3)); g2 = ease_in(ramp01(t, 6.72, 7.14), 2.2); at = lerp(lerp(DL * .46, DL - 12.6, s), DL + 1.2, g2); hd = Vector(DW(at)); DR.pose(DW, at, t, mouth=.10 + .30 * smooth(ramp01(t, 6.15, 6.4)) * (1 - .6 * smooth(ramp01(t, 6.55, 6.72))) + .62 * smooth(ramp01(t, 6.70, 6.95)), look=(c.location + Vector((0, 0, -9 * (1 - g2))) - hd).lerp(Vector(DW(at) - DW(at - .8)).normalized() * 10, 1 - smooth(ramp01(t, 5.7, 6.2))) + Vector((math.sin(t * 40) * .35 * (6.2 < t < 6.6), 0, 0)), lift=.2); e = smooth(ramp01(t, 5.6, 5.95)); dl.data.energy = 760 * e; dl.location = hd + Vector((-3.6, -5.4, -2.6))
    for q, sd in zip(ey, (-1, 1)): q.pose(DR.head.location + DR.head.rotation_quaternion @ Vector((sd * 1.45 * .62, -1.9 * .62, 1.1 * .8)), c, e, .4)
    F.ray = (CM[min(9, max(0, int((t - .4) / .6) + 1))].core.location, .28)
F.bake(pose); F.render()

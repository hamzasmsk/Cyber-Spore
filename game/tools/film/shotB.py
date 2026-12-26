import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sets import *
# B  The lantern bursts. Ten lights escape. Something with red eyes comes out of it.
F = Film('B', 192); SEA, MH, moon = night(F, gate=False, extra=(('i_coast', (-20, -62, 0), 1.4, 't_palm0'), ('i_sand', (22, -78, 4), 1.5, 'o_mesa0'), ('i_town', (2, -120, 8), 1.7, 'o_pagoda'), ('i_swamp', (-48, -110, 6), 1.7, 'o_hut')))
moon.data.energy = 2.0; LS = lantern_spot(); MID = LS + Vector((0, 0, 1.05)); hang = empty(LS + Vector((0, 0, 2.55))); hang.rotation_mode = 'XYZ'; add('lf_rest', (0, 0, -2.55), (0, 0, .3), .5, None, hang)
pm = paper(power=1.2, key='shreds'); F.prop(pm.node_tree, 'nodes["glow"].inputs[1].default_value'); pc = json.load(open('../m/lf.json')); PCS = [add(f'lf_{i}', material=pm, s=.5) for i in range(len(pc))]; Rz = Matrix.Rotation(.3, 3, 'Z'); P0 = [LS + Rz @ (Vector(p) * .5) for p in pc]; PCS.append(add('lf_low', s=.5)); P0.append(LS.copy()); r = np.random.default_rng(12); PV = []
for p in P0: d = (p - MID); d = d.normalized() + Vector(r.normal(size=3)) * .35; PV.append((d.normalized() * r.uniform(2.2, 6.5), Vector(r.uniform(-5, 5, 3))))
flash = F.light(lamp(MID, 'ffb260', 5000, .8)); FH = Halo('ffb060', 1.2, 8, 2.); FR = Halo('ffd8a0', .9, 1., 1.6, 'ring'); F.gain(FH, FR)
SM = Swarm('s_dark', 90); sr = r.uniform(0, 6.28, (90, 3)); sk = r.uniform(.9, 2.6, 90); sv = r.uniform(.5, 1.2, 90); shade = Toy('h_Shade', 1, None, 1.) if False else Toy('h_Shade'); eye = F.light(lamp((0, 0, 0), 'ff2418', 0, .1)); EH = Halo('ff2a1c', .5, 1.6, 2.4); F.gain(EH)
T = [Toy('h_' + n) for n in T5N]; cap, ay, po, si, us = T; key = F.only(area((5, 8, 6), (0, -1, 1.2), '8ea6ff', 260, 4), sum([x.f for x in T], [])); rim = F.only(area((-5, -7, 6), (0, -1, 1), '7f92ff', 500, 4), sum([x.f for x in T], []) + shade.f)
CM = [Comet(F, 26, 'ffb850', 46, .62, 1.15, .013) for _ in range(10)]; D = [(-20, -62, 9), (22, -78, 14), (2, -120, 26), (-48, -110, 20), (30, -30, 24), (-34, -24, 20), (12, -50, 30), (-9, -40, 34), (7, 14, 13), (-6, 12, 14)]
def way(i):
    a0 = i * .628 + .3; d = Vector(D[i]) - MID; far = i >= 8
    def w(t):
        t = max(t, 0); a = a0 + 5.2 * (1 - math.exp(-t * 1.3)) + t * .5; q = 2.7 * (1 - math.exp(-t * 2.4)); s = Vector((math.cos(a) * q, math.sin(a) * q, math.sin(a * 1.7 + i) * .7 * min(1, t * 2) + .9 * t * .5)); u = max(0, (t - 1.05 - (i % 5) * .09)) / 1.7; return MID + s * (1 - smooth(u * 1.6)) + d * (u ** 2.3) * (1.0 if not far else .9)
    return w
W = [way(i) for i in range(10)]; c = F.cam(camera(27, 2.8)); wob = Wob(8, .015, .4).hit(0, .34, 4.5)
def pose(t):
    fl = math.exp(-t * 4.2); flash.data.energy = 9000 * fl + 220 * math.exp(-t * 1.1); hang.rotation_euler = (math.exp(-t * .8) * .5 * math.sin(t * 5), math.exp(-t * .8) * .35 * math.sin(t * 4 + 1), 0); pm.node_tree.nodes['glow'].inputs[1].default_value = .12 + 2.6 * math.exp(-t * 1.5)
    loc = Vector(path(t, (0, (.4, 6.6, 1.15)), (1.6, (1.1, 7.6, 1.3)), (3.2, (1.45, 7.9, 1.6)))) + wob(t); look = Vector(path(t, (0, (-.35, 0, 3.0)), (1.6, (-.3, 0, 3.05)), (3.2, (-.4, 0, 3.5)))); aim(c, loc, look, keys(t, (0, .05), (3.2, -.02)), focus=keys(t, (0, (-.4, .5, 4.)), (3.2, (-.4, .9, 4.))), lens=keys(t, (0, 25), (3.2, 29)))
    FH.pose(MID, c, 1.6 * fl + .10 * math.exp(-t), 1., 1 + t * .4); FR.pose(MID, c, max(0, 1 - t / .75) ** 1.5 * 1.3, .5, .3 + 13 * ease_out(t / .75, 2.2)); MH.pose(MOON, c, 0); F.ray = (MID, .75 * (fl * 1.5 + .5 * math.exp(-t * .9)))
    for o, p, (v, w) in zip(PCS, P0, PV): e = (1 - math.exp(-1.5 * t)) / 1.5 * 1.9; o.location = p + v * e + Vector((0, 0, -.5 * t * t)); o.rotation_euler = w * e; o.rotation_euler.z += .3; o.scale = (.5 * clamp((3.4 - t) / 1.),) * 3
    for i, m in enumerate(CM): m.pose(W[i], t, c, keys(t, (0, .4), (.35, 1.), (2.9, 1.15)), t > .03)
    a = smooth(ramp01(t, .9, 1.9)); hov = math.sin(t * 2.2) * .07; tr = smooth(ramp01(t, 2.0, 2.45)); sp = MID + Vector((0, 0, -1.15 + hov + .25 * a)); shade.pose(sp, math.pi * tr + .35 * math.sin(t * .8) * (1 - tr), .1 * (1 - tr), 0, .05 * math.sin(t * 3), 0, 1.55 * back(a, 1.2) + .001, a > .01); k = smooth(ramp01(t, 2.15, 2.45)) * (1 - .9 * math.exp(-((t - 2.78) / .05) ** 2)); ep = sp + Vector((0, .95 * (2 * tr - 1), 1.0)); eye.location = ep + Vector((0, .5, 0)); eye.data.energy = 20 * k; EH.pose(ep, c, .8 * k, .6)
    g = smooth(ramp01(t, .35, 1.3)); u = (sv * t * .55 + sr[:, 2]) % 1; an = sr[:, 0] + t * (1.6 + sv); q = (.35 + 1.15 * u) * (1.25 - .35 * a); z = -1.9 + u * 3.6; SM.pose(np.stack([MID.x + np.cos(an) * q, MID.y + np.sin(an) * q, MID.z + z], 1), sr + t * 1.4, sk * g * np.sin(np.pi * u) * 1.25 + 1e-3)
    fr = max(0., math.sin(math.pi * ramp01(t, .02, .5))); fall = ease_out(ramp01(t, 0, .7), 2)   # the blast pushes them back
    for m, p, y, i in zip(T, ((-.55, -2.2, .4), (-2.0, -1.4, .4), (1.15, -1.75, .4), (2.25, -.2, .4), (-1.75, .1, .4)), (math.pi - .12, math.pi * .86, math.pi * 1.08, math.pi * 1.2, math.pi * .8), range(5)): m.pose((p[0] + (p[0] + .4) * .28 * fall, p[1] - .9 * fall, p[2] + .42 * fr), y, -.42 * fr + .20 * smooth(ramp01(t, .5, 1.)), .1 * fr * (-1) ** i, .03 * math.sin(t * 2.4 + i) + .12 * max(0, math.sin(math.pi * ramp01(t, .5, .75))))
F.bake(pose); F.render()

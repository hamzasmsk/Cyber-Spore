import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sets import *
# A  Night above the clouds: one lantern for ten lands. The squad stands under it. A crack.
F = Film('A', 288); SEA, MH, moon = night(F); fill = area((-10, -13, 6), (0, 0, 2), '6f7ee0', 330, 9)
LS = lantern_spot(); hang = empty(LS + Vector((0, 0, 2.55))); hang.rotation_mode = 'XYZ'; pm = paper(power=1.25); F.prop(pm.node_tree, 'nodes["glow"].inputs[1].default_value'); LN = add('l_lantern', (0, 0, -2.55), (0, 0, .3), .5, pm, hang); LN.visible_shadow = False
core = F.light(lamp((0, 0, -1.5), 'ff8f38', 520, .5, hang)); low = F.light(lamp((0, -.2, -2.9), 'ffa648', 260, .35, hang)); sea = F.light(F.only(lamp((0, 0, 2.5), 'ff7a30', 15000, 4.), SEA)); H = Halo('ff7a30', .24, 7.5, 2.8); H2 = Halo('ffb060', .22, 2.8, 2.2); F.gain(H, H2); toro = [lamp((x, y - .55, 1.9), 'ff9638', 40, .12) for x, y in ((-2.75, -1.2), (-2.75, 3.4), (2.75, 3.4))]
cap, ay, po, si, us = [Toy('h_' + n) for n in ('NinjaBlue', 'NinjaAyaz', 'NinjaPoyraz', 'NinjaSifa', 'Master')]; T5 = sum([x.f for x in (cap, ay, po, si, us)], [])
rimL = F.only(area((-6, 4, 7), (0, -1, 1), '8fa4ff', 420, 3), T5); rimR = F.only(area((6.5, 3.5, 5), (0, -1, 1), 'ffb066', 300, 3), T5)
c = F.cam(camera(34, 2.2)); wob = Wob(3, .02, .35).hit(3.2, .07, 7).hit(3.6, .09, 7).hit(4.0, .12, 7).hit(4.4, .17, 6)
r = np.random.default_rng(5); PN = 60; pp = np.stack([r.uniform(-7, 6, PN), r.uniform(-9, 7, PN), r.uniform(0, 8, PN)], 1); pv = r.uniform(.7, 1.5, PN); ph = r.uniform(0, 6, (PN, 3)); petals = Swarm('s_petal', PN); EN = 26; ep = r.uniform(0, 6, (EN, 4)); embers = Swarm('s_spark', EN)
CR = [(3.2, 1), (3.6, 1.5), (4.0, 2.), (4.4, 3.)]
PF = [add(f'c_cloud{i % 4}', p, (0, 0, q), k) for i, (p, q, k) in enumerate((((-14.5, -27, 5.2), .4, .55), ((-1.2, -24, 1.2), 2.2, .5), ((-13, -14, -1.5), 1.1, .9), ((9, -8, -2.5), .2, .8), ((-12, 6, -1), 3.0, .8)))]; P0 = [o.location.copy() for o in PF]
def puffs(c, t):
    for o, p in zip(PF, P0): o.location = p + Vector((t * .25, 0, 0))
def pose(t):
    shake = sum(ring_(t - a, 7, 5) * .045 * k for a, k in CR); hang.rotation_euler = (math.sin(t * 1.1) * .035 + shake, math.sin(t * .9 + 1) * .05 + shake * .7, 0); fl = 1 + .05 * math.sin(t * 9) + .03 * math.sin(t * 23)
    dip = sum((-.78 if t > a else 0) * math.exp(-9 * max(0, t - a)) for a, k in CR); rise = 1.8 * ease_in(ramp01(t, 4.2, 4.8), 2); k = max(.06, fl + dip) + rise; core.data.energy = 520 * k; low.data.energy = 300 * k; sea.data.energy = 15000 * k; pm.node_tree.nodes['glow'].inputs[1].default_value = 1.25 * k; LN.scale = (.5 * (1 + .05 * rise),) * 3
    loc = Vector(path(t, (0, (-10.5, -34, 10.5)), (1.5, (-5.6, -21, 5.6)), (3.1, (-2.2, -10.6, 2.35)), (4.8, (-.8, -6.7, 1.85)))) + wob(t); look = Vector(path(t, (0, (.2, 2, 3.0)), (1.5, (0, 1, 3.0)), (3.1, (-.1, .4, 3.2)), (4.8, (-.4, .9, 3.45)))); aim(c, loc, look, keys(t, (0, -.03), (4.8, .015)), focus=(-.4, -.6, 2.2)); lp = LS + Vector((0, 0, 1.05)); H.pose(lp, c, .9 * k, 1.2); H2.pose(lp, c, .7 * k, 1.3); MH.pose(MOON, c, 1., 2.); puffs(c, t); F.ray = (lp, .6 * min(k, 1.8))
    br = lambda p, f=2.1: .035 * math.sin(t * f + p); fright = lambda a, d=0: max(0., math.sin(math.pi * ramp01(t, a + d, a + d + .30))); up = lambda a: smooth(ramp01(t, a, a + .25)); back_ = smooth(ramp01(t, 4.0, 4.75))
    cap.pose((-.55, -1.7 - .5 * back_, .4 + .35 * fright(3.2)), math.pi - .25, .16 + .10 * up(3.2), 0, br(0) + .1 * fright(3.2, .22)); ay.pose((-2.0, -.9 - .5 * back_, .4 + .4 * fright(3.2, .05)), math.pi * lerp(.55, .86, up(3.25)), .1, 0, br(1)); po.pose((1.15, -1.15 - .6 * back_, .4 + .45 * fright(3.2, .08)), math.pi * lerp(1.45, 1.08, up(3.3)), .08, 0, br(2)); si.pose((2.25, .2 - .4 * back_, .4 + .35 * fright(3.6)), math.pi * lerp(1.62, 1.2, up(3.6)), 0, .1 * (1 - up(3.6)) * math.sin(t * 1.3), br(3, 1.6) + .06 * (1 - up(3.6))); us.pose((-1.55, 1.1, .4), -.5 + .5 * up(3.6), 0, 0, br(4, 1.4))
    y = (pp[:, 2] - pv * t * .55) % 8; petals.pose(np.stack([pp[:, 0] + np.sin(t * .8 + ph[:, 0]) * .7 + t * .35, pp[:, 1] + np.cos(t * .6 + ph[:, 1]) * .5, y + .3], 1), ph + np.stack([t * pv * 1.7, t * pv * 1.1, t * .9 + pv], 1), np.full(PN, .62))
    u = (t * .16 + ep[:, 0]) % 1; embers.pose(np.stack([lp[0] + np.cos(ep[:, 1] + t * .8) * (.9 + 2 * u), lp[1] + np.sin(ep[:, 1] + t * .8) * (.9 + 2 * u), lp[2] - 1.2 + u * 4.2], 1), ep[:, :3] + t, .22 * (1 - u))
F.bake(pose); F.render()

import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sets import *
# D  Sunrise in the Bamboo Valley. One after the other they land. Off they go.
F = Film('D', 192); AIR = valley(F, sunpos=(-5.5, 64, 13.5)); add('o_torii', (0, 15, .1), s=1.15)
WHO = [('NinjaBlue', (0, 0), .40, 0.), ('NinjaAyaz', (-1.62, 1.9), .80, -.18), ('NinjaPoyraz', (1.62, 1.9), .80, .18), ('NinjaSifa', (-2.75, 4.3), 1.2, -.22), ('Master', (2.75, 4.3), 1.2, .22)]
T = [Toy('h_' + w[0]) for w in WHO]; ALL = sum([x.f for x in T], []); key = F.only(area((3.5, -9, 5.5), (0, 1, 1), 'ffe6c8', 420, 5), ALL); cool = F.only(area((-7, -6, 3), (0, 1, 1), '9fc0ff', 230, 4), ALL); rimr = F.only(area((5, 6.5, 4.5), (0, 0, 1), 'ffb86a', 620, 3), ALL)
DUST = [Burst(30, ('s_tan', 's_sand', 's_tan', 's_leaf'), i + 3, (3.2, 7.5), 1.1, 5., (.5, 1.15), (.7, 2.0), .1) for i in range(5)]
for b in DUST: b.v[:, 2] = np.abs(b.v[:, 2]) * .35
RG = [Halo('ffe8b8', .9, 1., 1.4, 'ring') for _ in WHO]; F.gain(*RG); star = add('w_star', s=.17); SG = Halo('dff0ff', .5, .9, 2.4); F.gain(SG); GL = [Halo('eaf6ff', 2.2, .34, 1.6) for _ in (0, 1)]; F.gain(*GL)
c = F.cam(camera(30, 2.0)); wob = Wob(6, .018, .5); [wob.hit(w[2], k, 8) for w, k in zip(WHO, (.26, .13, 0, .10, 0))]; GO = 2.42
def pose(t):
    loc = Vector(path(t, (0, (.9, -5.6, .55)), (.8, (.6, -6.4, .62)), (1.8, (-.35, -6.2, .74)), (2.5, (-.5, -6.0, .74)), (3.2, (-.12, -6.2, .80)))) + wob(t); aim(c, loc, Vector(path(t, (0, (0, 0, 2.2)), (.45, (0, 0, 1.25)), (1.2, (.05, .3, 1.55)), (2.3, (0, 0, 1.35)), (3.2, (0, 0, 2.1)))), keys(t, (0, .05), (1.4, -.03), (3.2, .03)), focus=T[0].at + Vector((0, 0, .9)) if t < GO + .25 else (0, 2, 1), lens=keys(t, (0, 27), (1.3, 27), (2.0, 33), (2.5, 31), (2.9, 25)))
    for i, (m, (n, (x, y), a, yaw), b, g) in enumerate(zip(T, WHO, DUST, RG)):
        f = clamp((a - t) / .30); z = .12 + 8.5 * f ** 1.25 if t < a else .12; q = -.22 * (f > 0) + (.52 * math.exp(-(t - a) * 8.5) * math.cos((t - a) * 21) if t >= a else 0); d = t - a; idle = .035 * math.sin(t * 5 + i) if d > .5 else 0
        k0 = GO + (.36, 0, .05, .10, .13)[i]; r = t - k0; run = clamp(r / .75); yy = y - 11.5 * run ** 1.45 if r > 0 else y; h = abs(math.sin(r * 14 + i)) * .28 * (r > .05) * (r < .32) if i else 0; leap = max(0, math.sin(math.pi * clamp((r - .12) / .66))) * (2.5 + .1 * i) if i and r > .12 else 0; yy = lerp(0, -5.35, clamp(r / .40) ** 1.7) if i == 0 and r > 0 else yy; crouch = .32 * math.sin(math.pi * clamp((t - k0 + .22) / .26)); xx = x * (1 + .5 * run) - (.12 * clamp(r / .4) if i == 0 and r > 0 else 0)
        head = -.20 * math.exp(-max(0, d) * 3.2) if i else -.42 * (1 - smooth(ramp01(t, 1.35, 1.65))) * (t >= a); m.pose((xx, yy, z + h + leap), yaw * (1 - run), -head - .0 + (.30 * run if r > 0 else 0), 0, q + idle + crouch, int(r * 16) if r > 0 else 0, 1.0, t > a - .32); b.pose(t - a, (x, y, .2)); g.pose((x, y, .22), c, max(0, 1 - d / .45) ** 1.6 if d > 0 else 0, 0, .3 + 3.4 * ease_out(max(0, d) / .45, 2)); g.o.rotation_quaternion = (1, 0, 0, 0); g.o.location = (x, y, .24)
    s = smooth(ramp01(t, 1.55, 1.95)); hp = T[0].at + Vector((.98, -.62, .72 + .25 * s)); star.location = hp; star.rotation_euler = (.25, t * 24, .35); k = .17 * back(ramp01(t, 1.55, 1.9)) + 1e-4; star.scale = (k,) * 3; star.hide_render = t < 1.55; SG.pose(hp, c, s * .8, .3)
    gl = max(0, math.sin(math.pi * ramp01(t, 1.62, 1.98))); e = T[0].root.rotation_quaternion
    for h, sx in zip(GL, (-1, 1)): h.pose(T[0].at + e @ Vector((sx * .3, -.72, .80)), c, gl * .75, .15, .7 + gl)
    F.ray = (AIR(t, c), .42)
F.bake(pose); F.render()

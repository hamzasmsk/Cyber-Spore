import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sets import *
# E  The horde. One throw, followed through the air. Then everything flies, and the camera rises until it looks down as the game does.
F = Film('E', 288); AIR = valley(F, sunpos=(-20, 64, 19), seed=9, far=95, dens=76, keep=5.9, lanterns=False); HZ = None
r = np.random.default_rng(21); RT = [(0, 1.), (1.42, 1.), (1.62, .075), (2.66, .075), (2.80, 1.), (3.10, 1.), (3.30, .45), (3.8, .8), (5., 1.)]; dt = 1 / 240; W = np.concatenate([[0], np.cumsum([keys(i * dt, *RT) * dt for i in range(1300)])]); w_ = lambda t: float(np.interp(t, np.arange(len(W)) * dt, W))   # the world's own time: it nearly stands still while the star flies
WHO = ['NinjaBlue', 'NinjaAyaz', 'NinjaPoyraz', 'NinjaSifa', 'Master']; T = [Toy('h_' + n) for n in WHO]; ALL = sum([x.f for x in T], [])
KIND = ['Mushroom', 'Slime3', 'KappaGreen', 'Kitsu', 'Racoon', 'Snake2', 'Daru', 'Bamboo', 'Mole']; M = []; LINE = 8
for k in range(74):
    if k < LINE: p = (0.05 * (-1) ** k + (.0 if k % 2 else -.1), 16.6 + k * 1.95)
    else: q = k - LINE; row = q // 6; p = ((q % 6 - 2.5) * 1.62 + (.5 if row % 2 else -.3) + r.normal() * .22, 17.0 + row * 2.05 + r.normal() * .3); p = (p[0] + (.95 if p[0] >= 0 else -.95) * (abs(p[0]) < .8), p[1])
    n = KIND[(k * 5 + k // 7) % len(KIND)]; M.append((Toy('m_' + n, 1), p, r.random() * 6, r.uniform(.98, 1.16), r.normal(size=3), r.uniform(4, 9)))
MF = sum([m[0].f for m in M], []); fill = F.only(area((5, -6, 9), (0, 12, 0), 'ffe0b8', 2600, 10), MF); key = F.only(area((4, -14, 7), (0, 0, 1), 'ffe6c8', 700, 6), ALL)
top = F.light(sun((14, 8, 0), 'fff2dc', 0, 20.)); big = add('b_Daruma0', (-1.0, 60, 0), (0, 0, 0), 3.0); big2 = add('b_GiantBamboo0', (7, 66, 0), (0, 0, 0), 2.6)
STEEL = mat('steel', rough=.24, metal=.55, spec=.6, bevel=.06, key='steel'); star = add('w_star', s=.25, material=STEEL); SG = Halo('cfe6ff', .35, 1.5, 2.2); F.gain(SG); sl = F.light(lamp((0, 0, 0), 'cfe4ff', 0, .2)); kick = F.light(F.only(area((0, 0, 0), (0, 1, 0), 'eaf2ff', 0, 1.2), [star])); TR = Swarm('s_frost', 40)
BANG = [add('s_bang', s=.4) for _ in range(5)]; COL = {'Mushroom': ('s_red', 's_white'), 'Slime3': ('s_blue', 's_ice'), 'KappaGreen': ('s_green', 's_gold'), 'Kitsu': ('s_orange', 's_white'), 'Racoon': ('s_tan', 's_dark'), 'Snake2': ('s_green', 's_mint'), 'Daru': ('s_red', 's_gold'), 'Bamboo': ('s_green', 's_mint'), 'Mole': ('s_tan', 's_pink')}
HT = [2.80 + .055 * i for i in range(LINE)]; BU = [Burst(26, COL[M[i][0].f[0].name.split('.')[0][2:]] + ('s_coin', 's_white'), 30 + i, (3, 8.5), 5., 16., (.55, 1.1), (.9, 2.3), .15) for i in range(LINE)]
BOOM = [(3.20, (0, 15.5, .4), ('s_fire', 's_gold_g', 's_orange', 's_coin'), 'ff8a30', 9000), (3.46, (-2.9, 10.5, .4), ('s_frost', 's_ice', 's_white', 's_coin'), '6fd0ff', 5200), (3.66, (2.9, 11.5, .4), ('s_wind', 's_mint', 's_green', 's_coin'), '7dffa0', 5200), (3.98, (-.6, 17.5, .4), ('s_violet_g', 's_gold_g', 's_pink', 's_coin'), 'c070ff', 5200), (4.30, (2.2, 7.8, .4), ('s_fire', 's_gold_g', 's_coin'), 'ffb040', 3800)]
BB = [Burst(64, b[2], 60 + i, (5, 13), 9., 17., (.7, 1.5), (1.0, 3.0), .15) for i, b in enumerate(BOOM)]; BL = [F.light(lamp(Vector(b[1]) + Vector((0, 0, 1.6)), b[3], 0, .6)) for b in BOOM]; BH = [Halo(b[3], 1.1, 5.5, 2.) for b in BOOM]; BR = [Halo('fff0d0', 1., 1., 1.5, 'ring') for b in BOOM]; F.gain(*BH, *BR)
SHOT = [('w_Ice', 1, 3.22, (-2.9, 10.5)), ('w_Chakram', 2, 3.40, (2.9, 11.5)), ('w_Orb', 3, 3.72, (-.6, 17.5)), ('w_BigKunai', 4, 4.06, (2.2, 7.8))]; SO = [[add(s[0], s=1.1) for _ in range(3)] for s in SHOT]
c = F.cam(camera(26, 2.0)); wob = Wob(11, .03, .7); [wob.hit(b[0], .30, 6) for b in BOOM]; wob.hit(2.8, .22, 7); HZ = F.haze()
def star_at(t): w = w_(t) - w_(1.56); y = .2 + 34 * w if t < 2.8 else .2 + 34 * (w_(2.8) - w_(1.56)) + (t - 2.8) * 36; return Vector((.05, y, 2.75 - 1.75 * smooth(clamp((y - .2) / 7.5))))
END = star_at(2.8).y; print('star meets them at', round(END, 2), 'they are at', round(16.6 - 5 * w_(2.8), 2))
def pose(t):
    w = w_(t); HZ(keys(t, (0, 1.), (3.1, 1.), (4.3, .0))); sp = star_at(max(t, 1.56)); fly = 1.56 <= t < 3.25; leap = clamp((t - 1.12) / .95)
    # the squad: out of the lens, down the road, the captain up into the air
    cy = path(t, (0, (0, -8.75, 0)), (.35, (0, -7.0, 0)), (1.12, (0, -2.6, 0)), (1.62, (0, -.7, 0)), (2.7, (0, -.5, 0)), (3.2, (0, .1, 0)), (4.8, (0, .3, 0)))[1]; h = math.sin(math.pi * leap); lz = 2.5 * (smooth(ramp01(t, 1.12, 1.5)) * (1 - smooth(ramp01(t, 2.78, 3.12)))); run = t < 1.12; spin = 2 * math.pi * smooth(ramp01(t, 1.18, 1.54))
    T[0].pose((-.45 * smooth(ramp01(t, 1.2, 1.6)) * (1 - smooth(ramp01(t, 2.9, 3.4))), cy, .12 + lz + (abs(math.sin(t * 15)) * .16 if run else 0)), math.pi - spin, .30 if run else -.15 * h, 0, .05 * math.sin(t * 30) if run else (.35 * math.exp(-(t - 3.12) * 9) if t > 3.12 else -.08), int(t * 15) if run else (int(t * 12) if t > 3.3 else 1))
    for i, (x, y0, d) in enumerate(((-1.75, -2.0, .08), (1.75, -2.2, .14), (-2.6, -4.0, .22), (2.7, -4.2, .28))):
        y = path(t, (0, (0, -9.6 + y0 * .5, 0)), (1.2, (0, -4.0 + y0 * .5, 0)), (1.7, (0, -2.6 + y0 * .4, 0)), (2.7, (0, -2.4 + y0 * .4, 0)), (3.3, (0, -.4 + y0 * .55, 0)), (4.8, (0, .2 + y0 * .55, 0)))[1]; m = t < 1.7 or 2.8 < t < 3.25; a = SHOT[i][2]; th = max(0, math.sin(math.pi * ramp01(t, a - .16, a + .14))); T[i + 1].pose((x * (1 - .0 * t), y, .12 + (abs(math.sin(t * 15 + i)) * .16 if m else 0) + th * .9), math.pi, .28 * m, 0, .05 * math.sin(t * 28 + i) - .1 * th, int(t * 15 + i) if m else 0)
    star.location = sp; star.hide_render = not (t > 1.50 and t < 3.25); k = .27 * back(ramp01(t, 1.5, 1.62)) + 1e-4; star.scale = (k,) * 3; ang = -(w * 34 + t * 5.5); star.rotation_mode = 'QUATERNION'; star.rotation_quaternion = Euler((math.pi / 2 - .95, .30, .25)).to_quaternion() @ Quaternion((0, 1, 0), ang); SG.pose(sp, c, float(fly) * .8, .2); sl.location = sp + Vector((0, .6, .5)); sl.data.energy = 60 * fly; kick.location = sp + Vector((-1.6, -2.2, 1.8)); kick.rotation_euler = (sp - kick.location).to_track_quat('-Z', 'Y').to_euler(); kick.data.energy = 150 * fly
    q = np.arange(40); an = q * 2.4 + t * 3; TR.pose(np.stack([sp.x + np.cos(an) * .18 * (1 + q * .03), np.maximum(sp.y - .35 - q * .07, .1), sp.z + .0 + np.sin(an) * .18 + q * .012], 1), np.stack([an, an * .7, an], 1), .20 * (1 - q / 40) ** 1.1 * fly + 1e-4)
    for i, (m, (x, y), f, k, rv, up) in enumerate(M):
        yy = y - 5. * w; hp = abs(math.sin(w * 7.5 + f)); fear = smooth(ramp01(t, 1.75, 2.1)) * (1 - smooth(ramp01(t, 2.9, 3.1))) * max(0, 1 - (yy - 6) / 16)
        if i < LINE:
            if t >= HT[i]: m.pose((0, 0, -50), show=False); continue
            m.pose((x, yy, .12 + hp * .5 * (1 - fear) + .55 * fear * abs(math.sin(t * 13 + f))), .08 * math.sin(t * 38 + i) * fear, -.22 * fear, 0, .22 * (1 - hp) - .06 - .12 * fear, 0, k); continue
        hit = next(((b, p) for b, p, *_ in BOOM if t >= b and math.hypot(x - p[0], (y - 5 * w_(b)) - p[1]) < (4.3 if b < 3.3 else 3.3)), None)
        if hit: b, p = hit; u = (t - b) * .9; y1 = y - 5 * w_(b); d = Vector((x - p[0], y1 - p[1], 0)); d = d.normalized() * (3.2 + abs(rv[0]) * 2.4); z = .5 + up * 1.35 * u - 8.5 * u * u; m.pose((x + d.x * u, y1 + d.y * u, z), rv[0] * 7 * u, rv[1] * 7 * u, rv[2] * 6 * u, 0, 0, k * clamp((1.25 - u) * 3), u < 1.25 and z > -1.5); continue
        stop = max(1.9, yy) if abs(x) < 9 else yy; m.pose((x, stop, .12 + hp * .5), .15 * math.sin(f), 0, 0, .22 * (1 - hp) - .06, 0, k)
    for i, o in enumerate(BANG): m = M[(0, 1, 9, 11, 13)[i]]; a = 1.80 + i * .06; k = back(ramp01(t, a, a + .16), 2.6) * (1 - ramp01(t, 2.72, 2.8)); o.location = m[0].at + Vector((0, 0, 1.75 * m[3])); o.scale = (.30 * k + 1e-4,) * 3; o.hide_render = k <= .01; o.rotation_euler = (0, .12 * math.sin(t * 9 + i), 0)
    for i, b in enumerate(BU): b.pose(t - HT[i], (M[i][1][0], M[i][1][1] - 5 * w_(HT[i]), .9))
    for (a, p, nm, col, e), b, l, h_, g in zip(BOOM, BB, BL, BH, BR): d = t - a; f = math.exp(-max(0, d) * 6) * (d >= 0); l.data.energy = e * f; b.pose(d, p); h_.pose(Vector(p) + Vector((0, 0, 1.)), c, f * 1.1, 1., .6 + d * 2 if d > 0 else .6); g.pose(p, c, max(0, 1 - d / .5) ** 1.5 if d >= 0 else 0, 0, .3 + 6.5 * ease_out(max(0, d) / .5, 2)); g.o.rotation_quaternion = (1, 0, 0, 0); g.o.location = (p[0], p[1], .3)
    for (n, i, a, p), O in zip(SHOT, SO):
        for j, o in enumerate(O): u = (t - a - j * .03) / .24; o.hide_render = not 0 <= u < 1; s = T[i].at + Vector((0, .4, 1.1)); e = Vector((p[0] + (j - 1) * .8, p[1] + (j - 1) * .3, .7)); q_ = s.lerp(e, clamp(u)); o.location = q_; d = e - s; o.rotation_euler = (0, 0, math.atan2(d.y, d.x) + (t * 30 if n == 'w_Chakram' else 0))
    big.location = (-1.0, 60 - 2.2 * w, 1.3 * abs(math.sin(w * 3.4))); big2.location = (7.5, 68 - 2.2 * w, 1.1 * abs(math.sin(w * 3.0 + 1)))
    top.data.energy = 4.2 * smooth(ramp01(t, 3.1, 4.3))
    # the camera: behind them, then after the star, then up
    A = (Vector((.12 + .9 * smooth(t / 1.1), cy - 1.05 - 4.4 * smooth(ramp01(t, .0, .95)), 1.05 + 1.15 * smooth(ramp01(t, .1, 1.)))), Vector((0, cy + 7, 1.5 + .5 * smooth(ramp01(t, .6, 1.4))))); o1 = Vector(path(t, (1.4, (2.5, -4.6, .7)), (2.1, (2.2, -3.5, .95)), (2.45, (1.0, -3.0, 1.0)), (2.78, (-.75, -2.7, .8)), (3.2, (-1.8, -4.2, 1.9)))); B = (sp + o1, sp + Vector((0, 3.4, -.55))); u1 = smoother(ramp01(t, 1.30, 1.72)); u2 = smoother(ramp01(t, 2.92, 4.45)); TOP = (Vector((0, -11.5, 31.)), Vector((0, 5.3, 0)))
    if t > 2.8: B = (Vector((-.75, END - 2.7, 1.85)).lerp(Vector((-1.6, END - 5.5, 2.6)), smooth(ramp01(t, 2.8, 3.3))), Vector((0, END + 3.4, .5)))
    lo = A[0].lerp(B[0], u1); lk = A[1].lerp(B[1], u1); loc = lo.lerp(TOP[0], u2); look = lk.lerp(TOP[1], u2); aim(c, loc + wob(t), look, keys(t, (0, .04), (1.3, 0), (2.1, -.10), (2.75, .08), (3.3, 0)), focus=(T[0].at + Vector((0, 0, .8)) if t < 1.4 else (sp if t < 2.45 else M[0][0].at + Vector((0, 0, .8)) if t < 2.8 else (0, END + 3, 1))), lens=lerp(keys(t, (0, 26), (1.5, 26), (2.1, 30), (2.8, 24)), 50, u2)); c.data.dof.aperture_fstop = 2.2
    F.ray = (AIR(t, c, cy * .5), .40 * (1 - u2))
F.prop(c.data, 'dof.aperture_fstop'); F.bake(pose); F.render()

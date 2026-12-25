import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from room import *
# N  I put the phone on its charger and went to sleep.  --set 0 they come out, 1 the fight on the table, 2 the night runs by, 3 the morning
K = int(arg('set', 0)); N_ = (192, 192, 168, 240)[K]; F = Film(f'N{K}', N_); FOG.clear(); R_ = Room(F); SEQ = os.path.join(HERE, '..', 'seq'); r = np.random.default_rng(40 + K)
OUTS = (1.30, 2.05, 2.25, 2.45, 2.65); PANEL = 2.36   # when each of them leaves the screen (as in the recording), when the panel of the morning comes
def shown(f):
    if K == 0: return f'ne/{min(f, 270):04d}'
    if K == 3 and f >= PANEL * 60: return f'no/{min(f - int(PANEL * 60) + 11, 320):04d}'
    return f'ne/{200 + (f % 128 if f % 128 < 64 else 127 - f % 128):04d}'
F.before = lambda f: R_.picture(f'{SEQ}/{shown(f)}.jpg')
KN = .62; WHO = ['NinjaBlue', 'NinjaAyaz', 'NinjaPoyraz', 'NinjaSifa', 'Master']; T = [Toy('h_' + n) for n in WHO]; ALL = sum([x.f for x in T], [])
ON = [(.05, -.62), (-.54, -.75), (.71, -.78), (-.30, -.85), (.42, -.88)]; DOOR = [R_.on_screen(*p, .1) for p in ON]; MID = R_.on_screen(0, -.3, .1)
nk = F.light(F.only(area((-4.5, -9, 6.5), (0, -1, .8), 'dfe4ff', 0, 4), ALL)); nr = F.light(F.only(area((5, 4, 6), (0, -1, .8), 'a8c0ff', 0, 3), ALL))
GOLD = mat('coin', rough=.30, metal=.18, spec=.8, bevel=.16, glow=.30, key='coin'); mesh('c_coin', GOLD); COIN_ = 'c_coin'; STEEL = mat('steel', rough=.24, metal=.55, spec=.6, bevel=.06, key='steel')
ND = (5, 9, 0, 5)[K]; GL = [Halo('d8ffe0', .9, 1.7, 2.2) for _ in range(ND)]; F.gain(*GL); PF = [Burst(12, ('s_mint', 's_white', 's_spark'), 80 + i, (1.5, 4), 1.2, 7, (.25, .5), (.4, 1.), .06) for i in range(ND)]; DS = [Burst(9, ('s_white', 's_tan', 's_stone'), 120 + i, (.8, 2.2), .7, 6, (.25, .45), (.35, .8), .05) for i in range(5 if K == 0 else 0)]
def door(k, t, a, at): u = t - a; GL[k].pose(Vector(at), c, max(0, 1 - abs(u) / (.12 if u < 0 else .30)) ** 1.5, .15, .5 + 1.4 * clamp(u / .3)); PF[k].pose(u, at, 1.6)
def leap(t, a, d, S, L, h, k0=.17, k1=KN):   # from the glass on to the table; small at first
    u = clamp((t - a) / d); p = Vector(S).lerp(Vector(L), u); p.z += 4 * h * u * (1 - u); return p, u, lerp(k0, k1, smooth(min(1, u * 1.5)))
def land(d): return .34 * math.exp(-d * 9) * math.cos(d * 22) if d >= 0 else -.15
c = F.cam(camera(38, .22)); wob = Wob(3 + K, .014, .5)
if K == 0:
    SPOT = [(.30, -1.3, 0), (-1.05, -.75, 0), (1.75, -.85, 0), (-1.95, .15, 0), (2.75, -.1, 0)]
    def pose(t):
        on = 1. if t < .50 else max(0., 1 - (t - .50) / .05); R_.light(0., on, 1 + .12 * math.sin(max(0, t - .95) * 40) * smooth(ramp01(t, .95, 1.25)) * (t < 1.4)); R_.clock(23 * 60 + 47); nk.data.energy = 300; nr.data.energy = 300
        for i, m in enumerate(T):
            a, d = OUTS[i], .52; p, u, k = leap(t, a, d, DOOR[i], SPOT[i], 1.0); e = t - a - d; yaw = 0.; z = 0.; pit = 2 * math.pi * smooth(u) * (u < 1); st = 1 if u < 1 else 0
            if i == 0 and e > 0: yaw = keys(e, (.12, 0), (.22, .75), (.32, .75), (.44, -.75), (.54, -.75), (.70, math.pi), (1.1, math.pi), (1.3, math.pi + .5)); z = sum(.34 * math.sin(math.pi * ramp01(t, q, q + .2)) for q in (OUTS[1] - .10, OUTS[1] + .10)); st = int(z > .05)
            elif e > 0: yaw = keys(e, (.1, 0), (.25, .5 * (-1) ** i), (.45, .5 * (-1) ** i)); z = .22 * abs(math.sin(max(0, e - .15) * 9)) * (e > .15)
            m.pose(p + Vector((0, 0, z)), yaw, pit, 0, land(e) if u >= 1 else -.12, st, k, t >= a); door(i, t, a, DOOR[i]); DS[i].pose(e if t > a else -1, SPOT[i])
        loc = Vector(path(t, (0, (.10, -12.7, 4.5)), (1.0, (.20, -11.4, 4.0)), (1.9, (.15, -8.9, 2.3)), (2.6, (-.1, -8.0, 1.75)), (3.2, (-.4, -7.6, 1.6)))); look = Vector(path(t, (0, (-.30, 1.5, 3.25)), (1.0, (.05, 1.5, 3.0)), (1.9, (.45, 1.2, 1.85)), (2.6, (.5, 1.2, 1.75)), (3.2, (.5, 1.2, 1.75)))); aim(c, loc + wob(t), look, 0, focus=Vector(path(t, (0, (.8, 2.2, 3)), (1.3, (.8, 2.2, 3)), (1.9, (.4, -.8, 1)), (3.2, (.4, -.8, 1)))))
elif K == 1:
    SPOT = [(.05, -2.0, 0), (-1.20, -1.25, 0), (1.55, -1.95, 0), (-2.05, -.25, 0), (2.85, -1.0, 0)]; FROG = Vector((1.0, .15, 0)); OUTB, SLAM, UP, THROW, HIT = 1.62, 2.02, 2.28, 2.60, 2.76
    MO = [('Slime3', .10, (.3, .5)), ('Mushroom', .30, (1.9, .3)), ('Snake2', .50, (-.5, .7)), ('Slime3', .70, (1.2, .1)), ('Mushroom', .90, (2.6, .7)), ('Slime3', 1.05, (.4, .2)), ('Snake2', 1.20, (1.8, .6)), ('Mushroom', 1.32, (-.3, .3))]; ML = [Toy('m_' + n, 1) for n, _, _ in MO]
    CB = [Burst(26, ('s_blue', 's_white', 'c_coin', 's_teal', 'c_coin') if n == 'Slime3' else ('s_red', 's_white', 'c_coin', 's_tan', 'c_coin') if n == 'Mushroom' else ('s_green', 's_mint', 'c_coin', 's_leaf', 'c_coin'), 140 + i, (2, 5), 2.6, 10, (.5, 1.1), (.6, 1.5), .06) for i, (n, _, _) in enumerate(MO)]
    ST = [add('w_Shuriken', s=.46, material=STEEL) for _ in MO]; HH = [Halo('ffb860', 1.0, .8, 2.) for _ in MO]; F.gain(*HH)
    FR = [add(f'b_GiantFrog{i}') for i in range(5)]; FK = 1.22; PC = json.load(open('../m/bs_GiantFrog.json')); PCS = [add(f'bs_GiantFrog{i}') for i in range(len(PC))]; PP = np.array(PC) * FK; pv = PP - np.array([0, -1.2, 1.2]); pv /= np.linalg.norm(pv, axis=1, keepdims=True); pv = pv * r.uniform(2.5, 6, (len(PC), 1)) + np.stack([r.normal(0, .8, len(PC)), r.uniform(-3.5, .6, len(PC)), r.uniform(2, 5, len(PC))], 1); pw = r.uniform(-7, 7, (len(PC), 3)); fk = F.light(F.only(area((-5, -7, 6), (1, 0, 1.4), 'e8f0ff', 420, 4), FR + PCS + sum([m.f for m in ML], [])))
    CO = Burst(150, ('c_coin', 'c_coin', 's_green', 'c_coin', 'c_coin', 's_mint'), 77, (1.5, 6.5), 6.5, 8.5, (1.6, 2.6), (1.5, 2.3), .10, 1.); FL = Halo('ff9a3c', 3., 7, 1.7); BH = Halo('ffb850', .22, 2.2, 2.2); F.gain(FL, BH); hl = F.light(lamp((1, -1.6, 1.8), 'ffd890', 0, .4)); big = add('w_star', s=.1, material=STEEL); big.rotation_mode = 'QUATERNION'; wob.hit(SLAM, .20, 7).hit(HIT, .22, 6); DU = Burst(26, ('s_white', 's_tan', 's_stone'), 160, (2, 5), 1.2, 8, (.35, .7), (.5, 1.2), .05)
    def pose(t):
        R_.light(0., 0., 1 + .25 * math.sin(t * 60) * smooth(ramp01(t, OUTB - .22, OUTB)) * (t < OUTB + .1)); R_.clock(24 * 60 + 12); nk.data.energy = 210; nr.data.energy = 300; j = .05 * math.sin(t * 70) * smooth(ramp01(t, OUTB - .22, OUTB)) * (t < OUTB + .12); R_.ph.rotation_euler = (math.radians(-13) + j, j * .8, math.radians(-5))
        w = 0 if t < HIT else (t - HIT) * .75
        for k, (n, a, (x, y)) in enumerate(MO):
            S = R_.on_screen((x - 1) * .35, -.2 + .3 * math.sin(k * 2), .1); p, u, q = leap(t, a, .46, S, (x, y, 0), .75, .12, .60); hit = a + .46 + .06; m = ML[k]; m.pose(p, .3 * math.sin(k * 3), 0, .5 * math.sin(u * 6 + k) * (u < 1), land(t - a - .46) if u >= 1 else -.12, 0, q, a <= t < hit); door(k, t, a, S); b = Vector((x, y, .5)); CB[k].pose(t - hit, b, 1.6, c.location); HH[k].pose(b, c, max(0, 1 - (t - hit) / .2) ** 1.5 if t >= hit else 0, 1.6, .5 + 1.0 * clamp((t - hit) / .2)); i = (0, 2, 1, 0, 4, 2, 0, 1)[k]; s_ = Vector(SPOT[i]) + Vector((.1, .3, .65)); g = ramp01(t, hit - .15, hit); o = ST[k]; o.hide_render = not hit - .15 <= t < hit; o.location = s_.lerp(b, g); o.rotation_euler = (math.atan2((b - s_).z, (b - s_).y), 0, t * 40)
        # the frog: too large for the screen, but it comes out
        S = R_.on_screen(0, -.3, .1); door(8, t, OUTB, S); p, u, q = leap(t, OUTB, SLAM - OUTB, S, FROG, 1.0, .14, FK); vis = OUTB <= t < HIT; sq = land(t - SLAM) if u >= 1 else -.12; fr = int(t * 9) % 5; roar = smooth(ramp01(t, SLAM + .1, SLAM + .2)) * (1 - ramp01(t, HIT - .1, HIT))
        for i, o in enumerate(FR): o.hide_render = i != fr or not vis; o.location = p + Vector((.02 * math.sin(t * 50) * roar, 0, 0)); o.rotation_euler = (0, 0, -.35 * smooth(u)); o.scale = (q * (1 + sq * .5), q * (1 + sq * .5), q * (1 - sq))
        e = (1 - math.exp(-1.1 * w)) / 1.1
        for i, o in enumerate(PCS): v = Vector(PP[i]) + FROG + Vector(pv[i]) * e + Vector((0, 0, -4.5 * w * w)); v.z = max(v.z, .08); k = FK * clamp((.9 - w) * 2.4); o.hide_render = t < HIT or k < .02; o.location = v; o.rotation_euler = pw[i] * e; o.scale = (k,) * 3
        CO.pose(w if t >= HIT else -1, FROG + Vector((0, -.4, 1.3)), .7, c.location); DU.pose(t - SLAM, FROG + Vector((0, -.6, .1)))
        for i, m in enumerate(T):
            x, y, _ = SPOT[i]; z = .10 * abs(math.sin(t * 8 + i)) * (t < OUTB); pit = 0; st = 0; sqz = 0; yaw = math.pi + math.atan2(-(FROG.x - x), FROG.y - y) * .6; rl = 0
            for k, (n, a, _) in enumerate(MO):
                if (0, 2, 1, 0, 4, 2, 0, 1)[k] == i: g = ramp01(t, a + .27, a + .56); z += .30 * math.sin(math.pi * g); pit += .28 * math.sin(math.pi * g); st = int(0 < g < 1) or st
            if t > SLAM: v = t - SLAM; z += max(0, 2.6 * v - 7.5 * v * v); y -= .45 * smooth(v / .3); rl = .3 * math.sin(v * 9) * math.exp(-v * 5) * (-1) ** i
            if i == 0 and t > UP:
                g = smooth(ramp01(t, UP, UP + .28)); z = 2.1 * g if t < HIT + .08 else max(0, 2.1 - 9 * (t - HIT - .08) ** 2); y = -2.45 - .2 * g; x = lerp(x, -1.0, g); pit = -.2 * g + .8 * smooth(ramp01(t, THROW - .05, THROW + .1)); st = 1; rl = 0
            if t > HIT + .22 and i: j = abs(math.sin((t - HIT) * 9 + i)); z = max(z, .45 * j); st = int(j > .3)
            m.pose((x, y, z), yaw, pit, rl, sqz, st, KN)
        g = smooth(ramp01(t, UP + .04, UP + .30)); q = ramp01(t, THROW, HIT); up = T[0].at + Vector((.1, .05, 1.2)); bp = up.lerp(FROG + Vector((0, -.8, 1.3)), q ** 1.2); big.location = bp; big.hide_render = t < UP + .04 or t >= HIT; big.scale = (.05 + .16 * back(g, 1.4),) * 3; big.rotation_quaternion = Euler((.25, .06, .2)).to_quaternion() @ Quaternion((0, 1, 0), t * 9); BH.pose(bp, c, g * (UP < t < HIT), 1.2, .8); f = math.exp(-max(0, t - HIT) * 15) * (t >= HIT); FL.pose(FROG + Vector((0, -.4, 1.5)), c, .30 * f, 4.2, .25 + .45 * ease_out(max(0, t - HIT) / .4)); hl.data.energy = 360 * f + 70 * math.exp(-max(0, t - HIT) * 1.6) * (t >= HIT) + 40 * sum(math.exp(-(t - a - .52) * 14) for _, a, _ in MO if t >= a + .52)
        loc = Vector(path(t, (0, (-2.7, -7.7, 1.55)), (1.6, (-2.1, -7.2, 1.25)), (2.3, (-1.7, -7.6, 1.15)), (3.2, (-1.2, -8.2, 1.5)))); look = Vector(path(t, (0, (.72, .8, 1.85)), (1.6, (.80, .8, 1.85)), (2.4, (.70, .4, 2.15)), (3.2, (.75, .4, 1.95)))); aim(c, loc + wob(t), look, .02 * math.sin(t * 2), focus=(.8, -.4, 1), lens=33)
else:
    rh = np.random.default_rng(77); NC = 620; hx = np.linspace(-4.6, 6.2, 109); hy = np.linspace(-4.0, 2.4, 65); HM = np.zeros((65, 109)); P = np.zeros((NC, 3)); RT = np.zeros((NC, 3)); CK = rh.uniform(.34, .40, NC); yy, xx = np.meshgrid(hy, hx, indexing='ij')
    for i in range(NC):   # a heap: every coin lies on those that were there before it
        while True:
            q = rh.normal(size=2) * np.array([1.75, 1.0]) * (.55 + .6 * i / NC) + np.array([.9, -.55]); 
            if -3.9 < q[0] < 5.6 and -3.4 < q[1] < 1.85 and not (abs(q[0] - 1.15) < 1.55 and q[1] > 1.45): break
        d = (xx - q[0]) ** 2 + (yy - q[1]) ** 2; m = d < .24 ** 2; z = HM[m].mean() if m.any() else 0; P[i] = (*q, z + .06); fl = z < .05; RT[i] = (math.pi / 2 + rh.normal(0, .10 if fl else .42), rh.uniform(0, 6), rh.uniform(0, 6)); HM += .115 * np.exp(-d / (2 * .24 ** 2)) * (1 if z < 1.6 else .3)
    CN = [add('c_coin', s=float(k), material=GOLD) for k in CK]; order = np.arange(NC); TOP = P[:, 2].max(); top = P[np.argmax(P[:, 2] - .05 * np.abs(P[:, 0] - .9))]; print('heap', round(float(TOP), 2), top.round(2)); ck_ = F.light(F.only(area((-6, -8, 8), (.9, -.5, .6), 'fff0d0', 0, 5), CN + ALL))
    def height(x, y): return float(HM[np.argmin(abs(hy - y)), np.argmin(abs(hx - x))])
if K == 2:
    G = 6 / 60; NS = int(2.8 / G) + 2; WP = np.stack([r.uniform(-2.9, 4.6, (NS, 5)), r.uniform(-3.4, .9, (NS, 5))], 2); WY = r.uniform(0, 6.28, (NS, 5)); EM = [Toy('m_' + n, 1) for n in ('Slime3', 'Mushroom', 'Snake2', 'Slime3', 'Mushroom', 'Snake2')]; EP = np.stack([r.uniform(-3.2, 5.0, (NS, 6)), r.uniform(-2.9, 1.0, (NS, 6))], 2); BS = [Burst(10, ('s_white', 'c_coin', 's_spark', 'c_coin', 's_blue', 's_red'), 200 + i, (1.5, 4), 1.8, 9, (.25, .45), (.5, 1.3), .06) for i in range(NS)]; SS_ = [add('w_Shuriken', s=.44, material=STEEL) for _ in range(5)]
    AT = np.sort(.10 + 2.45 * r.uniform(0, 1, NC) ** .85); nm = F.light(lamp((0, 0, 0), 'ffe0a0', 0, .3))
    def pose(t):
        u = ramp01(t, .0, 2.72); day = .94 * smooth(ramp01(t, .75, 2.72)); R_.light(day); R_.clock(lerp(24 * 60 + 14, 30 * 60 + 59, u * .35 + smooth(u) * .65)); nk.data.energy = lerp(230, 120, day); nr.data.energy = lerp(300, 60, day); ck_.data.energy = lerp(420, 60, day); R_.moon.location = (R_.win.x + lerp(2.4, -3.2, ramp01(t, 0, 1.4)), 10.62, R_.win.z + 3.4 + 1.5 * math.sin(math.pi * ramp01(t, -.2, 1.6))); n = int(t / G); g = t / G - n
        for i, o in enumerate(CN): v = (t - AT[i]) / .13; o.hide_render = v <= 0; o.location = P[i] + np.array([0, 0, 1.3 * (1 - min(1, v)) ** 1.5]) if v > 0 else P[i]; o.rotation_euler = RT[i] + (0 if v >= 1 else (1 - max(v, 0)) * 3)
        grown = np.searchsorted(AT, t) / NC
        for i, m in enumerate(T): x, y = WP[n % NS, i]; m.pose((x, y, height(x, y) * grown ** .7 + .7 * math.sin(math.pi * g)), WY[n % NS, i], .3 * math.sin(math.pi * g), 0, 0, 1, KN)
        for i, m in enumerate(EM): x, y = EP[n % NS, i]; m.pose((x, y, height(x, y) * grown ** .7 + .3 * abs(math.sin(math.pi * g))), .4 * math.sin(i + n), 0, 0, .1 * math.cos(math.pi * 2 * g), 0, .58, (n + i) % 3 > 0 and t < 2.45)
        for i, o in enumerate(SS_): a = Vector((*WP[n % NS, i], .8)); b = Vector((*EP[n % NS, i], .5)); o.location = a.lerp(b, g); o.location.z += height(*WP[n % NS, i]) * grown; o.rotation_euler = (0, 0, t * 40); o.hide_render = t > 2.5
        for i, b in enumerate(BS): b.pose(t - i * G, (*EP[max(i - 1, 0), i % 6], .5 + height(*EP[max(i - 1, 0), i % 6]) * grown), 1.4)
        loc = Vector(keys(t, (0, (.10, -13.2, 5.0)), (2.75, (-1.0, -11.6, 3.5)))); look = Vector(keys(t, (0, (-.25, .8, 2.9)), (2.75, (-.52, .8, 2.6)))); aim(c, loc + wob(t) * (1 - smooth(ramp01(t, 2.2, 2.7))), look, 0, focus=(.8, 0, 1), lens=33.5)
if K == 3:
    BELL = .60; GO = [1.42, 1.02, 1.12, 1.22, 1.32]; X0 = [tuple(top), (-2.35, -1.3, 0), (2.9, -1.9, 0), (-1.2, -2.7, 0), (1.9, -3.2, 0)]; X0 = [Vector((x, y, height(x, y) + (.10 if height(x, y) > .1 else 0))) for x, y, _ in X0]; BG = [add('s_bang', s=.24, material=mat('num', rough=.5, fogged=False, glow=1.6, key='num')) for _ in T]; CP = add('c_coin', s=.44, material=GOLD); D3 = np.linalg.norm(P - np.array([1.15, 2.2, 0]), axis=1); LV = 1.36 + .80 * (np.argsort(np.argsort(-P[:, 2] * 1.2 + D3 * .25)) / NC) + r.uniform(0, .05, NC); SW = r.uniform(-1, 1, (NC, 3)); gate = Halo('ffe6a8', .9, 3.4, 2.0); F.gain(gate); g0 = R_.on_screen(0, 0, .05); fwd = (R_.on_screen(0, 0, 1.) - R_.on_screen(0, 0, 0.)).normalized()
    def pose(t):
        R_.light(lerp(.94, 1., ramp01(t, 0, .6)), 0, 1.0); ring = t < BELL or int((t - BELL) / .12) % 2 == 0 or t > 2.2; R_.clock(6 * 60 + 59 if t < BELL else 7 * 60, ring); nk.data.energy = 120; nr.data.energy = 60; ck_.data.energy = 60
        for i, m in enumerate(T):
            S = X0[i]; a = GO[i]; z = 0; yaw = (.3, -.6, .6, .2, -.2)[i]; sqz = .04 * math.sin(t * 10 + i); st = 0; pit = 0
            if t < BELL: z = .28 * abs(math.sin(t * 8.5 + i * .9)) if i else 0
            else: v = t - BELL; z = .55 * math.sin(math.pi * ramp01(v, 0, .24)); yaw = lerp(yaw, 0, smooth(v / .08)); st = int(0 < v < .24)
            BG[i].hide_render = not BELL + .02 < t < a - .10; b = back(clamp((t - BELL - .02) / .14), 2.6); BG[i].location = S + Vector((0, 0, 1.02 + z)); BG[i].scale = (.26 * b,) * 3
            G0 = Vector((1.15 + (i - 2) * .22, 1.0, height(1.15, 1.0) * .9)); p = S + Vector((0, 0, z)); k = KN; show = True; run = .22
            if t > a - run: u = ramp01(t, a - run, a); p = S.lerp(G0, u); p.z = lerp(S.z, G0.z, u) + .45 * abs(math.sin(math.pi * 2 * u)); yaw = math.pi + math.atan2(-(G0.x - S.x), G0.y - S.y); st = int(t * 22) % 4; pit = .25
            if t > a: u = ramp01(t, a, a + .24); q = R_.on_screen((i - 2) * .2, -.5, .1); p = G0.lerp(q, u) + Vector((0, 0, 1.3 * u * (1 - u))); k = lerp(KN, .17, u ** 1.5); show = u < 1; pit = .9 * u; st = 1; door(i, t, a + .24, q)
            m.pose(p, yaw, pit, 0, sqz, st, k, show)
        w = ramp01(t, .02, .48); CP.hide_render = t > BELL + .3; CP.location = X0[0] + Vector((.42, -.1, .75 + 1.5 * w * (1 - w) * 2 - (4 * (t - BELL) ** 2 * 3 if t > BELL else 0))); CP.rotation_euler = (t * 13, 0, .4)
        for i, o in enumerate(CN):   # and the gold goes in after them
            v = (t - LV[i]) / .42
            if v <= 0: o.location = P[i]; o.rotation_euler = RT[i]; o.hide_render = False; o.scale = (CK[i],) * 3; continue
            o.hide_render = v >= 1; v = min(v, 1); e = v * v * (1.6 - .6 * v); q = R_.on_screen(SW[i, 0] * .9, SW[i, 1] * 1.5, .08); a_ = Vector(P[i]); m_ = a_.lerp(q, .45) + Vector((SW[i, 0] * 1.0, -1.1 - .5 * SW[i, 1], 1.4 + .6 * SW[i, 2])); o.location = (1 - e) ** 2 * a_ + 2 * e * (1 - e) * m_ + e * e * q; o.rotation_euler = RT[i] + SW[i] * 9 * e; o.scale = (CK[i] * (1 - .75 * e),) * 3
        gate.pose(g0, c, smooth(ramp01(t, 1.35, 1.6)) * (1 - smooth(ramp01(t, 2.3, 2.6))), .15, 1.)
        u = smoother(ramp01(t, 2.05, 3.78)); L0 = Vector(path(t, (0, (-1.0, -11.6, 3.5)), (1.2, (-.8, -11.3, 3.5)), (2.8, (.4, -9.8, 3.7)))); K0 = Vector(path(t, (0, (-.52, .8, 2.6)), (1.4, (-.45, .8, 2.6)), (2.8, (.6, .8, 2.6)))); LN = 38.; dist = 4.80 / 2 * LN / 18 * .998; L1 = g0 + fwd * dist; loc = L0.lerp(L1, u); look = K0.lerp(g0, smooth(ramp01(t, 1.6, 2.9))); aim(c, loc + wob(t) * (1 - u) * smooth(ramp01(t, 0, .4)), look, 0, focus=Vector((.8, 0, 1)).lerp(g0, smooth(ramp01(t, 1.6, 2.4))), lens=lerp(33.5, LN, smooth(ramp01(t, 1.4, 3.0))))
        if u > .35: e = smooth((u - .35) / .65); X = R_.ph.rotation_euler.to_matrix(); tgt = Matrix((X @ Vector((1, 0, 0)), X @ Vector((0, 0, 1)), X @ Vector((0, -1, 0)))).transposed().to_quaternion(); c.rotation_quaternion = c.rotation_quaternion.slerp(tgt, e)
R_.picture(f'{SEQ}/{shown(0)}.jpg'); F.bake(pose); F.render()

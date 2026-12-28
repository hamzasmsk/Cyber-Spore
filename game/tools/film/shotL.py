import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sets import *
from song3 import BARS, STEP
# L  One throw through ten lands. The star stands still in the middle of the picture, the land around it changes with every bar.  --set 0..9, 10 = the catch, which runs into the first picture again
K = int(arg('set', 0)); LAND = K % 10; V = 15.; REL = .36; CATCH = -.33; YH = -4.6; TH = .6   # set 0 begins .6 s before its bar: the throw
LANDS = ['forest', 'blossom', 'grass', 'coast', 'sand', 'town', 'snow', 'swamp', 'ash', 'sky']; land = LANDS[LAND]; N = {0: 108, 9: 180, 10: 36}.get(K, 72); F = Film(f'L{K}', N); r = np.random.default_rng(LAND * 7 + 3)
POOL = [['Slime3', 'Mushroom', 'Snake2', 'Slime3', 'Mushroom'], ['Daru', 'Cicek', 'Kitsu', 'Kasa', 'Koi'], ['KappaGreen', 'Racoon', 'SpiderRed', 'Bamboo', 'BlueBat'], ['Yengec', 'Balon', 'Yildiz', 'Denizana', 'Kaplumba'], ['Skull', 'Lizard', 'Mole', 'Reptile2', 'YellowsBat'], ['Kedi', 'Kagit', 'Fare', 'Cayd', 'Karga'], ['Slime', 'AxolotBlue', 'Octopus2', 'Eye', 'SkullBlue'], ['Zehirk', 'Camur', 'Isirgan', 'Salya', 'Sinek'], ['Flam', 'Cyclope', 'Beast2', 'Spirit2', 'LanternRed'], ['Bulutcuk', 'Aslan', 'Can', 'Gelin', 'Turna']][LAND]
FLY = {'BlueBat', 'YellowsBat', 'Eye', 'Sinek', 'Karga', 'Turna', 'Balon', 'Bulutcuk'}
def road(L=36):
    for i in range(3 if L == 36 else 2):
        for s in (0, -1, 1): add('r_' + land, (25.6 * s, 22 + 36 * i if L == 36 else 34 + 64 * i, -.02 * abs(s)))
def rows(names, x0, x1, gap, k=(.8, 1.1), y0=-12, y1=88, face=None, z=.1, jit=1.):
    n = int((y1 - y0) / gap)
    for i in range(n):
        for s in (-1, 1): x = s * r.uniform(x0, x1); add(names[int(r.integers(len(names)))], (x, y0 + (i + (.5 if s > 0 else 0)) * gap + r.uniform(-.3, .3) * gap * jit, z), (0, 0, r.uniform(0, 6) if face is None else -s * face), r.uniform(*k))
AIR = None; DISC = GLOW = None
def day(S, color, power, disc, glow, soft=1.4, dp=9., ds=7.5, gp=.75, gs=46):
    global DISC, GLOW, SV
    SV = Vector(S); u = sun((0, 0, 0), color, power, soft); u.rotation_euler = (-SV).to_track_quat('-Z', 'Y').to_euler(); DISC = Halo(disc, dp, ds, .55); GLOW = Halo(glow, gp, gs, 2.2); F.gain(DISC, GLOW); return u
PART = None
def drift(kind, n, size, v, spin=2., box=(7, 15, 7)):   # what hangs in the air of a land; it travels along with the star
    global PART; o = Swarm(kind, n); p = r.uniform(0, 1, (n, 3)); h = r.uniform(0, 6, (n, 3)); w = r.uniform(.6, 1.4, n)
    def f(t, y): z = (p[:, 2] * box[2] + v[2] * w * t) % box[2]; q = (p[:, 1] * box[1] + v[1] * w * t - V * t * .0 - y) % box[1] - 3; x = (p[:, 0] * 2 - 1) * box[0] + v[0] * t * w + np.sin(t * 1.4 + h[:, 0]) * .5; o.pose(np.stack([x, y + q, z + .15], 1), h + t * spin * w[:, None], np.full(n, size))
    PART = f
MOVE = []   # (object, function of time -> place)
if land == 'forest':
    AIR = valley(F, sunpos=(-9, 64, 15), seed=4, far=88, dens=84, keep=5.4, lanterns=True); add('o_torii', (0, 21, .1), s=1.15)
elif land == 'blossom':
    fog('ffb4cc', 10, 84, .94, 1.0, mist=(-1, 3, .45, 'ffd6e2')); sky([(-1, 'e890b0'), (-.02, 'ffe0d8'), (.08, 'ffc4d0'), (.22, 'f48cb4'), (.5, 'b478c8'), (1, '6a6ad0')], 1., .8); road(); rows(['t_cherry0', 't_cherry1', 't_cherry2'], 5.6, 7.4, 6.2, (.8, 1.05)); rows(['o_bushp', 'o_rock1', 'o_bushp', 'o_toro'], 4.0, 4.8, 5., (.6, .8), jit=.6)
    for y in (9.6, 25.5, 42): add('o_torii', (0, y, .1), s=1.05)
    day((8, 64, 15), 'ffd0b0', 6.5, 'fff0dc', 'ff9ab0'); drift('s_petal', 90, .75, (-1.6, 0, -1.6)); b = add('b_Daruma0', (-7.5, 66, 0), s=3.); MOVE.append((b, lambda t: (-7.5, 66, 1.6 * abs(math.sin(t * 5)))))
elif land == 'grass':
    fog('1f6f78', 9, 66, .95, .95, mist=(-1, 2.8, .7, '48b0a8')); sky([(-1, '0c2c34'), (-.02, '2f8a8c'), (.10, '1f6a78'), (.3, '16405c'), (1, '0a1434')], 1., .55); road(); rows(['t_oak0', 't_oak1'], 6.4, 9.0, 6.4, (.8, 1.05)); rows(['o_shroom', 'o_bush0', 'o_shroom', 'o_rock0'], 3.8, 4.9, 4.4, (.55, .95), jit=.7)
    day((-10, 64, 25), 'a8f0f0', 3.4, 'e8ffff', '5ad0d8', 6, 5., 6., .6, 40); drift('s_wind', 46, .32, (.4, 0, .5)); [F.light(lamp((s * 4.0, y, 1.6), '50f0e0', 90, .3)) for s, y in ((-1, 3), (1, 8), (-1, 14), (1, 20))]; add('b_GiantRacoon0', (6.5, 48, 0), s=3.4)
elif land == 'coast':
    fog('b8f0f4', 16, 110, .85, 1.1, mist=(-1, 1.6, .25, 'e8ffff')); sky([(-1, '58c8d8'), (-.02, 'e0fbf4'), (.08, 'a4ecf0'), (.28, '58c4ec'), (.6, '3088dc'), (1, '2458b8')], 1., .95); road(); rows(['t_palm0', 't_palm1'], 4.6, 7., 6.0, (.75, 1.0)); rows(['o_rock0', 'o_rock2', 'o_rock1'], 5.2, 9., 7., (.7, 1.4))
    day((-14, 60, 34), 'fff4d8', 7.5, 'ffffff', 'fff0c0', 1.2, 9., 7., .5, 40); sun((50, 0, 25), 'bfeaff', 1.6, 8.); drift('s_ice', 40, .5, (0, 0, 1.6)); q = add('b_Kraken0', (7.6, 34, -.8), (0, 0, -.25), 1.35); MOVE.append((q, lambda t: (7.6, 34, -.8 + .3 * math.sin(t * 5)))); add('o_torii', (0, 14.8, -.1), s=1.1)
elif land == 'sand':
    fog('ff9a5a', 14, 96, .92, 1.0, mist=(-1, 2.4, .45, 'ffb878')); sky([(-1, 'c85a34'), (-.02, 'ffd08c'), (.08, 'ffa45c'), (.22, 'f0684c'), (.5, '9c3c68'), (1, '4a2468')], 1., .8); road(); rows(['o_mesa0', 'o_mesa1'], 8.8, 12.5, 9., (.9, 1.5), z=-.4); rows(['o_rock0', 'o_rock2', 't_dead0'], 4.4, 6.2, 5.6, (.5, .9))
    add('o_arch', (0, 11.4, -.4), s=1.02); add('o_arch', (0, 35, -.4), (0, 0, .05), 1.3); day((9, 64, 13), 'ffb070', 8., 'fff0c0', 'ff7a3a', 1.2, 10., 9.); drift('s_sand', 50, .34, (3.5, 0, .3)); add('b_DemonCyclop0', (-7.5, 52, 0), s=3.6)
elif land == 'town':
    fog('43306c', 12, 72, .93, .95, mist=(-1, 2.6, .55, '8a5a78')); sky([(-1, '1a1438'), (-.02, '7a4070'), (.08, '4c3078'), (.3, '231c58'), (1, '0a0a28')], 1., .5); road(64)
    for i, y in enumerate(np.arange(-8, 84, 9.2)): [add(f'o_house{(i + (s > 0)) % 3}', (s * 7.7, y + (s > 0) * 3.2, .1), (0, 0, -s * math.pi / 2), .78) for s in (-1, 1)]
    rows(['o_toro'], 3.9, 4.0, 9.2, (.6, .62), jit=0); PL = paper(power=1.15, key='lant')
    for j, y in enumerate((4., 10.6, 17.4, 24.6, 33, 43)):
        for u in np.linspace(-1, 1, 25): add('s_dark', (u * 4.4, y, 5.6 - 1.0 * (1 - u * u)), s=.9)
        for u in (-.62, -.2, .24, .66): z = 5.6 - 1.0 * (1 - u * u); o = add('l_lantern', (u * 4.4, y, z - .95), (0, 0, u), .17, PL); o.visible_shadow = False
        if j < 5: [lamp((x, y, 3.2), 'ff9340', 190, .3) for x in (-1.6, 1.8)]
    add('o_pagoda', (0, 62, 0), s=2.); day((16, 80, 36), 'a0a8ff', 1.8, 'eef0ff', '8088ff', 10., 5., 7., .3, 36); drift('s_fire', 34, .24, (.4, 0, 1.0))
elif land == 'snow':
    fog('bfe0fa', 11, 84, .93, 1.0, mist=(-1, 2.8, .55, 'eaf6ff')); sky([(-1, '90b8e0'), (-.02, 'fbeef4'), (.07, 'cfe4fa'), (.2, '90bcf0'), (.5, '5078cc'), (1, '28347c')], 1., .85); road(); rows(['t_pine0', 't_pine1'], 5.2, 8.4, 4.6, (.8, 1.1)); rows(['o_cryst0', 'o_cryst1', 'o_rock1', 'o_cryst0'], 3.9, 4.8, 5.2, (.4, .7))
    day((-12, 64, 14), 'ffe4d0', 5.5, 'ffffff', 'ffd8e0', 1.4, 9., 7., .55, 44); drift('s_white', 120, .42, (-2.2, 0, -2.4)); [Shaft((x, 90, 2), (x + 6, 92, 58), 9, col, .10, 1.4) for x, col in ((-24, '70ffd0'), (6, '80c8ff'))]; add('b_GiantSpirit0', (6.8, 50, 0), s=3.2)
elif land == 'swamp':
    fog('54803c', 8, 58, .95, .9, mist=(-1, 3.2, .8, '9cd85c')); sky([(-1, '16241c'), (-.02, '9cc860'), (.08, '5c8c58'), (.26, '3c4468'), (.6, '2c1f54'), (1, '140e2c')], 1., .55); road(); rows(['t_mang0', 't_mang1', 't_mang0'], 6.0, 8.4, 6.2, (.8, 1.05)); rows(['o_shroomv', 'o_rock0', 'o_shroomv'], 3.7, 4.7, 4.2, (.55, .95), jit=.7); add('o_hut', (-6.4, 20, 0), (0, 0, .5), 1.1)
    day((6, 64, 20), 'e0ffa0', 3.4, 'f8ffd8', 'a0e060', 6., 5., 7., .55, 40); [F.light(lamp((s * 3.9, y, 1.5), 'c060ff', 110, .3)) for s, y in ((1, 2), (-1, 7), (1, 13), (-1, 19))]; drift('s_mint', 46, .28, (.3, 0, .9)); b = add('b_Orochi0', (-6.6, 38, 0), (0, 0, .2), 1.5)
elif land == 'ash':
    fog('5c1c24', 10, 70, .94, .95, mist=(-1, 2.4, .75, 'ff6a2c')); sky([(-1, '2a0c14'), (-.02, 'ff8a3c'), (.07, 'c23c34'), (.22, '661c38'), (.5, '2c1030'), (1, '0e0816')], 1., .6); road(); rows(['o_basalt0', 'o_basalt1'], 6.2, 9.4, 5.6, (.7, 1.15)); rows(['o_rockd', 't_dead0', 'o_rockd'], 4.0, 5.2, 4.8, (.5, .9))
    day((-8, 64, 9), 'ff8a4c', 5.5, 'ffe0a0', 'ff5a24', 2., 10., 9., .85, 46); [F.light(lamp((s * 5.0, y, .9), 'ff5a1c', 420, .5)) for s, y in ((1, 3), (-1, 9), (1, 15), (-1, 22))]; drift('s_fire', 80, .28, (1.2, 0, 2.4)); add('b_GiantFlam0', (5.6, 46, 0), s=3.6)
else:
    fog('ffc8a8', 18, 150, .88, 1.05, mist=(-14, -7, .85, 'ffe6d4')); sky([(-1, 'ffb888'), (-.04, 'ffe8b8'), (.04, 'ffd08c'), (.13, 'ff9c7c'), (.28, 'd070a8'), (.5, '7a60cc'), (1, '3450b4')], 1., .85); road(64); SEA = cloud_sea(z=-13, nx=2, y0=-1, y1=4); rows(['t_cherry0', 't_cherry2'], 6.2, 8.2, 8.4, (.7, .95), y1=22); rows(['t_cherry0', 't_cherry2'], 10.5, 12, 9, (.8, 1.), y0=22, y1=60); rows(['o_toro', 'o_bushp', 'o_bushp'], 4.0, 4.6, 6., (.55, .75), y1=70, jit=.4)
    day((-5, 90, 15), 'ffce96', 7., 'fff4d0', 'ffa860', 1.4, 10., 10., .7, 60); drift('s_petal', 60, .7, (-1.4, 0, -1.3)); sun((52, 0, 18), 'ffd8d0', 1.5, 8.)
    [add(f'c_cloud{i % 4}', (float(r.choice([-1, 1])) * r.uniform(15, 40), 20 + i * 9, r.uniform(-6, 12)), (0, 0, r.uniform(-.3, .3)), r.uniform(1., 2.2)) for i in range(12)]
# ---- the star and who stands in its way
STEEL = mat('steel', rough=.24, metal=.55, spec=.6, bevel=.06, key='steel'); star = add('w_star', s=.2, material=STEEL); star.rotation_mode = 'QUATERNION'; SG = Halo({'town': 'ffe0b0', 'ash': 'ffd0a0', 'swamp': 'f0ffc0'}.get(land, 'dcecff'), .30, 1.7, 2.2); F.gain(SG); sl = F.light(lamp((0, 0, 0), 'e4eeff', 20, .3)); kick = F.light(F.only(area((0, 0, 0), (0, 1, 0), 'f4f8ff', 95, 1.8), [star])); kick2 = F.light(F.only(area((0, 0, 0), (0, 1, 0), 'fff0d8', 60, 1.8), [star])); TR = Swarm('s_frost', 26)
PAL = {n: np.load(os.path.join(M, 's_' + n + '.npz'))['C'][0] for n in ('white', 'gold', 'red', 'green', 'blue', 'pink', 'violet', 'dark', 'stone', 'orange', 'tan', 'teal', 'mint', 'sand') if os.path.exists(os.path.join(M, 's_' + n + '.npz'))}
def colours(n):   # the two cubes that look most like it
    C = np.load(os.path.join(M, f'm_{n}.npz'))['C']; q = np.array(list(PAL.values())); k = np.argmin(((np.sqrt(C)[:, None] - np.sqrt(q)[None]) ** 2).sum(-1), 1); c = np.bincount(k, minlength=len(q)); c[list(PAL).index('dark')] = c[list(PAL).index('dark')] * .2; o = np.argsort(-c)[:2]; return tuple('s_' + list(PAL)[i] for i in o)
E = []; g0 = TH if K in (0, 10) else 0.   # in set 0 the bar begins later
if True:
    for j, (st, notes) in enumerate(BARS[LAND].items()):
        two = len(notes.split()) > 1
        for x in ((-.82, .82) if two else (0,)): n = POOL[(j + (x > 0)) % len(POOL)]; E.append(dict(n=n, t=st * STEP + g0, x=x, toy=Toy('m_' + n, 1), k=1.32, h=(.75 if n in FLY else 0), b=Burst(34, colours(n) + ('s_coinl', 's_white') + colours(n), 50 + len(E) + LAND * 9, (3, 8), 3.4, 15., (.45, .95), (.8, 2.0), .12)))
FAR_ = []
for j in range(16 if LAND != 9 else 0):   # and who would come next
    n = POOL[(j * 3 + 1) % len(POOL)]; FAR_.append((Toy('m_' + n, 1), (0 if j % 3 == 0 else float(r.choice([-1, 1])) * r.uniform(1.2, 2.6)), (V * 1.2 if LAND else V * 1.2) + 3.5 + j * 2.1 + r.uniform(-.4, .4), 1.32, .75 if n in FLY else 0, r.uniform(0, 6)))
ENF = sum([e['toy'].f for e in E] + [f[0].f for f in FAR_], []); fill = F.only(area((3, -8, 9), (0, 8, 0), {'forest': 'ffe0b8', 'town': 'ffc890', 'ash': 'ffb890', 'swamp': 'e8ffc0', 'grass': 'c8fff0'}.get(land, 'fff0e0'), {'forest': 2600, 'grass': 2400, 'town': 2200, 'swamp': 2600, 'ash': 2200, 'sand': 1900, 'sky': 1500, 'blossom': 1800}.get(land, 1300), 8), ENF)
if K in (0, 10): cap = Toy('h_NinjaBlue'); ck = F.only(area((3.4, YH - 5, 4.2), (0, YH, .9), 'ffe6c8', 760, 3), cap.f)
if K == 9:   # the name stands over the road like a gate
    LET = []
    for word, pos, tot, z, a0 in (('SHURIKEN', (15, 50, 85, 120, 150, 180, 212, 247), 265, 6.35, 1.00), ('SQUAD', (15, 52, 90, 125, 160), 175, 3.95, 1.32)):
        for i, x in enumerate(pos): KT = .36; o = add(f'x_{word}{i}', s=KT, material=mat('gold', rough=.5, metal=0, spec=.12, glow=1., fogged=False, key='gold')); LET.append((o, Vector(((x - tot / 2) * .1 * KT, 0, z)), a0 + i * .035, KT, r.uniform(-1, 1)))
    TL = F.light(F.only(area((0, 0, 0), (0, 1, 0), 'fff0d8', 0, 7), [l[0] for l in LET])); DR = Dragon(62, scale=1.0); way, LEN = spline3([(60, 150, 2), (34, 120, 14), (4, 104, 24), (-22, 96, 18), (-24, 84, 8), (-8, 76, 12), (12, 72, 22), (30, 62, 26), (46, 44, 22)])
c = F.cam(camera(24, 1.7)); wob = Wob(20 + LAND, .022, .9); [wob.hit(e['t'], .13, 11) for e in E]
CAM = [((14, 8), 19, 5.4), ((-24, -13), 18, 5.4), ((24, 14), 15, 5.4), ((-34, -22), 23, 5.6), ((8, 20), 13, 5.4), ((-10, -22), 19, 5.4), ((31, 20), 22, 5.5), ((-16, -28), 16, 5.4), ((24, 11), 20, 5.4), ((-20, 0), 16, 5.4), ((14, 8), 19, 5.4)][K]
SPIN = 12.; T0 = {0: -TH, 10: -TH}.get(K, 1.2 * LAND)   # the star keeps turning over every cut
def star_y(g):   # g: time in the bar (in the forest: 0 = the first strike)
    if K == 9: return V * g if g < 1.02 else V * 1.02 + 7.2 * (1 - math.exp(-(g - 1.02) * 2.08)) + 0 * g   # it brakes before the name
    return V * g
def hand(g):   # he turns twice with the star in his hand; the same movement ends the film and begins it
    u = ramp01(g, CATCH - TH, REL - TH); w = smooth(u) * .55 + u * .45; a = math.pi + 2 * math.pi * w; return a, u
def pose(t):
    g = t - TH if K in (0, 10) else t   # 0 = the bar begins
    if K == 10: g = t - TH - TH   # the catch lies before the throw: g runs from -1.2 to -.6
    w0 = t - TH if K == 10 else t   # the land's own time goes through the joint
    y = star_y(g); sp = Vector((.10 * math.sin(g * 5), y, 1.22 + .06 * math.sin(g * 7))); held = False
    if K in (0, 10):
        q = g + TH; a, u = hand(g); held = CATCH <= q <= REL; jump = math.sin(math.pi * ramp01(q, CATCH, REL + .22)) * .75; lean = .20 * math.sin(math.pi * u); after = smooth(ramp01(q, REL, REL + .18))
        cap.pose((0, YH, .1 + jump), a if q > CATCH else math.pi, (-.10 if q < CATCH else 0) + .35 * after * (1 - smooth(ramp01(q, REL + .3, REL + .6))), 0, -.06 * (q < CATCH) + .10 * after, 0 if q < CATCH else 1, 1.12)
        if q < CATCH: y = YH + .35 + V * (q - CATCH); sp = Vector((1.05 * smooth(ramp01(q, CATCH - .24, CATCH)), y, 1.22))
        elif held: d = Vector((math.cos(a - math.pi / 2 + math.pi / 2), math.sin(a), 0)); R0 = Vector((math.sin(a) * .35 - math.cos(a) * 1.12, -math.cos(a) * .35 - math.sin(a) * 1.12, 0)); sp = Vector((R0.x, YH + R0.y, 1.12 + jump)); k = smooth(ramp01(q, REL - .10, REL)); sp = sp.lerp(Vector((0, V * (REL - TH), 1.25)), k); k2 = smooth(ramp01(q, CATCH, CATCH + .10)); sp = Vector((1.05, YH + .35, 1.22)).lerp(sp, k2)
    ang = -SPIN * (g + T0 + 2.) * 1.0; star.location = sp; star.rotation_quaternion = Euler((.40, .10, .38)).to_quaternion() @ Quaternion((0, 1, 0), ang); hitk = max([math.exp(-(w0 - e['t']) * 14) for e in E if w0 >= e['t']] or [0]); star.scale = (.2 * (1 + .16 * hitk),) * 3
    q = np.arange(26); an = q * 2.4 + t * 3; fl = 0. if held else 1.; TR.pose(np.stack([sp.x + np.cos(an) * .15 * (1 + q * .03), sp.y - .45 - q * .10, sp.z + np.sin(an) * .15], 1), np.stack([an, an * .7, an], 1), (.10 if K == 10 else .17) * (1 - q / 26) ** 1.1 * fl + 1e-4)
    # the camera hangs on the star
    s0 = t / (2.4 if K == 9 else N / 60); az = math.radians(lerp(*CAM[0], 0. if K == 10 else s0 if K else ramp01(t, .6, 1.8))); el = math.radians(CAM[1]); D = CAM[2]; off = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * D; at = sp.copy(); tilt = math.radians(4.5)
    if K in (0, 10):
        q = g + TH; ka = smooth(ramp01(q, CATCH - .34, CATCH)) * (1 - smooth(ramp01(q, REL + .02, REL + .36))); by = YH + .85 + V * (q - CATCH) if q < CATCH else V * (q - TH) if q > REL else YH + .3; at = Vector((0, by, 1.22)).lerp(Vector((0, YH + .3, 1.16)), ka); off = off * (1 - .10 * ka)
    if K == 9: k = smooth(ramp01(t, .95, 1.75)); at = at + Vector((0, 0, 1.55 * k)); off = off * (1 + .62 * k); off.z -= 1.1 * k; tilt = lerp(tilt, math.radians(5.5), k)
    aim(c, at + off + wob(w0), at, math.radians(3) * math.sin(w0 * 2.6 + LAND * 2), focus=sp); c.rotation_quaternion = c.rotation_quaternion @ Quaternion((1, 0, 0), tilt)
    SG.pose(sp, c, .55 + 1.7 * hitk, -.3); sl.location = sp + Vector((0, .3, .8)); sl.data.energy = 14 + 300 * hitk; cd = (c.location - sp).normalized(); side = cd.cross(Vector((0, 0, 1))).normalized()
    for l, w in ((kick, 1), (kick2, -1)): l.location = sp + cd * 2.4 + side * 1.9 * w + Vector((0, 0, 1.5)); l.rotation_euler = (sp - l.location).to_track_quat('-Z', 'Y').to_euler()
    for i, e in enumerate(E):
        yh = star_y(e['t'] - g0) + .95; u = w0 - e['t']; hp = abs(math.sin(w0 * 9 + i * 1.7)); z = .12 + (e['h'] + .15 * math.sin(w0 * 8 + i) if e['h'] else hp * .42)
        fear = smooth(ramp01(u, -.45, -.12)); e['toy'].pose((e['x'] + .05 * math.sin(w0 * 40 + i) * fear, yh - 2.4 * min(u, 0), z), .10 * math.sin(w0 * 38 + i) * fear, -.25 * fear, 0, (.2 * (1 - hp) - .06 if not e['h'] else 0) - .10 * fear, 0, e['k'], u < 0)
        f = (1 - math.exp(-2.6 * max(u, 0))) / 2.6 * 13.; e['b'].pose(u, (e['x'], yh + f, 1.15), 2.2, c.location)
    for (m, x, y1, k, h, f) in FAR_: hp = abs(math.sin(w0 * 8 + f)); m.pose((x, y1 - 2.4 * w0, .12 + (h + .15 * math.sin(w0 * 7 + f) if h else hp * .42)), .1 * math.sin(f), 0, 0, .2 * (1 - hp) - .06 if not h else 0, 0, k)
    for o, f in MOVE: o.location = f(w0)
    if PART: PART(w0, y if not held else YH)
    if AIR: F.ray = (AIR(w0, c, YH if K in (0, 10) and (held or ka > .5) else y), .42)
    else: p = c.location + SV.normalized() * 165; DISC.pose(p, c, 1.); GLOW.pose(p, c, 1., 1.); F.ray = (p, .34)
    if K == 9:
        yl = star_y(2.4) + 7.6
        for o, p, a, KT, q in LET: u = ramp01(t, a, a + .30); d = t - a - .30; sq = .24 * math.exp(-d * 9) * math.cos(d * 26) if d > 0 else 0; o.hide_render = t < a - .02; o.location = p + Vector((0, yl, 16 * (1 - u) ** 1.4 * (u < 1))); o.rotation_euler = (0, q * .7 * (1 - u), 0); o.scale = (KT * (1 + sq * .6), KT, KT * (1 - sq))
        TL.location = (-3.5, yl - 10, 8.5); TL.rotation_euler = (Vector((0, yl, 5)) - TL.location).to_track_quat('-Z', 'Y').to_euler(); TL.data.energy = 1500 * smooth(ramp01(t, .9, 1.2)); DR.pose(way, 74 + 26 * t, t, mouth=.25, lift=.12)
F.bake(pose); F.render()

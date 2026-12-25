import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sets import *
# P  The same ninja before the same Daruma, three times: alone with one star, with two friends, with the whole squad
F = Film('P', 576); fog('ffb0c8', 15, 96, .92, 1.0, mist=(-1, 2.6, .40, 'ffdce6')); sky([(-1, 'e890b0'), (-.02, 'ffe6da'), (.07, 'ffc8cc'), (.20, 'f590b4'), (.45, 'b87cd0'), (1, '6470dc')], 1., .85); r = np.random.default_rng(12)
for i in range(3):
    for s in (0, -1, 1): add('r_blossom', (25.6 * s, 14 + 36 * i, -.02 * abs(s)))
for i in range(18): s = -1 if i % 2 else 1; add(f't_cherry{i % 3}', (s * r.uniform(7.2, 9.5), -6 + (i // 2) * 6.6 + r.uniform(-1, 1), .1), (0, 0, r.uniform(0, 6)), r.uniform(.85, 1.15))
for i in range(16): s = -1 if i % 2 else 1; add(('o_bushp', 'o_rock1', 'o_toro', 'o_bushp')[i % 4], (s * r.uniform(4.9, 5.8), -5 + (i // 2) * 4.6, .1), (0, 0, r.uniform(0, 6)), r.uniform(.6, .85))
[add(f'c_cloud{i % 4}', (x, y, z), (0, 0, a), k) for i, (x, y, z, a, k) in enumerate(((-26, 92, 34, .1, 3.2), (20, 104, 46, -.2, 3.6), (-8, 120, 60, .1, 3.0), (34, 110, 26, 0, 3.0), (-40, 110, 20, .2, 3.4)))]; add('o_torii', (0, 20, .1), s=2.1); add('o_pagoda', (-13, 46, 0), s=1.7)
SV = Vector((15, 64, 24)); u = sun((0, 0, 0), 'ffd4b0', 6.5, 1.4); u.rotation_euler = (-SV).to_track_quat('-Z', 'Y').to_euler(); DISC = Halo('fff0dc', 9., 8., .55); GLOW = Halo('ff9ab0', .7, 48, 2.2); F.gain(DISC, GLOW)
# Daruma, with a body that can light up when he is hit
DM = mat('daruma', rough=.5, spec=.4, key='daruma'); N, L = DM.node_tree.nodes, DM.node_tree.links; pb = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); old = pb.inputs['Emission Strength'].links[0].from_socket; v_ = N.new('ShaderNodeValue'); v_.name = 'flash'; v_.outputs[0].default_value = 0.; ad_ = N.new('ShaderNodeMath'); L.new(old, ad_.inputs[0]); L.new(v_.outputs[0], ad_.inputs[1]); L.new(ad_.outputs[0], pb.inputs['Emission Strength']); F.prop(DM.node_tree, 'nodes["flash"].outputs[0].default_value')
FR = [add(f'b_Daruma{i}', material=DM) for i in range(6)] + [add(f'b_Darumat{i}', material=DM) for i in range(2)]; S0 = 1.95; DY = 7.0
PC = json.load(open('../m/bs_Daruma.json')); PCS = [add(f'bs_Daruma{i}', material=DM) for i in range(len(PC))]; PP = np.array(PC) * np.array([S0, S0 * 1.4, S0]); pv = PP - np.array([0, -1.5, 3.2]); pv /= np.linalg.norm(pv, axis=1, keepdims=True); pv = pv * r.uniform(5, 12, (len(PC), 1)) + np.stack([r.normal(0, 1.5, len(PC)), r.uniform(-7, 1, len(PC)), r.uniform(3, 9, len(PC))], 1); pw = r.uniform(-7, 7, (len(PC), 3))
key = F.light(F.only(area((-6, -9, 9), (0, DY, 4.2), 'ffe4d4', 3400, 6), FR + PCS)); F.only(area((8, 12, 9), (0, DY, 4), 'ff7ab0', 3600, 5), FR + PCS); F.only(area((-8, 13, 8), (0, DY, 4), 'ffb0d0', 2400, 5), FR + PCS)
WHO = ['NinjaBlue', 'NinjaAyaz', 'NinjaPoyraz', 'NinjaSifa', 'Master']; T = [Toy('h_' + n) for n in WHO]; ALL = sum([x.f for x in T], []); F.only(area((4.5, -13, 6), (0, -2, 1), 'fff0e0', 900, 5), ALL); F.only(area((-5, 3, 5), (0, -2, 1), 'ffc0d8', 700, 3), ALL)
STEEL = mat('steel', rough=.24, metal=.55, spec=.6, bevel=.06, key='steel'); star = add('w_star', s=.13, material=STEEL); star.rotation_mode = 'QUATERNION'; big = add('w_star', s=.2, material=STEEL); big.rotation_mode = 'QUATERNION'; BH = Halo('ffe8b0', .22, 6.5, 2.); FL = Halo('fff0d0', 5., 20, 1.5); F.gain(BH, FL); bl = F.light(lamp((0, 0, 0), 'ffe0a0', 0, .5)); hl = F.light(lamp((0, DY - 4, 4.2), 'ffd890', 0, .5))
HIT1, SLAM1, LAND2, V2, GROWL, SLAM2, LAND3, V3, LEAP, THROW, HIT = .40, 2.0, 2.8, (3.2, 3.6, 4.0), 4.2, 4.8, 5.6, (6.0, 6.2, 6.4, 6.6), 6.8, 7.72, 8.0
HEAD = Vector((0, DY - 2.8, 6.0)); FACE = Vector((0, DY - 2.9, 4.1))
def spot(i): q = np.random.default_rng(100 + i); return FACE + Vector((q.uniform(-2.9, 2.9), 0, q.uniform(-1.6, 2.6)))
# what they throw: (name, scale, who, leaves, arrives, where to)
SH = []
for k, a in enumerate(V2): SH += [(n, s, i, a - .24 + .05 * i, a + .05 * i, spot(k * 3 + i)) for i, (n, s) in enumerate((('w_Shuriken', .62), ('w_Kunai', .8), ('w_BigKunai', .8)))]
W3 = (('w_BigKunai', .95), ('w_Ice', 1.1), ('w_Chakram', 1.1), ('w_Orb', 1.0), ('w_Fireball', 1.1))
for k, a in enumerate(V3): SH += [(n, s, i, a - .22 + .035 * i, a + .035 * i, spot(20 + k * 5 + i)) for i, (n, s) in enumerate(W3)]
SO = [add(s[0], s=s[1]) for s in SH]
CH = [Burst(9 if s[4] < 5 else 15, ('s_red', 's_white', 's_gold') if s[4] < 5 else {0: ('s_red', 's_white', 's_gold_g'), 1: ('s_frost', 's_ice', 's_white'), 2: ('s_wind', 's_mint', 's_white'), 3: ('s_violet_g', 's_pink', 's_white'), 4: ('s_fire', 's_gold_g', 's_orange')}[s[2]], 200 + i, (2.5, 7), 3, 13, (.35, .8), (.8, 2.), .12) for i, s in enumerate(SH)]; EH = [Halo({0: 'ffe0a0', 1: '80d8ff', 2: '90ffb8', 3: 'd890ff', 4: 'ffa040'}[s[2]] if s[4] > 5 else 'ffe8c0', 1.3, 2.6 if s[4] > 5 else 1.5, 2.) for s in SH]; F.gain(*EH)
TINK = Burst(8, ('s_spark', 's_white'), 9, (2, 5), 2, 12, (.2, .45), (.4, .9), .12); DU = [Burst(40, ('s_petal', 's_pink', 's_white', 's_stone'), 60 + i, (5, 11), 2.4, 9, (.5, 1.1), (.9, 2.2), .12, 1.2) for i in range(2)]; LD = [Burst(16, ('s_petal', 's_pink', 's_white'), 70 + i, (2, 5), 1.6, 9, (.35, .7), (.7, 1.6), .12) for i in range(8)]
CO = Burst(210, ('c_coin', 'c_coin', 'c_coin', 's_red', 'c_coin', 'c_coin', 's_white'), 33, (3, 14), 13, 9.5, (2.2, 3.4), (2.6, 4.2), .2, 1.); PT = Swarm('s_petal', 80); pp = np.stack([r.uniform(-8, 8, 80), r.uniform(-9, 14, 80), r.uniform(0, 11, 80)], 1); ph = r.uniform(0, 6, (80, 3))
# numbers of the fight as cubes
NW = json.load(open('../m/n.json')); NM = lambda ch: {'.': 'dot', '+': 'plus', '!': 'ex', '?': 'q'}.get(ch, ch if ch.isupper() or ch.isdigit() else ch + ch)
class Num:
    def __init__(s, text, t0, at, k=.5, fall=False, life=.95): s.o = [add('n_' + NM(c), material=mat('num', rough=.5, fogged=False, glow=2.2, key='num')) for c in text]; w = [NW[c] * .1 + .1 for c in text]; x = -sum(w) / 2; s.x = []; [s.x.append(x + sum(w[:i])) for i in range(len(w))]; s.t0, s.at, s.k, s.fall, s.life = t0, Vector(at), k, fall, life
    def pose(s, t, cam):
        u = t - s.t0; on = 0 <= u < s.life; q = cam.rotation_quaternion; k = s.k * back(clamp(u / .16), 2.4) * (1 - ease_in(ramp01(u, s.life - .16, s.life), 2))
        if s.fall: z = 1.6 * u - 6.4 * u * u; g = -(s.at.z - .1); z = z if z > g else g + abs(math.sin((u - .95) * 9)) * .8 * math.exp(-(u - .95) * 3.6); p = s.at + Vector((.9 * u, -1.2 * u, z)); rl = 2.2 * u * (u < 1.0) + (2.2 if u >= 1.0 else 0)
        else: p = s.at + Vector((0, -.6 * u, .9 * ease_out(u / s.life, 2))); rl = 0
        for o, x in zip(s.o, s.x): o.hide_render = not on or k < .01; o.rotation_mode = 'QUATERNION'; f = q @ Quaternion((1, 0, 0), -math.pi / 2) @ Quaternion((0, 1, 0), -rl * .3 if s.fall else 0); o.rotation_quaternion = f; o.location = p + f @ Vector((x * k, 0, 0)); o.scale = (max(k, 1e-3),) * 3
NUM = [Num('6', HIT1 + .02, HEAD + Vector((.4, -.5, .5)), .70, True, 1.9), Num('24M', V2[0] + .04, FACE + Vector((-2.0, -1.2, 1.6)), .52, False, .42), Num('31M', V2[1] + .04, FACE + Vector((1.7, -1.2, 2.2)), .56, False, .42), Num('93M!', V2[2] + .04, FACE + Vector((-.5, -1.2, 3.0)), .66, False, .62), Num('9.6ao', V3[0] + .02, FACE + Vector((-1.6, -1.2, 1.2)), .58, False, .26), Num('16ao', V3[1] + .02, FACE + Vector((1.6, -1.2, 2.0)), .66, False, .26), Num('16ao', V3[2] + .02, FACE + Vector((-1.2, -1.2, 2.9)), .74, False, .26), Num('48ao!', V3[3] + .02, FACE + Vector((.2, -1.6, 3.6)), .92, False, .52)]
SW = [add('s_blue', s=k) for k in (2.2, 3.0, 2.4, 1.4)]   # a drop of sweat
c = F.cam(camera(25, 2.4)); wob = Wob(5, .022, .6).hit(SLAM1, .55, 6).hit(SLAM2, .65, 6).hit(HIT, .75, 4.5); [wob.hit(a, .10, 9) for a in V2]; [wob.hit(a, .20, 8) for a in V3]; [wob.hit(a, .10, 9) for a in (LAND2, LAND3)]
P1 = [(-.95, -2.0)]; P2 = [(0, -2.2), (-1.75, -1.7), (1.75, -1.7)]; P3 = [(0, -2.9), (-1.6, -2.0), (1.6, -2.0), (-2.9, -.9), (2.9, -.9)]
def drop(t, land, lag): a = land + lag; u = (t - (a - .30)) / .30; return (13 * (1 - u) ** 1.5 if u < 1 else 0), (t - a)
def pose(t):
    # Daruma
    hop = lambda a: 2.9 * math.sin(math.pi * ramp01(t, a - .52, a)) if a - .52 < t < a else 0
    h = hop(SLAM1) + hop(SLAM2); sq = 0
    for a in (SLAM1, SLAM2): sq += .22 * math.exp(-(t - a) * 7) * math.cos((t - a) * 24) if t >= a else -.10 * math.sin(math.pi * ramp01(t, a - .72, a - .52)) * -1 if a - .72 < t < a - .52 else 0
    hits = [(HIT1, .02)] + [(a + .05 * i, .07) for a in V2 for i in range(3)] + [(a + .035 * i, .10) for a in V3 for i in range(5)]; jolt = sum(k * math.exp(-(t - a) * 12) for a, k in hits if t >= a); fl = sum((.0 if a == HIT1 else .55 if a < 5 else .8) * math.exp(-(t - a) * 16) for a, k in hits if t >= a); push = 1.5 * sum(smooth(ramp01(t, a, a + .12)) for a in V3) / 4 * 1.2
    lean = keys(t, (0, 0), (.85, 0), (1.25, .20), (1.45, .20), (1.62, 0), (2.0, 0)) - jolt * 1.6; fear = smooth(ramp01(t, LEAP + .1, LEAP + .4)); mad = smooth(ramp01(t, GROWL - .1, GROWL + .1)) * (1 - ramp01(t, SLAM2 - .55, SLAM2 - .45)); smug = smooth(ramp01(t, SLAM1 + .25, SLAM1 + .4)) * (1 - smooth(ramp01(t, LAND2 - .1, LAND2)))
    fr = 7 if fear > .5 else 7 if mad > .5 else 6 if 4.1 < t < 4.2 or 6.8 < t < 6.9 else int(t * 10) % 6; vis = t < HIT; sh = .05 * math.sin(t * 46) * (mad + fear); v_.outputs[0].default_value = .02 + fl + .10 * mad
    for i, o in enumerate(FR): o.hide_render = i != fr or not vis; o.location = (sh, DY + push, .1 + h); o.scale = (S0 * (1 + sq * .5), S0 * 1.4, S0 * (1 - sq)); o.rotation_euler = (lean, .10 * math.sin(t * 14) * smug, .06 * math.sin(t * 2.2))
    w = 0 if t < HIT else (t - HIT) * .62 if t < HIT + .9 else .558 + (t - HIT - .9) * 1.0   # the burst in slow motion at first
    e = (1 - math.exp(-1.1 * w)) / 1.1
    for i, o in enumerate(PCS): p = Vector(PP[i]) + Vector((0, DY + push, .1)) + Vector(pv[i]) * e + Vector((0, 0, -6.5 * w * w)); p.z = max(p.z, .2); k = S0 * clamp((1.25 - w) * 2.2); o.hide_render = vis or k < .02; o.location = p; o.rotation_euler = pw[i] * e; o.scale = (k,) * 3
    CO.pose(w if t >= HIT else -1, (0, DY + push - 1, 3.4), .8, c.location)
    # the ninjas
    J = 1. if t < 0 else 0
    for i, m in enumerate(T):
        if t < LAND2 - .3: x, y = P1[0]; n = 1
        elif t < LAND3 - .3: x, y = P2[i] if i < 3 else (0, -40); n = 3
        else: x, y = P3[i]; n = 5
        z = 0; sqz = .03 * math.sin(t * 9 + i); pit = 0; yaw = math.pi + (.25 if x < -.3 else -.25 if x > .3 else 0) * .6; show = i < n; step = 0; rl = 0
        for a in (SLAM1, SLAM2):
            if t >= a and t < a + .6: v = t - a; z = 21 * v - 4 * v * v; rl = 7 * v * (1 if i % 2 else -1); sqz = -.25; step = 1
        if t >= SLAM1 + .6 and t < LAND2 - .3: show = False
        if t >= SLAM2 + .6 and t < LAND3 - .3: show = False
        for a, lagk in ((LAND2, .06), (LAND3, .05)):
            if a - .3 <= t < a + 1.2 and not (a == LAND2 and t >= SLAM2): z0, d = drop(t, a, i * lagk); z = z0 if z0 > 0 else 0; sqz = .34 * math.exp(-d * 9) * math.cos(d * 20) if d >= 0 else -.2; step = 1 if d < 0 else 0
        if t < 2.0:   # round one: he throws, waits, and looks up
            th = math.sin(math.pi * ramp01(t, -.12, .30)); z = .5 * th * (t < .3); pit = .30 * th * (t < .3) - .34 * smooth(ramp01(t, 1.0, 1.35)) ; sqz += .05 * smooth(ramp01(t, 1.35, 1.6)) + .10 * math.exp(-max(0, t - .3) * 9) * (t > .3)
        for s_ in SH:
            if s_[2] == i and s_[3] - .10 < t < s_[3] + .16: q = ramp01(t, s_[3] - .10, s_[3] + .16); z += .42 * math.sin(math.pi * q); pit += .26 * math.sin(math.pi * q); step = 1
        if i == 0 and t >= LEAP:   # the leap with the great star
            if t < HIT + .2: u1 = smooth(ramp01(t, LEAP, LEAP + .42)); z = 5.7 * u1 + .35 * smooth(ramp01(t, LEAP + .4, THROW)); y -= .5 * u1; pit = -.20 * u1 + .75 * smooth(ramp01(t, THROW - .06, THROW + .12)); step = 1; sqz = -.08
            else: v = t - HIT - .2; z = max(0, 6.05 - 8.5 * v * v); y -= .5; sqz = .3 * math.exp(-max(0, v - .82) * 9) * (v > .82); pit = .2 * (v < .82)
        if t > HIT + .5 and (i or t > HIT + 1.1): j = abs(math.sin((t - HIT) * 7.5 + i * .8)); z = max(z, .75 * j); rl = .10 * math.sin(t * 7 + i); step = int(j > .3); yaw = lerp(yaw, .12 * (-1) ** i, smooth(ramp01(t, HIT + .75 + i * .05, HIT + 1.05 + i * .05)))
        m.pose((x, y, .1 + z), yaw, pit, rl, sqz, step, 1.12, show and z < 14)
    hand = T[0].at + Vector((.55, .2, 1.1))
    # the one star of round one: it rings on his forehead, falls, and sticks in the road
    u = ramp01(t, .10, HIT1); p = Vector((-.95, -1.6, 1.5)).lerp(HEAD, u); v = max(0, t - HIT1); back_ = HEAD + Vector((-1.5 * v, -5.6 * v, 2.6 * v - 11 * v * v)); land_ = (back_.z < .55 or v > .85) and v > 0
    if v > 0: p = back_ if not land_ else Vector((-1.0, HEAD.y - 3.9, .55))
    star.hide_render = t < .10 or t > SLAM1 + .5; star.location = p + (Vector((0, 0, 9 * (t - SLAM1))) if t > SLAM1 else Vector()); star.rotation_quaternion = Euler((.40, .10, .38)).to_quaternion() @ Quaternion((0, 1, 0), t * 24 if not land_ else 1.0); TINK.pose(v if t >= HIT1 else -1, HEAD + Vector((0, -.4, 0)))
    for (n, sc, i, a, b, e_), o, ch, eh in zip(SH, SO, CH, EH):
        s_ = Vector((T[i].at.x + .2, T[i].at.y + .6, 1.4)); q = ramp01(t, a, b); e2 = e_ + Vector((0, push * (t < b), 0)); o.hide_render = not a <= t < b; o.location = s_.lerp(e2, q) + Vector((0, 0, .8 * math.sin(math.pi * q))); d = e2 - s_; o.rotation_mode = 'XYZ'; o.rotation_euler = (math.atan2(d.z, d.y) * 1., 0, math.atan2(d.y, d.x) + (t * 26 if n in ('w_Chakram', 'w_Shuriken') else 0)); ch.pose(t - b, e2 + Vector((0, -.3, 0))); eh.pose(e2, c, max(0, 1 - (t - b) / .22) ** 1.5 if t >= b else 0, .8, .5 + 2.2 * clamp((t - b) / .22))
    for a, d in zip((SLAM1, SLAM2), DU): d.pose(t - a, (0, DY - 2.4, .2))
    k = 0
    for a, n, P_, lg in ((LAND2, 3, P2, .06), (LAND3, 5, P3, .05)):
        for i in range(n): LD[k].pose(t - a - i * lg, (P_[i][0], P_[i][1], .15)); k += 1
    # the great star
    g = smooth(ramp01(t, LEAP + .10, LEAP + .62)); q = ramp01(t, THROW, HIT); up = T[0].at + Vector((0, .1, 3.2)); bp = up.lerp(FACE + Vector((0, push, .4)), q ** 1.3); big.location = bp; big.hide_render = t < LEAP + .08 or t >= HIT; big.scale = (.10 + .46 * back(g, 1.4),) * 3; big.rotation_quaternion = Euler((.30, .06, .16)).to_quaternion() @ Quaternion((0, 1, 0), t * 5.5); BH.pose(bp, c, g * .8 * (t < HIT), .6); bl.location = bp + Vector((0, -1.4, .4)); bl.data.energy = 160 * g * (t < HIT)
    f = math.exp(-max(0, t - HIT) * 11) * (t >= HIT); FL.pose(FACE + Vector((0, push, 0)), c, .55 * f, 3., .3 + 1.2 * ease_out(max(0, t - HIT) / .4)); hl.data.energy = 5200 * f + 420 * math.exp(-max(0, t - HIT) * 1.6) * (t >= HIT) + 300 * fl; key.data.energy = 3400 * (1 + .5 * fl)
    for s_, (x, z) in zip(SW, ((0, 0), (0, -.24), (0, -.5), (0, .22))): s_.hide_render = not (LEAP + .25 < t < HIT); s_.location = (2.7 + x + sh, DY + push - 2.8, 7.7 + z - .9 * (t - LEAP - .25)); s_.scale = (1.9 if z > .1 else 3.2 if z > -.3 else 2.6,) * 3
    # the camera
    loc = Vector(path(t, (0, (1.25, -7.7, 1.0)), (1.9, (1.0, -7.3, .95)), (2.8, (.6, -8.2, 1.2)), (4.7, (-.8, -8.2, 1.1)), (5.6, (-.5, -9.4, 1.4)), (6.8, (.5, -9.6, 1.2)), (7.6, (1.4, -9.4, 1.0)), (8.4, (1.0, -10.4, 1.7)), (9.6, (0, -11.6, 2.6)))); look = Vector(path(t, (0, (-.05, 3, 4.4)), (1.9, (0, 3, 4.3)), (2.8, (0, 3, 4.3)), (4.7, (0, 3, 4.4)), (5.6, (0, 3, 4.3)), (6.8, (0, 3, 5.0)), (7.6, (0, 3, 7.3)), (8.4, (0, 3, 5.4)), (9.6, (0, 1, 3.7)))); aim(c, loc + wob(t), look, .03 * math.sin(t * .9), focus=(0, 1.5, 3), lens=keys(t, (0, 23), (6.8, 23), (7.5, 22), (8.4, 23), (9.6, 25)))
    for n in NUM: n.pose(t, c)
    PT.pose(np.stack([pp[:, 0] + np.sin(t * .9 + ph[:, 0]) * .8 - t * .7, pp[:, 1], (pp[:, 2] - t * .9) % 11 + .2], 1), ph + t * 1.8, np.full(80, .7)); p = c.location + SV.normalized() * 165; DISC.pose(p, c, 1.); GLOW.pose(p, c, 1., 1.); F.ray = (p, .30)
F.bake(pose); F.render()

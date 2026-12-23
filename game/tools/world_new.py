# Five more regions of the battlefield (see build_world.py for the first five and for the drawing hands):
#   blossom  Kiraz Bahçesi    a garden in spring, a laid path, a brook under a red bridge
#   coast    Mercan Kıyısı    a bank of sand through a lagoon, palms, coral, a gate standing in the sea
#   town     Fener Şehri      a wet street at night between lit houses
#   swamp    Zehirli Bataklık a plank walk over glowing water, twisted trees, a hut on stilts
#   sky      Bulut Tapınağı   a marble way over a sea of clouds, islands that float
# build_world.py picks them up by itself:  py tools/build_world.py blossom coast town swamp sky
import math
import numpy as np
import build_world as B
from build_world import (Canvas, Ground, Noise, ramp, hx, W, HGT, CX, ROAD, calm, paint, edge_dark, road_mask, blob, crown, bamboo, leafstroke, grass, fern, rock, trunk, pine,
                         cliff, shard, bare, shroom, halo, lantern, torii, jizo, feet, cells)


def plates(seed, step, sq=1.0):   # irregular stones: distance to the nearest joint and a number per stone (repeats in y)
    r = np.random.default_rng(seed); nx, ny = math.ceil(W / step) + 2, round(HGT / (step * sq)); y, x = np.mgrid[0:HGT, 0:W].astype(float)
    d1 = np.full((HGT, W), 1e9); d2 = d1.copy(); who = np.zeros((HGT, W), int); k = 0
    for j in range(ny):
        for i in range(nx):
            px, py = (i - .5 + (j % 2) * .5 + r.random() * .5) * step, (j + r.random() * .5) * HGT / ny; k += 1
            for o in (-HGT, 0, HGT):
                if py + o < -2.5 * step or py + o > HGT + 2.5 * step: continue
                d = np.hypot(x - px, (y - py - o) / sq); n = d < d1; d2 = np.where(n, d1, np.minimum(d2, d)); who = np.where(n, k, who); d1 = np.where(n, d, d1)
    return (d2 - d1) / 2, np.random.default_rng(seed + 1).random(k + 1)[who]


def bevel(tone, joint):   # the upper left inside of a stone catches the light, the lower right lies in shade
    up = (np.roll(joint, 1, 0) | np.roll(joint, 1, 1)) & ~joint; dn = (np.roll(joint, -1, 0) | np.roll(joint, -1, 1)) & ~joint
    return tone + up * 1 - (dn & ~up) * 1


def mix(a, b, k): return np.asarray(a) * (1 - k) + np.asarray(b) * k


def glowmap(parts):   # light that breathes over the ground: [(strength 0..1 per pixel, colour)] -> RGBA
    out = np.zeros((HGT, W, 4)); best = np.zeros((HGT, W))
    for v, c in parts:
        v = np.clip(v, 0, 1); q = v > best; out[q, :3] = c; best = np.maximum(best, v)
    out[..., 3] = np.floor(best * 6) / 6 * 210; return out.astype(np.uint8)


def petals(cv, q, cx, cy, rx, ry, n, P):   # fallen petals around a foot
    for _ in range(n):
        a, d = q.random() * 6.283, math.sqrt(q.random()); x, y = cx + math.cos(a) * d * rx, cy + math.sin(a) * d * ry
        c = P[int(q.integers(2, len(P)))]; cv.px(x, y, c)
        if q.random() < .4: cv.px(x + 1, y, c)


# ================================================================ Kiraz Bahçesi
PK = ramp('9c3b69 c65a86 e383a6 f3adc1 fbd2da fff0ee')
def blossom():
    GR = ramp('1f5a52 2b7058 45895d 67a363 8cbb6c b3d283'); PV = ramp('7f6a72 a08789 bda5a0 d4c0b2 e6d6c5 f4e9d8'); BK = ramp('2b1a26 452a33 654042 875b50 a87b62 c69c7a'); ST = ramp('4b5a60 66767c 86969a a8b5b0 cad2c4')
    WA = ramp('1b567a 2a7793 459bad 74c0c4 aee0da e2f7ee'); RL = ramp('4f1a27 82293a b03c43 d55c50 f08d70'); GO = ramp('8a5a24 d09a3a ffe08a'); SH = hx('1a3a40')
    g = Ground(61); n = g.n; r = g.r; dark = edge_dark(n, W, HGT, 46, 112); m = road_mask(n, W, HGT, ROAD - 1, 3)
    tone = calm(np.floor(3.15 + (n.fbm(W, HGT, 54, 3) - .5) * 2.4 + (n.fbm(W, HGT, 14, 2) - .5) * 1.4 - dark * 2.7).astype(int), 2); g.rgb = paint(np.clip(tone, 0, 5), GR)
    # the path: flat garden stones, moss between them
    d, who = plates(21, 13, .8); c = np.clip(m / ROAD, 0, 1); j = d < .72; t = np.floor(2.35 + c * 1.35 + (who - .5) * 1.25 + (n.fbm(W, HGT, 30, 2) - .5) * 1.2).astype(int); t = np.where(c < .5, bevel(t, j), t)
    road = paint(np.clip(t, 1, 5), PV); road[j] = (mix(PV[1], GR[2], .28)[None, None] * np.ones((HGT, W, 3)) * (1 - c[..., None] * .45) + PV[2] * c[..., None] * .45)[j]; g.rgb[m > 0] = road[m > 0]
    y, x = np.mgrid[0:HGT, 0:W]; curb = (m > -1.6) & (m <= 1.4); g.rgb[curb] = ST[2]; g.rgb[curb & (np.roll(m, 1, 0) <= -1.6)] = ST[3]; g.rgb[(m > 1.4) & (m < 2.6)] = PV[0]; g.rgb[curb & ((y + (x > CX) * 4) % 8 == 0)] = ST[0]; g.rgb[curb & ((y + (x > CX) * 4) % 8 == 1)] = ST[4]
    for X, Y in g.spots(420, lambda a, b: m[b, a] < -3 and r.random() < .5 + .5 * dark[b, a]): q = int(np.clip(tone[Y, X], 0, 4)); g.tuft(X, Y, GR[max(0, q - 1)], GR[min(5, q + 1)], int(r.integers(0, 3)))
    # petals: thin everywhere, thick where the wind left them
    drift = n.fbm(W, HGT, 34, 3)
    for _ in range(5200):
        X, Y = int(r.integers(0, W)), int(r.integers(0, HGT)); k = drift[Y, X]; on = m[Y, X] > 0
        if r.random() > (np.clip((k - .52) * 3.6, .05, 1) * (.4 if on and abs(X - CX) < 16 else 1)): continue
        q = PK[int(r.integers(2, 5))]; g.put(X, Y, q)
        if r.random() < .5: g.put(X + 1, Y, q)
        if r.random() < .2: g.put(X, Y + 1, PK[1] * .5 + g.rgb[Y, X] * .5)
    # the brook and its bridge
    yc = 300 + 11 * np.sin(np.arange(W) * 2 * math.pi / W) + (n.fbm(W, 1, 40, 2)[0] - .5) * 10; e = np.abs(y - yc[None, :]) - 15 - (n.fbm(W, HGT, 15, 2) - .5) * 5
    wt = calm(np.floor(1.4 + np.clip(e + 12, 0, 12) / 12 * 1.6 + (n.fbm(W, HGT, 26, 2, .4) - .5) * 2 + (np.sin((y - yc[None, :]) * .85 + x * .16 + n.fbm(W, HGT, 20, 2) * 6) > .82) * 1.6).astype(int), 1); wet = e < 0; g.rgb[wet] = paint(np.clip(wt, 0, 5), WA)[wet]
    g.rgb[(e >= -1.4) & wet] = WA[0]; bank = (e >= 0) & (e < 2.4); g.rgb[bank] = GR[5]; g.rgb[(e >= 2.4) & (e < 3.6)] = GR[2]
    for X, Y in g.spots(46, lambda a, b: 0 <= e[b, a] < 3, 4): g.pebble(X, Y, ST[:4], int(r.integers(2, 6)))
    for X, Y in g.spots(26, lambda a, b: -13 < e[b, a] < -4 and abs(a - CX) > ROAD + 8, 7):   # lily pads, some in flower
        for a in range(-3, 4):
            for b in range(-1, 2):
                if (a / 3.4) ** 2 + (b / 1.7) ** 2 <= 1 and not (a > 0 and b == 0): g.put(X + a, Y + b, GR[3 if b < 0 else 2])
        if r.random() < .5: g.put(X, Y - 1, PK[4]); g.put(X - 1, Y - 1, PK[3]); g.put(X + 1, Y - 1, PK[3]); g.put(X, Y - 2, PK[5])
    for X, Y in g.spots(9, lambda a, b: -11 < e[b, a] < -5 and abs(a - CX) > ROAD + 10, 16):   # koi
        C = [hx('f2702c'), hx('fff4e4'), hx('ffc53d')][int(r.integers(0, 3))]; s = 1 if r.random() < .5 else -1
        for a in range(6): g.put(X + a * s, Y + (a == 2), C); g.put(X + a * s, Y + 1, C * .8) if 0 < a < 4 else None
        g.put(X - s, Y - 1, C); g.put(X - s, Y + 1, C); g.put(X + 3 * s, Y, hx('fff4e4'))
    for Y in range(int(yc[CX]) - 21, int(yc[CX]) + 22):
        q = (Y - int(yc[CX]) + 21); k = q % 4; hump = 1 - abs(q - 21) / 21
        for X in range(CX - ROAD - 4, CX + ROAD + 5): u = (X - CX) / (ROAD + 4); g.put(X, Y, RL[0 if k == 3 else int(np.clip(round(1.55 + hump * 1.3 + (k == 0) * .8 - max(0, u) * .7 + (drift[Y, X] - .5) * .8), 0, 4))])
        for s in (-1, 1):
            for i, k2 in enumerate((3, 2, 1)): g.put(CX + s * (ROAD + 6) + i - 1, Y, RL[k2])
            if q % 14 == 7: [g.put(CX + s * (ROAD + 6) + i, Y + z, RL[4 if i < 0 else 1 if i > 1 else 3]) for i in range(-2, 3) for z in range(-1, 3)]; [g.put(CX + s * (ROAD + 6) + i, Y - 2 - z, GO[2 if i < 0 else 1 if i < 2 else 0]) for i in range(-1, 2) for z in range(2)]
    for X in range(CX - ROAD - 7, CX + ROAD + 8): [g.put(X, int(yc[CX]) + 22 + z, WA[0] if z < 3 else WA[1]) for z in range(4) if e[(int(yc[CX]) + 22 + z), X] < 0]
    g.shine = glowmap([(np.where(wet & (np.abs(x - CX) > ROAD + 8), (np.sin((y - yc[None, :]) * .85 + x * .16 + n.fbm(W, HGT, 20, 2) * 6) > .74) * .8, 0), hx('d8fff4'))])
    S = {}
    def tree(cv, q, fx, fy, h, lean, crowns, weep=0):
        trunk(cv, q, fx, fy, 15, h, BK[:5], lean, 5)
        for s, a, L in ((-1, 1.05, h * .5), (1, .95, h * .46), (-1, .5, h * .34)):   # limbs into the crown
            X, Y = fx + lean * .6, fy - h * .66
            for i in range(int(L)): X += s * math.cos(a) * .9; Y -= math.sin(a); th = max(1, round(3 * (1 - i / L))); [cv.px(X + z, Y, BK[3 if z == -th else 1 if z == th else 2]) for z in range(-th, th + 1)]
        for ax, ay, rx, ry, k in crowns:
            if weep:   # strands that hang down, thick with flowers
                for _ in range(int(rx * 2.1)):
                    X = fx + ax + q.uniform(-rx, rx); L = q.uniform(.4, 1) * weep; Y0 = fy + ay + ry * .4; ph = q.random() * 6
                    for z in range(0, int(L), 2):
                        t = z / L; X += math.sin(z * .14 + ph) * .3; C = PK[int(np.clip(4.2 - t * 2.4 + q.random() * .8 - (X > fx + ax + rx * .4) * .8, 1, 4))]; cv.px(X, Y0 + z, C); cv.px(X, Y0 + z + 1, C * .93)
                        if q.random() < .75 * (1 - t * .5): cv.px(X + (1 if q.random() < .5 else -1), Y0 + z, PK[int(np.clip(4 - t * 2, 1, 5))])
            crown(cv, q, fx + ax, fy + ay, rx, ry, PK[k:], int(rx * .95), (4.4, 7.6))
        petals(cv, q, fx, fy + 3, 34, 8, 90, PK); cv.shadow(fx + 2, fy + 1, 36, 9, SH, 105)
    TR = [(74, -6, ((-24, -76, 24, 14, 0), (26, -70, 22, 13, 0), (2, -96, 32, 18, 1)), 0), (60, 7, ((-22, -62, 22, 13, 0), (24, -66, 24, 14, 0), (4, -82, 26, 15, 1)), 0), (82, 5, ((-28, -86, 20, 12, 0), (22, -78, 24, 14, 0), (-6, -104, 30, 16, 1)), 0), (66, -4, ((-20, -70, 24, 11, 0), (18, -74, 26, 12, 1)), 44)]
    for k, (h, lean, cr, weep) in enumerate(TR): q = np.random.default_rng(600 + k); cv = Canvas(132, 146); tree(cv, q, 66, 132, h, lean, cr, weep); S[f'e{k}'] = feet(cv, 66, 132)
    def azalea(cv, q, x, y, rr, C):
        crown(cv, q, x, y - rr * .7, rr, rr * .62, GR[:5], int(rr * 1.1), (3, 4.6))
        for _ in range(int(rr * 5)):
            a, d = q.random() * 6.283, math.sqrt(q.random()); X, Y = x + math.cos(a) * d * rr, y - rr * .75 + math.sin(a) * d * rr * .62
            if cv.a[int(np.clip(Y, 0, cv.h - 1)), int(np.clip(X, 0, cv.w - 1)), 3] > 0: cv.px(X, Y, C[3]); cv.px(X + 1, Y, C[2]); cv.px(X, Y - 1, C[4])
    WH = ramp('8fa08c b9c4ac dfe4cf f6f4e6 ffffff ffffff')
    q = np.random.default_rng(610); cv = Canvas(92, 60); rock(cv, q, 30, 50, 34, 26, ST, GR[2:]); azalea(cv, q, 58, 52, 17, PK); azalea(cv, q, 78, 55, 11, WH); azalea(cv, q, 12, 54, 10, PK); petals(cv, q, 46, 54, 40, 6, 40, PK); cv.shadow(46, 50, 42, 7, SH, 105); S['e4'] = feet(cv, 46, 50)
    cv = Canvas(44, 52); lantern(cv, 20, 42, ST, moss=GR[2:]); q = np.random.default_rng(611); azalea(cv, q, 33, 46, 7, PK); petals(cv, q, 20, 44, 16, 4, 26, PK); halo(cv, 20, 19, 15, hx('ffd9a0'), 60); cv.shadow(22, 42, 13, 4, SH, 105); S['lantern'] = feet(cv, 20, 42)
    cv = Canvas(72, 74); torii(cv, 13, 62, 44, 48, ramp('7a1f2a b53238 e04c48 f58a6c')); q = np.random.default_rng(612); petals(cv, q, 36, 63, 30, 4, 46, PK); cv.shadow(18, 62, 9, 3, SH, 105); cv.shadow(58, 62, 9, 3, SH, 105); S['torii'] = feet(cv, 36, 62)
    cv = Canvas(88, 52); q = np.random.default_rng(613); cx, cy = 44, 32   # a koi pond
    for J in range(-17, 18):
        for I in range(-36, 37):
            v = (I / 34) ** 2 + (J / 15) ** 2 + .07 * math.sin(I * .3) + .06 * math.sin(J * .7 + I * .2)
            if v <= 1: cv.px(cx + I, cy + J, WA[0] if v > .9 and J < 0 else WA[int(np.clip(round(1.2 + (J + 15) / 30 * 1.9 + (math.sin(J * 1.1 + I * .22) > .8) * 1.4), 0, 5))])
    for a in np.linspace(0, 6.283, 19)[:-1]: rock(cv, q, cx + math.cos(a) * 35, cy + math.sin(a) * 16 + 3, q.uniform(9, 14), q.uniform(6, 9), ST, GR[2:] if q.random() < .5 else None)
    for X, Y, C, s in ((34, 30, 'f2702c', 1), (52, 34, 'fff4e4', -1), (45, 25, 'ffc53d', 1), (30, 38, 'fff4e4', 1)):
        C = hx(C); [cv.px(X + a * s, Y + b, C if b == 0 else C * .82) for a in range(8) for b in range(2 if 0 < a < 6 else 1)]; cv.px(X - s, Y - 1, C); cv.px(X - s, Y + 1, C); cv.px(X + 4 * s, Y, hx('f2702c')); cv.px(X + 5 * s, Y, hx('d5434d'))
    for X, Y in ((58, 27), (62, 38), (27, 26)): [cv.px(X + a, Y + b, GR[4 if b < 0 else 3]) for a in range(-4, 5) for b in range(-2, 3) if (a / 4.4) ** 2 + (b / 2.2) ** 2 <= 1 and not (a > 1 and b == 0)]; cv.rows(X - 2, Y - 4, ['.w.w.', 'wpwpw', '.pyp.'], {'w': PK[5], 'p': PK[3], 'y': hx('ffd36b')})
    petals(cv, q, 44, 34, 38, 16, 26, PK); cv.shadow(44, 34, 42, 18, SH, 80); S['pond'] = feet(cv, 44, 46)
    cv = Canvas(66, 74); fx, fy = 33, 64   # a red parasol over a bench: tea under the blossoms
    for i in range(52): cv.px(fx + 12, fy - 2 - i, hx('b98a5c')); cv.px(fx + 13, fy - 2 - i, hx('6b4636'))
    for J in range(15):
        hw = 25 * math.sin(math.pi / 2 * min(1, (J + 1.5) / 14)) ** .75
        for I in range(int(-hw), int(hw) + 1): u = I / max(1, hw); k = 3 - u * 1.3 - (abs((I * 7 / max(1, hw)) % 2 - 1) < .22) * 1.0 - (J > 12) * 1.1 + (J < 2) * .6; cv.px(fx + 12 + I, fy - 62 + J, (RL if not 7 <= J <= 9 else ramp('b88f8a dcc0b4 f3e2d2 fff6ea fffdf6'))[int(np.clip(round(k), 0, 4))])
    cv.px(fx + 12, fy - 63, GO[2]); cv.px(fx + 12, fy - 64, GO[1])
    for J in range(5):
        for I in range(-24, 12): cv.px(fx + I, fy - 13 + J, RL[(4, 3, 3, 2, 1)[J]] if J < 4 else BK[1])
    for X in (-22, -10, 8): [cv.px(fx + X + i, fy - 8 + z, BK[3 if i == 0 else 1]) for z in range(8) for i in range(2)]
    cv.rows(fx - 16, fy - 18, ['.www..', 'wwwwg.', '.wwgg.', '.tttt.'], {'w': hx('f6f0e2'), 'g': hx('9fc06a'), 't': hx('6b4636')}); cv.rows(fx - 5, fy - 17, ['p.g.w', 'p.g.w', 'ppggw', '..b..'], {'p': PK[3], 'g': GR[4], 'w': hx('fff6e6'), 'b': BK[3]})
    q = np.random.default_rng(614); petals(cv, q, fx, fy, 26, 4, 44, PK); cv.shadow(fx + 2, fy, 26, 5, SH, 105); S['tea'] = feet(cv, fx, fy)
    for k in range(6):
        q = np.random.default_rng(620 + k); cv = Canvas(36, 32); fy = 26
        if k == 0: petals(cv, q, 17, fy - 1, 14, 4, 80, PK)
        elif k in (1, 2): azalea(cv, q, 17, fy, (10, 8)[k - 1], (PK, WH)[k - 1])
        elif k == 3: rock(cv, q, 17, fy, 20, 13, ST, GR[2:]); petals(cv, q, 17, fy - 6, 8, 4, 10, PK)
        elif k == 4:   # irises
            grass(cv, q, 17, fy, GR[1:], 7, 11)
            for X, Y in ((11, 13), (17, 10), (23, 14)): cv.rows(X - 1, Y, ['v.v', 'wvw', '.d.', '.g.'], {'v': hx('8a63d6'), 'w': hx('b99bf0'), 'd': hx('5a3aa0'), 'g': GR[3]})
        else: grass(cv, q, 17, fy, GR[1:], 6, 8); petals(cv, q, 17, fy, 9, 3, 16, PK)
        cv.shadow(18, fy, 11, 4, SH, 85); S[f's{k}'] = feet(cv, 18, fy)
    return g, S, dict(edge=['e0', 'e3', 'e1', 'e4', 'e2'], rare=['tea', 'lantern', 'pond', 'torii', 'lantern'], small=['s0', 's1', 's2', 's3', 's4', 's5'], gap=[42, 62], sway=['e0', 'e1', 'e2', 'e3'], wet=[[272, 330]], lights={'lantern': [[0, 23, 34]]})


# ================================================================ Mercan Kıyısı
def coast():
    WA = ramp('0d3b60 14587c 1f7999 36a0b3 66c8c6 a9e8d8'); SA = ramp('a67c57 c4996b dbb783 ebcf9d f6e3bc fdf3dc'); FO = [hx('f4fffa'), hx('c2f2e8')]; CO = ramp('7a2f55 b84a68 e2716f f59c86 ffc9a8'); CV = ramp('4a2f78 6f4bae 9b74da c6a6f2'); CY = ramp('8a5a1e c98a2c f0ba4a ffe08a')
    ST = ramp('3a3f55 565d72 787f8c 9da29f c3c3b2'); PA = ramp('123f42 1c5c4c 2f7f55 58a75d 93cb6a c9e88c'); BK = ramp('4a3028 6e4a36 946a48 b88d5f d8b27e'); SH = hx('0d2f48'); SW = ramp('1d4a3a 2e6e44 55964a')
    g = Ground(71); n = g.n; r = g.r; m = road_mask(n, W, HGT, ROAD + 5, 11); y, x = np.mgrid[0:HGT, 0:W]; deep = np.clip((-m - 4) / 62, 0, 1)
    tone = calm(np.floor(4.75 - deep * 4.3 + (n.fbm(W, HGT, 44, 3) - .5) * 1.9).astype(int), 2); d = cells(31, 19, 12); net = (d < .8) & (m < -5)
    g.rgb = paint(np.clip(tone, 0, 4), WA)
    reef = (n.fbm(W, HGT, 30, 3) > .7) & (m < -12); bump = calm(np.floor(n.fbm(W, HGT, 7, 2) * 3.4).astype(int), 1); which = n.fbm(W, HGT, 90, 1) > .5   # coral gardens under the water
    for C, q in ((CO, reef & which), (CV, reef & ~which)): g.rgb[q] = g.rgb[q] * .42 + paint(np.clip(bump, 0, 3), C)[q] * .58
    g.rgb[net] = paint(np.clip(tone + 1, 0, 5), WA)[net]
    for X, Y in g.spots(26, lambda a, b: m[b, a] < -16, 14):   # shadows of small fish, in families
        s = 1 if r.random() < .5 else -1
        for _ in range(int(r.integers(3, 7))): a, b = X + int(r.integers(-9, 10)), Y + int(r.integers(-6, 7)); c = WA[0] if r.random() < .6 else hx('ffc66b'); [g.put(a + z * s, b, c) for z in range(3)]; g.put(a - s, b - 1, c)
    # sand: dry and light in the middle, wet and dark where the last wave was
    c = np.clip(m / ROAD, 0, 1); rip = np.sin((y + (n.fbm(W, HGT, 34, 2) - .5) * 24) * 2 * math.pi / 8) * .34; lane = calm(np.floor(2.1 + c * 1.9 + (n.fbm(W, HGT, 30, 3, .6) - .5) * 1.8 + rip).astype(int), 1); g.rgb[m > 0] = paint(np.clip(lane, 1, 5), SA)[m > 0]
    wet = (m > 0) & (m < 5 + (n.fbm(W, HGT, 12, 2) - .5) * 5); g.rgb[wet] = paint(np.clip(lane - 2, 0, 1), SA)[wet]
    wob = (n.fbm(W, HGT, 18, 2) - .5) * 5; f1 = np.abs(m + .6 + wob * .3) < 1.25; g.rgb[f1] = FO[0]; g.rgb[(np.abs(m + 2.6 + wob * .3) < .9)] = FO[1]
    f2 = (np.abs(m + 9 + wob) < .8) & (n.fbm(W, HGT, 24, 2) > .42); g.rgb[f2] = FO[1]; f3 = (np.abs(m + 19 + wob * 1.6) < .7) & (n.fbm(W, HGT, 20, 2) > .55); g.rgb[f3] = WA[5]
    for X, Y in g.spots(60, lambda a, b: m[b, a] > 3): g.pebble(X, Y, [SA[0], SA[1], SA[5], hx('ffffff')] if r.random() < .5 else [ST[1], ST[2], ST[3], ST[4]], int(r.integers(1, 3)))
    ART = [(['.p.p.', 'plplp', 'plllp', '.ppp.'], {'p': CO[2], 'l': CO[4]}), (['..o..', 'o.o.o', '.ooo.', '.o.o.', 'o...o'], {'o': hx('f08a3c')}), (['.ww.', 'wlww', 'dwwd'], {'w': hx('fff4e2'), 'l': hx('f4c9b8'), 'd': SA[0]}), (['v.', 'vv', 'lvv', '.lv'], {'v': CV[2], 'l': CV[3]})]
    for X, Y in g.spots(26, lambda a, b: 5 < m[b, a] < 26, 18):   # what the sea leaves
        a, p = ART[int(r.integers(0, 4))]; [g.put(X + i, Y + j2 + 1, SA[1]) for j2, row in enumerate(a) for i, ch in enumerate(row) if ch in p]; [g.put(X + i, Y + j2, p[ch]) for j2, row in enumerate(a) for i, ch in enumerate(row) if ch in p]
    for Y in range(6, HGT, 13): [g.put(CX - 5 + 6 * math.sin(Y * .04) + s * 3 + i, Y + (6 if s > 0 else 0) + k, SA[2]) for s in (-1, 1) for i in (0, 1) for k in (0, 1, 2)] if (Y // 100) % 2 else None
    glit = (n.fbm(W, HGT, 5, 1) > .9) & (m < -6); g.shine = glowmap([(net * np.clip(1 - deep * .8, .25, 1) * .75, hx('c8fff2')), (glit * .9, hx('ffffff'))])
    S = {}
    def shore(cv, cx, cy, rx, ry, foam=True):   # an islet of sand with the sea running up it, under everything drawn so far
        for J in range(int(-ry) - 4, int(ry) + 5):
            for I in range(int(-rx) - 5, int(rx) + 6):
                X, Y = int(cx + I), int(cy + J)
                if not (0 <= X < cv.w and 0 <= Y < cv.h) or cv.a[Y, X, 3] > 0: continue
                v = math.hypot(I / rx, J / ry) + .05 * math.sin(I * .5) + .04 * math.sin(J * 1.1 + I * .2)
                if v <= 1: k = 4 if v < .5 and I < rx * .2 else 3 if v < .72 else 2 if v < .86 else 1; cv.a[Y, X, :3] = SA[k]; cv.a[Y, X, 3] = 255
                elif v <= 1.1: cv.a[Y, X, :3] = FO[0]; cv.a[Y, X, 3] = 255
                elif v <= 1.2 and foam: cv.a[Y, X, :3] = FO[1]; cv.a[Y, X, 3] = 150
    def palm(cv, q, x, base, h, lean):
        X = x
        for i in range(int(h)):
            t = i / h; X = x + lean * t ** 1.7; w = 3 if t < .12 else 2; k = i % 5
            for z in range(-w, w + 1): cv.px(X + z, base - i, BK[int(np.clip((3.4 - (z + w) / (2 * w) * 2.6) - (k == 0) * 1.3 + (k == 1) * .6, 0, 4))])
        Y = base - h
        for a in sorted((-2.95, -2.5, -2.05, -1.55, -1.1, -.62, -.2, .22, 2.92), key=lambda v: -math.sin(v)):   # fronds, the hanging ones first
            L = q.uniform(26, 34)
            for i in range(int(L)):
                t = i / L; A, C = X + math.cos(a) * i, Y + math.sin(a) * i * .8 + 17 * t * t; lit = 3 if math.cos(a) < .2 else 2
                cv.px(A, C, PA[min(5, lit + 1)]); cv.px(A, C + 1, PA[lit]); n2 = int((1 - abs(t - .45) * 1.4) * 8)
                for z in range(max(0, n2)): cv.px(A + (z * .35) * (1 if math.cos(a) > 0 else -1), C + 1 + z, PA[max(0, lit - (z > n2 * .55) - ((i + z) % 3 == 0))])
        for a, b in ((-2, 2), (2, 3), (0, 4)): cv.rows(X + a - 1, Y + b - 1, ['.l.', 'lmd', '.d.'], {'l': BK[3], 'm': BK[1], 'd': BK[0]})
    for k, P in enumerate((((-6, 78, -20), (12, 60, 18)), ((0, 86, 16),), ((-10, 62, -16), (8, 84, 12)))):
        q = np.random.default_rng(700 + k); cv = Canvas(136, 132); fx, fy = 68, 118
        for px_, h, l in P: palm(cv, q, fx + px_, fy + (2 if px_ > 0 else 0), h, l)
        rock(cv, q, fx - 18, fy + 5, 16, 11, ST); [grass(cv, q, fx + z, fy + 5, PA[1:], 6, 8) for z in (16, 24)]; cv.rows(fx + 2, fy + 2, *ART[0]); shore(cv, fx + 2, fy + 2, 36, 10); S[f'e{(0, 2, 4)[k]}'] = feet(cv, fx, fy)
    def sea(cv, cx, cy, rx, ry):   # white water around a thing that stands in the sea
        for J in range(int(-ry) - 3, int(ry) + 4):
            for I in range(int(-rx) - 4, int(rx) + 5):
                X, Y = int(cx + I), int(cy + J)
                if not (0 <= X < cv.w and 0 <= Y < cv.h) or cv.a[Y, X, 3] > 0: continue
                v = math.hypot(I / rx, J / ry) + .06 * math.sin(I * .7) + .05 * math.sin(J * 1.3 + I * .3)
                if v <= 1: cv.a[Y, X, :3] = FO[0] if v > .84 else WA[3]; cv.a[Y, X, 3] = 255 if v > .84 else 170
                elif v <= 1.16: cv.a[Y, X, :3] = FO[1]; cv.a[Y, X, 3] = 130
    q = np.random.default_rng(710); cv = Canvas(116, 124); fx, fy = 58, 110; cliff(cv, q, fx - 16, fy - 8, 38, 66, 16, ramp('33364d 4d5268 6b7180 8c918f adae9f cccab2'), ramp('2f7f55 55a35a 86c465 b5dd7c')); cliff(cv, q, fx + 14, fy, 48, 34, 18, ramp('33364d 4d5268 6b7180 8c918f adae9f cccab2'), ramp('2f7f55 55a35a 86c465 b5dd7c'))
    for X, Y, s in ((fx - 20, fy - 78, 1), (fx + 22, fy - 40, -1)): cv.rows(X, Y, ['.ww...', 'kwwy..', '.wwww.', '..wggk', '...o..'][::1] if s > 0 else ['...ww.', '..ywwk', '.wwww.', 'kggw..', '..o...'], {'w': hx('ffffff'), 'g': hx('b8c4d0'), 'k': hx('2a3040'), 'y': hx('ffb040'), 'o': hx('ffb040')})
    for _ in range(26): X, Y = fx + q.uniform(-30, 36), fy - q.uniform(0, 12); cv.px(X, Y, hx('e8e4d0')) if cv.a[int(Y), int(X), 3] > 0 else None
    sea(cv, fx, fy + 1, 46, 11); S['e1'] = feet(cv, fx, fy)
    q = np.random.default_rng(711); cv = Canvas(104, 74); fx, fy = 52, 62; bare(cv, q, fx - 16, fy, -math.pi / 2 - .16, 15, 3.4, CO[:4], CO[3:], 1); bare(cv, q, fx + 15, fy + 2, -math.pi / 2 + .2, 13, 3, CV, CV[2:], 1); [bare(cv, q, fx + z, fy + 3, -math.pi / 2 + z * .02, 8, 2, CY, CY[2:], 3) for z in (-34, 34)]
    for X, h, w in ((-4, 26, 9), (4, 18, 8), (-1, 12, 8)):   # tube sponges
        for i in range(h): [cv.px(fx + X + z, fy + 2 - i, CY[int(np.clip(2.6 - z / w * 3.6 - (i % 6 == 0) * .7, 0, 3))]) for z in range(-w // 2, w // 2 + 1)]
        [cv.px(fx + X + z, fy + 2 - h + b, CY[0] if abs(z) < w // 2 - 1 and b == 0 else CY[3]) for z in range(-w // 2, w // 2 + 1) for b in (-1, 0, 1) if not (abs(z) == w // 2 and b == -1)]
    rock(cv, q, fx, fy + 6, 46, 11, ST); sea(cv, fx, fy + 3, 42, 9); S['e3'] = feet(cv, fx, fy)
    cv = Canvas(76, 84); torii(cv, 14, 68, 46, 54, ramp('7a1f2a b53238 e04c48 f58a6c')); [sea(cv, X, 68, 9, 4) for X in (17, 58)]
    for J in range(9): [cv.px(X + math.sin(J * 1.3) * 1.4 + i, 71 + J, hx('d9584e'), 110) for X in (15, 57) for i in range(4) if (J + i) % 3]   # the gate's image on the water
    S['gate'] = feet(cv, 37, 68)
    cv = Canvas(110, 96); fx, fy = 55, 82; q = np.random.default_rng(712); WD = ramp('2e2029 4b333a 6d4b48 916a58 b48d6e')   # a ship the reef has taken
    for i in range(74): cv.px(fx - 8 + i * .16, fy - 8 - i, WD[3]); cv.px(fx - 7 + i * .16, fy - 8 - i, WD[2]); cv.px(fx - 6 + i * .16, fy - 8 - i, WD[0])
    for i in range(44): cv.px(fx - 26 + i, fy - 62 + i * .1, WD[3]); cv.px(fx - 26 + i, fy - 61 + i * .1, WD[1])
    for J in range(30):
        for I in range(40 - J // 3):
            if J > 27 - 8 * abs(math.sin(I * .5 + 1)) or (I - 20) ** 2 + (J - 14) ** 2 < 14: continue
            k = 3 + (math.sin(I * .3 + J * .1) > .3) - (math.sin(I * .3 + J * .1) < -.5); cv.px(fx - 24 + I + J * .14, fy - 60 + J + I * .1, ramp('8f8a96 b4aeb0 d6cfc6 efe8d8 fffaf0')[k])
    for I in range(-40, 41):
        u = I / 40; top = -12 - 12 * max(0, u) ** 2 - 20 * max(0, -u) ** 2.2; bot = 5 - 9 * abs(u) ** 3
        for J in range(int(top), int(bot) + 1): k = 2.9 - (J - top) / (bot - top + 1) * 1.6 - ((J - int(top)) % 5 == 4) * 1.2 - (I % 13 == 0) * .8; cv.px(fx + I + 2, fy + J, WD[int(np.clip(round(k), 0, 4))])
        cv.px(fx + I + 2, fy + top, WD[4]); cv.px(fx + I + 2, fy + top - 1, WD[3])
    for a, b, rr in ((12, -5, 7), (-22, -8, 4)): [cv.px(fx + a + i, fy + b + j2, hx('0f1626')) for i in range(-rr, rr + 1) for j2 in range(-rr // 2, rr // 2 + 1) if (i / rr) ** 2 + (j2 / (rr / 2 + .4)) ** 2 + .2 * math.sin(i * 2.1) < 1]
    sea(cv, fx + 2, fy + 3, 46, 9); S['wreck'] = feet(cv, fx + 30, fy)
    cv = Canvas(54, 44); fx, fy = 27, 34   # a giant clam with its pearl
    for J in range(-11, 9):
        for I in range(-19, 20):
            v = (I / 19) ** 2 + ((J + 1) / 10) ** 2
            if v <= 1: rib = math.sin(math.atan2(J - 9, I) * 11); k = 2.6 + rib * .9 - I / 19 * .8; cv.px(fx + I, fy + J - 3, CV[int(np.clip(round(k - 1), 0, 3))] if J < -2 else mix(CV[int(np.clip(round(k - 1), 0, 3))], hx('ffffff'), .3))
    for I in range(-16, 17): h = 3 + round(1.6 * abs(math.sin(I * .42))); [cv.px(fx + I, fy - 6 + b, CO[3 if b < h - 1 else 1]) for b in range(h)]
    [cv.px(fx + i, fy - 7 + j2, hx('ffffff') if i + j2 < -2 else hx('f7e6ee') if i + j2 < 3 else hx('c9a8c8')) for i in range(-4, 5) for j2 in range(-4, 5) if i * i + j2 * j2 <= 17]
    halo(cv, fx, fy - 8, 20, hx('ffe9f4'), 80); rock(cv, np.random.default_rng(713), fx, fy + 6, 34, 8, ST); sea(cv, fx, fy + 3, 23, 6); S['clam'] = feet(cv, fx, fy)
    cv = Canvas(70, 44); fx, fy = 35, 33   # a fisher's boat with a lamp
    for I in range(-28, 29):
        u = I / 28; top = -7 - 8 * abs(u) ** 2.6; bot = 5 - 7 * u * u
        for J in range(int(top), int(bot) + 1): k = 3.1 - (J - top) / (bot - top + 1) * 2.2 - ((J - int(top)) % 4 == 3) * .8; cv.px(fx + I, fy + J, WD[int(np.clip(round(k), 0, 4))])
        cv.px(fx + I, fy + top, hx('d5434d')); cv.px(fx + I, fy + top + 1, hx('8f2732'))
    for i in range(20): cv.px(fx - 20, fy - 12 - i, WD[3]); cv.px(fx - 19, fy - 12 - i, WD[1])
    cv.rows(fx - 24, fy - 31, ['..k..', '.ryr.', 'ryyyr', 'ryyyr', '.ryr.', '..k..'], {'k': hx('2a2430'), 'r': hx('e0533c'), 'y': hx('ffd36b')}); halo(cv, fx - 22, fy - 28, 12, hx('ffb75a'), 80)
    [cv.px(fx + 4 + i, fy - 9 + (i % 2) - abs(i - 6) // 3, hx('d8cbb0') if (i + 1) % 3 else hx('9a8c74')) for i in range(14)]; sea(cv, fx, fy + 3, 31, 6); S['boat'] = feet(cv, fx + 10, fy)
    for k in range(6):
        q = np.random.default_rng(720 + k); cv = Canvas(40, 34); fy = 25
        if k == 0: rock(cv, q, 19, fy, 20, 14, ST); sea(cv, 19, fy, 14, 5)
        elif k == 1: rock(cv, q, 15, fy, 12, 9, ST); rock(cv, q, 25, fy + 2, 9, 6, ST); sea(cv, 19, fy, 13, 5)
        elif k == 2: cv.rows(11, fy - 13, ['...h.....h.', '.h.m..h..m.', '.m.mh.mh.m.', '.mhmm.mm.mh', '..mmm.mmmmd', '...mmmmmmd.', '....mmmmd..', '....hmmd...', '....mmd....', '....mmd....', '...mmmdd...', '...mmddd...'], {'h': CO[4], 'm': CO[2], 'd': CO[1]}); sea(cv, 17, fy, 9, 4)
        elif k == 3: cv.rows(10, fy - 11, ['....hhhh....', '..hhmmmmhh..', '.hmmdmmdmmm.', 'hmdmmmdmmdmd', 'hmmmdmmmdmmd', 'mmdmmmdmmmdd', '.mmmdmmdmdd.', '..mmmmmmdd..', '....dddd....'], {'h': CV[3], 'm': CV[2], 'd': CV[1]}); sea(cv, 16, fy - 1, 10, 4)
        elif k == 4:   # weed that the tide bends
            for z in range(5): [cv.px(12 + z * 3 + math.sin(i * .5 + z) * 1.6, fy - i, SW[min(2, i // 5)]) for i in range(int(q.integers(8, 15)))]
            sea(cv, 18, fy, 10, 4)
        else: [cv.px(8 + i, fy - 2 + j2 + round(math.sin(i * .3)), BK[3 if j2 == 0 else 1 if j2 == 3 else 2]) for i in range(22) for j2 in range(4)]; cv.px(30, fy - 5, BK[2]); cv.px(31, fy - 6, BK[2]); sea(cv, 19, fy, 14, 4)
        S[f's{k}'] = feet(cv, 19, fy)
    return g, S, dict(edge=['e0', 'e1', 'e2', 'e3', 'e4'], rare=['gate', 'boat', 'clam', 'wreck', 'gate'], small=['s0', 's1', 's2', 's3', 's4', 's5'], gap=[54, 80], sway=['e0', 'e2', 'e4'], lights={'boat': [[-32, 27, 30]], 'clam': [[0, 8, 24]]})


# ================================================================ Fener Şehri: a wet street at night, houses with lamps in the windows
def town():
    import build_village as V
    CO = ramp('171a34 242a4b 343d64 475580 5f7098 7f90b4'); WD = ramp('1a1526 2f2338 4a3548 68495a 8d6a6e'); WALL = ramp('4b3f5c 6b5870 917c86 b8a29a'); SL = ramp('10152a 1c2543 2c3a62 435689 6f86b8'); RN = ramp('2a0f24 54193a 86304a b84a55 e58a78'); GN = ramp('0f2630 17404a 26606a 4b8f8c 8cc4b4'); GO = ramp('8a5a24 d09a3a ffe08a'); LM = [hx('c2562a'), hx('ff9a3c'), hx('ffd36b'), hx('fff4c4')]; SH = hx('0a0c1e'); RL = ramp('5a1422 9c2434 dc3a42 ff7a5a')
    g = Ground(83); n = g.n; r = g.r; dark = edge_dark(n, W, HGT, 40, 96); m = road_mask(n, W, HGT, ROAD + 3, 2); y, x = np.mgrid[0:HGT, 0:W]
    d, who = plates(25, 8, .82); j = d < .62; c = np.clip(m / ROAD, 0, 1); t = np.floor(1.75 + c * 1.35 + (who - .5) * 1.1 + (n.fbm(W, HGT, 34, 3) - .5) * 1.7).astype(int); t = np.where(c < .55, bevel(t, j), t); road = paint(np.clip(t, 1, 5), CO); road[j] = (CO[1][None, None] * (1 - c[..., None] * .55) + CO[2] * c[..., None] * .55)[j]
    d2, who2 = plates(27, 19, .7); j2 = d2 < .9; t2 = bevel(np.floor(1.9 - dark * 1.5 + (who2 - .5) * 1.1 + (n.fbm(W, HGT, 40, 3) - .5) * 1.4).astype(int), j2); side = paint(np.clip(t2, 0, 4), CO); side[j2] = CO[0]
    g.rgb = side; g.rgb[m > 0] = road[m > 0]
    gut = (m > -5) & (m <= -1); g.rgb[gut] = CO[0]; g.rgb[(m > -4) & (m <= -2) & (n.fbm(W, HGT, 9, 1, 3) > .4)] = hx('2c4a78'); curb = (m > -1) & (m <= 2); g.rgb[curb] = CO[3]; g.rgb[curb & (np.roll(m, 1, 1) <= -1)] = CO[4]; g.rgb[curb & (y % 12 == 0)] = CO[1]
    pv = np.zeros((HGT, W))   # rain that stands between the stones: flat, still, a line of light along the far side
    for X, Y in g.spots(17, lambda a, b: (6 < m[b, a] < 20 or -34 < m[b, a] < -12) and abs(a - CX) > 9, 30):
        rx, ry = r.uniform(7, 15), r.uniform(3, 6)
        for o in (-HGT, 0, HGT): pv = np.maximum(pv, 1 - np.hypot((x - X) / rx, (y - Y - o) / ry) + .22 * np.sin(x * .5 + X) * .5 + .12 * np.sin(x * .23 + y * .4))
    pud = pv > 0; pt = np.floor(1.0 + (np.sin(y * 1.25 + n.fbm(W, HGT, 18, 2) * 5) > .55) * 1.1 + (pv > .55) * .8).astype(int); g.rgb[pud] = paint(np.clip(pt, 0, 3), ramp('1a2a50 223a68 34588c 4f7cae'))[pud]; g.rgb[pud & ~np.roll(pud, 1, 0)] = hx('6f9ccc')
    pool = np.zeros((HGT, W))   # lamplight on the stones, on both sides of the street in turn
    for i in range(8):
        cy = 40 + i * 80; s = -1 if i % 2 else 1; px_ = CX + s * (ROAD + 13)
        for o in (-HGT, 0, HGT): pool = np.maximum(pool, np.clip(1 - np.hypot((x - px_) / 46, (y - cy - o) / 30), 0, 1))
    B4 = np.array(((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))) / 16.0; stp = np.floor(np.clip(pool * 4.2 + np.tile(B4, (HGT // 4, W // 4)) * .7 - .3, 0, 4)) / 4
    g.rgb = np.clip(g.rgb * (1 + stp[..., None] * .5) + np.array((120, 58, 14)) * stp[..., None] * (.55 + g.rgb.mean(2, keepdims=True) / 255), 0, 255)
    for X, Y in g.spots(70, lambda a, b: pool[b, a] > .25 and m[b, a] > 2): L = int(r.integers(2, 6)); [g.put(X, Y + i, mix(g.rgb[(Y + i) % HGT, X], LM[2], .45)) for i in range(L)]   # wet stones throw it back
    for X, Y in g.spots(60, lambda a, b: m[b, a] < 20): g.put(X, Y, hx('c9546a')); g.put(X + 1, Y, hx('8f3a55'))   # petals and scraps of paper
    g.shine = glowmap([(np.clip(pool * 1.05, 0, 1) * .55, hx('ff9a4a')), (pud * .35 * (n.fbm(W, HGT, 6, 1) > .6), hx('a8d4ff'))])
    S = {}
    def paperlamp(cv, X, Y, k=0, big=False):   # a paper lantern on its hook
        h, w = (9, 4) if big else (6, 3)
        for b in range(h):
            hw = w * math.sin(math.pi * (b + 1.2) / (h + 1.4)) ** .5
            for a in range(int(-hw), int(hw) + 1): u = a / max(1, hw); q = 2 if abs(u) < .45 and 0 < b < h - 1 else 1; C = (LM if k == 0 else [RL[1], RL[2], RL[3], LM[2]]); cv.px(X + a, Y + b, C[max(0, q - (b % 3 == 2))] if q else C[0])
        [cv.px(X + a, Y - 1, WD[0]) for a in (-1, 0, 1)]; [cv.px(X + a, Y + h, WD[0]) for a in (-1, 0, 1)]; cv.px(X, Y - 2, WD[2]); cv.px(X, Y + h + 1, GO[1])
    def window(cv, X, Y, w, h, lit=1, who=0):
        for b in range(h):
            for a in range(w): e = a in (0, w - 1) or b in (0, h - 1); bar = a % 4 == 0 or b == h // 2; cv.px(X + a, Y + b, WD[1] if e else (LM[1] if bar else LM[3] if (a - w * .5) ** 2 + (b - h * .4) ** 2 < w else LM[2]) if lit else (WD[1] if bar else hx('27305a')))
        if who:   # somebody at home
            for b in range(6): [cv.px(X + w // 2 + a, Y + h - 2 - b, hx('8a3f2c')) for a in range(-(2 if b < 3 else 1), (2 if b < 3 else 1) + 1)]
    def storey(cv, X, Y, w, h):
        for b in range(h):
            for a in range(w): k = 2.6 - a / w * 1.4 - (b < 3) * 1.1; cv.px(X + a, Y + b, WALL[int(np.clip(round(k), 0, 3))])
        for a in list(range(0, w, 14)) + [w - 3]: [cv.px(X + a + z, Y + b, WD[(3, 2, 1)[z]]) for b in range(h) for z in range(3) if a + z < w]
        for a in range(w): cv.px(X + a, Y, WD[1]); cv.px(X + a, Y + h - 1, WD[1]); cv.px(X + a, Y + h - 2, WD[3])
    def noren(cv, X, Y, w, C, mark):
        for b in range(9):
            for a in range(w): (cv.px(X + a, Y + b + (a * 3 // w == 1), C[2 if a % (w // 3) and b else 1]) if (a % (w // 3)) or b < 3 else None)
        cv.rows(X + w // 2 - 2, Y + 3, mark, {'w': hx('fff4dc')})
    MARK = [['.www.', 'w...w', 'w.w.w', 'w...w', '.www.'], ['..w..', '.www.', 'wwwww', '.www.', '..w..'], ['w...w', '.w.w.', '..w..', '.w.w.', 'w...w']]
    for k in range(4):
        q = np.random.default_rng(800 + k); cv = Canvas(132, 138); fx, b = 66, 126; w1 = (92, 84, 96, 80)[k]; w2 = (66, 58, 0, 60)[k]; R1, R2 = ((SL, SL), (RN, SL), (GN, SL), (SL, RN))[k]
        storey(cv, fx - w1 // 2, b - 27, w1, 27); door = fx + (-14, 8, -9, 0)[k]
        for a in range(18): [cv.px(door - 9 + a, b - 20 + z, LM[3 if 4 < a < 13 and z > 4 else 2] if a % 6 and z % 7 != 6 else LM[1]) for z in range(20)]
        noren(cv, door - 10, b - 22, 21, (ramp('1c2a5a 2f4a8c 4a6cb8'), RL, ramp('173f3a 2a6a58 48967a'), ramp('4a1f5a 76388c a05cb8'))[k], MARK[k % 3])
        for X, w in (((fx - 40, 17), (fx + 12, 28)), ((fx - 36, 26), (fx + 24, 14)), ((fx - 42, 24), (fx + 16, 26)), ((fx - 34, 18), (fx + 15, 18)))[k]: window(cv, X, b - 21, w, 13, 1, int(q.random() < .6))
        [cv.px(fx - w1 // 2 + a, b + z, CO[3 if z == 0 else 1]) for a in range(-3, w1 + 3) for z in range(3)]
        V.roof(cv, fx, b - 40, w1 - 14, w1 + 20, 11, R1, 3); top = b - 42
        for a in range(-2, 3): paperlamp(cv, fx + a * 17 + (4 if k % 2 else 0), b - 26, a % 2)
        if w2:
            storey(cv, fx - w2 // 2, top - 21, w2, 21); [window(cv, fx - w2 // 2 + 5 + i * (w2 // 3), top - 17, w2 // 3 - 7, 12, int((i + k) % 3 != 1), int(i == k % 3)) for i in range(3)]
            for a in range(w2 + 6): cv.px(fx - w2 // 2 - 3 + a, top - 4, WD[4]); cv.px(fx - w2 // 2 - 3 + a, top - 1, WD[2]); (cv.px(fx - w2 // 2 - 3 + a, top - 3, WD[3]), cv.px(fx - w2 // 2 - 3 + a, top - 2, WD[3])) if a % 4 == 0 else None
            V.roof(cv, fx, top - 38, w2 - 12, w2 + 24, 15, R2, 4); paperlamp(cv, fx - w2 // 2 - 6, top - 19, 1, True); paperlamp(cv, fx + w2 // 2 + 6, top - 19, 0, True)
        else:   # a bath house: a wide gable and steam
            V.roof(cv, fx, top - 16, 40, 70, 14, GN, 5); cv.rows(fx - 4, top - 9, ['..w...w..', '.w..w..w.', '.w..w..w.', '..w..w..w', 'ggggggggg', '.ggggggg.'], {'w': hx('fff4dc'), 'g': LM[2]}); [cv.px(fx + 34 + a, top - 6 - z, WD[2 if a == 0 else 1]) for z in range(26) for a in range(4)]
            for z in range(4): blob(cv, q, fx + 37 + z * 3, top - 36 - z * 7, 4 + z, ramp('6a7298 8c96b8 b4bdd6 d8def0'), .4)
        for a in (-w1 // 2 + 5, w1 // 2 - 9):   # tubs and a barrel at the wall
            if q.random() < .8: [cv.px(fx + a + i, b - z, WD[3 if i < 2 else 2 if i < 5 else 1] if z % 4 else GO[0]) for z in range(9) for i in range(8)]
        cv.shadow(fx, b + 2, w1 * .56, 7, SH, 150); S[f'e{k}'] = feet(cv, fx, b)
    cv = Canvas(80, 72); fx, b = 40, 62   # a stall with a striped awning, steam and a stool
    for z in range(15): [cv.px(fx - 24 + a, b - 5 - z, WD[3 if a < 14 else 2 if a < 36 else 1] if z % 5 else WD[1]) for a in range(48)]
    [cv.px(X + i, b - z, WD[(3, 1)[i]]) for X in (fx - 25, fx + 23) for z in range(44) for i in range(2)]; [cv.px(fx - 26 + a, b - 20 + z, WD[4 if z == 0 else 2]) for a in range(52) for z in range(3)]
    for a in range(-29, 30):
        h = 11 + (2 if (a + 60) // 5 % 2 else 0) - (abs(a) > 27) * 3; C = RL[2] if (a + 60) // 5 % 2 == 0 else hx('f6e6d0'); [cv.px(fx + a, b - 48 + z, C * (.72 if z > h - 3 else 1.05 if z < 2 else .92)) for z in range(h)]
    for a in range(-22, 23): [cv.px(fx + a, b - 36 + z, mix(LM[1], WALL[0], .3 + z * .035)) for z in range(15)]
    cv.rows(fx - 12, b - 27, ['..hhh.', '.hhhhh', '.sksks', '.sssss', 'bbwbbb', 'bbwbbb'], {'h': hx('fff4dc'), 's': hx('e8a878'), 'k': hx('2a1a24'), 'b': ramp('1c2a5a 2f4a8c')[1], 'w': hx('fff4dc')})
    for X in (6, 14): cv.rows(fx + X, b - 26, ['.www.', 'rrrrr', '.rrr.'], {'w': hx('fff4dc'), 'r': RL[2]})
    q = np.random.default_rng(812); [blob(cv, q, fx + 13 + z * 2, b - 32 - z * 7, 2.6 + z * .8, ramp('8a86a8 aeaac4 d4d0e0 f0eef4'), .4) for z in range(5)]; paperlamp(cv, fx - 27, b - 40, 1, True); paperlamp(cv, fx + 27, b - 40, 0, True)
    [cv.px(fx - 8 + a, b + 1 + z, WD[3 if z < 2 else 1]) for a in range(14) for z in range(5) if z < 2 or a in (1, 2, 11, 12)]; cv.shadow(fx, b, 30, 5, SH, 150); S['stall'] = feet(cv, fx + 6, b)
    cv = Canvas(84, 66); fx, b = 42, 56   # lanterns on a line between two poles
    for X in (6, 76): [cv.px(X + i, b - z, RL[(2, 1)[i]]) for z in range(46) for i in range(2)]; [cv.px(X + i, b - 47 - z, GO[2 if i < 1 else 1 if i < 2 else 0]) for i in range(-1, 3) for z in range(2)]
    for a in range(68): cv.px(8 + a, b - 43 + round(math.sin(a / 67 * math.pi) * 9), WD[1])
    for i, a in enumerate((8, 21, 34, 47, 60)): paperlamp(cv, 8 + a, b - 41 + round(math.sin(a / 67 * math.pi) * 9), i % 2, True)
    cv.shadow(7, b, 6, 2, SH, 140); cv.shadow(77, b, 6, 2, SH, 140); S['line'] = feet(cv, fx + 6, b)
    cv = Canvas(54, 56); fx, b = 27, 46; V.cat(cv, fx, b, .82); [cv.px(fx + a, b + z, CO[4 if z == 0 else 2]) for a in range(-15, 16) for z in range(4)]; halo(cv, fx, b - 18, 24, hx('ffb75a'), 60); cv.shadow(fx, b + 3, 20, 4, SH, 150); S['luck'] = feet(cv, fx, b)
    cv = Canvas(52, 54); fx, b = 26, 45   # sake barrels, a rope and a paper charm on them
    for X, Y in ((-14, 0), (0, 1), (14, 0), (-7, -14), (7, -14), (0, -28)):
        for z in range(14):
            for a in range(-7, 8): cv.px(fx + X + a, b + Y - z, ramp('8d7a78 b8a498 dccbb4 f4e6cc')[int(np.clip(2.7 - (a + 7) / 14 * 2.6 + (z == 13), 0, 3))] if z % 5 != 2 else GO[1 if a < 2 else 0])
        cv.rows(fx + X - 2, b + Y - 10, MARK[(X + Y) % 3], {'w': RL[2]})
    cv.shadow(fx, b + 1, 24, 4, SH, 150); S['sake'] = feet(cv, fx, b)
    cv = Canvas(40, 48); lantern(cv, 20, 40, ramp('252b45 3a4364 566186 7a87aa a8b4cc'), 'ffb648'); halo(cv, 20, 17, 18, hx('ff9a3c'), 84); cv.shadow(22, 40, 12, 4, SH, 150); S['lantern'] = feet(cv, 20, 40)
    for k in range(6):
        q = np.random.default_rng(820 + k); cv = Canvas(36, 36); fy = 29
        if k == 0:   # a floor lamp of paper
            [cv.px(12 + a, fy - z, WD[1] if a in (0, 10) or z in (0, 13) else LM[3 if 3 < a < 7 and 3 < z < 10 else 2 if 1 < a < 9 else 1]) for a in range(11) for z in range(14)]; halo(cv, 17, fy - 7, 14, hx('ff9a3c'), 80)
        elif k == 1: [cv.px(11 + a, fy - z, WD[3 if a < 4 else 2 if a < 9 else 1] if z not in (3, 9) else GO[1 if a < 8 else 0]) for a in range(13) for z in range(13)]; [cv.px(11 + a, fy - 13, WD[4]) for a in range(1, 12)]
        elif k == 2: cv.rows(9, fy - 13, ['....b...b......', '....bb.bb......', '....bbbbb......', '....yBbyb......', '....bbbbb...b..', '.....bbb.....b.', '....bbbbbb...b.', '...bbbbbbbb.bb.', '...bbbbbbbbbb..', '...bb.bbb.bb...', '...bb.bb..bb...'], {'b': hx('1a1830'), 'B': hx('2f2c4c'), 'y': hx('ffe14a')})   # the street's cat
        elif k == 3:
            for a in range(6): [cv.px(6 + a * 4 + i, fy - z, ramp('3a4a3a 5a6e4c 7d9360')[2 - i]) for z in range(15 + (a % 2) * 2) for i in range(3)]
            [cv.px(5 + a, fy - z, WD[1]) for a in range(26) for z in (5, 11)]
        elif k == 4: [cv.px(12 + a, fy - z, RN[3 if a < 4 else 2 if a < 8 else 1]) for a in range(11) for z in range(6)]; crown(cv, q, 17, fy - 13, 9, 6, ramp('0f2a34 17404a 27605a 45866a'), 10, (3, 4.6))
        else: [cv.px(8 + a, fy - z, WD[3 if (a + z) % 9 else 1] if z % 6 else WD[1]) for a in range(12) for z in range(12)]; [cv.px(18 + a, fy - z, WD[2 if (a - z) % 8 else 1] if z % 5 else WD[1]) for a in range(10) for z in range(9)]
        cv.shadow(18, fy, 12, 4, SH, 140); S[f's{k}'] = feet(cv, 17, fy)
    HL = [[-34, 22, 40], [0, 22, 46], [34, 22, 40], [0, 54, 40]]
    return g, S, dict(edge=['e0', 'e1', 'e2', 'e3'], rare=['stall', 'line', 'luck', 'lantern', 'sake'], small=['s0', 's1', 's2', 's3', 's4', 's5'], gap=[62, 82], lights={'e0': HL, 'e1': HL, 'e2': HL[:3], 'e3': HL, 'stall': [[-6, 28, 46]], 'line': [[-26, 32, 28], [-6, 27, 30], [14, 32, 28]], 'luck': [[0, 18, 26]], 'lantern': [[0, 23, 38]]})


# ================================================================ Zehirli Bataklık: planks over water that glows, twisted trees, a hut on stilts
def swamp():
    SW = ramp('0e1a28 14283a 1c3b42 28564a 3f7a4e 6ba552'); WD = ramp('241c28 3d2f3a 5a4648 79604f 9c8061 c0a67e'); MU = ramp('1b2027 2b3130 3f473a 566044 74804c'); GR = ramp('16302e 214a38 33683e 55903f 8abb48 c4e06a'); BK = ramp('130f1c 211b2c 342b3e 4b4053 675a68 8a7c84'); VI = ramp('2f1f52 4d3485 7750bd a67fe0 dcc0ff'); TX = ramp('2f7a2e 63bf3a a9f04a e9ffa8'); PU = ramp('241738 3a2554 573a78 7a56a0 a07cc6'); SH = hx('080d18'); BN = ramp('6f6a5c a59c84 d3cbb0 f3eed8')
    g = Ground(97); n = g.n; r = g.r; dark = edge_dark(n, W, HGT, 40, 104); m = road_mask(n, W, HGT, ROAD, 2); y, x = np.mgrid[0:HGT, 0:W]
    flow = n.fbm(W, HGT, 46, 3); tone = calm(np.floor(2.75 + (flow - .5) * 2.8 - dark * 1.9 + (np.sin(y * .7 + n.fbm(W, HGT, 30, 2) * 9 + x * .08) > .9) * 1.1).astype(int), 1); g.rgb = paint(np.clip(tone, 0, 4), SW)
    vio = (n.fbm(W, HGT, 60, 2) > .62) & (m < -6); g.rgb[vio] = g.rgb[vio] * .55 + paint(np.clip(tone, 0, 4), PU)[vio] * .5   # stretches where the water turns violet
    isle = n.fbm(W, HGT, 38, 3); land = (isle > .66) & (m < -8); lt = calm(np.floor(1.4 + (isle - .66) * 14 + (n.fbm(W, HGT, 8, 2) - .5) * 1.6).astype(int), 1); g.rgb[land] = paint(np.clip(lt, 0, 4), MU)[land]
    rim = (isle > .625) & ~land & (m < -8); g.rgb[rim] = SW[0]; lip = land & ~np.roll(land, 1, 0); g.rgb[lip] = MU[4]
    for X, Y in g.spots(210, lambda a, b: land[b, a]): g.tuft(X, Y, GR[1], GR[4], int(r.integers(0, 3)))
    weed = (n.fbm(W, HGT, 20, 3) > .7) & ~land & (m < -4)   # duckweed
    for X, Y in g.spots(900, lambda a, b: weed[b, a]): q = GR[int(r.integers(3, 6))]; g.put(X, Y, q); (g.put(X + 1, Y, q * .85) if r.random() < .4 else None)
    for X, Y in g.spots(40, lambda a, b: not land[b, a] and m[b, a] < -7, 9):   # lily pads
        s = int(r.integers(2, 5)); [g.put(X + a, Y + b, GR[4 if b < 0 else 3]) for a in range(-s, s + 1) for b in range(-s // 2, s // 2 + 1) if (a / (s + .3)) ** 2 + (b / (s * .55)) ** 2 <= 1 and not (a > 0 and b == 0)]; [g.put(X + a, Y + s // 2 + 1, SW[0]) for a in range(-s + 1, s)]
        if s > 2 and r.random() < .5: [g.put(X + a, Y - 1 + b, VI[k]) for a, b, k in ((-1, 0, 2), (1, 0, 2), (0, 0, 4), (0, -1, 3), (-1, -1, 3), (1, -1, 3))]
    hot = np.zeros((HGT, W))   # places where poison wells up
    for X, Y in g.spots(15, lambda a, b: not land[b, a] and -60 < m[b, a] < -14, 40):
        for o in (-HGT, 0, HGT): hot = np.maximum(hot, np.clip(1 - np.hypot((x - X) / 13, (y - Y - o) / 6.5), 0, 1))
        for _ in range(9): a, b = X + r.normal() * 5, Y + r.normal() * 2.4; [g.put(a + i, b + k, TX[c]) for i, k, c in ((0, 0, 2), (1, 0, 1), (0, 1, 1), (1, 1, 0), (0, -1, 3))]
    hs = np.floor(hot * 4) / 4; g.rgb = g.rgb * (1 - hs[..., None] * .5) + TX[1] * hs[..., None] * .5
    # the walk: planks laid across, each a little out of line, worn light in the middle
    row = 0; side = {}
    while row < HGT:
        hgt = int(r.integers(5, 8)); hgt = min(hgt, HGT - row); hgt = HGT - row if HGT - row - hgt < 4 else hgt; a, b = int(r.integers(-3, 4)), int(r.integers(-3, 4)); cx = CX + round(3 * math.sin(row * 2 * math.pi / HGT * 2)); broke = r.random() < .1; tilt = r.uniform(-.03, .03); cut = int(r.integers(8, 22)) if broke else 0; bs = 1 if r.random() < .5 else -1
        for X in range(cx - ROAD - 1 + a, cx + ROAD + 2 + b):
            if broke and ((X - cx) * bs > ROAD - cut + (X * 7 % 5)): continue
            for j in range(hgt):
                Y = row + j + round((X - cx) * tilt); u = 1 - abs(X - cx) / (ROAD + 2)
                k = 1.9 + u * 1.6 + (j == 0) * 1.0 - (j == hgt - 2) * .7 + (math.sin(X * .19 + row * 1.7) * .6 + math.sin(X * .47 + row) * .35) * (1 if (j + row) % 3 else .3)
                if j == hgt - 1: g.put(X, Y, SH * .5 + WD[0] * .5); continue
                g.put(X, Y, WD[int(np.clip(round(k), 1, 5))])
        for s in (-1, 1): X = cx + s * (ROAD - 5); g.put(X, row + 1, WD[0]); g.put(X + 1, row + 1, WD[1])
        if r.random() < .24: X = cx + int(r.integers(-ROAD, ROAD - 6)); [g.put(X + i, row + j, GR[2 if j else 3]) for i in range(int(r.integers(4, 10))) for j in range(2) if r.random() < .8]
        row += hgt
    for i in range(16):   # posts with a rope between them
        Y = 14 + i * 40; cx = CX + round(3 * math.sin(Y * 2 * math.pi / HGT * 2))
        for s in (-1, 1):
            X = cx + s * (ROAD + 4)
            for k in range(41): t = k / 40; g.put(X + s * round(3 * math.sin(t * math.pi)), Y + k, hx('b49a6a')); g.put(X + s * round(3 * math.sin(t * math.pi)) + 1, Y + k, hx('4a3a34'))
            for a in range(-2, 4):
                for b in range(-9, 4): g.put(X + a, Y + b, WD[4 if b < -7 else 3 if a < 0 else 2 if a < 2 else 0] if a < 3 or b > -7 else SW[0])
    g.shine = glowmap([(hot * .95, hx('9aff4a')), ((weed & (n.fbm(W, HGT, 4, 1) > .86)) * .5, hx('d8ff8a'))])
    S = {}
    def pool(cv, cx, cy, rx, ry):   # still water round a foot
        for J in range(int(-ry) - 2, int(ry) + 3):
            for I in range(int(-rx) - 2, int(rx) + 3):
                X, Y = int(cx + I), int(cy + J)
                if not (0 <= X < cv.w and 0 <= Y < cv.h) or cv.a[Y, X, 3] > 0: continue
                v = math.hypot(I / rx, J / ry)
                if v <= 1: cv.a[Y, X, :3] = SW[4] if .84 < v and J < ry * .4 else SW[0]; cv.a[Y, X, 3] = 210 if v > .84 else 150
    def mangrove(cv, q, fx, fy, h, lean, R):   # a tree on legs, its crown heavy with moss
        for s, L in ((-1, 26), (1, 24), (-1, 14), (1, 12), (0, 8)):
            for i in range(34):
                t = i / 33; X = fx + s * L * t ** .8 + lean * .1; Y = fy - 26 + 28 * t ** 1.5 - 5 * math.sin(t * math.pi) * abs(s); w = 2 if t < .7 else 1; [cv.px(X + z, Y, BK[4 if z == -w else 1 if z == w else 3]) for z in range(-w, w + 1)]; cv.px(X - 1, Y + 1, BK[1])
        trunk(cv, q, fx, fy - 22, 14, h, BK, lean, 0, hole=h > 62)
        for a, L in ((-2.6, 26), (-.5, 28), (-2.0, 20), (-1.1, 18)):
            X, Y = fx + lean, fy - 20 - h
            for i in range(L): X += math.cos(a); Y += math.sin(a) * .7; a += math.sin(i * .4) * .06; w = max(1, 3 - i // 9); [cv.px(X, Y + z, BK[4 if z == -w else 1 if z == w else 3]) for z in range(-w, w + 1)]
        for ax, ay, rx, ry in ((-24, -16, 21, 10), (24, -14, 22, 10), (0, -26, 27, 13)):
            for _ in range(int(rx * .8)): X = fx + lean + ax + q.uniform(-rx, rx); L = q.uniform(8, 26); [cv.px(X + math.sin(z * .2) * .8, fy - 20 - h + ay + ry * .5 + z, R[int(np.clip(3 - z / L * 3, 0, 4))]) for z in range(int(L)) if z % 6]
            crown(cv, q, fx + lean + ax, fy - 20 - h + ay, rx, ry, R, int(rx * .95), (4.2, 7))
        for z in range(4): shroom(cv, fx + q.uniform(-7, 5), fy - 24 - q.uniform(0, h * .5), 2, 6, ramp('2f7a2e 63bf3a a9f04a e9ffa8'), BN)
        pool(cv, fx, fy + 1, 38, 9)
    for k, (h, l, R) in enumerate(((66, -7, ramp('142c30 1d4438 2d6040 477f48 72a552 a8cc64')), (52, 8, ramp('241738 38255a 553a80 7a56a8 a67fd0 d0b0ee')), (74, 5, ramp('12262e 1a3c38 28584a 3f7a56 62a064 94c474')))): q = np.random.default_rng(900 + k); cv = Canvas(136, 150); mangrove(cv, q, 68, 134, h, l, R); S[f'e{k}'] = feet(cv, 68, 134)
    q = np.random.default_rng(910); cv = Canvas(110, 124); fx, fy = 55, 110   # a dead tree with lamps of fungus
    bare(cv, q, fx, fy - 4, -math.pi / 2 - .1, 32, 5, BK[1:5], TX[1:], 0); [bare(cv, q, fx + X, fy - 2, a, 11, 2.6, BK[1:5], None, 4) for X, a in ((-3, -math.pi * .95), (3, -.12))]
    for X, Y, w in ((-4, 20, 9), (4, 32, 8), (-5, 42, 7)): shroom(cv, fx + X, fy - Y, 2, w, VI[1:], BN)
    halo(cv, fx, fy - 30, 20, VI[3], 60); pool(cv, fx, fy, 28, 7); S['e3'] = feet(cv, fx, fy)
    q = np.random.default_rng(911); cv = Canvas(96, 78); fx, fy = 48, 66   # flowers that bite
    for X, h, a, rr in ((-24, 26, -.35, 10), (22, 32, .3, 12), (0, 44, .05, 14)):
        for i in range(h): t = i / h; px_, py_ = fx + X + math.sin(t * 2.4) * 7 * (1 if a > 0 else -1), fy - i; [cv.px(px_ + z, py_, GR[4 if z < 0 else 2 if z == 0 else 1]) for z in (-1, 0, 1)]; (leafstroke(cv, px_, py_, math.pi if i % 2 else 0, 8, GR, 2) if i % 9 == 4 else None)
        hx_, hy = px_, fy - h - rr * .4
        for J in range(int(-rr), int(rr) + 1):
            for I in range(int(-rr * 1.15), int(rr * 1.15) + 1):
                v = (I / (rr * 1.15)) ** 2 + (J / (rr * .82)) ** 2
                if v > 1: continue
                mouth = abs(J - rr * .08 - abs(I) * .22) < rr * .3 * math.sqrt(max(0, 1 - (I / rr) ** 2)); teeth = mouth and abs(abs(J - rr * .08 - abs(I) * .22) - rr * .24) < 1.4 and (int(I + 40) % 3 == 0)
                k = 2.6 - I / rr * .8 - J / rr * 1.1; cv.px(hx_ + I, hy + J, BN[3] if teeth else hx('3a0f2c') if mouth else VI[int(np.clip(round(k), 0, 4))])
        for I, J in ((-rr * .55, -rr * .4), (rr * .1, -rr * .55), (rr * .55, -rr * .2)): cv.px(hx_ + I, hy + J, TX[2]); cv.px(hx_ + I + 1, hy + J, TX[1])
    [grass(cv, q, fx + z, fy + 2, GR[1:], 6, 9) for z in (-34, -12, 12, 34)]; pool(cv, fx, fy, 38, 7); S['e4'] = feet(cv, fx, fy)
    cv = Canvas(94, 96); fx, fy = 47, 84; q = np.random.default_rng(912); RF = ramp('2a2430 453a3e 67564a 8a765a b09c70')   # a hut on stilts, its lamp lit
    for X in (-26, -10, 9, 25): [cv.px(fx + X + z, fy - i, WD[(3, 2, 0)[z]]) for i in range(30) for z in range(3)]
    for a in range(-32, 33): [cv.px(fx + a, fy - 30 + z, WD[4 if z == 0 else 2 if z < 3 else 0]) for z in range(4)]
    for b in range(22): [cv.px(fx - 25 + a, fy - 52 + b, WD[int(np.clip(3 - a / 50 * 2 - (a % 6 == 5) * 1.3 - (b < 3), 0, 4))]) for a in range(50)]
    for b in range(11): [cv.px(fx - 17 + a, fy - 47 + b, (hx('b8ff5a') if (a - 5) ** 2 + (b - 5) ** 2 < 14 else hx('63bf3a')) if a % 5 and b % 5 else WD[0]) for a in range(11)]
    for b in range(18): [cv.px(fx + 4 + a, fy - 48 + b, hx('120e1a') if a not in (0, 10) and b else WD[4]) for a in range(11)]
    for b in range(26):
        t = b / 25; hw = 6 + 30 * t ** 1.15; [cv.px(fx + a, fy - 76 + b + (abs(a) > hw - 4) * 1, RF[int(np.clip(round(2.9 - a / hw * 1.1 + math.sin(a * 1.4 + b * .5) * .8 - (b % 6 == 5) * 1.1), 0, 4))]) for a in range(int(-hw), int(hw) + 1) if b < 24 or (a * 7) % 3]
    paint_ = [cv.px(fx + a, fy - 78 + b, RF[3 if a < 0 else 1]) for a in range(-7, 8) for b in range(3)]; [cv.px(fx - 8 + z, fy - 78 - z, WD[3]) for z in range(-3, 7)]; [cv.px(fx + 8 - z, fy - 78 - z, WD[2]) for z in range(-3, 7)]
    cv.rows(fx + 29, fy - 50, ['..k..', '.ggg.', 'gGlGg', 'gGlGg', '.ggg.', '..k..'], {'k': WD[1], 'g': TX[1], 'G': TX[2], 'l': TX[3]}); [cv.px(fx + 31, fy - 51 - z, WD[2]) for z in range(4)]; [cv.px(fx - 2 + (z % 2), fy - 28 + z, WD[3]) for z in range(28)]; [cv.px(fx - 5 + a, fy - 26 + z * 5, WD[4]) for a in range(8) for z in range(5)]
    for X, Y in ((-30, 4), (-22, 9)): cv.rows(fx + X - 2, fy - 29 + Y, ['.b.', 'bbb', 'bkb', '.b.'], {'b': BN[2], 'k': SH})
    halo(cv, fx + 31, fy - 47, 14, TX[2], 60); pool(cv, fx, fy, 38, 7); S['hut'] = feet(cv, fx + 8, fy)
    cv = Canvas(76, 70); torii(cv, 13, 58, 46, 42, ramp('2c1a24 4c2a30 6d3c3c 8c5650')); q = np.random.default_rng(913)
    for _ in range(26): X = int(q.integers(8, 66)); ys = np.nonzero(cv.a[:, X, 3] > 200)[0]; (([cv.px(X, ys[0] + z, GR[2 + (z < 2)]) for z in range(int(q.integers(2, 9)))]) if len(ys) else None)
    [pool(cv, X, 58, 8, 3) for X in (16, 57)]; S['gate'] = feet(cv, 36, 58)
    cv = Canvas(50, 54); fx, fy = 25, 44   # a cauldron nobody watches
    for J in range(-10, 11):
        for I in range(-14, 15):
            if (I / 14) ** 2 + (J / 10.5) ** 2 <= 1 and J > -7: k = 2.6 - (I + 14) / 28 * 2.6 + (J < -4) * .6; cv.px(fx + I, fy - 11 + J, ramp('15141f 252534 3a3b50 5a5d78 8288a8')[int(np.clip(round(k), 0, 4))])
    for I in range(-13, 14): [cv.px(fx + I, fy - 19 + z, hx('5a5d78') if z == 0 else TX[int(np.clip(1.4 + math.sin(I * .8) * .8 + (z == 1), 0, 3))] if abs(I) < 12 else hx('3a3b50')) for z in range(3)]
    for I, J, c in ((-6, -23, 2), (3, -26, 1), (7, -22, 2), (-1, -31, 1), (-4, -35, 0)): [cv.px(fx + I + a, fy + J + b, TX[min(3, c + (a + b == 0))]) for a in range(3) for b in range(3) if (a, b) not in ((0, 0), (2, 2), (0, 2), (2, 0))]
    for I in (-9, 8): [cv.px(fx + I + z, fy - 2 + b, hx('252534')) for z in range(3) for b in range(5)]
    [cv.px(fx + a, fy + 2 + (a % 3 == 0), hx(('ff9a35', 'e25a24', 'ffd267')[a % 3])) for a in range(-6, 7)]; halo(cv, fx, fy - 20, 22, TX[1], 84); cv.shadow(fx, fy + 1, 18, 5, SH, 150); S['pot'] = feet(cv, fx, fy)
    cv = Canvas(64, 44); fx, fy = 32, 34   # what is left of something big
    cv.rows(fx - 17, fy - 23, ['.......hhhhhhhhh........', '....hhhhbbbbbbbbbh......', '..hhhbbbbbbbbbbbbbbm....', '.hhbbbbbbbbbbbbbbbbbmm..', '.hbbbbbbbbbbbbbbbbbbmmm.', 'hhbbbkkkkbbbbkkkkbbbbmmm', 'hbbbkkkkkkbbkkkkkkbbbmmd', 'hbbbkkGkkkbbkkGkkkbbbmmd', 'hbbbkkkkkkbbkkkkkkbbbmmd', '.bbbbkkkkbkkbkkkkbbbmmmd', '.bbbbbbbbkkkkbbbbbbbmmd.', '..bbbbbbbbbbbbbbbbbmmmd.', '...mbbbkbbkbbkbbkbmmdd..', '....mbbkbbkbbkbbkbmmd...', '....mbbkbbkbbkbbkbmd....', '.....mmkmmkmmkmmkmd.....'], {'h': BN[3], 'b': BN[2], 'm': BN[1], 'd': BN[0], 'k': SH, 'G': TX[2]}); q = np.random.default_rng(914); [grass(cv, q, fx + z, fy + 1, GR[1:], 5, 8) for z in (-20, -4, 16)]; pool(cv, fx, fy - 2, 25, 6); S['skull'] = feet(cv, fx, fy)
    for k in range(6):
        q = np.random.default_rng(920 + k); cv = Canvas(36, 36); fy = 29
        if k in (0, 1):   # cattails
            for z in range(5 - k): X = 10 + z * 4 + q.uniform(-1, 1); h = q.uniform(12, 20); [cv.px(X + i * .08, fy - i, GR[2 if i < h * .5 else 3]) for i in range(int(h))]; [cv.px(X + h * .08 + a, fy - h + b, hx('7a4a34') if a == 0 else hx('4a2c28')) for a in (0, 1) for b in range(6)]
            grass(cv, q, 17, fy, GR[1:], 6, 9); pool(cv, 17, fy, 11, 4)
        elif k == 2: shroom(cv, 14, fy, 8, 11, VI[1:], BN); shroom(cv, 22, fy + 1, 5, 7, VI[1:], BN); halo(cv, 16, fy - 10, 13, VI[3], 60); cv.shadow(18, fy, 11, 4, SH, 120)
        elif k == 3: [cv.px(17 + I, fy - 3 + J, GR[4 if J < 0 else 3]) for I in range(-9, 10) for J in range(-3, 4) if (I / 9.4) ** 2 + (J / 3.6) ** 2 <= 1 and not (I > 2 and abs(J) < 1)]; cv.rows(12, fy - 11, ['...l...', '.v.l.v.', 'lvvlvvl', '.lvvvl.', '..lyl..'], {'v': VI[2], 'l': VI[4], 'y': hx('ffd36b')}); pool(cv, 17, fy - 2, 11, 4)
        elif k == 4: [cv.px(11 + a, fy - z, BK[4 if a < 3 else 3 if a < 9 else 1] if z < 9 else (BN[1] if (a - 6) ** 2 / 36 + (z - 10) ** 2 / 4 < .4 else BK[4])) for a in range(13) for z in range(12) if not (z > 9 and a in (0, 12))]; shroom(cv, 24, fy - 3, 2, 5, TX, BN); pool(cv, 17, fy, 11, 4)
        else: rock(cv, q, 17, fy, 18, 11, ramp('232a34 343f48 4c5a5c 6b7a70 8c9a84'), GR[2:]); pool(cv, 17, fy, 12, 4)
        S[f's{k}'] = feet(cv, 17, fy)
    return g, S, dict(edge=['e0', 'e3', 'e1', 'e4', 'e2'], rare=['hut', 'pot', 'skull', 'gate', 'pot'], small=['s0', 's1', 's2', 's3', 's4', 's5'], gap=[50, 74], sway=['e0', 'e1', 'e2', 'e4'], lights={'hut': [[23, 47, 30], [-20, 42, 26]], 'pot': [[0, 20, 34]], 'e3': [[0, 32, 26]], 's2': [[-2, 11, 18]]})


# ================================================================ Bulut Tapınağı: a marble way over a sea of clouds, islands that float
def sky():
    import build_village as V
    SK = ramp('2a5fae 3f7fcb 63a3e2 93c7f1 c4e3f8'); CL = ramp('8fa6d8 b3c0e6 d3d4f0 ebe6f6 faf4f8 ffffff'); MA = ramp('8287ab a7abc6 c6c8d8 dfdfe5 f1efec fffdf6'); GO = ramp('7d5220 b9862e e8b84a ffe08a fff6c8'); GR = ramp('1f5f56 2f7f5e 4ba062 7cc26c b4de7e'); ST = ramp('4c4a72 6b6a92 908fb0 b6b4c9 dcd9e2'); BK = ramp('3a2838 593e4a 7d5a58 a37e6c c8a68a'); SH = hx('3a4f92'); PN = ramp('16484e 1f6660 35896a 62b074 a5d684')
    g = Ground(103); n = g.n; r = g.r; m = road_mask(n, W, HGT, ROAD + 1, 0.01); y, x = np.mgrid[0:HGT, 0:W]; far = np.clip((np.abs(x + .5 - CX) - 34) / 62, 0, 1)
    # the open sky deep below, then clouds in three layers, each lit from the upper left
    t0 = calm(np.floor(1.2 + (n.fbm(W, HGT, 70, 2) - .5) * 2.6 + (1 - far) * 1.0).astype(int), 1); g.rgb = paint(np.clip(t0, 0, 4), SK)
    def bank(cell, cut, lift, lo, soft):
        v = n.fbm(W, HGT, cell, 3, .62); on = v > cut; lit = (v - np.roll(np.roll(v, 3, 0), 2, 1)) * 26; k = calm(np.floor(lo + (v - cut) * lift - np.clip(-lit, -1.1, 1.2)).astype(int), 2); q = on & (m < 0); g.rgb[q] = paint(np.clip(k, 0, 5), CL)[q]
        edge = on & ~np.roll(on, 1, 0) & (m < 0); g.rgb[edge] = CL[5]; under = ~on & np.roll(on, 1, 0) & (m < 0); g.rgb[under] = g.rgb[under] * .55 + CL[0] * .45
    bank(66, .5, 6, 1.1, 0); bank(42, .62, 7, 2.2, 0); bank(26, .76, 9, 3.2, 0)
    # the way: wide slabs of marble, a line of gold along both sides
    row = 0; T = np.zeros((HGT, W), int); J = np.zeros((HGT, W), bool); k = 0
    while row < HGT:
        h = 20; cut = [CX - 11, CX + 12] if k % 2 else [CX + 1]
        for Y in range(row, row + h):
            J[Y, :] |= Y == row + h - 1
            for c in cut: J[Y, c] = True
        for a, b in zip([0] + cut, cut + [W]): T[row:row + h, a:b] = int(r.integers(0, 3)) - 1
        row += h; k += 1
    c = np.clip(m / ROAD, 0, 1); vein = np.abs(n.fbm(W, HGT, 40, 3) - .5) < .012; t = np.floor(2.7 + c * 1.5 + T * .38 + (n.fbm(W, HGT, 24, 3) - .5) * 1.3).astype(int); t = bevel(t, J); road = paint(np.clip(t, 1, 5), MA); road[J] = (MA[1] * .55 + MA[2] * .45); road[vein & ~J] = MA[2]; g.rgb[m > 0] = road[m > 0]
    for lim0, lim1, C in ((-1.5, 0, MA[1]), (0, 2, MA[4]), (2, 3, GO[1]), (3, 5, GO[2]), (5, 6, GO[1]), (6, 7, MA[1])): q = (m > lim0) & (m <= lim1); g.rgb[q] = C
    g.rgb[(m > 3) & (m <= 5) & ((y % 20) < 2)] = GO[4]; left = (x < CX) & (m > 3) & (m <= 4); g.rgb[left] = GO[3]
    for Y in range(10, HGT, 80):   # a sun of gold set into the way
        for b in range(-6, 7):
            for a in range(-6, 7):
                d = math.hypot(a, b)
                if d < 2.4 or 3.4 < d < 4.6 or (4.6 <= d < 6.6 and (round(math.atan2(b, a) / math.pi * 4 * 2) % 2 == 0)): g.put(CX + a, Y + b, mix(GO[3 if a + b < 0 else 2], MA[4], .42))
    for Y in range(0, HGT):   # what the way stands on: its thick edge, then its shadow on the clouds
        for s in (1,):
            for a in range(1, 9): X = int(np.argmax(m[Y, CX:] <= -1.5)) + CX + a - 1; g.rgb[Y, min(W - 1, X)] = g.rgb[Y, min(W - 1, X)] * .7 + SH * .3
    wisp = n.fbm(W, HGT, 26, 3, .5) > .72; w2 = wisp & (np.abs(m) < 9); g.rgb[w2] = g.rgb[w2] * .35 + CL[5] * .65   # clouds that creep over the edge
    for X, Y in g.spots(70, lambda a, b: m[b, a] > 8): g.put(X, Y, hx('f7b8cc')); g.put(X + 1, Y, hx('e58ba8'))
    g.shine = glowmap([(((m > 2) & (m <= 6) & (n.fbm(W, HGT, 30, 2) > .5)) * .7, hx('fff0a8')), ((n.fbm(W, HGT, 6, 1) > .93) * (m < -4) * .8, hx('ffffff'))])
    S = {}
    def puff(cv, q, cx, cy, w, h, over=False):   # a cloud under or in front of a thing
        C2 = Canvas(cv.w, cv.h); crown(C2, q, cx, cy, w, h, CL[1:], int(w * .8), (4.4, 7.4))
        for J_ in range(cv.h):
            for I in range(cv.w):
                if C2.a[J_, I, 3] > 0 and (over or cv.a[J_, I, 3] == 0): cv.a[J_, I] = C2.a[J_, I]
    def island(cv, q, fx, fy, w, dep, top=GR):   # a piece of land torn out of the ground, roots and rock below
        hw = w / 2
        for I in range(int(-hw), int(hw) + 1):
            u = I / hw; cap = 7 * math.sqrt(max(0, 1 - u * u)); jag = abs(math.sin(I * .33 + 1.1)) * 5 + abs(math.sin(I * .71)) * 4; bot = dep * (1 - abs(u) ** 1.5) - jag * (1 - abs(u))
            for J_ in range(int(-cap), int(cap + bot) + 1):
                if J_ < cap - 1: k = 2.9 - u * .8 - (J_ + cap) / (2 * cap + 1) * 1.0 + math.sin(I * .8 + J_ * 1.7) * .45; col = top[int(np.clip(round(k), 0, 4))]
                elif J_ < cap + 2: col = top[1 if (I * 7) % 3 else 0]
                else: k = 2.9 - u * 1.5 - (J_ - cap) / max(6, bot) * 1.5 + (math.sin(I * .55) > .6) * .8 - (math.sin(I * .55) < -.75) * .9 + ((J_ + int(3 * math.sin(I * .2))) % 7 == 0) * -.7; col = ST[int(np.clip(round(k), 0, 4))]
                cv.px(fx + I, fy + J_, col)
        for _ in range(int(w / 6)): I = q.uniform(-hw * .8, hw * .8); [cv.px(fx + I + math.sin(z * .5), fy + 7 * math.sqrt(max(0, 1 - (I / hw) ** 2)) + 2 + z, top[1 if z < 4 else 0]) for z in range(int(q.integers(4, 13)))]
    def cloudpine(cv, q, x, y, h, lean):
        X = x; pts = []
        for i in range(int(h)):
            t = i / h; X = x + lean * math.sin(t * 2.4) + 1.6 * math.sin(t * 8); th = max(1, round(3 * (1 - t * .6))); [cv.px(X + z, y - i, BK[4 if z == -th else 1 if z == th else 3]) for z in range(-th, th + 1)]
            if t > .4 and i % 8 == 0: pts.append((X, y - i, t))
        for X, Y, t in pts + [(X, y - h - 1, 1)]: s = 1 if q.random() < .5 else -1; crown(cv, q, X + s * (11 - 9 * t), Y, 12 - 3 * t, 4, PN, 9, (3, 4.6))
    q = np.random.default_rng(1000); cv = Canvas(122, 158); fx, fy = 61, 92; island(cv, q, fx, fy, 92, 46); cloudpine(cv, q, fx - 16, fy - 2, 44, 10); cloudpine(cv, q, fx + 24, fy, 30, -7); rock(cv, q, fx + 6, fy + 3, 16, 11, ST, GR[1:]); lantern(cv, fx + 4, fy + 5, ramp('6b6a92 9a99ba c0bed2 dedce6 f6f4f2')) if False else None; [grass(cv, q, fx + z, fy + 4, GR[1:], 5, 6) for z in (-34, -4, 34)]; puff(cv, q, fx - 34, fy + 20, 20, 6, True); puff(cv, q, fx + 30, fy + 30, 22, 7, True); S['e0'] = feet(cv, fx, fy + 16)
    q = np.random.default_rng(1001); cv = Canvas(122, 170); fx, fy = 61, 104; island(cv, q, fx, fy, 84, 44); V.pagoda(cv, fx - 4, fy + 2, 3, 46, ramp('6e2430 a63640 d44c50 f08070 ffc2a0'), 10); crown(cv, q, fx + 28, fy - 14, 12, 8, PK, 12, (3.4, 5.4)); [cv.px(fx + 28 + z, fy - 6 + i, BK[3 if z == 0 else 1]) for i in range(8) for z in (0, 1)]; puff(cv, q, fx - 32, fy + 22, 18, 6, True); puff(cv, q, fx + 26, fy + 26, 24, 7, True); S['e1'] = feet(cv, fx, fy + 16)
    q = np.random.default_rng(1002); cv = Canvas(122, 156); fx, fy = 61, 92; island(cv, q, fx, fy, 88, 40); trunk(cv, q, fx - 6, fy + 1, 11, 34, BK, 5, 4)
    for ax, ay, rx, ry in ((-20, -40, 19, 10), (18, -38, 19, 10), (0, -52, 23, 12)): crown(cv, q, fx + ax, fy + ay, rx, ry, PK, int(rx * .95), (4.2, 6.8))
    for i in range(34): [cv.px(fx + 30 + z + math.sin(i * .5 + z) * .6, fy + 6 + i, CL[int(np.clip(5 - i / 34 * 2 - (z == 3), 2, 5))]) for z in range(4)]   # water that falls into the clouds
    petals(cv, q, fx, fy, 30, 5, 40, PK); puff(cv, q, fx - 28, fy + 22, 22, 6, True); puff(cv, q, fx + 32, fy + 38, 16, 5, True); S['e2'] = feet(cv, fx, fy + 16)
    q = np.random.default_rng(1003); cv = Canvas(104, 90); fx, fy = 52, 70; puff(cv, q, fx, fy - 14, 40, 18); puff(cv, q, fx - 20, fy - 28, 18, 11, True); puff(cv, q, fx + 14, fy - 34, 22, 13, True); puff(cv, q, fx, fy - 4, 44, 9, True); S['e3'] = feet(cv, fx, fy)
    cv = Canvas(58, 104); fx, fy = 22, 92   # carp that swim in the wind
    for i in range(78): cv.px(fx, fy - i, MA[4]); cv.px(fx + 1, fy - i, MA[1])
    [cv.px(fx + a, fy - 80 + b, GO[3 if a < 1 else 1]) for a in range(-1, 3) for b in range(-1, 3)]
    for yy, C, L in ((-72, ramp('1c2a5a 2f4a8c 5a80cc a8c8f0'), 32), (-55, ramp('7a1f2a c0343c ea5c50 ffb09a'), 28), (-40, ramp('8a5a1e d0902e f5c050 ffe8a8'), 23)):
        for i in range(L):
            t = i / L; hw = 4.6 * (1 - t * .45) if t < .8 else 2.6 + (t - .8) * 16; Yc = yy + 5 * t + 2.2 * math.sin(t * 5)
            for b in range(int(-hw), int(hw) + 1):
                if t > .86 and abs(b) < (t - .86) * 22: continue
                k = 2 - (b > hw * .3) + (b < -hw * .4) - ((i + abs(b)) % 5 == 0 and .2 < t < .8); cv.px(fx + 2 + i, fy + Yc + b, C[int(np.clip(k, 0, 3))])
        cv.rows(fx + 4, fy + yy - 3, ['www', 'wkw', 'www'], {'w': hx('ffffff'), 'k': hx('1a1a2e')})
    q = np.random.default_rng(1004); puff(cv, q, fx + 2, fy + 2, 16, 5, True); S['koi'] = feet(cv, fx, fy)
    cv = Canvas(78, 82); fx, fy = 39, 66; torii(cv, 14, fy, 50, 54, ramp('a07a2a d9a83e ffdb7a fff6cc')); q = np.random.default_rng(1005); puff(cv, q, 18, fy + 3, 13, 5, True); puff(cv, q, 60, fy + 3, 13, 5, True); S['gate'] = feet(cv, fx, fy)
    cv = Canvas(56, 62); fx, fy = 28, 50   # a great bell in its frame
    for X in (fx - 20, fx + 17): [cv.px(X + z, fy - i, BK[(4, 3, 1)[z]]) for i in range(34) for z in range(3)]
    V.roof(cv, fx, fy - 44, 22, 52, 9, ramp('2c5a62 3c7c7c 58a294 8accb4 c8f0dc'), 3); [cv.px(fx + a, fy - 32 + z, BK[3 if z == 0 else 1]) for a in range(-18, 19) for z in range(2)]
    for b in range(21):
        hw = 6 + (b / 20) ** 2.2 * 4 + (b > 18); [cv.px(fx + a, fy - 29 + b, GO[int(np.clip(round(2.7 - a / hw * 1.4 - (b in (5, 6, 15)) * 1.2), 0, 4))]) for a in range(int(-hw), int(hw) + 1)]
    q = np.random.default_rng(1006); [cv.px(fx + a, fy + 1 + b, MA[4 if b == 0 else 2]) for a in range(-24, 25) for b in range(4)]; puff(cv, q, fx, fy + 6, 24, 4, True); S['bell'] = feet(cv, fx, fy)
    cv = Canvas(50, 56); fx, fy = 25, 44   # a lion of stone keeps the way
    cv.rows(fx - 13, fy - 34, ['.....hhhhh...............', '...hhhbbbbhh.............', '..hbbhbbhbbbh......hh....', '.hbbbbbbbbbbbh....hbbh...', '.hbkkbbkkbbbmh....bbmb...', 'hbbkgbbkgbbbmm...hbmmb...', 'hbbbbbbbbbbbmm...bbmb....', 'hbbbkkbbbbbmmd..hbbm.....', '.hwkwkwkwbbmmd..bbm......', '.hbkkkkkbbmmmmhhbbm......', '..hbbbbbbmmmmbbbbbmh.....', '...hbbbbmmmbbbbbbbbmm....', '...hbbbbmbbbbbbbbbbmmd...', '...bbbbbbbbbbbbbbbbmmd...', '...bbbmbbbbbbbbbbbmmmd...', '...bbbmbbbmmbbbbbmmmmd...', '...bbbm.bbm.bbbmmbbmmd...', '...bbbm.bbm.bbbm.bbmmd...', '..hbbbmhbbm.hbbmhbbbmd...', '..bbbmmbbmm.bbmmbbbmmd...'], {'h': ST[4], 'b': ST[3], 'm': ST[2], 'd': ST[1], 'k': hx('2e2c52'), 'g': GO[3], 'w': hx('ffffff')})
    [cv.px(fx - 14 + a, fy - 14 + b, ST[int(np.clip((4 if b < 2 else 3) - (a > 20) - (b > 9), 0, 4))]) for a in range(27) for b in range(13)]; [cv.px(fx - 14 + a, fy - 10, GO[2 if a < 18 else 1]) for a in range(27)]; q = np.random.default_rng(1007); puff(cv, q, fx, fy + 2, 18, 4, True); S['lion'] = feet(cv, fx, fy)
    cv = Canvas(40, 52); lantern(cv, 20, 40, ST, 'ffd36b'); halo(cv, 20, 17, 16, hx('fff0b0'), 84); puff(cv, np.random.default_rng(1008), 20, 43, 12, 4, True); S['lantern'] = feet(cv, 20, 40)
    for k in range(6):
        q = np.random.default_rng(1020 + k); cv = Canvas(44, 34); fy = 26
        if k < 3: puff(cv, q, 21, fy - 5, (15, 11, 8)[k], (6, 5, 4)[k])
        elif k == 3: island(cv, q, 21, fy - 14, 26, 14); grass(cv, q, 21, fy - 14, GR[1:], 6, 7); [cv.px(X, fy - 18, C) for X, C in ((14, PK[3]), (20, hx('fff4c8')), (27, PK[3]))]
        elif k == 4: island(cv, q, 21, fy - 14, 24, 12); [shard(cv, 21 + X, fy - 14, w, h, ramp('8a6a1e c89a32 f0c85a ffe9a0 fffbe0 ffffff'), l) for X, w, h, l in ((-4, 4, 8, -1), (4, 4, 10, 1), (0, 5, 14, 0))]
        else: puff(cv, q, 21, fy - 3, 13, 5); [cv.px(17 + a, fy - 13 + b, PK[3 + (a + b) % 2]) for a, b in ((0, 0), (3, 2), (6, -1), (9, 2))]
        S[f's{k}'] = feet(cv, 21, fy - 4)
    return g, S, dict(edge=['e0', 'e3', 'e1', 'e2'], rare=['koi', 'gate', 'lion', 'bell', 'lantern', 'koi'], small=['s0', 's1', 's2', 's3', 's4', 's5'], gap=[66, 92], lights={'lantern': [[0, 23, 28]]}, drift=1)


REGIONS = {'blossom': blossom, 'coast': coast, 'town': town, 'swamp': swamp, 'sky': sky}

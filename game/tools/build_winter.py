# The New Year event's winter (features/newyear.js): snow for the lands and the village as see-through pictures that are laid
# over the ordinary ones while the event runs, and a sheet of its own with what stands by the road and on the event's page.
#   assets/world/<land>_snow.png    what lies on the trees, stones and roofs of <land>.png, at the same places
#   assets/world/<land>_fall.png    what lies on the ground of <land>_ground.png
#   assets/world/newyear.png        kadomatsu, mochi, snowman, lamps, bundles; the bell, its house and its beam
#   py tools/build_winter.py [--preview folder]      after build_world.py and build_village.py (it adds itself to assets/world.js)
import json, math, os, sys
import numpy as np
from PIL import Image
import build_world as B
import build_village as V
from build_world import Canvas, Noise, calm, hx, ramp, crown, pine, bamboo
from figure import Fig
G, OUT, W, HGT, CX = B.G, B.OUT, B.W, B.HGT, B.CX; S_, C_, PI = math.sin, math.cos, math.pi
SNOW = {'': ramp('86a0cd aec4e5 d0dff2 e9f1fa ffffff'), 'grass': ramp('5d84a8 84a8c6 aac7dc cee1ec eef7f8'), 'town': ramp('4b568f 6d7db6 93a4d1 b8c7e7 dde8f7'), 'ash': ramp('6b6680 8f8a9f b2adbf d1ccd8 ebe8ee'),
        'sand': ramp('a48bb0 c9b2c8 e4d4de f5ecee fffbf6'), 'swamp': ramp('6d98a0 97bcb9 bddacf dceee2 f6fff6'), 'coast': ramp('9fbbd8 c6daea e3eef4 f6faf9 ffffff')}
LANDS = ('forest', 'blossom', 'grass', 'coast', 'sand', 'town', 'swamp', 'ash')   # the Ice Pass and the clouds are white already

# every roof remembers where it was laid
_roof = V.roof
def roof(cv, cx, y, top, wide, h, R, curl=3, ridge=True): _roof(cv, cx, y, top, wide, h, R, curl, ridge); cv.roofs = getattr(cv, 'roofs', []) + [(cx, y, top, wide, h, curl, ridge)]
V.roof = roof


def smooth(r, w, h, cell):   # soft noise 0..1 for a picture that does not repeat
    gw, gh = max(2, int(w / cell) + 2), max(2, int(h / cell) + 2); g = r.random((gh, gw)); y, x = np.mgrid[0:h, 0:w]; fx, fy = x / cell, y / cell; ix, iy = fx.astype(int), fy.astype(int); a, b = fx - ix, fy - iy; a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
    return (g[iy, ix] * (1 - a) + g[iy, ix + 1] * a) * (1 - b) + (g[iy + 1, ix] * (1 - a) + g[iy + 1, ix + 1] * a) * b


def settle(cv, seed, R, amount=1.0):   # snow on everything that looks up: outer tops, the lit tops of tufts and ledges, whole roofs
    r = np.random.default_rng(seed); h, w = cv.h, cv.w; A = cv.a[..., 3] > 200; L = cv.a[..., :3] @ np.array((.3, .59, .11)); out = np.zeros((h, w, 4)); ys = np.nonzero(A.any(1))[0]
    if not len(ys): return out
    y0, y1 = ys[0], ys[-1]; up = lambda m, k: np.vstack([np.zeros((k, w), m.dtype), m[:-k]]); n1, n2 = smooth(r, w, h, 5), smooth(r, w, h, 13)
    top = A & ~up(A, 1) & ~up(A, 2); ledge = A & up(A, 1) & (L - up(L, 1) > 13) & (L - up(L, 2) > 17); y = np.arange(h)[:, None]; k = 1.12 - .85 * (y - y0) / max(1, y1 - y0); on = (top & (n1 < .35 + k * .8)) | (ledge & (n1 * .5 + n2 * .5 < .2 + k * .42 * amount))
    for Y, X in zip(*np.nonzero(on)):
        t = 1 + int(n2[Y, X] < .72 * k[Y, 0] + .1) + int(top[Y, X] and n1[Y, X] < .6)
        for i in range(t):
            if Y + i < h and A[Y + i, X]: c = 4 if i == 0 or X < w * .45 else 3; c = c - 1 if i == t - 1 and t > 1 else c; c -= X > w * .66; out[Y + i, X, :3] = R[max(1, c)]; out[Y + i, X, 3] = 255
    for cx, ry, tw, wide, rh, curl, ridge in getattr(cv, 'roofs', []):   # a blanket over the upper part of a roof, a second fold along its eave
        q = smooth(r, w + 8, 1, 4)[0]; q2 = smooth(r, w + 8, 1, 9)[0]
        for j in range(-3 if ridge else 0, rh):
            t = max(0, j) / max(1, rh - 1); hw = tw / 2 + (wide - tw) / 2 * (t ** 1.35)
            for i in range(int(-hw), int(hw) + 1):
                X, Y = int(cx + i), int(ry + j); lim = .5 + .34 * q[X % (w + 8)] + .16 * q2[X % (w + 8)] - (.12 if abs(i) > hw * .86 else 0); d = lim - t
                if not (0 <= X < w and 0 <= Y < h) or not A[Y, X] or d < 0: continue
                c = 1 if d < 1.2 / rh else 2 if d < 2.4 / rh else 4 if i < hw * .3 or j < 1 else 3; out[Y, X, :3] = R[c]; out[Y, X, 3] = 255
        hw = int(wide / 2)
        for i in range(-hw, hw + 1):
            uu = curl * max(0, (abs(i) / hw - .72) / .28) ** 1.6; X, Y = int(round(cx + i)), int(round(ry + rh - uu))
            if 0 <= X < w and 1 <= Y < h and q2[X % (w + 8)] < .7:
                for z, c in ((-1, 4 if i < hw * .3 else 3), (0, 2)):
                    if A[Y + z, X]: out[Y + z, X, :3] = R[c]; out[Y + z, X, 3] = 255
    return out


def save_flat(a, path):   # few colours, some of them see-through: a palette picture with its transparency
    a = np.asarray(a).clip(0, 255).round().astype(np.uint8); a[a[..., 3] == 0] = 0; flat = a.reshape(-1, 4); cols, idx = np.unique(flat, axis=0, return_inverse=True)
    if len(cols) > 256: Image.fromarray(a, 'RGBA').save(path, optimize=True); return os.path.getsize(path)
    im = Image.fromarray(idx.reshape(a.shape[:2]).astype(np.uint8), 'P'); im.putpalette(cols[:, :3].tobytes()); im.save(path, optimize=True, transparency=bytes(cols[:, 3].tolist())); return os.path.getsize(path)


# ---------------------------------------------------------------- the ground
def spread(m, k):   # how near a pixel is to m: 1 inside, falling to 0 over k pixels (repeats from top to bottom)
    d = np.where(m, 0., 99.); L = lambda a: np.pad(a, ((0, 0), (1, 0)), constant_values=99)[:, :-1]; R = lambda a: np.pad(a, ((0, 0), (0, 1)), constant_values=99)[:, 1:]
    for _ in range(k): u, v = np.roll(d, 1, 0), np.roll(d, -1, 0); d = np.minimum.reduce([d, 1 + np.minimum.reduce([u, v, L(d), R(d)]), 1.42 + np.minimum.reduce([L(u), R(u), L(v), R(v)])])
    return np.clip(1 - d / k, 0, 1)
def large(m, k=3):   # a mask without its specks: only what is at least k wide counts
    return spread(~(spread(~m, k) > .01), k) > .01
def fallen(name, rgb, seed):   # rgb = the land's ground; returns the snow on it
    n = Noise(seed); h, w = rgb.shape[:2]; r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]; x = np.abs(np.arange(w) + .5 - w / 2)[None, :] * np.ones((h, 1)); side = np.clip((x - 33) / 34, 0, 1); f1, f2 = n.fbm(w, h, 30, 2), n.fbm(w, h, 11, 2); wild = (f1 - .5) * 1.35 + (f2 - .5) * .5
    water = (b > r + 26) & (b > 70) & (g > r); R = SNOW.get(name, SNOW['']); k = .36 + side * .52
    if name in ('forest', 'blossom', 'grass'): bare = large(g <= r + 3); k = np.where(spread(bare, 5) > .1, k - .24, k) - np.where(x < 30, .5, 0)
    if name == 'blossom': k = k + .04 - spread(large((b > g + 4) & (b > 90) & (b > r + 30)), 9) * 1.5 - spread(large((r > g * 1.7) & (r > 90) & (x < 46)), 4) * .9
    if name == 'coast': sea = large(b > r + 12, 4); near = spread(sea, 11); k = np.where(sea, .12 + side * .1 + (n.fbm(w, h, 19, 2) > .62) * .34, .1 + near * .55)
    if name == 'sand': k = .1 + side * .66
    if name == 'town': k = .02 + np.clip((x - 38) / 26, 0, 1) * .72
    if name == 'swamp': moss = (g > b + 12) & (g > r - 6) & (r > 60); plank = (r > g + 12) & (x < 46); k = np.where(moss, .62, .02) + np.where(plank, spread(~plank, 5) * .42 - .05, 0) - np.where(x < 24, .3, 0)
    if name == 'ash': hot = spread((r > 150) & (b < 130) & (r > g + 40), 13); k = side * .82 - hot * 1.3 - .02
    if name == 'village': path = large((r > g + 4) | (b > g)); k = np.where(spread(path, 4) > .1, .1, .66) - spread(large(water), 6) * 1.2; pink = (b > g + 2) & (r > 130); gold = (r > 150) & (g > b + 40) & (r > g + 46); crowns = large(pink | gold, 3); stone = (np.abs(r - g) < 26) & (np.abs(g - b) < 26) & (r > 70); k = np.where(spread(large((r > g + 52) | crowns | stone, 2), 2) > .4, -1, k)
    v = k + wild * .62; on = calm((v > .5).astype(int), 2) > 0; z = np.clip(v - .5, 0, .5) + (f2 - .5) * .12
    if name == 'coast': on &= ~(sea & (side < .15))
    for _ in range(2): z = (z * 2 + np.roll(z, 1, 0) + np.roll(z, -1, 0) + np.roll(z, 1, 1) + np.roll(z, -1, 1)) / 6
    gy = z - np.roll(z, 2, 0); gx = z - np.roll(z, 2, 1); lit = (gy * .8 + gx * .5) * 14 + (n.fbm(w, h, 46, 2) - .5) * 2.0; t = calm(np.clip(np.floor(3.3 + lit), 1, 4).astype(int), 2)
    dn = on & ~np.roll(on, -1, 0); rt = on & ~np.roll(on, -1, 1); rim = on & ~np.roll(on, 1, 0); t = np.where(dn | rt, 1, np.where(np.roll(dn, -1, 0) & on, np.minimum(t, 2), np.where(rim, 4, t)))
    out = np.zeros((h, w, 4)); out[on, :3] = np.stack(R)[t][on]; out[on, 3] = 255; sh = ~on & (np.roll(on, 1, 0) | np.roll(on, 1, 1) | np.roll(np.roll(on, 1, 0), 1, 1)); out[sh] = (12, 18, 44, 84)
    if name == 'village':   # the crowns of the trees round the square
        L = rgb @ np.array((.3, .59, .11)); up = lambda m, q: np.vstack([np.zeros((q, w), m.dtype), m[:-q]]); tuft = crowns & (~up(crowns, 1) | ((L - up(L, 1) > 9) & (L - up(L, 2) > 14))) & (f2 + (n.fbm(w, h, 5, 1) - .5) * .8 < .62)
        for q, c in ((1, 2), (0, 4)): m = np.vstack([np.zeros((q, w), bool), tuft[:h - q]]) & crowns; out[m, :3] = R[c]; out[m, 3] = 255
    fl = np.random.default_rng(seed + 3)   # a few flakes left lying alone
    for _ in range(int(w * h / 420)):
        X, Y = int(fl.integers(0, w)), int(fl.integers(0, h))
        if not on[Y, X] and k[Y, X] > (.0 if name != 'swamp' else .3) and not (name == 'coast' and sea[Y, X]) and fl.random() < .6: out[Y, X] = (*R[3], 255)
    return out


# ---------------------------------------------------------------- what the holiday brings
BAM = ramp('1f5a34 2f8a44 52b556 8fdc72 d2f5a4'); PN = ramp('123c38 1d5a48 2f7f54 58a85c 9ad27a'); STR = ramp('6b4a22 9c7234 c99c4e e8c878 fbeab4'); RED = ramp('5c1226 94203a cf3444 f0685a ffa88a'); WHI = ramp('9aa6c8 c3cde4 e2e8f4 f6f8fd ffffff'); BRZ = ramp('123236 1f4f4e 35756a 5fa186 9ccda6 dcf2c8'); WD = ramp('2c1a18 4a2c22 704630 986444 c08a60'); GLD = ramp('7a4418 c07a26 f0b440 ffe08a fff8d0'); ORG = ramp('a84a14 e07a22 ffa53a ffd07a'); SH = hx('0f1c33')
def disc(cv, cx, cy, rx, ry, R, bias=0):
    for j in range(int(-ry - 1), int(ry + 2)):
        for i in range(int(-rx - 1), int(rx + 2)):
            u, v = i / rx, j / ry; q = u * u + v * v
            if q <= 1: cv.px(cx + i, cy + j, R[int(np.clip(round((len(R) - 1) * (.62 - u * .34 - v * .46 + bias - max(0, q - .72) * .7)), 0, len(R) - 1))])
def kadomatsu():
    cv = Canvas(34, 46); q = np.random.default_rng(4); b = 41
    for x, h, w in ((11, 26, 6), (22, 21, 6), (16, 34, 7)):   # cut stalks: the slanted face looks at you
        for j in range(h):
            for i in range(w):
                cut = j > h - 1 - (i * 1.15 + 1); y = b - 9 - j
                if j > h - 1 + (3 - i): continue
                c = BAM[4 if i == 1 else 3 if i < w * .45 else 2 if i < w * .8 else 1]
                if j % 11 == 9: c = BAM[4 if i < w * .5 else 3]
                if j % 11 == 10: c = BAM[0 if i > w * .5 else 1]
                cv.px(x + i, y, c)
        for i in range(w): top = b - 9 - (h - 1) + round(i * .9) - 1; [cv.px(x + i, top + z, STR[4] if 0 < i < w - 1 and z < 3 else STR[2]) for z in range(4)]; cv.px(x + i, top - 1, STR[3])
    for x, y, a in ((8, b - 9, -2.5), (6, b - 12, -2.2), (27, b - 9, -.6), (29, b - 12, -.95), (12, b - 14, -1.9), (24, b - 14, -1.2)):   # pine sprigs
        for k in range(11):
            t = -1.25 + k * .25; [cv.px(x + C_(a + t) * d, y + S_(a + t) * d, PN[4 if d > 4 and k < 5 else 3 if k < 7 else 2]) for d in np.arange(0, 6.5, .6)]
    for j in range(11):   # the straw that holds them
        for i in range(-9, 10): cv.px(17 + i, b - 10 + j, STR[4 if i == -6 else 3 if i < -1 else 2 if i < 6 else 1] if (i + j) % 4 else STR[1])
    for j in (2, 6, 7): [cv.px(17 + i, b - 10 + j, (WHI[4] if (i + 20) % 6 < 3 else RED[2]) if j != 7 else (WHI[1] if (i + 20) % 6 < 3 else RED[1])) for i in range(-9, 10)]
    for x, y in ((9, b - 13), (11, b - 11), (24, b - 12), (26, b - 10), (13, b - 12)): cv.rows(x, y, ['ro', 'oR'], {'r': RED[4], 'o': RED[2], 'R': RED[1]})
    cv.shadow(17, b + 1, 13, 3.4, SH, 74); cv.foot = (17, b); return cv
def mochi():
    cv = Canvas(32, 36); b = 31
    for j in range(9): w = 9 - (j > 1) * 1 + (j > 6) * 2; [cv.px(15 + i, b - 8 + j, WD[4 if j == 0 else 3 if i < -2 else 2 if i < 4 else 1]) for i in range(-w, w + 1)]
    for i in range(-12, 13): cv.px(15 + i, b - 10, WD[4]); cv.px(15 + i, b - 9, WD[3 if i < 3 else 2])
    for j in range(5): [cv.px(15 + i, b - 9 + j, WHI[4 if i < 0 else 3]) for i in range(-5 + j, 6 - j)]; [cv.px(15 + s * (5 - j), b - 9 + j, RED[2]) for s in (-1, 1)]
    disc(cv, 15, b - 15, 10.4, 5, WHI, .22); disc(cv, 15, b - 21, 7.4, 4, WHI, .26); disc(cv, 15, b - 27, 4.2, 3.6, ORG, .1); cv.px(15, b - 31, PN[1]); cv.rows(16, b - 33, ['.gG', 'gGg', 'Gg.'], {'g': PN[3], 'G': PN[2]})
    cv.shadow(15, b + 1, 12, 3, SH, 74); cv.foot = (15, b); return cv
def snowman():   # a snowman under a straw hat
    cv = Canvas(36, 40); b = 35; disc(cv, 17, b - 8, 11, 9, WHI, .2); disc(cv, 17, b - 22, 8.6, 8, WHI, .22)
    for j in range(8):   # a straw hat, wide as his shoulders (the one who runs across the field wears the headband)
        hw = [1, 3, 5, 7, 9, 11, 13, 13][j]
        for i in range(-hw, hw + 1): cv.px(17 + i, b - 33 + j, STR[max(0, min(4, (4 if i < -hw * .35 else 3 if i < hw * .3 else 2) - (j == 7) - ((i + 40) % 4 == 0 and j < 7)))])
    for x in (12, 19): cv.rows(x, b - 22, ['kkk', 'kwk', 'kkk'], {'k': hx('141b2c'), 'w': WHI[4]})
    cv.rows(16, b - 19, ['oooo.', '.oOOo', '..oo.'], {'o': ORG[2], 'O': ORG[1]}); cv.line(5, b - 17, 9, b - 11, WD[1]); cv.line(4, b - 17, 8, b - 11, WD[2]); cv.line(3, b - 20, 5, b - 17, WD[1]); cv.line(2, b - 16, 5, b - 17, WD[1]); cv.line(29, b - 18, 25, b - 11, WD[1]); cv.line(31, b - 21, 29, b - 18, WD[1]); cv.line(32, b - 17, 29, b - 18, WD[1])
    cv.rows(14, b - 11, ['...k...', '..kk...', '.kkkkk.', '..k.kkk', '.kkkkk.', '...kk..', '...k...'], {'k': hx('55618c')}); cv.shadow(17, b, 13, 3.4, SH, 74); cv.foot = (17, b); return cv
def lamps():   # red, white, red on a post
    cv = Canvas(40, 58); b = 53
    for j in range(44): [cv.px(8 + i, b - j, WD[(3, 2, 1)[i]]) for i in range(3)]
    for i in range(24): cv.px(6 + i, b - 44 - (i < 2), WD[3]); cv.px(6 + i, b - 43 - (i < 2), WD[1])
    cv.rows(5, b - 2, ['.sssssss.', 'sSSSSSSSs', 'SSSSSSSSS'], {'s': hx('a3b0c4'), 'S': hx('617083')}); G2 = {'r': (RED[4], RED[3], RED[2], RED[1]), 'w': (hx('fffbe8'), hx('ffeebc'), hx('f4cf86'), hx('c8955a'))}
    for x, y, c in ((16, b - 40, 'r'), (26, b - 40, 'w')):
        P = G2[c]; [cv.px(x, y - z, WD[1]) for z in range(4)]
        for j in range(12):
            hw = 4.6 * math.sqrt(max(.14, 1 - ((j - 5.5) / 6.6) ** 2)) + .4
            for i in range(int(-hw), int(hw) + 1): cv.px(x + i, y + j + 1, P[min(3, max(0, (0 if i < 0 else 1 if i < 3 else 2) + (j % 3 == 2)))])
        for i in range(-2, 3): cv.px(x + i, y, hx('2a2436')); cv.px(x + i, y + 13, hx('2a2436'))
        cv.px(x, y + 14, GLD[2]); cv.px(x, y + 15, RED[2])
    cv.shadow(9, b + 1, 8, 2.6, SH, 74); cv.foot = (9, b); return cv
def bundles():   # presents tied in cloth
    cv = Canvas(44, 34); b = 29
    for x, w, h, R in ((13, 9, 8, ramp('2c2460 47389a 6a5cc8 9c90ec d2caff')), (30, 8, 7, ramp('0f4a4a 1b7468 34a486 74d2a4 c2f4cc')), (22, 11, 10, RED)):
        y = b - h + (R is RED) * 1; disc(cv, x, y, w, h, R, .02); [cv.px(x + i, y - h + 2 + abs(i) * .5, R[0]) for i in range(-3, 4)]
        for s in (-1, 1): [cv.px(x + s * (1 + d), y - h - d * .7 + z, R[4 if s < 0 and z == 0 else 3 if z == 0 else 2]) for d in range(5) for z in range(max(1, 3 - abs(d - 2)))]
        for a in range(5): cv.px(x - w * .5 + a * w * .28, y + (a % 2) * 3 - 1, R[4]); cv.px(x - w * .5 + a * w * .28 + 1, y + (a % 2) * 3 - 1, R[3])
    cv.shadow(22, b, 18, 3.4, SH, 74); cv.foot = (22, b - 1); return cv


def bell():   # the great bell of bronze: bands, studs, a lotus where the beam strikes
    F = Fig(56, 66); cx = 28; top, low = 12, 60
    prof = [(top, 9), (top + 2, 14), (top + 5, 17), (top + 12, 18.6), (top + 26, 19.6), (top + 40, 21.4), (low - 3, 23.2), (low, 23.4)]
    y, x = F.y, F.x; hw = np.interp(y, [p[0] for p in prof], [p[1] for p in prof], left=0, right=0); u = np.where(hw > 0, (x - cx) / np.maximum(hw, .1), 9); m = (np.abs(u) <= 1) & (y >= top) & (y <= low); lit = -u * .62 + .34 - (np.abs(u) ** 3) * .5; t = np.clip(np.floor(lit * 3.1 + 2.2), 0, 5).astype(int)
    for a, b, k in ((top + 4, top + 5, 1), (top + 5, top + 6, -1), (top + 21, top + 22, 1), (top + 22, top + 24, -1), (top + 24, top + 25, 1), (top + 25, top + 26, -1), (low - 9, low - 8, 1), (low - 8, low - 6, -1), (low - 6, low - 5, 1), (low - 2, low + 1, 1)): t = np.where((y >= a) & (y < b), np.clip(t + k, 0, 5), t)
    F.lay(m, np.stack(BRZ)[t])
    for j in range(4):   # studs in rows over the shoulder
        for i in range(-3, 4):
            if i == 0: continue
            uu = i * .27; X = cx + uu * 17.6; Y = top + 8.5 + j * 3.4; F.dot(X - .5, Y, BRZ[5 if i < 1 else 4], 1, 1); F.dot(X + .5, Y + 1, BRZ[1], 1, 1)
    for i in (0,): [F.dot(cx - 1, top + 7 + k, BRZ[4 if k % 2 else 3], 1, 1) for k in range(14)]
    F.ball(cx, top + 31, 5.4, 5.2, GLD, edge=.5); [F.ball(cx + C_(a) * 3.1, top + 31 + S_(a) * 3.0, 1.7, 1.7, GLD, edge=.7, bias=.12) for a in np.arange(0, 6.2, 1.047)]; F.ball(cx, top + 31, 1.6, 1.6, GLD, edge=.6, bias=.3)
    F.tube([(cx - 6, top + 1), (cx - 7, top - 6), (cx, top - 9), (cx + 7, top - 6), (cx + 6, top + 1)], 2.2, 2.2, BRZ)   # the dragon loop it hangs by
    cv = Canvas(56, 66); im = np.asarray(F.image()).astype(float); cv.a = im.copy(); cv.foot = (cx, 4); return cv
def house():   # the bell's house: four posts, a heavy roof, stone below
    cv = Canvas(150, 128); b = 118; cx = 75
    for j in range(9):
        w = 56 + j // 3 * 4
        for i in range(-w, w + 1): e = (i + (j // 3) * 7 + 200) % 15 in (0,) or j % 3 == 2; cv.px(cx + i, b - 5 + j, hx('4c5a74') if e else hx('9fb0c8') if j % 3 == 0 and i < w * .5 else hx('7c8ca8') if i < w * .3 else hx('63728f'))
    for x, w in ((cx - 44, 7), (cx + 38, 7)):
        for j in range(78): [cv.px(x + i, b - 6 - j, RED[(3, 3, 2, 2, 2, 1, 1)[i]] if j > 5 else WD[(3, 2, 2, 1, 1, 0, 0)[i]]) for i in range(w)]
        for z in (6, 7, 40): [cv.px(x + i, b - 6 - z, GLD[3 if i < 4 else 2]) for i in range(w)]
    for y, k in ((b - 82, 0), (b - 60, 1)):
        for j in range(5 if not k else 3): [cv.px(cx + i, y + j, RED[3 if j == 0 else 2 if i < 20 else 1]) for i in range(-52 + k * 8, 53 - k * 8)]
    for i in range(-50, 51, 10): cv.rect(cx + i - 1, b - 77, 3, 3, GLD[3]); cv.px(cx + i + 1, b - 75, GLD[1])
    V.roof(cv, cx, b - 108, 58, 134, 24, V.RB, 6); V.roof(cv, cx, b - 114, 26, 62, 7, V.RB, 3)
    for s in (-1, 1): cv.rows(cx + s * 60 - 2, b - 80, ['.k.', 'ooo', 'oyo', 'oyo', 'ooo', '.k.', '.r.'], {'k': hx('2a2436'), 'o': RED[2], 'y': RED[4], 'r': GLD[2]})
    cv.shadow(cx, b + 2, 66, 5, SH, 80); cv.foot = (cx, b); return cv
def beam():   # the striker: a log in two ropes
    cv = Canvas(52, 14);
    for j in range(8): [cv.px(2 + i, 3 + j, WD[(4, 4, 3, 3, 2, 2, 1, 0)[j]] if (i * 3 + j * 5) % 17 else WD[1]) for i in range(46)]
    for j in range(8): cv.px(2, 3 + j, STR[3 if j < 4 else 2]); cv.px(3, 3 + j, STR[2 if j in (0, 7) else 4 if j < 4 else 3]); cv.px(1, 3 + j, STR[1]) if 0 < j < 7 else None
    for x in (14, 36): [cv.px(x + i, 2 + j, STR[(4, 3, 2)[i]] if j % 2 else STR[1]) for i in range(3) for j in range(10)]
    cv.foot = (2, 7); return cv
# sixteen gift envelopes (its page): four papers, four pictures, no two alike; tied with a gold cord
PAPER = [ramp(c) for c in ('5a0f1e 9a1f30 cf3a44 ec6a5c ffb49a', '141f52 27408e 4367c4 7a9fe8 c0dafc', '0e3a30 1c6248 36906a 6ebc90 b8e8c0', '8a6a3e c0a06a ecdcb4 fcf2d8 ffffff')]
MARK = {'ume': """...ww.ww...
..wwwwwww..
..wwwwwww..
.wwwwgwwww.
wwwwgggwwww
.wwwwgwwww.
..wwwwwww..
.wwwwwwwww.
.wwww.wwww.
..ww...ww..""", 'matsu': """....www....
..wwwwwww..
.wwwwwwwww.
...wwgww...
.www.g.www.
wwwwwgwwwww
.wwwwgwwww.
.....g.....
.....g.....
...ggggg...""", 'ogi': """...w.g.w...
.wwwgwgwww.
wwgwwwwwgww
wwwgwwwgwww
.wwwgwgwww.
..wwwgwww..
...wwgww...
....wgw....
.....g.....
.....g.....""", 'hitsuji': """...........
..www.ww...
.wwwwwwwgg.
wwwwwwwggkg
wwwwwwwkkkk
wwwwwwwkgk.
wwwwwwwwk..
.wwwwwwww..
..k.k.k.k..
..k.k.k.k.."""}
def envelope(i):
    row, col = divmod(i, 4); R = PAPER[(row + col) % 4]; light = R is PAPER[3]; art = MARK[('ume', 'matsu', 'ogi', 'hitsuji')[(col + 2 * row) % 4]].split('\n'); G = ramp('8a4f16 c9832a f2b73e ffe08a fff6d0'); cv = Canvas(22, 30); x0, y0, w, h = 2, 2, 18, 26
    for y in range(h):
        for x in range(w): k = 2 + (y < 1 or x < 1) - (y > h - 2 or x > w - 2); cv.px(x0 + x, y0 + y, R[k + (y < 6 and x + y < 14 and k == 2 and (x + y) % 9 < 2)])
    for x in range(w): cv.px(x0 + x, y0 + 5, R[3]); cv.px(x0 + x, y0 + 6, R[1])   # the folded top
    ink = PAPER[0] if light else ramp('ffffff'); pal = dict(w=ink[2] if light else ink[0], g=G[1] if light else G[2], k=R[0] if not light else hx('3a1a1e')); cv.rows(x0 + 4, y0 + 8, art, pal)
    for x in range(w): cv.px(x0 + x, y0 + 21, G[3 if x < 9 else 2]); cv.px(x0 + x, y0 + 22, G[1])   # the cord and its bow
    cv.rows(x0 + 5, y0 + 19, ['yy...oo', 'y.y.o.o', '.yyyoo.', '..oyo..', '.o.y.o.'], dict(y=G[3], o=G[2]))
    a = cv.a[..., 3] > 0; d = np.zeros_like(a); d[1:] |= a[:-1]; d[:-1] |= a[1:]; d[:, 1:] |= a[:, :-1]; d[:, :-1] |= a[:, 1:]; q = d & ~a; cv.a[q] = (20, 27, 27, 255); cv.foot = (11, 28); return cv
ROAD = ('kado', 'mochi', 'snowman', 'lamps', 'bundles')
PIECES = dict(kado=kadomatsu, mochi=mochi, snowman=snowman, lamps=lamps, bundles=bundles, bell=bell, house=house, beam=beam, **{f'env{i}': (lambda i=i: envelope(i)) for i in range(16)})


def over(name, S, pos, w, h, R, prev):   # the snow of a sheet, each thing at its own place in it
    base = np.asarray(Image.open(os.path.join(OUT, name + '.png')).convert('RGBA')).astype(int); out = np.zeros((h, w, 4))
    for i, (k, (x, y, im, b)) in enumerate(sorted(pos.items())):
        if np.abs(base[y:y + im.height, x:x + im.width] - np.asarray(im).astype(int)).max() > 2: raise SystemExit(f'{name}.{k} is not what the sheet shows: run build_world.py first')
        s = settle(S[k], 1000 + i, R, .8 if name in ('town', 'swamp') else 1); out[y:y + im.height, x:x + im.width] = s[b[1]:b[3], b[0]:b[2]]
    n = save_flat(out, os.path.join(OUT, name + '_snow.png'))
    if prev: full = Image.fromarray(base.astype(np.uint8), 'RGBA'); full.alpha_composite(Image.fromarray(out.clip(0, 255).astype(np.uint8), 'RGBA')); bg = Image.new('RGBA', full.size, (88, 112, 138, 255)); bg.alpha_composite(full); bg.convert('RGB').save(os.path.join(prev, f'w_{name}.png'))
    return n
def ground(name, f, seed, prev):
    rgb = np.asarray(Image.open(os.path.join(OUT, f)).convert('RGB')).astype(float); s = fallen(name, rgb, seed); n = save_flat(s, os.path.join(OUT, name + '_fall.png'))
    if prev: a = s[..., 3:] / 255; Image.fromarray((rgb * (1 - a) + s[..., :3] * a).round().astype(np.uint8), 'RGB').save(os.path.join(prev, f'g_{name}.png'))
    return n
def job(q):
    name, prev, only = q; R = SNOW.get(name, SNOW['']); seed = 500 + LANDS.index(name) if name in LANDS else 540; a = 0
    if name != 'village': import world_new; B.REGIONS.update(world_new.REGIONS)
    if not only: S = V.buildings() if name == 'village' else B.REGIONS[name]()[1]; w, h, pos = B.pack(S); a = over(name, S, pos, w, h, R, prev)
    return name, a, ground(name, name + '_ground.png', seed, prev)


def main():   # [land ...] [--ground: only what lies on the ground] [--sheet: only newyear.png] [--preview folder]
    A = sys.argv[1:]; prev = None; only = '--ground' in A; own = '--sheet' in A; A = [a for a in A if a not in ('--ground', '--sheet')]
    if '--preview' in A: i = A.index('--preview'); prev = A[i + 1]; del A[i:i + 2]
    from multiprocessing import Pool
    if not own:
        with Pool(4) as P:
            for r in P.imap_unordered(job, [(n, prev, only) for n in (A or (*LANDS, 'village'))]): print(*r, flush=True)
    js = os.path.join(G, 'assets', 'world.js'); data = json.loads(open(js, encoding='utf8').read()[len('window.WORLD='):].rstrip().rstrip(';'))
    S = {k: f() for k, f in PIECES.items()}; w, h, pos = B.pack(S); sheet = np.zeros((h, w, 4)); fr = {}
    for i, (k, (x, y, im, b)) in enumerate(sorted(pos.items())):
        o = np.asarray(im).astype(float).copy(); s = settle(S[k], 60 + i, SNOW[''], 1)[b[1]:b[3], b[0]:b[2]] if k not in ('bell', 'beam') and k[:3] != 'env' else np.zeros_like(o); q = s[..., 3] > 0; o[q] = s[q]; sheet[y:y + im.height, x:x + im.width] = o
        fr[k] = [x, y, im.width, im.height, round(S[k].foot[0] - b[0]), round(S[k].foot[1] - b[1])]
    print('newyear', (w, h), save_flat(sheet, os.path.join(OUT, 'newyear.png'))); size = lambda f: os.path.getsize(os.path.join(OUT, f))
    data['newyear'] = dict(frames=fr, rare=list(ROAD), lights={'lamps': [[7, 34, 26], [17, 34, 26]]}, lands=list(LANDS)); data['_']['v'] = sum(size(f) for f in os.listdir(OUT))
    open(js, 'w', encoding='utf8', newline='\n').write('window.WORLD=' + json.dumps(data, separators=(',', ':')) + ';\n'); print('winter:', sum(size(f) for f in os.listdir(OUT) if f.endswith(('_snow.png', '_fall.png')) or f == 'newyear.png') // 1024, 'KB')
    if prev: bg = Image.new('RGBA', (w, h), (88, 112, 138, 255)); bg.alpha_composite(Image.fromarray(sheet.clip(0, 255).astype(np.uint8), 'RGBA')); bg.convert('RGB').resize((w * 3, h * 3), 0).save(os.path.join(prev, 'newyear.png'))


if __name__ == '__main__': main()

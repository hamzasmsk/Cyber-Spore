# What the bosses and monsters of the later regions throw, and the small things that drift through those regions' air:
# drawn with tools/figure.py, put into the atlas by tools/build_creatures.py. p_ = a shot, q_ = a mote.
#   py tools/attacks.py --preview out.png
import math, sys
from PIL import Image
from figure import Fig, INK, hx, ramp
S, C, PI = math.sin, math.cos, math.pi
PK = ramp('a83a6a e0709c ff9fc0 ffd2e0 fff4f6'); BL = ramp('2450c8 3f9cf0 8fe2ff ffffff'); WAT = ramp('2f7fb0 6cc4e4 b8f0fa ffffff'); FI = ramp('b83a18 ee6a22 ffa63c ffdf78 fffbe0'); GR = ramp('1f5a2c 3f9a3a 86d048 d6f884'); CR = ramp('4a1230 822038 c23a42 ee6450 ffa67c'); VI = ramp('2f1448 56237a 8a3cae bd68d4 eca8f4'); BONE = ramp('8c6f5c c9ab86 f2dcb4 fff6dc'); GOLD = ramp('7a4418 c07a26 f0b440 ffe08a')
IK = hx('141b1b'); WH = hx('ffffff')


def petal(i):
    F = Fig(17, 17); a0 = i / 4 * 2 * PI / 5
    for k in range(5): a = a0 + k * 2 * PI / 5 - PI / 2; F.ball(8.5 + C(a) * 3.7, 8.5 + S(a) * 3.7, 3.3, 2.7, PK, deg=math.degrees(a), bias=.15, edge=.75)
    F.ball(8.5, 8.5, 1.8, 1.8, ramp('e8962a ffd84a'), edge=.7); return F
def bubble(i, r=5.4, n=17):
    F = Fig(n, n); c = n / 2; F.ball(c, c, r + (i == 1) * .4, r - (i == 1) * .3, WAT, bias=-.25, pat=lambda u, v: .9 * ((u * u + v * v) > .62) - .15); F.dot(c - r * .55, c - r * .6, WH, 2, 2); F.dot(c + r * .4, c + r * .35, WAT[2], 2, 1); return F
def clear(im):   # a bubble is mostly air
    im = im.copy(); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a and (r, g, b) != (255, 255, 255) and r + g + b > 120: px[x, y] = (r, g, b, 120 if r < 175 else 200)
    return im
def breath(i):
    F = Fig(27, 27); R = ramp('2a8aa0 5cd8d0 b4fff0 ffffff')
    for k in range(7): a = k / 7 * 2 * PI + i * .5; F.ball(13.5 + C(a) * 6.4, 13.5 + S(a) * 6.4, 4 + (k + i) % 3, 4 + (k + i) % 3, R, bias=-.2, edge=None)
    F.ball(13.5, 13.5, 8, 8, R, bias=.25, edge=None); F.ball(13.5, 13.5, 4.6, 4.6, [WH], edge=None); return F
def lamp(i, sc=1.0):
    w, h = int(16 * sc), int(19 * sc); F = Fig(w, h); c = w / 2; R = FI if i == 0 else ramp('d8501c ff8a30 ffc860 fff0a8 ffffff'); W = ramp('1c1426 46344c 6e5670')
    F.ball(c, h * .5, 5.4 * sc, 5.8 * sc, R, bias=.1, pat=lambda u, v: -.35 * (abs(((v * 6 + 12) % 2.4) - 1.2) > .85))
    for y in (h * .5 - 6 * sc, h * .5 + 5.4 * sc): F.plate([(c - 2.8 * sc, y - .8 * sc), (c + 2.8 * sc, y - .8 * sc), (c + 2.8 * sc, y + 1 * sc), (c - 2.8 * sc, y + 1 * sc)], W, 1)
    if sc > 1.2: F.rows(c - 3.5, h * .5 - 3.4, ['k.....k', 'kk...kk', '.k...k.', '.......', '.kkkkk.', 'kwkwkwk', '.kkkkk.'], {'k': hx('5a1408'), 'w': hx('fff8d8')})
    F.line([(c, h * .5 + 7 * sc), (c, h * .5 + 9 * sc)], hx('d0344a'), 6); return F
def spore(i):
    F = Fig(17, 17)
    for k in range(8): a = k / 8 * 2 * PI + i * .2; F.line([(8.5 + C(a) * 3.5, 8.5 + S(a) * 3.5), (8.5 + C(a) * 6.6, 8.5 + S(a) * 6.6)], GR[3 if k % 2 else 2], 8)
    F.ball(8.5, 8.5, 4.5, 4.5, GR, bias=.05); F.dot(6, 6, hx('f6ffd0'), 2, 1); F.dot(9, 9, GR[0], 2, 2); return F
def volt(i):
    F = Fig(19, 19); Y = ramp('d8861a ffce3a fff49a ffffff')
    for k in range(4): a = k * PI / 2 + i * .8; r = 7.4 - (i + k) % 2 * 1.6; m = a + .35; F.line([(9.5 + C(a) * 3, 9.5 + S(a) * 3), (9.5 + C(m) * 5.2, 9.5 + S(m) * 5.2), (9.5 + C(a) * r, 9.5 + S(a) * r)], Y[1], 10)
    F.ball(9.5, 9.5, 4.2, 4.2, Y, bias=.25); return F
def foxfire(i):
    F = Fig(17, 23); s = S(i * PI / 2); F.ball(8.5, 14.6, 5, 5.2, BL, bias=.1); F.plate([(4, 12.6), (6 + s, 6), (8.4 + s * 1.6, 1.4), (10.4 + s * .6, 7), (13, 12.6)], BL, 1, edge=None, lit=False); F.plate([(11, 9), (13.6 - s, 5.4), (13, 12)], BL, 0, edge=None, lit=False); F.ball(8.5, 15.4, 2.7, 3.3, [WH], edge=None); return F
def claw(i):   # the crab's claw on its way across the field, pointing right
    F = Fig(56, 40); op = 5.5 if i == 0 else 1; F.tube([(0, 21), (10, 20), (20, 20)], 5, 6, CR); F.ball(23, 20, 11, 10, CR)
    F.plate([(20, 11), (30, 7 - op * .7), (43, 6 - op), (52, 14 - op * .4), (40, 15 - op * .3), (30, 18)], CR, 3); F.plate([(20, 29), (30, 33 + op * .7), (42, 33 + op), (49, 26 + op * .5), (39, 25 + op * .4), (30, 21)], CR, 2)
    for k in range(4): F.plate([(33 + k * 4, 14.6 - op * .3), (36 + k * 4, 14.6 - op * .3), (34.5 + k * 4, 18 - op * .3)], BONE, 3, edge=None, lit=False); F.plate([(32 + k * 4, 25 + op * .4), (35 + k * 4, 25 + op * .4), (33.5 + k * 4, 21.6 + op * .4)], BONE, 3, edge=None, lit=False)
    F.ball(18, 16, 1.6, 1.4, [CR[4]], edge=None); return F
def tent(i):   # an arm of the kraken out of the ground
    F = Fig(38, 54); a = S(i * PI / 2); b = C(i * PI / 2); SK = ramp('8a4a80 d88ab0 ffd0dc fff2f0'); F.tube([(19, 56), (17 - a * 1, 40), (22 + a * 3, 25), (17 + a * 5, 12), (24 + a * 6 + b, 5)], 7.4, 1.5, VI, pat=(lambda T, v: (abs(((T * 13) % 1) - .5) < .3) & (v > .25), SK))
    for x, y, r in ((8, 50, 5), (30, 50, 5), (19, 52, 7)): F.ball(x, y, r, r * .55, WAT, bias=.1, edge=.7)
    return F
def drop(i, R): F = Fig(15, 17); F.ball(7.5, 10, 4.6, 4.6 + i * .5, R, bias=.1); F.plate([(4, 8), (7.4, 1 + i), (11, 8)], R, 2, edge=None, lit=False); F.dot(5, 8, R[-1], 1, 2); return F
def puddle(i, R):
    F = Fig(50, 24); F.ball(25, 12, 20, 8, R, bias=-.45, flat=.2); F.ball(11, 14, 8, 4.6, R, bias=-.45, edge=None, flat=.2); F.ball(39, 11, 8, 4.4, R, bias=-.45, edge=None, flat=.2); F.ball(20, 9.5, 11, 2.6, R, bias=.12, edge=None, flat=.2)
    for k, (x, y) in enumerate(((14, 13), (27, 14), (36, 10))):
        r = ((i + k) % 3) * 1.1 + .4; F.ball(x, y - r, r + .4, r + .4, R, bias=.5, edge=.6)
    return F
def thorn(i):
    F = Fig(26, 30); G = ramp('0f2f2a 1c5a3c 3f9048 8ccc50'); T = ramp('5a1a50 9c3a7c e87ab0 ffd0e0')
    for x, h, w, l in ((13, 26, 5, 0), (6, 17, 4, -2), (20, 19, 4, 2), (10, 14, 3, -1), (17, 13, 3, 1)): h += (i * 3 + x) % 4 - 1; F.plate([(x - w / 2 - 1, 29), (x + l, 29 - h), (x + w / 2 + 1, 29)], G, 2); F.plate([(x + l - 1.3, 29 - h + 6), (x + l, 29 - h), (x + l + 1.3, 29 - h + 6)], T, 2, edge=None)
    F.ball(13, 28, 12, 3.4, G, bias=-.2); return F
def snake(i):   # Orochi's head as it strikes down a lane
    F = Fig(34, 34); G = ramp('0f2a34 1c4a48 2f7452 58a64f 9fd25a e2f59a'); V = ramp('2a1a48 4a2f80 7a52bc b48cec'); c = 17
    for q in (-1, 1): F.tube([(c + q * 5, 12), (c + q * 9, 7), (c + q * 9, 1)], 2.2, .6, BONE); F.plate([(c + q * 8, 12), (c + q * 15, 7), (c + q * 13, 15), (c + q * 9, 18)], V, 2)
    F.ball(c, 25, 7.4, 6, ramp('4a0a20 8a1a34 d84a5c'), edge=.4); F.ball(c, 15, 10, 8, G); F.ball(c, 20, 8, 5, G, edge=None, bias=.1)
    for q in (-1, 1): F.plate([(c + q * 2, 15), (c + q * 8, 11.6), (c + q * 7.4, 16.4)], [hx('ffe14a')], 0, edge=.2, lit=False); F.dot(c + q * 5 - .5, 14, IK, 1, 2); F.plate([(c + q * 4.6 - 1.4, 22), (c + q * 4.6 + 1.4, 22), (c + q * 4.4, 28)], ramp('d6d0dc ffffff'), 1, edge=None, lit=False)
    F.line([(c, 27), (c - 1, 30), (c, 33)], hx('ff5a78'), 10); return F
def neck(i): F = Fig(22, 14); G = ramp('0f2a34 1c4a48 2f7452 58a64f 9fd25a e2f59a'); B = ramp('8a7a3a c8b45a f0e48c fffbd0'); F.tube([(11, -8), (11, 22)], 7.4, 7.4, G, pat=(lambda T, v: abs(v) < .45, B)); [F.line([(8, y), (11, y + 1), (14, y)], B[1], 8) for y in (2, 7, 12)]; return F
def pearl(i): F = Fig(19, 19); R = ramp('a8508a e88cc0 ffc8e4 fff0f8 ffffff'); F.ball(9.5, 9.5, 6.4, 6.4, R, bias=.1); a = i * PI / 2; F.ball(9.5 + C(a) * 2.6, 9.5 + S(a) * 2.6, 1.8, 1.8, [hx('ffe08a')], edge=None); F.dot(6, 5, WH, 2, 2); return F
def mote(art, pal): F = Fig(max(map(len, art)), len(art)); F.rows(0, 0, art, {k: hx(v) for k, v in pal.items()}); return F.image(False)


def pictures():
    P = {}
    def add(name, fn, n): P.update({f'p_{name}_{i}': fn(i).image() for i in range(n)})
    add('Petal', petal, 4); add('Bubble', bubble, 3); add('BigBubble', lambda i: bubble(i, 9.4, 25), 3); add('Lamp', lamp, 2); add('BigLamp', lambda i: lamp(i, 1.8), 2); add('Spore', spore, 4); add('Volt', volt, 4); add('FoxFire', foxfire, 4); add('Claw', claw, 2); add('Tent', tent, 4)
    P.update({k: clear(v) for k, v in P.items() if 'Bubble' in k}); P.update({f'p_Breath_{i}': breath(i).image(False) for i in range(4)})
    INKR = ramp('0c0a18 1c1834 3a3468 6a62a8'); VEN = ramp('24501c 4a9a2c 96dc3c e6ff8a')
    add('Ink', lambda i: drop(i, INKR), 2); add('Venom', lambda i: drop(i, VEN), 2); add('Thorn', thorn, 3); add('Snake', snake, 1); add('Pearl', pearl, 4)
    P.update({f'p_{n}_{i}': puddle(i, R).image(False) for n, R in (('PudInk', INKR), ('PudVenom', VEN)) for i in range(3)}); P['p_Neck_0'] = neck(0).image()
    La = dict(k='46344c', o='ff9a35', y='ffe08a', w='fff8d8'); P['q_Lamp_0'] = mote(['.kkk.', 'ooyoo', 'oywyo', 'oywyo', 'ooyoo', '.kkk.'], La); P['q_Lamp_1'] = mote(['.kkk.', 'oyyyo', 'oywyo', 'oywyo', 'oyyyo', '.kkk.'], La)
    Sp = dict(g='86d048', y='e6ff8a'); P.update({f'q_Spore_{i}': mote(a, Sp) for i, a in enumerate((['.g.', 'gyg', '.g.'], ['gg', 'gy'], ['.g.', 'gyg', '.g.'], ['y']))})
    Fe = dict(a='b8c4e0', w='ffffff'); P.update({f'q_Feather_{i}': mote(a, Fe) for i, a in enumerate((['.....w', '..wwww', 'awwwa.', 'aa....'], ['....ww', 'awwwwa', '.aa...'], ['aw....', '.wwww.', '...wwa'], ['....ww', 'awwwwa', '.aa...']))})
    return P


ANIM = lambda P: {n: sum(1 for k in P if k.rsplit('_', 1)[0] == n) for n in {k.rsplit('_', 1)[0] for k in P}}
if __name__ == '__main__':
    P = pictures(); K = 5; W = Image.new('RGBA', (1500, 900), (92, 120, 104, 255)); x = y = 8; rh = 0
    for k, im in P.items():
        im = im.resize((im.width * K, im.height * K), 0)
        if x + im.width > 1490: x = 8; y += rh + 8; rh = 0
        W.alpha_composite(im, (x, y)); x += im.width + 8; rh = max(rh, im.height)
    W.crop((0, 0, 1500, y + rh + 8)).convert('RGB').save(sys.argv[sys.argv.index('--preview') + 1]); print(len(P), ANIM(P))

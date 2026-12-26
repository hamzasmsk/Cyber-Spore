# The bosses of the later regions, modelled part by part (tools/figure.py). Every boss is a function of the time in its
# breathing (0..1, six pictures) and of how far it has wound up for an attack (0 = calm, 1 = about to strike, two pictures).
#   py tools/build_bosses.py --preview out.png [name ...]
# tools/build_creatures.py puts them into the atlas and cuts their portraits.
import math, sys
import numpy as np
from PIL import Image
from figure import Fig, INK, hx, ramp
S, C, PI = math.sin, math.cos, math.pi
WH = ramp('a8a4bc d6d0dc f6f0ee ffffff'); BONE = ramp('8c6f5c c9ab86 f2dcb4 fff6dc'); GOLD = ramp('7a4418 c07a26 f0b440 ffe08a fff8d0'); IK = hx('141b1b')


def daruma(t, w):   # Dev Daruma: a wishing doll as big as a house, one eye still waiting for its pupil
    F = Fig(64, 60); a = S(2 * PI * t) * 7 * (1 - w); F.turn(a, 32, 56, 0, -w * 2)
    RD = ramp('5a1226 94203a cf3444 ee5a52 ff9a80'); FC = ramp('b98a78 e6c4a4 fbe8cc fffaf0'); HR = ramp('17131f 2c2536 463c54')
    F.ball(32, 32, 26, 25, RD); F.ball(32, 50, 20, 7, RD, bias=-.35, edge=None)
    for s in (-1, 1): F.line([(32 + s * 21, 22), (32 + s * 25, 33), (32 + s * 20, 44)], GOLD[2]); F.line([(32 + s * 17, 46), (32 + s * 11, 51), (32 + s * 5, 53)], GOLD[2]); F.line([(32 + s * 23, 27), (32 + s * 19, 31), (32 + s * 22, 36)], GOLD[3])
    F.ball(32, 27, 18, 15.5, FC, edge=.5)
    for s in (-1, 1):
        lift = -w * 2; F.tube([(32 + s * 4, 19 - lift * .4), (32 + s * 10, 12 + lift), (32 + s * 18, 17 + lift * .3)], 2.6, .8, HR, edge=None)
        F.tube([(32 + s * 2, 35), (32 + s * 9, 38), (32 + s * 14, 33)], 2.2, .5, HR, edge=None); F.tube([(32 + s * 10, 39), (32 + s * 13, 43), (32 + s * 9, 45)], 1.2, .4, HR, edge=None)
        F.ball(32 + s * 8, 26, 6, 5.6, WH, edge=.3, bias=.3)
    glow = hx('ffcf3a') if w else IK
    F.ball(24, 26.4, 2.9, 2.9, [glow], edge=None); F.dot(22, 24, hx('ffffff'))
    if w: F.ball(40, 26.4, 2.9, 2.9, [glow], edge=None); [F.ball(32 + s * 8, 26.4, 1.2, 1.2, [hx('c81e2e')], edge=None) for s in (-1, 1)]
    F.ball(32, 30.5, 2.6, 2, FC, bias=-.25, edge=.6); F.rows(27, 37, ['kkkkkkkkkk', '.kwwkkwwk.', '..kkkkkk..'] if not w else ['kkkkkkkkkk', 'kwkwwwwkwk', 'kwrrrrrrwk', '.kkwwwwkk.', '...kkkk...'], {'k': IK, 'w': hx('fffaf0'), 'r': hx('a01830')})
    F.ball(32, 49, 6, 4.6, GOLD, edge=.4); F.rows(30, 46, ['.r..r.', 'rrrrrr', '.rrrr.', '..rr..'], {'r': RD[1]})
    return F


def kyubi(t, w):   # Dokuz Kuyruk: a fox that has lived nine lives, a flame on every tail when it is angry
    F = Fig(92, 76); O = ramp('6a2438 a8402f e0713a f7a052 ffd08a'); W4 = ramp('9a92b8 cfc8dc f6eff0 ffffff'); BL = ramp('2a5ad0 4fa8f0 a8ecff ffffff')
    base = (46, 58); order = [0, 8, 1, 7, 2, 6, 3, 5, 4]
    for i in order:
        a = -PI * (.04 + .115 * i) ; sw = S(2 * PI * t + i * .8) * 3.2 * (1 - w * .6); L = (33, 36, 38, 40, 41, 40, 38, 36, 33)[i] + w * 1.5; k = (i - 4) / 4
        p1 = (base[0] + C(a) * L * .42 + k * 3, base[1] + S(a) * L * .34 + 3); p2 = (base[0] + C(a) * L * .84 + sw * .5, base[1] + S(a) * L * .8); p3 = (base[0] + C(a) * L * 1.02 + sw - k * 3, base[1] + S(a) * L * 1.12)
        F.tube([base, p1, p2, p3], 2.4, 1.0, O, mid=5.6, pat=(lambda T, v: T > .7 + .05 * np.sin(v * 7), W4), edge=.35)
        if w: F.ball(p3[0], p3[1] - 2, 2.6, 3.6, BL, edge=None); F.dot(p3[0] - 1, p3[1] - 7 - S(9 * t + i) * 1.5, BL[1], 2, 2)
    b = S(2 * PI * t) * .8; F.turn(0, 0, 0, 0, b * .4 + w * 2)
    F.ball(46, 59, 13, 13, O); F.ball(46, 60, 8, 11, W4, edge=.6)
    for s in (-1, 1): F.tube([(46 + s * 9, 60), (46 + s * 9.5, 66), (46 + s * 9, 71)], 4.4, 3.6, O, pat=(lambda T, v: T > .55, ramp('2c1a2c 4a2c3a 6a4248')), edge=.4); F.rows(46 + s * 9 - 3, 71, ['k.k.k.'], {'k': W4[3]})
    F.turn(0, 0, 0, 0, b * .9 + w * 3)
    for s in (-1, 1):
        F.plate([(46 + s * 16, 21), (46 + s * 14.5, 40), (46 + s * 3.5, 32)], O, 2); F.plate([(46 + s * 14.2, 26), (46 + s * 13, 36), (46 + s * 7.5, 32.5)], ramp('2c1a2c 4a2c3a 7a4448'), 1, edge=None, lit=False); F.dot(46 + s * 16 - (s > 0), 21, hx('2c1a2c'), 2, 3)
    F.ball(46, 41, 16, 11.5, O)
    for s in (-1, 1): F.ball(46 + s * 10, 45.5, 8, 5.6, W4, deg=s * -24, edge=None); F.plate([(46 + s * 17, 43), (46 + s * 22, 49), (46 + s * 12, 50)], W4, 2, edge=None)
    F.ball(46, 47, 6.4, 5, W4, edge=.7); F.rows(44, 44, ['.kk.', 'kkkk', '.kk.'], {'k': IK}); F.line([(46, 48), (43, 50), (40, 49)], hx('6a4a5a'), 14); F.line([(47, 48), (50, 50), (53, 49)], hx('6a4a5a'), 14)
    if w: F.rows(41, 49, ['kwkkkkkkwk', '.krrrrrrk.', '..kkrrkk..', '....kk....'], {'k': IK, 'w': hx('ffffff'), 'r': hx('d8344a')})
    E = {'k': IK, 'y': hx('ffd84a') if not w else hx('8ff0ff'), 'r': hx('d8344a')}
    F.rows(34, 38, ['rr......', 'kkkk....', '.kyykkk.', '..kykyk.', '...kkk..'], E); F.rows(50, 38, ['rr......', 'kkkk....', '.kyykkk.', '..kykyk.', '...kkk..'], E, flip=True)
    F.rows(42, 30, ['...rr...', '..rrrr..', '.rr..rr.', '.r.rr.r.', '...rr...'], {'r': hx('d8344a')}); [F.dot(46 + s * 12 - (s > 0), 47, hx('d8344a'), 3, 1) for s in (-1, 1)]
    F.straight(); return F


def heike(t, w):   # Yengeç Şogun: a crab in armour, a warrior's angry face on its shell
    F = Fig(96, 66); R = ramp('4a1230 822038 c23a42 ee6450 ffa67c'); AR = ramp('1a1c34 2e3458 4a5688 7a8cc0'); b = S(2 * PI * t); up = -w * 5
    for s in (-1, 1):
        for i, (x1, y1, x2, y2) in enumerate(((25, 44, 31, 60), (28, 48, 36, 57), (22, 50, 24, 62))): lift = max(0, S(2 * PI * t + i * 2.1 + (s > 0) * PI)) * 2; F.tube([(48 + s * 14, 42), (48 + s * x1, y1 - 6 - lift), (48 + s * x2, y2 - lift)], 3.2, 1.2, R, bias=-.12)
        ax, ay = 48 + s * 32, 25 + b * s * 1.4 + up; F.tube([(48 + s * 18, 38), (48 + s * 30, 40 + up * .3), (ax, ay + 7)], 4, 4.4, R); op = 3.5 + 1.6 * S(2 * PI * t + (s > 0) * 1.4) + w * 4
        F.ball(ax, ay, 9.5, 9, R, deg=s * 20)                                                               # the claw: a palm and two blades that open
        F.plate([(ax - s * 8, ay - 1), (ax - s * (11 + op * .5), ay - 13), (ax - s * (5 + op * .3), ay - 20), (ax + s * 0, ay - 7)], R, 2); F.plate([(ax + s * 8, ay - 2), (ax + s * (9 + op * .4), ay - 14), (ax + s * (3 + op * .5), ay - 21), (ax + s * 1, ay - 7)], R, 3 if s < 0 else 2)
        for j in range(3): F.dot(ax - s * (4 + j) , ay - 9 - j * 3, WH[2], 1, 2); F.dot(ax + s * (3.5 + j * .8), ay - 9 - j * 3, WH[2], 1, 2)
    F.turn(0, 0, 0, 0, b * .7 - w)
    for s in (-1, 1): F.tube([(48 + s * 8, 28), (48 + s * 9.5, 21)], 1.6, 1.4, R); F.ball(48 + s * 9.5, 18.5, 3.4, 3.4, WH, bias=.2); F.ball(48 + s * 9 , 19, 1.5, 1.7, [hx('ff4a3a') if w else IK], edge=None)
    F.ball(48, 41, 25, 15.5, R)
    for i in range(-4, 5): a = i / 4.6; F.plate([(48 + a * 26 - 2, 41 - 15 * math.sqrt(max(0, 1 - a * a)) + 1), (48 + a * 29, 41 - 19.5 * math.sqrt(max(0, 1 - a * a * .92))), (48 + a * 26 + 2, 41 - 15 * math.sqrt(max(0, 1 - a * a)) + 1)], BONE, 2, edge=.5) if i % 2 == 0 and i else None
    # the face the waves gave it: heavy brows, a hooked nose, a mouth full of teeth
    dk = R[0]; [F.tube([(48 + s * 3, 38 + w), (48 + s * 9, 33.5 - w), (48 + s * 17, 34)], 2.2, .8, [R[0], R[1]], edge=None) for s in (-1, 1)]; [F.plate([(48 + s * 5, 39), (48 + s * 14, 36), (48 + s * 12, 41.5), (48 + s * 6, 42)], [hx('2a0a18')], 0, edge=None, lit=False) for s in (-1, 1)]
    [F.dot(48 + s * 9 - 1, 38.5, hx('ffd24a') if not w else hx('ffffff'), 3, 2) for s in (-1, 1)]; F.line([(48, 40), (46, 45), (50, 45)], dk, 16); F.rows(39, 47, ['.kkkkkkkkkkkkkkkk.', 'kwkwwkwwkkwwkwwkwk', 'kkrrrrrrrrrrrrrrkk', '.kwkwwkwwkwwkwkwk.', '..kkkkkkkkkkkkkk..'], {'k': hx('2a0a18'), 'w': hx('fff2d8'), 'r': hx('7a1428')})
    # a war helmet's golden crest
    F.ball(48, 27.5, 10, 6, AR, cut=lambda u, v: v < .35); F.line([(39, 29.5), (48, 31), (57, 29.5)], GOLD[2], 30); F.tube([(48, 26), (38, 20), (35, 7)], 2.2, .5, GOLD); F.tube([(48, 26), (58, 20), (61, 7)], 2.2, .5, GOLD); F.ball(48, 25.5, 3, 3, GOLD)
    F.straight(); return F


def kraken(t, w):   # Ahtapot Kral: eight arms and a crown somebody lost at sea
    F = Fig(96, 78); V = ramp('2f1448 56237a 8a3cae bd68d4 eca8f4'); SK = ramp('8a4a80 d88ab0 ffd0dc fff2f0')
    def arm(x0, y0, x1, y1, x2, y2, i, r0, back=False):
        a = S(2 * PI * t + i * 1.1); F.tube([(x0, y0), (x1 + a * 1.5, y1), (x2 + a * 3.5, y2 + C(2 * PI * t + i) * 1.6), (x2 + a * 4 + (4 if x2 > 48 else -4) * C(i), y2 - 6 - w * 5)], r0, 1.1, V, bias=-.25 if back else 0, pat=(lambda T, v: (np.sin(T * 46) > .1) & ((v if x2 < 48 else -v) > .38), SK))
    for i, q in enumerate(((36, 48, 22, 44, 12, 30), (60, 48, 74, 44, 84, 30), (38, 52, 18, 58, 7, 48), (58, 52, 78, 58, 89, 48))): arm(*q[:4], q[4], q[5] - w * 9, i, 5, True)
    for i, q in enumerate(((36, 54, 24, 66, 9, 68), (60, 54, 72, 66, 87, 68), (43, 56, 36, 70, 25, 74), (53, 56, 60, 70, 71, 74))): arm(*q, i + 4, 5.4)
    F.turn(S(2 * PI * t) * 2.2, 48, 56, 0, S(2 * PI * t + 1) * 1 - w * 2)
    F.ball(48, 30, 21, 21, V); F.ball(48, 47, 16, 10, V, edge=None, bias=-.05)
    for x, y, r in ((36, 17, 3), (41, 13, 1.8), (60, 20, 2.6), (62, 27, 1.7), (33, 24, 1.6)): F.ball(x, y, r, r * .85, [V[1]] if x > 50 else [V[4]], edge=None)
    for s in (-1, 1):
        F.ball(48 + s * 10, 39, 7.2, 7.4, WH, bias=.2, edge=.35); F.ball(48 + s * 10, 39.5, 4.9, 5.2, ramp('b86a1a f0b030 ffe676') if not w else ramp('b01a30 f04a48 ffa08a'), edge=None); F.rows(48 + s * 10 - 3, 39, ['kkkkkk', '.kkkk.'], {'k': IK}); F.dot(48 + s * 10 - 4, 35, hx('ffffff'), 2, 2)
        F.tube([(48 + s * 2.5, 35 + w), (48 + s * 10, 31 - w * .5), (48 + s * 17, 33)], 2.2, 1, V, bias=-.2, edge=.5)
    F.ball(48, 48.5, 4.2 + w * 1.6, 3.6 + w * 1.6, V, bias=.1); F.ball(48, 48.6, 2.1 + w * 1.6, 1.8 + w * 1.5, [hx('2a0a30')], edge=None)
    F.plate([(38, 13), (35.5, 0.5), (42, 6.5), (48, -1), (54, 6.5), (60.5, .5), (58, 13)], GOLD, 2); F.line([(38, 12), (48, 14.5), (58, 12)], GOLD[1], 30, 2); [F.ball(x, 9.5, 1.8, 1.8, [hx(c)], edge=.5) for x, c in ((42, 'e0394c'), (48, '35d0c0'), (54, 'e0394c'))]
    F.straight(); return F


def nekomata(t, w):   # Gece Kedisi: two tails, two cold fires, a smile
    F = Fig(84, 74); K_ = ramp('120f24 231d40 3a3264 5a5092 8a80c4'); BL = ramp('2a5ad0 46b0f4 a8f0ff ffffff'); b = S(2 * PI * t)
    for s, ph in ((-1, 0), (1, 2.2)):
        a = S(2 * PI * t + ph) * 4; P = [(42 + s * 9, 62), (42 + s * 27, 62), (42 + s * 31 + a * .4, 42), (42 + s * 25 + a, 26), (42 + s * 31 + a * 1.4, 15 - w * 2)]; F.tube(P, 3.6, 2.4, K_); x, y = P[-1]
        F.ball(x, y - 3, 5 + w, 6 + w * 1.5, BL, edge=None); F.plate([(x - 3, y - 6), (x + S(12 * t + ph) * 2, y - 15 - w * 3), (x + 3, y - 6)], BL, 1, edge=None, lit=False); F.ball(x, y - 2, 2.4, 3, [hx('ffffff')], edge=None)
    F.turn(0, 0, 0, 0, b * .5 + w * 2)
    F.ball(42, 56, 18, 15, K_); [F.ball(42 + s * 13, 63, 7.5, 7, K_, edge=.5) for s in (-1, 1)]
    for s in (-1, 1): F.tube([(42 + s * 7, 52), (42 + s * 9, 61), (42 + s * 8.5, 69)], 5, 4.2, K_, bias=.08); F.rows(42 + s * 8.5 - 4, 70, ['w..w..w.'] if not w else ['w..w..w.', 'w..w..w.'], {'w': WH[2]})
    F.turn(b * 2, 42, 50, 0, b * .9 + w * 3)
    for s in (-1, 1): F.plate([(42 + s * 20, 7), (42 + s * 18.5, 30), (42 + s * 5, 21)], K_, 2); F.plate([(42 + s * 17.8, 13), (42 + s * 16.5, 26), (42 + s * 9, 21)], ramp('5a2458 8a3c74 b85c8c'), 1, edge=None, lit=False)
    F.ball(42, 32, 21, 15.5, K_); [F.plate([(42 + s * 19, 32), (42 + s * 26, 38), (42 + s * 15, 42)], K_, 1, edge=None) for s in (-1, 1)]
    Y = ramp('c88a1a ffd23a fff48a') if not w else ramp('2a8ad0 7ae4ff e8ffff')
    for s in (-1, 1): F.ball(42 + s * 9.5, 30, 6.6, 6.2 - w * 1.6, Y, edge=.25, bias=.1); F.ball(42 + s * 9, 30, 1.5 if not w else 1, 5 - w * 1.4, [IK], edge=None); F.dot(42 + s * 9.5 - 4, 27, hx('ffffff'), 2, 2)
    F.rows(40, 35, ['.pp.', 'pppp', '.pp.'], {'p': hx('e07a9c')}); Z = {'k': hx('120f24'), 'w': hx('ffffff'), 'r': hx('c02a4c'), 'p': hx('f08aa0')}   # the smile
    F.rows(31, 38, ['kk..................kk', '.kwkkk.....kk...kkkwk.', '..kwkwkkkkkkkkkkwkwk..', '...kkwkwkwkwkwkwkkk...', '.....kkkkkkkkkkkk.....'] if not w else ['kk..................kk', '.kwkkkkkkkkkkkkkkkkwk.', '.krwkwkwkwkwkwkwkwrrk.', '..krrrrrppppppprrrrk..', '...krrpppppppppprrk...', '....kkwkwkwkwkwkkk....', '......kkkkkkkkkk......'], Z)
    for s in (-1, 1): [F.line([(42 + s * 13, 37 + i * 2.4), (42 + s * 21, 36 + i * 3.4), (42 + s * 27, 37 + i * 4.4)], hx('a8a0dc'), 16) for i in range(2)]
    F.tube([(29, 47), (42, 51), (55, 47)], 1.8, 1.8, ramp('8a1a30 d0344a ff7a70')); F.ball(42, 52.5, 3.6, 3.6, GOLD); F.rows(40, 52, ['kkkkk', '..k..', '..k..'], {'k': GOLD[0]})
    F.straight(); return F


def hortlak(t, w):   # Fener Hortlağı: a street lantern that burned a hundred years and woke up
    F = Fig(84, 84); PR = ramp('7a2410 b8431a e87428 ffa640 ffd36b fff2b0'); WD = ramp('1c1426 382a40 5c465c 8a6e7c'); TG = ramp('6a1030 b0244a e8506c ff94a0'); b = S(2 * PI * t); F.turn(b * 5 * (1 - w), 42, 4, 0, S(4 * PI * t) * .8)
    for i, (x, y, r) in enumerate(((10, 30, 4), (74, 24, 4.4), (70, 62, 3.4), (13, 64, 3))):   # small fires that keep it company
        yy = y + S(2 * PI * t + i * 1.7) * 3 - w * 2; F.ball(x, yy, r + w, r * 1.15 + w, ramp('e25a24 ff9a35 ffd267 fff6c8'), edge=None); F.plate([(x - r * .7, yy - r * .6), (x + S(9 * t + i) * 2, yy - r * 2.5), (x + r * .7, yy - r * .6)], ramp('e25a24 ff9a35 ffd267'), 1, edge=None, lit=False)
    F.line([(42, 0), (42, 8)], WD[2], 12, 2)
    F.ball(42, 42, 25, 31, PR, pat=lambda u, v: .16 - .9 * (np.abs(((v * 31 + 40) % 7.2) - 3.6) > 2.9) * .55 + .34 * np.exp(-((u + .1) ** 2 + (v - .1) ** 2) * 3))
    for y, hw in ((10, 13), (74, 12)): F.plate([(42 - hw, y - 2.5), (42 + hw, y - 2.5), (42 + hw, y + 3), (42 - hw, y + 3)], WD, 2); F.line([(42 - hw + 1, y), (42 + hw - 1, y)], GOLD[2], 30)
    F.plate([(38, 77), (46, 77), (45, 84), (42, 81), (39, 84)], ramp('8a1a30 d0344a ff7a70'), 1)
    # one eye wide, the other narrow
    F.ball(32, 32, 7.6, 7.8, WH, bias=.2, edge=.25); F.ball(33, 33, 3.2, 3.4, [IK if not w else hx('d8203a')], edge=None); F.dot(30, 29, hx('ffffff'), 2, 2); F.ball(53, 31.5, 5.6, 4.6 + w * 2.4, WH, bias=.1, edge=.25); F.ball(52, 32, 2.2, 2.4, [IK if not w else hx('d8203a')], edge=None)
    F.tube([(24, 24 - w), (32, 21.5 - w * 2), (40, 26)], 1.9, 1, ramp('5a1a0c 8a2c12'), edge=None); F.tube([(47, 26), (54, 23 - w), (61, 26 - w)], 1.6, .8, ramp('5a1a0c 8a2c12'), edge=None)
    # the paper is torn across: a mouth with fire behind it
    n = 15; op = 6.5 + b * 1 + w * 4.5; up = [(20 + i * 44 / (n - 1), 47 + (2.6 if i % 2 else 0) - 3 * S(i / (n - 1) * PI)) for i in range(n)]; lo = [(64 - i * 44 / (n - 1), 48 + op * S((n - 1 - i) / (n - 1) * PI) ** .6 * 1.35 + (0 if i % 2 else 2.4)) for i in range(n)]
    F.plate(up + lo, ramp('2a0812 5a1018'), 0, edge=.2, lit=False); F.ball(42, 51 + op * .5, 13, op * .55, ramp('8a1a18 d8481e ff9a35 ffe08a'), edge=None, bias=-.1, cut=lambda u, v: v > -.7)
    a = S(2 * PI * t + 1); F.tube([(43, 53 + op * .3), (45, 62 + op * .4), (47 + a * 4, 71 + w * 3), (54 + a * 7, 78 + w * 2)], 5.2, 3.2, TG, mid=5); F.line([(44, 56 + op * .3), (46, 64), (48 + a * 4, 71 + w * 2)], TG[0], 26)
    F.straight(); return F


def orochi(t, w):   # Üç Başlı Yılan: three necks out of one coil, three tempers
    F = Fig(104, 84); G = ramp('0f2a34 1c4a48 2f7452 58a64f 9fd25a e2f59a'); BE = ramp('8a7a3a c8b45a f0e48c fffbd0'); VI = ramp('2a1a48 4a2f80 7a52bc b48cec')
    F.tube([(20, 70), (40, 80), (68, 80), (86, 71), (76, 63), (50, 61), (26, 64)], 8, 8, G, pat=lambda T, v: -.35 * (np.sin(T * 60 + v * 2) > .6)); F.tube([(28, 72), (52, 78), (76, 72)], 7.5, 7.5, G, pat=(lambda T, v: np.abs(v + .35) < .3, BE)); F.tube([(86, 71), (97, 66), (99, 56 + S(2 * PI * t) * 2)], 5, .8, G)
    def head(x0, y0, x1, y1, x2, y2, i, sc, side):
        a = S(2 * PI * t + i * 2.1); hx_, hy = x2 + a * 2.6 * (1 - w), y2 + C(2 * PI * t + i * 2.1) * 1.8 - w * (3 if i == 1 else 1); F.tube([(x0, y0), (x1 + a * 1.4, y1), (hx_ - side * 1, hy + 8 * sc)], 7.6 * sc, 5.6 * sc, G, pat=(lambda T, v: np.abs(v * 1 - (.0 if side == 0 else -side * .45)) < .42, BE)); P = F.P
        for k in range(8, 64, 8): p = P[k]; F.dot(p[0] + (0 if side == 0 else side * 5 * sc) - 1, p[1] - 1, VI[2], 2, 2) if side else None
        for q in (-1, 1): F.tube([(hx_ + q * 5 * sc, hy - 5 * sc), (hx_ + q * 9 * sc, hy - 11 * sc), (hx_ + q * 8 * sc, hy - 16 * sc)], 2 * sc, .5, BONE); F.plate([(hx_ + q * 8 * sc, hy - 3 * sc), (hx_ + q * 15 * sc, hy - 7 * sc), (hx_ + q * 13 * sc, hy + 1 * sc), (hx_ + q * 9 * sc, hy + 3 * sc)], VI, 2)
        jaw = (2 + w * 5) * sc; F.ball(hx_, hy + 5 * sc + jaw, 7 * sc, 4.4 * sc, G, bias=-.2); (F.ball(hx_, hy + 5 * sc + jaw * .4, 6 * sc, 3.6 * sc + jaw * .5, ramp('4a0a20 8a1a34 d84a5c'), edge=None) if w else None); F.ball(hx_, hy - 1 * sc, 10 * sc, 7.4 * sc, G); F.ball(hx_, hy + 3.4 * sc, 7.4 * sc, 4.4 * sc, G, edge=None, bias=.1)
        E = hx('ff4a3a') if not w else hx('d8ff5a')
        for q in (-1, 1): F.plate([(hx_ + q * 2 * sc, hy - .4 * sc), (hx_ + q * 7.6 * sc, hy - 3.8 * sc), (hx_ + q * 7.4 * sc, hy + .6 * sc)], [hx('ffe14a')], 0, edge=.2, lit=False); F.dot(hx_ + q * 5 * sc - .5, hy - 2 * sc, E if w else IK, 1, 2); F.dot(hx_ + q * 1.8 * sc - .5, hy + 3 * sc, IK); (F.plate([(hx_ + q * 4.6 * sc - 1.2, hy + 6.4 * sc), (hx_ + q * 4.6 * sc + 1.2, hy + 6.4 * sc), (hx_ + q * 4.4 * sc, hy + 10.5 * sc)], WH, 3, edge=None, lit=False))
        if not w and math.sin(2 * PI * t + i * 2.3) > .2: F.line([(hx_, hy + 9 * sc), (hx_ + a, hy + 13 * sc)], hx('e8344a'), 8); F.dot(hx_ + a - 1, hy + 14 * sc, hx('e8344a')); F.dot(hx_ + a + 1, hy + 14 * sc, hx('e8344a'))
    head(32, 66, 14, 50, 19, 29, 0, .86, -1); head(70, 66, 90, 50, 85, 29, 2, .86, 1); head(52, 66, 53, 46, 52, 20, 1, 1.08, 0); return F


def lotus(t, w):   # Zehir Lotusu: a flower that opens for one reason
    F = Fig(96, 80); G = ramp('123032 1c5044 2f7a4c 5cab52 a4d862'); P2 = ramp('3a1650 6a2a8a a04cc4 d484ee f8c8ff'); P3 = ramp('541c5e 8a3496 c45ac8 f094e4 ffd6fa'); TX = ramp('2f7a2e 63bf3a a9f04a e9ffa8'); b = S(2 * PI * t); op = 1 + b * .03 + w * .1
    for s, i in ((-1, 0), (1, 1), (-1, 2), (1, 3)):   # vines with thorns and a biting bud at the end
        a = S(2 * PI * t + i * 1.6) * 4; X = 48 + s * (36 if i < 2 else 26); Y = (30 if i < 2 else 62) - w * 5; F.tube([(48 + s * 10, 62), (48 + s * 30, 70 if i < 2 else 74), (X + s * 5, Y + 16), (X + a, Y)], 2.8, 1.6, G); Q = F.P
        for k in range(14, 60, 9): F.dot(Q[k][0] + s * 2.4, Q[k][1] - 1, BONE[2], 1, 2)
        if i < 2: F.ball(X + a, Y - 3, 6, 5.2, P2); F.plate([(X + a - 6, Y - 4), (X + a + 6, Y - 4), (X + a, Y + 0 + w)], [hx('2a0a30')], 0, edge=None, lit=False); [F.dot(X + a - 4 + k * 2.4, Y - 4, WH[3], 1, 2) for k in range(4)]
        else: F.plate([(X + a, Y), (X + a + s * 9, Y - 6), (X + a + s * 12, Y + 1), (X + a + s * 3, Y + 4)], G, 3)
    for s in (-1, 1): F.ball(48 + s * 17, 68, 17, 6.5, G, deg=s * 9); F.line([(48 + s * 5, 68), (48 + s * 30, 70)], G[1], 26)
    def petal(a, L, wd, R, y0=46, bias=0): x, y = 48 + C(a) * L * .56 * op, y0 + S(a) * L * .5 * op; F.ball(x, y, L * .5, wd, R, deg=math.degrees(math.atan2(S(a) * .9, C(a))), bias=bias, pat=lambda u, v: -.4 * (np.abs(v) < .09) + .15 * u)
    for a in (-2.75, -.39, -2.2, -.94, -1.57): petal(a, 41, 8.6, P2, 44, -.12)
    for a in (3.05, .09, -2.5, -.64, -1.95, -1.19): petal(a, 34, 8, P3, 46)
    for a in (2.5, .64, 1.57): petal(a, 26, 7.6, P3, 48, .1)
    F.ball(48, 45, 16.5, 15, P2, edge=.35); op2 = 8.5 + w * 3 + b * .5; F.ball(48, 48, 12.5 + w, op2, ramp('1a0420 3a0a34 6a1444'), edge=.2, bias=-.2)
    for k in range(9): a = PI + (k + .5) / 9 * PI; F.plate([(48 + C(a - .14) * (12.5 + w), 48 + S(a - .14) * op2), (48 + C(a + .14) * (12.5 + w), 48 + S(a + .14) * op2), (48 + C(a) * 8, 48 + S(a) * (op2 - 4.6))], WH, 3 if k < 5 else 2, edge=None, lit=False)
    for k in range(7): a = (k + .5) / 7 * PI; F.plate([(48 + C(a - .16) * (12.5 + w), 48 + S(a - .16) * op2), (48 + C(a + .16) * (12.5 + w), 48 + S(a + .16) * op2), (48 + C(a) * 8, 48 + S(a) * (op2 - 4))], WH, 2, edge=None, lit=False)
    F.tube([(48, 53 + w), (50, 56 + w * 2), (52 + b * 2, 62 + w * 4)], 2.6, 1.6, TX, edge=None)
    for x, y, r in ((37, 35, 3.2), (48, 31.5, 4.2), (59, 35, 3.2)): F.ball(x, y, r + .6, r + .4, TX if not w else ramp('8a1020 d8344a ff8a7a'), edge=.25, bias=.15); F.ball(x + .3, y + .4, r * .42, r * .62, [IK], edge=None); F.dot(x - r * .6, y - r * .6, hx('ffffff'))
    return F


def ryu(t, w):   # Gök Ejderi: it coils through its own clouds and guards a pearl
    F = Fig(132, 88); F.turn(0, 0, 0, 8, 0); D = ramp('0c3248 145a6a 1f8a84 4fc09a a4ecb8 e8ffe0'); BE = ramp('9a5a1e d8963a ffd070 fff0b8'); M = ramp('6a1430 b02840 ea4a48 ff8a5c'); CL = ramp('9fb4e0 c8d2f0 eceafa ffffff'); b = S(2 * PI * t)
    def coil(P, r0, r1, bias=0):
        F.tube(P, r0, r1, D, bias=bias, pat=(lambda T, v: v > .42, BE)); Q = F.P
        for k in range(4, 66, 5): x, y = Q[k]; tx, ty = Q[min(69, k + 2)] - Q[k - 2]; L = math.hypot(tx, ty) + 1e-6; nx, ny = ty / L, -tx / L; r = r0 + (r1 - r0) * k / 69; F.plate([(x + nx * r * .8 - tx / L * 2, y + ny * r * .8 - ty / L * 2), (x + nx * (r + 4.4), y + ny * (r + 4.4)), (x + nx * r * .8 + tx / L * 2, y + ny * r * .8 + ty / L * 2)], M, 2, edge=None)
    y1 = b * 2; coil([(98, 78), (112, 62), (104, 42 + y1), (86, 36 + y1), (70, 46)], 4.5, 9, -.12); coil([(16, 80), (3, 62), (10, 40 - y1), (30, 34 - y1), (46, 48)], 9, 9, -.12); coil([(14, 74), (40, 86), (76, 84), (98, 76)], 9, 6)
    F.plate([(99, 70), (112, 64), (108, 74), (115, 80), (101, 82)], M, 2)
    for i, (x, y, r) in enumerate(((8, 80, 9), (24, 85, 8), (104, 86, 9), (90, 86, 8))): F.ball(x + S(2 * PI * t + i) * 1.5, y, r, r * .62, CL, edge=.6, bias=.1)
    hy = 40 + b * 1.6 - w * 3; F.tube([(46, 60), (54, 62 - w), (58, hy + 12)], 10, 10, D, pat=(lambda T, v: np.abs(v) < .5, BE))
    for a, L in ((-2.9, 25), (-2.55, 28), (-2.2, 27), (-.94, 27), (-.59, 28), (-.24, 25), (2.9, 20), (.24, 20)): F.tube([(58, hy), (58 + C(a) * L * .6, hy + S(a) * L * .6), (58 + C(a) * L + S(2 * PI * t + a * 3) * 2, hy + S(a) * L * .9 + 3)], 5.4, .7, M, edge=.5)   # the mane
    for s in (-1, 1): F.tube([(58 + s * 7, hy - 10), (58 + s * 12, hy - 22), (58 + s * 21, hy - 28)], 2.4, .7, BE); F.tube([(58 + s * 11, hy - 19), (58 + s * 19, hy - 19)], 1.6, .5, BE)
    for s in (-1, 1): F.plate([(58 + s * 13, hy - 4), (58 + s * 24, hy - 9), (58 + s * 16, hy + 4)], D, 3)
    jaw = 3 + w * 7; F.ball(58, hy + 13 + jaw, 9.5, 5.4, D, bias=-.25); (F.ball(58, hy + 12 + jaw * .5, 9, 4.4 + jaw * .55, ramp('4a0a20 8a1a34 e0566a'), edge=None) if w else None); [F.plate([(58 + s * 6 - 1.4, hy + 13 + jaw), (58 + s * 6 + 1.4, hy + 13 + jaw), (58 + s * 6, hy + 9 + jaw)], WH, 3, edge=None, lit=False) for s in (-1, 1)]
    F.ball(58, hy, 15.5, 12.5, D); F.ball(58, hy + 9, 11.5, 7.4, D, edge=None, bias=.12)
    for s in (-1, 1):
        F.ball(58 + s * 5.4, hy + 7, 3, 2.6, D, bias=.3, edge=.6); F.dot(58 + s * 5.4 - 1, hy + 7, IK, 2, 1); F.plate([(58 + s * 7.4 - 1.6, hy + 13), (58 + s * 7.4 + 1.6, hy + 13), (58 + s * 7.6, hy + 18.5)], WH, 3, edge=None, lit=False)
        F.plate([(58 + s * 2.6, hy - .5), (58 + s * 11.6, hy - 6), (58 + s * 12, hy + 1)], [hx('ffe45a') if not w else hx('ffffff')], 0, edge=.2, lit=False); F.dot(58 + s * 7.6 - .5, hy - 3, IK if not w else hx('38c8ff'), 2, 3); F.tube([(58 + s * 1.6, hy - 2 - w), (58 + s * 8, hy - 8 - w), (58 + s * 15, hy - 6)], 2, .8, BE, edge=.5)
        a = S(2 * PI * t + (s > 0) * 1.5); F.tube([(58 + s * 9, hy + 10), (58 + s * 22, hy + 9 + a * 2), (58 + s * 30, hy + 17 + a * 4), (58 + s * 38, hy + 13 + a * 5)], 1.5, .5, BE, edge=.5)
    F.rows(55, hy - 9, ['..g..', '.ggg.', 'ggwgg', '.ggg.', '..g..'], {'g': hx('ffd070'), 'w': hx('ffffff')})
    F.tube([(36, 66), (30, 72), (30, 76)], 4, 3, D); F.ball(29, 77 - b, 7.6, 7.6, ramp('c86a9a f0a8d0 ffe0f0 ffffff'), bias=.15); [F.plate([(25 + k * 4, 72 - b), (28 + k * 4, 72 - b), (26 + k * 4, 77 - b)], WH, 2, edge=.5, lit=False) for k in range(3)]   # the pearl
    return F


def raijin(t, w):   # Fırtına Efendisi: a ring of drums at his back; when he strikes them, it rains
    F = Fig(112, 88); B_ = ramp('1c2450 304a90 4a78c8 7cacec c4e4ff'); HA = ramp('b8b0cc e0dcec ffffff'); RD = ramp('5a1226 94203a cf3444 f0685a'); SK = ramp('9a7a58 d8bc90 f8ecc8 fffdf0'); TI = ramp('7a4418 c8801e f4bc3c ffe48a'); CL = ramp('4a4a7a 6a6c9c 9a9cc4 ccd0e8'); b = S(2 * PI * t); hit = w
    F.tube([(22 + 34 + C(PI + .3) * 40, 44 + S(PI + .3) * 36)] + [(56 + C(PI + .3 + k * (PI - .6) / 8) * 40, 46 + S(PI + .3 + k * (PI - .6) / 8) * 38) for k in range(1, 9)], 1.4, 1.4, GOLD)
    for k in range(7):   # the drums
        a = PI + .22 + k * (PI - .44) / 6; x, y = 56 + C(a) * 41, 47 + S(a) * 38; on = hit or int(t * 7) == k; F.ball(x, y, 8.4, 8.4, RD); F.ball(x, y, 6, 6, SK, edge=.5, bias=.25 if on else 0); F.rows(x - 2, y - 3, ['..kk.', '.kk..', 'kkkk.', '..kk.', '.kk..', '.k...'], {'k': hx('f0a020') if on else RD[1]})
        if on: [F.dot(x + C(q) * 11, y + S(q) * 11, hx('fff48a'), 2, 2) for q in (0.4, 1.7, 3.1, 4.4, 5.5)]
    for i, (x, y, r) in enumerate(((30, 80, 13), (82, 80, 13), (56, 83, 17), (16, 84, 9), (97, 84, 9))): F.ball(x + S(2 * PI * t + i * 1.3) * 1.4, y, r, r * .55, CL, edge=.6)
    F.turn(0, 0, 0, 0, b * .9)
    F.ball(56, 71, 17, 9, TI); [F.plate([(44 + k * 6, 64), (47 + k * 6, 64), (45 + k * 6.4, 76)], [hx('3a1c10')], 0, edge=None, lit=False) for k in range(5)]
    F.ball(56, 58, 17, 14, B_); F.ball(56, 65, 12, 8, B_, edge=None, bias=.1)
    for s in (-1, 1): F.ball(56 + s * 7, 55, 7.6, 5.6, B_, edge=.7, bias=.1); F.dot(56 + s * 8, 57, B_[0])
    F.line([(56, 60), (56, 68)], B_[1], 10)
    for s in (-1, 1):   # arms lifted, a stick in each fist
        ph = S(2 * PI * t + (s > 0) * PI); ex, ey = 56 + s * 31, 56 - w * 8; fx, fy = 56 + s * (30 - w * 2), 40 + ph * 3.5 - w * 13; F.tube([(56 + s * 15, 53), (ex, ey), (fx, fy)], 6.4, 4.4, B_, mid=6); F.tube([(56 + s * 23, 52 - w * 3), (ex + s * 1.5, ey - 1)], 0.1, 0.1, B_, edge=None); F.tube([(fx - s * 4, fy + 5), (fx + s * 7, fy - 13)], 1.9, 2.1, TI); F.ball(fx + s * 7, fy - 13, 3, 3, RD); F.ball(fx, fy, 5, 4.6, B_); F.plate([(fx - 5, fy + 5), (fx + 5, fy + 5), (fx + 4, fy + 9), (fx - 4, fy + 9)], GOLD, 2)
    F.ball(56 - 17, 50, 7.4, 6.6, B_); F.ball(56 + 17, 50, 7.4, 6.6, B_)
    F.turn(0, 0, 0, 0, b * 1.4)
    for a, L in ((-2.95, 21), (-2.6, 24), (-2.25, 25), (-1.9, 24), (-1.57, 23), (-1.24, 24), (-.89, 25), (-.54, 24), (-.19, 21), (2.95, 16), (.19, 16)): F.tube([(56, 36), (56 + C(a) * L * .6, 36 + S(a) * L * .6), (56 + C(a) * L + S(2 * PI * t + a * 2) * 1.6, 36 + S(a) * L - 1 - w * 2)], 6, .6, HA, edge=.75)   # hair like a storm
    for s in (-1, 1): F.tube([(56 + s * 7, 27), (56 + s * 11, 19), (56 + s * 9, 12)], 3, .6, BONE)
    F.ball(56, 38, 14, 12.6, B_)
    for s in (-1, 1): F.tube([(56 + s * 1.5, 34 + w), (56 + s * 7, 29.5 - w), (56 + s * 13, 32)], 2.6, 1, HA, edge=.6); F.ball(56 + s * 6.4, 37, 4, 3.2 + w, WH, edge=.3, bias=.2); F.ball(56 + s * 6, 37.2, 1.5, 1.7, [IK if not w else hx('f0a020')], edge=None)
    F.ball(56, 41.5, 3.4, 2.6, B_, bias=.15, edge=.55); F.rows(48, 45, ['kkkkkkkkkkkkkkkk', 'kwkkwwkwwkwwkkwk', 'kwwkrrrrrrrrkwwk', '.kwkkkkkkkkkkwk.'] if not w else ['kkkkkkkkkkkkkkkk', 'kwkwwkwwkwwkwkwk', 'kwwkrrrrrrrrkwwk', 'kwkrrrrrrrrrrkwk', '.kkwwkwwkwwkwkk.', '...kkkkkkkkkk...'], {'k': hx('141b3a'), 'w': hx('ffffff'), 'r': hx('c02a4c')})
    F.straight(); return F


BOSSES = {'Daruma': daruma, 'Kyubi': kyubi, 'Heike': heike, 'Kraken': kraken, 'Nekomata': nekomata, 'Hortlak': hortlak, 'Orochi': orochi, 'Lotus': lotus, 'Ryu': ryu, 'Raiden': raijin}


def frames(name):   # six pictures of breathing, two of the wind-up, all on one canvas size
    f = BOSSES[name]; ims = [f(i / 6, 0).image() for i in range(6)] + [f(i / 2 + .1, 1).image() for i in range(2)]; bb = [im.getbbox() for im in ims]; x0, y0, x1, y1 = min(b[0] for b in bb), min(b[1] for b in bb), max(b[2] for b in bb), max(b[3] for b in bb)
    cx = ims[0].width / 2; hw = math.ceil(max(cx - x0, x1 - cx)); return [im.crop((int(cx - hw), y0, int(cx + hw), y1)) for im in ims]


if __name__ == '__main__':
    out = sys.argv[sys.argv.index('--preview') + 1]; names = [a for a in sys.argv[1:] if a in BOSSES] or list(BOSSES); K = 4; rows = []
    for n in names:
        fr = frames(n); pick = [fr[0], fr[2], fr[4], fr[6]]; r = Image.new('RGBA', (sum(i.width for i in pick) * K + 30, pick[0].height * K), (92, 120, 104, 255)); x = 0
        for i in pick: r.alpha_composite(i.resize((i.width * K, i.height * K), 0), (x, 0)); x += i.width * K + 10
        rows.append(r); print(n, fr[0].size)
    W = Image.new('RGBA', (max(r.width for r in rows), sum(r.height + 10 for r in rows)), (92, 120, 104, 255)); y = 0
    for r in rows: W.alpha_composite(r, (0, y)); y += r.height + 10
    W.convert('RGB').save(out)

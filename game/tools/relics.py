# Yadigârlar: what every boss leaves behind, drawn with tools/figure.py on 28 x 28 art pixels, shown four times as large
# (assets/ui/rl_<boss>.png), the cabinet they stand in (assets/ui/kit/niche_*.png, plank.png), and the skill cards and the tab
# that came with the ten regions, on the pack's icon plates.
#   py tools/relics.py [--preview out.png]
import math, os, sys
import numpy as np
from PIL import Image
from figure import Fig, INK, hx, ramp
S, C, PI = math.sin, math.cos, math.pi; UI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'ui')
GOLD = ramp('7a4418 c07a26 f0b440 ffe08a fff8d0'); WOOD = ramp('3a2018 6a3e26 9c6238 cc9458'); WH = hx('ffffff'); IK = hx('141b1b'); BONE = ramp('8c6f5c c9ab86 f2dcb4 fff6dc'); STEEL = ramp('3c4668 6e7ca4 aebcd8 eef4ff'); RED = ramp('5a1226 94203a cf3444 ee5a52 ff9a80'); CORD = ramp('8a1a30 d0344a ff7a70')


def cord(F, x=14, y=4): F.tube([(x - 5, y + 4), (x - 3, y - 1), (x, y - 2.4), (x + 3, y - 1), (x + 5, y + 4)], .9, .9, CORD); F.ball(x, y + 1.6, 1.8, 1.6, CORD)
def GiantSlime2(F):   # a jar with a living drop
    F.ball(14, 17, 9.4, 9, ramp('2a5a6a 5aa8b8 b4ecf0 ffffff'), bias=-.1); F.ball(14, 18.6, 7.4, 6.4, ramp('2f6a1e 57a02a 8fd048 d0ff90'), edge=.6); [F.dot(14 + s * 2.6 - .5, 17, IK, 1, 2) for s in (-1, 1)]; F.dot(9, 13, WH, 2, 3); F.plate([(9, 6), (19, 6), (18, 10), (10, 10)], WOOD, 2); F.plate([(10, 3), (18, 3), (17.4, 6), (10.6, 6)], WOOD, 3)
def GiantFrog(F):   # a crown of water lilies
    G = ramp('1c5044 2f7a4c 5cab52 a4d862'); P = ramp('b84a7a f08ab4 ffc4da fff0f6'); F.tube([(4, 20), (8, 24), (14, 25), (20, 24), (24, 20)], 3, 3, G)
    for x, y, r in ((7, 17, 4), (21, 17, 4), (14, 13, 6)):
        for a in (-2.7, -.44, -2.15, -1, -1.57): F.ball(x + C(a) * r * .62, y + S(a) * r * .62, r * .62, r * .36, P, deg=math.degrees(a), edge=.7)
        F.ball(x, y + r * .2, r * .34, r * .3, GOLD, edge=.6)
def Daruma(F):   # a wish that waits for its second eye
    F.ball(14, 15, 10.6, 10.4, RED); F.ball(14, 14, 7.4, 6.4, ramp('b98a78 e6c4a4 fbe8cc fffaf0'), edge=.5); [F.ball(14 + s * 3.4, 13.4, 2.5, 2.5, ramp('d6d0dc ffffff'), bias=.4, edge=.3) for s in (-1, 1)]; F.ball(10.8, 13.6, 1.2, 1.2, [IK], edge=None)
    for s in (-1, 1): F.tube([(14 + s * 1.6, 10.6), (14 + s * 4, 8.6), (14 + s * 7, 10)], 1, .4, ramp('17131f 3a3048'), edge=None)
    F.line([(11, 17.6), (14, 18.4), (17, 17.6)], IK, 12); F.line([(8, 22), (14, 24), (20, 22)], GOLD[2], 20)
def Kyubi(F):   # the fox's mask
    W = ramp('9a92b8 cfc8dc f6eff0 ffffff'); O = ramp('a8402f e0713a f7a052')
    for s in (-1, 1): F.plate([(14 + s * 10, 1), (14 + s * 9.4, 13), (14 + s * 2.4, 8)], W, 2); F.plate([(14 + s * 8.6, 4.6), (14 + s * 8, 11), (14 + s * 4.6, 8.6)], O, 1, edge=None, lit=False)
    F.ball(14, 14, 10, 8.4, W); F.ball(14, 19.4, 5, 5, W, edge=None, bias=.1); F.rows(12, 19, ['kkkk', '.kk.'], {'k': IK}); F.rows(6, 12, ['rr.....', '.kkk...', '..kkkk.'], {'k': IK, 'r': hx('d8344a')}); F.rows(15, 12, ['rr.....', '.kkk...', '..kkkk.'], {'k': IK, 'r': hx('d8344a')}, flip=True); F.rows(12, 7, ['.rr.', 'r..r', '.rr.'], {'r': hx('d8344a')}); [F.line([(14 + s * 7, 17 + i * 2), (14 + s * 9.4, 16.6 + i * 2)], hx('d8344a'), 6) for s in (-1, 1) for i in (0, 1)]
def GiantBamboo(F):   # jade bamboo on a cord
    J = ramp('0f4a3a 1f8a62 4fd094 b0ffd0'); F.tube([(9, 25), (19, 6)], 3.6, 3.6, J)
    for t in (.12, .4, .68, .94): x, y = 9 + 10 * t, 25 - 19 * t; F.line([(x - 3.2, y - 1.8), (x + 3.2, y + 1.6)], J[0], 10); F.line([(x - 3, y - 2.8), (x + 3.2, y + .6)], J[3], 10)
    F.plate([(19, 12), (26, 7), (24, 14)], J, 2); F.plate([(10, 17), (3, 13), (5, 20)], J, 2); cord(F, 20, 3)
def GiantRacoon(F):   # three claws on a cord
    F.tube([(3, 6), (8, 12), (14, 13), (20, 12), (25, 6)], 1, 1, CORD)
    for x, y, d in ((7, 11, -1.4), (14, 13, 0), (21, 11, 1.4)): F.tube([(x, y), (x + d * .4, y + 6), (x - d * .6 - (1.4 if d == 0 else 0), y + 12)], 3, .5, BONE); F.ball(x, y, 3, 2.4, GOLD)
def Heike(F):   # the shogun's helmet
    F.plate([(3, 17), (25, 17), (27, 24), (1, 24)], RED, 1); F.ball(14, 15, 9.8, 9, RED, cut=lambda u, v: v < .32); F.plate([(4, 16.4), (24, 16.4), (24.6, 19), (3.4, 19)], GOLD, 2); [F.line([(5, y), (23, y)], RED[3 if y == 21 else 0], 20) for y in (21, 23)]
    for s in (-1, 1): F.tube([(14 + s, 14), (14 + s * 7, 9), (14 + s * 9, 1.6)], 1.7, .4, GOLD)
    F.ball(14, 13.4, 2.6, 2.6, GOLD)
def Kraken(F):   # a crown out of a wreck
    F.plate([(4, 21), (3, 7), (8.4, 13), (14, 4), (19.6, 13), (25, 7), (24, 21)], GOLD, 2); F.plate([(4, 20), (24, 20), (24, 25), (4, 25)], GOLD, 1); [F.ball(x, 22.4, 1.7, 1.7, [hx(c)], edge=.4) for x, c in ((8, 'e0394c'), (14, '35d0c0'), (20, 'e0394c'))]; [F.ball(x, y, 1.6, 1.6, GOLD) for x, y in ((3, 6.4), (14, 3.4), (25, 6.4))]
    G = ramp('1c5044 2f8a5c 6cc870'); F.tube([(5, 13), (8, 17), (6, 22), (9, 26)], 1.2, .6, G); F.ball(20, 16.6, 2.2, 2, ramp('b84a7a f08ab4 ffc4da'))
def DemonCyclop(F):   # the red eye, still looking
    for a in (-2.5, -.64, 2.2, .94, 1.57): F.tube([(14 + C(a) * 10.4, 15 + S(a) * 10), (14 + C(a) * 7.6, 15 + S(a) * 7.4), (14 + C(a + .3) * 5.4, 14 + S(a + .3) * 5.4)], 2.2, .8, ramp('2a1a2c 5a3a5c 8a648c'))
    F.ball(14, 14, 7.6, 7.6, ramp('b8a8b4 ece0e4 ffffff')); F.ball(14, 14, 4.8, 4.8, RED, edge=None); F.ball(14, 14, 1.5, 3.4, [IK], edge=None); F.dot(11, 10, WH, 2, 2)
def GiantRacoonGold(F):   # a golden bell
    cord(F, 14, 3); F.ball(14, 13, 7, 7.4, GOLD, cut=lambda u, v: v < .4); F.plate([(7.2, 13), (20.8, 13), (23.6, 22), (4.4, 22)], GOLD, 2); F.plate([(3.6, 21), (24.4, 21), (24.4, 24.4), (3.6, 24.4)], GOLD, 3); F.ball(14, 25.4, 2.2, 1.8, GOLD, bias=-.3); F.line([(8, 16), (20, 16)], GOLD[0], 20); F.dot(9, 9, WH, 2, 3)
def Nekomata(F):   # the night cat's silver bell
    F.tube([(3, 9), (9, 5), (19, 5), (25, 9)], 2.2, 2.2, ramp('2c2450 4c4088 7a6cc0')); F.ball(14, 16, 8.6, 8.4, STEEL); F.line([(5.6, 16), (14, 18), (22.4, 16)], STEEL[0], 24); F.line([(6, 18), (14, 20), (22, 18)], STEEL[3], 24); F.ball(14, 21, 1.7, 1.6, [IK], edge=None); F.line([(14, 21), (14, 24)], IK, 6); F.dot(9, 11, WH, 3, 2)
def Hortlak(F):   # a lantern that does not go out
    FI = ramp('b83a18 ee6a22 ffa63c ffdf78 fffbe0'); W = ramp('1c1426 46344c 6e5670'); F.tube([(9, 5), (11, 1.6), (17, 1.6), (19, 5)], .9, .9, W); F.ball(14, 14.6, 9, 8.8, FI, bias=.1, pat=lambda u, v: -.4 * (abs(((v * 9 + 18) % 3.4) - 1.7) > 1.25))
    for y in (5.6, 23.4): F.plate([(9, y - 1.4), (19, y - 1.4), (19, y + 1.6), (9, y + 1.6)], W, 1)
    F.ball(14, 15, 2.8, 3.8, ramp('ffdf78 ffffff'), edge=None, bias=.3)
def GiantSpirit(F):   # a heart of ice
    I = ramp('2458a8 4a9ae0 9adcff e4faff'); F.plate([(14, 26), (3, 13), (4, 7), (9, 4), (14, 8), (19, 4), (24, 7), (25, 13)], I, 1); F.plate([(14, 8), (9, 4), (4, 7), (8, 12)], I, 3, edge=None); F.plate([(14, 8), (8, 12), (14, 26), (17, 13)], I, 2, edge=None); F.plate([(17, 13), (14, 26), (25, 13), (20, 11)], I, 0, edge=None); F.dot(8, 7, WH, 2, 2); F.dot(20, 7, WH, 1, 2)
def TenguBlue(F):   # a fan of feathers
    B = ramp('1c3a6a 3468a8 6aa4dc bce0ff')
    for i, a in enumerate((-2.5, -2.03, -1.57, -1.11, -.64)): F.ball(14 + C(a) * 8.6, 18 + S(a) * 9.4, 8, 3.2, B, deg=math.degrees(a), pat=lambda u, v: -.5 * (abs(v) < .14)); F.ball(14 + C(a) * 14, 18 + S(a) * 15, 2.4, 1.8, ramp('d8344a ff7a70'), deg=math.degrees(a), edge=None)
    F.tube([(14, 17), (14, 27)], 1.7, 1.9, WOOD); F.ball(14, 18, 2.8, 2.4, GOLD)
def Orochi(F):   # a dagger made of a fang
    G = ramp('1c4a48 2f7452 58a64f 9fd25a'); F.tube([(19, 9), (12, 16), (5, 26)], 4, .5, BONE); F.tube([(17, 11), (24, 4)], 2.2, 2.4, G); F.tube([(14, 7), (18, 11), (22, 14)], 1.6, 1.6, GOLD); F.ball(24.4, 3.6, 2, 2, GOLD); [F.line([(18.4 + i * 2, 10 - i * 2), (20 + i * 2, 11.4 - i * 2)], G[0], 5) for i in range(3)]; F.ball(5.4, 25.4, 1.3, 1.3, ramp('63bf3a d8ff5a'), edge=None)
def Lotus(F):   # a black lotus under glass
    P = ramp('2a1040 5a2a86 9a58cc dca8ff'); F.plate([(5, 22), (23, 22), (24, 26), (4, 26)], WOOD, 2); F.ball(14, 13, 9.4, 11, ramp('3a5a7a 7aa8c8 c4ecf8 ffffff'), bias=-.35, cut=lambda u, v: v < .86)
    for a in (-2.75, -.39, -2.2, -.94, -1.57): F.ball(14 + C(a) * 4.2, 17 + S(a) * 4.6, 4.4, 2.1, P, deg=math.degrees(a), edge=.6)
    F.ball(14, 17, 1.6, 1.4, ramp('63bf3a d8ff5a'), edge=.6); F.dot(8, 6, WH, 2, 4)
def GiantFlam(F):   # an ember in its bowl
    FI = ramp('b83a18 ee6a22 ffa63c ffdf78 fffbe0'); F.plate([(6, 13), (9, 5), (12, 9), (14, .6), (17, 8), (20, 4), (22, 13), (20, 18), (8, 18)], FI, 2); F.plate([(9, 14), (11.6, 9), (14, 6), (17, 11), (19, 14), (17, 18), (11, 18)], FI, 4, edge=None, lit=False); F.ball(14, 19, 10, 6.4, ramp('2c2a38 54506a 8a86a6'), cut=lambda u, v: v > -.2); F.plate([(3.6, 16.6), (24.4, 16.6), (24.4, 19), (3.6, 19)], GOLD, 2); F.plate([(9, 24), (19, 24), (20, 26.6), (8, 26.6)], ramp('2c2a38 54506a'), 1)
def TenguRed(F):   # the red mask
    F.ball(14, 14, 10.4, 11, RED); [F.tube([(14 + s * 2, 9.6), (14 + s * 6, 6.6), (14 + s * 10, 9)], 1.8, .7, ramp('b8b0cc ffffff'), edge=None) for s in (-1, 1)]; [F.ball(14 + s * 4.6, 11.6, 2, 1.7, ramp('ffcf3a ffe98a'), edge=.3) for s in (-1, 1)]; [F.dot(14 + s * 4.6 - .5, 11, IK, 1, 2) for s in (-1, 1)]; F.tube([(14, 12), (14.6, 16), (17, 21)], 2.4, 2.2, RED, bias=.15); F.rows(8, 20, ['kkkkkkk', '.kwkwk.'], {'k': IK, 'w': WH}); F.tube([(9, 23), (14, 26), (19, 23)], 1.6, 1, ramp('b8b0cc ffffff'), edge=.6)
def Ryu(F):   # the dragon's pearl
    T = ramp('145a6a 1f8a84 4fc09a a4ecb8')
    for s, a0 in ((-1, 2.5), (1, .64)): F.plate([(14 + s * 9, 20), (14 + s * 13, 13), (14 + s * 10, 12), (14 + s * 12, 5), (14 + s * 6, 9)], T, 2)
    F.plate([(6, 20), (22, 20), (19, 26), (9, 26)], T, 1); F.ball(14, 14, 8.6, 8.6, ramp('a8508a e88cc0 ffc8e4 fff0f8 ffffff')); F.dot(9, 8, WH, 3, 2); F.dot(8, 11, WH, 1, 2); F.ball(17, 18, 2, 1.4, [hx('fff0f8')], edge=None)
def Raiden(F):   # the storm's drum
    F.ball(14, 14, 11, 11, RED); F.ball(14, 14, 8, 8, ramp('9a7a58 d8bc90 f8ecc8 fffdf0'), edge=.5); F.rows(10, 7, ['....kk..', '...kk...', '..kkk...', '.kkkkkk.', '...kkk..', '...kk...', '..kk....', '..k.....'], {'k': hx('f0a020')}); [F.ball(14 + C(k * PI / 4) * 9.6, 14 + S(k * PI / 4) * 9.6, 1, 1, GOLD, edge=None, bias=.3) for k in range(8)]
RELICS = [GiantSlime2, GiantFrog, Daruma, Kyubi, GiantBamboo, GiantRacoon, Heike, Kraken, DemonCyclop, GiantRacoonGold, Nekomata, Hortlak, GiantSpirit, TenguBlue, Orochi, Lotus, GiantFlam, TenguRed, Ryu, Raiden]


# ---------------- Tılsımlar: cloth pouches on a cord (assets/ui/cm_<slot>.png), a blade, a coin, a shield sewn on
def pouch(F, col, sew):
    M = ramp(col); F.tube([(9, 7), (10, 2.6), (14, 1.4), (18, 2.6), (19, 7)], .9, .9, CORD); F.plate([(8, 7), (20, 7), (23, 12), (23, 25), (5, 25), (5, 12)], M, 2); F.plate([(8, 7), (20, 7), (22.6, 11.6), (5.4, 11.6)], M, 3, edge=None); F.line([(5.6, 12), (22.4, 12)], M[0], 24)
    for x in (9.5, 14, 18.5): F.ball(x, 9, .9, .9, GOLD, edge=None, bias=.4)
    F.line([(6, 23), (22, 23)], GOLD[2], 24); sew(F); F.ball(14, 5.4, 2, 1.6, CORD)
def cm_atk(F): pouch(F, '6a1428 b02c3c e2525a ff9088', lambda F: (F.tube([(9.6, 21.4), (17.6, 14.2)], 1.3, .8, STEEL), F.tube([(18.4, 21.4), (10.4, 14.2)], 1.3, .8, STEEL), [F.ball(x, 21.4, 1.3, 1.3, GOLD) for x in (9.4, 18.6)]))
def cm_gold(F): pouch(F, '7a4a12 c4841e f2b83c ffe48c', lambda F: (F.ball(14, 17.6, 4.6, 4.6, GOLD), F.plate([(12.7, 16.3), (15.3, 16.3), (15.3, 18.9), (12.7, 18.9)], [hx('7a4418')], 0, edge=None, lit=False)))
def cm_guard(F): pouch(F, '1c3a7a 2f68b4 5aa0e4 b0dcff', lambda F: F.plate([(9.4, 14), (14, 13), (18.6, 14), (18, 18.6), (14, 21.8), (10, 18.6)], STEEL, 2))
CHARMS = [cm_atk, cm_gold, cm_guard]


# ---------------- 24 x 24 plates in the pack's icon style: a colour with cut corners, a soft halo, two sparkles
def plate(col, draw):
    R = ramp(col); F = Fig(24, 24); draw(F); ob = F.image(); im = Image.new('RGBA', (24, 24)); p = im.load(); a = ob.getchannel('A').load()
    for y in range(24):
        for x in range(24):
            if (x in (0, 23) and y in (0, 23)): continue
            edge = x in (0, 23) or y in (0, 23); near = any(0 <= x + i < 24 and 0 <= y + j < 24 and a[x + i, y + j] for i in range(-2, 3) for j in range(-2, 3) if abs(i) + abs(j) < 4)
            c = R[0] if edge else R[3] if near and (x + y) % 2 == 0 else R[2] if near else R[1]; p[x, y] = tuple(int(v) for v in c) + (255,)
    im.alpha_composite(ob)
    for x, y in ((3, 4), (20, 18)):
        if not a[x, y]: [p.__setitem__((x + i, y + j), (255, 255, 255, 255)) for i, j in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)) if not a[x + i, y + j]]
    return im
def petals(F): [(lambda a: F.ball(12 + C(a) * 4.6, 12 + S(a) * 4.6, 4.2, 3.4, ramp('a83a6a e0709c ff9fc0 ffd2e0 fff4f6'), deg=math.degrees(a), bias=.15, edge=.7))(k * 2 * PI / 5 - PI / 2) for k in range(5)]; F.ball(12, 12, 2.2, 2.2, GOLD, edge=.7)
def bubble(F): F.ball(12, 12, 8.4, 8.4, ramp('2f7fb0 6cc4e4 b8f0fa ffffff'), pat=lambda u, v: .8 * ((u * u + v * v) > .7) - .2); F.ball(12, 13.4, 3.4, 3.8, ramp('4a6ac0 7a9cec b8d0ff'), edge=.6); F.dot(7, 6, WH, 3, 2); F.dot(6, 8, WH, 1, 2); F.dot(16, 16, hx('b8f0fa'), 2, 1)
def venom(F): V = ramp('24501c 4a9a2c 96dc3c e6ff8a'); F.ball(12, 14.6, 6.6, 6.4, V); F.plate([(6.6, 12), (11.8, 2.4), (17.4, 12)], V, 2, edge=None, lit=False); F.rows(8, 12, ['.kk..kk.', '.kk..kk.', '........', '..kkkk..'], {'k': hx('1c3a14')}); F.dot(8, 10, WH, 1, 3)
def storm(F): C1 = ramp('4a4a7a 7a7cb4 b4b8e4 f0f2ff'); F.plate([(13.4, 9), (7.4, 16), (11.4, 16), (9.4, 22), (16.8, 13.6), (12.8, 13.6), (15.6, 9)], ramp('c07a1a ffce3a fff49a'), 1); [F.ball(x, y, r, r * .8, C1) for x, y, r in ((7.4, 8, 4), (16.8, 8.4, 4), (12, 6.4, 5))]
def echo(F):
    for k, c in ((-4, '5a4a9a 7a6ac0 9a8ae0'), (0, '7a6ac0 a89af0 cabfff'), (4, '8894b8 c4d0ec ffffff')): F.plate([(12 + k, 3), (14.6 + k, 9.6), (21 + k * .4, 12), (14.6 + k, 14.4), (12 + k, 21), (9.4 + k, 14.4), (3 + k, 12), (9.4 + k, 9.6)], ramp(c), 1)
    F.ball(16, 12, 1.8, 1.8, [IK], edge=None)
def maneki(F): W = ramp('a8a4bc d6d0dc f6f0ee ffffff'); F.ball(11.4, 17, 6.4, 5.6, W); F.tube([(17, 15), (19, 11), (18.6, 6)], 2.2, 2.4, W); [F.plate([(11 + s * 6, 3), (11 + s * 5.6, 9), (11 + s * 1.6, 6)], W, 2) for s in (-1, 1)]; F.ball(11, 10, 6.4, 5.4, W); F.rows(7, 9, ['kk....kk', '.......', '...pp...', '..k..k..'], {'k': IK, 'p': hx('e07a9c')}); F.tube([(6.4, 14.4), (11, 15.6), (15.6, 14.4)], 1, 1, CORD); F.ball(11, 18.4, 2.6, 2.6, GOLD)
def shelf(F): F.plate([(2, 18), (22, 18), (22, 21.4), (2, 21.4)], WOOD, 2); F.ball(7.4, 13, 3.8, 4.6, ramp('b83a18 ee6a22 ffa63c ffdf78')); F.plate([(5.4, 7.4), (9.4, 7.4), (9.4, 9), (5.4, 9)], ramp('1c1426 6e5670'), 1); F.ball(16.4, 13.4, 4.2, 4.2, ramp('a8508a e88cc0 ffc8e4 ffffff')); F.dot(14, 11, WH, 2, 1)
def soul(F): S1 = ramp('2a6ab0 4fb4e4 a4ecf8 ffffff'); F.tube([(14, 11.6), (18, 8.8), (15, 5.4), (18.4, 2.4)], 3.4, .5, S1); F.ball(11, 15, 6, 5.6, S1); F.rows(8, 13, ['k...k', 'k...k', '.....', '..k..'], {'k': hx('1c3a6a')})
def fener(F): F.plate([(9, 2), (15, 2), (15, 5), (9, 5)], GOLD, 2); F.ball(12, 12, 7.4, 7.6, ramp('b85a1c e8862c ffb648 ffdc84 fff6cc'), pat=lambda u, v: -.55 * (np.floor((v + 1) * 4) % 2)); F.plate([(9, 19), (15, 19), (15, 21), (9, 21)], GOLD, 1); F.line([(12, 21), (12, 23)], hx('c8323c'), 6)
PLATES = {'ic_fener': ('2c2c5c 44448a 6464b0 8484cc', fener), 'ic_soul': ('3a2466 5a3c94 7a5cb8 9c84d4', soul), 'ic_petals': ('8a2a5a c04a80 e07aa4 f0a0c0', petals), 'ic_bubble': ('1c4a7a 2a72a8 4a9ccc 74c0e4', bubble), 'ic_venom': ('5a2a6a 8244a0 a468c4 c08cdc', venom), 'ic_storm': ('2c2c5c 44448a 6464b0 8484cc', storm), 'ic_echo': ('1c5a5a 2a8480 4aaca0 74ccb8', echo), 'ic_maneki': ('8a2030 bc3440 dc5a58 ee8478', maneki), 'ic_relic': ('4a3a7a 6a54a4 8c74c8 ac98e0', shelf)}


# ---------------- the cabinet they stand in (assets/ui/kit, one picture pixel per art pixel)
def px(h): return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
# the light says what stands there: violet relics, and for weapons and costumes how rare they are. The first colour is the wall
LIGHT = {'violet': '1d1630 271d40 33264f 443262 5a4279 745791', 'slate': '1a1e2e 232a3e 2e3850 3d4a66 526283 7386a8', 'blue': '12203a 182b4d 1f3b69 2a5089 3a6fb0 5b9ad6', 'green': '14261f 1b352b 24493a 32624a 478560 6cb081',
         'gold': '2a1d12 3c2a17 553b1d 765225 a07332 cfa04c', 'red': '2a1220 3e1a2b 582438 7a3047 a34457 cf6b70', 'amber': '2b1812 402318 5c321e 804626 ab6333 d88d4c', 'dim': '181b28 1c2030 212638 283044 303a50 3a465e'}
def niche(light):   # a lit recess, 46 x 46: steps of light under an arch, no soft edges
    wall, *steps = LIGHT[light].split(); im = Image.new('RGBA', (46, 46), px(wall)); p = im.load()
    for c, x0, top in zip(steps, (2, 5, 9, 14, 19), (3, 7, 12, 19, 28)):
        w = 46 - 2 * x0; r = w / 2
        for y in range(top, 46):
            for x in range(x0, 46 - x0):
                dx, dy = x + .5 - 23, min(0, y + .5 - (top + r * .62))
                if (dx / r) ** 2 + (dy / (r * .62)) ** 2 <= 1: p[x, y] = px(c)
    if light == 'dim': return im
    for x in range(20, 26): p[x, 0] = px('b8741f'); p[x, 1] = px('ffd769' if 20 < x < 25 else 'b8741f')   # the little brass lamp above
    for x in range(21, 25): p[x, 2] = px('fff6d0')
    return im
def plank():   # 64 x 10, runs on sideways
    rows = ['f0bf7c', 'd99a56', 'c4844a', 'c4844a', 'b5753f', 'b5753f', '9c6034', '6f4024', '4a2a1a', '10111c']; im = Image.new('RGBA', (64, 10)); p = im.load()
    for y, c in enumerate(rows):
        for x in range(64): p[x, y] = px(c)
    for x0, y, n, c in ((4, 2, 13, 'b5753f'), (22, 4, 17, 'a4683a'), (44, 3, 9, 'b5753f'), (52, 5, 8, 'a4683a'), (9, 5, 8, 'a4683a'), (33, 2, 6, 'b5753f'), (58, 2, 6, 'b5753f')):
        for x in range(x0, x0 + n): p[x % 64, y] = px(c)
    return im


def dojo():   # the practice hall behind the live throw in Silahlar, 288 x 58: paper windows, a hanging scroll, a plank floor
    im = Image.new('RGBA', (288, 58)); p = im.load()
    def box(x, y, w, h, c):
        for j in range(max(0, y), min(58, y + h)):
            for i in range(max(0, x), min(288, x + w)): p[i, j] = px(c)
    box(0, 0, 288, 40, '3a2a34')
    for y, c in ((0, '241a28'), (15, '55384a'), (16, '2a1d2a')): box(0, y, 288, 1 if y else 15, c)
    for x0 in range(-24, 288, 72):   # a bay: post, two paper windows with the evening behind them, post
        for k in range(2):
            x = x0 + 8 + k * 30; box(x, 19, 28, 18, '5c3e30'); box(x + 1, 20, 26, 16, 'd9b98a'); box(x + 1, 20, 26, 5, 'c79f78'); box(x + 1, 33, 26, 3, 'e8cf9e')
            for i in (9, 18): box(x + i, 20, 1, 16, '8a6248')
            for j in (25, 31): box(x + 1, j, 26, 1, '8a6248')
        box(x0, 0, 6, 40, '6a4632'); box(x0, 0, 2, 40, '8a6044'); box(x0 + 5, 0, 1, 40, '412a24')
    box(0, 37, 288, 3, '4a3028'); box(0, 37, 288, 1, '7a5440')
    for y in range(40, 58):   # the floor: wide boards running away, lit in the middle
        c = ('8a5c3c', '9c6a44', 'a8744a', 'b07c50')[min(3, (y - 40) // 4)]; box(0, y, 288, 1, c)
    for y, n in ((44, 0), (49, 1), (55, 0)):
        box(0, y, 288, 1, '6f4830')
        for x in range(20 + n * 34, 288, 68): box(x, y - 4, 1, 4, '7c5236')
    box(0, 40, 288, 1, '2c1c1c'); box(0, 41, 288, 1, '6a4530')
    return im


def main():
    ims = {}
    for n in LIGHT: im = ims['niche_' + n] = niche(n); im.save(os.path.join(UI, 'kit', f'niche_{n}.png'), optimize=True)
    im = ims['plank'] = plank(); im.save(os.path.join(UI, 'kit', 'plank.png'), optimize=True); im = ims['dojo'] = dojo(); im.save(os.path.join(UI, 'kit', 'dojo.png'), optimize=True)
    for f in RELICS: F = Fig(28, 28); f(F); im = ims['rl_' + f.__name__] = F.image(); im.resize((112, 112), 0).save(os.path.join(UI, f'rl_{f.__name__}.png'), optimize=True)
    for f in CHARMS: F = Fig(28, 28); f(F); im = ims[f.__name__] = F.image(); im.resize((112, 112), 0).save(os.path.join(UI, f'{f.__name__}.png'), optimize=True)
    for n, (c, d) in PLATES.items(): im = ims[n] = plate(c, d); im.resize((96, 96), 0).save(os.path.join(UI, n + '.png'), optimize=True)
    return ims


if __name__ == '__main__':
    I = main(); print(len(I), 'pictures')
    if '--preview' in sys.argv:
        K = 5; I = {k: v for k, v in I.items() if k[:5] != 'niche' and k not in ('plank', 'dojo')}; W = Image.new('RGBA', (9 * 30 * K, 3 * 30 * K), (62, 72, 98, 255))
        for i, im in enumerate(I.values()): W.alpha_composite(im.resize((im.width * K, im.height * K), 0), ((i % 9) * 30 * K + K, (i // 9) * 30 * K + K))
        W.convert('RGB').save(sys.argv[sys.argv.index('--preview') + 1])

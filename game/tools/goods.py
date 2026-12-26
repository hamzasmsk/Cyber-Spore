"""Shuriken Squad — what lies on the shop's shelves (features/shop.js): every pack of gems and gold as the thing its name says
(a handful, a pouch, a chest, a treasure, a dragon's hoard) and the daily gift in its cloth. 28 x 28 art pixels, saved four
times as large like the relics (assets/ui/gd_*.png).
  py -3 tools/goods.py [--preview out.png]"""
import math, os, sys
from PIL import Image
from figure import Fig, hx, ramp
UI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'ui')
GOLD = ramp('7a4418 c07a26 f0b440 ffe08a fff8d0'); WOOD = ramp('3a2018 6a3e26 9c6238 cc9458'); IK = hx('141b1b'); WH = hx('ffffff')


def art(n, k): im = Image.open(os.path.join(UI, n + '.png')).convert('RGBA'); return im.resize((im.width // k, im.height // k), 0)
GEM, COIN = art('gem', 4), art('kit/coin_s', 1)
def lum(c): return c[0] * .3 + c[1] * .59 + c[2] * .11
def dyed(im, col):   # the same stone in another colour: its tones, dark to light, onto another ramp
    R = [tuple(int(v) for v in c) for c in ramp(col)]; im = im.copy(); p = im.load(); T = sorted({p[x, y][:3] for y in range(im.height) for x in range(im.width) if p[x, y][3] and lum(p[x, y]) > 40}, key=lum)
    for y in range(im.height):
        for x in range(im.width):
            if p[x, y][3] and p[x, y][:3] in T: p[x, y] = R[round(T.index(p[x, y][:3]) / max(1, len(T) - 1) * (len(R) - 1))] + (255,)
    return im
RUBY, JADE, VIOLET, SUN = (dyed(GEM, c) for c in ('7a1230 c22840 ee4a56 ff8a80 ffe0d8', '0f5a42 1f9a66 48cf8a a0f4b8 f0ffe8', '4a2490 7a44cc a874f0 d0a8ff f8ecff', '9a5a12 e09a28 ffc848 ffe48c fffbe0'))


def stack(*L):   # layers from the back to the front: a drawing, or (picture, x, y)
    im = Image.new('RGBA', (28, 28))
    for q in L:
        if isinstance(q, Fig): im.alpha_composite(q.image())
        else:
            a, x, y = q; t = Image.new('RGBA', (28, 28)); t.paste(a, (x, y), a); im.alpha_composite(t)
    return im
def fig(*D):
    F = Fig(28, 28)
    for d in D: d(F)
    return F
def shine(im, *P):   # small crosses of light
    p = im.load()
    for x, y in P:
        for i, j in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            if 0 <= x + i < 28 and 0 <= y + j < 28: p[x + i, y + j] = (255, 255, 255, 255)
    return im


def sack(C, D):   # an open pouch: the inside behind, the round body in front with its cord
    back = fig(lambda F: F.ball(14, 13, 8.6, 3.4, C[:2]))
    def body(F):
        F.ball(14, 20, 11, 7.6, C); F.plate([(5.4, 14), (22.6, 14), (24, 19), (4, 19)], C, 2, edge=None, lit=False); F.tube([(4.6, 14), (9, 16.4), (14, 17), (19, 16.4), (23.4, 14)], 1.5, 1.5, D)
        F.ball(14, 21.6, 3, 3, D); F.ball(14, 21.6, 1.3, 1.3, C, edge=None)
    return back, fig(body)
def chest(y=0, lid=True):   # an open chest: the raised lid behind, the banded box in front
    def back(F): F.plate([(3, 10 + y), (3.6, 4 + y), (6, 1.4 + y), (22, 1.4 + y), (24.4, 4 + y), (25, 10 + y)], WOOD, 1); F.plate([(5.4, 11 + y), (6, 5 + y), (22, 5 + y), (22.6, 11 + y)], WOOD[:2], 0, lit=False); F.plate([(3, 9 + y), (3.6, 4 + y), (6, 1.4 + y), (22, 1.4 + y), (24.4, 4 + y), (25, 9 + y), (23, 9 + y), (22.4, 5 + y), (20.8, 3.6 + y), (7.2, 3.6 + y), (5.6, 5 + y), (5, 9 + y)], GOLD, 2)
    def box(F):
        F.plate([(2, 14 + y), (26, 14 + y), (25, 26), (3, 26)], WOOD, 2); F.line([(4, 20 + y / 2), (24, 20 + y / 2)], WOOD[1], 24)
        for x in (5, 20): F.plate([(x, 14 + y), (x + 3, 14 + y), (x + 3, 26), (x, 26)], GOLD, 2)
        F.plate([(2, 13 + y), (26, 13 + y), (26, 16 + y), (2, 16 + y)], GOLD, 2); F.plate([(11.6, 14 + y), (16.4, 14 + y), (16.4, 20 + y), (11.6, 20 + y)], GOLD, 3); F.dot(13.5, 16 + y, IK, 1, 2); F.dot(14, 16 + y, IK, 1, 2)
    return fig(back), fig(box)
def dragon(F):   # small, golden green, keeping an eye on the heap
    G = ramp('0f5a48 1f8a64 4fc48e a8f0b8'); F.tube([(4, 25), (1.8, 18), (6, 12), (12, 13), (18, 16), (25, 14), (23.4, 7)], 1.4, 2.8, G, mid=2.8)
    F.tube([(22, 4), (24.6, 1.6), (27, 2.2)], .9, .4, GOLD); F.tube([(18.4, 3.4), (19.4, 1), (22, .4)], .9, .4, GOLD); F.ball(19.6, 7, 5, 4.2, G, bias=.12); F.ball(14.4, 8.8, 3.4, 2.6, G, edge=.6, bias=.12)
    F.rows(16, 5, ['kkk', 'kyk', '.k.'], {'k': IK, 'y': hx('ffd23c')}); F.dot(12, 8, IK); F.line([(12, 10.6), (15, 11.4), (18, 10.4)], G[0], 8); F.line([(12.6, 9.6), (9.6, 11), (8, 9.4)], GOLD[2], 10)


BLUE, AMBER = ramp('1c3a78 2f5cb0 4f86dc 86b8f8'), ramp('8a3a14 c8602a ec8c3c ffc07a')
def g1(): return shine(stack((GEM, 8, 8), (GEM, 3, 15), (GEM, 14, 15)), (5, 9), (23, 11))
def g2(): b, f = sack(BLUE, GOLD); return shine(stack(b, (GEM, 12, 4), (GEM, 4, 6), (GEM, 9, 8), f), (23, 5))
def g3(): b, f = chest(); return shine(stack(b, (GEM, 4, 4), (GEM, 13, 4), (GEM, 9, 7), f), (3, 3))
def g4(): b, f = chest(-1); return shine(stack(b, (GEM, 3, 1), (GEM, 14, 1), (GEM, 8, -1), (VIOLET, 12, 5), (GEM, 5, 5), f, (RUBY, 0, 17), (GEM, 17, 17), (JADE, 9, 18)), (25, 3), (2, 13))
def g5(): return shine(stack(fig(dragon), (GEM, 0, 16), (RUBY, 8, 14), (JADE, 16, 15), (VIOLET, 4, 18), (GEM, 12, 18), (SUN, 18, 18)), (4, 6))
def c1(): b, f = sack(AMBER, GOLD); return shine(stack(b, (COIN, 13, 5), (COIN, 5, 6), (COIN, 9, 8), f), (23, 4))
def c2(): b, f = chest(); return shine(stack(b, (COIN, 4, 5), (COIN, 14, 5), (COIN, 9, 3), (COIN, 9, 8), f), (3, 3))
def c3(): b, f = chest(-1); return shine(stack(b, (COIN, 3, 2), (COIN, 15, 2), (COIN, 9, -1), (COIN, 6, 5), (COIN, 13, 5), f, (COIN, 0, 18), (COIN, 18, 18), (COIN, 5, 19), (COIN, 13, 19), (RUBY, 9, 17)), (25, 3), (2, 14))
def gift():   # a box wrapped in cloth, tied in a knot with two ears
    R = ramp('6a1226 a4203a dc3e4c ff7a70')
    def f(F):
        F.plate([(3, 12), (25, 12), (25, 26), (3, 26)], R, 2, grad=1); F.plate([(3, 12), (14, 20), (25, 12), (25, 14.4), (14, 22.6), (3, 14.4)], R, 3, edge=.6, lit=False)
        for x, y in ((6, 20), (10, 23), (18, 23), (22, 20)): F.ball(x, y, 1.4, 1.4, GOLD[2:4], edge=None)
        F.plate([(13, 11), (3.6, 9.6), (5, 2.4), (12.6, 7)], R, 2); F.plate([(15, 11), (24.4, 9.6), (23, 2.4), (15.4, 7)], R, 2); F.ball(14, 10.6, 3.2, 2.8, R, bias=.1); F.line([(6, 5.6), (11, 8.6)], R[1], 8); F.line([(22, 5.6), (17, 8.6)], R[1], 8)
    return shine(stack(fig(f)), (3, 19))


GOODS = {'gd_g1': g1, 'gd_g2': g2, 'gd_g3': g3, 'gd_g4': g4, 'gd_g5': g5, 'gd_c1': c1, 'gd_c2': c2, 'gd_c3': c3, 'gd_gift': gift}
if __name__ == '__main__':
    I = {n: f() for n, f in GOODS.items()}
    if '--preview' in sys.argv:
        W = Image.new('RGB', (len(I) * 30 * 6 // 1, 28 * 6 + 12), (31, 59, 105))
        for k, im in enumerate(I.values()): a = im.resize((168, 168), 0); W.paste(a, (k * 180 + 6, 6), a)
        W.save(sys.argv[sys.argv.index('--preview') + 1])
    else:
        for n, im in I.items(): im.resize((112, 112), 0).save(os.path.join(UI, n + '.png'), optimize=True)
    print(len(I), 'goods')

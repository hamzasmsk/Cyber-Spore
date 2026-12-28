# The Sky Dragon in the round, after the one on the game's cover: scales, golden belly, antlers, a mane of flames, a jewel on its brow
from sculpt import *
D = '11485a 1c7576 2b8f82 35a48c 52bb95 74d2a0 a6e8b4'; BE = '8c4a1c c87c2c e8a043 f2b854 ffe496'; M = '6a1430 a82440 d23440 e2443e ff7e50 ffb070'; IV = 'c9c4d6 f1ecf6 ffffff'
def scales(K, u, v, a=8., b=6.5):   # rows of round scales, each row shifted by half a scale
    row = np.floor(v / b); fu, fv = (u / a + (row % 2) * .5) % 1 - .5, v / b - row; d = np.hypot(fu * 1.15, fv * .95); return np.where(np.abs(d - .58) < .13, -1.7, np.where(d < .3, .6, 0))
def head():
    K = Clay((-54, -62, -24), (54, 62, 66)); d, be, m, iv = K.stuff(D), K.stuff(BE), K.stuff(M), K.stuff(IV); ink = K.stuff('0d1420 0d1420'); eye = K.stuff('ff7a18 ffa820 ffd84a', 1.5); ro = K.stuff('4a0a20 7a1630 a82844'); jew = K.stuff('ffb43c ffd76a fff4c0', 2.2); nos = K.stuff('082026 0c2c32'); red = K.stuff('a82440 d23440 e2443e'); X, Y, Z = K.X, K.Y, K.Z
    r = np.random.default_rng(8)
    for k in range(30):   # the mane: two rings of flames streaming back
        a = -.35 + (k % 15) / 14 * (PI2 / 2 + .7); far = k >= 15; L = (38 if far else 30) + r.random() * 12; cx, cz = -math.cos(a), math.sin(a); y0 = 18 + far * 6
        K.tube([(cx * 14, y0 - 6, 2 + cz * 12), (cx * (24 + far * 3), y0 + L * .4, 4 + cz * (22 + far * 4)), (cx * (27 + far * 8 + r.random() * 6), y0 + L, 6 + cz * (26 + far * 8) + r.random() * 5)], 8.5 - far, .9, m, lv=-.6 + (k % 3) * .7, tip=1.6, sub=5)
    skull = K.ball((0, 8, 3), (24, 27, 20), 2.2); snout = K.ball((0, -24, -3.5), (16, 27, 11), 2.7); K.put(skull | snout, d, np.where(Y > -6, scales(K, X * 1.0, np.where(Z > 4, Y, Y + Z), 9, 7), 0) * (Z > -4))
    K.put(K.ball((0, -42, -1), (12.5, 9.5, 7.6), 2.3), d, .3)
    K.tube([(0, 2, 22), (0, -16, 10), (0, -41, 5)], 4.4, 4.6, d, 1.2)
    for s in (-1, 1):
        K.put(K.ball((s * 20, -4, -4), (9.5, 11, 9)), d, -.5); K.put(K.ball((s * 7.6, -46.5, 3.4), (4.8, 6, 4.4)), d, 1.0); K.put(K.ball((s * 8.6, -51.5, 3.4), (1.6, 3, 1.4)), nos)
        K.put(K.ball((s * 15, -17, 12.5), (11.5, 7.5, 9), 2.4), ink); K.put(K.ball((s * 15.4, -20.5, 12.2), (9.2, 6, 6.8), 2.5), eye, np.where(Z > 13, -.9, .4)); K.put(K.ball((s * 13.6, -26, 12), (2.0, 3.4, 6.2), 3), ink); K.put(K.ball((s * 17.4, -26.4, 15), (1.5, 2.4, 1.5), 4), iv, 1)
        K.tube([(s * 2.6, -27, 11.5), (s * 12, -25, 20), (s * 25, -14, 27), (s * 35, 2, 24)], 5.6, 1.4, be, .4)
        K.tube([(s * 11, 12, 18), (s * 18, 22, 36), (s * 32, 34, 50), (s * 34, 42, 62)], 5.4, 1.2, be, .2, band=9); K.tube([(s * 18, 22, 35), (s * 30, 17, 43), (s * 41, 18, 45)], 3.6, 1., be, .4)
        K.tube([(s * 22, 8, 6), (s * 36, 16, 13), (s * 50, 26, 21)], 7.5, .8, d, .4); K.tube([(s * 25, 3, 6), (s * 36, 11, 12), (s * 44, 18, 16)], 4., .7, m, 0)
    K.cut((Z < -8) & (Y < 6)); roof = (Z <= -6) & (Y < 4); K.paint(roof & K.ball((0, -22, -8), (13, 28, 6)), ro)
    for s in (-1, 1):   # fangs
        for y, L, q in ((-41, 13, 3.4), (-32, 7, 2.4), (-24, 6, 2.2), (-16, 6, 2.2)): K.put(K.rod((s * (12.5 if y < -36 else 14), y, -6), (s * (12.5 if y < -36 else 14), y - 1, -6 - L), q, .7), iv, .3)
        K.put(K.rod((s * 5, -48, -5), (s * 5, -49, -11), 2.2, .7), iv, .3)
    K.put(K.ball((0, -9, 27), (6.6, 5.6, 7)), jew, .3); return K
def jaw():   # turns about (0, 12, -8)
    K = Clay((-24, -52, -46), (24, 22, 8)); d, be, iv = K.stuff(D), K.stuff(BE), K.stuff(IV); ro = K.stuff('4a0a20 7a1630 a82844'); to = K.stuff('a82844 e0566a ff8a8a'); X, Y, Z = K.X, K.Y, K.Z
    K.put(K.ball((0, -16, -13), (15.5, 29, 8.5), 2.5) | K.ball((0, 8, -11), (18, 12, 10)), d, -.4); K.cut(Z > -9); K.paint((Z >= -11) & K.ball((0, -17, -10), (12.4, 25.5, 6), 2.6), ro); K.paint((Z < -16) & (np.abs(X) < 9), be, -.4)
    K.put(K.ball((0, -18, -10), (6.4, 21, 3.2)), to, .2)
    for s in (-1, 1):
        for y, L, q in ((-39, 9, 2.8), (-30, 6, 2.2), (-21, 5, 2.1)): K.put(K.rod((s * (10.5 if y < -36 else 13), y, -11), (s * (10.5 if y < -36 else 13), y - 1, -10 + L), q, .7), iv, .3)
        K.tube([(s * 7, -38, -18), (s * 10, -44, -27), (s * 8, -43, -36)], 4., .8, be, .2)
    K.tube([(0, -41, -18), (0, -47, -30), (0, -44, -44)], 4.8, .8, be, .4); return K
R = 15
def ring(L=15, spike=True, thin=1.):   # one piece of the body, looking along -y; pieces overlap by a few cubes
    K = Clay((-22, -10, -20), (22, 10, 34)); d, be, m = K.stuff(D), K.stuff(BE), K.stuff(M); X, Y, Z = K.X, K.Y, K.Z; h = L / 2; r = np.hypot(X, Z); a = np.arctan2(X, -Z); bel = np.abs(a) < .78
    K.put((r <= R) & (np.abs(Y) <= h), d, scales(K, a * R, Y + h, 7.8, 7.5)); K.put((r <= R + 1.6 - np.abs(((Y + h) / L * 2) % 1 - .5) * 1.6) & (np.abs(Y) <= h) & bel, be, np.where(((Y + h) / L * 2) % 1 < .2, -1.6, .2)); K.paint(bel & (np.abs(np.abs(a) - .78) < .09), be, -1.8)
    if spike:
        for k in range(16): z = R - 3 + k; w = (1 - k / 16) ** .8; K.put((np.abs(Z - z) <= .5) & (np.abs(X) <= 2.6 * w + .3) & (np.abs(Y - k * .45) <= 6.2 * w), m, -.6 + k * .16)
    return K
def paw():   # a forearm with four claws, hangs from its shoulder at (0,0,0)
    K = Clay((-22, -34, -46), (22, 16, 12)); d, be, m = K.stuff(D), K.stuff(BE), K.stuff(M)
    K.tube([(0, 4, 2), (3, 8, -14), (0, -4, -28)], 9, 6.5, d, 0, sub=8); K.put(K.ball((0, -8, -31), (9.5, 9, 6.5)), d, .4)
    for x, y in ((-8, -14), (-3, -18), (3, -18), (8, -14)): K.tube([(x * .8, y + 4, -31), (x * 1.3, y - 5, -31), (x * 1.45, y - 9, -40)], 3.6, .8, be, .4, sub=6)
    K.tube([(0, 0, -30), (0, 8, -33), (0, 10, -40)], 3.2, .8, be, .4, sub=6); K.tube([(0, 8, -12), (0, 16, -8), (0, 15, 2)], 4, .8, m, .2, sub=6); return K
def tail():
    K = Clay((-22, -12, -26), (22, 44, 26)); d, m = K.stuff(D), K.stuff(M); K.put(K.rod((0, -10, 0), (0, 10, 0), 10, 6), d)
    for x, z, L in ((0, 0, 42), (-9, 8, 32), (9, 8, 32), (-7, -9, 28), (7, -9, 28), (0, 15, 30), (-14, 0, 24), (14, 0, 24)): K.tube([(0, 2, 0), (x * .8, L * .5, z * .8), (x * 1.2, L, z * 1.1)], 7, .8, m, -.4, tip=1.6, sub=6)
    return K
def whisker(): K = Clay((-4, -6, -4), (4, 6, 4)); be = K.stuff(BE); K.put(K.rod((0, -4.5, 0), (0, 4.5, 0), 2.2, 2.2), be, .5); return K
PI2 = math.pi * 2
if __name__ == '__main__':
    save('d_head', head().model(soft=.9, rough=.3)); save('d_jaw', jaw().model(soft=.8, rough=.3)); save('d_ring', ring().model(soft=.7, rough=.2)); save('d_ringb', ring(spike=False).model(soft=.7, rough=.2)); save('d_paw', paw().model()); save('d_tail', tail().model(rough=.3)); save('d_whisk', whisker().model(soft=.6))

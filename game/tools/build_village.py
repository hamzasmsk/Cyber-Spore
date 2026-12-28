# The village (Köy) and the painted scenes of the menus: buildings that are the buttons of the village, its square with the
# paths between them, the cave of the gem mine, the lucky cat that keeps the savings, the tall tower.
#   py tools/build_village.py [preview.png]      after build_world.py (it adds itself to assets/world.js)
import json, math, os, sys
import numpy as np
from PIL import Image
import build_world as B
from build_world import Canvas, Ground, Noise, ramp, hx, rock, grass, fern, crown, lantern, torii, halo, shard, trunk, calm, paint, feet, blob, jizo
OUT = B.OUT; G = B.G
WOOD = ramp('3a2420 5c3a2c 7d5238 a06e48 c4935f'); PLAS = ramp('a28f70 c9b78f e6d7b2 f8efd6'); RR = ramp('541c28 862c36 b33d42 d9605a f29a80'); RB = ramp('16233f 22375e 33528a 4f78b0 8fb2d6'); RG = ramp('163a3b 225a53 35806c 5aa888 9ad4ac')
RK = ramp('6b4218 96631f c98f2c f0bd4a ffe9a0'); RD = ramp('1c222c 2c3542 414d5c 617083 95a4b3'); ST = ramp('4b5a57 65766d 84948a a3b09f c4cdb8'); GR = ramp('1f4a42 2a5c48 37704c 478551 5b9a55 74ad5a'); EA = ramp('6b5138 86663f a17c4b b8925a cda96d dcbd82')
GL = [hx('b85c22'), hx('ffb84d'), hx('ffe9ac')]; SH = hx('10302f'); INK = hx('0b1322')


def roof(cv, cx, y, top, wide, h, R, curl=3, ridge=True):   # a tiled roof seen from the front: ribs of tiles, a light eave that curls up at both ends
    for j in range(h):
        t = j / max(1, h - 1); hw = top / 2 + (wide - top) / 2 * (t ** 1.35)
        for i in range(int(-hw), int(hw) + 1):
            u = i / max(1, hw); k = 2.3 - u * .8 + (.7 if (i + 200) % 4 == 1 else -.75 if (i + 200) % 4 == 3 else 0) - t * .35 + (.8 if j == 0 else 0); cv.px(cx + i, y + j, R[int(np.clip(round(k), 0, 4))])
    hw = int(wide / 2)
    for i in range(-hw - 1, hw + 2): up = curl * max(0, (abs(i) / hw - .72) / .28) ** 1.6; cv.px(cx + i, y + h - up, R[4 if i < hw * .4 else 3]); cv.px(cx + i, y + h + 1 - up, R[1]); cv.px(cx + i, y + h + 2 - up, R[0])
    if ridge:
        for i in range(int(-top / 2) - 1, int(top / 2) + 2): cv.px(cx + i, y - 1, R[3]); cv.px(cx + i, y - 2, R[4] if abs(i) < top / 2 - 1 else R[2])
        for s in (-1, 1): cv.px(cx + s * (top / 2 + 1), y - 3, R[4]); cv.px(cx + s * (top / 2 + 2), y - 3, R[3])


def wall(cv, x0, y0, w, h, door=0, lit=True, base=True):   # plaster between timbers, a paper door with a lamp behind it
    for j in range(h):
        for i in range(w):
            k = 3 if i < w * .3 else 2 if i < w * .8 else 1
            if j < 3: k -= 1
            cv.px(x0 + i, y0 + j, PLAS[max(0, k)])
    for i in list(range(0, w, max(8, w // 3))) + [w - 2]:
        for j in range(h): cv.px(x0 + i, y0 + j, WOOD[3]); cv.px(x0 + i + 1, y0 + j, WOOD[1])
    for i in range(w): cv.px(x0 + i, y0, WOOD[1]); cv.px(x0 + i, y0 + h - 1, WOOD[1]); cv.px(x0 + i, y0 + h // 3, WOOD[2]) if h > 14 else None
    if door:
        dx, dw, dh = x0 + w // 2 - door // 2, door, min(h - 1, 13)
        for j in range(dh):
            for i in range(dw): edge = i in (0, dw - 1) or j == 0 or i == dw // 2; cv.px(dx + i, y0 + h - 1 - dh + j, WOOD[1] if edge else (GL[2] if (i + j) % 5 else GL[1]) if lit else hx('2a2430')); 
            if j % 4 == 3: [cv.px(dx + i, y0 + h - 1 - dh + j, WOOD[2]) for i in range(1, dw - 1)]
    if base:
        for j in range(2):
            for i in range(-1 - j, w + 1 + j): cv.px(x0 + i, y0 + h + j, ST[3 if j == 0 else 1])


def sign(cv, x, y, art, pal, bg=WOOD):   # a hanging board with a mark on it
    h, w = len(art), len(art[0])
    for j in range(-2, h + 2):
        for i in range(-2, w + 2): cv.px(x + i, y + j, bg[1] if i in (-2, w + 1) or j in (-2, h + 1) else bg[3 if j < h * .4 else 2])
    cv.rows(x, y, art, pal)


def pagoda(cv, cx, base, tiers, w, R=RR, th=11, lit=99):   # a tower of roofs; the first `lit` floors have light in the windows
    y = base; ww = w
    for i in range(3): [cv.px(cx + x, y - i, ST[3 if i == 2 else 2 if x < ww * .2 else 1]) for x in range(-int(ww * .42) + i, int(ww * .42) - i + 1)]
    y -= 3
    for k in range(tiers):
        bw = int(ww * .56); hh = th - (k > 0) * 2
        for j in range(hh):
            for i in range(-bw // 2, bw // 2 + 1):
                e = abs(i) >= bw // 2 - 1; win = (i + 60) % 6 in (1, 2, 3) and 2 < j < hh - 2; c = WOOD[3 if i < 0 else 1] if e else (GL[2 if (i + 60) % 6 == 2 else 1] if k < lit else hx('27304a')) if win else PLAS[2 if i < bw * .1 else 1]; cv.px(cx + i, y - j, c)
        for i in range(-bw // 2 - 2, bw // 2 + 3): cv.px(cx + i, y - 1, WOOD[2]) if k else None
        y -= hh; rh = max(5, round(8 - k * .5)); roof(cv, cx, y - rh + 1, int(ww * .5), ww, rh, R, 3, False); y -= rh + 1; ww = int(ww * .86)
    for i in range(12): cv.px(cx, y - i, RK[3]); cv.px(cx + 1, y - i, RK[1])
    for r_, yy in ((3, 3), (3, 6), (2, 9)): [cv.px(cx + i, y - yy, RK[4 if i < 0 else 2]) for i in range(-r_ + 1, r_ + 1)]
    cv.px(cx, y - 13, RK[4]); cv.px(cx + 1, y - 13, RK[3]); return y


def cat(cv, cx, base, k=1.0, wave=0):   # maneki-neko: a white cat with one paw up, a red collar, a gold coin at its chest
    W_ = ramp('8e8fa3 bfc3cf e4e6ea fffdf6'); PK = hx('f2a2a0'); r = np.random.default_rng(2)
    def el(x, y, rx, ry, C=W_, bias=0):
        for j in range(int(-ry), int(ry) + 1):
            for i in range(int(-rx), int(rx) + 1):
                d = (i / rx) ** 2 + (j / ry) ** 2
                if d <= 1.02: lit = -i / rx * .5 - j / ry * .8; q = 2.35 + lit * 1.2 + bias - (1.2 if d > .82 and lit < -.1 else 0); cv.px(cx + x + i, base + y + j, C[int(np.clip(round(q), 0, len(C) - 1))])
    el(0, -11 * k, 12 * k, 12 * k); el(-7 * k, -3 * k, 5 * k, 3.4 * k); el(7 * k, -3 * k, 5 * k, 3.4 * k)
    el(0, -28 * k, 12.5 * k, 10.5 * k)
    for s in (-1, 1):   # ears
        for j in range(int(8 * k)):
            for i in range(int(j * .62) + 1): X = s * (11 * k - i - (0)); cv.px(cx + X, base - 41 * k + j, W_[3 if s < 0 else 2]); (cv.px(cx + X, base - 41 * k + j, PK) if 0 < i < j * .62 - .6 and j > 2 else None)
    ay = -34 * k - wave; [cv.px(cx + 13 * k + i, base + ay + j, W_[0 if i > 2.6 * k else 1 if i > 1.2 * k else 3 if i < -1 * k else 2]) for j in range(int(18 * k)) for i in range(int(-3.4 * k), int(3.4 * k) + 1)]; el(13 * k, ay - 1, 4.4 * k, 4.2 * k, bias=.4)   # the raised paw
    [cv.px(cx + 11 * k + i * 2 * k, base + ay - 4 * k, W_[0]) for i in (0, 1, 2)]
    for s in (-1, 1): e = 5 * k; [cv.px(cx + s * e + i, base - 29 * k + abs(i) * .6 - .5, INK) for i in range(int(-2.4 * k), int(2.4 * k) + 1)]; cv.rect(cx + s * 8.6 * k - 1, base - 25.5 * k, 2.4 * k, 1.4 * k, PK)
    cv.rect(cx - 1 * k, base - 26.5 * k, 2 * k, 1.2 * k, PK); [cv.px(cx + s * i, base - 24.6 * k + (0 if i == 1 else -.6 if i == 2 else 0), hx('6b5560')) for s in (-1, 1) for i in (0, 1, 2)]
    for i in range(int(-9 * k), int(9 * k) + 1): y = base - 19 * k + (1 - (i / (9 * k)) ** 2) * 2.2 * k; cv.px(cx + i, y, RR[3 if i < 0 else 2]); cv.px(cx + i, y + 1, RR[1])
    for j in range(int(-6.5 * k), int(6.5 * k) + 1):   # koban
        for i in range(int(-4.2 * k), int(4.2 * k) + 1):
            d = (i / (4.2 * k)) ** 2 + (j / (6.5 * k)) ** 2
            if d <= 1: cv.px(cx + i, base - 9.5 * k + j, RK[1] if d > .72 else RK[4 if i < 0 and j < 0 else 3])
    [cv.px(cx, base - 9.5 * k + j, RK[1]) for j in range(int(-3 * k), int(3 * k) + 1)]; [cv.px(cx + i, base - 11 * k, RK[1]) for i in range(int(-1.6 * k), int(1.6 * k) + 1)]


def buildings():
    S = {}; q = np.random.default_rng(1)
    # Görevler: a notice board
    cv = Canvas(58, 52); b = 44
    for x in (12, 43): [cv.px(x + i, b - j, WOOD[(3, 2, 1)[i]]) for j in range(34) for i in range(3)]
    for j in range(20):
        for i in range(27): cv.px(15 + i, b - 27 + j, WOOD[2 if (j % 5) else 1])
    for x, y, w, h, c in ((17, 19, 7, 9, 0), (26, 20, 6, 7, 0), (34, 19, 7, 10, 0), (25, 28, 8, 7, 0), (17, 29, 6, 6, 0)):
        for j in range(h):
            for i in range(w): cv.px(x + i, y + j, hx('fff6de') if i < w - 1 and j < h - 1 else hx('c9b78f'))
        for j in range(2, h - 2, 2): [cv.px(x + i, y + j, hx('8a7a66')) for i in range(1, w - 2)]
        cv.px(x + w // 2, y, RR[3])
    cv.rect(37, 25, 3, 3, RR[2]); roof(cv, 29, 6, 26, 50, 8, RD, 3)
    [grass(cv, q, x, b + 3, GR[1:], 4, 6) for x in (9, 48)]; cv.shadow(30, b, 22, 4, SH, 105); S['quests'] = feet(cv, 29, b)
    # Maden: a timbered mouth in the rock, rails, a cart of gems
    cv = Canvas(66, 58); b = 48; rock(cv, np.random.default_rng(4), 32, b, 58, 44, ST, GR[2:]); rock(cv, np.random.default_rng(8), 11, b + 2, 22, 18, ST, GR[2:]); rock(cv, np.random.default_rng(9), 54, b + 2, 20, 15, ST, GR[2:])
    for j in range(22):
        hw = 10 if j > 6 else round(10 * math.sqrt(1 - ((7 - j) / 8) ** 2)); [cv.px(32 + i, b - 21 + j, hx('0c0f18') if j < 18 else hx('1c1a22')) for i in range(-hw, hw + 1)]
    for j in range(19): [cv.px(x + i, b - 18 + j, WOOD[(4, 3, 1)[i]]) for x in (20, 41) for i in range(3)]
    for i in range(28): [cv.px(18 + i, b - 20 + j, WOOD[(4, 3, 1)[j]]) for j in range(3)]
    for j in range(9): [cv.px(x + (j if x > 32 else -j) * .35, b - 1 + j, hx('8b97a6')) for x in (27, 37)]
    for j in (1, 4, 7): [cv.px(32 + i, b + j, WOOD[1]) for i in range(-8, 9)]
    for j in range(8): [cv.px(32 + i, b - 6 + j, RD[3 if j == 0 else 2 if i < 2 else 1]) for i in range(-7 + j // 4, 8 - j // 4)]
    for x, y in ((28, -8), (32, -10), (36, -8), (30, -7), (34, -7)): cv.rows(x - 2, b + y - 1, ['.ll.', 'lmmd', 'mmdd', '.dd.'], {'l': hx('d5f7f7'), 'm': hx('6dc0d5'), 'd': hx('2c86b4')})
    [cv.px(x, b + 3, INK) for x in (28, 29, 35, 36)]; halo(cv, 32, b - 10, 13, hx('6fc0d4'), 60); cv.shadow(32, b + 1, 30, 6, SH, 105); S['mine'] = feet(cv, 32, b)
    # Arena: a roped ring of sand between two war banners
    cv = Canvas(68, 60); b = 46
    for j in range(-13, 14):
        for i in range(-29, 30):
            d = (i / 29) ** 2 + (j / 13) ** 2
            if d <= 1: cv.px(34 + i, b - 8 + j, WOOD[1] if d > .88 and j > 0 else WOOD[3] if d > .88 else EA[5 if d < .3 else 4 if (i * 7 + j * 13) % 11 else 3])
    for i in range(24):
        a = 2 * math.pi * i / 24; X, Y = 34 + 28 * math.cos(a), b - 8 + 12 * math.sin(a); [cv.px(X, Y - j, WOOD[4 if j == 5 else 2]) for j in range(6)]
    for i in range(72): a = 2 * math.pi * i / 72; cv.px(34 + 28 * math.cos(a), b - 12 + 12 * math.sin(a), RR[3 if math.sin(a) > 0 else 2])
    cv.rows(29, b - 15, ['..hhhh...', '.hhhbbbm.', 'hhbbbbbmm', 'hkkbbkkmm', 'hkkbbkkmd', 'hbbkbbbmd', '.bbbbbmd.', '..bkbkb..'], {'h': hx('fff9ea'), 'b': hx('e4dac4'), 'm': hx('b9ad98'), 'd': hx('7d7266'), 'k': INK})
    for x, C in ((5, RR), (60, RR)): [cv.px(x + i, b - 4 - j, WOOD[(3, 1)[i]]) for j in range(40) for i in range(2)]; [cv.px(x + (2 + i if x < 30 else -1 - i), b - 42 + j, C[3 if (j + i) % 7 < 3 else 2]) for j in range(24) for i in range(7) if j < 21 or i % 3]
    cv.shadow(34, b - 4, 32, 12, SH, 90); S['arena'] = feet(cv, 34, b)
    # Kule: the pagoda
    cv = Canvas(64, 104); b = 96; pagoda(cv, 32, b, 4, 52); [rock(cv, np.random.default_rng(20 + i), x, b + 3, 14, 8, ST, GR[2:]) for i, x in enumerate((8, 56))]; cv.shadow(33, b + 1, 28, 5, SH, 110); S['tower'] = feet(cv, 32, b)
    # Kumbara: the lucky cat under its small shrine roof
    cv = Canvas(58, 62); b = 53
    for x in (8, 47): [cv.px(x + i, b - j, RR[(3, 2, 1)[i]]) for j in range(38) for i in range(3)]
    roof(cv, 29, 6, 22, 54, 9, RG, 4); [cv.px(x, 21 + abs(math.sin(x * .3)) * 2, hx('f3e4c4')) for x in range(11, 48)]; [cv.rows(x, 23, ['w', 'ww', '.w', 'ww'], {'w': hx('fffdf2')}) for x in (17, 38)]
    cat(cv, 29, b, .72); [cv.px(29 + i, b + j, ST[3 if j == 0 else 1]) for j in range(3) for i in range(-16, 17)]; cv.shadow(30, b + 2, 24, 4, SH, 105); S['piggy'] = feet(cv, 29, b)
    # Başarımlar: a hall under a golden roof, a cup over the door
    cv = Canvas(64, 60); b = 52; wall(cv, 10, b - 23, 44, 22, 14); roof(cv, 32, 13, 34, 60, 15, RK, 4); cv.rows(27, 17, ['.ggggggg.', 'ggwgggggg', 'g.wggggdg', '.ggggggd.', '..ggggd..', '...ggd...', '....d....', '..ggggd..'], {'g': RK[4], 'w': hx('fffbe6'), 'd': RK[2]})
    for x in (6, 57): [cv.px(x + i, b - j, WOOD[(3, 1)[i]]) for j in range(6) for i in range(2)]
    [cv.px(x, b - 14 + j, RR[3 if j < 3 else 2]) for x in (18, 19, 20, 44, 45, 46) for j in range(5)]; cv.shadow(33, b + 1, 28, 5, SH, 105); S['ach'] = feet(cv, 32, b)
    # Koleksiyon: a library with a blue roof, scrolls in the window
    cv = Canvas(62, 56); b = 48; wall(cv, 9, b - 21, 43, 20, 11); roof(cv, 31, 12, 28, 56, 13, RB, 4)
    for x in (13, 40): cv.rect(x, b - 16, 9, 9, WOOD[1]); [cv.rect(x + 1 + i * 3, b - 15 + (i % 2), 2, 7 - (i % 2), c) for i, c in enumerate((RR[3], RK[3], RG[3]))]
    sign(cv, 27, 16, ['wwww.wwww', 'wllwwllw.', 'wllwwllw.', 'wwww.wwww'], {'w': hx('fff6de'), 'l': hx('b9a98a')}, RB); cv.shadow(32, b + 1, 27, 5, SH, 105); S['dex'] = feet(cv, 31, b)
    # Sıralama: three steps of stone, a flag on the highest
    cv = Canvas(58, 60); b = 50
    for x, w, h, n in ((5, 17, 13, '2'), (37, 16, 9, '3'), (20, 19, 21, '1')):
        for j in range(h + 4):
            for i in range(w): cv.px(x + i, b - h - 3 + j, ST[4 if j < 4 and i < w - 1 else 3 if i < w * .35 else 2 if i < w * .8 else 1])
        [cv.px(x + i, b - h + 1, ST[1]) for i in range(w)]
    D3 = {'1': ['.g', 'gg', '.g', '.g', '.g'], '2': ['ggg', '..g', 'ggg', 'g..', 'ggg'], '3': ['ggg', '..g', '.gg', '..g', 'ggg']}
    cv.rows(28, b - 15, D3['1'], {'g': RK[3]}); cv.rows(12, b - 9, D3['2'], {'g': hx('e8eef2')}); cv.rows(43, b - 6, D3['3'], {'g': hx('d98f55')})
    [cv.px(29 + i, b - 24 - j, WOOD[(4, 2)[i]]) for j in range(22) for i in range(2)]; [cv.px(31 + i, b - 45 + j + round(math.sin(i * .7)), RK[3 if (i + j) % 6 < 4 else 2]) for j in range(10) for i in range(14) if i < 14 - abs(j - 4.5) * .3]; cv.shadow(31, b, 26, 5, SH, 105); S['rank'] = feet(cv, 29, b)
    # Yolculuk: a signpost where the road leaves the village
    cv = Canvas(52, 54); b = 46; [cv.px(24 + i, b - j, WOOD[(4, 3, 1)[i]]) for j in range(38) for i in range(3)]
    for y, s, w, c in ((9, 1, 22, EA), (18, -1, 20, EA), (27, 1, 17, EA)):
        for j in range(7):
            tip = 3 - abs(j - 3)
            for i in range(w + tip): X = 25 + s * (i - 3); cv.px(X, y + j, WOOD[4 if j == 0 else 1 if j == 6 else 3])
        [cv.px(25 + s * (2 + i), y + 3, WOOD[1]) for i in range(w - 6) if i % 4 != 3]
    rock(cv, np.random.default_rng(31), 25, b + 3, 22, 10, ST, GR[2:]); [grass(cv, q, x, b + 3, GR[1:], 4, 6) for x in (12, 38)]; cv.shadow(26, b + 1, 16, 4, SH, 105); S['map'] = feet(cv, 25, b)
    # the big cat for its own page, two positions of the paw; the tall tower for the tower's page
    for i in (0, 1): cv = Canvas(70, 74); cat(cv, 33, 66, 1.45, i * 5); cv.shadow(34, 66, 24, 5, INK, 120); S[f'cat{i}'] = feet(cv, 33, 66)
    cv = Canvas(100, 150); pagoda(cv, 50, 142, 7, 74, RR, 12); cv.shadow(50, 142, 40, 6, SH, 120); S['pagoda'] = feet(cv, 50, 142)
    # one storey of the endless tower (the tower's page stacks them), a pick, a lump of ore, a gold koban
    cv = Canvas(92, 26)
    for j in range(13):
        for i in range(-30, 31): e = abs(i) >= 28; win = (i + 60) % 8 in (2, 3, 4) and 3 < j < 10; cv.px(46 + i, 12 + j, WOOD[3 if i < 0 else 1] if e else (GL[2 if (i + 60) % 8 == 3 else 1]) if win else PLAS[2 if i < 6 else 1 if i < 20 else 0])
    for i in range(-33, 34): cv.px(46 + i, 24, WOOD[3]); cv.px(46 + i, 25, WOOD[1])
    roof(cv, 46, 2, 62, 86, 8, RR, 3, False); S['tier'] = feet(cv, 46, 26)
    cv = Canvas(18, 18); [cv.px(4 + i, 14 - i, WOOD[3]) or cv.px(5 + i, 14 - i, WOOD[1]) for i in range(9)]; [cv.px(6 + i * .9 + abs(i - 5) * -.2, 2 + (i - 3.5) ** 2 * .12 + i * .55, RD[4 if i < 6 else 3]) or cv.px(6 + i * .9, 3 + (i - 3.5) ** 2 * .12 + i * .55, RD[2]) for i in range(11)]; S['pick'] = feet(cv, 4, 14)
    cv = Canvas(34, 30); rock(cv, np.random.default_rng(44), 17, 26, 28, 19, ramp('2a3450 3d4c70 566b94 7990b8 a5bbd8'))
    C6 = ramp('2c6a94 4595b8 6dc0d5 a2e2ea d5f7f7 ffffff'); [shard(cv, x, y, w, h, C6, l) for x, y, w, h, l in ((12, 15, 5, 11, -2), (20, 14, 7, 14, 1), (26, 18, 5, 9, 3))]; cv.shadow(17, 26, 15, 3, INK, 110); S['ore'] = feet(cv, 17, 26)
    cv = Canvas(11, 8); [cv.px(5 + i, 4 + j, RK[1] if (i / 5) ** 2 + (j / 3.4) ** 2 > .7 else RK[4 if i + j < -1 else 3 if i < 2 else 2]) for j in range(-3, 4) for i in range(-5, 6) if (i / 5) ** 2 + (j / 3.4) ** 2 <= 1.05]; [cv.px(5 + i, 7, RK[0]) for i in range(-3, 4)]; S['koban'] = feet(cv, 5, 7)
    for k in range(3): qq = np.random.default_rng(600 + k); cv = Canvas(64, 66); trunk(cv, qq, 32, 58, 7, 26, WOOD[:5], 3, 3); crown(cv, qq, 32, 24, 24, 15, [ramp('7a3a5a a85a7c d288a0 eeb2be fbdcdc'), ramp('1f4a42 2f6a4c 4b8a52 78ad5a aacb6c'), ramp('7a3b24 a85a2c d0853a eeb455 fbdc8c')][k], 20, (5, 8)); cv.shadow(34, 58, 18, 4, SH, 105); S[f'tree{k}'] = feet(cv, 32, 58)
    return S


PLOT = [(k % 3, k // 3) for k in range(9)]; COLW, ROWH, TOP, VW, VH = 64, 65, 94, 256, 255   # the plots of the square: three by three, this far apart (art pixels); the grass goes on under the last names, down to the bar
def square():   # the village green: paths from the middle to every door, a pond, blossoms on the ground
    B.W, B.HGT, B.CX = VW, VH, VW // 2; g = Ground(91); n = g.n; r = g.r; y, x = np.mgrid[0:VH, 0:VW].astype(float); wob = (n.fbm(VW, VH, 14, 2) - .5) * 9; best = np.full((VH, VW), -99.0)
    def seg(x0, y0, x1, y1, w): t = np.clip(((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / max(1, (x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1); return w - np.hypot(x - x0 - t * (x1 - x0), (y - y0 - t * (y1 - y0)) * 1.15)
    door = lambda c, q: (VW / 2 + (c - 1) * COLW, TOP + q * ROWH)
    for q in range(3): a, b = door(0, q), door(2, q); best = np.maximum(best, seg(a[0], a[1] + 4, b[0], b[1] + 4, 6.5))
    best = np.maximum(best, seg(VW / 2, -20, VW / 2, VH + 20, 8)); best += wob
    tone = calm(np.floor(3.2 + (n.fbm(VW, VH, 40, 3) - .5) * 2.4 + (n.fbm(VW, VH, 12, 2) - .5) * 1.2 - np.clip((np.abs(x - VW / 2) - 92) / 36, 0, 1) * 2).astype(int), 2); g.rgb = paint(np.clip(tone, 0, 5), GR)
    lane = calm(np.floor(2.0 + np.clip(best / 8, 0, 1) * 1.8 + (n.fbm(VW, VH, 18, 3, .6) - .5) * 2.0).astype(int), 2); g.rgb[best > 0] = paint(np.clip(lane, 1, 5), EA)[best > 0]; lip = (best <= 0) & (best > -2); g.rgb[lip] = paint(np.clip(tone + 1, 0, 5), GR)[lip]
    def put(xx, yy, c):
        xx, yy = int(round(xx)), int(round(yy))
        if 0 <= xx < VW and 0 <= yy < VH: g.rgb[yy, xx] = c
    g.put = put
    for a, b in g.spots(26, lambda a, b: best[b, a] > 2, 12): g.slab(a, b, int(r.integers(3, 6)), int(r.integers(2, 4)), ST)
    for a, b in g.spots(260, lambda a, b: best[b, a] < -1): t = int(np.clip(tone[b, a], 0, 4)); g.tuft(a, b, GR[max(0, t - 1)], GR[min(5, t + 1)], int(r.integers(0, 3)))
    for a, b in g.spots(80, lambda a, b: True): put(a, b, hx('f7c6cf')); put(a + 1, b, hx('e9a2b4'))
    # the far end of the square: a gate, blossoming trees, lanterns at the path
    T = Canvas(VW, VH); S = buildings(); t = Canvas(72, 74); torii(t, 13, 62, 44, 46, ramp('6e2028 a5303a d5434d ee7a62')); t.shadow(18, 62, 9, 3, SH, 105); t.shadow(58, 62, 9, 3, SH, 105)
    for n_, xx, yy in (('tree1', 14, 34), ('tree2', 226, 30), ('tree0', 198, 44), ('tree1', 246, 56), ('tree0', 36, 50), ('tree1', 4, 68), ('tree1', 252, 92), ('tree0', 6, 126), ('tree2', 250, 150), ('tree1', 5, 188), ('tree0', 252, 214)): c = S[n_]; T.paste(c, xx - c.foot[0], yy - c.foot[1])
    T.paste(t, VW // 2 - 36, 48 - 62)
    for xx in (VW // 2 - 26, VW // 2 + 26): l = Canvas(30, 44); lantern(l, 15, 38, moss=GR[2:]); l.shadow(17, 38, 12, 4, SH, 105); T.paste(l, xx - 15, 66 - 38)
    k = T.a[..., 3:] / 255; g.rgb = g.rgb * (1 - k) + T.a[..., :3] * k
    return g


def cave():   # the mine from inside: layers of rock toward a lit hollow, gems in the walls
    w, h = 220, 64; n = Noise(5); y, x = np.mgrid[0:h, 0:w].astype(float); R = ramp('0d1020 151a30 1f2745 2c385f 3d4f7e 5570a2'); d = np.hypot((x - w / 2) / 96, (y - 30) / 40); v = 4.4 - d * 3.6 + (n.fbm(w, h, 22, 3) - .5) * 2.6; im = paint(np.clip(calm(np.floor(v).astype(int), 2), 0, 5), R)
    floor = y > 50 + (n.fbm(w, h, 16, 2) - .5) * 5; fl = paint(np.clip(calm(np.floor(3.4 - d * 1.6 + (n.fbm(w, h, 9, 2) - .5) * 1.6).astype(int), 1), 0, 4), ramp('171a2c 232842 343b5c 4a5378 667194')); im[floor] = fl[floor]
    cv = Canvas(w, h); cv.a[..., :3] = im; cv.a[..., 3] = 255; C = ramp('2c6a94 4595b8 6dc0d5 a2e2ea d5f7f7 ffffff'); q = np.random.default_rng(6)
    for i in range(16): X = q.uniform(0, w); hh = 26 * abs(X / w - .5) + 6; [cv.px(X + a, j, R[0 if a else 1]) for a in range(-2, 3) for j in range(int(max(0, hh - abs(a) * 6)))]
    for X, Y, s in ((16, 54, 1.2), (44, 50, .8), (176, 51, .9), (206, 55, 1.25), (66, 47, .5), (152, 47, .5)): [shard(cv, X + a * s, Y, max(3, int(ww * s)), max(5, int(hh * s)), C, l) for a, ww, hh, l in ((-7, 6, 15, -3), (6, 6, 18, 3), (0, 9, 27, 0))]
    for i in range(24): X, Y = q.uniform(4, w - 4), q.uniform(6, 40); cv.px(X, Y, C[3]); cv.px(X + 1, Y, C[1])
    for X in range(0, w): cv.px(X, 58, hx('8b97a6')); cv.px(X, 61, hx('8b97a6')); cv.px(X, 59, hx('3a4258')); [cv.px(X, j, WOOD[1]) for j in (57, 60, 62, 63)] if X % 9 < 3 else None
    return cv


def soul():   # the tree of souls: a pale tree at night, its three great limbs reach under the three branches of the page
    w, h = 220, 236; cv = Canvas(w, h); q = np.random.default_rng(12); R = ramp('241c4c 3a2f70 5a4a9c 8573c6 b9a8ea'); L = ramp('4b3a86 7a63c4 ab93ea dccbff ffffff'); n = Noise(3); y, x = np.mgrid[0:h, 0:w].astype(float)
    d = np.hypot((x - w / 2) / 120, (y - 118) / 130); sky = np.clip(np.floor((1 - d) * 5 + (n.fbm(w, h, 30, 3) - .5) * 1.6), 0, 3).astype(int); cv.a[..., :3] = paint(sky, ramp('15112e 1b1639 231c48 2c2356')); cv.a[..., 3] = 255
    for _ in range(60): cv.px(q.uniform(0, w), q.uniform(0, h * .8), L[int(q.integers(1, 4))])
    def limb(pts, th):   # a bent limb through the points, thinner toward its end, twigs with leaves of light
        P = [np.array(p, float) for p in pts]; seg = []
        for k in range(len(P) - 1):
            a, b = P[k], P[k + 1]; m = max(6, int(np.hypot(*(b - a)))); seg += [a + (b - a) * i / m + np.array([math.sin((k * m + i) * .13) * 1.6, 0]) for i in range(m)]
        N_ = len(seg)
        for i, p in enumerate(seg):
            t = i / N_; r_ = max(.8, th * (1 - t * .86))
            for z in np.arange(-r_, r_ + .5): cv.px(p[0] + z, p[1], R[4 if z < -r_ * .55 else 3 if z < 0 else 2 if z < r_ * .6 else 1])
            if t > .3 and i % 11 == 5: twig(p[0], p[1], (-1 if q.random() < .5 else 1), q.uniform(9, 17))
        leaf(seg[-1][0], seg[-1][1], 9)
    def twig(X, Y, s, Lg):
        a = -math.pi / 2 + s * q.uniform(.6, 1.25)
        for i in range(int(Lg)): cv.px(X + math.cos(a) * i, Y + math.sin(a) * i, R[3 if i < Lg * .6 else 2])
        leaf(X + math.cos(a) * Lg, Y + math.sin(a) * Lg, 6)
    def leaf(X, Y, rad):
        for _ in range(int(rad * 3.4)):
            a, e = q.random() * 6.283, rad * math.sqrt(q.random()); k = int(q.integers(0, 4)); cv.px(X + math.cos(a) * e, Y + math.sin(a) * e * .8, L[k]); (cv.px(X + math.cos(a) * e + 1, Y + math.sin(a) * e * .8, L[max(0, k - 1)]) if k > 1 else None)
    b = (110, 232); limb([b, (110, 176), (104, 120), (110, 70), (108, 22)], 9); limb([(110, 190), (84, 158), (52, 126), (40, 80), (36, 26)], 6.5); limb([(110, 182), (140, 150), (168, 122), (180, 78), (184, 24)], 6.5)
    for s in (-1, 1):
        for k, ln in enumerate((30, 20, 13)):
            for i in range(ln): t = i / ln; [cv.px(110 + s * (6 + i), 226 + k * 3 + math.sin(i * .3) + z, R[3 if z < 0 else 1]) for z in (-1, 0) if t < .9 or z]
    return cv


def ring(rx=68, ry=43):   # the Arena on the field: trodden sand in a circle of straw bales with the two white lines of a wrestling ring; stakes and a red rope along its far side
    cv = Canvas(2 * rx + 24, 2 * ry + 36); cx, cy = rx + 12, ry + 22; q = np.random.default_rng(12); BA = ramp('5a3c1c 8a6328 b98a3a dcb55e f3dc98'); SA = ramp('84684a a2835c bb9c6e cdb084 dcc299 ead6b2')
    n = 22; lift = lambda a: 1.6 if min(abs((a * 4) % 1), 1 - (a * 4) % 1) < .09 else 0   # four of the bales lie a little further out
    for j in range(-ry - 9, ry + 14):
        for i in range(-rx - 10, rx + 11):
            a = (math.atan2(j / ry, i / rx) / (2 * math.pi)) % 1; d = math.hypot(i / rx, j / ry) - lift(a) / rx
            if d <= .875:   # sand: lighter where the light falls, in the shade of the bales along the far edge
                t = 3.45 - .9 * math.hypot((i + 14) / rx, (j + 8) / ry) + (q.random() - .5) * .34 - (1.5 if d > .82 and j < 6 else 0)
                cv.px(cx + i, cy + j, SA[int(np.clip(round(t), 0, 5))])
            elif d <= 1:   # the bales: round on top, tied at their ends and in the middle, every other one a shade darker
                t = (d - .875) / .125; s = a * n; seg = s % 1; k = 4 if .22 < t < .5 else 3 if t < .74 else 2
                if j > 0 and t > .74: k -= 1
                if int(s) % 2: k -= 1 if t > .5 or t < .22 else 0
                if seg < .07 or seg > .95: k = 0
                elif .47 < seg < .53: k = max(1, k - 2)
                cv.px(cx + i, cy + j, BA[int(np.clip(k, 0, 4))])
    for i in range(-rx, rx + 1):   # their front stands on the ground
        y = ry * math.sqrt(max(0, 1 - (i / rx) ** 2))
        for z in range(3): cv.px(cx + i, cy + round(y) + z, BA[1 if z < 2 else 0]) if y > 5 else None
    for _ in range(26):   # footprints
        a, e = q.random() * 6.283, math.sqrt(q.random()) * .74; X, Y = cx + math.cos(a) * e * rx, cy + math.sin(a) * e * ry; [cv.px(X + i, Y + j, SA[1 if j == 0 else 4]) for i in (0, 1) for j in (0, 1)]; [cv.px(X + 4 + i, Y + 2 + j, SA[1 if j == 0 else 4]) for i in (0, 1) for j in (0, 1)]
    for s in (-1, 1): [cv.px(cx + s * 11 + i, cy - 5 + j, hx('f7f0dd') if (i, j) not in ((0, 0), (1, 9)) else SA[4]) for j in range(10) for i in range(2)]
    P_ = [math.pi * (1.06 + .88 * k / 8) for k in range(9)]; at = lambda a: (cx + (rx - 3) * math.cos(a), cy + (ry - 2) * math.sin(a))
    for k in range(385):   # the rope hangs a little between two stakes
        t = k / 384 * 8; a = P_[0] + (P_[-1] - P_[0]) * k / 384; X, Y = at(a); y = Y - 8 + 1.6 * math.sin(math.pi * (t % 1)); cv.px(X, y, RR[3]); cv.px(X, y + 1, RR[1])
    for a in P_: X, Y = at(a); [cv.px(X + i, Y - j, WOOD[4 if j == 11 else 3 if i == 0 else 1]) for j in range(12) for i in range(2)]
    return cv


def main():
    ring().image().save(os.path.join(OUT, 'ring.png'), optimize=True)
    soul().image().convert('RGB').quantize(40, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(os.path.join(OUT, 'soul.png'), optimize=True)
    S = buildings(); w, h, pos = B.pack(S); sheet = Image.new('RGBA', (w, h)); fr = {}
    for k, (x, y, im, b) in pos.items(): sheet.paste(im, (x, y)); fr[k] = [x, y, im.width, im.height, round(S[k].foot[0] - b[0]), round(S[k].foot[1] - b[1])]
    sheet.save(os.path.join(OUT, 'village.png'), optimize=True); sq = square(); sq.image().quantize(110, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(os.path.join(OUT, 'village_ground.png'), optimize=True); cv = cave(); cv.image().convert('RGB').quantize(48, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(os.path.join(OUT, 'cave.png'), optimize=True)
    js = os.path.join(G, 'assets', 'world.js'); d = json.loads(open(js, encoding='utf8').read()[len('window.WORLD='):].rstrip().rstrip(';')); d['village'] = dict(frames=fr, col=COLW, row=ROWH, top=TOP, w=VW, h=VH); d['_']['v'] = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    open(js, 'w', encoding='utf8', newline='\n').write('window.WORLD=' + json.dumps(d, separators=(',', ':')) + ';\n'); print('village', sheet.size, {f: os.path.getsize(os.path.join(OUT, f)) for f in ('village.png', 'village_ground.png', 'cave.png')})
    if len(sys.argv) > 1:
        o = Image.new('RGBA', (VW + 8 + w, max(VH + 70, h)), (52, 96, 66, 255)); o.paste(sq.image(), (0, 0)); K = ['tower', 'ach', 'dex', 'quests', 'arena', 'mine', 'piggy', 'rank', 'map']
        for k, n in enumerate(K): c, r_ = PLOT[k]; x, y, im, b = pos[n]; o.alpha_composite(im, (int(VW / 2 + (c - 1) * COLW - fr[n][4]), max(0, int(TOP + r_ * ROWH - fr[n][5]))))
        o.alpha_composite(sheet, (VW + 8, 0)); o.paste(cv.image(), (0, VH + 4)); o.convert('RGB').resize((o.width * 3, o.height * 3), 0).save(sys.argv[1])


if __name__ == '__main__': main()

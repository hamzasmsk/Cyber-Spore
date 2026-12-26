"""Shuriken Squad — the painting on the two doors of the loading screen (features/boot.css): gold on night lacquer.
Above the band the moon, the mountain in its mist and three cranes; below it the red gate standing in the water, the
seam of the doors running through its middle, floating lanterns, further out a pagoda, a boat, islands with pines.
The middle of the picture is the middle of the screen; a phone sees the inner 200 columns, a PC all of it, and 148 rows
in the middle are the red band itself: on its sides, seen on a PC, a frieze of the squad running and the monsters running
away from it (the figures are the game's own, in gold).
  py -3 tools/doors.py [--preview out.png]"""
import json, math, os, random, sys
from PIL import Image
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'); OUT = os.path.join(A, 'ui', 'kit', 'ld.png')
W, H = 900, 480; CX, CY, BAND = W // 2, H // 2, 74
C = dict(n='1b1f2f', h1='1f2437', h2='242a40', m1='222840', m2='2a314b', m3='343c5a', d='10111c',
         b1='4a3520', b2='7a5424', b3='b8741f', g='e0a63c', l='ffd769', p='fff0b0', s='cdbf9a', r0='741724', r1='5c1424', r2='8c1c2c', r3='b8303c', r4='e0605a')
C = {k: tuple(int(v[i:i + 2], 16) for i in (0, 2, 4)) for k, v in C.items()}
im = Image.new('RGB', (W, H), C['n']); P = im.load()


def dot(x, y, c):   # x, y from the middle of the screen
    x, y = int(round(CX + x)), int(round(CY + y))
    if 0 <= x < W and 0 <= y < H: P[x, y] = C[c]
def run(x0, x1, y, c):
    for x in range(int(round(x0)), int(round(x1)) + 1): dot(x, y, c)
def rect(x, y, w, h, c):
    for j in range(h): run(x, x + w - 1, y + j, c)
def disc(cx, cy, r, c, keep=None):
    for y in range(int(-r) - 1, int(r) + 2):
        for x in range(int(-r) - 1, int(r) + 2):
            if x * x + y * y <= r * r and (keep is None or keep(x, y)): dot(cx + x, cy + y, c)
def art(rows, x, y, flip=False):   # a small drawing in letters, one per pixel
    K = {'#': 'p', 'l': 'l', 'g': 'g', 'o': 'b3', 'b': 'b2', 'k': 'b1', 'r': 'r3', 'R': 'r4', 'd': 'd'}
    for j, row in enumerate(rows):
        for i, ch in enumerate(row[::-1] if flip else row):
            if ch in K: dot(x + i, y + j, K[ch])


# ---------------- above the band
def moon(x, y, r):
    for k, c in ((23, 'h1'), (12, 'h2')): disc(x, y, r + k, c)
    disc(x, y, r, 'g'); disc(x, y, r, 'l', lambda i, j: (i - 5) ** 2 + (j - 6) ** 2 > (r + 1.5) ** 2 * .93 and i + j < 6)
    disc(x, y, r, 'b3', lambda i, j: (i + 5) ** 2 + (j + 6) ** 2 > (r + 2) ** 2)


def ridge(px0, py, w, h, fill, shade, edge, cap=0, seed=1):   # a mountain: steep at the top, running out flat; the light from the right, where the moon is
    q = random.Random(seed); wob = [q.uniform(-1.2, 1.2) for _ in range(40)]; base = -BAND + 6; crest = [0]
    for yy in range(h + 12): crest.append(crest[-1] + q.choice((-1, 0, 0, 1, 1)) * (1 if yy > 3 else 0))
    for dx in range(-w, w + 1):
        t = abs(dx) / w; k = (1 - math.exp(-t * 2.7)) / (1 - math.exp(-2.7)); y = py + h * k + (wob[(dx // 5) % 40] if t > .06 else 0)
        if abs(dx) < 5 and cap: y = py + (1 if dx % 3 else 0)
        y = int(round(y)); lit = dx > 0
        for yy in range(y, base): dot(px0 + dx, yy, fill if dx > crest[max(0, min(len(crest) - 1, yy - int(py)))] else shade)
        if cap:   # snow: its lower edge runs down the gullies
            d = cap * (.62 + .38 * math.sin(dx * 1.05 + 1) * math.cos(dx * .37)); bottom = py + max(0, d)
            for yy in range(y, int(min(bottom, base))): dot(px0 + dx, yy, 'p' if lit else 's')
        dot(px0 + dx, y, edge if not cap or abs(dx) > cap * .55 else 'p')
    if cap:   # gullies: broken gold strokes that follow the slope
        for k, (a, l0, l1) in enumerate(((-.62, 22, 44), (-.34, 20, 34), (-.12, 24, 40), (.16, 21, 45), (.4, 19, 33), (.66, 24, 42))):
            for s in range(l0, l1):
                if (s + k) % 7 in (5, 6): continue
                dot(px0 + a * (s ** 1.12) * 1.15, py + s, 'b2' if a < 0 else 'b3')


def mist(bars, fill='m2', edge='b3', top='g'):   # suyari-gasumi: bars with round ends, laid over one another and joined
    S = set()
    for x0, x1, y, h in bars:
        r = (h - 1) / 2
        for j in range(h):
            cut = r - math.sqrt(max(0, r * r - (j - r) ** 2)) if r else 0
            for x in range(int(round(x0 + cut)), int(round(x1 - cut)) + 1): S.add((x, y + j))
    for x, y in S: dot(x, y, fill)
    for x, y in S:
        if (x, y - 1) not in S: dot(x, y, top)
        elif (x - 1, y) not in S or (x + 1, y) not in S or (x, y + 1) not in S: dot(x, y, edge)


CRANE = ('....k........................',
         '....bk.........kk............',
         '....bgk.......kgk............',
         '.....bgk.....kgg.............',
         '.....bglk...kgl..............',
         '......gllk.kgl#..............',
         '......bg#lkgl#g..............',
         '.......gl#ll##g..............',
         '.......bg####g...............',
         '........gl###lg.........r....',
         '.........l######ll##ll###ooo.',
         'kk.......g########lg.........',
         '..kkbbbbgl#####lg............',
         'kkkkbbbb.gglllg..............')
CRANE2 = ('.........................',
          '..............r..........',
          '......gl####l###ooo......',
          'kkbbbgl#######lg.........',
          '..kbb.g######g...........',
          '......bl##ll#g...........',
          '......bg#lkgllk..........',
          '.....bgllk.kggbk.........',
          '.....bglk...kgbk.........',
          '....bggk.....kbbk........',
          '....bbk.......kbk........',
          '....kk.........kk........')

# ---------------- below it
def torii(top, foot, half):   # the red gate, gold on its caps; the seam of the doors stands in its opening
    def pillar(x, y0, y1, w):
        for y in range(y0, y1):
            lean = (y1 - y) / (y1 - y0) * (2 if x < 0 else -2)
            for i in range(w): dot(x + lean + i, y, 'r4' if i == w - 2 and w > 5 else 'r3' if i >= w * .55 else 'r2' if i > 0 else 'r1')
    for s in (-1, 1):   # the small posts beside each pillar, tied to it
        for o in (-13, 13):
            x = s * half + o; pillar(x - 2, top + 34, foot + (3 if o * s > 0 else 0), 5); rect(x - 3, top + 31, 7, 1, 'l'); rect(x - 4, top + 32, 9, 2, 'b3')
        rect(s * half - 13, top + 40, 26, 3, 'r2'); rect(s * half - 13, top + 40, 26, 1, 'r3')
        pillar(s * half - 4, top + 10, foot, 9); rect(s * half - 5, foot - 6, 11, 5, 'd'); rect(s * half - 5, foot - 7, 11, 1, 'b3')
    rect(-half - 13, top + 20, 2 * half + 27, 5, 'r2'); rect(-half - 13, top + 20, 2 * half + 27, 1, 'r4'); rect(-half - 13, top + 24, 2 * half + 27, 1, 'r1')
    for s in (-1, 1): rect(s * (half + 12) - 1, top + 19, 3, 7, 'g'); rect(s * (half + 12) - 1, top + 19, 3, 1, 'p')
    for x in range(-half - 24, half + 25):   # the two upper beams, their ends rising
        up = int(round(5 * max(0, (abs(x) - half + 14) / 38) ** 1.7)); y = top + 6 - up
        dot(x, y - 1, 'l'); dot(x, y, 'g'); dot(x, y + 1, 'b3'); dot(x, y + 2, 'd')
        if abs(x) < half + 21:
            for j in range(5): dot(x, y + 3 + j, ('r4', 'r3', 'r3', 'r2', 'r1')[j])


def wave(x, y, n, c):   # a short stroke of water: its middle one pixel higher
    a = max(1, n // 4); run(x, x + a - 1, y + 1, c); run(x + a, x + n - a - 1, y, c); run(x + n - a, x + n - 1, y + 1, c)


def floating(x, y, big=False):   # a paper lantern on its little raft, its light on the water
    w = 11 if big else 9; h = 10 if big else 8
    for k, c in ((8, 'h1'), (4, 'h2')): disc(x, y - h / 2, w / 2 + k, c)
    rect(x - w // 2, y - h, w, h, 'b2'); rect(x - w // 2 + 1, y - h + 1, w - 2, h - 2, 'g'); rect(x - w // 2 + 2, y - h + 2, w - 4, h - 3, 'l'); rect(x - 1, y - h + 3, 3, h - 5, 'p')
    rect(x - w // 2 - 2, y, w + 4, 2, 'b2'); run(x - w // 2 - 2, x + w // 2 + 2, y, 'b3')
    for j, (a, c) in enumerate(((3, 'g'), (4, 'b3'), (2, 'b3'), (3, 'b2'), (1, 'b2'))): run(x - a, x + a, y + 4 + 2 * j, c)


def pad(x, y, w):   # one cloud of pine needles: nearly flat below, lobes above, short strokes inside
    h = max(4, w * .5); top = {}; low = {}
    for cx, r, up in ((-.55, .42, .72), (0, .56, 1), (.55, .42, .78)):
        for i in range(-w, w + 1):
            u = (i / w - cx) / r
            if abs(u) <= 1: top[i] = max(top.get(i, 0), math.sqrt(1 - u * u) * h * up); low[i] = max(low.get(i, 0), math.sqrt(1 - u * u) * 2.2)
    for i in top:
        n, m = int(round(top[i])), int(round(low[i]))
        for j in range(-m, n + 1):
            t = (j + m) / max(1, n + m); c = 'l' if j == n else 'g' if j == n - 1 else 'b1' if j == -m else 'b3' if t > .45 else 'b2'
            if (i * 2 + j) % 5 == 0 and j < n - 1: c = 'b2' if t > .45 else 'b1'
            dot(x + i, y - j, c)


def limb(pts, w0, w1):   # a bent trunk
    N = 60
    for k in range(N + 1):
        t = k / N * (len(pts) - 1); i = min(int(t), len(pts) - 2); f = t - i; x = pts[i][0] * (1 - f) + pts[i + 1][0] * f; y = pts[i][1] * (1 - f) + pts[i + 1][1] * f; w = w0 + (w1 - w0) * k / N
        for d in range(int(-w), int(w) + 1): dot(x + d, y, 'b3' if d >= w * .4 else 'b2' if d > -w * .5 else 'b1')


def isle(x, y, w, seed=1):   # rock in the water, its upper edge in gold
    q = random.Random(seed); t = [q.uniform(.75, 1.1) for _ in range(30)]
    for i in range(-w, w + 1):
        h = int(round(math.sqrt(max(0, 1 - (i / w) ** 2)) * w * .2 * t[(i // 6) % 30])) + 1
        for j in range(h): dot(x + i, y - j, 'g' if j == h - 1 else 'm3' if j > h * .45 else 'm2')
    wave(x - w - 9, y + 2, 2 * w + 18, 'b3'); wave(x - w + 2, y + 5, w, 'b2'); wave(x + 5, y + 6, w - 2, 'b2')


def pine(x, y, s=1, lean=1):   # a crooked trunk, its clouds of needles in storeys, wider towards the ground
    X = lambda v: x + lean * v * s; Y = lambda v: y - v * s
    limb([(X(0), Y(0)), (X(5), Y(9)), (X(-2), Y(19)), (X(4), Y(30)), (X(1), Y(38))], 2.6 * s, .8)
    limb([(X(4), Y(10)), (X(15), Y(15))], 1.2, .6); limb([(X(-1), Y(18)), (X(-14), Y(22))], 1.2, .6); limb([(X(2), Y(26)), (X(13), Y(29))], 1, .5)
    for a, b, w in ((17, 15, 11), (-15, 22, 12), (13, 29, 9), (-7, 33, 8), (2, 39, 11)): pad(int(round(X(a))), int(round(Y(b))), int(round(w * s)))


def pagoda(x, y, n=3):
    w = 13; rect(x - w - 3, y - 3, 2 * w + 7, 3, 'm3'); rect(x - w - 3, y - 4, 2 * w + 7, 1, 'g'); y -= 4
    for k in range(n):
        b = w - 2 * k; rect(x - b + 2, y - 9, 2 * b - 3, 9, 'b2')
        for i in range(-b + 4, b - 4, 4): rect(x + i, y - 7, 3, 5, 'l' if k < 2 else 'g')
        rect(x - b + 2, y - 9, 2 * b - 3, 1, 'b1'); e = b + 6; y -= 9
        for j in range(5):
            q = e - j * 2
            for i in range(-q, q + 1): up = 2 if abs(i) > q - 3 and j == 0 else 1 if abs(i) > q - 6 and j == 0 else 0; dot(x + i, y - j - up, 'l' if j == 0 else ('b3' if (i + 60) % 3 else 'b2') if j < 4 else 'g')
        y -= 4
    rect(x, y - 11, 1, 11, 'l'); rect(x - 1, y - 8, 3, 1, 'g'); rect(x - 1, y - 5, 3, 1, 'g'); rect(x - 2, y - 2, 5, 2, 'b3')


def boat(x, y):   # a square sail in strips, a lantern at the bow
    for j in range(7): run(x - 19 + j * 1.3 - (2 if j == 0 else 0), x + 20 - j * .9 + (3 if j == 0 else 0), y - 7 + j, ('l', 'b3', 'b2', 'b2', 'b1', 'b1', 'b1')[j])
    rect(x - 1, y - 44, 2, 37, 'b2')
    for j in range(28):
        b = 13 + round(2.2 * math.sin(j / 27 * math.pi))
        for i in range(-13, b + 1): dot(x + i, y - 41 + j, 'l' if j in (0,) else 'b2' if (i + 13) % 7 == 6 else 'g' if i > 5 else 'b3' if j < 26 else 'b2')
    art(('....k....', '...kkk...', '....kk...', '.k..kkkk.', 'kkkk.kkkk', '.kkkk..k.', '...kk....', '...kkk...', '....k....'), x - 4, y - 32)
    rect(x + 17, y - 14, 5, 6, 'l'); rect(x + 18, y - 13, 3, 4, 'p'); rect(x + 17, y - 15, 5, 1, 'b2')
    wave(x - 26, y + 1, 54, 'g'); wave(x - 17, y + 4, 26, 'b3'); wave(x - 6, y + 7, 22, 'b2')


def band():
    s = open(os.path.join(A, 'atlas.js'), encoding='utf8').read(); F = json.JSONDecoder().raw_decode(s[s.index('{'):])[0]['frames']; sheet = Image.open(os.path.join(A, 'atlas.png')).convert('RGBA')
    def fig(name, x, foot, k=2):   # a figure of the game in gold: its tones on the gold ramp, its outline a dark red
        a, b, w, h = F[name][:4]; f = sheet.crop((a, b, a + w, b + h)); q = f.load()
        for j in range(h):
            for i in range(w):
                r, g, bl, al = q[i, j]
                if al < 128: continue
                l = r * .3 + g * .59 + bl * .11; c = 'r1' if l < 38 else 'b2' if l < 74 else 'b3' if l < 112 else 'g' if l < 158 else 'l' if l < 212 else 'p'; rect(x + i * k, foot - (h - j) * k, k, k, c)
    for y in range(-BAND, BAND): run(-CX, CX, y, 'r2')
    for x0, x1, y, h in ((-420, -300, -44, 11), (-372, -236, -33, 11), (-210, -120, -52, 9), (-188, -140, -43, 7), (128, 214, -50, 9), (170, 250, -41, 9), (296, 420, -40, 11), (260, 352, -29, 9), (-300, -190, 46, 9), (190, 330, 48, 9), (-440, -380, 52, 7), (384, 440, 54, 7)):   # mist, a shade deeper than the lacquer
        r = (h - 1) / 2
        for j in range(h): cut = r - math.sqrt(max(0, r * r - (j - r) ** 2)); run(x0 + cut, x1 - cut, y + j, 'r0')
    G = 30
    for i, (n, f) in enumerate((('h_NinjaBlue_r1', 0), ('h_NinjaRed_r3', 0), ('h_NinjaYellow_r1', 0), ('h_NinjaMasked_r3', 0), ('h_NinjaSifa_r1', 0))):   # the squad, the captain first
        x = -176 - i * 56; fig(n, x, G - (4 if i % 2 else 0)); [run(x - 16 - k * 3, x - 5 - k * 3, G - 24 + k * 8, 'b3' if k % 2 else 'b2') for k in range(3)]
    for i, n in enumerate(('m_Slime_r1', 'm_Bamboo_r1', 'm_Racoon_r3', 'm_KappaGreen_r1', 'm_Mushroom_r1')): x = 146 + i * 56; fig(n, x, G - (5 if i % 2 else 0)); [run(x - 7, x - 4, G - 12 + k * 4, 'b2') for k in range(2)]
    for x0, x1 in ((-440, -396), (-388, -300), (-292, -214), (-206, -132), (132, 208), (216, 300), (308, 392), (400, 440)): run(x0, x1, G + 2, 'b3'); run(x0 + 5, x1 - 9, G + 4, 'b2')   # the road
    for y, c in ((-BAND, 'd'), (-BAND + 1, 'l'), (-BAND + 2, 'b3'), (-BAND + 3, 'd'), (BAND - 4, 'd'), (BAND - 3, 'l'), (BAND - 2, 'b3'), (BAND - 1, 'd')): run(-CX, CX, y, c)


def paint():
    # the far range, darker the further it is, over the whole width of a large window
    for x, h, w, s in ((-410, 34, 84, 3), (-318, 46, 96, 4), (-210, 30, 90, 5), (150, 26, 80, 6), (246, 42, 100, 7), (352, 34, 88, 8), (430, 26, 70, 9)): ridge(x, -BAND - h, w, h + 4, 'h2', 'h1', 'b2', 0, s)
    moon(54, -129, 24)
    ridge(-52, -128, 150, 60, 'm2', 'm1', 'b3', 17, 11)
    ridge(76, -94, 92, 26, 'h2', 'h1', 'b2', 0, 12); ridge(-150, -98, 70, 30, 'h2', 'h1', 'b2', 0, 13)
    mist([(-128, -62, -92, 7), (-112, -26, -87, 7), (-86, -40, -82, 5)]); mist([(14, 74, -106, 7), (34, 112, -101, 7), (52, 88, -96, 5)]); mist([(60, 104, -137, 5), (72, 96, -133, 5)])
    mist([(-26, 40, -84, 5), (-10, 66, -81, 6)]); mist([(-88, -70, -112, 5), (-98, -76, -109, 5)])
    mist([(-300, -214, -104, 7), (-280, -180, -99, 7), (-262, -204, -94, 5)]); mist([(196, 282, -112, 7), (222, 330, -107, 7), (240, 296, -102, 5)])
    mist([(-404, -350, -150, 7), (-388, -318, -145, 7)]); mist([(150, 196, -164, 5), (162, 226, -160, 7)]); mist([(330, 392, -156, 7), (346, 424, -151, 7), (362, 400, -146, 5)]); mist([(-218, -160, -170, 5), (-200, -132, -166, 7)])
    art(CRANE, -46, -172); art(CRANE2, -82, -153); art(CRANE, -88, -186)
    art(CRANE2, 262, -176, True); art(CRANE, 292, -196, True); art(CRANE2, -286, -186)
    for x, y in ((-20, -196), (22, -188), (84, -176), (92, -204), (8, -166), (-68, -206), (118, -140), (-130, -190), (-150, -140), (190, -196), (-246, -146), (250, -150), (-330, -190), (372, -186), (-420, -186), (424, -120)):   # gold dust
        dot(x, y, 'g'); [dot(x + i, y + j, 'b2') for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))] if (x + y) % 3 else None
    # the water
    F = 146
    for x, y, n in ((-96, 152, 26), (-30, 150, 18), (62, 151, 30), (-60, 163, 20), (10, 158, 22), (-14, 172, 26), (78, 166, 20), (-96, 176, 24), (40, 182, 24), (-50, 190, 30), (4, 196, 20), (76, 200, 22), (-94, 204, 20), (-22, 210, 28), (44, 214, 30), (-74, 222, 26), (6, 226, 24), (70, 230, 24)): wave(x, y, n, 'b2' if y > 180 else 'b3')
    for side in (-1, 1):
        for k in range(26): x = side * (112 + k * 13 + (k * 37) % 9); y = 152 + (k * 29) % 78; wave(x, y, 14 + (k * 7) % 14, 'b2' if y > 180 else 'b3')
    for k, n in enumerate((13, 9, 15, 7, 11, 5, 8)): run(54 - n, 54 + n, 153 + k * 5, 'g' if k < 3 else 'b3')   # the moon on the water
    torii(BAND + 9, F, 34)
    for s in (-1, 1):   # the gate's own reflection, broken by the waves
        for k in range(9): a = s * 34 + ((k * 5) % 3 - 1); run(a - 4 + k // 4, a + 4 - k // 4, F + 3 + k * 3, 'r2' if k < 4 else 'r1')
        wave(s * 34 - 11, F, 23, 'l'); wave(s * 34 - 8, F + 4, 16, 'g')
    for x, y, b in ((-76, 164, True), (-6 - 16, 190, True), (74, 178, True), (20, 172, False), (-58, 206, False), (46, 206, True), (-92, 192, False), (92, 214, False), (-20, 226, False)): floating(x, y, b)
    isle(-232, 158, 44, 2); pagoda(-240, 151); pine(-206, 152, .8, 1)
    boat(196, 158); isle(326, 164, 40, 5); pine(318, 157, 1, -1); pine(344, 159, .7, 1); isle(-372, 170, 32, 6); pine(-372, 163, 1, 1)
    for x, y, b in ((-150, 180, True), (136, 188, True), (-300, 186, False), (262, 186, True), (-184, 200, False), (400, 184, False), (-418, 194, True)): floating(x, y, b)
    band()


paint()
if __name__ == '__main__':
    n = len(im.getcolors(9999)); pal = im.convert('P', palette=Image.ADAPTIVE, colors=n); assert pal.convert('RGB').tobytes() == im.tobytes(); pal.save(OUT, optimize=True); print(os.path.getsize(OUT), 'bytes', n, 'colours')
    if '--preview' in sys.argv: im.resize((W * 2, H * 2), 0).save(sys.argv[sys.argv.index('--preview') + 1])

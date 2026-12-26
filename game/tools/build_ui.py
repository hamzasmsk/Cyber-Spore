# The drawn parts of the interface "Lake ve Altın" (lacquer and gold): the horned boss medal, rings, beads, stars, small
# icons, lamplight. Frames are not here: they are box shadows (ui/hud.css). Everything goes into assets/ui/kit/ at one
# image pixel per art pixel; the page shows it at --u CSS pixels per art pixel, or at what --px asks for (snapImg in
# game.js).   py tools/build_ui.py
import os, math, random
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'assets', 'ui', 'kit'); os.makedirs(OUT, exist_ok=True)
H = lambda s, a=255: (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), a)
mix = lambda a, b, t: tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,)
T = (0, 0, 0, 0)
# the line, paper, and the two metals of a lacquer box from light to shade
INK, COT = H('10111c'), H('fdf3dc')
GOLD = [H('fff3b8'), H('ffd75a'), H('eda92c'), H('b8701a'), H('7a430f')]
RED = [H('ffc2a8'), H('ff7a55'), H('e8402f'), H('a8242b'), H('6a1424')]
UKON, AKANE = H('ffc53d'), H('dc3a42')
def new(w, h, c=T): return Image.new('RGBA', (w, h), c)
def save(im, name): im.save(os.path.join(OUT, name + '.png'), optimize=True)

# ---- the boss medal: horns, a metal ring, a track of 18 lights and a round window for the face behind it
W, HH, CX, CY, SEG = 46, 48, 23.0, 29.0, 18
def horn(im, side, tones):
    # a horn grows out of the ring, leans outward and curls up: circles along a curve, wide at the root
    A, B, C = (8.4, -15.0), (20.6, -17.4), (17.4, -27.0); pts = []
    for i in range(60):
        t = i / 59; x = (1 - t) ** 2 * A[0] + 2 * t * (1 - t) * B[0] + t * t * C[0]; y = (1 - t) ** 2 * A[1] + 2 * t * (1 - t) * B[1] + t * t * C[1]
        pts.append((CX + side * x, CY + y, 3.7 * (1 - t) ** .85 + .35))
    p = im.load()
    for y in range(HH):
        for x in range(W):
            d = min((math.hypot(x + .5 - a, y + .5 - b) - r, a, b, k) for k, (a, b, r) in enumerate(pts))
            if d[0] < 0:
                lit = (x + .5 - d[1]) * -.75 + (y + .5 - d[2]) * -.65
                p[x, y] = tones[1] if lit > .9 else tones[0] if lit > -.6 else tones[2]
                if d[3] > 40: p[x, y] = tones[3]
            elif d[0] < 1.0: p[x, y] = INK
def medal(n, metal, light, horns, dark):
    im = Image.new('RGBA', (W, HH), T); p = im.load()
    for s in (-1, 1) if horns else (): horn(im, s, horns)
    for y in range(HH):
        for x in range(W):
            dx, dy = x + .5 - CX, y + .5 - CY; r = math.hypot(dx, dy)
            if r > 19.2: continue
            if r < 11.0: p[x, y] = T; continue
            nx, ny = dx / r, dy / r; lit = -.62 * nx - .78 * ny; ang = (math.degrees(math.atan2(dx, -dy)) + 360) % 360
            if r > 18.1 or 14.7 < r <= 15.6 or r <= 12.0: p[x, y] = INK
            elif r > 15.6:
                k = lit if r > 16.6 else -lit * .8      # the outer edge catches the light, the inner one the shade
                p[x, y] = metal[0] if k > .72 else metal[1] if k > .12 else metal[2] if k > -.45 else metal[3]
            else:
                i = int(ang // (360 / SEG)); f = ang % (360 / SEG); gap = f < 4.2
                on = i < n and not gap
                p[x, y] = INK if gap else (light[0] if r > 13.8 else light[1] if r > 12.9 else light[2]) if on else (dark[0] if r > 13.8 else dark[1])
    return im
def strip(name, metal, light, horns, dark):
    o = Image.new('RGBA', (W * (SEG + 1), HH * 2), T)   # lower row: without horns, for the bar under an open menu
    for n in range(SEG + 1): o.paste(medal(n, metal, light, horns, dark), (W * n, 0)); o.paste(medal(n, metal, light, None, dark), (W * n, HH))
    save(o, name)
IVORY = [H('f3e3c0'), H('fffaf0'), H('b89a6c'), H('8a4a34')]
strip('medal', GOLD, [H('ffe08a'), H('ff9a2e'), H('d9601c')], IVORY, [H('1c2030'), H('2c3248')])
strip('medal_hot', GOLD, [H('fff0c0'), H('ff6a3c'), H('d9281f')], [H('ff8a55'), H('ffd9a0'), H('c02a24'), H('ffe9a0')], [H('3a1420'), H('5a1c28')])

# ---- a red bead: with an exclamation mark something is waiting, with a play sign it is had for watching a film
def bead(name, marks):
    im = Image.new('RGBA', (11, 11), T); p = im.load()
    for y in range(11):
        for x in range(11):
            d = math.hypot(x - 5, y - 5)
            if d < 5.6: p[x, y] = INK
            if d < 4.6: p[x, y] = RED[1] if x + y < 7 else RED[2] if x + y < 13 else RED[3]
    for x, y in marks: p[x, y] = COT
    save(im, name)
bead('badge', [(5, y) for y in (2, 3, 4, 5, 7)] + [(4, y) for y in (2, 3, 4, 7)])
bead('badge_play', [(4 + x, y) for y in range(2, 9) for x in range(4 - abs(y - 5))])

# ---- drawn small, one art pixel per interface pixel: skull, coin, gem, gear
PAL = {'#': COT, '+': H('c9b48a'), 'k': INK, 'y': GOLD[1], 'Y': GOLD[0], 'o': GOLD[2], 'O': GOLD[3], 'r': RED[2], 'c': H('7fe3ff'), 'C': H('e8fbff'), 'b': H('2fa9e6'), 'B': H('1b6fb8'), 'g': H('8f9cc4'), 'G': H('cfd8f0')}
def crest(name, art, pal=None):
    pal = pal or PAL
    rows = art.strip('\n').split('\n'); w = max(map(len, rows)); im = Image.new('RGBA', (w + 2, len(rows) + 2), T); p = im.load()
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch in pal: p[x + 1, y + 1] = pal[ch]
    q = im.copy().load()
    for y in range(im.height):
        for x in range(im.width):
            if q[x, y][3] == 0 and any(0 <= x + a < im.width and 0 <= y + b < im.height and q[x + a, y + b][3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): p[x, y] = INK
    save(im, name)
crest('i_skull', '''
..#####..
.#######.
#########
#kk###kk#
#kkk#kkk#
#kkk#kkk#
+###k###+
.+#####+.
..#k#k#..
..#k#k#..''')
crest('coin_s', '''
..yyyy..
.yYYyyo.
yYyyyyoo
yYyOOyoo
yyyOOyoo
yyyyyyoo
.yyyooO.
..OOOO..''')
crest('gem_s', '''
.ccccccc.
cCCcccbbb
cCccccbbb
cccccbbbB
.cccbbbB.
..ccbbB..
...cbB...
....B....''')
# the festival's money: a small paper lantern, lit
crest('lantern_s', '''
..yyyyy..
.RrrrrrD.
RrlllllrD
RrlLLLlrD
RrlLLLlrD
RrlllllrD
.RrrrrrD.
..yyyyy..
....r....''', dict(PAL, R=RED[1], D=RED[3], l=UKON, L=GOLD[0]))
# a stroke of the New Year's temple bell
crest('bell_s', '''
...yy...
...oo...
..Yyoo..
.YYyyoO.
.YyyyoO.
.oooooO.
.YyyyoO.
YyyyyooO
OOOOOOOO''')
# a prize of this season's Ninja Yolu
crest('crown_s', '''
....Y....
...Yyo...
Y..Yyo..Y
yY.Yyo.Yo
yyYyyoYyo
Yyyyryyoo
YyyyRyyoo
OOOOOOOOO''', dict(PAL, r=RED[1], R=RED[2]))
crest('gear_s', '''
...GG...
.GGGGGG.
.GGggGG.
GGgkkgGG
GGgkkgGG
.GGggGG.
.GGGGGG.
...GG...''')
# stars of a weapon, a monster: lit, not yet, evolved (7x7, no line: they stand on lacquer)
STAR = ['...#...', '..###..', '#######', '.#####.', '.#####.', '##...##', '#.....#']
for n, (a, b, c) in dict(star_on=(H('fff0b0'), H('ffc53d'), H('d98419')), star_off=(H('4a5475'), H('3b4462'), H('323a55')), star_evo=(H('efe4ff'), H('b48cff'), H('7a4fd0'))).items():
    im = Image.new('RGBA', (7, 7), T); p = im.load()
    for y, r in enumerate(STAR):
        for x, ch in enumerate(r):
            if ch == '#': p[x, y] = a if x + y < 5 else c if y > 4 or x > 5 else b
    save(im, n)
crest('moon_s', '''
..##....
.##...y.
##...yyy
##....y.
##......
###...#.
.#####..
..###...''')
crest('flag_s', '''
#rrr...
#rrrrr.
#rrrrrr
#rrrrr.
#rrr...
#......
#......
#......''')
crest('scroll_s', '''
.+#####+
+######+
.+rrrr#.
.+####+.
.+rrr##.
.+####+.
+######+
+#####+.''')
# ---- a victory: sparks flying outward (four-pointed, larger near the middle)
random.seed(11); im = Image.new('RGBA', (168, 168), T); p = im.load(); placed = []
while len(placed) < 62:
    a, r = random.random() * 2 * math.pi, random.uniform(20, 82); x, y = round(84 + r * math.cos(a)), round(84 + r * math.sin(a))
    if any(math.hypot(x - u, y - v) < 11 for u, v in placed): continue
    placed.append((x, y)); k = 3 if r < 46 and len(placed) % 3 == 0 else 2 if r < 66 else 1; c = [H('fff6d0'), H('ffd769'), H('ffb02e'), H('ffffff')][len(placed) % 4]
    for d in range(-k, k + 1):
        for q in ((x + d, y), (x, y + d)):
            if 0 <= q[0] < 168 and 0 <= q[1] < 168: p[q] = c if abs(d) < k else mix(c, GOLD[2], .5)
    if k > 1: p[x, y] = H('ffffff')
save(im, 'burst')
# ---- one row of a band behind a word on the field: it fades out at both ends (stretched across: 256 wide; a, b: where it begins
# and is whole, in parts of the width); left: a shade over a room instead, that thin at its left and whole to the right of b.
# A picture and not a gradient: one of more than two steps froze the CI emulator (DESIGN.md, tools/tests/styles.js)
def fade(name, c, alpha, a, b, left=None):
    im = Image.new('RGBA', (256, 1), T); p = im.load()
    for x in range(256):
        t = (x + .5) / 256; k = max(0, min(1, ((min(t, 1 - t) if left is None else t) - a) / (b - a)))
        p[x, 0] = c[:3] + (round(255 * ((left or 0) + (alpha - (left or 0)) * k)),)
    save(im, 'fade_' + name)
fade('gold', H('ffd769'), 1, 0, .14); fade('dark', H('b8741f'), 1, 0, .14)
fade('ink', INK, .93, 0, .16); fade('red', H('8c1c2c'), 1, 0, .16); fade('soul', H('4a3389'), 1, 0, .16)
fade('line', H('e09a2a'), .95, .17, .36); fade('note', INK, .86, .15, .28)
fade('room', (16, 14, 26, 255), .9, .26, .56, .2); fade('rank', (13, 15, 26, 255), .78, .34, .58, 0)
# ---- rings: a round window for a face (the road map): 28 across, the window 22
def ringpic(name, metal):
    n = 28; im = Image.new('RGBA', (n, n), T); p = im.load(); c = n / 2
    for y in range(n):
        for x in range(n):
            dx, dy = x + .5 - c, y + .5 - c; r = math.hypot(dx, dy)
            if r > 14.1 or r < 10.4: continue
            lit = (-.62 * dx - .78 * dy) / r
            p[x, y] = INK if r > 13.1 or r <= 11.3 else metal[0] if lit > .72 else metal[1] if lit > .1 else metal[2] if lit > -.5 else metal[3]
    save(im, name)
ringpic('ring_gold', GOLD); ringpic('ring_slate', [H('c4d0ee'), H('8797c4'), H('5f6d98'), H('3f4a6d')]); ringpic('ring_red', [H('ffd0b8'), H('ff7a55'), H('e8402f'), H('a8242b')])
# a small red bead without a mark, for a knot of the soul tree that can be bought
im = Image.new('RGBA', (8, 8), T); p = im.load()
for y in range(8):
    for x in range(8):
        d = math.hypot(x - 3.5, y - 3.5)
        if d < 4.2: p[x, y] = INK
        if d < 3.1: p[x, y] = RED[1] if x + y < 5 else RED[2] if x + y < 9 else RED[3]
save(im, 'bead')

# ---- hanko: the red seal over something done or worn (15x15)
im = new(15, 15); p = im.load()
for y in range(15):
    for x in range(15):
        if math.hypot(x - 7, y - 7) < 7.4: p[x, y] = AKANE
for r, row in enumerate(['.......', '......#', '.....##', '#...##.', '##.##..', '.###...', '..#....']):
    for c_, ch in enumerate(row):
        if ch == '#': p[c_ + 4, r + 4] = COT
save(im, 'seal')

# ---- lamplight: soft pools of light in steps of the game's own pixels (ordered dither), as pictures. A see-through
# radial gradient is computed for every pixel at every repaint, and one of them ended the emulator's renderer
BAYER = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))
def light(name, w, h, col, top, steps=9, soft=1.5):
    im = new(w, h); p = im.load()
    for y in range(h):
        for x in range(w):
            r = math.hypot((x + .5 - w / 2) / (w / 2), (y + .5 - h / 2) / (h / 2))
            if r >= 1: continue
            v = (1 - r) ** soft * steps; k = min(steps, int(v + (BAYER[y % 4][x % 4] + .5) / 16))
            if k: p[x, y] = col[:3] + (round(255 * top * k / steps),)
    save(im, name)
light('lamp', 184, 84, UKON, .34); light('lamp_soul', 176, 92, H('cdbaf7'), .42)
light('spot_ice', 48, 30, H('92dcea'), .34); light('spot_gold', 48, 48, UKON, .5)

# ---- the bar's and the cards' icons (tools/kit_icons.txt): paper white with a dark line round each
PAL2 = {'#': COT, '+': H('a4b3d8'), 'o': H('f2702c'), 'y': UKON, 'k': INK, 'a': H('8fbfd6')}
name, rows = None, []
def icon():
    if name: crest('i_' + name, '\n'.join(rows), PAL2)
for line in open(os.path.join(HERE, 'kit_icons.txt'), encoding='utf8').read().splitlines():
    if line.startswith('# '): continue
    if line.startswith('@'): icon(); name, rows = line[1:], []
    elif line: rows.append(line)
icon()
# ---- Ninja Yolu's own picture beside the pack's icons (assets/ui/ic_*.png: 24 across, stored four times larger): a crown
CROWN = '''
........k........
.......kYk.......
.k.....kyk.....k.
kYk...kYYyk...kYk
kYyk..kYyyk..kyyk
kYyyk.kYyyk.kyyok
kYyyykYYyyykyyyok
kYyyyyyyrryyyyyok
kYyyyyyyrRyyyyyok
kyyyyyyyyyyyyyook
.kkkkkkkkkkkkkkk.
.kYyyyyyyyyyyook.
.kkkkkkkkkkkkkkk.'''.strip('\n').split('\n')
im = new(24, 24, H('6d47c9')); p = im.load(); cp = {'k': H('141c1b'), 'y': GOLD[1], 'Y': GOLD[0], 'o': GOLD[2], 'r': RED[2], 'R': RED[3]}
for y in range(24):
    for x in range(24):
        if (x + y) % 24 > 15: p[x, y] = H('5c39b3')
ox, oy = 3, 6; at = {(ox + x, oy + y): ch for y, r in enumerate(CROWN) for x, ch in enumerate(r) if ch in cp}
for (x, y) in at:
    for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        if (x + a, y + b) not in at and 0 <= x + a < 24 and 0 <= y + b < 24: p[x + a, y + b] = H('c5a6ff')
for (x, y), ch in at.items(): p[x, y] = cp[ch]
for sx, sy in ((4, 3), (19, 20)):   # two glints like the pack's
    for a, b in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)): p[sx + a, sy + b] = H('ffffff')
for x, y in ((0, 0), (23, 0), (0, 23), (23, 23)): p[x, y] = T
im.resize((96, 96), Image.NEAREST).save(os.path.join(HERE, '..', 'assets', 'ui', 'ic_pass.png'), optimize=True)
print(len(os.listdir(OUT)), 'parts in assets/ui/kit')

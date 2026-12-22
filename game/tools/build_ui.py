# The interface kit "Çivit ve İplik" (indigo and thread): dyed cloth, sashiko stitching, braided cord, omamori pouches.
# Draws every frame, tile and small part of the menus into assets/ui/kit/ at 1 art pixel = 1 image pixel; ui.css shows
# them at --u CSS pixels per art pixel (a whole number of device pixels).   py tools/build_ui.py
import os, math
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'ui', 'kit'); os.makedirs(OUT, exist_ok=True)
H = lambda s, a=255: (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), a)
mix = lambda a, b, t: tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,)
T = (0, 0, 0, 0)
# the dye vat, from the first dip to the last; cotton; the thread colours
INK, N1, N2, N3, N4, N5 = H('0b1322'), H('14213a'), H('1d3155'), H('2a4874'), H('44709c'), H('86b7c9')
COT, COT2, COT3 = H('f7f0dd'), H('e3d6b8'), H('b9a98a')
KAKI, UKON, AKANE, MATCHA, ASAGI, FUJI = H('ee7a33'), H('f6bd3f'), H('d5434d'), H('7fae3f'), H('3f9fb2'), H('8f74c9')

def new(w, h, c=T): return Image.new('RGBA', (w, h), c)
def save(im, name): im.save(os.path.join(OUT, name + '.png'), optimize=True)
def cut(im, n):   # corners cut by a pixel stair of n
    p = im.load(); w, h = im.size
    for y in range(n):
        for x in range(n - y):
            for a, b in ((x, y), (w - 1 - x, y), (x, h - 1 - y), (w - 1 - x, h - 1 - y)): p[a, b] = T
def ring(im, i, c, corner=0):   # a one-pixel rectangle i pixels in, its corners left out by `corner`
    p = im.load(); w, h = im.size
    for x in range(i + corner, w - i - corner): p[x, i] = c; p[x, h - 1 - i] = c
    for y in range(i + corner, h - i - corner): p[i, y] = c; p[w - 1 - i, y] = c

# ---- patches (rows, cards): a piece of cloth sewn on. 24x24, slice 6: seam, fold light, a running stitch 3 pixels in;
# the stitch repeats every 6 pixels, so the edges tile
def patch(name, face, thread, seam=INK, light=None, dark=None, on=4, per=6):
    im = new(24, 24, face); p = im.load(); light = light or mix(face, COT, .16); dark = dark or mix(face, INK, .38)
    ring(im, 0, seam); ring(im, 1, light)
    for x in range(1, 23): p[x, 22] = dark
    for y in range(2, 23): p[22, y] = dark
    for k in range(6, 18):
        if (k - 6) % per < on: p[k, 3] = p[k, 20] = p[3, k] = p[20, k] = thread
    for a, b in ((3, 3), (20, 3), (3, 20), (20, 20)): p[a, b] = thread   # a knot at each corner
    cut(im, 1); q = im.load()
    for a, b in ((1, 1), (22, 1), (1, 22), (22, 22)): q[a, b] = seam
    save(im, name)
# boro: a panel's rows are pieces of different dye, like a mended coat
patch('patch', H('233b63'), mix(H('233b63'), COT, .52))
patch('patch2', H('2b4a73'), mix(H('2b4a73'), COT, .52))
patch('patch3', H('27426b'), mix(H('27426b'), COT, .52))
patch('patch4', H('30507a'), mix(H('30507a'), COT, .5))
patch('patch_on', H('f3ead3'), KAKI, light=H('fffaee'), dark=H('d8c8a3'))       # chosen / worn: undyed cotton, persimmon thread
patch('patch_gold', H('2b3a63'), UKON, light=mix(H('2b3a63'), UKON, .35))       # offers, ready to collect
patch('patch_dim', H('192a48'), mix(H('192a48'), COT, .22), light=H('213657'))  # not yet open
patch('patch_dark', H('111d33'), mix(H('111d33'), COT, .3), light=H('1c2c4a'))  # wells and stages

# ---- buttons: 16x18, slice 6 5 8 5. face, lit top edge, a lip below; a stitched line on the face of the big ones
def btn(name, c, txt=None):
    lt, lip, lip2 = mix(c, COT, .42), mix(c, INK, .34), mix(c, INK, .52)
    im = new(16, 18); p = im.load()
    for y in range(17):
        for x in range(16): p[x, y] = c
    for x in range(16): p[x, 0] = INK; p[x, 17] = INK
    for y in range(18): p[0, y] = INK; p[15, y] = INK
    for x in range(1, 15): p[x, 1] = lt; p[x, 14] = lip; p[x, 15] = lip; p[x, 16] = lip2
    for y in range(2, 14): p[1, y] = mix(c, COT, .16); p[14, y] = mix(c, INK, .12)
    cut(im, 2); p = im.load()
    for a, b in ((1, 1), (14, 1), (1, 16), (14, 16)): p[a, b] = INK
    save(im, 'btn_' + name)
    dn = new(16, 18); q = dn.load()   # pressed: two pixels lower, the lip gone
    for y in range(18):
        for x in range(16):
            if y >= 2: q[x, y] = p[x, y - 2] if y < 15 else (0, 0, 0, 0)
    for y in range(15, 18):
        for x in range(16): q[x, y] = p[x, y] if y > 15 else mix(c, INK, .2) if 0 < x < 15 else INK
    for x in range(1, 15): q[x, 3] = mix(c, INK, .16)
    save(dn, 'btn_' + name + '_dn')
for n, c in dict(kaki=KAKI, gold=UKON, green=MATCHA, blue=ASAGI, purple=FUJI, red=AKANE, cloth=H('3b5d8a'), off=H('48556b')).items(): btn(n, c)

# ---- wallet chip and small tag: 12x12, slice 4
def chip(name, face, edge, a=235):
    im = new(12, 12, face[:3] + (a,)); ring(im, 0, INK[:3] + (a,)); ring(im, 1, edge[:3] + (a,)); p = im.load()
    for x in range(1, 11): p[x, 10] = mix(face, INK, .5)[:3] + (a,)
    cut(im, 1); q = im.load()
    for u, v in ((1, 1), (10, 1), (1, 10), (10, 10)): q[u, v] = INK[:3] + (a,)
    save(im, name)
chip('chip', H('14213a'), H('2f4a72')); chip('chip_hot', H('5a1f2f'), AKANE); chip('tag', KAKI, mix(KAKI, COT, .4), 255); chip('tag_gold', UKON, mix(UKON, COT, .5), 255); chip('tag_red', AKANE, mix(AKANE, COT, .35), 255); chip('tag_green', MATCHA, mix(MATCHA, COT, .4), 255); chip('tag_cloth', N3, mix(N3, COT, .3), 255)

# ---- bars: the trough (10x8, slice 3) and a braided cord that fills it (tiles sideways, 8 wide)
im = new(10, 8, H('0f1a2f')); ring(im, 0, INK); p = im.load()
for x in range(1, 9): p[x, 1] = H('0a1220'); p[x, 6] = H('22365a')
cut(im, 1); save(im, 'trough')
def cord(name, c, h=6):
    im = new(8, h); p = im.load(); d, l, ll = mix(c, INK, .34), mix(c, COT, .3), mix(c, COT, .62)
    for y in range(h):
        for x in range(8):
            k = (x + (y if y < h / 2 else h - 1 - y) * 1) % 4 if True else 0
            p[x, y] = ll if k == 0 and 0 < y < h - 1 else l if k == 1 and 0 < y < h - 1 else c
        if y == h - 1:
            for x in range(8): p[x, y] = d
        if y == 0:
            for x in range(8): p[x, y] = l
    save(im, 'cord_' + name)
for n, c in dict(kaki=KAKI, gold=UKON, green=MATCHA, red=AKANE, blue=ASAGI, purple=FUJI).items(): cord(n, c)

# ---- the stage as sewing: thread not yet sewn, sewn, and the knots of the four steps (9x9)
for n, c, sh in (('thread_off', mix(N3, COT, .22), T), ('thread_on', KAKI, mix(KAKI, INK, .45))):
    im = new(8, 4); p = im.load()
    for x in range(5): p[x, 1] = mix(c, COT, .35) if n == 'thread_on' else c; p[x, 2] = c
    if sh != T:
        for x in range(5): p[x, 3] = sh
    save(im, n)
def knot(name, c, hole=None):
    rows = ['..###..', '.#ooo#.', '#oooo-#', '#oooo-#', '#ooo--#', '.#---#.', '..###..']; im = new(9, 9); p = im.load()
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch == '#': p[x + 1, y + 1] = INK
            if ch == 'o': p[x + 1, y + 1] = c
            if ch == '-': p[x + 1, y + 1] = mix(c, INK, .3)
    p[3, 3] = mix(c, COT, .7); p[4, 2] = mix(c, COT, .45)
    save(im, name)
knot('knot_off', H('3a527a')); knot('knot_on', KAKI); knot('knot_now', COT)

# ---- the pole a curtain hangs from (6 high; ends 5 wide, middle tiles 8) and the loops of the curtain (8 wide, 8 high)
WOOD, WOODL, WOODD = H('8a5a3a'), H('c08a55'), H('583723')
im = new(18, 8); p = im.load()
for x in range(18):
    for y in range(1, 7): p[x, y] = WOODL if y == 2 else WOOD if y < 5 else WOODD
    p[x, 0] = p[x, 7] = INK
for x in (0, 17):
    for y in range(8): p[x, y] = INK
for x in (1, 2, 3, 14, 15, 16):   # brass caps
    for y in range(1, 7): p[x, y] = mix(UKON, COT, .4) if y == 2 else UKON if y < 5 else mix(UKON, INK, .4)
for x in (4, 13):
    for y in range(1, 7): p[x, y] = WOODD
cut(im, 1); save(im, 'pole')

# ---- omamori: the hanging pouch of an event button (22x26: cord on top, brocade body); one per colour
def pouch(name, c):
    im = new(22, 27); p = im.load(); l, d = mix(c, COT, .3), mix(c, INK, .32)
    body = lambda x, y: 5 <= y <= 25 and (2 if y > 8 else 2 + (9 - y)) <= x <= (19 if y > 8 else 19 - (9 - y))
    for y in range(27):
        for x in range(22):
            if not body(x, y): continue
            edge = not (body(x - 1, y) and body(x + 1, y) and body(x, y - 1) and body(x, y + 1))
            p[x, y] = INK if edge else (l if y == 6 or not body(x - 2, y) and y > 6 else d if y >= 24 or not body(x + 2, y) else c)
    # brocade: a faint lattice in the cloth
    for y in range(8, 24):
        for x in range(4, 18):
            if p[x, y] == c and ((x + y) % 6 == 0 or (x - y) % 6 == 0): p[x, y] = mix(c, COT, .1)
    # white cord: two loops and the knot
    for x, y in ((10, 0), (11, 0), (9, 1), (12, 1), (9, 2), (12, 2), (10, 3), (11, 3), (8, 4), (9, 4), (12, 4), (13, 4), (7, 5), (14, 5), (8, 6), (9, 6), (12, 6), (13, 6)): p[x, y] = COT
    for x in (10, 11):
        for y in (4, 5): p[x, y] = mix(COT, KAKI, .25)
    for x, y in ((10, 6), (11, 6), (10, 7), (11, 7)): p[x, y] = COT2
    save(im, 'pouch_' + name)
for n, c in dict(red=H('c8404a'), purple=H('7a5fb8'), gold=H('d99a2b'), green=H('5f9440'), blue=H('2f86a3'), cloth=H('31517e')).items(): pouch(n, c)

# ---- sashiko: running stitches on dyed cloth, one tile each. The see-through is in the picture (a cool white that looks
# like cotton thread blended into indigo): a blend mode in the CSS costs an extra pass and killed the emulator's graphics
S = (224, 244, 255, 61)
def tile(name, w, h, segs, on=3, gap=2):
    im = new(w, h); p = im.load()
    for x0, y0, x1, y1 in segs:
        n = max(abs(x1 - x0), abs(y1 - y0))
        for i in range(n):
            if i % (on + gap) < on: p[round(x0 + (x1 - x0) * i / n) % w, round(y0 + (y1 - y0) * i / n) % h] = S
    save(im, name)
# hemp leaf (asanoha): six-pointed leaves on a 32x18 half-drop grid
a = 32; b = 18
tile('sashiko_leaf', a, b * 2, [s for (cx, cy) in ((0, 0), (16, 18)) for s in ((cx, cy, cx + 16, cy + 9), (cx, cy, cx + 16, cy - 9), (cx, cy, cx, cy + 18), (cx, cy, cx + 5, cy + 9), (cx + 5, cy + 9, cx, cy + 18), (cx + 5, cy + 9, cx + 16, cy + 9), (cx, cy, cx - 5, cy + 9), (cx - 5, cy + 9, cx, cy + 18), (cx - 5, cy + 9, cx - 16, cy + 9), (cx, cy, cx + 10, cy), (cx, cy, cx - 10, cy), (cx + 10, cy, cx + 16, cy + 9), (cx + 10, cy, cx + 16, cy - 9), (cx - 10, cy, cx - 16, cy + 9), (cx - 10, cy, cx - 16, cy - 9))], 2, 2)
# mountains (yamagata), crosses (jūji)
tile('sashiko_peak', 16, 10, [(0, 8, 8, 0), (8, 0, 16, 8)], 3, 1)
im = new(12, 12); p = im.load()
for cx, cy in ((3, 3), (9, 9)):
    for k in (-1, 0, 1): p[cx + k, cy] = S; p[cx, cy + k] = S
save(im, 'sashiko_cross')
# waves (seigaiha), three arcs in each scale
im = new(24, 12); p = im.load()
for cy, off in ((12, 0), (6, 12), (18, 12)):
    for cx in (off, off + 24, off - 24):
        for r in (11, 7, 3):
            for t in range(0, 180, 4):
                x, y = cx + r * math.cos(math.radians(t)), cy - r * math.sin(math.radians(t)) * .98
                if 0 <= round(x) < 24 and 0 <= round(y) < 12 and (t // 8) % 4 != 3:
                    # scales in front hide the ones behind
                    if any(math.hypot(round(x) - (fx), round(y) - fy) < 11.4 for fy, fo in ((12, 0), (6, 12), (18, 12)) if fy > cy for fx in (fo, fo + 24, fo - 24)): continue
                    p[round(x), round(y)] = S
save(im, 'sashiko_wave')
# weave: the cloth itself, two threads apart in tone
im = new(8, 8); p = im.load()
for y in range(8):
    for x in range(8):
        k = (x * 3 + y * 5) % 8
        if k in (0, 5): p[x, y] = (255, 255, 255, 13)
        elif k == 3: p[x, y] = (0, 0, 0, 26)
save(im, 'weave')
# the loading curtain, ready dyed: cloth, weave, waves and a fold every 48 pixels in one opaque tile. Four layered patterns
# over the whole screen brought down an old software renderer (the CI emulator's) right at the start of the game
im = new(48, 24, mix(N1, N2, .55)); wv = Image.open(os.path.join(OUT, 'sashiko_wave.png')).convert('RGBA'); wc = Image.open(os.path.join(OUT, 'weave.png')).convert('RGBA')
for y in range(0, 24, 8):
    for x in range(0, 48, 8): im.alpha_composite(wc, (x, y))
for y in range(0, 24, 12):
    for x in range(0, 48, 24): im.alpha_composite(wv, (x, y))
p = im.load()
for y in range(24):
    for x, k in ((45, .1), (46, .3), (47, .16)): p[x, y] = mix(p[x, y], INK, k)
im = im.convert('RGB'); save(im, 'curtain')
# the same for the other large cloths: the menus' ground (crosses), the lamplit stages (waves), the boss curtain (red)
wcr = Image.open(os.path.join(OUT, 'sashiko_cross.png')).convert('RGBA')
for name, base, pat, weave in (('cloth_cross', N1, wcr, 1), ('cloth_wave', N1, wv, 0), ('cloth_red', H('571a2a'), wv, 1)):
    im = new(24, 24, base)
    for y in range(0, 24, 8):
        for x in range(0, 24, 8):
            if weave: im.alpha_composite(wc, (x, y))
    for y in range(0, 24, pat.height):
        for x in range(0, 24, pat.width): im.alpha_composite(pat, (x, y))
    im = im.convert('RGB'); save(im, name)
im = new(1, 6); p = im.load()   # its hem: a running stitch from top to bottom
for y in range(4): p[0, y] = COT[:3] + (140,)
save(im, 'hem')

# ---- hanko: the red seal over something done or worn (15x15)
im = new(15, 15); p = im.load()
for y in range(15):
    for x in range(15):
        if math.hypot(x - 7, y - 7) < 7.4: p[x, y] = AKANE
for r, row in enumerate(['.......', '......#', '.....##', '#...##.', '##.##..', '.###...', '..#....']):
    for c_, ch in enumerate(row):
        if ch == '#': p[c_ + 4, r + 4] = COT
save(im, 'seal')

# ---- the light behind a victory: stitches running outward (a picture, not a masked gradient: cheap on any phone)
im = new(168, 168); p = im.load()
for k in range(24):
    a = k * math.pi / 12
    for r in range(18, 82):
        if (r + (k % 2) * 4) % 9 > 5: continue
        x, y = 84 + r * math.cos(a), 84 + r * math.sin(a); al = int(210 * min(1, (r - 14) / 12) * max(0, 1 - (r - 40) / 44) if r > 40 else 210 * min(1, (r - 14) / 12))
        for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)) if r > 34 else ((0, 0),):
            q = (int(x) + dx, int(y) + dy)
            if 0 <= q[0] < 168 and 0 <= q[1] < 168 and al > p[q][3]: p[q] = (255, 255, 255, al)
save(im, 'rays')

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
light('lamp', 184, 84, UKON, .34); light('lamp_soul', 176, 92, H('cdbaf7'), .42); light('lamp_ice', 130, 100, H('92dcea'), .3)
light('spot_ice', 48, 30, H('92dcea'), .34); light('spot_gold', 48, 48, UKON, .5)

# ---- crest icons (tools/kit_icons.txt): cotton left white in the dye, a dark outline around each
PAL = {'#': COT, '+': mix(COT, N4, .45), 'o': KAKI, 'y': UKON, 'k': INK, 'a': N5}
name, rows = None, []
def crest():
    if not name: return
    w = max(map(len, rows)); im = new(w + 2, len(rows) + 2); p = im.load()
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch in PAL: p[x + 1, y + 1] = PAL[ch]
    q = im.copy().load()
    for y in range(im.height):
        for x in range(im.width):
            if q[x, y][3] == 0 and any(0 <= x + a < im.width and 0 <= y + b < im.height and q[x + a, y + b][3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): p[x, y] = INK
    save(im, 'i_' + name)
for line in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kit_icons.txt'), encoding='utf8').read().splitlines():
    if line.startswith('# '): continue
    if line.startswith('@'): crest(); name, rows = line[1:], []
    elif line: rows.append(line)
crest()
print(len(os.listdir(OUT)), 'parts in assets/ui/kit')

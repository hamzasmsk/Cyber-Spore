# The store's wide cover (1024x500): the red cloth of the icon is cut open from corner to corner; the field and a giant
# boss stand behind the cut, the captain in front of it, and the tail of his scarf carries the line of words.
# Drawn on a 256x125 grid, 4 pixels each, with the game's own sprites and letters.   py tools/build_feature.py [lang ...]
# Writes store/feature-graphic-1024x500.png (Turkish) and store/feature-graphic-1024x500-<lang>.png
import json, math, os, random, sys
from PIL import Image, ImageDraw
import build_icon as I
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); W, HH = 256, 125
RY = 84   # the top of the scarf's tail
H, mix, INK, COT, KAKI, UKON = I.H, I.mix, I.INK, I.COT, I.KAKI, I.UKON
RED = H('d5434d')
ATL = Image.open(os.path.join(G, 'assets', 'atlas.png')).convert('RGBA')
FR = json.loads(open(os.path.join(G, 'assets', 'atlas.js'), encoding='utf8').read()[len('window.ATLAS='):].rstrip().rstrip(';'))['frames']
WORDS = {
    'tr': ('Ninja takımını kur,', 'bossları ikiye biç!'), 'en': ('Build a ninja squad,', 'cut bosses in two!'), 'es': ('Reúne a tus ninjas,', '¡parte jefes en dos!'),
    'pt': ('Reúna seus ninjas,', 'corte chefes ao meio!'), 'de': ('Stell dein Team auf,', 'spalte Riesenbosse!'), 'fr': ('Réunis tes ninjas,', 'tranche les boss !'),
    'id': ('Kumpulkan ninjamu,', 'belah bos jadi dua!'), 'ru': ('Собери ниндзя,', 'руби боссов!'),
}
def spr(name, k=1, flip=False):
    x, y, w, h = FR[name]; im = ATL.crop((x, y, x + w, y + h)); im = im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im
    return im.resize((w * k, h * k), 0) if k > 1 else im
def paste(dst, im, x, y):
    lay = Image.new('RGBA', dst.size); lay.paste(im, (round(x), round(y))); dst.alpha_composite(lay)
FONT = {k: json.load(open(os.path.join(G, 'tools/font', f'letters-{k}.json'), encoding='utf8')) for k in ('bold', 'regular')}   # written by tools/build_font.js
def text_px(s, kind='bold', gap=1, lift=None):   # the lit pixels of a line of words; the baseline is y = 0 (lift(x): each letter up or down as a whole)
    px, x = set(), 0; F = FONT[kind]
    for ch in s:
        if ch == ' ': x += 3; continue
        if ch not in F: raise SystemExit(f'no letter for {ch!r}')
        w, on = F[ch]
        dy = round(lift(x + w / 2)) if lift else 0
        for i, up in on: px.add((x + i, -1 - up + dy))
        x += w + gap
    return px, x - gap

def cut_x(y):   # the cut runs from the top, right of the title, down to the left
    return 147 - (y / HH) * 34 + 3 * math.sin(y / HH * math.pi)
def field():
    rnd = random.Random(11); im = Image.new('RGBA', (W, HH)); g = 'forest'
    for ty in range(-1, HH // 16 + 2):
        for tx in range(0, W // 16 + 2):
            x, y = tx * 16 - 8, ty * 16 - 3; k = (x - 168) // 16
            n = 'pl' if k == 0 else 'pr' if k == 2 else 'pc' if k == 1 else ('fill' if rnd.random() < .6 else f'd{rnd.randint(1, 4)}')
            im.alpha_composite(spr(f't_{g}_{n}'), (max(0, x), max(0, y))) if x >= 0 and y >= 0 else paste(im, spr(f't_{g}_{n}'), x, y)
    def put(name, x, y, k=1, flip=False, sh=True):
        s = spr(name, k, flip)
        if sh: lay = Image.new('RGBA', im.size); w = s.width * .8; ImageDraw.Draw(lay).ellipse((x - w / 2, y - w / 7, x + w / 2, y + w / 7), fill=(11, 19, 34, 95)); im.alpha_composite(lay)
        paste(im, s, x - s.width // 2, y - s.height + 1)
    for n, x, y in (('d_big_green', 250, 44), ('d_tree_round', 132, 30), ('d_tree_light', 118, 66), ('d_big_green', 256, 98), ('d_flower_sun', 146, 52), ('d_bush1', 236, 60)): put(n, x, y)
    return im, put
def boss_cut(im):   # the boss, cut in two along the same line as the cloth, its halves sliding apart
    s = spr('b_TenguRed_0'); bx, by = 160, -15; a, b = Image.new('RGBA', im.size), Image.new('RGBA', im.size); pa, pb, q = a.load(), b.load(), s.load()
    for y in range(s.height):
        for x in range(s.width):
            if q[x, y][3]:
                side = (x - 41) * .46 + (y - 41) * .89 - 2   # above or below the slanting line
                X, Y = bx + x, by + y
                if side < 0: X -= 3; Y -= 3
                else: X += 4; Y += 3
                if 0 <= X < W and 0 <= Y < HH: (pa if side < 0 else pb)[X, Y] = q[x, y] if abs(side) > 1.1 else H('fff2b8')
    for part in (a, b): im.alpha_composite(part)
    return bx + 41, by + 41 + 2
def beam(im, x0, y0, x1, y1, wide):   # the blade's path: white, gold, orange, tapering to both ends
    L = math.hypot(x1 - x0, y1 - y0); n = int(L * 2); p = im.load(); ux, uy = (x1 - x0) / L, (y1 - y0) / L
    for col, k in ((KAKI, 1), (UKON, .68), (COT, .36)):
        for i in range(n + 1):
            t = i / n; w = wide * k * math.sin(math.pi * min(1, t * 1.08)) ** .8; cx, cy = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            for j in range(-int(w * 2) - 1, int(w * 2) + 2):
                if abs(j / 2) <= w:
                    x, y = round(cx - uy * j / 2), round(cy + ux * j / 2)
                    if 0 <= x < W and 0 <= y < HH: p[x, y] = col
def cloth_side():
    im = I.cloth(RED, W, HH); p = im.load(); rnd = random.Random(4)
    for y in range(HH):
        e = cut_x(y) + (rnd.random() - .5) * 1.6
        for x in range(W):
            if x > e: p[x, y] = (0, 0, 0, 0)
            elif x > e - 1.2: p[x, y] = INK
            elif x > e - 3.4: p[x, y] = mix(RED, COT, .42)      # the raw edge, turned over
            elif x > e - 5: p[x, y] = mix(RED, INK, .3)
    # loose threads at the cut
    for y in range(3, HH, 7):
        x = round(cut_x(y)); L = rnd.randint(2, 6)
        for k in range(L):
            X, Y = x + k, y + round(k * .5 + math.sin(k) * .4)
            if X < W and 0 <= Y < HH: p[X, Y] = mix(RED, COT, .3)
    # the seam: a running stitch inside the edge of the picture and along the cut
    def st(pts):
        for i, (x, y) in enumerate(pts):
            if i % 7 < 4 and 0 <= x < W and 0 <= y < HH: p[x, y] = COT
    st([(x, 4) for x in range(5, round(cut_x(4)) - 7)]); st([(x, HH - 5) for x in range(5, round(cut_x(HH - 5)) - 7)]); st([(4, y) for y in range(5, HH - 5)]); st([(round(cut_x(y)) - 8, y) for y in range(5, HH - 5)])
    return im
def ribbon(im, x0, x1, y, h):   # the scarf's tail from the captain's neck (x1) out to the left (x0), forked at the end
    S, SL, SD, SDD = KAKI, H('ffa35e'), H('b04f1c'), H('8a3a14'); lay = Image.new('RGBA', im.size); p = lay.load(); mid = h / 2
    for x in range(x0, x1):
        t = (x - x0) / (x1 - x0); wave = 2.2 * math.sin(x / 15 + .6) * (1 - t * .55); top = y + wave; H2 = h + (1 - t) * 1.5
        for k in range(int(H2) + 1):
            Y = round(top + k)
            if not 0 <= Y < HH: continue
            if x - x0 < 9 and abs(k - H2 / 2) < (9 - (x - x0)) * .62: continue   # the fork
            fold = math.sin(x / 15 + .6 + 1.2)
            p[x, Y] = SL if k <= 1 else SD if k >= H2 - 2 else (mix(S, SD, .35) if fold < -.82 and k > 3 else S)
    I.outline(lay, INK); sh = Image.new('RGBA', im.size); sp = sh.load()
    for yy in range(HH - 3):
        for x in range(W - 1):
            if p[x, yy][3]: sp[x + 1, yy + 3] = (11, 19, 34, 105)
    im.alpha_composite(sh); im.alpha_composite(lay); return lambda x: 2.2 * math.sin(x / 15 + .6) * (1 - (x - x0) / (x1 - x0) * .55)

def cover(lang):
    im, put = field()
    for n, x, y, f in (('m_Mushroom_d1', 150, 68, 0), ('m_Slime3_d0', 238, 78, 0), ('m_Slime3_d2', 142, 88, 1), ('m_Mushroom_d0', 246, 96, 1)): put(n, x, y, flip=bool(f))
    # evening on the field, deeper toward its far corner, so the boss, the blade and the captain stand out
    p = im.load()
    for y in range(HH):
        for x in range(W):
            k = .86 - .16 * max(0, (x - 190) / 66) - .1 * max(0, (y - 70) / 55); r, g, b, a = p[x, y]; p[x, y] = (round(r * k), round(g * k * .97), round(b * k + 10), a)
    bx, by = boss_cut(im)
    beam(im, bx - 60, by + 31, bx + 62, by - 32, 2.8)
    cs = cloth_side(); sh = Image.new('RGBA', im.size); sp, cp = sh.load(), cs.load()
    for y in range(HH):
        for x in range(W):
            if cp[x, y][3] and x + 3 < W: sp[x + 3, y] = (11, 19, 34, 110)
    im.alpha_composite(sh); im.alpha_composite(cs)
    # the captain, twice the size of the rest, his head over the cut
    fig = I.ninja(); keep = Image.new('RGBA', fig.size); fp, kp = fig.load(), keep.load()
    for y in range(64):
        for x in range(64):
            if fp[x, y][3] and not (x > 50 and y > 34): kp[x, y] = fp[x, y]      # his own tails give way to the long one
    big = keep.resize((128, 128), 0); cx, cy = 137, 27
    wave = ribbon(im, 9, 165, RY, 31)
    sh = Image.new('RGBA', im.size); sil = Image.new('RGBA', big.size, (11, 19, 34, 110)); lay = Image.new('RGBA', im.size); lay.paste(sil, (cx + 3, cy + 4), big.split()[3].point(lambda a: 110 if a else 0)); im.alpha_composite(lay)
    lay = Image.new('RGBA', im.size); lay.paste(big, (cx, cy), big); im.alpha_composite(lay)
    p = im.load()
    # the words on the scarf, riding its waves
    a, b = WORDS[lang]
    for s, dy in ((a, 13), (b, 26)):
        x0 = 21; px, w = text_px(s, lift=lambda x: wave(21 + x))
        if x0 + w > 146: raise SystemExit(f'{lang}: "{s}" is too long ({w})')
        for x, y in px: p[x0 + x, RY + dy + y] = INK
    # the title: twice the size, lit from above
    for s, base in (('SHURIKEN', 38), ('SQUAD', 66)):
        px, w = text_px(s); lit = set()
        for x, y in px: lit |= {(13 + 2 * x + i, base + 2 * y + j) for i in (0, 1) for j in (0, 1)}
        for x, y in lit:
            for i in (-1, 0, 1):
                for j in (-1, 0, 1, 2, 3):
                    if (x + i, y + j) not in lit: p[x + i, y + j] = INK
        for x, y in lit: r = (y - base + 16) / 16; p[x, y] = H('fffdf4') if r < .3 else H('ffe28f') if r < .68 else UKON
    st = I.outline(I.new(27, 27), INK); s2 = spr('p_BigShuriken_0'); st.alpha_composite(s2, (2, 2)); I.outline(st, INK); paste(im, st, 96, 47)
    return im
if __name__ == '__main__':
    for lang in sys.argv[1:] or WORDS:
        out = os.path.join(G, 'store', 'feature-graphic-1024x500.png' if lang == 'tr' else f'feature-graphic-1024x500-{lang}.png')
        cover(lang).resize((W * 4, HH * 4), 0).convert('RGB').save(out, optimize=True); print(lang, os.path.getsize(out))

# The store's wide cover (1024x500), in the world of the icon: red lacquer, a golden moon, the Sky Dragon before it and the
# captain before the dragon; the title in gold, the words on a band of night lacquer between two golden lines.
# Drawn on a 256x125 grid, 4 pixels each, with the game's own sprites and letters.   py tools/build_feature.py [lang ...]
# Writes store/feature-graphic-1024x500.png (Turkish) and store/feature-graphic-1024x500-<lang>.png
import json, math, os, sys
from PIL import Image, ImageDraw
import build_icon as I
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); W, HH = 256, 125
H, INK, COT, UKON = I.H, I.INK, I.COT, I.UKON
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
def text_px(s, kind='bold', gap=1):   # the lit pixels of a line of words; the baseline is y = 0
    px, x = set(), 0; F = FONT[kind]
    for ch in s:
        if ch == ' ': x += 3; continue
        if ch not in F: raise SystemExit(f'no letter for {ch!r}')
        w, on = F[ch]
        for i, up in on: px.add((x + i, -1 - up))
        x += w + gap
    return px, x - gap

MOON = (187, 47, 46)
def ground():   # red lacquer, the moon with its light, mist in gold
    im = Image.new('RGBA', (W, HH), H('8c1c2c')); p = im.load(); cx, cy, r = MOON; far = lambda x, y, d=0: math.hypot(x + .5 - cx - d, y + .5 - cy - d)
    for y in range(HH):
        for x in range(W):
            d = far(x, y)
            if d < r + 40: p[x, y] = H('942030')
            if d < r + 22: p[x, y] = H('9e2636')
            if d < r + 9: p[x, y] = H('b03040')
            if d < r: p[x, y] = H('d08a2c') if far(x, y, -5) > r + .3 else H('ffe28f') if far(x, y, 4) > r - .3 else UKON
    mist(im, ((-9, 44, 6, 7), (-9, 26, 12, 6), (238, 270, 22, 7), (246, 270, 28, 6), (-9, 58, 73, 6), (-9, 42, 78, 5)), H('741724'))
    return im
def mist(im, bars, fill):   # overlapping rounded bars, their outline in gold, lighter along the top
    p = im.load(); S = set()
    for x0, x1, y, b in bars:
        q = (b - 1) / 2
        for j in range(b): c = q - math.sqrt(max(0, q * q - (j - q) ** 2)); S |= {(x, y + j) for x in range(round(x0 + c), round(x1 - c) + 1)}
    for x, y in S:
        if 0 <= x < W and 0 <= y < HH: p[x, y] = H('ffd769') if (x, y - 1) not in S else H('b8741f') if (x, y + 1) not in S or (x - 1, y) not in S or (x + 1, y) not in S else fill
def shade(im, s, x, y, dx, dy, a=100):   # a hard shadow of a sprite
    sil = Image.new('RGBA', s.size, (11, 19, 34, a)); lay = Image.new('RGBA', im.size); lay.paste(sil, (x + dx, y + dy), s.split()[3].point(lambda v: a if v > 128 else 0)); im.alpha_composite(lay)

def cover(lang):
    im = ground(); dr, cap = spr('b_Ryu_0'), I.ninja(); lay = Image.new('RGBA', im.size)
    shade(im, dr, 122, 5, 3, 4, 90); paste(im, dr, 122, 5)
    # the band of words runs from edge to edge: the dragon sits on it, the captain stands before it
    ImageDraw.Draw(lay).rectangle((0, 86, W, HH), fill=H('1b1f2f')); p = lay.load()
    for x in range(W):
        for y, c in ((85, INK), (86, H('ffd769')), (87, H('b8741f')), (88, H('0f1220')), (89, H('0f1220')), (117, H('0f1220')), (118, H('ffd769')), (119, H('b8741f')), (120, INK)): p[x, y] = c
        for y in range(121, HH): p[x, y] = H('741724')
        for y in range(90, 93): p[x, y] = H('232943')
    im.alpha_composite(lay); mist(im, ((222, 270, 97, 6), (232, 270, 102, 6), (214, 240, 107, 5)), H('232943'))
    shade(im, cap, 157, 52, 2, 3, 120); paste(im, cap, 157, 52); p = im.load()
    a, b = WORDS[lang]
    for s, base in ((a, 101), (b, 113)):
        px, w = text_px(s)
        if 13 + w > 150: raise SystemExit(f'{lang}: "{s}" is too long ({w})')
        for x, y in px: p[13 + x, base + y] = COT
    # the title: twice the size, lit from above
    for s, base in (('SHURIKEN', 38), ('SQUAD', 66)):
        px, w = text_px(s); lit = set()
        for x, y in px: lit |= {(13 + 2 * x + i, base + 2 * y + j) for i in (0, 1) for j in (0, 1)}
        for x, y in lit:
            for i in (-1, 0, 1):
                for j in (-1, 0, 1, 2, 3):
                    if (x + i, y + j) not in lit: p[x + i, y + j] = INK
        for x, y in lit: r = (y - base + 16) / 16; p[x, y] = H('fffdf4') if r < .3 else H('ffe28f') if r < .68 else UKON
    st = I.outline(I.new(27, 27), INK); s2 = spr('p_BigShuriken_0'); st.alpha_composite(s2, (2, 2)); I.outline(st, INK); paste(im, st, 93, 47)
    return im
if __name__ == '__main__':
    for lang in sys.argv[1:] or WORDS:
        out = os.path.join(G, 'store', 'feature-graphic-1024x500.png' if lang == 'tr' else f'feature-graphic-1024x500-{lang}.png')
        cover(lang).resize((W * 4, HH * 4), 0).convert('RGB').save(out, optimize=True); print(lang, os.path.getsize(out))

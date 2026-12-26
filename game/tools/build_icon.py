# The app icon: the captain's face in his hood before a golden moon, on red lacquer (the colours of the loading screen).
# Drawn at 64x64 art pixels and enlarged with hard edges.   py tools/build_icon.py [preview.png]
# Writes store/icon-512.png, store/icon-1024.png, icon.png, the Android launcher icons and Android's start-up picture.
import math, os, sys
from PIL import Image, ImageDraw
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
H = lambda s, a=255: (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), a)
mix = lambda a, b, t: tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,)
INK, COT, UKON = H('0b1322'), H('f7f0dd'), H('f6bd3f')
N, TALL, UP = 64, 86, 2   # the picture; the captain's whole height; how far he stands above his first drawing
SKY, SKYL, SKYD, SKYDD = H('7cc0dc'), H('b9e6f2'), H('4a8fb4'), H('2f6388')   # the hood
def new(w=N, h=N, c=(0, 0, 0, 0)): return Image.new('RGBA', (w, h), c)
def outline(im, col, n=1):
    for _ in range(n):
        s = im.copy().load(); p = im.load()
        for y in range(im.height):
            for x in range(im.width):
                if s[x, y][3] == 0 and any(0 <= x + a < im.width and 0 <= y + b < im.height and s[x + a, y + b][3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): p[x, y] = col
    return im

def lacquer(w=N, h=N, ox=0, oy=0):   # red lacquer with a golden moon at the upper right and mist drawn in gold (ox, oy = where the 64x64 picture begins)
    im = new(w, h, H('8c1c2c')); p = im.load(); cx, cy, r = ox + 47, oy + 16, 24; far = lambda x, y, d=0: math.hypot(x + .5 - cx - d, y + .5 - cy - d)
    for y in range(h):
        for x in range(w):
            d = far(x, y)
            if d < r + 11: p[x, y] = H('9c2434')
            if d < r + 5.5: p[x, y] = H('b03040')
            if d < r: p[x, y] = H('d08a2c') if far(x, y, -3.4) > r + .3 else H('ffe28f') if far(x, y, 3) > r - .3 else UKON
    S = set()
    for x0, x1, y, b in ((ox + 50, w + 9, oy + 44, 6), (ox + 55, w + 9, oy + 49, 5), (-9, ox + 12, oy + 48, 6), (-9, ox + 8, oy + 53, 5)):
        q = (b - 1) / 2
        for j in range(b): c = q - math.sqrt(max(0, q * q - (j - q) ** 2)); S |= {(x, y + j) for x in range(round(x0 + c), round(x1 - c) + 1)}
    for x, y in S:
        if 0 <= x < w and 0 <= y < h: p[x, y] = H('ffd769') if (x, y - 1) not in S else H('b8741f') if (x, y + 1) not in S or (x - 1, y) not in S or (x + 1, y) not in S else H('741724')
    return im

def shoulders(im):   # the robe, crossed at the front; it runs on below the picture for the wider canvas of Android's icon
    b = new(*im.size); d = ImageDraw.Draw(b); q = b.load(); L, M, D, X = H('4a5580'), H('39436a'), H('2a3150'), H('1b1f33')
    d.polygon([(13, 54), (8, 57), (4, 61), (2, 67), (-2, im.height), (62, im.height), (58, 67), (56, 61), (52, 57), (47, 54)], fill=M)
    for y in range(im.height):
        for x in range(im.width):
            if not q[x, y][3]: continue
            if x > 45 + (y - 54) * .35: q[x, y] = D
            elif x < 12 and y < 70 and (not q[x, y - 1][3] or not q[x, y - 2][3]): q[x, y] = L
    for k in range(im.height - 58):
        for t in range(3):
            if 19 + k + t < 33: q[19 + k + t, 58 + k] = X
            if 41 - k + t > 30: q[41 - k + t, 58 + k] = X
    im.alpha_composite(outline(b, INK))
def ninja():
    im = new(N, TALL); d = ImageDraw.Draw(im); p = im.load(); shoulders(im)
    S, SL, SD = H('ee7a33'), H('ffa35e'), H('b04f1c')
    # the hood
    head = new(); h = ImageDraw.Draw(head)
    h.ellipse((9, 9, 51, 51), fill=SKY); h.rectangle((9, 28, 51, 34), fill=SKY)
    q = head.load()
    for y in range(N):
        for x in range(N):
            if q[x, y][3]:
                k = math.hypot(x - 23, y - 17)
                if k < 9 and y < 24: q[x, y] = SKYL
                if math.hypot(x - 24, y - 25) > 24.5: q[x, y] = SKYD
                if math.hypot(x - 23, y - 23) > 28.5: q[x, y] = SKYDD
    for x, y in ((18, 11), (19, 11), (20, 11), (17, 12), (18, 12), (19, 12), (20, 12), (21, 12), (16, 13), (17, 13), (18, 13), (19, 13)): q[x, y] = COT   # shine
    outline(head, INK, 2); im.alpha_composite(head)
    # the brow band: gold with a stitched edge
    band = new(); b = ImageDraw.Draw(band)
    for x in range(9, 52):
        y = 21 + round(((x - 30) / 21) ** 2 * -2.2)
        for k in range(6): band.putpixel((x, y + k), H('ffe28f') if k == 0 else UKON if k < 4 else H('c98a2e'))
        if x % 5 < 3: band.putpixel((x, y + 2), H('8a5a12'))
    im.alpha_composite(band)
    # the opening: skin, two eyes that mean it
    f = new(); g = ImageDraw.Draw(f)
    g.rounded_rectangle((13, 28, 47, 39), 5, fill=H('f0c08f')); g.rectangle((13, 28, 47, 29), fill=H('b97e58')); outline(f, INK); im.alpha_composite(f)
    for ex, m in ((16, 1), (34, -1)):
        d.rectangle((ex, 30, ex + 10, 37), fill=COT); d.rectangle((ex, 30, ex + 10, 30), fill=INK)
        px = ex + (5 if m == 1 else 1); d.rectangle((px, 31, px + 4, 37), fill=INK); d.rectangle((px + 1, 32, px + 2, 33), fill=COT)
        d.rectangle((ex, 37, ex + 10, 38), fill=H('f0c08f')); d.rectangle((px, 36, px + 4, 36), fill=INK)
        for i in range(12):   # brows, slanting to the middle
            yb = 27 + (i // 3 if m == 1 else (11 - i) // 3); d.rectangle((ex - 1 + i, yb, ex - 1 + i, yb + 1), fill=INK)
    # folds of the mask
    for x0, y0, x1, y1, c in ((17, 44, 27, 46, SKYDD), (33, 46, 44, 43, SKYDD), (22, 48, 38, 48, SKYD)): d.line((x0, y0, x1, y1), fill=c)
    # the scarf round the neck
    n = new(N, TALL); s = ImageDraw.Draw(n)
    s.rounded_rectangle((11, 48, 49, 57), 5, fill=S); s.rectangle((14, 49, 46, 50), fill=SL); s.rectangle((13, 55, 47, 57), fill=SD)
    for x in (20, 21, 30, 31, 39): s.line((x, 51, x - 2, 54), fill=SD)
    outline(n, INK, 1); im.alpha_composite(n)
    return im
def star():   # a thrown blade
    rows = ['....#....', '....##...', '...###...', '...###...', '.######..', '###.#####', '..######.', '...###...', '...###...', '...##....', '....#....']
    im = new(13, 14); p = im.load()
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c == '#': p[x + 2, y + 1] = COT if x <= y - 1 or y < 4 else H('b9c6d6')
    return outline(im, INK)
def stand(im, x, y):   # the captain with his shadow
    fig = ninja(); sh = new(*fig.size); sh.paste((11, 19, 34, 90), (0, 0), fig.split()[3].point(lambda a: 255 if a else 0)); lay = new(*im.size); lay.paste(sh, (x + 1, y + 2)); im.alpha_composite(lay)
    lay = new(*im.size); lay.paste(fig, (x, y)); im.alpha_composite(lay); return im
def icon(): im = stand(lacquer(), 0, -UP); im.alpha_composite(star(), (3, 2)); return im
# Android: an adaptive icon is a 108 dp canvas of which a 72 dp shape is seen. The figure stands with its head in the
# middle of that shape; the lacquer behind it fills the canvas. The monochrome layer is for themed icons (Android 13+)
# (no blade beside the head here: a round shape would cut it off)
C, AT, GAPS = 92, (15, 14), (INK, H('c98a2e'), H('8a5a12'), H('b04f1c'))   # canvas in art pixels: 64 of them are seen 75 dp wide
def layers():
    fg = stand(new(C, C), *AT); mono = new(C, C); mp, gp = mono.load(), fg.load()
    for y in range(C):
        for x in range(C):
            q = gp[x, y]
            if q[3] == 255 and q not in GAPS and not (AT[1] + 28 <= y <= AT[1] + 39 and AT[0] + 13 <= x <= AT[0] + 47 and q != COT): mp[x, y] = (255, 255, 255, 255)
    return fg, lacquer(C, C, *AT), mono
def seen(im): return im.resize((C * 12, C * 12), 0).crop((184, 184, C * 12 - 184, C * 12 - 184))   # what a round shape leaves of a layer
def main():
    if len(sys.argv) > 1:   # how it looks on a phone, on a light and on a dark ground: square, round, themed
        ic = icon(); fg, bg, mono = layers(); whole = bg.copy(); whole.alpha_composite(fg); th = new(C, C, H('2b3550')); th.paste(H('b9c8f0'), (0, 0), mono)
        out = Image.new('RGB', (1120, 276), (255, 255, 255)); d = ImageDraw.Draw(out); d.rectangle((700, 0, 1120, 276), fill=(32, 33, 36)); out.paste(ic.resize((256, 256), 0).convert('RGB'), (10, 10))
        for x in (290, 720):
            for i, (im, rad) in enumerate(((ic.resize((768, 768), 0), .2), (seen(whole), .5), (seen(th), .5))):
                for k, y in ((108, 14), (48, 150)):
                    m = Image.new('L', (k * 4, k * 4), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, k * 4 - 1, k * 4 - 1), int(k * 4 * rad), fill=255); out.paste(im.resize((k, k), Image.LANCZOS).convert('RGB'), (x + i * 128, y), m.resize((k, k), Image.LANCZOS))
        out.save(sys.argv[1]); sys.exit()
    full = icon()
    for n, path in ((8, 'store/icon-512.png'), (16, 'store/icon-1024.png'), (8, 'icon.png')): full.resize((N * n, N * n), 0).convert('RGB').save(os.path.join(G, path), optimize=True)
    RES = os.path.join(G, 'android/app/src/main/res'); fg, bg, mono = layers(); whole = bg.copy(); whole.alpha_composite(fg)
    for d, k in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
        o = os.path.join(RES, 'mipmap-' + d); s = round(108 * k); big = lambda im: im.resize((C * 12, C * 12), 0).resize((s, s), Image.LANCZOS)
        big(fg).save(os.path.join(o, 'ic_launcher_foreground.png'), optimize=True); big(bg).convert('RGB').save(os.path.join(o, 'ic_launcher_background.png'), optimize=True); big(mono).save(os.path.join(o, 'ic_launcher_monochrome.png'), optimize=True)
        q = round(48 * k)   # older Androids: a ready-made square and round icon
        for name, t, r in (('ic_launcher', full.resize((N * 12, N * 12), 0), .2), ('ic_launcher_round', seen(whole), .5)):
            m = Image.new('L', t.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, t.width - 1, t.height - 1), int(t.width * r), fill=255); t = t.copy(); t.putalpha(m); t.resize((q, q), Image.LANCZOS).save(os.path.join(o, name + '.png'), optimize=True)
    # the picture Android shows before the game's own loading screen: it cuts its own shape out of it, as out of an icon,
    # and shows it 288 dp wide, so it gets whole big pixels instead of a small layer blown up
    o = os.path.join(RES, 'drawable-nodpi'); os.makedirs(o, exist_ok=True); whole.resize((C * 12, C * 12), 0).convert('RGB').quantize(64, dither=0).save(os.path.join(o, 'start_icon.png'), optimize=True)
    XML = '''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
'''
    for n in ('ic_launcher', 'ic_launcher_round'): open(os.path.join(RES, 'mipmap-anydpi-v26', n + '.xml'), 'w', newline='\n').write(XML)
    print('icons written')

if __name__ == '__main__': main()

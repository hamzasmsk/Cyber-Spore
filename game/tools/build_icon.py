# The app icon: the captain's face in his hood, the scarf in the wind, sewn on a patch of dyed cloth.
# Drawn at 64x64 art pixels and enlarged with hard edges.   py tools/build_icon.py [preview.png]
# Writes store/icon-512.png, store/icon-1024.png, icon.png and the Android launcher icons.
import math, os, sys
from PIL import Image, ImageDraw
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
H = lambda s, a=255: (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), a)
mix = lambda a, b, t: tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,)
INK, COT, KAKI, UKON = H('0b1322'), H('f7f0dd'), H('ee7a33'), H('f6bd3f')
N = 64
SKY, SKYL, SKYD, SKYDD = H('7cc0dc'), H('b9e6f2'), H('4a8fb4'), H('2f6388')   # the hood
def new(w=N, h=N, c=(0, 0, 0, 0)): return Image.new('RGBA', (w, h), c)
def outline(im, col, n=1):
    for _ in range(n):
        s = im.copy().load(); p = im.load()
        for y in range(im.height):
            for x in range(im.width):
                if s[x, y][3] == 0 and any(0 <= x + a < im.width and 0 <= y + b < im.height and s[x + a, y + b][3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): p[x, y] = col
    return im

def cloth(base, w=N, h=N):   # dyed cloth: waves in the weave, darker toward the edge
    im = new(w, h, base); p = im.load(); d = mix(base, INK, .13); l = mix(base, COT, .1)
    for y in range(h):
        for x in range(w):
            for cy, off in ((12, 0), (6, 8), (18, 8)):
                pass
    # seigaiha: rows of scales, 16 wide, 8 apart
    for row in range(-1, h // 8 + 3):
        cy = row * 8 + 8; off = 8 if row % 2 else 0
        for cx in range(-16 + off, w + 17, 16):
            for y in range(max(0, cy - 9), min(h, cy + 1)):
                for x in range(max(0, cx - 9), min(w, cx + 9)):
                    r = math.hypot(x + .5 - cx, y + .5 - cy)
                    if r < 8.6 and y + .5 <= cy: p[x, y] = d if 7.4 < r or 4.2 < r < 5.4 else base if r > 2 else l
    return im
def patch_stitch(im, col, inset=4, rad=11, on=4, gap=3):   # a running stitch along a rounded square
    p = im.load(); w = im.width; a, b = inset, w - 1 - inset; path = []
    for x in range(a + rad, b - rad): path.append((x, a))
    for t in range(0, 90, 4): path.append((round(b - rad + rad * math.sin(math.radians(t))), round(a + rad - rad * math.cos(math.radians(t)))))
    for y in range(a + rad, b - rad): path.append((b, y))
    for t in range(0, 90, 4): path.append((round(b - rad + rad * math.cos(math.radians(t))), round(b - rad + rad * math.sin(math.radians(t)))))
    for x in range(b - rad, a + rad, -1): path.append((x, b))
    for t in range(0, 90, 4): path.append((round(a + rad - rad * math.sin(math.radians(t))), round(b - rad + rad * math.cos(math.radians(t)))))
    for y in range(b - rad, a + rad, -1): path.append((a, y))
    for t in range(0, 90, 4): path.append((round(a + rad - rad * math.cos(math.radians(t))), round(a + rad - rad * math.sin(math.radians(t)))))
    q = []
    for c in path:
        if not q or q[-1] != c: q.append(c)
    for i, (x, y) in enumerate(q):
        if i % (on + gap) < on: p[x, y] = col
    return im

def ninja():
    im = new(); d = ImageDraw.Draw(im); p = im.load()
    # the scarf's two tails, streaming up to the right
    S, SL, SD = KAKI, H('ffa35e'), H('b04f1c')
    tails = new(); t = ImageDraw.Draw(tails)
    t.polygon([(40, 47), (49, 41), (57, 42), (63, 36), (63, 43), (57, 49), (50, 48), (43, 53)], fill=S); t.polygon([(40, 50), (48, 50), (55, 55), (62, 52), (62, 58), (54, 61), (46, 57), (40, 57)], fill=SD)
    t.line([(42, 48), (49, 43), (57, 44), (63, 38)], fill=SL); t.line([(42, 53), (48, 52), (55, 57), (61, 54)], fill=S)
    outline(tails, INK); im.alpha_composite(tails)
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
    for y in range(20, 28):
        for x in range(7, 54):
            if q[x, y][3] and q[x, y] != INK:
                yy = y - round(1.6 * math.sin((x - 8) / 44 * math.pi) * -1)
                p[x, y] = p[x, y]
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
    n = new(); s = ImageDraw.Draw(n)
    s.rounded_rectangle((11, 48, 49, 58), 5, fill=S); s.rectangle((14, 49, 46, 50), fill=SL); s.rectangle((13, 56, 47, 58), fill=SD)
    for x in (20, 21, 30, 31, 39): s.line((x, 51, x - 2, 55), fill=SD)
    outline(n, INK, 1); im.alpha_composite(n)
    return im
def star(k=1):   # a thrown blade at the upper right
    rows = ['....#....', '....##...', '...###...', '...###...', '.######..', '###.#####', '..#####..'.replace('..#####..', '..######.'), '...###...', '...###...', '...##....', '....#....']
    im = new(13, 14); p = im.load()
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c == '#': p[x + 2, y + 1] = COT if x <= y - 1 or y < 4 else H('b9c6d6')
    return outline(im, INK)
def icon(base, thread=COT):
    im = cloth(base); patch_stitch(im, thread)
    fig = ninja(); sh = new(); sp = sh.load(); fp = fig.load()
    for y in range(N):
        for x in range(N):
            if fp[x, y][3] and x + 1 < N and y + 2 < N: sp[x + 1, y + 2] = (11, 19, 34, 90)
    im.alpha_composite(sh); im.alpha_composite(fig); im.alpha_composite(star(), (49, 4)); return im
def main():
    if len(sys.argv) > 1:
        bases = ['1d3155', 'ee7a33', 'f6bd3f', 'd5434d', '3f9fb2', '8f74c9']; W = 6 * 270; out = Image.new('RGB', (W, 420), (255, 255, 255)); d = ImageDraw.Draw(out); d.rectangle((0, 290, W, 420), fill=(32, 33, 36))
        for i, b in enumerate(bases):
            ic = icon(H(b)); out.paste(ic.resize((256, 256), 0).convert('RGB'), (i * 270 + 7, 10)); m = Image.new('L', (96, 96), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, 95, 95), 19, fill=255)
            s = ic.resize((512, 512), 0).resize((96, 96), Image.LANCZOS).convert('RGB'); out.paste(s, (i * 270 + 20, 306), m); s2 = s.resize((48, 48), Image.LANCZOS); out.paste(s2, (i * 270 + 150, 330), m.resize((48, 48)))
        out.save(sys.argv[1]); sys.exit()

    BASE = H('d5434d')
    full = icon(BASE)
    for n, path in ((8, 'store/icon-512.png'), (16, 'store/icon-1024.png'), (8, 'icon.png')): full.resize((N * n, N * n), 0).convert('RGB').save(os.path.join(G, path), optimize=True)
    # Android: an adaptive icon is a 108 dp canvas of which a 72 dp shape is seen. The figure stands with its head in the
    # middle of that shape; the cloth behind it fills the canvas. The monochrome layer is for themed icons (Android 13+)
    RES = os.path.join(G, 'android/app/src/main/res'); C = 92                      # canvas in art pixels: 64 of them are seen 75 dp wide
    fig = ninja(); fp = fig.load(); fg = new(C, C); sh = new(); sp = sh.load()
    for y in range(N):
        for x in range(N):
            if fp[x, y][3] and x + 1 < N and y + 2 < N: sp[x + 1, y + 2] = (11, 19, 34, 90)
    at = (C // 2 - 31, C // 2 - 34); fg.alpha_composite(sh, at); fg.alpha_composite(fig, at); fg.alpha_composite(star(), (at[0] + 43, at[1] + 5))
    bg = cloth(BASE, C, C); mono = new(C, C); mp, gp = mono.load(), fg.load()
    for y in range(C):
        for x in range(C):
            r, g, b, a = gp[x, y]
            if a == 255 and (r, g, b) != INK[:3] and not (at[1] + 28 <= y <= at[1] + 39 and at[0] + 13 <= x <= at[0] + 47 and (r, g, b) != COT[:3]): mp[x, y] = (255, 255, 255, 255)
    for d, k in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
        o = os.path.join(RES, 'mipmap-' + d); s = round(108 * k); big = lambda im: im.resize((C * 12, C * 12), 0).resize((s, s), Image.LANCZOS)
        big(fg).save(os.path.join(o, 'ic_launcher_foreground.png'), optimize=True); big(bg).convert('RGB').save(os.path.join(o, 'ic_launcher_background.png'), optimize=True); big(mono).save(os.path.join(o, 'ic_launcher_monochrome.png'), optimize=True)
        q = round(48 * k); sm = full.resize((N * 12, N * 12), 0)   # older Androids: a ready-made square and round icon
        for name, r in (('ic_launcher', .2), ('ic_launcher_round', .5)):
            m = Image.new('L', sm.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, sm.width - 1, sm.height - 1), int(sm.width * r), fill=255); t = sm.copy(); t.putalpha(m); t.resize((q, q), Image.LANCZOS).save(os.path.join(o, name + '.png'), optimize=True)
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

# The covers for web game sites, from the key art of tools/keyart.py: the Sky Dragon behind the squad at dawn, and the name of
# the game over the clouds as the only words (CrazyGames' rule: no store marks, no frame, the same look in every size).
#   py tools/covers.py [folder]     writes cover-1920x1080.png, cover-800x1200.png, cover-800x800.png, cover-630x500.png
#                                   and cover-1080x1620.png, end-1080x1920.png: the first picture of the silent preview, the last of the short videos
# Everything lies on one grid of art pixels (4 screen pixels each, 2 in the itch cover) and is never scaled.
import os, sys
import numpy as np
from PIL import Image
import build_feature as BF
import keyart as K
from build_icon import INK
from figure import hx
H, B, swell = K.H, K.B, K.swell

def title(im, lines, k, thick):   # lines = [(words, x of the middle, baseline)]; k = art pixels for one pixel of a letter
    for s, cx, base in lines:
        px, w = BF.text_px(s); x0 = round(cx - w * k / 2); lit = np.zeros((im.height, im.width), bool)
        for x, y in px: lit[base + k * y:base + k * y + k, x0 + k * x:x0 + k * x + k] = True
        p = im.load(); edge = np.zeros_like(lit); r = range(-thick, thick + 1)
        for i in r:
            for j in range(-thick, thick + k + 1):
                if abs(i) + max(0, abs(j) if j < 0 else j - k) > thick + 1: continue   # the corners are cut, the foot is as deep as a letter's own pixel
                edge |= np.roll(np.roll(lit, i, 1), j, 0)
        ys, xs = np.nonzero(edge & ~lit)
        for x, y in zip(xs, ys): p[int(x), int(y)] = INK
        ys, xs = np.nonzero(lit)
        for x, y in zip(xs, ys): r_ = (y - base + 8 * k) / (8 * k); p[int(x), int(y)] = H('fffdf4') if r_ < .3 else H('ffe28f') if r_ < .68 else BF.UKON

def scene(w, h, L):   # keyart's scene with everything at heights of its own; up = how far the banks of cloud stand above those of the 270 high picture
    c, up = L['sun'], L['up']; im = K.heaven(w, h, (c[0], c[1], 62)); K.streak(im, L.get('streaks', ()), 'ffc9b0', 120)
    for name, x, y in L.get('isles', ()): K.put(im, K.piece(name), x, y, hx('f0a08c'), .2)
    air = im.copy(); K.put(im, K.bank(w, h, 3, swell(170 - up, (7, 38, L['wave']), (4, 15, 2)), 215 - up, 9, 13, K.FAR, .35), 0, 0)
    K.put(im, K.dragon(w, h, *L['head'], [dict(p=q, r0=a, r1=b, bias=-.06) for q, a, b in L['loops']]), 0, 0)
    for boss, beat, x, y in L.get('bosses', ()): K.put(im, boss(.1, beat).image(), x, y)
    K.put(im, K.bank(w, h, 9, swell(200 - up, (7, 41, 1.5 + L['wave']), (4, 17, 0)), 250 - up, 10, 15, K.MID, .35), 0, 0)
    for f, x, y in L['squad'][:-1]: K.put(im, f(), x, y)
    px, (f, x, y) = L.get('pole'), L['squad'][-1]
    if px: K.put(im, K.pole(w, h, px, 58 - up, 266 - up, px + 24, 192 - up, 0), 0, 0)
    K.put(im, f(), x, y)
    if px: im = K.glow(im, air, px + 25, 100 - up, 92); K.put(im, K.lantern(), px + 3, 66 - up); K.put(im, K.arm(w, h, (px - 1, 190 - up)), 0, 0)
    K.put(im, K.bank(w, h, 21, swell(227 - up, (6, 47, .6 + L['wave']), (3, 19, 1)), max(270 - up, h), 13, 20, K.NEAR, .45), 0, 0)
    K.petals(im, 8, w // 14, (8, 20, w - 8, h - 34), ('ffd6e2', 'ffb6cc', 'f48cae', 'fff0f4')); title(im, *L['title']); return im

WIDE = dict(K.WIDE, up=14, sun=(240, 84), head=(240, 68), streaks=((14, 96, 30, 3), (40, 130, 35, 3), (352, 460, 24, 3), (384, 486, 29, 4)), isles=(('pagoda', -6, 44), ('cherry', 384, 32)),
            loops=(([(296, 248), (302, 156), (334, 80), (390, 66), (420, 124), (404, 236)], 20, 15), ([(120, 248), (74, 164), (86, 84), (146, 54), (198, 84), (240, 96)], 19, 20)),
            bosses=((B.kyubi, 0, 40, 117), (B.raijin, 1, 358, 94)), squad=((K.sifa, 104, 122), (K.poyraz, 306, 117), (K.ayaz, 156, 112), (K.captain, 208, 108)), title=([('SHURIKEN SQUAD', 240, 256)], 4, 2))
SIDE = lambda x, y: (([(x + 62, y + 176), (x + 72, y + 92), (x + 96, y + 22), (x + 128, y + 26), (x + 134, y + 96), (x + 122, y + 184)], 18, 14), ([(x - 108, y + 184), (x - 132, y + 100), (x - 122, y + 22), (x - 76, y - 8), (x - 34, y + 18), (x, y + 28)], 18, 19))
TALL = dict(up=-6, wave=.9, sun=(100, 92), head=(100, 76), streaks=((-9, 44, 22, 3), (6, 62, 27, 3), (150, 214, 18, 3)), loops=SIDE(100, 76), squad=((K.ayaz, -2, 141), (K.poyraz, 139, 143), (K.captain, 70, 132)), title=([('SHURIKEN', 100, 262), ('SQUAD', 100, 292)], 3, 2))
CUBE = dict(up=48, wave=.9, sun=(100, 76), head=(100, 62), streaks=((-9, 40, 14, 3), (156, 214, 12, 3)), loops=SIDE(100, 62), squad=((K.ayaz, -1, 92), (K.poyraz, 139, 92), (K.captain, 70, 90)), title=([('SHURIKEN SQUAD', 100, 193)], 2, 2))
ITCH = dict(up=16, wave=.4, sun=(157, 80), head=(157, 64), streaks=((-9, 58, 22, 3), (12, 84, 27, 3), (236, 330, 18, 3)), isles=(),
            loops=(([(214, 246), (219, 156), (243, 82), (286, 70), (308, 130), (298, 240)], 19, 15), ([(38, 246), (6, 164), (18, 84), (70, 52), (118, 82), (157, 92)], 19, 20)),
            squad=((K.sifa, 22, 120), (K.poyraz, 232, 116), (K.ayaz, 74, 111), (K.captain, 126, 106)), pole=203, title=([('SHURIKEN SQUAD', 157, 240)], 3, 2))
# the last picture of the short videos (tools/clips.js): what matters stays clear of the buttons those apps lay over the top, the foot and the right side
END = dict(up=-28, wave=.9, sun=(135, 118), head=(133, 100), streaks=((-9, 40, 44, 3), (4, 58, 49, 3), (214, 280, 38, 3)), pole=181,
           loops=(([(196, 290), (200, 198), (224, 120), (258, 114), (276, 164), (268, 278)], 18, 15), ([(24, 290), (-2, 200), (12, 120), (58, 88), (100, 118), (133, 128)], 19, 20)),
           squad=((K.sifa, 4, 164), (K.poyraz, 197, 160), (K.ayaz, 54, 155), (K.captain, 104, 151)), title=([('SHURIKEN', 135, 303), ('SQUAD', 135, 341)], 4, 2))
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(K.G, 'store', 'covers'); os.makedirs(out, exist_ok=True)
    for name, w, h, L, k in (('1920x1080', 480, 270, WIDE, 4), ('800x1200', 200, 300, TALL, 4), ('800x800', 200, 200, CUBE, 4), ('630x500', 315, 250, ITCH, 2), ('1080x1620', 270, 405, END, 4), ('1080x1920', 270, 480, END, 4)):
        im = scene(w, h, L); f = os.path.join(out, f"{'end' if h == 480 else 'cover'}-{name}.png"); im.resize((w * k, h * k), 0).convert('RGB').save(f, optimize=True); print(name, os.path.getsize(f))

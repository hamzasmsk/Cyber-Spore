# Puts the monsters (tools/monsters.py) and bosses (tools/build_bosses.py) of the later regions, the captain's new costumes (tools/tailor.py)
# and shots (tools/attacks.py) at the foot of assets/atlas.png, and a portrait of each (38 x 38 art pixels, shown three times as large) in assets/ui/.
#   py tools/build_creatures.py            run it again after changing a drawing; the rest of the atlas is not touched
import json, os, sys
import numpy as np
from PIL import Image
import attacks, monsters, tailor, build_bosses as bosses
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); UI = os.path.join(G, 'assets', 'ui'); INK = (0x14, 0x1b, 0x1b, 255)
FACE = {'Daruma': (30, 24), 'Kyubi': (42, 36), 'Heike': (45, 37), 'Kraken': (48, 38), 'Nekomata': (42, 31), 'Hortlak': (39, 36), 'Orochi': (52, 24), 'Lotus': (47, 41), 'Ryu': (66, 40), 'Raiden': (53, 37)}   # where to look at a boss


# two older monsters that melted into their dark ground: old colour -> lighter one (a second run finds none of the old ones left)
LIFT = {'Beast2': {'5f7160': 'a29cb0', '4e484a': '6a627c'}, 'SpiderRed': {'5f7160': '93b08c', '4e484a': '667a68'}}


# the two slimes were drawn with a shadow of their own, a hard slab under the one the game draws: its colour
SLAB = {'Slime3': (0x4a, 0x52, 0x70), 'Slime': (0x4e, 0x48, 0x4a)}


def unslab(im, col):   # between the outlines it becomes the shade of the body or the outline's missing foot, outside it goes (a second run finds nothing left)
    a = np.array(im.convert('RGBA')); q = a.copy(); s = (a[..., :3] == col).all(-1) & (a[..., 3] > 0); ink = (a[..., :3] == INK[:3]).all(-1) & (a[..., 3] > 0)
    for y, x in zip(*np.nonzero(s)):
        inside = ink[y, :x].any() and ink[y, x + 1:].any()
        q[y, x] = (0x54, 0x87, 0x89, 255) if inside and ink[y + 1:, x].any() else INK if inside else (0, 0, 0, 0)
    return Image.fromarray(q, 'RGBA')


def lift(im, m):
    a = np.array(im.convert('RGBA')); q = a.copy()
    for o, n in m.items(): q[(a[..., :3] == [int(o[i:i + 2], 16) for i in (0, 2, 4)]).all(-1), :3] = [int(n[i:i + 2], 16) for i in (0, 2, 4)]
    return Image.fromarray(q, 'RGBA')


def twice(im):   # twice as large with the corners rounded (the EPX rule), for the portraits of small monsters
    a = np.asarray(im.convert('RGBA')).astype(np.int64); v = a[..., 0] << 24 | a[..., 1] << 16 | a[..., 2] << 8 | a[..., 3]; p = np.pad(v, 1, mode='edge'); c, t, b, l, r = p[1:-1, 1:-1], p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]
    h, w = c.shape; o = np.zeros((h * 2, w * 2), np.int64)
    o[0::2, 0::2] = np.where((l == t) & (l != b) & (t != r), t, c); o[0::2, 1::2] = np.where((t == r) & (t != l) & (r != b), r, c); o[1::2, 0::2] = np.where((l == b) & (l != t) & (b != r), l, c); o[1::2, 1::2] = np.where((b == r) & (b != l) & (r != t), r, c)
    return Image.fromarray(np.dstack([(o >> k) & 255 for k in (24, 16, 8, 0)]).astype(np.uint8), 'RGBA')


def portrait(im): return im.convert('RGB').resize((114, 114), 0).quantize(64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)


def main():
    pic = {}; anim = {}
    for n in monsters.MON:
        q = monsters.pictures(n); [pic.__setitem__(f'm_{n}_{k}', im) for k, im in q.items()]; f = twice(q['d0']); f = f.crop(f.getbbox()); bg = Image.new('RGBA', (38, 38), INK); bg.alpha_composite(f, ((38 - f.width) // 2, max(0, 38 - f.height - (3 if f.height < 35 else 0))) if f.width <= 38 else (0, 2), ((f.width - 38) // 2 if f.width > 38 else 0, 0, min(f.width, (f.width + 38) // 2), f.height)); portrait(bg).save(os.path.join(UI, f'mon_{n}.png'), optimize=True)
    for n in bosses.BOSSES:
        fr = bosses.frames(n); [pic.__setitem__(f'b_{n}_{i}', im) for i, im in enumerate(fr[:6])]; [pic.__setitem__(f'b_{n}_t{i}', im) for i, im in enumerate(fr[6:])]; anim[f'b_{n}'] = 6
        x, y = FACE[n]; bg = Image.new('RGBA', (38, 38), INK); bg.alpha_composite(fr[0].crop((x - 19, y - 19, x + 19, y + 19))); portrait(bg).save(os.path.join(UI, f'boss_{n}.png'), optimize=True)
    for n in (*tailor.HEADS, *tailor.TEAM):   # new costumes for the captain: every pose, and a face for the menus
        q = tailor.frames(n); [pic.__setitem__(f'h_{n}_{k}', im) for k, im in q.items()]; f = twice(q['d0']); f = f.crop(f.getbbox()); bg = Image.new('RGBA', (38, 38), INK); bg.alpha_composite(f, ((38 - f.width) // 2, 2 if f.height > 33 else 38 - f.height - 2), (0, 0, f.width, min(f.height, 36))); portrait(bg).save(os.path.join(UI, f'face_{n}.png'), optimize=True)
    shots = attacks.pictures(); pic.update(shots); more = attacks.ANIM(shots); anim.update(more)
    js = os.path.join(G, 'assets', 'atlas.js'); s = open(js, encoding='utf8').read(); head = s[:s.index('{')]; A = json.loads(s[s.index('{'):s.rindex('}') + 1]); mine = lambda k: '_' in k and (k[:2] == 'm_' and k.split('_')[1] in monsters.MON or k[:2] == 'b_' and k.split('_')[1] in bosses.BOSSES or k[:2] == 'h_' and k.split('_')[1] in (*tailor.HEADS, *tailor.TEAM) or '_'.join(k.split('_')[:2]) in more)
    fr = {k: v for k, v in A['frames'].items() if not mine(k)}; y0 = max(v[1] + v[3] for v in fr.values()) + 2; sheet = Image.open(os.path.join(G, 'assets', 'atlas.png')).convert('RGBA'); W = sheet.width
    seen = {}; todo = []   # equal pictures share one place
    for k, im in pic.items():
        key = (im.size, im.tobytes())
        if key not in seen: seen[key] = k; todo.append(k)
    todo.sort(key=lambda k: (-pic[k].height, k)); at = {}; x = 0; y = y0; sh = 0
    for k in todo:
        im = pic[k]
        if x + im.width + 2 > W: x = 0; y += sh + 2; sh = 0
        at[k] = [x, y, im.width, im.height]; x += im.width + 2; sh = max(sh, im.height)
    new = Image.new('RGBA', (W, y + sh)); new.paste(sheet.crop((0, 0, W, min(sheet.height, y0))), (0, 0)); [new.paste(pic[k], tuple(at[k][:2])) for k in todo]
    for k, im in pic.items(): fr[k] = at[seen[(im.size, im.tobytes())]]
    A['frames'] = fr; A['anim'] = {**{k: v for k, v in A['anim'].items() if not mine(k + '_')}, **anim}
    for n, m in LIFT.items():
        for k, (x, y, w, h) in fr.items():
            if k.startswith(f'm_{n}_'): new.paste(lift(new.crop((x, y, x + w, y + h)), m), (x, y))
        p = os.path.join(UI, f'mon_{n}.png'); lift(Image.open(p), m).save(p, optimize=True)
    for n, c in SLAB.items():
        for k, (x, y, w, h) in fr.items():
            if k.startswith(f'm_{n}_'): new.paste(unslab(new.crop((x, y, x + w, y + h)), c), (x, y))
    new.save(os.path.join(G, 'assets', 'atlas.png'), optimize=True); open(js, 'w', encoding='utf8', newline='\n').write(head + json.dumps(A, separators=(',', ':'), ensure_ascii=False) + ';\n'); print(len(pic), 'pictures,', len(todo), 'different; atlas', new.size, os.path.getsize(os.path.join(G, 'assets', 'atlas.png')))


if __name__ == '__main__': main()

# The numbers that fly over the fight (game.js btext), drawn with the game's own type (tools/font/glyphs-bold.txt):
# two tones, lit from above, with an ink edge. Written into assets/atlas.png as extra rows at the bottom, one per colour,
# and into assets/atlas.js under the names the game already uses (g<colour>_<character code>). Safe to run again: the
# rows are always rebuilt from the height recorded in atlas.js ("glyphTop").   py tools/build_glyphs.py
import json, os, re
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); PNG, JS = os.path.join(R, 'assets/atlas.png'), os.path.join(R, 'assets/atlas.js')
H = lambda s: (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), 255)
INK = H('0b1322')
COL = {'w': ('fffdf4', 'efe6cf', 'cdbf9f'), 'y': ('fff2b8', 'ffd35c', 'e79a2b'), 'r': ('ffd0c6', 'ff7d72', 'd5434d'), 'o': ('fff0a8', 'ffb03b', 'ee5f2c')}   # light, middle, foot
glyphs = {}
for line in open(os.path.join(R, 'tools/font/glyphs-bold.txt'), encoding='utf8').read().splitlines():
    if not line or re.match(r'# [^.#]', line): continue
    sp = line.index(' ', 1); ch, body = line[:sp], line[sp + 1:]; down = 0
    m = re.search(r'\|(\d+)$', body)
    if m: down = int(m[1]); body = body[:m.start()]
    if len(ch) == 1 and 33 <= ord(ch) <= 126: glyphs[ch] = (body.split('/'), down)
src = open(JS, encoding='utf8').read(); i = src.index('{'); head = src[:i]; atlas, end = json.JSONDecoder().raw_decode(src[i:]); tail = src[i + end:]
im = Image.open(PNG).convert('RGBA'); top = atlas.get('glyphTop') or im.height; W = im.width
rowh = 12; out = Image.new('RGBA', (W, top + 2 + rowh * len(COL)), (0, 0, 0, 0)); out.paste(im.crop((0, 0, W, top)), (0, 0)); p = out.load()
y0 = top + 2
for c, tones in COL.items():
    t = [H(x) for x in tones]; x0 = 1
    for ch, (rows, down) in sorted(glyphs.items()):
        w = max(map(len, rows)); fw, fh = w + 2, 10
        if x0 + fw > W: raise SystemExit('row too long')
        px = set()
        for r, row in enumerate(rows):
            y = 8 - len(rows) + r + down
            for x, v in enumerate(row):
                if v == '#' and 0 <= y < 9: px.add((x, y))
        for x, y in px:
            for a in (-1, 0, 1):
                for b in (-1, 0, 1):
                    if (x + a, y + b) not in px and 0 <= y + b + 1 < 11: p[x0 + 1 + x + a, y0 + 1 + y + b] = INK
        for x, y in px: p[x0 + 1 + x, y0 + 1 + y] = t[0] if y <= 1 else t[1] if y <= 5 else t[2]
        atlas['frames'][f'g{c}_{ord(ch)}'] = [x0, y0, fw, fh]
        x0 += fw + 1
    y0 += rowh
atlas['glyphTop'] = top
out.save(PNG, optimize=True); open(JS, 'w', encoding='utf8', newline='').write(head + json.dumps(atlas, separators=(',', ':')) + tail)
import build_creatures; build_creatures.main()   # the later regions' creatures stand below the numbers
print('glyphs', len(glyphs), 'x', len(COL), '| atlas', out.size)

# Gem (elmas) art: a cut, faceted diamond in the game's ink outline. Writes assets/ui/gem.png (11x10 art at 4x, the
# HUD / prices), assets/ui/gem_big.png (16x16 at 4x, rewards) and the canvas copy "gem_icon" inside assets/atlas.png.
# Also puts the festival's lantern and the New Year's bell (assets/ui/kit/lantern_s.png, bell_s.png, drawn by build_ui.py) into
# the atlas as "lantern_icon" and "bell_icon".
# Run after tools/build_assets.py (which would bring back the pack's original gem):  python3 tools/build_gem.py
import os, re
from PIL import Image
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
C = {'o':(19,27,27,255),'W':(255,255,255,255),'L':(140,232,255,255),'M':(54,170,240,255),'D':(30,98,206,255),'P':(22,52,120,255),'S':(204,246,255,255),'.':(0,0,0,0)}
SMALL = [  # 11x10, same size as the old icon
 "...........",
 "..ooooooo..",
 ".oWSLLLMDo.",
 "oWSLLLMMMDo",
 "oMDMMDMMDDo",
 ".oLSLMMDDo.",
 "..oSLMMDo..",
 "...oLMDo...",
 "....oMo....",
 ".....o.....",
]
BIG = [  # 16x16
 "............W...",
 "...ooooooo.WWW..",
 "..oWWSLLLMo.W...",
 ".oWSSLLLLMMo....",
 "oWSLLLLLLMMMDo..",
 "oSLLLLLLMMMMDDo.",
 "oMMDMMMDMMMDDDo.",
 ".oLSLLMMMMMDDo..",
 "..oSLLMMMMDDo...",
 "...oSLMMMDDo....",
 "....oSLMMDo.....",
 ".....oLMDo......",
 "......oMo.......",
 ".......o........",
 "................",
 "................",
]
def img(rows):
    w=max(len(r) for r in rows); h=len(rows); im=Image.new('RGBA',(w,h))
    for y,r in enumerate(rows):
        for x,ch in enumerate(r.ljust(w,'.')): im.putpixel((x,y),C[ch])
    return im

s, b = img(SMALL), img(BIG)
s.resize((44, 40), Image.NEAREST).save(os.path.join(G, 'assets/ui/gem.png'))
b.resize((64, 64), Image.NEAREST).save(os.path.join(G, 'assets/ui/gem_big.png'))
atl = open(os.path.join(G, 'assets/atlas.js')).read()
fx, fy, fw, fh = map(int, re.search(r'"gem_icon":\s*\[(\d+),\s*(\d+),\s*(\d+),\s*(\d+)\]', atl).groups())
assert (fw, fh) == s.size, (fw, fh)
A = Image.open(os.path.join(G, 'assets/atlas.png')).convert('RGBA')
A.paste(Image.new('RGBA', (fw, fh)), (fx, fy)); A.paste(s, (fx, fy), s)
# the lantern and the New Year's bell: in their own places, or the first time in a free gap of the sheet beside the gem
for name, file in (('lantern_icon', 'lantern_s'), ('bell_icon', 'bell_s')):
    L = Image.open(os.path.join(G, f'assets/ui/kit/{file}.png')).convert('RGBA'); at = re.search(r'"%s":\s*\[(\d+),\s*(\d+),' % name, atl)
    if at: lx, ly = map(int, at.groups())
    else:
        taken = [tuple(map(int, m)) for m in re.findall(r'"\w+":\[(\d+),(\d+),(\d+),(\d+)\]', atl)]; solid = A.getchannel('A')
        free = lambda x, y: solid.crop((x, y, x + L.width + 2, y + L.height + 2)).getbbox() is None and all(x + L.width + 2 <= a or a + c <= x or y + L.height + 2 <= b or b + d <= y for a, b, c, d in taken)
        lx, ly = next((x + 1, y + 1) for y in range(fy, 0, -1) for x in range(0, A.width - L.width - 2, 2) if free(x, y))
        m = re.search(r'"gem_icon":\s*\[[^\]]*\],', atl); atl = atl[:m.end()] + '"%s":[%d,%d,%d,%d],' % (name, lx, ly, *L.size) + atl[m.end():]
        open(os.path.join(G, 'assets/atlas.js'), 'w', newline='').write(atl)
    A.paste(L, (lx, ly))
A.save(os.path.join(G, 'assets/atlas.png'), optimize=True)
print('gem, lantern and bell written')

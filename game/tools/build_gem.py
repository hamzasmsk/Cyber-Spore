# Gem (elmas) art: a cut, faceted diamond in the game's ink outline. Writes assets/ui/gem.png (11x10 art at 4x, the
# HUD / prices), assets/ui/gem_big.png (16x16 at 4x, rewards) and the canvas copy "gem_icon" inside assets/atlas.png.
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
A.save(os.path.join(G, 'assets/atlas.png'), optimize=True)
print('gem art written')

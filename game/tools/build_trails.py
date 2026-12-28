# Shot-trail icons: assets/ui/trail_<id>.png, a shuriken flying up-right with a stepped comet trail in the trail's
# colour (white-hot by the star, the colour in the middle, a darker dithered tail), drawn at art scale and blown up
# 4x so it matches the rest of the pixel UI. Used by Ninja Yolu and the costume panel instead of flat colour swatches.
#   python3 tools/build_trails.py
import os
from PIL import Image
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
UI = os.path.join(G, 'assets/ui')
TRAILS = {   # same colours as features/pass.js TRAILS; '' = the standard trail
    'std': '#fce2ca', 'gold': '#ffe18d', 'magic': '#d3a2c0', 'fire': '#ff9554',
    'ice': '#8feff1', 'leaf': '#adbc3a', 'ink': '#8d977f',
}
INK = (19, 27, 27)
hexc = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
mix = lambda a, b, t: tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
N, S = 28, 4   # art pixels, upscale

# the star: the in-game shuriken projectile frame from the atlas (p_Shuriken_0)
atlas = Image.open(os.path.join(G, 'assets/atlas.png')).convert('RGBA')
star = atlas.crop((144, 980, 160, 996)); star = star.crop(star.getbbox())
sw, sh = star.size

for name, col in TRAILS.items():
    c = hexc(col)
    ramp = [(255, 255, 255), mix(c, (255, 255, 255), 0.55), c, mix(c, INK, 0.35), mix(c, INK, 0.6)]
    im = Image.new('RGBA', (N, N), (0, 0, 0, 0)); px = im.load()
    hx, hy = N - sw // 2 - 1, sw // 2 + 1            # star centre (top right)
    L = 19                                          # trail length along the diagonal
    for k in range(L):                              # k = 0 at the star, L-1 at the tail
        t = k / (L - 1)
        cx, cy = hx - 1 - k, hy + 1 + k
        width = 4 if t < 0.25 else 3 if t < 0.5 else 2 if t < 0.75 else 1
        if t > 0.75 and k % 2: continue             # dithered, broken tail
        for w in range(-(width // 2), width - width // 2):
            edge = abs(w) == width // 2 and width > 1
            ci = 0 if k < 2 and not edge else min(len(ramp) - 1, 1 + int(t * (len(ramp) - 2)) + (1 if edge else 0))
            for x, y in ((cx + w, cy + w), (cx + w + 1, cy + w)):   # across the diagonal, gap-free
                if 0 <= x < N and 0 <= y < N and px[x, y][3] == 0: px[x, y] = ramp[ci] + (255,)
    for (x, y) in [(hx - 9, hy + 3), (hx - 3, hy + 10), (hx - 14, hy + 10), (hx - 8, hy + 15)]:   # a few loose sparks beside the trail
        if 0 <= x < N and 0 <= y < N: px[x, y] = ramp[1] + (255,)
    im.alpha_composite(star, (hx - sw // 2, hy - sh // 2))
    im.resize((N * S, N * S), Image.NEAREST).save(os.path.join(UI, f'trail_{name}.png'), optimize=True)
print('trail icons:', ', '.join(TRAILS))

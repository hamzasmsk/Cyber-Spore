# Panel frames in every ribbon colour: assets/ui/theme/panel_<colour>.png, made from the wood frame (panel.png) by
# mapping its orange ramp onto the matching button's ramp, so a panel's frame, ribbon and buttons read as one family
# (shop gold, Ninja Path purple, daily green ...). Run:  python3 tools/build_theme.py
import os
from PIL import Image
T = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets/ui/theme')
SRC = Image.open(os.path.join(T, 'panel.png')).convert('RGBA')
# the wood frame's ramp: dark, main, mid, light
WOOD = [(155, 81, 60), (240, 103, 51), (243, 140, 76), (255, 173, 85)]
RAMPS = {   # dark, main, light (the buttons' own colours; grey made to match)
    'blue': [(45, 105, 123), (84, 135, 137), (121, 184, 206)],
    'green': [(52, 90, 82), (116, 163, 52), (173, 188, 58)],
    'purple': [(84, 60, 82), (165, 96, 139), (211, 162, 192)],
    'red': [(143, 62, 86), (224, 57, 76), (239, 149, 151)],
    'yellow': [(173, 102, 50), (215, 139, 74), (255, 225, 141)],
    'grey': [(70, 74, 80), (120, 126, 132), (176, 182, 186)],
}
mix = lambda a, b, t: tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
for name, (d, m, l) in RAMPS.items():
    to = {WOOD[0]: d, WOOD[1]: m, WOOD[2]: mix(m, l, 0.5), WOOD[3]: l}
    im = SRC.copy(); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a and (r, g, b) in to: px[x, y] = to[(r, g, b)] + (a,)
    im.save(os.path.join(T, f'panel_{name}.png'), optimize=True)
print('panel frames:', ', '.join(RAMPS))

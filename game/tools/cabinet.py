# The cabinet: rosewood, brass and the light behind the things that stand in it (features/cabinet.js, ui/pages.css .cab).
# One picture pixel per art pixel, assets/ui/kit:
#   halo_<light>.png  the round light on the back wall of a place, 52 x 52: it says what stands there (LIGHT)
#   cab_arch.png, cab_arch_r.png  the carved corners of a place, so it can be as wide as it has to be
#   cab_floor.png     the floor of a shelf seen a little from above, light in its middle; cab_stand.png the lacquer stand on it
#   cab_board.png     the front edge of a shelf, runs on sideways; cab_end.png the brass at its ends
#   cab_cap.png       the brass at the ends of the beam above; cab_nail.png its nail; cab_key.png the keyhole of a drawer
#   lock_i.png        an iron lock on the board: not yours yet; ok_s.png a green tick on paper: yours
#   py tools/cabinet.py [--preview out.png]
import math, os, sys
from PIL import Image
KIT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'ui', 'kit')
def hx(h, a=255): return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (a,)
WOOD = [hx(c) for c in '1c0f12 33191a 4e2723 6d3a2d 8f5038 b87049 e0a06a'.split()]   # rosewood, dark to light (ui/pages.css --w0 … --w6)
GOLD = [hx(c) for c in '7a4a16 b8741f e0a63c ffd769 fff0b0'.split()]                  # brass (--g0 … --g4)
LAC = [hx(c) for c in '150f16 241820 3a2630 5a3c44 8a6464'.split()]                   # black lacquer
INK = hx('10111c')
# the wall (.l-* --wall in ui/pages.css), then the light on it from its edge to the middle
LIGHT = {'slate': '181c2a 20273a 2b3550 3b4a6c', 'blue': '0f1c36 142a50 1b3e76 2659a4', 'violet': '1b122f 281a48 3c2768 5a3c98', 'gold': '27190d 3b2710 5e3b14 8c5a1c', 'red': '290f17 3f141f 64202e 963442', 'amber': '29150e 402012 663218 96501f',
         'green': '0e211a 153424 1f5438 2f7a4e', 'dim': '161a27 1d2332 283047 36405c',
         'ready': '2f6d20 3a7f28 489633 5cb044'}   # a reward of the pass waits to be taken (.np-cell.ready)


def halo(light):
    _, *c = [hx(v) for v in LIGHT[light].split()]; im = Image.new('RGBA', (52, 52)); p = im.load()
    for x in range(52):
        for y in range(52):
            r = math.hypot(x - 25.5, (y - 25.5) * 1.03)
            q = c[2] if r < 13.6 else c[1] if r < 19.4 else c[0] if r < 25.6 else None
            if q: p[x, y] = q
    return im
ARCH = ['WWWWWWWWWWWWWWh', 'WWWWWWWWWWWhh..', 'WWWWWWWWWhh....', 'WWWWWWWhh......', 'WWWWWWh........', 'WWWWWh.........', 'WWWWh..........', 'WWWh...........', 'WWWh...........', 'WWh............', 'WWh............', 'Wh.............', 'Wh.............', 'h..............']
def arch():
    im = Image.new('RGBA', (15, 14)); p = im.load()
    for y, r in enumerate(ARCH):
        for x, ch in enumerate(r):
            if ch == 'W': p[x, y] = WOOD[1] if y == 0 else WOOD[2]
            elif ch == 'h': p[x, y] = WOOD[4] if y else WOOD[2]
            elif y < 13 and x and r[x - 1] == 'h': p[x, y] = (6, 5, 12, 90)   # the thickness of the wood throws a little shadow
    return im
def floor():   # 120 x 6
    im = Image.new('RGBA', (120, 6)); p = im.load()
    for y in range(6):
        for x in range(120):
            d = abs(x - 59.5); p[x, y] = WOOD[1] if y == 0 else WOOD[5] if d < 21 + y else WOOD[4] if d < 27 + y else WOOD[3]
    return im
def stand():   # 32 x 6: black lacquer with a gold line, its shadow on the floor
    im = Image.new('RGBA', (32, 6)); p = im.load()
    for x in range(32):
        d = min(x, 31 - x)
        if d > 0: p[x, 0] = LAC[4]
        p[x, 1] = LAC[3]; p[x, 2] = GOLD[1] if d < 2 else GOLD[2]; p[x, 3] = LAC[1]
        if d > 0: p[x, 4] = WOOD[2]
    return im
def board():   # 96 x 10
    rows = [WOOD[6], WOOD[5], WOOD[4], WOOD[4], WOOD[3], WOOD[3], WOOD[3], WOOD[2], WOOD[1], INK]; im = Image.new('RGBA', (96, 10)); p = im.load()
    for y, c in enumerate(rows):
        for x in range(96): p[x, y] = c
    for x0, y, n, c in ((5, 2, 13, WOOD[3]), (8, 3, 17, WOOD[3]), (34, 2, 9, WOOD[3]), (50, 3, 20, WOOD[3]), (56, 2, 8, WOOD[5]), (78, 2, 11, WOOD[3]), (82, 3, 7, WOOD[3]), (20, 4, 12, WOOD[4]), (66, 4, 15, WOOD[4]), (12, 5, 16, WOOD[2]), (15, 6, 7, WOOD[2]),
                        (42, 5, 11, WOOD[2]), (70, 6, 14, WOOD[2]), (88, 5, 12, WOOD[2]), (36, 6, 9, WOOD[2]), (28, 1, 10, WOOD[4]), (74, 1, 7, WOOD[4])):
        for x in range(x0, x0 + n): p[x % 96, y] = c
    return im
def rows(L, K):
    im = Image.new('RGBA', (max(map(len, L)), len(L))); p = im.load()
    for y, r in enumerate(L):
        for x, ch in enumerate(r):
            if ch in K: p[x, y] = K[ch]
    return im
def end(): return rows(['lllll', 'hmmmd', 'hmmmd', 'hmnmd', 'hmkmd', 'hmmmd', 'hmmmd', 'hmmmd', 'ddddd'], {'l': GOLD[4], 'h': GOLD[3], 'm': GOLD[2], 'd': GOLD[1], 'n': GOLD[4], 'k': GOLD[0]})
def cap(): return rows(['lllllll', 'hmmmmmd', 'hmmmmmd', 'hmmmmmd', 'ddddddd'], {'l': GOLD[4], 'h': GOLD[3], 'm': GOLD[2], 'd': GOLD[1]})
def nail(): return rows(['lm', 'mk'], {'l': GOLD[4], 'm': GOLD[1], 'k': GOLD[0]})
def key(): return rows(['.lllllll.', 'lmmmmmmmd', 'lmmkkkmmd', 'lmmkkkmmd', 'lmmkkkmmd', 'lmmmkmmmd', 'lmmmkmmmd', 'lmmmkmmmd', 'lmmmmmmmd', '.ddddddd.'], {'l': GOLD[3], 'm': GOLD[2], 'd': GOLD[1], 'k': WOOD[0]})
def lock(): return rows(['...kkkk...', '..khhmmk..', '.khkkkkmk.', '.khk..kmk.', 'kkkkkkkkkk', 'khhhhhhhlk', 'khlllllldk', 'khllkklldk', 'khllkklldk', 'klllkkdddk', 'kddddddddk', '.kkkkkkkk.'], {'k': INK, 'h': hx('e4ebfa'), 'l': hx('aab5d2'), 'm': hx('8791b0'), 'd': hx('68728f')})
def tick(): return rows(['.......gg', '......ggd', 'gg...ggd.', 'ggg.ggd..', '.ggggd...', '..ggd....', '...d.....'], {'g': hx('3f9a2a'), 'd': hx('2a6e1d')})


def main():
    I = {f'halo_{n}': halo(n) for n in LIGHT}; a = arch(); I.update(cab_arch=a, cab_arch_r=a.transpose(Image.FLIP_LEFT_RIGHT), cab_floor=floor(), cab_stand=stand(), cab_board=board(), cab_end=end(), cab_cap=cap(), cab_nail=nail(), cab_key=key(), lock_i=lock(), ok_s=tick())
    for n, im in I.items(): im.save(os.path.join(KIT, n + '.png'), optimize=True)
    return I


if __name__ == '__main__':
    I = main(); print(len(I), 'pictures')
    if '--preview' in sys.argv:
        K = 6; W = Image.new('RGBA', (200 * K, 130 * K), (62, 72, 98, 255)); x = y = 1; h = 0
        for im in I.values():
            if x + im.width > 199: x = 1; y += h + 1; h = 0
            W.alpha_composite(im.resize((im.width * K, im.height * K), 0), (x * K, y * K)); x += im.width + 1; h = max(h, im.height)
        W.convert('RGB').save(sys.argv[sys.argv.index('--preview') + 1])

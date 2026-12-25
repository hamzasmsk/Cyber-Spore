# What the short films need besides the film's own things: four more roads, an arch of rock, the numbers of the fight as cubes
import sys, glob
from world import *
from PIL import ImageFont, ImageDraw
def arch():
    K = Clay((-62, -14, 0), (62, 14, 100)); s, t = K.stuff('5c1f28 82302c a84834 c86a42 e29258'), K.stuff('c07840 dc9a58 f0bc7c'); X, Y, Z = K.X, K.Y, K.Z; n = (N3(X, Y, Z, 11) - .5) * 9; q = np.sqrt((X / 1.05) ** 2 + (Z * .72) ** 2); m = (q + n < 60) & (q + n * .7 > 38) & (np.abs(Y) + n * .5 < 10 - 3 * (Z / 100)); lay = (Z + N3(X, Y, Z, 9) * 6) % 12; K.put(m, s, np.where(lay < 3, -1.1, np.where(lay > 9, .8, 0))); g = grad(K.occ)[..., 2] if False else 0; K.paint(m & (Z > 74), t, (N3(X, Y, Z, 6) - .5) * 2); return K
def number(ch, fill='ffe9a8 fffaf0 ffffff', key='n'):   # one letter of the game's own font, a pixel is three cubes wide, with a dark rim
    f = ImageFont.truetype(FONT, 10); im = Image.new('L', (24, 24), 0); ImageDraw.Draw(im).text((6, 5), ch, font=f, fill=255); a = np.array(im) > 127; ys, xs = np.nonzero(a); x0, x1 = xs.min(), xs.max(); k = 3; base = BASE; w = (x1 - x0 + 1) * k; K = Clay((-3, -4, -9), (w + 2, 4, 36)); c, e = K.stuff(fill, .7), K.stuff('10111c 1c1e30')
    for y, x in zip(ys, xs): X0, Z0 = (x - x0) * k, (base - y) * k; K.put(K.box((X0 - 2, -2, Z0 - 2), (X0 + k + 1, 3, Z0 + k + 1)), e, 0, over=False)
    for y, x in zip(ys, xs): X0, Z0 = (x - x0) * k, (base - y) * k; q = K.box((X0, -3, Z0), (X0 + k - 1, 3, Z0 + k - 1)); K.occ[q] = 1; K.mat[q] = c; K.lv[q] = (y < base - 3) * .8 - .4
    m = K.model(soft=.0, rough=0); nm = {'.': 'dot', '+': 'plus', '!': 'ex', '?': 'q'}.get(ch, ch if ch.isupper() or ch.isdigit() else ch + ch); save(f'{key}_{nm}', m, .015); return int(w)
def coin():   # a clean round coin: light rim, calm face, a small square in the middle
    K = Clay((-7, -2, -7), (7, 2, 7)); rim_, face, sq = K.stuff('ffb826 ffcc44 ffe074 fff2b8', .26), K.stuff('f9a21a fdb42e ffc246', .26), K.stuff('ffd446 ffe68a fff4c8', .26); q = np.sqrt(K.X ** 2 + K.Z ** 2); K.put((q <= 6.4) & (np.abs(K.Y) <= 1.5), rim_, 0); K.put((q <= 4.7) & (np.abs(K.Y) <= .5), face, 0); K.cut((q <= 4.7) & (np.abs(K.Y) > 1)); K.put((np.abs(K.X) <= 1) & (np.abs(K.Z) <= 1) & (np.abs(K.Y) <= 1.5), sq, 0); m = K.model(soft=.5, rough=.0); return m
J = dict(coin=lambda: save('c_coin', coin()), grass=lambda: save('r_grass', strip('grass', 0, 360)), sand=lambda: save('r_sand', strip('sand', 0, 360)), snow=lambda: save('r_snow', strip('snow', 0, 360)), ash=lambda: save('r_ash', strip('ash', 0, 360)), arch=lambda: save('o_arch', arch().model(soft=.7)))
if __name__ == '__main__':
    if sys.argv[1] in J: J[sys.argv[1]]()
    else:
        import tempfile
        from fontTools.ttLib import TTFont
        p = [x for x in glob.glob(GAME + '/assets/fonts/*') if 'hinobi' in x]; q = next((x for x in p if 'old' in x or '700' in x), p[0]); FONT = os.path.join(tempfile.gettempdir(), 'shinobi.ttf'); t = TTFont(q); t.flavor = None; t.save(FONT); f = ImageFont.truetype(FONT, 10); im = Image.new('L', (24, 24), 0); ImageDraw.Draw(im).text((6, 5), '1', font=f, fill=255); BASE = np.nonzero(np.array(im) > 127)[0].max(); print(q, 'base', BASE)
        W = {c: number(c) for c in '0123456789KMTafoB.+x!?'}; json.dump(W, open('../m/n.json', 'w')) if 'json' in globals() else __import__('json').dump(W, open('../m/n.json', 'w')); print(W)

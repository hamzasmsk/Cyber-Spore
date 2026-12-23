"""Shuriken Squad — the small animals beside the road (features/wildlife.js): two for every land. Drawn pixel by pixel, looking
to the right, without an ink line round them: that is how the world's own things differ from the monsters. Five frames each:
standing, looking about, busy (pecking, washing, nibbling), and the two of its walk, hop or wing beat.
Also the award's picture assets/ui/ic_dost.png and the heart of the album assets/ui/kit/ht.png, ht_o.png.
One sheet, assets/world/fauna.png: a row for each animal, 22 x 20 art pixels a frame, the feet on the last row but one.
  py -3 tools/wildlife.py [--preview out.png]"""
import os, sys
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'world', 'fauna.png')
CW, CH = 22, 20


def put(im, rows, x, y, pal):
    for j, r in enumerate(rows):
        for i, c in enumerate(r):
            if c not in '. ' and 0 <= x + i < CW and 0 <= y + j < CH: im.putpixel((x + i, y + j), (0, 0, 0, 0) if c == '_' else tuple(int(pal[c][k:k + 2], 16) for k in (0, 2, 4)) + (255,))
def cell(pal, *parts):   # parts: (rows, x, y) from the back to the front; y counts up from the ground to the part's last row
    im = Image.new('RGBA', (CW, CH))
    for rows, x, up in parts:
        rows = rows.strip('\n').split('\n') if isinstance(rows, str) else rows
        put(im, rows, x, CH - 1 - up - len(rows), pal)
    return im


# ---------------------------------------------------------------- birds that hop, peck and fly off: one build, many coats
def bird(pal, head, body, tail='', beak=1, legs='l'):
    B = body.strip('\n').split('\n'); H = head.strip('\n').split('\n'); n = len(B); h = len(H); bw = max(map(len, B)); L = [f'{legs}..{legs}']
    x, hx = 5, 5 + bw - 4
    stand = cell(pal, (L, x + 3, 0), (B, x, 1), (H, hx, n - 1))
    look = cell(pal, (L, x + 3, 0), (B, x, 1), ([r[::-1] for r in H], hx - 1, n - 1))
    peck = cell(pal, (L, x + 3, 0), (B, x, 1), (H, hx + 2, 0))
    # in the air the body lies flat, the head reaches forward and one long wing beats over and under it
    A = [r for r in B[-3:]]; top, low = ['ff.....', 'Fff....', '.Ffff..', '..Fffff', '...Ffff'], ['..fffff', '.fffff.', 'fFff...', 'FF.....', 'F......']
    up = cell(pal, (A, x - 1, 7), (H, hx + 1, 7), (top, x - 1, 8))
    dn = cell(pal, (A, x - 1, 7), (H, hx + 1, 7), (low, x - 1, 4))
    return [stand, look, peck, up, dn]


SPARROW = dict(c='8a4a2a', k='1c1a1e', w='f6eddc', d='3a2a2a', n='54423a', b='a87448', B='6a4430', e='dcc6a4', l='c07a4a', f='a87448', F='6a4430')
def serce(): return bird(SPARROW, '''
.ccc.
cckcc
wwdwn
.www.''', '''
...bbb..
.bBbBbe.
bbbBbbee
BB.beee.''')
AKGOZ = dict(g='86b23c', G='5c8a28', k='1c1a1e', w='ffffff', n='3c4a3a', y='e6e27a', e='ece9cc', l='6a7a8a', f='86b23c', F='5c8a28')
def akgoz(): return bird(AKGOZ, '''
.ggg.
gwwwg
gwkwn
.yyy.''', '''
...ggg..
.gGgGgy.
gGGggeee
GG.geee.''')
PIGEON = dict(a='8e9cb8', A='66749a', k='1c1a1e', o='e87838', n='4a4a58', v='7a5aa8', t='3f9a86', d='3e4662', w='c8d2e4', l='d8504a', f='a8b4cc', F='66749a')
def guvercin(): return bird(PIGEON, '''
.aaa.
aaoan
.tta.
.vtv.''', '''
...aaaa..
.waaaAAv.
wwadaaaaa
AAwadaaaa
.d..aaaa.''')
GULL = dict(w='ffffff', W='d4dfea', g='a4b2c4', G='7c8ca2', k='22262e', y='f4b830', l='f08a3a', f='c4ceda', F='7c8ca2')
def marti(): return bird(GULL, '''
.wwww..
wwwkw..
wwwwwyy
.wwww..''', '''
....www..
..ggggwww
kGgggggww
kkGggwwww
...WWWWW.''')
PAMUK = dict(w='ffffff', W='dbe6f2', k='20222a', b='8a7a86', n='3a3a44', l='6a6a7a', f='8a7a86', F='4a4450')
def pamuk():   # a white ball of down that looks straight at you
    ball = ['...wwwww..', '..wwwwwww.', '.wwwwwwwww', '.wwkwwwkww', '.wwwwnwwww', 'bbwwwwwwww', '.bbwwwwwWW', '..WwwwwWW.', '...WWWWW..']; tail = ['k....', 'kk...', '.kkb.']; shut = [r.replace('k', 'W') for r in ball]
    L = ['l..l']
    return [cell(PAMUK, (tail, 2, 3), (L, 9, 0), (ball, 5, 1)), cell(PAMUK, (tail, 2, 3), (L, 9, 0), (shut, 5, 1)), cell(PAMUK, (tail, 2, 4), (L, 9, 0), (ball[1:], 6, 1)),
            cell(PAMUK, (tail, 2, 8), (ball, 5, 5), (['ff', '.ff', '.Ff'], 4, 12)), cell(PAMUK, (tail, 2, 8), (ball, 5, 5), (['.Ff', 'fff', 'ff.'], 3, 5))]


# ---------------------------------------------------------------- what only flies: the frames are the beat of the wings
def flier(pal, frames, up): return [cell(pal, (f, (CW - max(map(len, f.strip('\n').split('\n')))) // 2, up)) for f in frames]
def kelebek(pal=None):
    P = pal or dict(w='ffffff', W='d8e4f4', p='ffb8d0', k='3a3040')
    a, b, c = '''
.ww...ww.
wpww.wwpw
wwwwkwwww
.WwwkwwW.
..Ww.wW..''', '''
...w.w...
..wwkww..
..wpkpw..
..Wwkww..
...W.W...''', '''
....w....
....ww...
....kw...
....kW...
....W....'''
    return flier(P, [a, b, a, a, c], 7)
def guve(): return kelebek(dict(w='ffa63c', W='c8442a', p='fff0a0', k='2c1c20'))
def yusufcuk():   # from above, like the swallow: that is how one knows them
    P = dict(i='d8f6ff', I='8fd0e4', t='e8583c', T='a8302c', k='2a1c28', K='6ae0c8')
    a, b = '''
.......ii...ii...
.......iIi.iIi...
........iIiIi....
TtTtTtttttttttKk.
..........tttttk.
........iIiIi....
.......iIi.iIi...
.......ii...ii...''', '''
.....iii..iii....
......iIIiIIi....
.........iIii....
TtTtTtttttttttKk.
..........tttttk.
.........iIii....
......iIIiIIi....
.....iii..iii....'''
    return flier(P, [a, b, a, a, b], 6)
def kirlangic():
    P = dict(b='34498c', B='1f2c5c', k='141a30', r='e0643c', w='f8f4ea', l='4f6ac0')
    glide, half, fold = '''
...B.............
...BB............
....BBb..........
.....Bbbb........
B.....bbbb.......
.BBb..blbbbb.....
...bbbbllllbbrk..
...bbbbllllbbrk..
.BBb..blbbbb.....
B.....bbbb.......
.....Bbbb........
....BBb..........
...BB............
...B.............''', '''
.................
....B............
....BBb..........
B....Bbbb........
.BBb..bbbbbb.....
...bbbbllllbbrk..
...bbbbllllbbrk..
.BBb..bbbbbb.....
B....Bbbb........
....BBb..........
....B............
.................''', '''
B................
.BBBBBbbb........
...BBbbbbbbb.....
...bbbbllllbbrk..
...bbbbllllbbrk..
...BBbbbbbbb.....
.BBBBBbbb........
B................'''
    return flier(P, [glide, half, glide, half, fold], 3)


# ---------------------------------------------------------------- on four feet
def panda():   # the red panda of the bamboo: ringed tail, white brows, dark boots
    P = dict(r='c8582c', R='8e3620', o='ec8a4a', w='fff2dc', k='1e1618', d='4a2820', n='2a1a1c', g='7cc04a', G='4a8a34')
    head = ['.w....w.', 'wrR..Rrw', '.roooor.', 'rowoowor', 'rwkrrkwr', 'wwwnnwww', '.wwwwww.']; shut = [r.replace('k', 'R') for r in head]
    body = ['..rrrrrrr.', '.rorororrr', 'rrrrrrrrrr', 'rrrrrrrrrr', '.RRddddRRd']; tail = ['..ww.', '.RRo.', 'wwo..', 'RRo..', '.wwo.', '..RRr']
    legs = lambda a, b: [('dd', 'dd') and ['dd', 'dd'], a, b]
    def f(h, dx, dy, l, stalk=False):
        a, b, c, d = l; parts = [(tail, 0, 3), (['dd', 'dd'], 4 + a, 0), (['dd', 'dd'], 7 + b, 0), (['dd', 'dd'], 9 + c, 0), (['dd', 'dd'], 12 + d, 0), (body, 4, 2), (h, 11 + dx, 4 + dy)]
        if stalk: parts.append((['..g', '.gG', 'gG.', '.G.', '.G.', 'dG.'], 18, 1))
        return cell(P, *parts)
    return [f(head, 0, 0, (0, 0, 0, 0)), f(shut, 0, 0, (0, 0, 0, 0)), f(head, 0, -1, (0, 0, 0, 0), True), f(head, 0, 0, (-1, 1, -1, 1)), f(head, 0, 1, (1, -1, 1, -1))]
def geyik():   # a spotted fawn
    P = dict(t='c88a50', T='9a6236', s='fff0d4', w='fff6e6', k='241a1c', p='e8a890', d='5a3a28')
    head = ['T.....T', 'pT...Tp', '.ttttt.', '.ttttt.', 'ttktttt', '.ttttwk', '..ttww.']; neck = ['ttt', 'ttt', 'ttt', 'ttt']
    body = ['..tttttttt', '.tstttsttt', 'wtttsttstt', 'wtsttttttT', '.tTTTTTTT.']; leg = ['t', 'T', 'T', 'T', 'd']
    def f(hx, hy, l, nk=(11, 9), tail=0):
        return cell(P, *[(leg[:5 - (1 if q else 0)], x, q) for x, q in l], (body, 4, 5), (neck, *nk), (head, hx, hy), *([(['ww'], 3, 9)] if tail else []))
    st = [(5, 0), (7, 0), (11, 0), (13, 0)]
    return [f(11, 12, st), f(11, 12, st, tail=1), cell(P, *[(leg, x, 0) for x, q in st], (body, 4, 5), (['tt..', 'ttt.', '.ttt', '..tt'], 12, 4), ([r for r in head], 13, 0)),
            f(11, 12, [(4, 1), (8, 0), (10, 1), (14, 0)]), f(11, 13, [(6, 0), (6, 1), (12, 0), (12, 1)], nk=(11, 10))]
def sincap():
    P = dict(o='c8662c', O='e89a52', r='8e401e', w='fff0dc', k='1e1618', n='7a4a24', N='b87a3c')
    tail = ['.oooo.', 'oOOOOo', 'oOOOOo', 'rOOOo.', '.rOOo.', '.rOOo.', '..rOoo', '...roo']
    head = ['.o..o.', '.oooo.', 'ooooko', 'oooooo', '.wwwwk']; body = ['.oooo..', 'ooooww.', 'oooooww', 'rooooww', '.rooow.']
    foot = ['.oo..oo']
    sit = lambda hx, hy, nut, t=0: cell(P, (tail, 2, 2 + t), (foot, 8, 0), (body, 8, 1), (head, hx, hy), *(nut or []))
    N = [(['nn', 'NN', 'NN'], 16, 4)]
    return [sit(11, 6, None), sit(11, 6, None, 1), sit(12, 5, N), cell(P, (tail, 1, 5), (body, 7, 2), (['oo', '.o'], 6, 0), (['.o', 'oo'], 13, 0), (head, 12, 4)), cell(P, (tail[1:], 0, 4), (body, 7, 4), (['ooo'], 4, 3), (['ooo'], 14, 4), (head, 12, 6))]
def kesis():   # a hermit crab in a borrowed shell
    P = dict(s='e8b890', S='b87a5c', c='fff0dc', r='e8583c', R='a83428', k='1e1618', w='ffffff')
    shell = ['...ssss...', '..scccSs..', '.scSSScSs.', 'sccScSccSs', 'scSccSccSs', 'sSccccSSSs', '.sSSSSSss.']; eyes = ['k.k', 'w.w', 'r.r']; claw = ['.rr.', 'rr.r', 'rrrr', '.rr.']
    def f(e, cy, l, shy=False):
        legs = [(['r', 'R'], x, 0) for x in l]
        return cell(P, *legs, *([] if shy else [(['rrr', 'rrr', 'RRR'], 12, 1), (eyes, 13, 4 + e), (claw, 15, cy)]), (shell, 3, 2 if not shy else 0))
    return [f(0, 1, (6, 9, 12)), f(1, 1, (6, 9, 12)), f(0, 3, (6, 9, 12)), f(0, 1, (5, 8, 11)), f(0, 2, (7, 10, 13))]
def tilki():   # a desert fox, mostly ears
    P = dict(e='ecc48a', E='c8945a', p='f0a898', w='fff6e4', k='241a1c', d='7a5236')
    ears = ['e.....e.', 'ee...ee.', 'epe.epe.', 'epe.epe.']; head = ['.eeeeee.', 'eeeeeeee', 'ekeeekee', 'wweeewwk', '.wwwww..']; shut = [r.replace('kee', 'Eee') for r in head]
    body = ['.eeeeeee.', 'eeeeeeeee', 'eeeeeeeew', 'EeeeeeewW'.replace('W', 'w'), '.EEEEww..']; tail = ['d....', 'dee..', 'Eeee.', '.Eeee', '..EEe']; leg = ['e', 'E', 'd']
    def f(l, h=head, hy=5, t=0, eh=0): return cell(P, (tail, 0, 3 + t), *[(leg, x, 0) for x in l], (body, 4, 3), (h, 11, hy), (ears, 11, hy + 5 + eh))
    return [f((5, 7, 10, 12)), f((5, 7, 10, 12), shut, 5, 1), f((5, 7, 10, 12), head, 3), f((4, 8, 9, 13)), f((6, 6, 11, 11), head, 6, 1)]
def arap():   # a jerboa: all hind legs and tail
    P = dict(e='d8a86a', E='a87444', p='f0b0a0', w='fff4e0', k='241a1c', d='5a4030')
    head = ['ee.ee..', 'ep.ep..', 'eeeee..', 'eeekee.', 'eeeeewk', '.wwww..']; body = ['.eeee.', 'eeeeee', 'eeeeww', 'Eeewww', '.EEww.']; tail = ['w......', 'kw.....', '.E.....', '.E.....', '..E....', '...EEEE']
    leg = ['EE.', '.E.', '.Eee']
    st = lambda h=(11, 6), t=(1, 1): cell(P, (tail, *t), (body, 7, 2), (leg, 8, 0), (['e'], 14, 3), (head, *h))
    return [st(), st((11, 6), (1, 2)), cell(P, (tail, 1, 1), (body, 7, 2), (leg, 8, 0), (['.ee', 'ee.'], 14, 4), (head, 11, 5)), cell(P, (tail, 1, 3), (body, 7, 3), (leg, 7, 0), (['e'], 14, 4), (head, 11, 7)), cell(P, (['kwEEE..', '....EEE'], 1, 9), (body, 7, 8), (['.E', 'E.', 'E.', 'ee'], 6, 4), (['e'], 14, 8), (head, 11, 12))]
def kedi():   # a calico that lets herself be admired
    P = dict(w='fff6ea', W='e0cdbc', o='ec9444', O='b8622a', k='3a3034', g='7ab84a', p='f08a94', n='2a2024')
    head = ['o....k', 'oo..kk', 'oowwkk', 'ogwwgk', 'wwwpww', '.wwww.']; shut = [r.replace('g', 'n') for r in head]
    sit = ['..wwww', '.kwwww', 'kkkwww', 'kkowww', 'oowwww', 'owwwWw', 'wwwwWw']; t1, t2 = ['o...', 'oO..', '.oO.', '..oo'], ['.....', 'oo...', 'Ooooo']
    body = ['.wwwwwwww', 'kkwwoowww', 'kkkwooowW', '.wwwwwWW.']; leg = ['w', 'W']
    return [cell(P, (t1, 2, 0), (sit, 6, 0), (head, 8, 7)), cell(P, (t2, 1, 0), (sit, 6, 0), (shut, 8, 7)), cell(P, (t1, 2, 0), (sit, 6, 0), (shut, 9, 6), (['ww', 'pw'], 14, 6)),
            cell(P, (['oo.', '.oo', '..o'], 2, 5), *[(leg, x, 0) for x in (5, 8, 11, 13)], (body, 5, 2), (head, 12, 4)), cell(P, (['oo.', '.oo', '..o'], 2, 5), *[(leg, x, 0) for x in (6, 7, 12, 12)], (body, 5, 2), (head, 12, 4))]
def tavsan():   # the white hare of the pass
    P = dict(w='ffffff', W='ccd9ea', k='2a2c38', p='f4a8b4', d='8a96ae')
    ears = ['k.k', 'w.w', 'wpw', 'wpw']; head = ['.wwww.', 'wwwkww', 'wwwwwp', '.wwww.']; body = ['...wwwww.', '.wwwwwwww', 'wwwwwwwww', 'wwWWwwwww', 'WWwwWwwwW', '.WWWWWWW.']; low = ['kww....', '...wwww']
    f = lambda hx, hy, e=ears, by=0, legs=None, ex=0: cell(P, (['ww', 'ww'], 3, 2 + by), *(legs or [(['www'], 6, 0), (['ww'], 13, 0)]), (body, 4, 1 + by), (e, hx + 1 + ex, hy + 4), (head, hx, hy))
    return [f(11, 5), f(11, 5, ['...k', '.kww', 'wwp.', 'wpw.']), f(12, 3), f(12, 5, by=1, legs=[(['ww', '.w'], 4, 0), (['.w', 'ww'], 14, 0)]), f(12, 8, low, 4, [(['www', 'W..'], 1, 3), (['.www'], 14, 5)], -5)]
def balikcil():   # a heron on one leg: patience with a beak
    P = dict(w='ffffff', W='d0dcea', g='8a9cb8', G='62728e', k='242a3a', y='f0b43a', l='c89a3c')
    head = ['kk.www....', '..wwkwyyyy', '..wwww....']; body = ['...ggggw.', '.ggggggww', 'gGgggggww', 'GGGggggw.', 'kGG.WWW..', 'kk.......']
    leg = ['l', 'l', 'l', 'l', 'l', 'll']; bent = ['l.', 'll', '.l']; neck = ['.ww', '.ww', 'ww.', 'ww.', '.ww', '..w']
    st = cell(P, (leg, 9, 0), (bent, 10, 3), (body, 4, 6), (neck, 10, 11), (head, 9, 16)); lk = cell(P, (leg, 9, 0), (bent, 10, 3), (body, 4, 6), (neck[2:], 10, 10), (head, 9, 13))
    fish = cell(P, (leg, 8, 0), (leg, 11, 0), (body, 4, 6), (['ww..', '.ww.', '..ww', '..ww', '...w'], 12, 5), (['.www', 'wwkw', '.wwwy', '...yy', '....y'], 13, 1))
    fly = lambda w, y: cell(P, (body[:4], 5, 7), (['llll'], 1, 8), (['www', '.www'], 13, 9), (head, 12, 10), (w, 6, y))
    return [st, lk, fish, fly(['gg...', 'Ggg..', 'kGggg', '.kGgg'], 11), fly(['.Gggg', 'kGgg.', 'kGg..', 'kk...'], 4)]
def semender():   # a fire salamander: black, with embers for spots
    P = dict(d='3a2e3a', D='241c26', o='ff9a34', O='d85a24', k='ffe27a')
    a, b = '''
.............ddd..
............dodkd.
dd...dodddodddddd.
.ddodddodddodddD..
..DDDdDDDDDdDDD...
....dd....dd......''', '''
dd...........ddd..
.dd.........dodkd.
..dd.dodddodddddd.
..dodddodddodddD..
...DDdDDDDDdDDD...
...dd......dd.....'''
    c = a.replace('dodkd.', 'dodDd.'); mk = lambda s, dy=0: cell(P, (s, 2, dy)); ring = [r for r in a.strip('\n').split('\n')]
    return [mk(a), mk(b), mk(c), mk(a), mk(b)]
def kuzu():   # a lamb the clouds lost
    P = dict(w='ffffff', W='d6e2f6', b='b4c6e8', f='f0c8a8', F='d09a80', k='2a2434', p='f49aa8', l='8a7a8a')
    wool = ['...www.www...', '.wwwwwwwwwww.', 'wwwwWwwwWwwww', 'wwwwwwwwwwwww', '.wWwwwWwwwWw.', 'wwwwwwwwwwwwW', '.WWwwWWWwwWW.', '...bbb.bbb...']; head = ['.wwww.', 'wwwwww', 'Ffkffk', '.fffff', '..fpp.']; shut = [r.replace('k', 'F') for r in head]
    f = lambda h, hx, hy, l, up=0: cell(P, *[(['l', 'l'], x, up) for x in l], (wool, 3, 1 + up), (h, hx, hy + up))
    return [f(head, 13, 4, (6, 8, 12, 14)), f(shut, 13, 4, (6, 8, 12, 14)), f(head, 14, 2, (6, 8, 12, 14)), f(head, 13, 4, (5, 9, 11, 15), 1), f(head, 13, 5, (7, 7, 13, 13), 2)]


# the order is that of the lands, two each (features/wildlife.js KIND)
FAUNA = [serce, panda, kelebek, akgoz, geyik, sincap, marti, kesis, tilki, arap, kedi, guvercin, tavsan, pamuk, yusufcuk, balikcil, semender, guve, kirlangic, kuzu]
if __name__ == '__main__':
    F = [f() for f in FAUNA]; S = Image.new('RGBA', (CW * 5, CH * len(F)))
    for j, row in enumerate(F):
        for i, im in enumerate(row): S.paste(im, (i * CW, j * CH))
    if '--preview' in sys.argv:
        k, n = 6, 4; W = Image.new('RGB', ((CW * 5 * k + 12) * n // 1, (CH * k + 8) * (len(F) // n)), (58, 104, 74))
        for j in range(len(F)): a = S.crop((0, j * CH, CW * 5, j * CH + CH)).resize((CW * 5 * k, CH * k), 0); W.paste(a, (j % n * (CW * 5 * k + 12), j // n * (CH * k + 8)), a)
        W.save(sys.argv[sys.argv.index('--preview') + 1])
    else:
        S.save(OUT, optimize=True); UI = os.path.join(os.path.dirname(OUT), '..', 'ui'); from relics import plate, ramp
        def dost(F):   # a sparrow with a heart over it
            F.tube([(3, 16), (8, 16)], 1, 2, ramp('6a4430 a87448')); F.ball(11, 15.4, 5.6, 4.8, ramp('6a4430 a87448 d8a878')); F.ball(12.6, 17, 3.8, 3, ramp('dcc6a4 f6eddc'), edge=None); F.ball(16, 10.6, 4.2, 3.8, ramp('8a4a2a b8683c')); F.ball(17, 12, 2.8, 2.2, ramp('dcc6a4 fffaf0'), edge=None)
            F.rows(16, 10, ['kk', 'kk'], {'k': (28, 26, 30)}); F.rows(20, 11, ['oo', 'o.'], {'o': (240, 160, 50)}); F.rows(4, 2, ['.rr.rr.', 'rwrrrrr', 'rrrrrrd', '.rrrrd.', '..rrd..', '...d...'], {'r': (238, 74, 86), 'w': (255, 220, 214), 'd': (178, 34, 60)})
        plate('1f5a3a 2f7a4a 4a9a5a 78bc74', dost).resize((96, 96), 0).save(os.path.join(UI, 'ic_dost.png'), optimize=True)
        for n, (r, w, d) in {'ht': ('ee4a56', 'ffd0c8', 'b2223c'), 'ht_o': ('7a4a28', '7a4a28', '6a3e20')}.items():
            im = Image.new('RGBA', (7, 6)); [im.putpixel((i, j), tuple(int({'r': r, 'w': w, 'd': d}[c][k:k + 2], 16) for k in (0, 2, 4)) + (255,)) for j, q in enumerate(['.rr.rr.', 'rwrrrrr', 'rrrrrrd', '.rrrrd.', '..rrd..', '...d...']) for i, c in enumerate(q) if c != '.']; im.save(os.path.join(UI, 'kit', n + '.png'), optimize=True)
    print(len(F), 'animals', S.size)

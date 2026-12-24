# New costumes, cut for the pack's ninja: the body, hands and feet of every pose come from the pack's own red ninja (dyed),
# the head is drawn here by hand, once from the front, once from the side and once from behind. One letter is one pixel;
# rows run from two above the pack's 16 x 16 frame (ears, horns) down to the chin. Eight letters are a left half: the right
# half is its mirror one tone darker. body = the cloth (light, middle, dark) and the hands (light, dark).
#   py tools/tailor.py --preview out.png          tools/build_creatures.py puts them into the atlas and cuts the portraits
import json, os, sys
import numpy as np
from PIL import Image
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); INK = (0x14, 0x1b, 0x1b)
DARK = {'d': 'c', 'c': 'b', 'b': 'a', 's': 'S', 'g': 'G', 'o': 'O', 'w': 'W', 'n': 'N', 'p': 'P', 'm': 'n'}


def H(pal, body, front, side, back): return dict(pal=dict(q.split('=') for q in pal.split()), body=body.split(), front=front.split(), side=side.split(), back=back.split())


SKIN = 'ffc79a e0905e'
HEADS = {
 # Yılın Koyunu: a hood of wool, two curled horns
 'Koyun': H('a=a99cc4 b=cbbfe0 c=e6dcf2 d=ffffff g=ffd884 G=c98a3a h=8a5a24 s=ffd9b8 S=eeb08c p=ff9a9a P=e27f7c', 'ffffff e2d8f0 a99cc4 ffd9b8 eeb08c', '''
.....kkk ...kkddd ..kddcdd .kkkkddc kggGkdcd kgkkGkdd kgkgGkcc kGkkGkbb .kGGksss ..kkssss ..ksskss ..ksskss ..kpssss ...kkccc .....kkk''', '''
......kkkk...... ....kkdddckk.... ...kddcdddccbk.. ..kdddddcdccbbk. .kddcdddddcccbbk .kddddkkkkdccbbk .kcddkgggGkccbbk .kbbkgkkkGGkccbk .ksskgkgGkGkccbk ksssskgkkkGkbbbk kskskkGGGGkcbbk. kskssSkkkkccbbk. .kpssSkcccccbk.. ..kkkkkbbbbkk... .......kkkk.....''', '''
.....kkk ...kkddd ..kddcdd .kdddddc kkkkdcdd kggGkddd kgkkGkdc kgkgGkcd kGkkGkcc .kGGkcdc ..kkdccc ..kbccbc ..kbbccb ...kkbbb .....kkk'''),
 # Tilki Maskesi: a white fox mask tied over an indigo hood
 'FoxMask': H('a=9a92b8 b=cfc8dc c=f6eff0 d=ffffff o=f7a052 O=d86a34 r=d8344a n=4a4a9c N=2c2c66 w=ffffff W=d6d0dc', '6a6ac8 4a4a9c 2c2c4e ' + SKIN, '''
..kk.... .kook... .korokkk .korocdd .koccddd .kcddddr kcddddrd kcdddddd kcrkkddd kcckkkcd kdrcccck .kdrccck .kkccdkk ..kkcccc ....kkkk''', '''
......kk........ .....kOok....... .....kOrok...... ...kkkoorokk.... ..kddccoooknk... .kdddcccccknnk.. .kdrdccccckNnnk. .kddcccccckNnnk. kcckkccccrkNnnnk kdddkkccccckNnnk kkdddcccrrckNnnk .kkddccccckNnnk. ...kkkcccckNnk.. .....kkkkkkkk... ................''', '''
..kk.... .kook... .kookkkk .kooknnn ..kknnnn .knnnnnn .knnnnnn knnnnnnn kwwwwwww knnnnnnn knnnnnnn kNnnnnnn .kNnnnnn ..kkNNNN ....kkkk'''),
 # Gece Kedisi
 'NightCat': H('a=17142c b=2b264a c=48417a d=7a70b4 y=ffe14a p=e88aa8 P=c0608a w=ffffff W=d6d0dc', '5a5092 3a3264 211d3a 7a70b4 48417a', '''
.k...... kdk..... kcdk.kkk kcpckddd kcpcdddc kcccdccc kdcccccc kccccccc kcyyyccc kcykyccp kcyyycck kbcccwkk .kbbcccc ..kkbbbb ....kkkk''', '''
.....k.......... ....kdk....k.... ....kcdkkkkdk... ...kkcpcddcpck.. ..kdddccccccck.. .kddccccccccbk.. .kdccccccccbbbk. .kccccccccccbbk. kcyyyccccccbbbk. pckyycccccccbbk. kcyyyccccccbbbk. .kkwcccccccbbk.. ..kkccccccbbbk.. ....kkbbbbbkk... ......kkkkk.....''', '''
.k...... kdk..... kcdk.kkk kcccdddc kccccccc kccccccc kccccccc kccccccc kbcccccc kbcccccc kbbccccc .kbbcccc .kbbbbbb ..kkbbbb ....kkkk'''),
 # Mercan Samurayı: a helmet with a pair of claws
 'CoralSam': H('a=4a1230 b=822038 c=c23a42 d=ee6450 g=ffcf5a G=c07a26 e=ffe14a r=e8506c w=fff2d8 W=d8c09a', 'ee6450 c23a42 5a1a34 ffcf5a c07a26', '''
.kk..... kddk.... kdkdk... kckckkkd .kccckdd ..kkkddc .kkddccg kkdccccg kdccccgg kggggggg kckkkkkk kckeekkk kbckkkrr .kbkrrkw ..kkkkkk''', '''
.......kk....... ..kk..kddk...... .kddk.kdkdk..... .kdkkkkckck..... ..kkkdddcck..... ...kdddcccbkk... ..kgddccccbbbk.. .kgGdccccccbbbk. .kGgcccccccbbbk. .kggggggGGGGGGGk ..kkkkkkcccbbbk. ..keekkkcccbbbk. ..krrrkkcbbbbbk. ...kwrrkkbbbkk.. ....kkkk.kkk....''', '''
.kk..... kddk.... kdkdk... kckckkkk .kcckddd ..kkdddc .kddcccc kddccccc kdcccccc kggggggg kcbcbcbc kbcbcbcb kcbcbcbc .kbbbbbb ..kkkkkk'''),
 # Yılan Şamanı: a snake's head for a hood
 'SnakeSha': H('a=1c4a48 b=2f7452 c=58a64f d=9fd25a y=ffe14a w=ffffff W=d6d0dc s=ffc79a S=e0905e r=d8344a', 'd8b45a a87a34 2f4a3a ' + SKIN, '''
........ ....kkkk ..kkdddd .kdddccc kddcccbc kdyycccc kdykcccc kcccccbc kccccccc kwkwkkwk kkssssss ckskksss kcssssss .kcsssrr ..kkcccc''', '''
................ .....kkkkkk..... ...kkddddddkk... ..kdddccccccbk.. .kddccccccccbbk. kdccyycccccccbbk kccckycccccccbbk kcccccccccccbbbk .kkccccccccccbbk ..wkwkkkcccccbbk ..kssSSkccccbbk. ..kkksSkccccbbk. ..ksssSkcccbbk.. ...kkkkcccbbk... .......kkkkk....''', '''
........ ....kkkk ..kkdddd .kdddcdb kddcccbd kdcccbbb kccccbbd kccccccb kcccccbd kccccbbb kbccccbd kbcccccb .kbcccbb ..kkbbbb ....kkkk'''),
 # Fırtına Keşişi: a straw hat, a white beard
 'StormMonk': H('a=7a4e1e b=b07a34 c=dcae5a d=f8dc96 s=ffc79a S=e0905e w=f6f2ff W=c4c8e4 n=e8ecff N=b0b8dc', '7cacec 4a78c8 2c3a78 ' + SKIN, '''
........ .......k ......kd .....kdd ....kddc ...kddcc ..kddccb .kddccbc kddccbcc kcccbccc .kkkkkkk ..kskkss ..kSssss ...kwwww ....kwww''', '''
................ .......kk....... ......kddk...... .....kddcck..... ....kddccbck.... ...kddccbccbk... ..kddccbccbbbk.. .kddccbccbbcbbk. kccccbcccbbbbbbk .kkkkkkkkkkkkkk. ...kkssSSnk..... ...ksssSSnk..... ...kwwwSSk...... ....kwwwkk...... .....kkk........''', '''
........ .......k ......kd .....kdd ....kddc ...kddcc ..kddccb .kddccbc kddccbcc kcccbccc .kkkkkkk ...knnnn ...knnnn ....kkkk ........'''),
 # Panda
 'Panda': H('a=9aa0b8 b=cfd4e4 c=f4f4fa d=ffffff n=34324a N=24223a m=5c5a7a w=ffffff W=ffffff', '4a4860 34324a 1e1c2e 34324a 24223a', '''
.kkk.... knmnk... knnnkkkk .knccddd ..kcdddd .kcddddd kcdddddd kcdnnddd kcnnnndd kcnwnndd kcnnnndk kbcnndkk .kbcdddk ..kbcccc ...kkkkk''', '''
.......kkk...... ......knmnk..... ...kkkknnnk..... ..kdddcknnkkk... .kddddcccccbbk.. kdddddccccccbbk. kdnnddccccccbbk. knnnndccccccbbk. knwnndcccccccbbk kknnddcccccccbbk kkdddcccccccbbk. .kkkdccccccbbbk. ...kccccccbbbk.. ....kkbbbbbkk... ......kkkkk.....''', '''
.kkk.... knmnk... knnnkkkk .knkdddd ..kddddc .kdddccc kddccccc kdcccccc kccccccc kccccccc kbcccccc kbbccccc .kbbcccc ..kkbbbb ....kkkk'''),
 # Büyük Şogun: a navy helmet under a golden crescent, a red mask
 'Shogun': H('a=161c3a b=28345e c=43568c d=7a94cc g=ffd84a G=d0962a r=d8344a w=fff2d8 W=d8c09a e=ffffff', '5a70a8 38487c 1c2444 ffd84a d0962a', '''
kk...... kgk..... kggk.... .kggkkkk ..kggggg ..kkdggg .kddccgg kddccccc kdcccbcb kggggggg kckkkkkk kckeekkk kbkkrrrr .kkrwrwr ..kkkkkk''', '''
.kk............. .kgk............ .kggk..kkkk..... ..kggkkddddkk... ...kggddcccbbk.. ...kGgdccccbbbk. ..kdGgcccccbbbk. .kddccccccbbbbk. .kdccccccbbbbbk. .kggggGGGGGGGGGk ..kkkkkkccbbbbk. ..keekkkcbbbbbk. ..krrrrkbbbbbbk. ...krwrkkbbbkk.. ....kkkk.kkk....''', '''
kk...... kgk..... kggk.... .kggkkkk ..kkkddd ..kkdddc .kddcccc kddccccc kdcccccc kggggggg kcbcbcbc kbcbcbcb kcbcbcbc .kbbbbbb ..kkkkkk'''),
 # Kiraz Dansçısı: a blossom in the hair
 'Sakura': H('n=3a3048 N=2a2236 m=66587e s=ffe4d0 S=eebca4 p=ffb0cc P=e0709c y=ffd84a r=d8344a', 'ffc4da f08ab0 a84a78 ffe4d0 eebca4', '''
.....kkk ....knmm .kkkknnn .knmnkkkknnkppk. knmmnnnnnnnpyPk. knmnnnnnnnnkPPk. knmnnnnn knnnsnsn knnsssss knsssssssssssNNk knskkssssskkSNNk knspssssssspSNNk knnsssrr .kksssss ...kkkkk''', '''
.........kkk.... ........knmmk... ....kkkkknnnk... ...knmmmnnkkk... ..knmmnnnkppk... ..knnnnnnpyPk... .knnnnnnnkPPk... .knsnnnnnnnnk... .ksssnnnnnnnk... .ksssssnnnnnk... .kkkssSnnnnnk... .ksspsSnnnnk.... .krssSSnnnk..... ..kkkSSnkk...... .....kkk........''', '''
.....kkk ....knmm ....knnn ..kkkkkknnkppk.. .knmmnnnnnnpyPk. knmmnnnnnnnkPPk. knmnnnnn knnnnnnn knnnnnnn knnnnnnn knnnnnnn knnnnnnn .knnnnnn ..kknnnn ....kkkk'''),
 # Gölge: nothing but two eyes
 'Shade': H('a=0c0a18 b=1c1832 c=362c5c d=6a58a8 r=ff4a5a R=b01c38', '362c5c 241e40 120f22 6a58a8 362c5c', '''
........ ....kkkk ..kkdccc .kddcccb .kdccccb kdcccbbb kccbbbaa kcbbaaaa kcbaaaaa kbarraaa kbaaRraa kbaaaaaa .kbbaaaa ..kkbbbb ....kkkk''', '''
................ .....kkkkkk..... ...kkdcccccbk... ..kddcccccbbbk.. .kddccccccbbbbk. .kdccccccbbbbbk. .kcbbbccccbbbbbk .kbaaabcccbbbbbk .kaaaaabccbbbbbk .krraaaabcbbbbbk .kaRraaabbbbbbk. .kaaaaaabbbbbbk. ..kaaaabbbbbbk.. ...kkbbbbbbkk... .....kkkkkk.....''', '''
........ ....kkkk ..kkdccc .kddcccc .kdccccc kdcccccc kccccccc kccccccb kcccccbb kbccccbb kbcccbbb kbbccbbb .kbbbbbb ..kkbbbb ....kkkk'''),
 # Daruma
 'DaruHood': H('a=74182f b=b32c40 c=e24350 d=ff8a76 w=fff0d8 W=e8d0b0 n=3a2438 N=2a1828 g=ffcf4a G=c08a2a', 'e24350 b32c40 5a1626 fff0d8 e8d0b0', '''
........ ....kkkk ..kkdddd .kddcccc kddccccc kdccwwww kdcnnwww kcwwnnww kcwkkwww kcwkkwww kcwwwwww kbcnnnnn kbccwkkk .kbccccc ..kkgggg''', '''
................ .....kkkkkk..... ...kkddddcckk... ..kdddccccccbk.. .kddcccccccccbk. .kwwwdccccccbbk. kwwwwwdccccccbbk knnwwwdccccccbbk kwkwwwdccccccbbk kwkwwwdccccccbbk kwwwwwdccccccbbk .knnnwdcccccbbk. .kkwwdcccccbbbk. ..kkcccccbbbkk.. ...kkgggggkk....''', '''
........ ....kkkk ..kkdddd .kddcccc kddccccc kdcccccc kccccccg kcccccgc kcccccgc kccccccg kbcccccc kbcccccc .kbccccc ..kbbbbb ...kgggg'''),
}

# three more ninjas for the squad itself
TEAM = {
 # Ayaz: a hood of ice with a fur rim
 'NinjaAyaz': H('a=1f3f78 b=3a74b8 c=6ab4e4 d=b4e6ff w=ffffff W=c8dcf0 s=ffd9b8 S=eeb08c i=dffaff I=8fd4f4', '9ad8f8 5a9cd8 2c5490 ffffff c8dcf0', '''
.......k ...k..ki ..kikkid ..kIikdd .kkddddd .kdddccc kdddcccc kdcwwwww kcwwssss kcwssnss kcwsnnss kcwssnss .kcwwsss ..kkwwww ....kkkk'''.replace('n', 'k'), '''
.....k..k....... ....kik.kik..... ....kiIkiIk.k... ...kkddddddkIk.. ..kdddccccccbk.. .kdddcccccccbbk. .kwwwccccccccbk. kwwssWcccccccbbk kwsssWcccccccbbk kwskssWccccccbbk kwskssWccccccbbk kwskssWcccccbbbk .kwssWWccccbbbk. ..kwwWccccbbbk.. ...kkkkkkkkkk...''', '''
.......k ...k..ki ..kikkid ..kIikdd .kkddddd .kdddccc kddccccc kdcccccc kccccccc kccccccc kccccccc kbcccccc .kbbcccc ..kkwwww ....kkkk'''),
 # Poyraz: goggles under a green hood, the scarf over his mouth
 'NinjaPoyraz': H('a=12463c b=1f7a5a c=3db07a d=8ee8a4 g=ffd05a G=b87424 v=dff8ff V=7cc8ec n=e8f4ea N=a8ccb8 s=ffc79a S=e0905e', '3db07a 1f7a5a 143f38 ffc79a e0905e', '''
........ ........ ....kkkk ..kkdddd .kdddddc .kddcccc kddccccc kggggggg kgkkkkkg kgkvVVkg kgkVVVkg kckkkkks kcnnnnnn .knnnnnn ..kkkkkk''', '''
................ ................ .....kkkkkk..... ...kkddddcckk... ..kdddcccccbbk.. ..kddcccccccbbk. .kddccccccccbbk. .kgggggggGGGGGk. kkkkkgccccccbbk. kvVVkgccccccbbk. kVVVkgccccccbbk. .kkkkscccccbbbk. .knnnnnncccbbbk. ..knnnnnnccbbk.. ...kkkkkkkkkk...''', '''
........ ........ ....kkkk ..kkdddd .kdddddc .kddcccc kddccccc kggggggg kccccccc kccccccc kccccccc kbcccccc kbbccccc .knnnnnn ..kkkkkk'''),
 # Şifa: a white hood, a lotus over the forehead
 'NinjaSifa': H('a=8a6a9c b=c4a8d0 c=ece0f2 d=ffffff p=ff9ec4 P=d8609a q=ffd6e6 y=ffd84a s=ffd9b8 S=eeb08c h=a84a6a', 'ffffff d8c4e4 a07cb8 ffd9b8 eeb08c', '''
........ .......k ....kkkp ..kkddkp .kdddkpq .kddkppq kddckpqy kdccckpp kccsssss kcsssnss kcssnsns kccsssss .kccssss ..kkcccc ....kkkk'''.replace('n', 'k'), '''
................ ................ ....kkkkkk...... ...kddddcckk.... ..kpdddccccbkk.. .kpqpdcccccbbk.. .kqqpcccccccbbk. .kppccccccccbbk. .kssscccccccbbbk .kskssccccccbbbk .kksssccccccbbbk .kssshcccccbbbk. ..ksscccccbbbk.. ...kkccccbbkk... .....kkkkkk.....''', '''
........ ........ ....kkkk ..kkdddd .kdddddc .kddcccc kddccccc kdcccccc kccccccc kccccccc kccccccc kbcccccc .kbccccc ..kkbbbb ....kkkk'''),
}


def half(rows):
    g = np.full((15, 16), '.')
    for y, r in enumerate(rows):
        if len(r) == 16: g[y] = list(r)
        elif len(r) == 8: g[y, :8] = list(r); g[y, 8:] = [DARK.get(c, c) for c in r[::-1]]
        else: raise SystemExit(f'row {y} has {len(r)} letters: {r}')
    return g


_doll = None
def doll():   # the red ninja's poses: letters L M D for the cloth, H h for the hands, k ink, '.' nothing; and how far the head has moved
    global _doll
    if _doll: return _doll
    s = open(os.path.join(G, 'assets', 'atlas.js'), encoding='utf8').read(); F = json.loads(s[s.index('{'):s.rindex('}') + 1])['frames']; im = Image.open(os.path.join(G, 'assets', 'atlas.png')).convert('RGBA'); _doll = {}
    MAP = {'e0394c': 'L', '8f3e56': 'M', '3b3643': 'D', 'ef914f': 'H', 'd14b34': 'h', 'e46d3a': '*', 'f1c471': '*', 'ffffff': '*'}
    for d in 'dlu':
        for f in ('0', '1', '2', '3', 'a', 'j'):
            q = F[f'h_RedNinja3_{d}{f}']; c = np.asarray(im.crop((q[0], q[1], q[0] + q[2], q[1] + q[3]))); g = np.full((18, 16), '.')
            for y in range(16):
                for x in range(16):
                    if c[y, x, 3] > 127: h = '%02x%02x%02x' % tuple(c[y, x, :3]); g[y + 2, x] = MAP.get(h, 'k')
            top = next(y for y in range(18) if 'kkkkkkkk' in ''.join(g[y])); _doll[d + f] = (g, top - 3)
    return _doll


def frames(name):
    c = HEADS.get(name) or TEAM[name]; pal = {k: tuple(int(v[i:i + 2], 16) for i in (0, 2, 4)) for k, v in c['pal'].items()}; pal['k'] = INK
    for k, v in zip('LMDHh', c['body']): pal[k] = tuple(int(v[i:i + 2], 16) for i in (0, 2, 4))
    head = {'d': half(c['front']), 'l': half(c['side']), 'u': half(c['back'])}; out = {}
    for k, (g, o) in doll().items():
        q = np.full((20, 16), '.'); hand = np.isin(g, ['H', 'h']); near = hand.copy()
        for ax, st in ((0, 1), (0, -1), (1, 1), (1, -1)): near |= np.roll(hand, st, ax)
        for y in range(18):
            for x in range(16):
                ch = g[y, x]
                if ch == '.' or ch == '*': continue
                low = y - 2 >= (11 if k[0] == 'l' and x > 6 else 9) + o   # from the side nothing of the old hood may hang behind the neck
                if low or hand[y, x] or (ch == 'k' and near[y, x]): q[y + 2, x] = ch
        h = head[k[0]]
        for y in range(15):
            for x in range(16):
                yy = y + o + 2
                if h[y, x] != '.' and 0 <= yy < 20: q[yy, x] = h[y, x]
        if k == 'ua':   # the squad looks up the field: the throwing hand shows above the head, right on its rim
            for x in range(16):
                for y in range(3): q[y, x] = q[y, x] if q[y, x] not in 'Hh' else '.'
            q[(q == 'H') | (q == 'h')] = np.where((np.arange(20)[:, None] * np.ones((1, 16), int))[(q == 'H') | (q == 'h')] < 8, '.', q[(q == 'H') | (q == 'h')])
            top = min(y for y in range(20) for x in (4, 5) if h[max(0, y - 2 - o) if y - 2 - o < 15 else 14, x] != '.' and y - 2 - o >= 0)
            for x, ch in zip(range(3, 7), 'kHhk'): q[top - 1, x] = ch
            for x in (4, 5): q[top - 2, x] = 'k'
        elif k[1] == 'a':   # the throwing hand is in front of everything
            for y in range(18):
                for x in range(16):
                    if hand[y, x] or (g[y, x] == 'k' and near[y, x] and y >= 9): q[y + 2, x] = g[y, x]
        out[k] = q
    for f in '0123aj': out['r' + f] = out['l' + f][:, ::-1]
    ims = {}
    for k, q in out.items():
        a = np.zeros((20, 16, 4), np.uint8)
        for y in range(20):
            for x in range(16):
                if q[y, x] != '.':
                    if q[y, x] not in pal: raise SystemExit(f'{name} {k}: letter {q[y, x]} has no colour')
                    a[y, x, :3] = pal[q[y, x]]; a[y, x, 3] = 255
        ims[k] = Image.fromarray(a, 'RGBA')
    top = min(i.getbbox()[1] for i in ims.values()); return {k: i.crop((0, top, 16, 20)) for k, i in ims.items()}


if __name__ == '__main__':
    K = 6; fr = ['d0', 'd1', 'da', 'dj', 'l0', 'l1', 'la', 'lj', 'u0', 'u1', 'ua', 'uj']; L = [n for n in (*HEADS, *TEAM) if len(sys.argv) < 4 or n in sys.argv[3:]]; W = Image.new('RGBA', (len(fr) * 18 * K, len(L) * 21 * K), (104, 132, 112, 255))
    for j, n in enumerate(L):
        p = frames(n)
        for i, k in enumerate(fr): im = p[k]; W.alpha_composite(im.resize((im.width * K, im.height * K), 0), (i * 18 * K, j * 21 * K + (20 - im.height) * K))
    W.convert('RGB').save(sys.argv[sys.argv.index('--preview') + 1]); print(len(L), W.size)

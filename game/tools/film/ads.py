# The three short films: what is on the screen at every picture (60 a second)
#   src: where a source has its picture 0 on the time line; cut: which source is shown from when on; U: the passages (cubes that turn over, or a star that cuts the picture in two)
FPS = 60
LEN = dict(L0=108, L1=72, L2=72, L3=72, L4=72, L5=72, L6=72, L7=72, L8=72, L9=180, L10=36, P=576, N0=192, N1=192, N2=168, N3=240, E=288, G0=48, G1=48, G2=48, G3=48, H=192, K=192, I=504)   # E..I are shots of the long film
A = dict(
    L=dict(n=1008, loop=True, src={**{f'L{k}': 108 + 72 * (k - 1) for k in range(1, 10)}, 'L0': 0, 'lg': 816 - 20, 'L10': 972},
           cut=[(f'L{k}', 0 if k == 0 else 108 + 72 * (k - 1)) for k in range(10)] + [('U0', 816), ('lg', 852), ('U1', 954), ('L10', 990)],
           words=[('q', .10, 2.5), ('s', 14.35, 15.85), ('end', 14.55, 15.88)]),
    P=dict(n=862, src=dict(P=0, pg=413, L9=728 - 46), cut=[('P', 0), ('U2', 558), ('pg', 606), ('U3', 728), ('L9', 764)], words=[('p1', .12, 1.95), ('p2', 2.95, 4.70), ('p3', 5.75, 7.02), ('end', 13.10, 99)]),
    N=dict(n=1056, src=dict(N0=0, N1=192, N2=384, N3=552, no=792 - 110, L9=930 - 46), cut=[('N0', 0), ('N1', 192), ('N2', 384), ('N3', 552), ('no', 792), ('U4', 930), ('L9', 966)], words=[('n1', .15, 1.95), ('n2', 9.35, 10.75), ('end', 16.48, 99)]),
    # for the store page: mostly the real game, the film's best moments between; no words but the name. Every cut lies on a beat (24 pictures)
    S=dict(n=2064, src=dict(E=-120, s1=132, s2=254, s3=302, g4=350, G0=456, G1=504, bk=552, G2=600, bl=648, G3=696, bh=744, pk=792, up=888, ws=984, tm=1032, sk=1080, vl=1128, ld=1176, K=1416, boss=1326, I=1704),
           quick=dict(I=(140, 213, 72)), flash=[(552, .5, 10), (648, .5, 10), (744, .5, 10), (1608, .92, 16)],
           cut=[('E', 0), ('U5', 132), ('s1', 180), ('U6', 254), ('s2', 290), ('U7', 302), ('s3', 338), ('U8', 350), ('g4', 386), ('T4', 450), ('G0', 486), ('G1', 504), ('bk', 552), ('G2', 600), ('bl', 648), ('G3', 696), ('bh', 744),
                ('pk', 792), ('up', 888), ('ws', 984), ('tm', 1032), ('sk', 1080), ('vl', 1128), ('ld', 1176), ('K', 1464), ('boss', 1608), ('T5', 1704), ('I', 1752)], words=[]))
U = dict(U0=dict(ad='L', at=816, n=36, a='L9', b='lg', kind='cut', ang=.62, way=1), U1=dict(ad='L', at=954, n=36, a='lg', b='L10', kind='cut', ang=-.55, way=-1),
         U2=dict(ad='P', at=558, n=48, a='P', b='pg', kind='flip', at0=(0, 0, .6), gold='ffb040'), U3=dict(ad='P', at=728, n=36, a='pg', b='L9', kind='cut', ang=.62, way=1), U4=dict(ad='N', at=930, n=36, a='no', b='L9', kind='cut', ang=-.55, way=-1),
         U5=dict(ad='S', at=132, n=48, a='E', b='s1', kind='flip', at0=(0, 0, -2.7), gold='ffb040'), U6=dict(ad='S', at=254, n=36, a='s1', b='s2', kind='cut', ang=.62, way=1), U7=dict(ad='S', at=302, n=36, a='s2', b='s3', kind='cut', ang=-.55, way=-1), U8=dict(ad='S', at=350, n=36, a='s3', b='g4', kind='cut', ang=1.02, way=1))
FILM_T = dict(T4=450, T5=1704)   # the long film's own passages, where the store cut uses them
def own(ad, n, f):   # quick: a quiet stretch of a shot runs faster (from, to, pictures saved), with a soft start and end
    q = f - A[ad]['src'][n]; k = A[ad].get('quick', {}).get(n)
    if k: u = min(1, max(0, (q - k[0]) / (k[1] - k[0]))); q = int(round(q + k[2] * u * u * (3 - 2 * u)))
    return max(0, min(LEN.get(n, 9999) - 1, q))
def at(ad, f): C = A[ad]['cut']; k = max(i for i, (_, s) in enumerate(C) if s <= f); n = C[k][0]; return (n, f - U[n]['at']) if n in U else (n, f - FILM_T[n]) if n in FILM_T else (n, own(ad, n, f))
WORDS = {   # [size of a letter's pixel, height on the screen 0..1, lines]; * = golden
    'tr': dict(q=[7.5, .165, ['say bakalım,', 'kaç tane *vuracak?']], s=[8, .165, ['kaç *saydın?']], p1=[8, .135, ['*1. bölümdeki ben']], p2=[8, .135, ['*10. bölümdeki ben']], p3=[8, .135, ['*100. bölümdeki ben']], n1=[7.5, .735, ['telefonu şarja', 'takıp uyudum']], n2=[7.5, .765, ['sabah bi baktım']], end=[6, .578, ["Google Play'de ücretsiz"]])}
if __name__ == '__main__':
    import json, sys; print(json.dumps(WORDS[sys.argv[1]], ensure_ascii=False))

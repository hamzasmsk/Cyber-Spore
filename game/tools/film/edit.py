# The cut of the film: what is on the screen at every picture (60 a second; a beat of the music is 24 pictures)
FPS, BEAT = 60, 24
S = dict(A=0, B=288, C=480, D=912, E=1104, G0=1680, G1=1728, G2=1776, G3=1824, H=1872, K=2064, I=2352)          # where a Blender shot has its picture 0
LEN = dict(A=288, B=192, C=432, D=192, E=288, G0=48, G1=48, G2=48, G3=48, H=192, K=192, I=504)
GAME = dict(g1=(1356, 0), g2=(1478, 0), g3=(1526, 0), g4=(1574, 0), boss=(2256, 282))                           # the real game: the film's picture at which its picture n is shown
T = [dict(kind='flip', at=1356, n=48, a='E', b='g1'), dict(kind='cut', at=1478, n=36, a='g1', b='g2'), dict(kind='cut', at=1526, n=36, a='g2', b='g3'), dict(kind='cut', at=1574, n=36, a='g3', b='g4'), dict(kind='burst', at=1674, n=36, a='g4', b='G0'), dict(kind='flip', at=2352, n=48, a='boss', b='I')]
CUT = [('A', 0), ('B', 288), ('C', 480), ('D', 912), ('E', 1104), ('T0', 1356), ('g1', 1404), ('T1', 1478), ('g2', 1514), ('T2', 1526), ('g3', 1562), ('T3', 1574), ('g4', 1610), ('T4', 1674), ('G0', 1710), ('G1', 1728), ('G2', 1776), ('G3', 1824), ('H', 1872), ('K', 2064), ('boss', 2256), ('T5', 2352), ('I', 2400)]; END = 2856
def at(f):   # the film's picture -> (source, its own picture)
    k = max(i for i, (_, s) in enumerate(CUT) if s <= f); n = CUT[k][0]
    return (n, f - T[int(n[1:])]['at']) if n[0] == 'T' else (n, own(n, f))
def own(n, f): return max(0, min(LEN[n] - 1, f - S[n])) if n in S else f - GAME[n][0] + GAME[n][1]

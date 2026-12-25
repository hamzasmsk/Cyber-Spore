# py clipsheet.py out.png name:a,b,c ... [--w 230]   pictures of the real game's clips side by side, one row a clip
import sys, os, cv2, numpy as np
A = sys.argv[1:]; w = 230
if '--w' in A: i = A.index('--w'); w = int(A[i + 1]); del A[i:i + 2]
H = os.path.dirname(os.path.abspath(__file__)); R = []
for a in A[1:]:
    n, q = a.split(':'); c = cv2.VideoCapture(f'{H}/../g/{n}-tr.mp4'); k = int(c.get(7)); I = np.linspace(0, k - 1, int(q[1:])).astype(int) if q[0] == 'n' else [int(x) for x in q.split(',')]; L = []
    for i in I: c.set(1, int(i)); ok, f = c.read(); L.append(cv2.putText(cv2.resize(f, (w, w * 16 // 9), interpolation=cv2.INTER_AREA), f'{n} {i}', (4, 30), 0, .5, (255, 255, 255), 2) if ok else np.zeros((w * 16 // 9, w, 3), np.uint8))
    R.append(np.hstack(L))
m = max(r.shape[1] for r in R); cv2.imwrite(A[0], np.vstack([np.pad(r, ((0, 0), (0, m - r.shape[1]), (0, 0))) for r in R])); print(m, sum(r.shape[0] for r in R))

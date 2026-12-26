# The moving pictures that lie on the cubes of the passages: seq.py 0,1,4 [step]   ->  ../seq/T0/a/0001.jpg
import sys, os, json; import cv2, numpy as np; from multiprocessing import Pool; import post, edit
HERE = os.path.dirname(os.path.abspath(__file__)); Q = [cv2.IMWRITE_JPEG_QUALITY, 97, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, 0x111111]; _r = {}
def shot(n, f):
    if n not in _r: p = f'{HERE}/../fr/{n}/rays.json'; _r[n] = json.load(open(p)) if os.path.exists(p) else []
    p = f'{HERE}/../fr/{n}/{f:04d}.exr'
    if not os.path.exists(p): p = f'{HERE}/../fr/{n}/{f // 2 * 2:04d}.exr'   # the pictures between come later
    return (post.develop(post.load(p), n[0], ray=_r[n][f] if _r[n] else None) * 255 + .5).astype(np.uint8)
def one(a): k, side, n, i, f = a; d = f'{HERE}/../seq/T{k}/{side}'; os.makedirs(d, exist_ok=True); cv2.imwrite(f'{d}/{i:04d}.jpg', shot(n, f), Q)
if __name__ == '__main__':
    J = []; step = int(sys.argv[2]) if len(sys.argv) > 2 else 1
    for k in map(int, sys.argv[1].split(',')):
        t = edit.T[k]
        for side in 'ab':
            n = t[side]; W = [(i, edit.own(n, t['at'] + i)) for i in range(0, t['n'], step)]
            if n in edit.S: J += [(k, side, n, i, f) for i, f in W]
            else:
                c = cv2.VideoCapture(f'{HERE}/../g/{n}-tr.mp4'); d = f'{HERE}/../seq/T{k}/{side}'; os.makedirs(d, exist_ok=True); c.set(cv2.CAP_PROP_POS_FRAMES, W[0][1]); g = W[0][1]
                for i, f in W:
                    while g < f: c.grab(); g += 1
                    ok, q = c.read(); g += 1; p = q if ok else p; cv2.imwrite(f'{d}/{i:04d}.jpg', p, Q)   # past the end of a clip its last picture stays
    with Pool(5) as p: list(p.imap_unordered(one, J, 4))
    print(len(J), 'pictures developed')

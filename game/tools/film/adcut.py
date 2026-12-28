# A short film put together: pictures, words, sound.   py adcut.py AD out.mp4 [--step 2] [--scale .5] [--from s --to s] [--sheet out.png every] [--crf 15] [--txt folder] [--snd file.wav]
import sys, os, json, subprocess, math, time; os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'; import cv2, numpy as np; from multiprocessing import Pool
import post, ads
HERE = os.path.dirname(os.path.abspath(__file__)); AD = sys.argv[1]; A = sys.argv[2:]; FILM = ads.A[AD]; END = FILM['n']
def opt(n, d): return type(d)(A[A.index('--' + n) + 1]) if '--' + n in A else d
STEP, SCALE, FROM, TO, CRF, TXT = opt('step', 1), opt('scale', 1.), opt('from', 0.), opt('to', END / 60), opt('crf', '15'), opt('txt', f'{HERE}/../txta'); W, H = int(1080 * SCALE), int(1920 * SCALE)
WORDS = FILM['words']
_c = {}
def words():
    if 'w' not in _c:
        I = json.load(open(f'{TXT}/words.json')); D = {}
        for k, v in I.items():
            L = []
            for i, (x, y, w, h) in enumerate(v['boxes']): p = cv2.imread(f'{TXT}/{k}_{i}.png', cv2.IMREAD_UNCHANGED); m = 60; x0, y0, x1, y1 = max(0, x - m), max(0, y - m), min(1080, x + w + m), min(1920, y + h + m); c = p[y0:y1, x0:x1].astype(np.float32) / 255; c[..., :3] *= c[..., 3:]; L.append((c, x0, y0, x + w / 2, y + h / 2))
            D[k] = L
        _c['w'] = D
    return _c['w']
def back(u, s=2.2): u = min(1, max(0, u)) - 1; return u * u * ((s + 1) * u + s) + 1
def write(f, t):   # the words come in one after the other, with a little spring
    for k, a, b in WORDS:
        if not a <= t < b + .16: continue
        for i, (c, x0, y0, cx, cy) in enumerate(words()[k]):
            u = (t - a - i * .07) / .20
            if u <= 0: continue
            o = max(0, (t - b) / .16); al = min(1, u * 3) * (1 - o); sc = (1.42 - .42 * back(u) if k != 'end' else .7 + .3 * back(u, 1.6)) * (1 + .05 * o); dy = (34 * (1 - back(u, 1.2)) - 16 * o); m = np.float32([[sc * SCALE, 0, (cx - sc * (cx - x0)) * SCALE], [0, sc * SCALE, (cy + dy - sc * (cy - y0)) * SCALE]])
            X0, Y0 = int(math.floor(m[0, 2])), int(math.floor(m[1, 2])); w_, h_ = int(c.shape[1] * sc * SCALE) + 3, int(c.shape[0] * sc * SCALE) + 3; m[0, 2] -= X0; m[1, 2] -= Y0; q = cv2.warpAffine(c, m, (w_, h_), flags=cv2.INTER_AREA if SCALE < 1 else cv2.INTER_LINEAR) * al; x1, y1, x2, y2 = max(0, X0), max(0, Y0), min(W, X0 + w_), min(H, Y0 + h_)
            if x2 > x1 and y2 > y1: q = q[y1 - Y0:y2 - Y0, x1 - X0:x2 - X0]; f[y1:y2, x1:x2] = f[y1:y2, x1:x2] * (1 - q[..., 3:]) + q[..., :3]
def picture(n, i):
    if n not in ads.LEN and n not in ads.U and n not in ads.FILM_T:
        g = cv2.imread(f'{HERE}/../gf/{n}/{i:04d}.jpg')
        if g is None: k = sorted(os.listdir(f'{HERE}/../gf/{n}'))[-1]; g = cv2.imread(f'{HERE}/../gf/{n}/{k}')
        return (cv2.resize(g, (W, H), interpolation=cv2.INTER_AREA) if SCALE != 1 else g).astype(np.float32) / 255
    p = f'{HERE}/../fr/{n}/{i:04d}.exr'
    if not os.path.exists(p): p = f'{HERE}/../fr/{n}/{i // 2 * 2:04d}.exr'
    if not os.path.exists(p): return np.full((H, W, 3), .25, np.float32)
    h = post.load(p); h = cv2.resize(h, (W, H), interpolation=cv2.INTER_AREA) if h.shape[0] != H else h
    if n in ads.U or n in ads.FILM_T: return post.flat(h)
    if n not in _c: r = f'{HERE}/../fr/{n}/rays.json'; _c[n] = json.load(open(r)) if os.path.exists(r) else []
    x = post.develop(h, n[0], ray=_c[n][i] if _c[n] and i < len(_c[n]) else None)
    if n == 'N3' and i >= 222: u = min(1, (i - 221) / 15); u = u * u * (3 - 2 * u); x = x * (1 - u) + picture('no', i - 141 + 11) * u   # the telephone's screen becomes the game itself
    return x
def frame(f):
    n, i = ads.at(AD, f); x = picture(n, i); t = f / 60
    for a, k, d in FILM.get('flash', ()):
        if 0 <= f - a < d: u = k * (1 - (f - a) / d) ** 1.6; x = x * (1 - u) + u
    write(x, t); s = np.random.default_rng(f).random((H // 2, W // 2, 1), np.float32); return np.clip(x * 255 + cv2.resize(s, (W, H), interpolation=cv2.INTER_NEAREST)[..., None], 0, 255).astype(np.uint8)   # a breath of grain, so that skies have no steps
def clip(a):   # the pictures of one clip that the film really shows
    n, W = a; d = f'{HERE}/../gf/{n}'; os.makedirs(d, exist_ok=True); m = f'{HERE}/../g/{n}-tr.mp4'; new = os.path.getmtime(m); W = [w for w in W if not os.path.exists(f'{d}/{w:04d}.jpg') or os.path.getmtime(f'{d}/{w:04d}.jpg') < new]
    if not W: return n, 0
    c = cv2.VideoCapture(m); k = 0; L = set(W)
    while k <= W[-1]:
        ok = c.grab()
        if not ok: break
        if k in L: ok, p = c.retrieve(); cv2.imwrite(f'{d}/{k:04d}.jpg', p, [cv2.IMWRITE_JPEG_QUALITY, 97, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, 0x111111])
        k += 1
    return n, len(W)
def games():
    D = {}
    for f in range(END):
        n, i = ads.at(AD, f)
        if n not in ads.LEN and n not in ads.U and n not in ads.FILM_T: D.setdefault(n, set()).add(i)
    if AD == 'N': D['no'] |= set(range(80, 111))   # the picture in the telephone at the end of N3
    with Pool(6) as p: print(p.map(clip, [(n, sorted(w)) for n, w in D.items()], 1))
if __name__ == '__main__':
    SND = opt('snd', f'{HERE}/../snd/{AD}.wav'); t0 = time.time(); a, b = int(FROM * 60) // STEP * STEP, min(END, int(round(TO * 60))); F = range(a, b, STEP)
    if '--games' in A: games(); print('game pictures', round(time.time() - t0)); sys.exit()
    if '--sheet' in A:
        k = A.index('--sheet'); out, ev, cols = A[k + 1], int(A[k + 2]), opt('cols', 16); F = range(a, b, ev)
        with Pool(6) as p: I = p.map(frame, F, 2)
        I = [cv2.putText(cv2.resize(i, (opt('w', 160), opt('w', 160) * 16 // 9), interpolation=cv2.INTER_AREA), f'{f / 60:.2f}', (3, 14), 0, .42, (255, 255, 255), 1) for i, f in zip(I, F)]; h, w = I[0].shape[:2]; I += [np.zeros_like(I[0])] * (-len(I) % cols); cv2.imwrite(out, np.vstack([np.hstack(I[i:i + cols]) for i in range(0, len(I), cols)])); print(out, len(F), 'pictures', round(time.time() - t0), 's'); sys.exit()
    snd = ['-ss', str(FROM), '-t', str((b - a) / 60), '-i', SND] if os.path.exists(SND) else []
    ff = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(60 // STEP), '-i', '-', *snd, '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', opt('preset', 'medium'), '-crf', CRF, '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-shortest', A[0]], stdin=subprocess.PIPE)
    with Pool(int(opt('jobs', 6))) as p:
        for x in p.imap(frame, F, 4): ff.stdin.write(x.tobytes())
    ff.stdin.close(); ff.wait(); print(A[0], len(F), 'pictures', round(time.time() - t0), 's', round(os.path.getsize(A[0]) / 1e6, 1), 'MB')

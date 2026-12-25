# The whole film put together: pictures, words, sound.   py cut.py out.mp4 [--step 2] [--scale .5] [--from s --to s] [--sheet out.png every] [--crf 15] [--txt folder]
import sys, os, json, subprocess, math, time; os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'; import cv2, numpy as np; from multiprocessing import Pool
import post, edit
HERE = os.path.dirname(os.path.abspath(__file__)); A = sys.argv[1:]
def opt(n, d): return type(d)(A[A.index('--' + n) + 1]) if '--' + n in A else d
STEP, SCALE, FROM, TO, CRF, TXT = opt('step', 1), opt('scale', 1.), opt('from', 0.), opt('to', edit.END / 60), opt('crf', '15'), opt('txt', f'{HERE}/../txt'); W, H = int(1080 * SCALE), int(1920 * SCALE)
WORDS = [('a', .45, 3.1), ('b', 5.35, 7.55), ('c1', 8.5, 10.9), ('c2', 11.3, 13.9), ('d', 16.76, 18.05), ('f', 23.66, 25.7), ('l0', 28.20, 28.8), ('g0', 28.14, 28.8), ('l1', 28.96, 29.6), ('g1', 28.9, 29.6), ('l2', 29.76, 30.4), ('g2', 29.7, 30.4), ('l3', 30.56, 31.2), ('g3', 30.5, 31.2), ('lh', 32.98, 34.4), ('h', 32.88, 34.4), ('i', 41.8, 43.5), ('end', 45.50, 99)]
FLASH = [(2256, .92, 16), (2064, .0, 1)]   # white that fades: at, how strong, over how many pictures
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
        if not a <= t < b + (0 if k[0] in 'gl' or k == 'h' else .16): continue   # the names go with their picture
        for i, (c, x0, y0, cx, cy) in enumerate(words()[k]):
            u = (t - a - i * .07) / .20
            if u <= 0: continue
            o = max(0, (t - b) / .16); al = min(1, u * 3) * (1 - o); sc = (1.42 - .42 * back(u) if k != 'end' else .7 + .3 * back(u, 1.6)) * (1 + .05 * o); dy = (34 * (1 - back(u, 1.2)) - 16 * o); m = np.float32([[sc * SCALE, 0, (cx - sc * (cx - x0)) * SCALE], [0, sc * SCALE, (cy + dy - sc * (cy - y0)) * SCALE]])
            X0, Y0 = int(math.floor(m[0, 2])), int(math.floor(m[1, 2])); w_, h_ = int(c.shape[1] * sc * SCALE) + 3, int(c.shape[0] * sc * SCALE) + 3; m[0, 2] -= X0; m[1, 2] -= Y0; q = cv2.warpAffine(c, m, (w_, h_), flags=cv2.INTER_AREA if SCALE < 1 else cv2.INTER_LINEAR) * al; x1, y1, x2, y2 = max(0, X0), max(0, Y0), min(W, X0 + w_), min(H, Y0 + h_)
            if x2 > x1 and y2 > y1: q = q[y1 - Y0:y2 - Y0, x1 - X0:x2 - X0]; f[y1:y2, x1:x2] = f[y1:y2, x1:x2] * (1 - q[..., 3:]) + q[..., :3]
def picture(n, i):
    p = f'{HERE}/../fr/{n}/{i:04d}.exr'
    if n[0] == 'g' or n == 'boss': g = cv2.imread(f'{HERE}/../gf/{n}/{i:04d}.jpg'); return (cv2.resize(g, (W, H), interpolation=cv2.INTER_AREA) if SCALE != 1 else g).astype(np.float32) / 255
    if not os.path.exists(p): p = f'{HERE}/../fr/{n}/{i // 2 * 2:04d}.exr'
    if not os.path.exists(p): return np.full((H, W, 3), .25, np.float32)
    h = post.load(p); h = cv2.resize(h, (W, H), interpolation=cv2.INTER_AREA) if h.shape[0] != H else h
    if n[0] == 'T': return post.flat(h)
    if n not in _c: r = f'{HERE}/../fr/{n}/rays.json'; _c[n] = json.load(open(r)) if os.path.exists(r) else []
    return post.develop(h, n[0], ray=_c[n][i] if _c[n] else None)
def frame(f):
    n, i = edit.at(f); x = picture(n, i); t = f / 60
    for a, k, d in FLASH:
        if 0 <= f - a < d: u = k * (1 - (f - a) / d) ** 1.6; x = x * (1 - u) + u
    write(x, t); x = x * min(1, (f + 4) / 9) * min(1, (edit.END - f) / 14); s = np.random.default_rng(f).random((H // 2, W // 2, 1), np.float32); return np.clip(x * 255 + cv2.resize(s, (W, H), interpolation=cv2.INTER_NEAREST)[..., None], 0, 255).astype(np.uint8)   # a breath of grain, so that skies have no steps
def games():
    for n, (a, o) in edit.GAME.items():
        d = f'{HERE}/../gf/{n}'; os.makedirs(d, exist_ok=True); c = cv2.VideoCapture(f'{HERE}/../g/{n}-tr.mp4'); F = [f for f in range(edit.END) if edit.at(f)[0] == n]; lo, hi = edit.at(F[0])[1], edit.at(F[-1])[1]; k = 0
        while k <= hi:
            ok, p = c.read()
            if not ok: print('too short', n, k, hi); break
            if k >= lo: cv2.imwrite(f'{d}/{k:04d}.jpg', p, [cv2.IMWRITE_JPEG_QUALITY, 99, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, 0x111111])
            k += 1
if __name__ == '__main__':
    t0 = time.time(); a, b = int(FROM * 60) // STEP * STEP, min(edit.END, int(TO * 60)); F = range(a, b, STEP)
    if '--games' in A: games(); print('game pictures', round(time.time() - t0)); sys.exit()
    if '--sheet' in A:
        k = A.index('--sheet'); out, ev, cols = A[k + 1], int(A[k + 2]), opt('cols', 16); F = range(a, b, ev)
        with Pool(6) as p: I = p.map(frame, F, 2)
        I = [cv2.putText(cv2.resize(i, (opt('w', 160), opt('w', 160) * 16 // 9), interpolation=cv2.INTER_AREA), f'{f / 60:.2f}', (3, 14), 0, .42, (255, 255, 255), 1) for i, f in zip(I, F)]; h, w = I[0].shape[:2]; I += [np.zeros_like(I[0])] * (-len(I) % cols); cv2.imwrite(out, np.vstack([np.hstack(I[i:i + cols]) for i in range(0, len(I), cols)])); print(out, len(F), 'pictures', round(time.time() - t0), 's'); sys.exit()
    snd = ['-ss', str(FROM), '-t', str((b - a) / 60), '-i', f'{HERE}/../snd/film.wav'] if os.path.exists(f'{HERE}/../snd/film.wav') else []
    ff = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(60 // STEP), '-i', '-', *snd, '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', opt('preset', 'medium'), '-crf', CRF, '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-shortest', A[0]], stdin=subprocess.PIPE)
    with Pool(int(opt('jobs', 6))) as p:
        for x in p.imap(frame, F, 4): ff.stdin.write(x.tobytes())
    ff.stdin.close(); ff.wait(); print(A[0], len(F), 'pictures', round(time.time() - t0), 's', round(os.path.getsize(A[0]) / 1e6, 1), 'MB')

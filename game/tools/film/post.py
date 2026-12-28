# From light to picture: glow, tone, colour; sheets to look at
import os, sys, glob
os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'
import cv2, numpy as np
cv2.setNumThreads(4)
GRADE = {
    'I': dict(lift=(.0, .0, .008), gain=(1.03, 1.0, 1.0), sat=1.20, con=1.17, bloom=.6, thr=.95, exp=1.10), 'H': dict(lift=(.0, .0, .006), gain=(1.02, 1.0, 1.0), sat=1.18, con=1.15, bloom=.55, thr=.95, exp=1.08), 'K': dict(lift=(.0, .0, .006), gain=(1.02, 1.0, 1.0), sat=1.20, con=1.16, bloom=.55, thr=.95, exp=1.08), 'G': dict(lift=(.0, .0, .008), gain=(1.02, 1.0, 1.02), sat=1.16, con=1.12, bloom=.6, thr=.9, exp=1.15),   # lift (added in the dark), gain, saturation, contrast, glow strength, threshold
    'base': dict(lift=(0, 0, 0), gain=(1, 1, 1), sat=1.08, con=1.06, bloom=.5, thr=.9), 'D': dict(lift=(.0, .0, .006), gain=(1.02, 1.0, .98), sat=1.24, con=1.17, bloom=.6, thr=.95, exp=1.12), 'E': dict(lift=(.0, .0, .006), gain=(1.02, 1.0, .98), sat=1.24, con=1.17, bloom=.6, thr=.95, exp=1.12), 'A': dict(lift=(.004, .004, .016), gain=(1.04, 1.0, 1.06), sat=1.12, con=1.05, bloom=.75, thr=.8, exp=1.25), 'B': dict(lift=(.004, .004, .016), gain=(1.04, 1.0, 1.06), sat=1.12, con=1.08, bloom=.7, thr=.85, exp=1.2), 'C': dict(lift=(.0, .0, .010), gain=(1.03, 1.0, 1.04), sat=1.16, con=1.10, bloom=.7, thr=.85, exp=1.2)}
def tone(x, w=6., keep=.62):   # a soft shoulder that keeps the hue of lamps (orange stays orange) and lets only the brightest go to cream
    f = lambda v: v * (1 + v / (w * w)) / (1 + v * .80); each = f(x); top = np.maximum(x.max(2, keepdims=True), 1e-5); t = f(top); c = x / top; d = np.clip((top - 2.2) / 15., 0, 1) ** .85; c = c + (np.array([.80, .95, 1.], np.float32) - c) * d; return each * (1 - keep) + c * t * keep
def srgb(x): x = np.clip(x, 0, 1); return np.where(x <= .0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - .055)
def streams(q, c, k, warm=True):   # light that streams from a lamp past everything that stands in its way
    H, W = q.shape[:2]; cx, cy = c[0] * W, c[1] * H; l = q.max(2, keepdims=True); b = np.minimum(q * np.clip((l - .55) / np.maximum(l, 1e-4), 0, 1), 3.)
    if warm: b = b * np.clip((q[..., 2:3] - q[..., 0:1] * 1.15) / np.maximum(q[..., 2:3], 1e-4) * 1.6, 0, 1)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); b = b * np.exp(-((xx - cx) ** 2 + (yy - cy) ** 2) / (2 * (.24 * H) ** 2))[..., None]; a = b; f = .985
    for i in range(6): m = np.float32([[f, 0, cx * (1 - f)], [0, f, cy * (1 - f)]]); a = (a + cv2.warpAffine(a, m, (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE) * .97) / 2 * 1.02; f = f * f
    return cv2.GaussianBlur(a, (0, 0), 1.2) * k * np.clip(1.15 - l * .8, 0, 1) * np.array([.5, .78, 1.], np.float32)   # not on top of what is bright already
def flat(h):   # the passages: the picture is already developed; only what is brighter than white glows
    h = np.maximum(np.nan_to_num(h), 0); H, W = h.shape[:2]; s = H / 1920; q = cv2.resize(h, (max(8, W // 4), max(8, H // 4)), interpolation=cv2.INTER_AREA); l = q.max(2, keepdims=True); b = np.minimum(q * np.clip((l - 1.04) / np.maximum(l, 1e-4), 0, 1), 10); a = 0
    for r, k in ((5, .40), (16, .28), (44, .18)): a = a + cv2.GaussianBlur(b, (0, 0), max(.6, r * s)) * k
    x = h + cv2.resize(a, (W, H), interpolation=cv2.INTER_LINEAR) * .6; m = x.max(2, keepdims=True); c = np.clip((m - 1) / 6, 0, 1) ** .8; x = x / np.maximum(m, 1); x = x + (np.array([.82, .96, 1.], np.float32) - x) * c; return srgb(x).astype(np.float32)
def develop(h, g='base', vig=.28, extra=1., ray=None):   # h: linear BGR
    if g == 'T': return flat(h)
    G = {**GRADE['base'], **GRADE.get(g, {})}; h = np.maximum(np.nan_to_num(h), 0) * G.get('exp', 1.) * extra; H, W = h.shape[:2]; s = H / 1920; q = cv2.resize(h, (max(8, W // 4), max(8, H // 4)), interpolation=cv2.INTER_AREA); l = q.max(2, keepdims=True); b = q * np.clip((l - G['thr']) / np.maximum(l, 1e-4), 0, 1); b = np.minimum(b, 14); acc = 0
    for r, k in ((5, .42), (14, .30), (38, .20), (95, .13)): acc = acc + cv2.GaussianBlur(b, (0, 0), max(.6, r * s)) * k
    if ray and ray[2] > 0: acc = acc + streams(q, ray, ray[2] / max(G['bloom'], .01))
    x = h + cv2.resize(acc, (W, H), interpolation=cv2.INTER_LINEAR) * G['bloom']; x = x * np.array(G['gain'][::-1]) + np.array(G['lift'][::-1]); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); d = ((xx / W - .5) ** 2 * 1.1 + (yy / H - .5) ** 2) * 2; x = x * (1 - vig * d[..., None] ** 1.3)
    x = tone(x * 1.12).astype(np.float32); y = srgb(x).astype(np.float32); y = np.clip(.5 + (y - .5) * G['con'], 0, 1); m = y @ np.array([.114, .587, .299], np.float32); y = np.clip(m[..., None] + (y - m[..., None]) * G['sat'], 0, 1); return y
def load(p): return cv2.imread(p, cv2.IMREAD_UNCHANGED)[..., :3].astype(np.float32)
if __name__ == '__main__':
    d, out = sys.argv[1], sys.argv[2]; g = sys.argv[3] if len(sys.argv) > 3 else 'base'; cols = int(sys.argv[4]) if len(sys.argv) > 4 else 4; P = sorted(glob.glob(d + '/*.exr')); import json; R = json.load(open(d + '/rays.json')) if os.path.exists(d + '/rays.json') else []; I = [(develop(load(p), g, ray=(R[int(os.path.basename(p)[:4])] if R else None)) * 255 + .5).astype(np.uint8) for p in P]; h, w = I[0].shape[:2]; rows = (len(I) + cols - 1) // cols; S = np.zeros((rows * (h + 6), cols * (w + 6), 3), np.uint8)
    for k, i in enumerate(I): S[(k // cols) * (h + 6):(k // cols) * (h + 6) + h, (k % cols) * (w + 6):(k % cols) * (w + 6) + w] = i
    cv2.imwrite(out, S); print(out, S.shape, len(I))

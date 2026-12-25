# The players of the film: recorded notes and strokes put on a time line. A note is read from the nearest recorded one, and no two strokes in a row are the same.
# The recordings come with FL Studio, whose makers clear them for use in one's own work. They are read where it is installed (FLPACKS=<its Data/Patches/ folder>) and are not part of this folder.
import glob, math, os, struct, subprocess, numpy as np
from concurrent.futures import ThreadPoolExecutor
SR = 44100; ROOT = os.environ.get('FLPACKS') or 'C:/Program Files/Image-Line/FL Studio 2025/Data/Patches/'
def _ff(inp, data=None): return subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', inp, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], input=data, capture_output=True).stdout
def _names(sub): d = {}; [d.setdefault(os.path.splitext(os.path.basename(p))[0], p) for p in sorted(glob.glob(f'{ROOT}{sub}/**/*', recursive=True)) if p.lower().endswith(('.wav', '.wv', '.ogg', '.flac'))]; return d
_all = {k: _names(k) for k in ('Packs', 'Impulses')}
def find(name, sub='Packs'): return _all[sub][name]
def chunks(p):
    d = open(p, 'rb').read(); o = {}; i = 12
    if d[:4] != b'RIFF': return d, o
    while i + 8 <= len(d): n = struct.unpack('<I', d[i + 4:i + 8])[0]; o[d[i:i + 4]] = (i + 8, n); i += 8 + n + (n & 1)
    return d, o
def only(s):   # some hold a second stream (a picture of the wave) between the pages of the sound: keep the pages of the first
    out = b''; i = 0; first = s[14:18]
    while s[i:i + 4] == b'OggS': n = s[i + 26]; k = i + 27 + n + sum(s[i + 27:i + 27 + n]); out += s[i:k] if s[i + 14:i + 18] == first else b''; i = k
    return out
def load(p, loop=False):   # stereo, floating; many of them are Ogg streams in a WAV coat
    d, o = chunks(p); a = None
    if b'data' in o and d[o[b'data'][0]:o[b'data'][0] + 4] == b'OggS': k, n = o[b'data']; y = _ff('-', only(d[k:k + n]))
    else: y = _ff(p)
    x = np.frombuffer(y, np.float32).reshape(-1, 2).astype(np.float64)
    if b'smpl' in o and struct.unpack('<I', d[o[b'smpl'][0] + 28:o[b'smpl'][0] + 32])[0]: a = struct.unpack('<2I', d[o[b'smpl'][0] + 44:o[b'smpl'][0] + 52])
    return (x, a) if loop else x
def trim(x, th=.02): e = np.abs(x).max(1); p = e.max(); on = np.where(e > th * p)[0]; return x[max(0, on[0] - 60):on[-1] + 1] if p > 0 else x
R = np.random.default_rng(3); NOTE = {n: i for i, n in enumerate('C C# D Eb E F F# G Ab A Bb B'.split())}
def midi(s): return NOTE[s[:-1]] + 12 * (int(s[-1]) + 1)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def rd(x, idx):   # a recording read at places between its samples (cubic)
    i = np.floor(idx).astype(int); f = (idx - i)[:, None]; n = len(x) - 1; g = lambda k: x[np.clip(i + k, 0, n)]; a, b, c, d = g(-1), g(0), g(1), g(2)
    return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
def tone(y, lo=None, hi=None):   # softer at the bottom or the top (6 dB an octave, twice)
    n = len(y); N = 1 << (n + 2048).bit_length(); q = np.fft.rfftfreq(N, 1 / SR); g = np.ones(len(q))
    if hi: g = g / (1 + (q / hi) ** 2)
    if lo: u = (q / lo) ** 2; g = g * u / (1 + u)
    return np.fft.irfft(np.fft.rfft(y, N, axis=0) * g[:, None], N, axis=0)[:n]
def onset(x, th=.05): e = np.abs(x).max(1); return max(0, int(np.argmax(e > th * e.max())) - 40)
def fine(x, m0):   # how the recorded note is really tuned
    m = x.mean(1); s = m[int(.05 * SR):][:32768]; N = 1 << 18; F = np.abs(np.fft.rfft(s * np.hanning(len(s)), N)); c = np.arange(-60, 61, 2) / 100; v = [sum(F[int(round(k * hz(m0 + q) * N / SR))] / k ** .5 for k in range(1, 7) if k * hz(m0) < 9000) for q in c]; return m0 + float(c[int(np.argmax(v))])
class Voice:
    def __init__(s, zones, held=False):
        def one(z):
            x, l = load(z[1], True); x = x if held else x[onset(x):]; k = x[int(.02 * SR):int(.40 * SR)] if not held else x[int(.3 * SR):int(1.2 * SR)]; return [fine(x, z[0]), x / np.sqrt((k ** 2).mean()) * .10, l]
        with ThreadPoolExecutor(8) as ex: s.z = sorted(ex.map(one, zones), key=lambda q: q[0])
        s.held = held; s.ext = {}; s.prev = None
    def longer(s, k, need):   # a held note goes round between its two marks, the seam laid over
        m, x, (a, b) = s.z[k]; y = s.ext.get(k, x[:b]); cf = 2400; w = np.linspace(0, 1, cf)[:, None]
        while len(y) < need: y = np.concatenate([y[:-cf], y[-cf:] * (1 - w) + x[a:a + cf] * w, x[a + cf:b]])
        s.ext[k] = y; return y
    def note(s, m, d, v=1., rel=.09, skip=0., bend=None, vib=0., att=0., alt=False):
        o = sorted(range(len(s.z)), key=lambda k: abs(s.z[k][0] - m)); k = o[1] if (alt or s.prev == (m, o[0])) and len(o) > 1 and abs(s.z[o[1]][0] - m) < 4.6 else o[0]; s.prev = (m, k); z = s.z[k]
        n = int((d + rel) * SR); t = np.arange(n) / SR; p = np.full(n, m - z[0]) + R.normal(0, .02)
        if bend: p = p + bend[0] * np.exp(-t / bend[1])
        if vib: p = p + vib * np.sin(2 * np.pi * 5.1 * t + R.uniform(0, 6)) * np.clip((t - .18) / .4, 0, 1)
        idx = np.cumsum(2 ** (p / 12)) + skip * SR; x = s.longer(k, int(idx[-1]) + 8) if s.held and z[2] else z[1]; idx = idx[idx < len(x) - 3]; y = rd(x, idx); n = len(y); e = np.ones(n); r = min(n, int(rel * SR)); e[-r:] = np.cos(np.linspace(0, np.pi / 2, r)) ** 2
        if att: a = min(n, int(att * SR)); e[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
        else: e[:24] *= np.linspace(0, 1, min(24, n))[:24]
        y = y * e[:, None] * v; return tone(y, hi=1500 + 10500 * min(1, v) ** 1.3) if v < .8 else y
class Drum:   # one drum in several strengths; a stroke picks the recording that was struck about as hard
    def __init__(s, names, r=1., lo=None, hi=None, cut=None):
        def one(n):
            x = load(find(n)); x = x[onset(x, .04):]; x = x / np.abs(x).max(); x = rd(x, np.arange(int(len(x) / r) - 4) * r) if r != 1 else x; x = tone(x, lo, hi) if lo or hi else x
            if cut: k = int(cut * SR); x = x[:k].copy(); q = min(len(x), int(.4 * k)); x[-q:] *= np.linspace(1, 0, q)[:, None] ** 2
            return x / np.abs(x).max()
        with ThreadPoolExecutor(8) as ex: s.l = list(ex.map(one, names))
        s.prev = -1
    def hit(s, v):
        k = int(np.clip(round(min(1, v) * (len(s.l) - 1) + R.normal(0, .5)), 0, len(s.l) - 1)); k = k if k != s.prev or len(s.l) == 1 else (k - 1 if k else 1); s.prev = k; return s.l[k] * v
class Bus:
    def __init__(s, LEN): s.n = LEN; s.dry = np.zeros((LEN, 2)); s.wet = np.zeros((LEN, 2))
    def put(s, y, t, v=1., pan=0., wet=.2):
        i = int(round(t * SR)); y = y[-i:] if i < 0 else y; i = max(0, i); e = min(len(y), s.n - i)
        if e <= 0: return
        g = np.array([math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)]) * math.sqrt(2) * v; q = y[:e] * g; s.dry[i:i + e] += q; s.wet[i:i + e] += q * wet
_ir = {}
def room(w, name, lo=120, hi=9000, stretch=1.):   # a real place: what a microphone heard there after one clap
    if name not in _ir:
        x = load(find(name, 'Impulses')); p = int(np.argmax(np.abs(x).max(1))); x = x[p + int(.004 * SR):]; x = rd(x, np.arange(int(len(x) * stretch) - 4) / stretch) if stretch != 1 else x; x = tone(x, lo, hi); f = int(.002 * SR); x[:f] *= np.linspace(0, 1, f)[:, None]; _ir[name] = x / np.sqrt((x ** 2).sum(0).mean())
    h = _ir[name]; N = 1 << (len(w) + len(h)).bit_length(); return np.fft.irfft(np.fft.rfft(w, N, axis=0) * np.fft.rfft(h, N, axis=0), N, axis=0)[:len(w)]

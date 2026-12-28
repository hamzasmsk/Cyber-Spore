# How loud a song ends up: evened out a little, nothing over the edge, -14.5 LUFS
import math, re, subprocess, numpy as np
from band import SR
def comp(x, th, ratio, rel=.14):   # evens the loud and the quiet out a little
    p = np.sqrt(np.convolve((x ** 2).mean(1), np.ones(1323) / 1323, 'same') + 1e-12); g = np.where(p > th, (p / th) ** (1 / ratio - 1), 1); a = math.exp(-1 / (rel * SR / 64)); G = g[::64].copy()
    for i in range(1, len(G)): G[i] = min(G[i], a * G[i - 1] + (1 - a) * G[i]) if G[i] < G[i - 1] else a * G[i - 1] + (1 - a) * G[i]
    return x * np.interp(np.arange(len(x)), np.arange(len(G)) * 64, G)[:, None]
def limit(x, top=.80):   # nothing goes over the edge
    k = 32; p = np.abs(x).max(1); n = len(p) // k * k; b = p[:n].reshape(-1, k).max(1); b = np.concatenate([b, [b[-1]] * (1 + (len(p) > n))]); c = np.lib.stride_tricks.sliding_window_view(np.pad(b, (8, 8), 'edge'), 17).max(1); g = np.minimum(1, top / np.maximum(c, 1e-9)); G = g.copy()
    for i in range(1, len(G)): G[i] = min(g[i], G[i - 1] + .004)
    G = np.minimum(np.convolve(np.pad(G, (4, 4), 'edge'), np.ones(9) / 9, 'valid'), g * 1.02); return np.clip(x * np.interp(np.arange(len(x)), np.arange(len(G)) * k + k / 2, G)[:, None], -.95, .95)
def lufs(x):   # loudness, range, peak
    e = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128=peak=true', '-f', 'null', '-'], input=x.astype('<f4').tobytes(), capture_output=True).stderr.decode(); return [float(re.findall(k, e)[-1]) for k in (r'I:\s+(-?[\d.]+) LUFS', r'LRA:\s+(-?[\d.]+)', r'Peak:\s+(-?[\d.]+)')]

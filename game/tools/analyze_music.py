# Music analysis for the musical sound layer: tempo (BPM), where the first beat falls, and the key of every zone track.
#   python3 tools/analyze_music.py            prints the table and the MUSIC object to paste into game.js
# Tempo: autocorrelation of an onset envelope (spectral flux), 70-180 BPM, the strongest peak with a light preference
# for 90-150. Phase: the beat grid offset that collects the most onset energy. Key: average chroma correlated with the
# Krumhansl major / minor profiles; a minor key is reported through its relative major (same pentatonic notes).
import os, subprocess, json
import numpy as np
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SR, HOP, N = 22050, 256, 2048
NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
MAJ = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MIN = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])

def load(path):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)

def analyze(path):
    x = load(path)
    win = np.hanning(N)
    frames = np.lib.stride_tricks.sliding_window_view(x, N)[::HOP] * win
    S = np.abs(np.fft.rfft(frames, axis=1))
    flux = np.maximum(0, np.diff(np.log1p(S), axis=0)).sum(axis=1)
    flux = flux - np.convolve(flux, np.ones(16) / 16, mode='same'); flux = np.maximum(flux, 0)
    fps = SR / HOP
    ac = np.correlate(flux, flux, mode='full')[len(flux) - 1:]
    best, bpm = -1, 120
    for b in np.arange(70, 180.01, 0.25):
        lag = 60 / b * fps; i = int(lag); f = lag - i
        if i + 1 >= len(ac): continue
        v = ac[i] * (1 - f) + ac[i + 1] * f
        v *= 1.0 if 90 <= b <= 150 else 0.85
        if v > best: best, bpm = v, b
    period = 60 / bpm * fps
    phases = np.arange(0, period, 0.25)
    score = [flux[np.round(np.arange(p, len(flux) - 1, period)).astype(int)].sum() for p in phases]
    off = phases[int(np.argmax(score))] / fps
    # chroma
    freqs = np.fft.rfftfreq(N, 1 / SR); m = (freqs > 55) & (freqs < 2000)
    pc = np.round(12 * np.log2(freqs[m] / 440.0) + 9).astype(int) % 12
    E = (S[:, m] ** 2).sum(axis=0)
    chroma = np.bincount(pc, weights=E, minlength=12); chroma /= chroma.max()
    cands = []
    for r in range(12):
        cands.append((np.corrcoef(np.roll(MAJ, r), chroma)[0, 1], r, 'major'))
        cands.append((np.corrcoef(np.roll(MIN, r), chroma)[0, 1], r, 'minor'))
    c, root, mode = max(cands)
    rel = root if mode == 'major' else (root + 3) % 12
    return {'bpm': round(float(bpm), 2), 'off': round(float(off), 3), 'key': f"{NOTES[root]} {mode}", 'major': rel, 'conf': round(float(c), 2)}

if __name__ == '__main__':
    out = {}
    for k in ['forest', 'grass', 'sand', 'snow', 'ash']:
        r = analyze(os.path.join(G, f'assets/music/{k}.mp3')); out[k] = r
        print(f"{k:7s} {r['bpm']:7.2f} bpm  first beat {r['off']:.3f}s  key {r['key']:9s} (pentatonic of {NOTES[r['major']]} major)  fit {r['conf']}")
    print('const MUSIC = ' + json.dumps({k: {'bpm': v['bpm'], 'off': v['off'], 'root': v['major']} for k, v in out.items()}) + ';')
